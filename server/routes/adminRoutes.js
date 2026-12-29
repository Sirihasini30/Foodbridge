const express = require('express');
const router = express.Router();
const adminCtrl = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

// Authenticated users can file and view their own complaints
router.post('/complaints', protect, adminCtrl.createComplaint);
router.get('/complaints/my', protect, adminCtrl.getMyComplaints);

// Admin-only routes
router.get('/users', protect, authorize('ADMIN'), adminCtrl.getAllUsers);
router.patch('/users/:id/verify', protect, authorize('ADMIN'), adminCtrl.verifyUserAccount);
router.patch('/users/:id/suspend', protect, authorize('ADMIN'), adminCtrl.toggleSuspendUser);
router.patch('/disasters/:id/verify', protect, authorize('ADMIN'), adminCtrl.verifyDisaster);
router.get('/operations', protect, authorize('ADMIN'), adminCtrl.getAdminOperations);
router.patch('/complaints/:id', protect, authorize('ADMIN'), adminCtrl.resolveComplaint);

module.exports = router;
