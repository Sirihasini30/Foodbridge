const Disaster = require('../models/Disaster');
const EmergencyRequest = require('../models/EmergencyRequest');
const Volunteer = require('../models/Volunteer');
const NGO = require('../models/NGO');
const Restaurant = require('../models/Restaurant');
const { storeUploadedFile } = require('../config/cloudinary');
const { parseCoordinates } = require('../utils/geo');
const { notifyRoleUsers } = require('../utils/notifications');

exports.createDisaster = async (req, res, next) => {
  try {
    const {
      disasterName,
      disasterType,
      description,
      affectedLocation,
      city,
      state,
      lng,
      lat,
      estimatedAffectedPopulation,
      requiredFoodQuantityKg,
      requiredMealPackets,
      emergencyContactName,
      emergencyContactPhone,
      priorityLevel,
    } = req.body;

    const supportingDocuments = [];
    if (req.files?.length) {
      for (const file of req.files) {
        const stored = await storeUploadedFile(file, 'foodbridge/disasters');
        if (stored?.url) {
          supportingDocuments.push({ name: file.originalname, url: stored.url });
        }
      }
    }

    const coordinates = parseCoordinates(lng, lat, req.user.location?.coordinates || [78.4867, 17.385]);

    const disaster = await Disaster.create({
      coordinator: req.user._id,
      organizationName: req.user.coordinatorOrganization || req.user.fullName,
      disasterName,
      disasterType,
      description: description || '',
      affectedLocation,
      city,
      state,
      location: { type: 'Point', coordinates },
      estimatedAffectedPopulation: Number(estimatedAffectedPopulation),
      requiredFoodQuantityKg: Number(requiredFoodQuantityKg),
      requiredMealPackets: Number(requiredMealPackets),
      emergencyContactName: emergencyContactName || req.user.fullName,
      emergencyContactPhone: emergencyContactPhone || req.user.phone,
      supportingDocuments,
      priorityLevel: priorityLevel || 'High',
      // Only verified coordinators reach this route via requireVerified middleware
      verificationStatus: 'VERIFIED',
      verifiedBy: req.user._id,
      status: 'Active',
    });

    const io = req.app.get('io');
    const alertPayload = {
      type: 'EMERGENCY_ALERT',
      title: `Emergency Alert (${disaster.priorityLevel}): ${disaster.disasterName}`,
      message: `${disaster.disasterType} in ${disaster.affectedLocation}, ${disaster.city}. ${disaster.requiredMealPackets} meal packets urgently needed.`,
      relatedModel: 'Disaster',
      relatedId: disaster._id,
    };

    await Promise.all([
      notifyRoleUsers({ io, role: 'RESTAURANT', ...alertPayload }),
      notifyRoleUsers({ io, role: 'NGO', ...alertPayload }),
      notifyRoleUsers({ io, role: 'VOLUNTEER', ...alertPayload }),
    ]);

    if (io) {
      io.emit('disaster:alert', disaster);
    }

    res.status(201).json({
      message: 'Verified emergency alert published successfully.',
      disaster,
    });
  } catch (err) {
    next(err);
  }
};

exports.getDisasters = async (req, res, next) => {
  try {
    const { status, priorityLevel, disasterType, includeUnverified = 'false' } = req.query;
    const filter = {};
    if (includeUnverified !== 'true') {
      filter.verificationStatus = 'VERIFIED';
    }
    if (status && status !== 'ALL') filter.status = status;
    if (priorityLevel && priorityLevel !== 'ALL') filter.priorityLevel = priorityLevel;
    if (disasterType && disasterType !== 'ALL') filter.disasterType = disasterType;

    const disasters = await Disaster.find(filter)
      .populate('coordinator', 'fullName coordinatorOrganization phone')
      .sort({ priorityLevel: 1, createdAt: -1 });

    res.json({ disasters });
  } catch (err) {
    next(err);
  }
};

exports.updateDisasterStatus = async (req, res, next) => {
  try {
    const disaster = await Disaster.findById(req.params.id);
    if (!disaster) {
      return res.status(404).json({ message: 'Disaster record not found.' });
    }
    if (req.user.role !== 'ADMIN' && disaster.coordinator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this disaster.' });
    }
    const { status, priorityLevel, distributedFoodQuantityKg } = req.body;
    if (status) disaster.status = status;
    if (priorityLevel) disaster.priorityLevel = priorityLevel;
    if (distributedFoodQuantityKg !== undefined) {
      disaster.distributedFoodQuantityKg = Number(distributedFoodQuantityKg);
    }
    await disaster.save();
    res.json({ message: 'Disaster record updated.', disaster });
  } catch (err) {
    next(err);
  }
};

exports.createEmergencyRequest = async (req, res, next) => {
  try {
    const {
      disasterId,
      title,
      description,
      requiredMealPackets,
      requiredFoodQuantityKg,
      deliveryAddress,
      lng,
      lat,
      contactPhone,
      priorityLevel,
    } = req.body;

    const disaster = await Disaster.findById(disasterId);
    if (!disaster || disaster.verificationStatus !== 'VERIFIED') {
      return res.status(400).json({ message: 'Emergency requests can only be linked to a verified disaster.' });
    }

    const ngo = req.user.role === 'NGO' ? await NGO.findOne({ user: req.user._id }) : null;
    const coordinates = parseCoordinates(lng, lat, disaster.location.coordinates);

    const request = await EmergencyRequest.create({
      disaster: disaster._id,
      requestedBy: req.user._id,
      ngo: ngo ? ngo._id : null,
      title,
      description,
      requiredMealPackets: Number(requiredMealPackets),
      requiredFoodQuantityKg: Number(requiredFoodQuantityKg),
      deliveryAddress,
      location: { type: 'Point', coordinates },
      contactPhone: contactPhone || req.user.phone,
      priorityLevel: priorityLevel || disaster.priorityLevel,
      status: 'Approved',
    });

    const io = req.app.get('io');
    await notifyRoleUsers({
      io,
      role: 'RESTAURANT',
      type: 'EMERGENCY_ALERT',
      title: `Emergency Food Request: ${title}`,
      message: `${requiredMealPackets} meal packets (${requiredFoodQuantityKg} kg) needed at ${deliveryAddress}.`,
      relatedModel: 'EmergencyRequest',
      relatedId: request._id,
    });

    res.status(201).json({ message: 'Emergency food request submitted.', emergencyRequest: request });
  } catch (err) {
    next(err);
  }
};

