const Challenge = require('../models/Challenge');
const ChallengeParticipation = require('../models/ChallengeParticipation');
const StudySession = require('../models/StudySession');
const User = require('../models/User');
const { createNotification } = require('./notificationService');

const syncChallengeGroupStats = async (challengeId) => {
  const challenge = await Challenge.findById(challengeId);
  if (!challenge) return null;

  const agg = await ChallengeParticipation.aggregate([
    { $match: { challenge: challenge._id } },
    {
      $group: {
        _id: null,
        count: { $sum: 1 },
        totalProgress: { $sum: '$progress' },
      },
    },
  ]);

  const participantCount = agg[0]?.count || 0;
  const groupProgress = agg[0]?.totalProgress || 0;

  challenge.participantCount = participantCount;
  challenge.groupProgress = groupProgress;
  challenge.groupTarget = participantCount * challenge.targetValue;
  await challenge.save();
  return challenge;
};

const computeParticipantProgress = async (challenge, userId) => {
  const match = {
    user: userId,
    type: 'focus',
    status: 'completed',
    completedAt: {
      $gte: challenge.startDate,
      $lte: challenge.endDate,
    },
  };

  if (challenge.subject && challenge.subject !== 'All Subjects') {
    match.subject = challenge.subject;
  }

  if (challenge.metric === 'minutes') {
    const agg = await StudySession.aggregate([
      { $match: match },
      { $group: { _id: null, total: { $sum: '$durationMinutes' } } },
    ]);
    return agg[0]?.total || 0;
  }

  if (challenge.metric === 'sessions') {
    return StudySession.countDocuments(match);
  }

  if (challenge.metric === 'streak_days') {
    const distinctDays = await StudySession.distinct('dateKey', {
      ...match,
      qualifiesForStreak: true,
    });
    return distinctDays.length;
  }

  return 0;
};

const syncUserChallenges = async (userId) => {
  const now = new Date();
  const participations = await ChallengeParticipation.find({ user: userId }).populate('challenge');

  for (const part of participations) {
    const ch = part.challenge;
    if (!ch || !ch.isActive) continue;
    // Only recompute if challenge hasn't ended long ago or isn't finalized
    if (ch.endDate < new Date(now.getTime() - 24 * 60 * 60 * 1000) && part.completed) continue;

    const progress = await computeParticipantProgress(ch, userId);
    const wasCompleted = part.completed;
    part.progress = progress;

    if (progress >= ch.targetValue && !wasCompleted) {
      part.completed = true;
      part.completedAt = now;
      if (!part.badgeAwarded) {
        part.badgeAwarded = true;
        await User.findByIdAndUpdate(userId, { $inc: { 'stats.xp': 200 } });
        await createNotification({
          recipient: userId,
          type: 'challenge_completed',
          title: `Challenge Completed: ${ch.title}`,
          message: `You hit your target of ${ch.targetValue} ${ch.metric.replace('_', ' ')}!`,
          link: `/challenges/${ch._id}`,
          metadata: { challengeId: ch._id },
        });
      }
    }
    await part.save();
    await syncChallengeGroupStats(ch._id);
  }
};

module.exports = {
  syncChallengeGroupStats,
  computeParticipantProgress,
  syncUserChallenges,
};
