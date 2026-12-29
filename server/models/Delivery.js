const mongoose = require('mongoose');

const deliverySchema = new mongoose.Schema(
  {
    pickup: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pickup',
      required: true,
      unique: true,
    },
    foodRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodRequest',
      required: true,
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
    beneficiary: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Beneficiary',
      default: null,
    },
    volunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Volunteer',
      default: null,
    },
    quantityDelivered: {
      type: Number,
      required: true,
      min: 0.1,
    },
    quantityUnit: {
      type: String,
      enum: ['kg', 'packets', 'meals'],
      required: true,
    },
    estimatedMealsDelivered: {
      type: Number,
      required: true,
      min: 1,
    },
    deliveredAt: {
      type: Date,
      default: Date.now,
    },
    ngoConfirmed: {
      type: Boolean,
      default: false,
    },
    ngoConfirmedAt: { type: Date, default: null },
    ngoConfirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    conditionOnArrival: {
      type: String,
      enum: ['Good', 'Acceptable', 'Damaged/Spoiled'],
      default: 'Good',
    },
    notes: { type: String, trim: true, default: '' },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

deliverySchema.index({ ngo: 1, deliveredAt: -1 });
deliverySchema.index({ beneficiary: 1, deliveredAt: -1 });

module.exports = mongoose.model('Delivery', deliverySchema);
