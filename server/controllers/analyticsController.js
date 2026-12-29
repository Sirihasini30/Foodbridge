const Donation = require('../models/Donation');
const Delivery = require('../models/Delivery');
const FoodRequest = require('../models/FoodRequest');
const Restaurant = require('../models/Restaurant');
const NGO = require('../models/NGO');
const Volunteer = require('../models/Volunteer');
const Beneficiary = require('../models/Beneficiary');
const EmergencyRequest = require('../models/EmergencyRequest');

exports.getOverviewAnalytics = async (req, res, next) => {
  try {
    const includeDemo = req.query.includeDemo !== 'false';
    const demoFilter = includeDemo ? {} : { isDemoData: false };
    const servingSizeKg = Number(process.env.MEAL_SERVING_SIZE_KG || 0.4);

    const [
      totalDonationsCount,
      successfulDonationsCount,
      cancelledDonationsCount,
      pendingRequestsCount,
      totalRestaurants,
      totalNGOs,
      activeVolunteers,
      beneficiariesReachedAgg,
      emergencyDonationsCount,
      emergencyRequestsCount,
      donatedQuantityAgg,
      distributedAgg,
      monthlyDonations,
      categoryBreakdown,
    ] = await Promise.all([
      Donation.countDocuments(demoFilter),
      Donation.countDocuments({ ...demoFilter, status: 'Delivered' }),
      Donation.countDocuments({ ...demoFilter, status: 'Cancelled' }),
      FoodRequest.countDocuments({ ...demoFilter, status: 'Request Pending' }),
      Restaurant.countDocuments(demoFilter),
      NGO.countDocuments(demoFilter),
      Volunteer.countDocuments({ ...demoFilter, availability: { $in: ['AVAILABLE', 'ON_DELIVERY'] } }),
      Beneficiary.aggregate([
        { $match: demoFilter },
        { $group: { _id: null, totalPeople: { $sum: '$estimatedPeople' }, count: { $sum: 1 } } },
      ]),
      Donation.countDocuments({ ...demoFilter, isEmergencyContribution: true }),
      EmergencyRequest.countDocuments(demoFilter),
      Donation.aggregate([
        { $match: { ...demoFilter, status: { $ne: 'Cancelled' } } },
        {
          $group: {
            _id: null,
            totalQuantity: { $sum: '$quantity' },
            totalEstimatedMeals: { $sum: '$estimatedMeals' },
          },
        },
      ]),
      Delivery.aggregate([
        { $match: demoFilter },
        {
          $group: {
            _id: null,
            totalDeliveredQuantity: { $sum: '$quantityDelivered' },
            totalEstimatedMealsDelivered: { $sum: '$estimatedMealsDelivered' },
            deliveriesCount: { $sum: 1 },
          },
        },
      ]),
      Donation.aggregate([
        { $match: demoFilter },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            donations: { $sum: 1 },
            quantity: { $sum: '$quantity' },
            estimatedMeals: { $sum: '$estimatedMeals' },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 },
      ]),
      Donation.aggregate([
        { $match: demoFilter },
        {
          $group: {
            _id: '$foodCategory',
            count: { $sum: 1 },
            quantity: { $sum: '$quantity' },
          },
        },
        { $sort: { count: -1 } },
      ]),
    ]);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyReport = monthlyDonations.map((m) => ({
      period: `${monthNames[(m._id.month - 1) % 12]} ${m._id.year}`,
      donations: m.donations,
      quantity: Number(m.quantity.toFixed(1)),
      estimatedMeals: m.estimatedMeals,
    }));

    const totalFoodDonated = Number((donatedQuantityAgg[0]?.totalQuantity || 0).toFixed(2));
    const totalFoodDistributed = Number((distributedAgg[0]?.totalDeliveredQuantity || 0).toFixed(2));
    const estimatedMealsDonated = donatedQuantityAgg[0]?.totalEstimatedMeals || 0;
    const estimatedMealsDistributed = distributedAgg[0]?.totalEstimatedMealsDelivered || 0;

    res.json({
      analytics: {
        totalFoodDonated,
        totalFoodDistributed,
        totalSuccessfulDonations: Math.max(successfulDonationsCount, distributedAgg[0]?.deliveriesCount || 0),
        totalDonations: totalDonationsCount,
        totalRegisteredRestaurants: totalRestaurants,
        totalRegisteredNGOs: totalNGOs,
        totalActiveVolunteers: activeVolunteers,
        totalBeneficiariesReached: beneficiariesReachedAgg[0]?.totalPeople || 0,
        totalBeneficiaryLocations: beneficiariesReachedAgg[0]?.count || 0,
        totalEmergencyDonations: emergencyDonationsCount + emergencyRequestsCount,
        pendingRequests: pendingRequestsCount,
        cancelledDonations: cancelledDonationsCount,
        estimatedMealsDonated,
        estimatedMealsDistributed,
        // Estimate metadata
        assumptions: {
          isEstimate: true,
          servingSizeKg,
          disclaimer: `Meal counts and environmental impact metrics are estimates based on an assumed ${servingSizeKg} kg per meal serving.`,
          estimatedCo2AvoidedKg: Number((totalFoodDistributed * 2.5).toFixed(1)),
        },
        monthlyReport,
        categoryBreakdown: categoryBreakdown.map((c) => ({
          category: c._id,
          count: c.count,
          quantity: Number(c.quantity.toFixed(1)),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getDonationHistory = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'RESTAURANT') {
      const rest = await Restaurant.findOne({ user: req.user._id });
      if (rest) filter.restaurant = rest._id;
    } else if (req.user.role === 'NGO') {
      const ngo = await NGO.findOne({ user: req.user._id });
      if (ngo) filter.ngo = ngo._id;
    } else if (req.user.role === 'VOLUNTEER') {
      const vol = await Volunteer.findOne({ user: req.user._id });
      if (vol) filter.volunteer = vol._id;
    }

    const deliveries = await Delivery.find(filter)
      .populate('donation', 'foodName foodCategory dietaryType foodImage')
      .populate('restaurant', 'restaurantName city')
      .populate('ngo', 'ngoName city')
      .populate('beneficiary', 'name category address')
      .sort({ deliveredAt: -1 })
      .limit(100);

    res.json({ deliveries });
  } catch (err) {
    next(err);
  }
};
