const mongoose = require('mongoose');

const DISASTER_TYPES = ['Flood', 'Earthquake', 'Cyclone', 'Landslide', 'Fire', 'Drought', 'Other'];
const PRIORITY_LEVELS = ['Low', 'Medium', 'High', 'Critical'];

const disasterSchema = new mongoose.Schema(
  {
    coordinator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    organizationName: {
      type: String,
      required: true,
      trim: true,
    },
    disasterName: {
      type: String,
      required: [true, 'Disaster name is required'],
      trim: true,
    },
    disasterType: {
      type: String,
      enum: DISASTER_TYPES,
      required: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    affectedLocation: {
      type: String,
      required: [true, 'Affected location is required'],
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
      },
    },
    estimatedAffectedPopulation: {
      type: Number,
      required: true,
      min: 1,
    },
    requiredFoodQuantityKg: {
      type: Number,
      required: true,
      min: 1,
    },
    requiredMealPackets: {
      type: Number,
      required: true,
      min: 1,
    },
    collectedFoodQuantityKg: {
      type: Number,
      default: 0,
      min: 0,
    },
    distributedFoodQuantityKg: {
      type: Number,
      default: 0,
      min: 0,
    },
    emergencyContactName: {
      type: String,
      required: true,
      trim: true,
    },
    emergencyContactPhone: {
      type: String,
      required: true,
      trim: true,
    },
    supportingDocuments: [
      {
        name: String,
        url: String,
      },
    ],
    priorityLevel: {
      type: String,
      enum: PRIORITY_LEVELS,
      default: 'High',
    },
    verificationStatus: {
      type: String,
      enum: ['PENDING', 'VERIFIED', 'REJECTED'],
      default: 'PENDING',
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: ['Active', 'Contained', 'Resolved'],
      default: 'Active',
    },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

disasterSchema.index({ location: '2dsphere' });
disasterSchema.index({ verificationStatus: 1, status: 1, priorityLevel: 1 });

module.exports = mongoose.model('Disaster', disasterSchema);
module.exports.DISASTER_TYPES = DISASTER_TYPES;
module.exports.PRIORITY_LEVELS = PRIORITY_LEVELS;
