const Pickup = require('../models/Pickup');
const Delivery = require('../models/Delivery');
const FoodRequest = require('../models/FoodRequest');
const Donation = require('../models/Donation');
const Volunteer = require('../models/Volunteer');
const NGO = require('../models/NGO');
const Restaurant = require('../models/Restaurant');
const Beneficiary = require('../models/Beneficiary');
const { extractTokenFromScan } = require('../utils/qr');
const { parseCoordinates } = require('../utils/geo');
const { createAndDispatchNotification } = require('../utils/notifications');

async function finalizeSuccessfulDelivery({ pickup, foodRequest, donation, verifiedByUserId, conditionOnArrival = 'Good', notes = '', io }) {
  const now = new Date();
  const servingKg = Number(process.env.MEAL_SERVING_SIZE_KG || 0.4);
  const estMeals =
    foodRequest.quantityUnit === 'meals'
      ? Math.round(foodRequest.requestedQuantity)
      : foodRequest.quantityUnit === 'packets'
      ? Math.round(foodRequest.requestedQuantity)
      : Math.max(1, Math.round(foodRequest.requestedQuantity / servingKg));

  pickup.status = 'Successfully Delivered';
  pickup.deliveredAt = pickup.deliveredAt || now;
  await pickup.save();

  foodRequest.status = 'Successfully Delivered';
  await foodRequest.save();

  // Mark donation as Delivered if all available quantity has been exhausted/reserved and no pending requests remain
  const openRequests = await FoodRequest.countDocuments({
    donation: donation._id,
    status: { $nin: ['Successfully Delivered', 'Rejected', 'Cancelled'] },
  });
  if (donation.availableQuantity === 0 && openRequests === 0) {
    donation.status = 'Delivered';
    await donation.save();
  }

  let delivery = await Delivery.findOne({ pickup: pickup._id });
  if (!delivery) {
    delivery = await Delivery.create({
      pickup: pickup._id,
      foodRequest: foodRequest._id,
      donation: donation._id,
      restaurant: foodRequest.restaurant,
      ngo: foodRequest.ngo,
      beneficiary: foodRequest.beneficiary || null,
      volunteer: pickup.volunteer || null,
      quantityDelivered: foodRequest.requestedQuantity,
      quantityUnit: foodRequest.quantityUnit,
      estimatedMealsDelivered: estMeals,
      deliveredAt: now,
      ngoConfirmed: Boolean(verifiedByUserId && verifiedByUserId.toString() === foodRequest.ngoUser.toString()),
      ngoConfirmedAt:
        verifiedByUserId && verifiedByUserId.toString() === foodRequest.ngoUser.toString() ? now : null,
      ngoConfirmedBy:
        verifiedByUserId && verifiedByUserId.toString() === foodRequest.ngoUser.toString()
          ? verifiedByUserId
          : null,
      conditionOnArrival,
      notes,
    });

    await Restaurant.findByIdAndUpdate(foodRequest.restaurant, {
      $inc: { successfulDonations: 1 },
    });
    await NGO.findByIdAndUpdate(foodRequest.ngo, {
      $inc: { successfulDeliveries: 1 },
    });
    if (foodRequest.beneficiary) {
      await Beneficiary.findByIdAndUpdate(foodRequest.beneficiary, {
        $inc: { distributionCount: 1, totalMealsReceived: estMeals },
      });
    }
    if (pickup.volunteer) {
      const onTime = !foodRequest.requiredDeliveryTime || now <= new Date(foodRequest.requiredDeliveryTime);
      await Volunteer.findByIdAndUpdate(pickup.volunteer, {
        $set: {
          availability: 'AVAILABLE',
          activeAssignmentId: null,
          locationSharingEnabled: false,
        },
        $inc: {
          completedDeliveries: 1,
          onTimeDeliveries: onTime ? 1 : 0,
        },
      });
    }
  }

  await createAndDispatchNotification({
    io,
    recipientId: donation.donorUser,
    type: 'DELIVERY_CONFIRMED',
    title: 'Food Successfully Delivered',
    message: `${foodRequest.requestedQuantity} ${foodRequest.quantityUnit} of "${donation.foodName}" has been delivered.`,
    relatedModel: 'Pickup',
    relatedId: pickup._id,
  });

  await createAndDispatchNotification({
    io,
    recipientId: foodRequest.ngoUser,
    type: 'DELIVERY_CONFIRMED',
    title: 'Delivery Completed',
    message: `Delivery for "${donation.foodName}" is complete. Please confirm and leave feedback if not already confirmed.`,
    relatedModel: 'Pickup',
    relatedId: pickup._id,
  });

  return delivery;
}

