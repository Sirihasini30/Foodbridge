const express = require('express');
const router = express.Router();
const trackCtrl = require('../controllers/trackingController');
const { protect, authorize } = require('../middleware/auth');

router.get('/volunteers', protect, authorize('NGO', 'RESTAURANT', 'ADMIN'), trackCtrl.getAvailableVolunteers);
router.get('/volunteer/assignments', protect, authorize('VOLUNTEER'), trackCtrl.getVolunteerAssignments);
router.post('/volunteer/accept/:pickupId', protect, authorize('VOLUNTEER'), trackCtrl.acceptOpenPickup);
router.get('/:pickupId', protect, trackCtrl.getPickupDetails);
router.post('/:pickupId/assign', protect, authorize('NGO', 'RESTAURANT', 'ADMIN'), trackCtrl.assignVolunteer);
router.patch('/:pickupId/status', protect, authorize('VOLUNTEER', 'ADMIN'), trackCtrl.updatePickupStatus);
router.post('/verify-qr', protect, authorize('VOLUNTEER', 'RESTAURANT', 'NGO', 'ADMIN'), trackCtrl.verifyQr);
router.post('/:pickupId/confirm-delivery', protect, authorize('NGO', 'ADMIN'), trackCtrl.confirmDeliveryByNgo);
router.post('/:pickupId/location', protect, authorize('VOLUNTEER'), trackCtrl.updateVolunteerLocation);

module.exports = router;
