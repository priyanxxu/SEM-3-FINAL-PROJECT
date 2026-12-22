const Challenge = require('../models/Challenge');
const ChallengeParticipation = require('../models/ChallengeParticipation');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { cleanString } = require('../utils/sanitize');
const { startOfUTCDay, endOfUTCDay } = require('../utils/dateUtils');
const {
  computeParticipantProgress,
  syncChallengeGroupStats,
} = require('../services/challengeService');
const { createNotification } = require('../services/notificationService');

const listChallenges = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { status = 'active', metric } = req.query;
  const now = new Date();

  const filter = { isActive: true };
  if (status === 'active') filter.endDate = { $gte: now };
  if (status === 'past') filter.endDate = { $lt: now };
  if (metric && ['minutes', 'sessions', 'streak_days'].includes(metric)) {
    filter.metric = metric;
  }

  const [challenges, myParts] = await Promise.all([
    Challenge.find(filter)
      .sort({ isOfficial: -1, endDate: 1 })
      .populate('creator', 'name username avatar')
      .lean(),
    ChallengeParticipation.find({ user: userId }).lean(),
  ]);

  const partMap = new Map(myParts.map((p) => [p.challenge.toString(), p]));
  const items = challenges
    .map((c) => {
      const part = partMap.get(c._id.toString());
      if (status === 'joined' && !part) return null;
      const myProgress = part?.progress || 0;
      return {
        ...c,
        joined: Boolean(part),
        myProgress,
        myProgressPercent: Math.min(100, Math.round((myProgress / Math.max(1, c.targetValue)) * 100)),
        myCompleted: Boolean(part?.completed),
        groupProgressPercent: c.groupTarget
          ? Math.min(100, Math.round((c.groupProgress / c.groupTarget) * 100))
          : 0,
        ended: new Date(c.endDate) < now,
      };
    })
    .filter(Boolean);

  res.json({ success: true, challenges: items });
});

const getChallengeById = asyncHandler(async (req, res) => {
  const challenge = await Challenge.findOne({ _id: req.params.id, isActive: true })
    .populate('creator', 'name username avatar')
    .lean();

  if (!challenge) throw ApiError.notFound('Challenge not found.');

  const participations = await ChallengeParticipation.find({ challenge: challenge._id })
    .sort({ progress: -1, completedAt: 1, joinedAt: 1 })
    .populate('user', 'name username avatar stats.currentStreak')
    .lean();

  const mine = participations.find((p) => p.user._id.toString() === req.user._id.toString());

  res.json({
    success: true,
    challenge: {
      ...challenge,
      joined: Boolean(mine),
      myProgress: mine?.progress || 0,
      myProgressPercent: mine
        ? Math.min(100, Math.round((mine.progress / Math.max(1, challenge.targetValue)) * 100))
        : 0,
      myCompleted: Boolean(mine?.completed),
      groupProgressPercent: challenge.groupTarget
        ? Math.min(100, Math.round((challenge.groupProgress / challenge.groupTarget) * 100))
        : 0,
      ended: new Date(challenge.endDate) < new Date(),
    },
    leaderboard: participations.map((p, index) => ({
      rank: index + 1,
      user: p.user,
      progress: p.progress,
      progressPercent: Math.min(100, Math.round((p.progress / Math.max(1, challenge.targetValue)) * 100)),
      completed: p.completed,
      completedAt: p.completedAt,
    })),
  });
});

const createChallenge = asyncHandler(async (req, res) => {
  const title = cleanString(req.body.title, 100);
  const description = cleanString(req.body.description, 600);
  const metric = req.body.metric || 'minutes';
  const targetValue = parseInt(req.body.targetValue, 10);
  const subject = cleanString(req.body.subject || 'All Subjects', 50) || 'All Subjects';
  const startDate = req.body.startDate
    ? startOfUTCDay(new Date(req.body.startDate))
    : startOfUTCDay(new Date());
  const endDate = endOfUTCDay(new Date(req.body.endDate));

  if (endDate <= startDate) {
    throw ApiError.badRequest('Challenge end date must be after the start date.');
  }

  const challenge = await Challenge.create({
    title,
    description,
    metric,
    targetValue,
    subject,
    badgeIcon: cleanString(req.body.badgeIcon || 'trophy', 30),
    badgeColor: cleanString(req.body.badgeColor || '#7C5CFC', 20),
    startDate,
    endDate,
    creator: req.user._id,
    isOfficial: req.user.role === 'admin',
  });

  // Creator automatically joins
  const progress = await computeParticipantProgress(challenge, req.user._id);
  await ChallengeParticipation.create({
    challenge: challenge._id,
    user: req.user._id,
    progress,
    completed: progress >= challenge.targetValue,
    completedAt: progress >= challenge.targetValue ? new Date() : null,
  });

  await syncChallengeGroupStats(challenge._id);
  const updated = await Challenge.findById(challenge._id)
    .populate('creator', 'name username avatar')
    .lean();

  res.status(201).json({
    success: true,
    message: 'Challenge created and joined!',
    challenge: {
      ...updated,
      joined: true,
      myProgress: progress,
      myProgressPercent: Math.min(100, Math.round((progress / challenge.targetValue) * 100)),
    },
  });
});

const joinChallenge = asyncHandler(async (req, res) => {
  const challenge = await Challenge.findOne({ _id: req.params.id, isActive: true });
  if (!challenge) throw ApiError.notFound('Challenge not found.');

  if (challenge.endDate < new Date()) {
    throw ApiError.badRequest('This challenge has already ended.');
  }

  const existing = await ChallengeParticipation.findOne({
    challenge: challenge._id,
    user: req.user._id,
  });
  if (existing) {
    throw ApiError.conflict('You have already joined this challenge.');
  }

  const progress = await computeParticipantProgress(challenge, req.user._id);
  const completed = progress >= challenge.targetValue;

  await ChallengeParticipation.create({
    challenge: challenge._id,
    user: req.user._id,
    progress,
    completed,
    completedAt: completed ? new Date() : null,
    badgeAwarded: completed,
  });

  await syncChallengeGroupStats(challenge._id);

  await createNotification({
    recipient: req.user._id,
    type: 'challenge_joined',
    title: `Joined: ${challenge.title}`,
    message: `Target: ${challenge.targetValue} ${challenge.metric.replace('_', ' ')}. Stay consistent!`,
    link: `/challenges/${challenge._id}`,
  });

  res.status(201).json({
    success: true,
    message: 'Successfully joined challenge!',
  });
});

const leaveChallenge = asyncHandler(async (req, res) => {
  const deleted = await ChallengeParticipation.findOneAndDelete({
    challenge: req.params.id,
    user: req.user._id,
  });
  if (!deleted) throw ApiError.notFound('You are not participating in this challenge.');

  await syncChallengeGroupStats(req.params.id);

  res.json({ success: true, message: 'Left challenge.' });
});

const deleteChallenge = asyncHandler(async (req, res) => {
  const challenge = await Challenge.findOne({ _id: req.params.id, isActive: true });
  if (!challenge) throw ApiError.notFound('Challenge not found.');
  if (
    challenge.creator.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw ApiError.forbidden('Only the creator can delete this challenge.');
  }

  challenge.isActive = false;
  await challenge.save();
  res.json({ success: true, message: 'Challenge removed.' });
});

module.exports = {
  listChallenges,
  getChallengeById,
  createChallenge,
  joinChallenge,
  leaveChallenge,
  deleteChallenge,
};