exports.getAvailableVolunteers = async (req, res, next) => {
  try {
    const { city, availability } = req.query;
    const filter = {};
    if (city) filter.city = new RegExp(city.trim(), 'i');
    if (availability && availability !== 'ALL') filter.availability = availability;

    const volunteers = await Volunteer.find(filter)
      .populate('user', 'fullName email phone city isSuspended')
      .sort({ availability: 1, completedDeliveries: -1 });

    res.json({
      volunteers: volunteers.filter((v) => v.user && !v.user.isSuspended),
    });
  } catch (err) {
    next(err);
  }
};

exports.assignVolunteer = async (req, res, next) => {
  try {
    const { pickupId } = req.params;
    const { volunteerId } = req.body;

    const pickup = await Pickup.findById(pickupId).populate('foodRequest').populate('donation');
    if (!pickup) {
      return res.status(404).json({ message: 'Pickup record not found.' });
    }

    const ngo = await NGO.findById(pickup.ngo);
    const isNgoOwner = ngo && ngo.user.toString() === req.user._id.toString();
    const isDonorOwner = pickup.donation.donorUser.toString() === req.user._id.toString();

    if (req.user.role !== 'ADMIN' && !isNgoOwner && !isDonorOwner) {
      return res.status(403).json({ message: 'Not authorized to assign a volunteer to this pickup.' });
    }

    const volunteer = await Volunteer.findById(volunteerId).populate('user');
    if (!volunteer) {
      return res.status(404).json({ message: 'Volunteer not found.' });
    }

    pickup.volunteer = volunteer._id;
    pickup.volunteerUser = volunteer.user._id;
    pickup.status = 'Volunteer Assigned';
    pickup.assignedAt = new Date();
    await pickup.save();

    await FoodRequest.findByIdAndUpdate(pickup.foodRequest._id, { status: 'Volunteer Assigned' });
    await Donation.findByIdAndUpdate(pickup.donation._id, { status: 'Pickup Assigned' });

    volunteer.availability = 'ON_DELIVERY';
    volunteer.activeAssignmentId = pickup._id;
    await volunteer.save();

    const io = req.app.get('io');
    await createAndDispatchNotification({
      io,
      recipientId: volunteer.user._id,
      type: 'VOLUNTEER_ASSIGNED',
      title: 'New Pickup Assignment',
      message: `You have been assigned to collect "${pickup.donation.foodName}" from ${pickup.donation.pickupAddress}.`,
      relatedModel: 'Pickup',
      relatedId: pickup._id,
      sendEmail: true,
    });

    if (io) {
      io.to(`pickup:${pickup._id}`).emit('tracking:update', { pickupId: pickup._id, status: pickup.status });
    }

    res.json({ message: 'Volunteer assigned successfully.', pickup });
  } catch (err) {
    next(err);
  }
};

