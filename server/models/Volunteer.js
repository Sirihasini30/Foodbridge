const mongoose = require('mongoose');

const volunteerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    availability: {
      type: String,
      enum: ['AVAILABLE', 'ON_DELIVERY', 'OFFLINE'],
      default: 'AVAILABLE',
    },
    areaOfOperation: {
      type: String,
      required: [true, 'Area of operation is required'],
      trim: true,
    },
    city: { type: String, required: true, trim: true },
    vehicleType: {
      type: String,
      enum: ['Bike', 'Scooter', 'Car', 'Van', 'Foot', 'Other'],
      default: 'Bike',
    },
    contactNumber: {
      type: String,
      required: [true, 'Contact number is required'],
      trim: true,
    },
    currentLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        default: [78.4867, 17.385],
      },
    },
    locationSharingEnabled: {
      type: Boolean,
      default: false, // Must be explicitly enabled by volunteer during active assignment
    },
    activeAssignmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pickup',
      default: null,
    },
    completedDeliveries: { type: Number, default: 0 },
    onTimeDeliveries: { type: Number, default: 0 },
    reputationScore: { type: Number, default: 100, min: 0, max: 100 },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

volunteerSchema.index({ currentLocation: '2dsphere' });
volunteerSchema.index({ availability: 1, city: 1 });

module.exports = mongoose.model('Volunteer', volunteerSchema);
