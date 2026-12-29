const Donation = require('../models/Donation');
const FoodRequest = require('../models/FoodRequest');
const NGO = require('../models/NGO');
const Beneficiary = require('../models/Beneficiary');
const Pickup = require('../models/Pickup');
const { withOptionalTransaction } = require('../config/db');
const { generateSecureQrToken, generateQrDataUrl } = require('../utils/qr');
const { createAndDispatchNotification } = require('../utils/notifications');
const { syncExpiredDonations } = require('../utils/expiryJob');

exports.createFoodRequest = async (req, res, next) => {
  try {
    await syncExpiredDonations(req.app.get('io'));

    const ngo = await NGO.findOne({ user: req.user._id });
    if (!ngo) {
      return res.status(404).json({ message: 'NGO profile not found for this account.' });
    }

    const {
      donationId,
      requestedQuantity,
      numberOfBeneficiaries,
      beneficiaryId,
      beneficiaryAddress,
      beneficiaryCity,
      beneficiaryLng,
      beneficiaryLat,
      requiredDeliveryTime,
      additionalInstructions,
    } = req.body;

    const qty = Number(requestedQuantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({ message: 'Requested quantity must be greater than 0.' });
    }

    let resolvedLocation = {
      address: beneficiaryAddress || ngo.address,
      city: beneficiaryCity || ngo.city,
      coordinates: ngo.location?.coordinates || [78.4867, 17.385],
    };

    let beneficiaryDoc = null;
    if (beneficiaryId) {
      beneficiaryDoc = await Beneficiary.findOne({ _id: beneficiaryId, ngo: ngo._id });
      if (!beneficiaryDoc) {
        return res.status(404).json({ message: 'Selected beneficiary not found under your NGO.' });
      }
      resolvedLocation = {
        address: beneficiaryDoc.address,
        city: beneficiaryDoc.city,
        coordinates: beneficiaryDoc.location?.coordinates || resolvedLocation.coordinates,
      };
    } else if (beneficiaryLng !== undefined && beneficiaryLat !== undefined) {
      resolvedLocation.coordinates = [Number(beneficiaryLng), Number(beneficiaryLat)];
    }

    let createdRequest;
    let updatedDonation;

    await withOptionalTransaction(async (session) => {
      const opts = session ? { session, new: true } : { new: true };
      const now = new Date();

      // Atomic reservation guard: prevents race conditions and double-claiming
      updatedDonation = await Donation.findOneAndUpdate(
        {
          _id: donationId,
          status: { $in: ['Available', 'Requested'] },
          safeCollectionDeadline: { $gt: now },
          availableQuantity: { $gte: qty },
        },
        {
          $inc: {
            availableQuantity: -qty,
            reservedQuantity: qty,
          },
        },
        opts
      );

      if (!updatedDonation) {
        const existing = await Donation.findById(donationId).session(session || null);
        if (!existing) {
          const err = new Error('Food donation not found.');
          err.statusCode = 404;
          throw err;
        }
        if (existing.safeCollectionDeadline <= now || existing.status === 'Expired') {
          const err = new Error('This donation has expired and can no longer be requested.');
          err.statusCode = 400;
          throw err;
        }
        const err = new Error(
          `Insufficient available quantity. Only ${existing.availableQuantity} ${existing.quantityUnit} remaining.`
        );
        err.statusCode = 409;
        throw err;
      }

      if (updatedDonation.availableQuantity === 0) {
        updatedDonation.status = 'Requested';
        await updatedDonation.save(session ? { session } : {});
      }

      const [reqDoc] = await FoodRequest.create(
        [
          {
            donation: updatedDonation._id,
            restaurant: updatedDonation.restaurant,
            ngo: ngo._id,
            ngoUser: req.user._id,
            beneficiary: beneficiaryDoc ? beneficiaryDoc._id : null,
            requestedQuantity: qty,
            quantityUnit: updatedDonation.quantityUnit,
            numberOfBeneficiaries: Number(numberOfBeneficiaries) || beneficiaryDoc?.estimatedPeople || 10,
            beneficiaryLocation: resolvedLocation,
            requiredDeliveryTime: new Date(requiredDeliveryTime || updatedDonation.safeCollectionDeadline),
            additionalInstructions: additionalInstructions || '',
            status: 'Request Pending',
          },
        ],
        session ? { session } : {}
      );

      createdRequest = reqDoc;
      await NGO.findByIdAndUpdate(ngo._id, { $inc: { totalRequests: 1 } }, session ? { session } : {});
    });

    const io = req.app.get('io');
    await createAndDispatchNotification({
      io,
      recipientId: updatedDonation.donorUser,
      type: 'FOOD_REQUEST',
      title: 'New Food Request Received',
      message: `${ngo.ngoName} requested ${qty} ${updatedDonation.quantityUnit} of "${updatedDonation.foodName}".`,
      relatedModel: 'FoodRequest',
      relatedId: createdRequest._id,
      sendEmail: true,
    });

    const populated = await FoodRequest.findById(createdRequest._id)
      .populate('donation', 'foodName quantityUnit availableQuantity safeCollectionDeadline pickupAddress')
      .populate('restaurant', 'restaurantName city contactPhone')
      .populate('beneficiary', 'name category address');

    res.status(201).json({
      message: 'Food request submitted and quantity reserved successfully.',
      foodRequest: populated,
      remainingAvailableQuantity: updatedDonation.availableQuantity,
    });
  } catch (err) {
    next(err);
  }
};