exports.getVolunteerAssignments = async (req, res, next) => {
  try {
    const volunteer = await Volunteer.findOne({ user: req.user._id });
    if (!volunteer) {
      return res.status(404).json({ message: 'Volunteer profile not found.' });
    }

    const myPickups = await Pickup.find({ volunteer: volunteer._id })
      .populate('donation', 'foodName quantityUnit pickupAddress city location safeCollectionDeadline foodImage')
      .populate('restaurant', 'restaurantName contactPhone businessAddress location')
      .populate('ngo', 'ngoName contactPhone address location')
      .populate('foodRequest', 'requestedQuantity quantityUnit numberOfBeneficiaries beneficiaryLocation requiredDeliveryTime status')
      .sort({ createdAt: -1 });

    // Also show approved pickups awaiting a volunteer so volunteers can self-claim
    const openPickups = await Pickup.find({ volunteer: null, status: 'Awaiting Volunteer' })
      .populate('donation', 'foodName quantityUnit pickupAddress city location safeCollectionDeadline')
      .populate('restaurant', 'restaurantName contactPhone businessAddress')
      .populate('ngo', 'ngoName contactPhone address')
      .populate('foodRequest', 'requestedQuantity quantityUnit numberOfBeneficiaries beneficiaryLocation requiredDeliveryTime')
      .sort({ createdAt: -1 });

    res.json({ volunteer, myPickups, openPickups });
  } catch (err) {
    next(err);
  }
};

exports.acceptOpenPickup = async (req, res, next) => {
  try {
    const volunteer = await Volunteer.findOne({ user: req.user._id });
    if (!volunteer) {
      return res.status(404).json({ message: 'Volunteer profile not found.' });
    }

    const pickup = await Pickup.findOneAndUpdate(
      { _id: req.params.pickupId, volunteer: null, status: 'Awaiting Volunteer' },
      {
        $set: {
          volunteer: volunteer._id,
          volunteerUser: req.user._id,
          status: 'Volunteer Assigned',
          acceptedAt: new Date(),
        },
      },
      { new: true }
    ).populate('donation');

    if (!pickup) {
      return res.status(409).json({ message: 'This pickup has already been claimed by another volunteer.' });
    }

    await FoodRequest.findByIdAndUpdate(pickup.foodRequest, { status: 'Volunteer Assigned' });
    await Donation.findByIdAndUpdate(pickup.donation._id, { status: 'Pickup Assigned' });

    volunteer.availability = 'ON_DELIVERY';
    volunteer.activeAssignmentId = pickup._id;
    await volunteer.save();

    res.json({ message: 'Assignment accepted successfully.', pickup });
  } catch (err) {
    next(err);
  }
};

exports.updatePickupStatus = async (req, res, next) => {
  try {
    const { pickupId } = req.params;
    const { status, notes } = req.body;

    const pickup = await Pickup.findById(pickupId).populate('foodRequest').populate('donation');
    if (!pickup) {
      return res.status(404).json({ message: 'Pickup not found.' });
    }

    const isAssignedVolunteer =
      pickup.volunteerUser && pickup.volunteerUser.toString() === req.user._id.toString();
    if (req.user.role !== 'ADMIN' && !isAssignedVolunteer) {
      return res.status(403).json({ message: 'Only the assigned volunteer can update pickup status.' });
    }

    const allowedTransitions = {
      'Volunteer Assigned': ['Pickup Started'],
      'Pickup Started': ['Food Picked Up'],
      'Food Picked Up': ['Delivery In Progress'],
      'Delivery In Progress': ['Successfully Delivered'],
    };

    const allowedNext = allowedTransitions[pickup.status] || [];
    if (!allowedNext.includes(status)) {
      return res.status(400).json({
        message: `Invalid transition from '${pickup.status}' to '${status}'. Allowed: ${allowedNext.join(', ') || 'none'}.`,
      });
    }

    const now = new Date();
    pickup.status = status;
    if (notes) pickup.notes = notes;
    if (status === 'Pickup Started') {
      pickup.acceptedAt = pickup.acceptedAt || now;
      pickup.pickupStartedAt = now;
    } else if (status === 'Food Picked Up') {
      pickup.pickedUpAt = now;
      await Donation.findByIdAndUpdate(pickup.donation._id, { status: 'Picked Up' });
    } else if (status === 'Delivery In Progress') {
      pickup.deliveryStartedAt = now;
    }

    await pickup.save();
    await FoodRequest.findByIdAndUpdate(pickup.foodRequest._id, { status });

    const io = req.app.get('io');
    if (status === 'Successfully Delivered') {
      await finalizeSuccessfulDelivery({
        pickup,
        foodRequest: pickup.foodRequest,
        donation: pickup.donation,
        verifiedByUserId: req.user._id,
        notes,
        io,
      });
    }

    if (io) {
      io.to(`pickup:${pickup._id}`).emit('tracking:update', {
        pickupId: pickup._id,
        status: pickup.status,
        updatedAt: now,
      });
    }

    res.json({ message: `Status updated to '${status}'.`, pickup });
  } catch (err) {
    next(err);
  }
};

