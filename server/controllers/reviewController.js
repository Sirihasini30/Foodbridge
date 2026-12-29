const Review = require('../models/Review');
const FoodRequest = require('../models/FoodRequest');
const Pickup = require('../models/Pickup');
const Restaurant = require('../models/Restaurant');
const Volunteer = require('../models/Volunteer');

async function recalculateRestaurantReputation(restaurantId) {
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) return;
  const reviews = await Review.find({ targetRestaurant: restaurantId });
  const totalReviews = reviews.length;
  const avgRating =
    totalReviews > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(2))
      : 0;

  const successRate =
    restaurant.totalDonations > 0
      ? (restaurant.successfulDonations / restaurant.totalDonations) * 40
      : 35;
  const cancellationPenalty = Math.min(25, restaurant.cancelledDonations * 5);
  const ratingPoints = totalReviews > 0 ? (avgRating / 5) * 60 : 55;
  const reputationScore = Math.max(0, Math.min(100, Math.round(ratingPoints + successRate - cancellationPenalty)));

  restaurant.averageRating = avgRating;
  restaurant.totalReviews = totalReviews;
  restaurant.reputationScore = reputationScore;
  await restaurant.save();
}

exports.createReview = async (req, res, next) => {
  try {
    const { foodRequestId, rating, foodQualityRating, onTimePickup = true, comment = '' } = req.body;
    const foodRequest = await FoodRequest.findById(foodRequestId).populate('donation');
    if (!foodRequest) {
      return res.status(404).json({ message: 'Food request transaction not found.' });
    }
    if (foodRequest.status !== 'Successfully Delivered') {
      return res.status(400).json({ message: 'Reviews can only be submitted after delivery completion.' });
    }

    const isNgoReviewer =
      req.user.role === 'NGO' && foodRequest.ngoUser.toString() === req.user._id.toString();
    const isRestReviewer =
      req.user.role === 'RESTAURANT' &&
      foodRequest.donation.donorUser.toString() === req.user._id.toString();

    if (!isNgoReviewer && !isRestReviewer) {
      return res.status(403).json({ message: 'You are not a participant in this transaction.' });
    }

    const pickup = await Pickup.findOne({ foodRequest: foodRequest._id });

    const review = await Review.create({
      foodRequest: foodRequest._id,
      reviewer: req.user._id,
      reviewerRole: req.user.role,
      targetRestaurant: isNgoReviewer ? foodRequest.restaurant : null,
      targetVolunteer: pickup?.volunteer || null,
      rating: Number(rating),
      foodQualityRating: foodQualityRating ? Number(foodQualityRating) : null,
      onTimePickup: Boolean(onTimePickup),
      comment,
    });

    if (isNgoReviewer) {
      await recalculateRestaurantReputation(foodRequest.restaurant);
    }

    if (pickup?.volunteer) {
      const vol = await Volunteer.findById(pickup.volunteer);
      if (vol) {
        const onTimeRatio =
          vol.completedDeliveries > 0 ? vol.onTimeDeliveries / vol.completedDeliveries : 1;
        vol.reputationScore = Math.max(50, Math.min(100, Math.round(70 + onTimeRatio * 30)));
        await vol.save();
      }
    }

    res.status(201).json({ message: 'Feedback submitted successfully.', review });
  } catch (err) {
    next(err);
  }
};

exports.getRestaurantReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ targetRestaurant: req.params.restaurantId })
      .populate('reviewer', 'fullName role')
      .sort({ createdAt: -1 });
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
};

exports.getMyReviews = async (req, res, next) => {
  try {
    let filter = { reviewer: req.user._id };
    if (req.user.role === 'RESTAURANT') {
      const rest = await Restaurant.findOne({ user: req.user._id });
      if (rest) {
        filter = { $or: [{ reviewer: req.user._id }, { targetRestaurant: rest._id }] };
      }
    }
    const reviews = await Review.find(filter)
      .populate('reviewer', 'fullName role')
      .populate('targetRestaurant', 'restaurantName')
      .sort({ createdAt: -1 });
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
};
