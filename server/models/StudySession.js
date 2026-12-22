const mongoose = require('mongoose');

const studySessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyRoom',
      default: null,
    },
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyTask',
      default: null,
    },
    type: {
      type: String,
      enum: ['focus', 'short_break', 'long_break'],
      default: 'focus',
      required: true,
    },
    subject: {
      type: String,
      trim: true,
      maxlength: 60,
      default: 'General',
    },
    title: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'Focus Session',
    },
    plannedDurationMinutes: {
      type: Number,
      required: true,
      min: 1,
      max: 180,
    },
    durationMinutes: {
      type: Number,
      default: 0,
      min: 0,
      max: 180,
    },
    status: {
      type: String,
      enum: ['active', 'paused', 'completed', 'cancelled'],
      default: 'active',
      index: true,
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    pausedAt: {
      type: Date,
      default: null,
    },
    totalPausedMs: {
      type: Number,
      default: 0,
      min: 0,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    dateKey: {
      type: String,
      required: true,
      index: true,
    },
    qualifiesForStreak: {
      type: Boolean,
      default: false,
    },
    verified: {
      type: Boolean,
      default: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  { timestamps: true }
);

studySessionSchema.index({ user: 1, dateKey: 1, status: 1 });
studySessionSchema.index({ user: 1, completedAt: -1 });
studySessionSchema.index({ type: 1, status: 1, completedAt: -1 });

module.exports = mongoose.model('StudySession', studySessionSchema);
