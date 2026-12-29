const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    restaurantName: {
      type: String,
      required: [true, 'Restaurant name is required'],
      trim: true,
    },
    restaurantType: {
      type: String,
      enum: ['Restaurant', 'Hotel', 'Cafe', 'Bakery', 'Marriage Hall', 'Catering Service', 'Supermarket', 'Other'],
      default: 'Restaurant',
    },
    businessAddress: {
      type: String,
      required: [true, 'Business address is required'],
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
    contactPerson: { type: String, trim: true, default: '' },
    contactPhone: { type: String, required: true, trim: true },
    contactEmail: { type: String, trim: true, default: '' },
    fssaiLicense: { type: String, trim: true, default: '' },
    verificationStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
    },
    reputationScore: { type: Number, default: 100, min: 0, max: 100 },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    totalReviews: { type: Number, default: 0 },
    totalDonations: { type: Number, default: 0 },
    successfulDonations: { type: Number, default: 0 },
    cancelledDonations: { type: Number, default: 0 },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

restaurantSchema.index({ location: '2dsphere' });
restaurantSchema.index({ city: 1, verificationStatus: 1 });

module.exports = mongoose.model('Restaurant', restaurantSchema);
