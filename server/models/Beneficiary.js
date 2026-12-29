const mongoose = require('mongoose');

const BENEFICIARY_CATEGORIES = [
  'Orphanage',
  'Old-Age Home',
  'Homeless Shelter',
  'Slum Area',
  'Poor Community',
  'Community Food Centre',
  'Government Hospital',
  'Disaster-Affected Community',
];

const beneficiarySchema = new mongoose.Schema(
  {
    ngo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'NGO',
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Beneficiary organization or location name is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: BENEFICIARY_CATEGORIES,
      required: true,
    },
    hospitalPermissionConfirmed: {
      type: Boolean,
      default: false,
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [lng, lat]
        required: true,
        default: [78.4867, 17.385],
      },
    },
    contactPerson: { type: String, required: true, trim: true },
    contactPhone: { type: String, required: true, trim: true },
    estimatedPeople: {
      type: Number,
      required: true,
      min: 1,
    },
    dailyFoodRequirementKg: {
      type: Number,
      required: true,
      min: 1,
    },
    verificationStatus: {
      type: String,
      enum: ['PENDING', 'VERIFIED', 'REJECTED'],
      default: 'VERIFIED',
    },
    distributionCount: { type: Number, default: 0 },
    totalMealsReceived: { type: Number, default: 0 },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

beneficiarySchema.index({ location: '2dsphere' });
beneficiarySchema.index({ ngo: 1, category: 1 });

module.exports = mongoose.model('Beneficiary', beneficiarySchema);
module.exports.BENEFICIARY_CATEGORIES = BENEFICIARY_CATEGORIES;
