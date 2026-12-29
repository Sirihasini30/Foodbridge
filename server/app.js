const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { isGeminiConfigured } = require('./services/geminiService');
const { isCloudinaryConfigured } = require('./config/cloudinary');
const { isMailerConfigured } = require('./config/mailer');

const authRoutes = require('./routes/authRoutes');
const donationRoutes = require('./routes/donationRoutes');
const requestRoutes = require('./routes/requestRoutes');
const beneficiaryRoutes = require('./routes/beneficiaryRoutes');
const trackingRoutes = require('./routes/trackingRoutes');
const disasterRoutes = require('./routes/disasterRoutes');
const chatbotRoutes = require('./routes/chatbotRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const adminRoutes = require('./routes/adminRoutes');

function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
  app.use(
    cors({
      origin: [allowedOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
    })
  );

  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));
  app.use('/api', apiLimiter);

  // Serve locally uploaded files when Cloudinary is not configured
  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'FoodBridge API',
      integrations: {
        geminiAI: isGeminiConfigured(),
        cloudinary: isCloudinaryConfigured(),
        emailMailer: isMailerConfigured(),
      },
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/donations', donationRoutes);
  app.use('/api/requests', requestRoutes);
  app.use('/api/beneficiaries', beneficiaryRoutes);
  app.use('/api/tracking', trackingRoutes);
  app.use('/api/disasters', disasterRoutes);
  app.use('/api/chatbot', chatbotRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
