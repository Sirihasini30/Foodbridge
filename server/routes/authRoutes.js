const express = require('express');
const router = express.Router();
const authCtrl = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const { uploadDocument, uploadImage } = require('../middleware/upload');

router.post(
  '/register',
  authLimiter,
  uploadDocument.fields([
    { name: 'profileImage', maxCount: 1 },
    { name: 'verificationDocuments', maxCount: 4 },
  ]),
  authCtrl.register
);
router.post('/login', authLimiter, authCtrl.login);
router.get('/me', protect, authCtrl.getMe);
router.put('/profile', protect, uploadImage.single('profileImage'), authCtrl.updateProfile);
router.put('/change-password', protect, authCtrl.changePassword);

module.exports = router;
