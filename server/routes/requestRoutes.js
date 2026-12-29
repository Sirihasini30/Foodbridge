const express = require('express');
const router = express.Router();
const reqCtrl = require('../controllers/requestController');
const { protect, authorize, requireVerified } = require('../middleware/auth');

router.post('/', protect, authorize('NGO'), requireVerified, reqCtrl.createFoodRequest);
router.get('/my', protect, authorize('NGO'), reqCtrl.getMyRequests);
router.get('/restaurant', protect, authorize('RESTAURANT'), reqCtrl.getRestaurantRequests);
router.patch('/:id/respond', protect, authorize('RESTAURANT', 'ADMIN'), reqCtrl.respondToRequest);

module.exports = router;
