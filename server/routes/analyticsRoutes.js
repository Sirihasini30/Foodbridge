const express = require('express');
const router = express.Router();
const analyticsCtrl = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');

router.get('/overview', analyticsCtrl.getOverviewAnalytics);
router.get('/history', protect, analyticsCtrl.getDonationHistory);

module.exports = router;
