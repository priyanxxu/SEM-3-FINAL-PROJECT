const StudySession = require('../models/StudySession');
const User = require('../models/User');
const Follow = require('../models/Follow');
const asyncHandler = require('../utils/asyncHandler');
const { addDaysUTC, startOfUTCDay, startOfUTCWeek } = require('../utils/dateUtils');

const getLeaderboard = asyncHandler(async (req, res) => {
  const { period = 'weekly', metric = 'minutes', scope = 'global' } = req.query;
  const limit = Math.min(50, Math.max(5, parseInt(req.query.limit, 10) || 25));

  let allowedUserIds = null;
  if (scope === 'following') {
    const followingIds = await Follow.find({ follower: req.user._id }).distinct('following');
    allowedUserIds = [req.user._id, ...followingIds];
  }

  if (period === 'all_time' && metric === 'streak') {
    const filter = { isActive: true };
    if (allowedUserIds) filter._id = { $in: allowedUserIds };
    const users = await User.find(filter)
      .select('name username avatar academic.major stats preferences.profileVisibility')
      .sort({ 'stats.currentStreak': -1, 'stats.totalFocusMinutes': -1 })
      .limit(limit)
      .lean();

    const entries = users.map((u, idx) => ({
      rank: idx + 1,
      user: {
        _id: u._id,
        name: u.name,
        username: u.username,
        avatar: u.avatar,
        major: u.preferences?.profileVisibility === 'private' ? '' : u.academic?.major || '',
      },
      totalMinutes: u.stats?.totalFocusMinutes || 0,
      totalSessions: u.stats?.totalSessions || 0,
      currentStreak: u.stats?.currentStreak || 0,
      xp: u.stats?.xp || 0,
      isMe: u._id.toString() === req.user._id.toString(),
    }));

    return res.json({ success: true, period, metric, scope, entries });
  }

  const now = new Date();
  let startDate = null;
  if (period === 'daily') startDate = startOfUTCDay(now);
  else if (period === 'weekly') startDate = startOfUTCWeek(now);
  else if (period === 'monthly') startDate = startOfUTCDay(addDaysUTC(now, -29));

  const match = {
    type: 'focus',
    status: 'completed',
    verified: true,
  };
  if (startDate) match.completedAt = { $gte: startDate, $lte: now };
  if (allowedUserIds) match.user = { $in: allowedUserIds };

  const sortField = metric === 'sessions' ? { totalSessions: -1, totalMinutes: -1 } : { totalMinutes: -1, totalSessions: -1 };

  const agg = await StudySession.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$user',
        totalMinutes: { $sum: '$durationMinutes' },
        totalSessions: { $sum: 1 },
      },
    },
    { $sort: sortField },
    { $limit: limit },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user',
      },
    },
    { $unwind: '$user' },
    { $match: { 'user.isActive': true } },
    {
      $project: {
        totalMinutes: 1,
        totalSessions: 1,
        'user._id': 1,
        'user.name': 1,
        'user.username': 1,
        'user.avatar': 1,
        'user.academic.major': 1,
        'user.stats.currentStreak': 1,
        'user.stats.xp': 1,
        'user.preferences.profileVisibility': 1,
      },
    },
  ]);

  const entries = agg.map((row, idx) => ({
    rank: idx + 1,
    user: {
      _id: row.user._id,
      name: row.user.name,
      username: row.user.username,
      avatar: row.user.avatar,
      major:
        row.user.preferences?.profileVisibility === 'private'
          ? ''
          : row.user.academic?.major || '',
    },
    totalMinutes: row.totalMinutes,
    totalSessions: row.totalSessions,
    currentStreak: row.user.stats?.currentStreak || 0,
    xp: row.user.stats?.xp || 0,
    isMe: row.user._id.toString() === req.user._id.toString(),
  }));

  res.json({ success: true, period, metric, scope, entries });
});

module.exports = { getLeaderboard };
