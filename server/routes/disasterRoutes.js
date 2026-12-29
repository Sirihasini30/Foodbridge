const express = require('express');
const router = express.Router();
const disCtrl = require('../controllers/disasterController');
const { protect, authorize, requireVerified } = require('../middleware/auth');
const { uploadDocument } = require('../middleware/upload');

router.get('/stats', disCtrl.getDisasterStats);
router.get('/', disCtrl.getDisasters);
router.post(
  '/',
  protect,
  authorize('DISASTER_COORDINATOR', 'ADMIN'),
  requireVerified,
  uploadDocument.array('supportingDocuments', 4),
  disCtrl.createDisaster
);
router.patch('/:id/status', protect, authorize('DISASTER_COORDINATOR', 'ADMIN'), disCtrl.updateDisasterStatus);

router.get('/requests', disCtrl.getEmergencyRequests);
router.post(
  '/requests',
  protect,
  authorize('NGO', 'DISASTER_COORDINATOR', 'ADMIN'),
  requireVerified,
  disCtrl.createEmergencyRequest
);
router.post(
  '/requests/:id/contribute',
  protect,
  authorize('RESTAURANT'),
  requireVerified,
  disCtrl.contributeToEmergency
);
router.post(
  '/requests/:id/accept',
  protect,
  authorize('VOLUNTEER'),
  disCtrl.acceptEmergencyAssignment
);

module.exports = router;
