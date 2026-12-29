const mongoose = require('mongoose');

const emergencyRequestSchema = new mongoose.Schema(
  {
    disaster: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Disaster',
      required: true,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ngo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'NGO',
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Emergency request title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    requiredMealPackets: {
      type: Number,
      required: true,
      min: 1,
    },
    requiredFoodQuantityKg: {
      type: Number,
      required: true,
      min: 1,
    },
    fulfilledQuantityKg: {
      type: Number,
      default: 0,
      min: 0,
    },
    deliveryAddress: {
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
        type: [Number],
        required: true,
      },
    },
    contactPhone: {
      type: String,
      required: true,
      trim: true,
    },
    priorityLevel: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'High',
    },
    assignedVolunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Volunteer',
      default: null,
    },
    contributions: [
      {
        restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant' },
        donorUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        quantityKg: { type: Number, min: 0.1 },
        mealPackets: { type: Number, default: 0 },
        notes: { type: String, default: '' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'In Progress', 'Fulfilled', 'Cancelled'],
      default: 'Pending',
    },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

emergencyRequestSchema.index({ location: '2dsphere' });
emergencyRequestSchema.index({ disaster: 1, status: 1 });

module.exports = mongoose.model('EmergencyRequest', emergencyRequestSchema);
