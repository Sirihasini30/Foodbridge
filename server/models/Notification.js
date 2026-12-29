const mongoose = require('mongoose');

const NOTIFICATION_TYPES = [
  'NEW_DONATION',
  'FOOD_REQUEST',
  'REQUEST_APPROVED',
  'REQUEST_REJECTED',
  'VOLUNTEER_ASSIGNED',
  'PICKUP_CONFIRMED',
  'DELIVERY_CONFIRMED',
  'EMERGENCY_ALERT',
  'EXPIRY_WARNING',
  'ACCOUNT_VERIFICATION',
  'COMPLAINT_UPDATE',
  'SYSTEM',
];

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    relatedModel: {
      type: String,
      default: '',
    },
    relatedId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
    emailSent: {
      type: Boolean,
      default: false,
    },
    isDemoData: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
module.exports.NOTIFICATION_TYPES = NOTIFICATION_TYPES;