exports.verifyQr = async (req, res, next) => {
  try {
    const { rawQrData, phase = 'pickup' } = req.body;
    const token = extractTokenFromScan(rawQrData);
    if (!token) {
      return res.status(400).json({ message: 'Valid QR token is required.' });
    }
    if (!['pickup', 'delivery'].includes(phase)) {
      return res.status(400).json({ message: 'Verification phase must be "pickup" or "delivery".' });
    }

    const pickup = await Pickup.findOne({ qrToken: token })
      .populate('foodRequest')
      .populate('donation');

    if (!pickup) {
      return res.status(404).json({ message: 'Invalid QR code. No matching donation pickup found.' });
    }

    const now = new Date();
    const io = req.app.get('io');

    if (phase === 'pickup') {
      if (pickup.qrPickupVerified) {
        return res.status(409).json({
          message: 'Duplicate scan prevented: Pickup QR has already been verified.',
          verifiedAt: pickup.qrPickupVerifiedAt,
        });
      }
      pickup.qrPickupVerified = true;
      pickup.qrPickupVerifiedAt = now;
      pickup.qrPickupVerifiedBy = req.user._id;
      pickup.pickedUpAt = pickup.pickedUpAt || now;
      pickup.pickupStartedAt = pickup.pickupStartedAt || now;
      pickup.status = 'Food Picked Up';
      await pickup.save();

      await FoodRequest.findByIdAndUpdate(pickup.foodRequest._id, { status: 'Food Picked Up' });
      await Donation.findByIdAndUpdate(pickup.donation._id, { status: 'Picked Up' });

      await createAndDispatchNotification({
        io,
        recipientId: pickup.donation.donorUser,
        type: 'PICKUP_CONFIRMED',
        title: 'QR Pickup Verified',
        message: `Food pickup for "${pickup.donation.foodName}" was verified via QR code.`,
        relatedModel: 'Pickup',
        relatedId: pickup._id,
      });

      if (io) {
        io.to(`pickup:${pickup._id}`).emit('tracking:update', {
          pickupId: pickup._id,
          status: pickup.status,
          qrPickupVerified: true,
        });
      }

      return res.json({
        message: 'Pickup QR verified! Status updated to Food Picked Up.',
        pickup,
      });
    }

    // Delivery verification phase
    if (!pickup.qrPickupVerified) {
      return res.status(400).json({
        message: 'Pickup QR must be verified before confirming delivery.',
      });
    }
    if (pickup.qrDeliveryVerified) {
      return res.status(409).json({
        message: 'Duplicate scan prevented: Delivery QR has already been verified.',
        verifiedAt: pickup.qrDeliveryVerifiedAt,
      });
    }

    pickup.qrDeliveryVerified = true;
    pickup.qrDeliveryVerifiedAt = now;
    pickup.qrDeliveryVerifiedBy = req.user._id;

    const delivery = await finalizeSuccessfulDelivery({
      pickup,
      foodRequest: pickup.foodRequest,
      donation: pickup.donation,
      verifiedByUserId: req.user._id,
      io,
    });

    if (io) {
      io.to(`pickup:${pickup._id}`).emit('tracking:update', {
        pickupId: pickup._id,
        status: 'Successfully Delivered',
        qrDeliveryVerified: true,
      });
    }

    res.json({
      message: 'Delivery QR verified! Donation marked Successfully Delivered.',
      pickup,
      delivery,
    });
  } catch (err) {
    next(err);
  }
};

