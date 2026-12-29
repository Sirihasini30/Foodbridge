const express = require('express');
const router = express.Router();
const reviewCtrl = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/auth');

router.post('/', protect, authorize('NGO', 'RESTAURANT'), reviewCtrl.createReview);
router.get('/my', protect, reviewCtrl.getMyReviews);
router.get('/restaurant/:restaurantId', reviewCtrl.getRestaurantReviews);

module.exports = router;
