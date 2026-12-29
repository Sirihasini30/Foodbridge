const mongoose = require('mongoose');

const DONATION_STATUSES = [
  'Available',
  'Requested',
  'Approved',
  'Pickup Assigned',
  'Picked Up',
  'Delivered',
  'Expired',
  'Cancelled',
];

const donationSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    donorUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    foodName: {
      type: String,
      required: [true, 'Food name is required'],
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      required: [true, 'Food description is required'],
      trim: true,
      maxlength: 1000,
    },
    foodCategory: {
      type: String,
      enum: [
        'Cooked Meals',
        'Bakery & Bread',
        'Fruits & Vegetables',
        'Dairy & Perishables',
        'Dry Rations & Packaged',
        'Beverages',
        'Mixed Surplus',
      ],
      required: true,
    },
    dietaryType: {
      type: String,
      enum: ['Vegetarian', 'Non-Vegetarian', 'Vegan', 'Mixed'],
      required: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0.1, 'Quantity must be greater than 0'],
    },
    availableQuantity: {
      type: Number,
      required: true,
      min: [0, 'Available quantity cannot be negative'],
    },
    reservedQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    quantityUnit: {
      type: String,
      enum: ['kg', 'packets', 'meals'],
      required: true,
    },
    estimatedMeals: {
      type: Number,
      required: [true, 'Estimated meals count is required'],
      min: [1, 'Estimated meals must be at least 1'],
    },
    preparationTime: {
      type: Date,
      required: [true, 'Preparation date and time is required'],
    },
    storageMethod: {
      type: String,
      enum: [
        'Hot-Held (>60C)',
        'Refrigerated (<5C)',
        'Frozen (<-18C)',
        'Room Temperature (Dry)',
      ],
      required: true,
    },
    safeCollectionDeadline: {
      type: Date,
      required: [true, 'Safe collection deadline is required'],
    },
    handlingDetails: {
      type: String,
      trim: true,
      default: '',
    },
    allergens: {
      type: [String],
      default: [],
    },
    safetyWarnings: {
      type: [String],
      default: [],
    },
    safetyAcknowledged: {
      type: Boolean,
      required: [true, 'Donor must acknowledge food safety declaration'],
    },
    humanVerificationRequired: {
      type: Boolean,
      default: true,
    },
    foodImage: {
      type: String,
      default: '',
    },
    pickupAddress: {
      type: String,
      required: [true, 'Pickup address is required'],
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [lng, lat]
        required: true,
      },
    },
    pickupInstructions: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: DONATION_STATUSES,
      default: 'Available',
    },
    isEmergencyContribution: {
      type: Boolean,
      default: false,
    },
    relatedDisaster: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Disaster',
      default: null,
    },
    isDemoData: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

donationSchema.index({ location: '2dsphere' });
donationSchema.index({ status: 1, safeCollectionDeadline: 1 });
donationSchema.index({ restaurant: 1, createdAt: -1 });
donationSchema.index({ foodName: 'text', description: 'text', city: 'text' });

module.exports = mongoose.model('Donation', donationSchema);
module.exports.DONATION_STATUSES = DONATION_STATUSES;
