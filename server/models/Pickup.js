const mongoose = require('mongoose');

const PICKUP_STATUSES = [
  'Awaiting Volunteer',
  'Volunteer Assigned',
  'Pickup Started',
  'Food Picked Up',
  'Delivery In Progress',
  'Successfully Delivered',
  'Cancelled',
];

const pickupSchema = new mongoose.Schema(
  {
    foodRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodRequest',
      required: true,
      unique: true,
    },
    donation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donation',
      required: true,
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    ngo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'NGO',
      required: true,
    },
    volunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Volunteer',
      default: null,
    },
    volunteerUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    qrToken: {
      type: String,
      required: true,
      unique: true,
    },
    qrCodeDataUrl: {
      type: String,
      default: '',
    },
    qrPickupVerified: { type: Boolean, default: false },
    qrPickupVerifiedAt: { type: Date, default: null },
    qrPickupVerifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    qrDeliveryVerified: { type: Boolean, default: false },
    qrDeliveryVerifiedAt: { type: Date, default: null },
    qrDeliveryVerifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    status: {
      type: String,
      enum: PICKUP_STATUSES,
      default: 'Volunteer Assigned',
    },
    assignedAt: { type: Date, default: Date.now },
    acceptedAt: { type: Date, default: null },
    pickupStartedAt: { type: Date, default: null },
    pickedUpAt: { type: Date, default: null },
    deliveryStartedAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    liveLocation: {
      coordinates: { type: [Number], default: undefined }, // [lng, lat]
      updatedAt: { type: Date, default: null },
    },
    notes: { type: String, trim: true, default: '' },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

pickupSchema.index({ volunteer: 1, status: 1 });

module.exports = mongoose.model('Pickup', pickupSchema);
module.exports.PICKUP_STATUSES = PICKUP_STATUSES;
