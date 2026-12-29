const express = require('express');
const router = express.Router();
const notifCtrl = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

router.get('/', protect, notifCtrl.getNotifications);
router.patch('/read-all', protect, notifCtrl.markAllAsRead);
router.patch('/:id/read', protect, notifCtrl.markAsRead);

module.exports = router;
