const Donation = require('../models/Donation');
const Restaurant = require('../models/Restaurant');
const { evaluateFoodSafety } = require('../config/foodSafety');
const { storeUploadedFile } = require('../config/cloudinary');
const { parseCoordinates, calculateDistanceKm } = require('../utils/geo');
const { syncExpiredDonations } = require('../utils/expiryJob');
const { notifyRoleUsers } = require('../utils/notifications');

exports.createDonation = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ user: req.user._id });
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant profile not found for this account.' });
    }

    const {
      foodName,
      description,
      foodCategory,
      dietaryType,
      quantity,
      quantityUnit,
      estimatedMeals,
      preparationTime,
      storageMethod,
      safeCollectionDeadline,
      handlingDetails,
      allergens,
      safetyAcknowledged,
      pickupAddress,
      city,
      lng,
      lat,
      pickupInstructions,
      isEmergencyContribution,
      relatedDisaster,
    } = req.body;

    const safetyEval = evaluateFoodSafety({
      foodCategory,
      preparationTime,
      safeCollectionDeadline,
      storageMethod,
      safetyAcknowledged: safetyAcknowledged === true || safetyAcknowledged === 'true',
    });

    if (!safetyEval.isValid) {
      return res.status(400).json({
        message: safetyEval.errors[0],
        errors: safetyEval.errors,
        warnings: safetyEval.warnings,
      });
    }

    const parsedQty = Number(quantity);
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      return res.status(400).json({ message: 'Quantity must be a positive number.' });
    }

    let foodImageUrl = '';
    if (req.file) {
      const stored = await storeUploadedFile(req.file, 'foodbridge/donations');
      foodImageUrl = stored?.url || '';
    }

    const fallbackCoords = restaurant.location?.coordinates || [78.4867, 17.385];
    const coordinates = parseCoordinates(lng, lat, fallbackCoords);

    const parsedAllergens = Array.isArray(allergens)
      ? allergens
      : typeof allergens === 'string' && allergens.trim()
      ? allergens.split(',').map((a) => a.trim()).filter(Boolean)
      : [];

    const donation = await Donation.create({
      restaurant: restaurant._id,
      donorUser: req.user._id,
      foodName,
      description,
      foodCategory,
      dietaryType,
      quantity: parsedQty,
      availableQuantity: parsedQty,
      reservedQuantity: 0,
      quantityUnit,
      estimatedMeals: Number(estimatedMeals) || Math.max(1, Math.round(parsedQty * 2.5)),
      preparationTime: new Date(preparationTime),
      storageMethod,
      safeCollectionDeadline: new Date(safeCollectionDeadline),
      handlingDetails: handlingDetails || '',
      allergens: parsedAllergens,
      safetyWarnings: safetyEval.warnings,
      safetyAcknowledged: true,
      humanVerificationRequired: true,
      foodImage: foodImageUrl,
      pickupAddress: pickupAddress || restaurant.businessAddress,
      city: city || restaurant.city,
      location: { type: 'Point', coordinates },
      pickupInstructions: pickupInstructions || '',
      status: 'Available',
      isEmergencyContribution: isEmergencyContribution === true || isEmergencyContribution === 'true',
      relatedDisaster: relatedDisaster || null,
    });

    await Restaurant.findByIdAndUpdate(restaurant._id, { $inc: { totalDonations: 1 } });

    const io = req.app.get('io');
    await notifyRoleUsers({
      io,
      role: 'NGO',
      type: 'NEW_DONATION',
      title: 'New Surplus Food Available',
      message: `${restaurant.restaurantName} listed ${parsedQty} ${quantityUnit} of ${foodName} in ${donation.city}.`,
      relatedModel: 'Donation',
      relatedId: donation._id,
    });

    const populated = await Donation.findById(donation._id).populate(
      'restaurant',
      'restaurantName restaurantType city averageRating reputationScore'
    );

    res.status(201).json({
      message: 'Surplus food donation listed successfully.',
      donation: populated,
      safetyWarnings: safetyEval.warnings,
    });
  } catch (err) {
    next(err);
  }
};

