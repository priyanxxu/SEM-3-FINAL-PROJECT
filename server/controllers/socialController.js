const Follow = require('../models/Follow');
const User = require('../models/User');
const StudySession = require('../models/StudySession');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');
const { evaluateAchievements } = require('../services/achievementService');

const toggleFollow = asyncHandler(async (req, res) => {
  const targetId = req.params.userId;
  if (targetId === req.user._id.toString()) {
    throw ApiError.badRequest('You cannot follow yourself.');
  }

  const target = await User.findById(targetId);
  if (!target || !target.isActive) {
    throw ApiError.notFound('Student not found.');
  }

  const existing = await Follow.findOne({ follower: req.user._id, following: target._id });
  if (existing) {
    await existing.deleteOne();
    const followersCount = await Follow.countDocuments({ following: target._id });
    return res.json({
      success: true,
      following: false,
      followersCount,
      message: `Unfollowed @${target.username}.`,
    });
  }

  await Follow.create({ follower: req.user._id, following: target._id });
  await evaluateAchievements(req.user._id);

  await createNotification({
    recipient: target._id,
    actor: req.user._id,
    type: 'follow',
    title: 'New Follower',
    message: `${req.user.name} (@${req.user.username}) started following you.`,
    link: `/students/${req.user.username}`,
  });

  const followersCount = await Follow.countDocuments({ following: target._id });
  return res.json({
    success: true,
    following: true,
    followersCount,
    message: `You are now following @${target.username}!`,
  });
});

const getActivityFeed = asyncHandler(async (req, res) => {
  const followingIds = await Follow.find({ follower: req.user._id }).distinct('following');
  const feedUsers = [req.user._id, ...followingIds];

  // Respect profile privacy: exclude private profiles other than self
  const publicUsers = await User.find({
    _id: { $in: feedUsers },
    isActive: true,
    $or: [{ _id: req.user._id }, { 'preferences.profileVisibility': 'public' }],
  }).distinct('_id');

  const sessions = await StudySession.find({
    user: { $in: publicUsers },
    type: 'focus',
    status: 'completed',
  })
    .sort({ completedAt: -1 })
    .limit(20)
    .populate('user', 'name username avatar stats.currentStreak')
    .populate('room', 'name')
    .lean();

  res.json({
    success: true,
    feed: sessions.map((s) => ({
      _id: s._id,
      user: s.user,
      subject: s.subject,
      durationMinutes: s.durationMinutes,
      room: s.room,
      qualifiesForStreak: s.qualifiesForStreak,
      completedAt: s.completedAt,
    })),
  });
});

module.exports = { toggleFollow, getActivityFeed };
