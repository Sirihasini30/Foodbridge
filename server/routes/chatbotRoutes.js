const express = require('express');
const router = express.Router();
const chatCtrl = require('../controllers/chatbotController');
const { protect, optionalAuth } = require('../middleware/auth');
const { chatbotLimiter } = require('../middleware/rateLimiter');

router.get('/status', chatCtrl.getChatbotStatus);
router.post('/message', chatbotLimiter, optionalAuth, chatCtrl.sendChatMessage);
router.get('/history', protect, chatCtrl.getChatHistory);
router.delete('/history', protect, chatCtrl.clearChatHistory);

module.exports = router;
