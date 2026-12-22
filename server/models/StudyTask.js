const mongoose = require('mongoose');

const studyTaskSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    goal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyGoal',
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: [140, 'Task title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [600, 'Description cannot exceed 600 characters'],
    },
    subject: {
      type: String,
      default: 'General',
      trim: true,
      maxlength: [50, 'Subject cannot exceed 50 characters'],
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
      index: true,
    },
    dueDate: {
      type: Date,
      default: null,
      index: true,
    },
    estimatedMinutes: {
      type: Number,
      default: 25,
      min: 5,
      max: 600,
    },
    completed: {
      type: Boolean,
      default: false,
      index: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

studyTaskSchema.index({ user: 1, completed: 1, dueDate: 1 });

module.exports = mongoose.model('StudyTask', studyTaskSchema);