exports.getEmergencyRequests = async (req, res, next) => {
  try {
    const { disasterId, status } = req.query;
    const filter = {};
    if (disasterId) filter.disaster = disasterId;
    if (status && status !== 'ALL') filter.status = status;

    const requests = await EmergencyRequest.find(filter)
      .populate('disaster', 'disasterName disasterType priorityLevel affectedLocation verificationStatus')
      .populate('ngo', 'ngoName contactPhone')
      .populate({
        path: 'assignedVolunteer',
        populate: { path: 'user', select: 'fullName phone' },
      })
      .sort({ createdAt: -1 });

    res.json({ emergencyRequests: requests });
  } catch (err) {
    next(err);
  }
};

exports.contributeToEmergency = async (req, res, next) => {
  try {
    const { quantityKg, mealPackets = 0, notes = '' } = req.body;
    const qty = Number(quantityKg);
    if (!Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({ message: 'Contribution quantity (kg) must be positive.' });
    }

    const restaurant = await Restaurant.findOne({ user: req.user._id });
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant profile not found.' });
    }

    const er = await EmergencyRequest.findById(req.params.id);
    if (!er) {
      return res.status(404).json({ message: 'Emergency request not found.' });
    }

    er.contributions.push({
      restaurant: restaurant._id,
      donorUser: req.user._id,
      quantityKg: qty,
      mealPackets: Number(mealPackets) || 0,
      notes,
    });
    er.fulfilledQuantityKg += qty;
    if (er.fulfilledQuantityKg >= er.requiredFoodQuantityKg) {
      er.status = 'Fulfilled';
    } else if (er.status === 'Approved' || er.status === 'Pending') {
      er.status = 'In Progress';
    }
    await er.save();

    await Disaster.findByIdAndUpdate(er.disaster, {
      $inc: { collectedFoodQuantityKg: qty },
    });

    res.json({ message: 'Emergency contribution recorded. Thank you!', emergencyRequest: er });
  } catch (err) {
    next(err);
  }
};

exports.acceptEmergencyAssignment = async (req, res, next) => {
  try {
    const volunteer = await Volunteer.findOne({ user: req.user._id });
    if (!volunteer) {
      return res.status(404).json({ message: 'Volunteer profile not found.' });
    }
    const er = await EmergencyRequest.findById(req.params.id);
    if (!er) {
      return res.status(404).json({ message: 'Emergency request not found.' });
    }
    er.assignedVolunteer = volunteer._id;
    if (er.status === 'Approved' || er.status === 'Pending') {
      er.status = 'In Progress';
    }
    await er.save();
    res.json({ message: 'Emergency delivery assignment accepted.', emergencyRequest: er });
  } catch (err) {
    next(err);
  }
};

exports.getDisasterStats = async (req, res, next) => {
  try {
    const [disasterAgg, emergencyReqAgg, pendingRequests, activeVolunteers] = await Promise.all([
      Disaster.aggregate([
        { $match: { verificationStatus: 'VERIFIED' } },
        {
          $group: {
            _id: null,
            activeDisasters: { $sum: { $cond: [{ $eq: ['$status', 'Active'] }, 1, 0] } },
            totalAffectedPeople: { $sum: '$estimatedAffectedPopulation' },
            totalFoodRequestedKg: { $sum: '$requiredFoodQuantityKg' },
            totalMealPacketsRequested: { $sum: '$requiredMealPackets' },
            totalFoodCollectedKg: { $sum: '$collectedFoodQuantityKg' },
            totalFoodDistributedKg: { $sum: '$distributedFoodQuantityKg' },
          },
        },
      ]),
      EmergencyRequest.aggregate([
        {
          $group: {
            _id: null,
            totalRequests: { $sum: 1 },
            totalReqKg: { $sum: '$requiredFoodQuantityKg' },
            totalFulfilledKg: { $sum: '$fulfilledQuantityKg' },
          },
        },
      ]),
      EmergencyRequest.countDocuments({ status: { $in: ['Pending', 'Approved', 'In Progress'] } }),
      Volunteer.countDocuments({ availability: { $in: ['AVAILABLE', 'ON_DELIVERY'] } }),
    ]);

    const d = disasterAgg[0] || {};
    const er = emergencyReqAgg[0] || {};

    res.json({
      stats: {
        activeDisasters: d.activeDisasters || 0,
        totalAffectedPeople: d.totalAffectedPeople || 0,
        totalFoodRequestedKg: d.totalFoodRequestedKg || er.totalReqKg || 0,
        totalMealPacketsRequested: d.totalMealPacketsRequested || 0,
        totalFoodCollectedKg: Math.max(d.totalFoodCollectedKg || 0, er.totalFulfilledKg || 0),
        totalFoodDistributedKg: d.totalFoodDistributedKg || 0,
        pendingEmergencyRequests: pendingRequests,
        activeVolunteers,
      },
    });
  } catch (err) {
    next(err);
  }
};