exports.confirmDeliveryByNgo = async (req, res, next) => {
  try {
    const { pickupId } = req.params;
    const { conditionOnArrival = 'Good', notes = '' } = req.body;

    const pickup = await Pickup.findById(pickupId).populate('foodRequest').populate('donation');
    if (!pickup) {
      return res.status(404).json({ message: 'Pickup not found.' });
    }
    if (
      req.user.role !== 'ADMIN' &&
      pickup.foodRequest.ngoUser.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: 'Only the requesting NGO can confirm delivery receipt.' });
    }

    const io = req.app.get('io');
    const delivery = await finalizeSuccessfulDelivery({
      pickup,
      foodRequest: pickup.foodRequest,
      donation: pickup.donation,
      verifiedByUserId: req.user._id,
      conditionOnArrival,
      notes,
      io,
    });

    delivery.ngoConfirmed = true;
    delivery.ngoConfirmedAt = new Date();
    delivery.ngoConfirmedBy = req.user._id;
    delivery.conditionOnArrival = conditionOnArrival;
    if (notes) delivery.notes = notes;
    await delivery.save();

    res.json({ message: 'Delivery receipt confirmed by NGO.', delivery, pickup });
  } catch (err) {
    next(err);
  }
};

exports.updateVolunteerLocation = async (req, res, next) => {
  try {
    const { pickupId } = req.params;
    const { lng, lat, locationSharingEnabled } = req.body;

    const volunteer = await Volunteer.findOne({ user: req.user._id });
    if (!volunteer) {
      return res.status(404).json({ message: 'Volunteer profile not found.' });
    }

    if (locationSharingEnabled !== undefined) {
      volunteer.locationSharingEnabled = Boolean(locationSharingEnabled);
    }

    const pickup = await Pickup.findById(pickupId);
    if (!pickup || pickup.volunteer?.toString() !== volunteer._id.toString()) {
      return res.status(403).json({ message: 'You are not assigned to this active pickup.' });
    }

    if (!['Volunteer Assigned', 'Pickup Started', 'Food Picked Up', 'Delivery In Progress'].includes(pickup.status)) {
      return res.status(400).json({ message: 'Location sharing is only available during an active assignment.' });
    }

    if (!volunteer.locationSharingEnabled) {
      await volunteer.save();
      return res.json({ message: 'Location sharing is disabled.', locationSharingEnabled: false });
    }

    const coords = parseCoordinates(lng, lat);
    volunteer.currentLocation = { type: 'Point', coordinates: coords };
    await volunteer.save();

    pickup.liveLocation = { coordinates: coords, updatedAt: new Date() };
    await pickup.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`pickup:${pickup._id}`).emit('volunteer:location', {
        pickupId: pickup._id,
        coordinates: coords,
        updatedAt: pickup.liveLocation.updatedAt,
      });
    }

    res.json({
      message: 'Live location updated.',
      coordinates: coords,
      locationSharingEnabled: true,
    });
  } catch (err) {
    next(err);
  }
};

exports.getPickupDetails = async (req, res, next) => {
  try {
    const pickup = await Pickup.findById(req.params.pickupId)
      .populate('donation')
      .populate('restaurant', 'restaurantName businessAddress city contactPhone location')
      .populate('ngo', 'ngoName address city contactPhone location')
      .populate('foodRequest')
      .populate({
        path: 'volunteer',
        select: 'vehicleType contactNumber availability locationSharingEnabled user',
        populate: { path: 'user', select: 'fullName phone' },
      })
      .lean();

    if (!pickup) {
      return res.status(404).json({ message: 'Pickup record not found.' });
    }

    // Privacy guard: expose volunteer liveLocation only during active assignment & explicit consent
    const isActive = ['Volunteer Assigned', 'Pickup Started', 'Food Picked Up', 'Delivery In Progress'].includes(
      pickup.status
    );
    if (!isActive || !pickup.volunteer?.locationSharingEnabled) {
      delete pickup.liveLocation;
    }

    const delivery = await Delivery.findOne({ pickup: pickup._id }).populate('beneficiary', 'name category address');

    res.json({ pickup, delivery });
  } catch (err) {
    next(err);
  }
};
