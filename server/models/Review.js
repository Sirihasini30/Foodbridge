const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    foodRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodRequest',
      required: true,
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reviewerRole: {
      type: String,
      enum: ['NGO', 'RESTAURANT'],
      required: true,
    },
    targetRestaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      default: null,
    },
    targetVolunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Volunteer',
      default: null,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    foodQualityRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    onTimePickup: {
      type: Boolean,
      default: true,
    },
    comment: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    isDemoData: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Prevent duplicate reviews by the same user for the same completed transaction
reviewSchema.index({ foodRequest: 1, reviewer: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
