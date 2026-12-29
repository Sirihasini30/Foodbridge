const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const NGO = require('../models/NGO');
const Volunteer = require('../models/Volunteer');
const Donation = require('../models/Donation');
const FoodRequest = require('../models/FoodRequest');
const Disaster = require('../models/Disaster');
const Complaint = require('../models/Complaint');
const AuditLog = require('../models/AuditLog');
const { recordAudit } = require('../utils/audit');
const { createAndDispatchNotification } = require('../utils/notifications');

exports.getAllUsers = async (req, res, next) => {
  try {
    const { role, verificationStatus, search } = req.query;
    const filter = {};
    if (role && role !== 'ALL') filter.role = role;
    if (verificationStatus && verificationStatus !== 'ALL') {
      filter.verificationStatus = verificationStatus;
    }
    if (search) {
      const rx = new RegExp(search.trim(), 'i');
      filter.$or = [{ fullName: rx }, { email: rx }, { city: rx }];
    }

    const users = await User.find(filter).select('-password').sort({ createdAt: -1 }).lean();
    res.json({ users });
  } catch (err) {
    next(err);
  }
};

exports.verifyUserAccount = async (req, res, next) => {
  try {
    const { status, notes = '' } = req.body;
    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ message: 'Status must be APPROVED or REJECTED.' });
    }

    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    user.verificationStatus = status;
    user.isVerified = status === 'APPROVED';
    user.verificationNotes = notes;
    await user.save();

    if (user.role === 'RESTAURANT') {
      await Restaurant.findOneAndUpdate({ user: user._id }, { verificationStatus: status });
    } else if (user.role === 'NGO') {
      await NGO.findOneAndUpdate({ user: user._id }, { verificationStatus: status });
    }

    await recordAudit({
      actor: req.user,
      action: `VERIFY_ACCOUNT_${status}`,
      targetModel: 'User',
      targetId: user._id,
      details: { role: user.role, email: user.email, notes },
      req,
    });

    await createAndDispatchNotification({
      io: req.app.get('io'),
      recipientId: user._id,
      type: 'ACCOUNT_VERIFICATION',
      title: `Account Verification ${status}`,
      message:
        status === 'APPROVED'
          ? 'Your FoodBridge account has been verified by Admin. All role features are now active.'
          : `Your account verification was declined.${notes ? ` Notes: ${notes}` : ''}`,
      relatedModel: 'User',
      relatedId: user._id,
      sendEmail: true,
    });

    res.json({ message: `User ${status.toLowerCase()} successfully.`, user });
  } catch (err) {
    next(err);
  }
};

exports.toggleSuspendUser = async (req, res, next) => {
  try {
    const { isSuspended, reason = '' } = req.body;
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot suspend your own Admin account.' });
    }

    user.isSuspended = Boolean(isSuspended);
    user.suspendedReason = user.isSuspended ? reason : '';
    await user.save();

    await recordAudit({
      actor: req.user,
      action: user.isSuspended ? 'SUSPEND_USER' : 'UNSUSPEND_USER',
      targetModel: 'User',
      targetId: user._id,
      details: { email: user.email, reason },
      req,
    });

    res.json({
      message: user.isSuspended ? 'Account suspended.' : 'Account reactivated.',
      user,
    });
  } catch (err) {
    next(err);
  }
};

exports.verifyDisaster = async (req, res, next) => {
  try {
    const { verificationStatus } = req.body;
    if (!['VERIFIED', 'REJECTED'].includes(verificationStatus)) {
      return res.status(400).json({ message: 'verificationStatus must be VERIFIED or REJECTED.' });
    }
    const disaster = await Disaster.findByIdAndUpdate(
      req.params.id,
      { verificationStatus, verifiedBy: req.user._id },
      { new: true }
    );
    if (!disaster) return res.status(404).json({ message: 'Disaster not found.' });

    await recordAudit({
      actor: req.user,
      action: `DISASTER_${verificationStatus}`,
      targetModel: 'Disaster',
      targetId: disaster._id,
      details: { disasterName: disaster.disasterName },
      req,
    });

    res.json({ message: `Disaster marked ${verificationStatus}.`, disaster });
  } catch (err) {
    next(err);
  }
};

exports.getAdminOperations = async (req, res, next) => {
  try {
    const [donations, requests, disasters, volunteers, complaints, auditLogs] = await Promise.all([
      Donation.find().populate('restaurant', 'restaurantName city').sort({ createdAt: -1 }).limit(50),
      FoodRequest.find()
        .populate('donation', 'foodName')
        .populate('ngo', 'ngoName')
        .sort({ createdAt: -1 })
        .limit(50),
      Disaster.find().populate('coordinator', 'fullName coordinatorOrganization').sort({ createdAt: -1 }).limit(30),
      Volunteer.find().populate('user', 'fullName email city isSuspended').sort({ createdAt: -1 }).limit(50),
      Complaint.find().populate('submittedBy', 'fullName email role').sort({ createdAt: -1 }).limit(50),
      AuditLog.find().populate('actor', 'fullName email role').sort({ createdAt: -1 }).limit(80),
    ]);

    res.json({ donations, requests, disasters, volunteers, complaints, auditLogs });
  } catch (err) {
    next(err);
  }
};

exports.createComplaint = async (req, res, next) => {
  try {
    const { subject, category, description, relatedDonation } = req.body;
    const complaint = await Complaint.create({
      submittedBy: req.user._id,
      subject,
      category: category || 'Other',
      description,
      relatedDonation: relatedDonation || null,
    });
    res.status(201).json({ message: 'Complaint submitted to Admin.', complaint });
  } catch (err) {
    next(err);
  }
};

exports.getMyComplaints = async (req, res, next) => {
  try {
    const complaints = await Complaint.find({ submittedBy: req.user._id }).sort({ createdAt: -1 });
    res.json({ complaints });
  } catch (err) {
    next(err);
  }
};

exports.resolveComplaint = async (req, res, next) => {
  try {
    const { status, adminResponse = '' } = req.body;
    if (!['Under Review', 'Resolved', 'Dismissed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid complaint status.' });
    }
    const complaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      {
        status,
        adminResponse,
        resolvedBy: req.user._id,
        resolvedAt: ['Resolved', 'Dismissed'].includes(status) ? new Date() : null,
      },
      { new: true }
    );
    if (!complaint) return res.status(404).json({ message: 'Complaint not found.' });

    await recordAudit({
      actor: req.user,
      action: `COMPLAINT_${status.toUpperCase().replace(/\s+/g, '_')}`,
      targetModel: 'Complaint',
      targetId: complaint._id,
      details: { subject: complaint.subject, adminResponse },
      req,
    });

    await createAndDispatchNotification({
      io: req.app.get('io'),
      recipientId: complaint.submittedBy,
      type: 'COMPLAINT_UPDATE',
      title: `Complaint ${status}`,
      message: `Your complaint "${complaint.subject}" was updated to ${status}.${adminResponse ? ` Response: ${adminResponse}` : ''}`,
      relatedModel: 'Complaint',
      relatedId: complaint._id,
    });

    res.json({ message: 'Complaint updated.', complaint });
  } catch (err) {
    next(err);
  }
};
