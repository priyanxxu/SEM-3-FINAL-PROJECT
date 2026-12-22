const mongoose = require('mongoose');

const studyRoomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Room name is required'],
      trim: true,
      minlength: [3, 'Room name must be at least 3 characters'],
      maxlength: [80, 'Room name cannot exceed 80 characters'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [400, 'Description cannot exceed 400 characters'],
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: [50, 'Subject cannot exceed 50 characters'],
    },
    tags: [{ type: String, trim: true, maxlength: 30 }],
    visibility: {
      type: String,
      enum: ['public', 'private'],
      default: 'public',
      index: true,
    },
    inviteCode: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      uppercase: true,
    },
    maxParticipants: {
      type: Number,
      default: 25,
      min: 2,
      max: 100,
    },
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    admins: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    members: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        status: {
          type: String,
          enum: ['studying', 'on_break', 'idle'],
          default: 'idle',
        },
        joinedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    invitedUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    sharedTimer: {
      mode: {
        type: String,
        enum: ['focus', 'short_break', 'long_break'],
        default: 'focus',
      },
      durationMinutes: {
        type: Number,
        default: 25,
        min: 1,
        max: 120,
      },
      isRunning: {
        type: Boolean,
        default: false,
      },
      startedAt: {
        type: Date,
        default: null,
      },
      remainingSeconds: {
        type: Number,
        default: 25 * 60,
        min: 0,
      },
      updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

studyRoomSchema.index({ subject: 1, visibility: 1, createdAt: -1 });
studyRoomSchema.index({ 'members.user': 1 });
studyRoomSchema.index({ name: 'text', description: 'text', subject: 'text' });

module.exports = mongoose.model('StudyRoom', studyRoomSchema);
