const express = require('express');
const router = express.Router();
const donationCtrl = require('../controllers/donationController');
const { protect, authorize, requireVerified } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

router.get('/', donationCtrl.getDonations);
router.get('/my', protect, authorize('RESTAURANT'), donationCtrl.getMyDonations);
router.get('/:id', donationCtrl.getDonationById);
router.post(
  '/',
  protect,
  authorize('RESTAURANT'),
  requireVerified,
  uploadImage.single('foodImage'),
  donationCtrl.createDonation
);
router.patch('/:id/cancel', protect, authorize('RESTAURANT', 'ADMIN'), donationCtrl.cancelDonation);

module.exports = router;
