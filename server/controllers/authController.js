const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const NGO = require('../models/NGO');
const Volunteer = require('../models/Volunteer');
const { getJwtSecret } = require('../middleware/auth');
const { parseCoordinates } = require('../utils/geo');
const { storeUploadedFile } = require('../config/cloudinary');

const SELF_REGISTER_ROLES = ['RESTAURANT', 'NGO', 'VOLUNTEER', 'DISASTER_COORDINATOR'];

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

async function fetchRoleProfile(user) {
  if (!user) return null;
  if (user.role === 'RESTAURANT') {
    return Restaurant.findOne({ user: user._id });
  }
  if (user.role === 'NGO') {
    return NGO.findOne({ user: user._id });
  }
  if (user.role === 'VOLUNTEER') {
    return Volunteer.findOne({ user: user._id });
  }
  return null;
}

exports.register = async (req, res, next) => {
  try {
    const {
      fullName,
      email,
      password,
      phone,
      role,
      address,
      city,
      state,
      lng,
      lat,
      preferredLanguage,
      // Restaurant fields
      restaurantName,
      restaurantType,
      businessAddress,
      fssaiLicense,
      // NGO fields
      ngoName,
      registrationNumber,
      organizationType,
      // Volunteer fields
      availability,
      areaOfOperation,
      vehicleType,
      // Disaster Coordinator fields
      coordinatorOrganization,
      authorizationDetails,
    } = req.body;

    if (!SELF_REGISTER_ROLES.includes(role)) {
      return res.status(400).json({
        message: 'Invalid registration role. Allowed roles: RESTAURANT, NGO, VOLUNTEER, DISASTER_COORDINATOR.',
      });
    }

    const normalizedEmail = String(email || '').trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    if (role === 'NGO') {
      if (!ngoName || !registrationNumber) {
        return res.status(400).json({ message: 'NGO name and registration number are required.' });
      }
      const dupNgo = await NGO.findOne({ registrationNumber: registrationNumber.trim() });
      if (dupNgo) {
        return res.status(409).json({ message: 'An NGO with this registration number already exists.' });
      }
    }

    if (role === 'RESTAURANT' && !restaurantName) {
      return res.status(400).json({ message: 'Restaurant / Donor business name is required.' });
    }

    if (role === 'VOLUNTEER' && !areaOfOperation) {
      return res.status(400).json({ message: 'Area of operation is required for volunteers.' });
    }

    if (role === 'DISASTER_COORDINATOR' && (!coordinatorOrganization || !authorizationDetails)) {
      return res.status(400).json({
        message: 'Organization name and authorization details are required for disaster coordinators.',
      });
    }

    const coordinates = parseCoordinates(lng, lat);

    let profileImageUrl = '';
    const uploadedDocs = [];
    if (req.files?.profileImage?.[0]) {
      const stored = await storeUploadedFile(req.files.profileImage[0], 'foodbridge/profiles');
      profileImageUrl = stored?.url || '';
    }
    if (req.files?.verificationDocuments?.length) {
      for (const docFile of req.files.verificationDocuments) {
        const stored = await storeUploadedFile(docFile, 'foodbridge/docs');
        if (stored?.url) {
          uploadedDocs.push({ name: docFile.originalname, url: stored.url });
        }
      }
    }

    // Volunteers are auto-approved for onboarding; organizations & coordinators require Admin verification
    const requiresAdminVerification = ['RESTAURANT', 'NGO', 'DISASTER_COORDINATOR'].includes(role);

    const user = await User.create({
      fullName,
      email: normalizedEmail,
      password,
      phone,
      role,
      address,
      city,
      state,
      profileImage: profileImageUrl,
      location: { type: 'Point', coordinates },
      isVerified: !requiresAdminVerification,
      verificationStatus: requiresAdminVerification ? 'PENDING' : 'APPROVED',
      coordinatorOrganization: coordinatorOrganization || '',
      authorizationDetails: authorizationDetails || '',
      verificationDocuments: uploadedDocs,
      preferredLanguage: ['en', 'te', 'hi'].includes(preferredLanguage) ? preferredLanguage : 'en',
    });

    let roleProfile = null;
    try {
      if (role === 'RESTAURANT') {
        roleProfile = await Restaurant.create({
          user: user._id,
          restaurantName: restaurantName.trim(),
          restaurantType: restaurantType || 'Restaurant',
          businessAddress: (businessAddress || address).trim(),
          city,
          state,
          location: { type: 'Point', coordinates },
          contactPerson: fullName,
          contactPhone: phone,
          contactEmail: normalizedEmail,
          fssaiLicense: fssaiLicense || '',
          verificationStatus: 'PENDING',
        });
      } else if (role === 'NGO') {
        roleProfile = await NGO.create({
          user: user._id,
          ngoName: ngoName.trim(),
          registrationNumber: registrationNumber.trim(),
          organizationType: organizationType || 'NGO',
          address,
          city,
          state,
          location: { type: 'Point', coordinates },
          contactPhone: phone,
          verificationDocuments: uploadedDocs,
          verificationStatus: 'PENDING',
        });
      } else if (role === 'VOLUNTEER') {
        roleProfile = await Volunteer.create({
          user: user._id,
          availability: availability || 'AVAILABLE',
          areaOfOperation: areaOfOperation.trim(),
          city,
          vehicleType: vehicleType || 'Bike',
          contactNumber: phone,
          currentLocation: { type: 'Point', coordinates },
        });
      }
    } catch (profileErr) {
      await User.findByIdAndDelete(user._id);
      throw profileErr;
    }

    const token = signToken(user);
    const safeUser = user.toObject();
    delete safeUser.password;

    res.status(201).json({
      message: requiresAdminVerification
        ? 'Registration successful. Your account is pending Admin verification.'
        : 'Registration successful.',
      token,
      user: safeUser,
      roleProfile,
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (user.isSuspended) {
      return res.status(403).json({
        message: `Account suspended${user.suspendedReason ? `: ${user.suspendedReason}` : '.'}`,
      });
    }

    const roleProfile = await fetchRoleProfile(user);
    const token = signToken(user);
    const safeUser = user.toObject();
    delete safeUser.password;

    res.json({
      message: 'Login successful.',
      token,
      user: safeUser,
      roleProfile,
    });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const roleProfile = await fetchRoleProfile(req.user);
    res.json({ user: req.user, roleProfile });
  } catch (err) {
    next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const allowedUserFields = ['fullName', 'phone', 'address', 'city', 'state', 'preferredLanguage', 'coordinatorOrganization', 'authorizationDetails'];
    const updates = {};
    for (const field of allowedUserFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (req.body.lng !== undefined && req.body.lat !== undefined) {
      updates.location = {
        type: 'Point',
        coordinates: parseCoordinates(req.body.lng, req.body.lat, req.user.location?.coordinates),
      };
    }

    if (req.file) {
      const stored = await storeUploadedFile(req.file, 'foodbridge/profiles');
      if (stored?.url) updates.profileImage = stored.url;
    }

    const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    }).select('-password');

    let roleProfile = null;
    if (req.user.role === 'RESTAURANT') {
      const restUpdates = {};
      ['restaurantName', 'restaurantType', 'businessAddress', 'contactPerson', 'contactPhone', 'contactEmail', 'fssaiLicense', 'city', 'state'].forEach((f) => {
        if (req.body[f] !== undefined) restUpdates[f] = req.body[f];
      });
      if (updates.location) restUpdates.location = updates.location;
      roleProfile = await Restaurant.findOneAndUpdate({ user: req.user._id }, restUpdates, { new: true });
    } else if (req.user.role === 'NGO') {
      const ngoUpdates = {};
      ['ngoName', 'organizationType', 'address', 'contactPhone', 'city', 'state'].forEach((f) => {
        if (req.body[f] !== undefined) ngoUpdates[f] = req.body[f];
      });
      if (updates.location) ngoUpdates.location = updates.location;
      roleProfile = await NGO.findOneAndUpdate({ user: req.user._id }, ngoUpdates, { new: true });
    } else if (req.user.role === 'VOLUNTEER') {
      const volUpdates = {};
      ['availability', 'areaOfOperation', 'vehicleType', 'contactNumber', 'city'].forEach((f) => {
        if (req.body[f] !== undefined) volUpdates[f] = req.body[f];
      });
      if (req.body.locationSharingEnabled !== undefined) {
        volUpdates.locationSharingEnabled = Boolean(
          req.body.locationSharingEnabled === true || req.body.locationSharingEnabled === 'true'
        );
      }
      roleProfile = await Volunteer.findOneAndUpdate({ user: req.user._id }, volUpdates, { new: true });
    }

    res.json({
      message: 'Profile updated successfully.',
      user: updatedUser,
      roleProfile,
    });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'Current password and a new password (min 6 chars) are required.' });
    }
    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};
