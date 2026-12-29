const mongoose = require('mongoose');

const REQUEST_STATUSES = [
  'Request Pending',
  'Request Approved',
  'Rejected',
  'Volunteer Assigned',
  'Pickup Started',
  'Food Picked Up',
  'Delivery In Progress',
  'Successfully Delivered',
  'Cancelled',
];

const foodRequestSchema = new mongoose.Schema(
  {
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
    ngoUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    beneficiary: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Beneficiary',
      default: null,
    },
    requestedQuantity: {
      type: Number,
      required: [true, 'Requested quantity is required'],
      min: [0.1, 'Requested quantity must be positive'],
    },
    quantityUnit: {
      type: String,
      enum: ['kg', 'packets', 'meals'],
      required: true,
    },
    numberOfBeneficiaries: {
      type: Number,
      required: [true, 'Number of beneficiaries is required'],
      min: 1,
    },
    beneficiaryLocation: {
      address: { type: String, required: true, trim: true },
      city: { type: String, trim: true, default: '' },
      coordinates: {
        type: [Number], // [lng, lat]
        default: [78.4867, 17.385],
      },
    },
    requiredDeliveryTime: {
      type: Date,
      required: [true, 'Required delivery time is required'],
    },
    additionalInstructions: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: REQUEST_STATUSES,
      default: 'Request Pending',
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    approvedAt: { type: Date, default: null },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

foodRequestSchema.index({ donation: 1, ngo: 1 });
foodRequestSchema.index({ status: 1, createdAt: -1 });
foodRequestSchema.index({ restaurant: 1, status: 1 });

module.exports = mongoose.model('FoodRequest', foodRequestSchema);
module.exports.REQUEST_STATUSES = REQUEST_STATUSES;
