const mongoose = require('mongoose');

const challengeParticipationSchema = new mongoose.Schema(
  {
    challenge: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Challenge',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    progress: {
      type: Number,
      default: 0,
      min: 0,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    badgeAwarded: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

challengeParticipationSchema.index({ challenge: 1, user: 1 }, { unique: true });
challengeParticipationSchema.index({ challenge: 1, progress: -1 });

module.exports = mongoose.model('ChallengeParticipation', challengeParticipationSchema);