exports.getMyRequests = async (req, res, next) => {
  try {
    const requests = await FoodRequest.find({ ngoUser: req.user._id })
      .populate('donation', 'foodName foodCategory dietaryType foodImage pickupAddress safeCollectionDeadline quantityUnit')
      .populate('restaurant', 'restaurantName city contactPhone businessAddress')
      .populate('beneficiary', 'name category address estimatedPeople')
      .sort({ createdAt: -1 })
      .lean();

    const requestIds = requests.map((r) => r._id);
    const pickups = await Pickup.find({ foodRequest: { $in: requestIds } })
      .populate({
        path: 'volunteer',
        select: 'contactNumber vehicleType availability locationSharingEnabled currentLocation user',
        populate: { path: 'user', select: 'fullName phone' },
      })
      .lean();

    const pickupMap = new Map(pickups.map((p) => [p.foodRequest.toString(), p]));
    const enriched = requests.map((r) => ({
      ...r,
      pickup: pickupMap.get(r._id.toString()) || null,
    }));

    res.json({ requests: enriched });
  } catch (err) {
    next(err);
  }
};

exports.getRestaurantRequests = async (req, res, next) => {
  try {
    const myDonations = await Donation.find({ donorUser: req.user._id }).select('_id');
    const donationIds = myDonations.map((d) => d._id);

    const requests = await FoodRequest.find({ donation: { $in: donationIds } })
      .populate('donation', 'foodName quantity quantityUnit availableQuantity safeCollectionDeadline')
      .populate('ngo', 'ngoName organizationType city contactPhone verificationStatus')
      .populate('beneficiary', 'name category address estimatedPeople')
      .sort({ createdAt: -1 })
      .lean();

    const requestIds = requests.map((r) => r._id);
    const pickups = await Pickup.find({ foodRequest: { $in: requestIds } })
      .populate({
        path: 'volunteer',
        select: 'contactNumber vehicleType user',
        populate: { path: 'user', select: 'fullName phone' },
      })
      .lean();

    const pickupMap = new Map(pickups.map((p) => [p.foodRequest.toString(), p]));
    const enriched = requests.map((r) => ({
      ...r,
      pickup: pickupMap.get(r._id.toString()) || null,
    }));

    res.json({ requests: enriched });
  } catch (err) {
    next(err);
  }
};

exports.respondToRequest = async (req, res, next) => {
  try {
    const { action, rejectionReason } = req.body;
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Action must be either "approve" or "reject".' });
    }

    const foodRequest = await FoodRequest.findById(req.params.id).populate('donation');
    if (!foodRequest) {
      return res.status(404).json({ message: 'Food request not found.' });
    }

    if (
      req.user.role !== 'ADMIN' &&
      foodRequest.donation.donorUser.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: 'You do not own this donation.' });
    }

    if (foodRequest.status !== 'Request Pending') {
      return res.status(400).json({ message: `Request is already in '${foodRequest.status}' status.` });
    }

    const io = req.app.get('io');

    if (action === 'approve') {
      const qrToken = generateSecureQrToken();
      const qrCodeDataUrl = await generateQrDataUrl(qrToken);

      foodRequest.status = 'Request Approved';
      foodRequest.approvedAt = new Date();
      foodRequest.approvedBy = req.user._id;
      await foodRequest.save();

      if (foodRequest.donation.availableQuantity === 0) {
        await Donation.findByIdAndUpdate(foodRequest.donation._id, { status: 'Approved' });
      }

      const pickup = await Pickup.create({
        foodRequest: foodRequest._id,
        donation: foodRequest.donation._id,
        restaurant: foodRequest.restaurant,
        ngo: foodRequest.ngo,
        qrToken,
        qrCodeDataUrl,
        status: 'Awaiting Volunteer',
      });

      await createAndDispatchNotification({
        io,
        recipientId: foodRequest.ngoUser,
        type: 'REQUEST_APPROVED',
        title: 'Food Request Approved & QR Generated',
        message: `Your request for ${foodRequest.requestedQuantity} ${foodRequest.quantityUnit} of "${foodRequest.donation.foodName}" was approved. You can now assign a volunteer.`,
        relatedModel: 'FoodRequest',
        relatedId: foodRequest._id,
        sendEmail: true,
      });

      return res.json({
        message: 'Food request approved and secure QR verification code generated.',
        foodRequest,
        pickup,
      });
    }

    // Reject flow: restore reserved quantity back to availableQuantity atomically
    await withOptionalTransaction(async (session) => {
      const opts = session ? { session, new: true } : { new: true };
      const restored = await Donation.findByIdAndUpdate(
        foodRequest.donation._id,
        {
          $inc: {
            availableQuantity: foodRequest.requestedQuantity,
            reservedQuantity: -foodRequest.requestedQuantity,
          },
        },
        opts
      );

      if (restored && restored.availableQuantity > 0 && restored.safeCollectionDeadline > new Date()) {
        restored.status = 'Available';
        await restored.save(session ? { session } : {});
      }

      foodRequest.status = 'Rejected';
      foodRequest.rejectionReason = rejectionReason || 'Request declined by restaurant.';
      await foodRequest.save(session ? { session } : {});
    });

    await createAndDispatchNotification({
      io,
      recipientId: foodRequest.ngoUser,
      type: 'REQUEST_REJECTED',
      title: 'Food Request Declined',
      message: `Your request for "${foodRequest.donation.foodName}" was declined.${rejectionReason ? ` Reason: ${rejectionReason}` : ''}`,
      relatedModel: 'FoodRequest',
      relatedId: foodRequest._id,
    });

    res.json({
      message: 'Food request rejected and reserved quantity restored.',
      foodRequest,
    });
  } catch (err) {
    next(err);
  }
};
