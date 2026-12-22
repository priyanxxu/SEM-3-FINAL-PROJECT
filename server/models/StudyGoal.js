const mongoose = require('mongoose');

const studyGoalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Goal title is required'],
      trim: true,
      maxlength: [140, 'Goal title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [400, 'Description cannot exceed 400 characters'],
    },
    type: {
      type: String,
      enum: ['daily', 'weekly'],
      default: 'daily',
      index: true,
    },
    targetMinutes: {
      type: Number,
      default: 120,
      min: 15,
      max: 3000,
    },
    currentMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
    subject: {
      type: String,
      default: 'All Subjects',
      trim: true,
      maxlength: [50, 'Subject cannot exceed 50 characters'],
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
    completed: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

studyGoalSchema.index({ user: 1, type: 1, endDate: -1 });

module.exports = mongoose.model('StudyGoal', studyGoalSchema);
