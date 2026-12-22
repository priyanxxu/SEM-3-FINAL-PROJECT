const mongoose = require('mongoose');

const achievementSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 250,
    },
    category: {
      type: String,
      enum: ['streak', 'sessions', 'hours', 'social', 'challenge', 'room'],
      required: true,
    },
    icon: {
      type: String,
      default: 'award',
    },
    color: {
      type: String,
      default: '#7C5CFC',
    },
    threshold: {
      type: Number,
      required: true,
      min: 1,
    },
    xpReward: {
      type: Number,
      default: 50,
      min: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Achievement', achievementSchema);
