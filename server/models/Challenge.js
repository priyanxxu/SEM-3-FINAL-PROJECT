const mongoose = require('mongoose');

const challengeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Challenge title is required'],
      trim: true,
      minlength: [4, 'Title must be at least 4 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Challenge description is required'],
      trim: true,
      maxlength: [600, 'Description cannot exceed 600 characters'],
    },
    metric: {
      type: String,
      enum: ['minutes', 'sessions', 'streak_days'],
      required: true,
      default: 'minutes',
    },
    targetValue: {
      type: Number,
      required: true,
      min: [1, 'Target must be at least 1'],
    },
    subject: {
      type: String,
      default: 'All Subjects',
      trim: true,
      maxlength: 50,
    },
    badgeIcon: {
      type: String,
      default: 'trophy',
      trim: true,
    },
    badgeColor: {
      type: String,
      default: '#7C5CFC',
      trim: true,
    },
    startDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    endDate: {
      type: Date,
      required: true,
    },
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    isOfficial: {
      type: Boolean,
      default: false,
    },
    participantCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    groupProgress: {
      type: Number,
      default: 0,
      min: 0,
    },
    groupTarget: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

challengeSchema.index({ endDate: 1, isActive: 1 });
challengeSchema.index({ participantCount: -1 });

module.exports = mongoose.model('Challenge', challengeSchema);