exports.getDonations = async (req, res, next) => {
  try {
    const io = req.app.get('io');
    await syncExpiredDonations(io);

    const {
      search,
      foodCategory,
      dietaryType,
      city,
      status,
      minQuantity,
      lat,
      lng,
      maxDistanceKm,
      sortBy = 'newest',
      includeDemo = 'true',
      page = 1,
      limit = 20,
    } = req.query;

    const filter = {};
    if (includeDemo === 'false') {
      filter.isDemoData = false;
    }
    if (status && status !== 'ALL') {
      filter.status = status;
    } else if (!status) {
      filter.status = 'Available';
      filter.safeCollectionDeadline = { $gt: new Date() };
      filter.availableQuantity = { $gt: 0 };
    }
    if (foodCategory && foodCategory !== 'ALL') filter.foodCategory = foodCategory;
    if (dietaryType && dietaryType !== 'ALL') filter.dietaryType = dietaryType;
    if (city) filter.city = new RegExp(city.trim(), 'i');
    if (minQuantity) filter.availableQuantity = { $gte: Number(minQuantity) };

    if (search) {
      const rx = new RegExp(search.trim(), 'i');
      filter.$or = [{ foodName: rx }, { description: rx }, { city: rx }, { pickupAddress: rx }];
    }

    const userLat = lat !== undefined ? Number(lat) : null;
    const userLng = lng !== undefined ? Number(lng) : null;
    const hasCoords = Number.isFinite(userLat) && Number.isFinite(userLng);

    const rawDonations = await Donation.find(filter)
      .populate('restaurant', 'restaurantName restaurantType city averageRating reputationScore contactPhone')
      .sort(sortBy === 'urgency' ? { safeCollectionDeadline: 1 } : { createdAt: -1 })
      .lean();

    let enriched = rawDonations.map((d) => {
      const coords = d.location?.coordinates;
      const distanceKm =
        hasCoords && Array.isArray(coords) && coords.length === 2
          ? calculateDistanceKm(userLat, userLng, coords[1], coords[0])
          : null;
      return { ...d, distanceKm };
    });

    if (hasCoords && maxDistanceKm) {
      const maxD = Number(maxDistanceKm);
      if (Number.isFinite(maxD) && maxD > 0) {
        enriched = enriched.filter((d) => d.distanceKm !== null && d.distanceKm <= maxD);
      }
    }

    if (sortBy === 'distance' && hasCoords) {
      enriched.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
    } else if (sortBy === 'urgency') {
      enriched.sort((a, b) => new Date(a.safeCollectionDeadline) - new Date(b.safeCollectionDeadline));
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const total = enriched.length;
    const paginated = enriched.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    res.json({
      donations: paginated,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getMyDonations = async (req, res, next) => {
  try {
    await syncExpiredDonations(req.app.get('io'));
    const donations = await Donation.find({ donorUser: req.user._id })
      .populate('restaurant', 'restaurantName city')
      .sort({ createdAt: -1 });
    res.json({ donations });
  } catch (err) {
    next(err);
  }
};

exports.getDonationById = async (req, res, next) => {
  try {
    await syncExpiredDonations(req.app.get('io'));
    const donation = await Donation.findById(req.params.id)
      .populate('restaurant', 'restaurantName restaurantType businessAddress city state contactPhone averageRating reputationScore totalDonations successfulDonations')
      .populate('relatedDisaster', 'disasterName disasterType priorityLevel affectedLocation');

    if (!donation) {
      return res.status(404).json({ message: 'Donation not found.' });
    }
    res.json({ donation });
  } catch (err) {
    next(err);
  }
};

exports.cancelDonation = async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ message: 'Donation not found.' });
    }
    if (req.user.role !== 'ADMIN' && donation.donorUser.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to cancel this donation.' });
    }
    if (['Picked Up', 'Delivered', 'Cancelled', 'Expired'].includes(donation.status)) {
      return res.status(400).json({ message: `Cannot cancel a donation in '${donation.status}' status.` });
    }

    donation.status = 'Cancelled';
    donation.availableQuantity = 0;
    await donation.save();

    await Restaurant.findByIdAndUpdate(donation.restaurant, { $inc: { cancelledDonations: 1 } });

    res.json({ message: 'Donation cancelled successfully.', donation });
  } catch (err) {
    next(err);
  }
};
