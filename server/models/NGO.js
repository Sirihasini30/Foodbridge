const mongoose = require('mongoose');

const ngoSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    ngoName: {
      type: String,
      required: [true, 'NGO name is required'],
      trim: true,
    },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      trim: true,
      unique: true,
    },
    organizationType: {
      type: String,
      enum: ['NGO', 'Orphanage', 'Old-Age Home', 'Homeless Shelter', 'Charitable Trust', 'Community Kitchen', 'Other'],
      default: 'NGO',
    },
    address: {
      type: String,
      required: [true, 'NGO address is required'],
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
        type: [Number],
        required: true,
        default: [78.4867, 17.385],
      },
    },
    contactPhone: { type: String, required: true, trim: true },
    verificationDocuments: [
      {
        name: { type: String, trim: true },
        url: { type: String, trim: true },
      },
    ],
    verificationStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
    },
    totalRequests: { type: Number, default: 0 },
    successfulDeliveries: { type: Number, default: 0 },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ngoSchema.index({ location: '2dsphere' });
ngoSchema.index({ city: 1, verificationStatus: 1 });

module.exports = mongoose.model('NGO', ngoSchema);
