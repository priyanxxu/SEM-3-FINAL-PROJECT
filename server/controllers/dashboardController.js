const StudySession = require('../models/StudySession');
const StudyRoom = require('../models/StudyRoom');
const Challenge = require('../models/Challenge');
const ChallengeParticipation = require('../models/ChallengeParticipation');
const StudyTask = require('../models/StudyTask');
const asyncHandler = require('../utils/asyncHandler');
const env = require('../config/env');
const { toUTCDateKey, addDaysUTC } = require('../utils/dateUtils');
const { recalculateUserStreak } = require('../services/streakService');

const getDashboardData = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const now = new Date();
  const todayKey = toUTCDateKey(now);
  const weekStartKey = toUTCDateKey(addDaysUTC(now, -6));

  const [
    streak,
    todayAgg,
    weeklyAgg,
    recentRooms,
    upcomingChallenges,
    myParticipations,
    recentSessions,
    pendingTasks,
  ] = await Promise.all([
    recalculateUserStreak(userId),
    StudySession.aggregate([
      {
        $match: {
          user: userId,
          type: 'focus',
          status: 'completed',
          dateKey: todayKey,
        },
      },
      {
        $group: {
          _id: null,
          minutes: { $sum: '$durationMinutes' },
          sessions: { $sum: 1 },
        },
      },
    ]),
    StudySession.aggregate([
      {
        $match: {
          user: userId,
          type: 'focus',
          status: 'completed',
          dateKey: { $gte: weekStartKey, $lte: todayKey },
        },
      },
      {
        $group: {
          _id: '$dateKey',
          minutes: { $sum: '$durationMinutes' },
          sessions: { $sum: 1 },
        },
      },
    ]),
    StudyRoom.find({ isActive: true, 'members.user': userId })
      .sort({ updatedAt: -1 })
      .limit(4)
      .populate('creator', 'name username avatar')
      .lean(),
    Challenge.find({ isActive: true, endDate: { $gte: now } })
      .sort({ endDate: 1 })
      .limit(4)
      .lean(),
    ChallengeParticipation.find({ user: userId }).lean(),
    StudySession.find({ user: userId, type: 'focus', status: 'completed' })
      .sort({ completedAt: -1 })
      .limit(6)
      .populate('room', 'name')
      .lean(),
    StudyTask.find({ user: userId, completed: false })
      .sort({ dueDate: 1, createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  const weeklyMap = new Map(weeklyAgg.map((d) => [d._id, d]));
  const weeklyChart = [];
  for (let i = 6; i >= 0; i -= 1) {
    const dt = addDaysUTC(now, -i);
    const key = toUTCDateKey(dt);
    const entry = weeklyMap.get(key);
    weeklyChart.push({
      dateKey: key,
      day: dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
      minutes: entry?.minutes || 0,
      hours: Number(((entry?.minutes || 0) / 60).toFixed(2)),
      sessions: entry?.sessions || 0,
    });
  }

  const partMap = new Map(myParticipations.map((p) => [p.challenge.toString(), p]));
  const challenges = upcomingChallenges.map((c) => {
    const part = partMap.get(c._id.toString());
    return {
      ...c,
      joined: Boolean(part),
      myProgress: part?.progress || 0,
      myCompleted: Boolean(part?.completed),
    };
  });

  const todayMinutes = todayAgg[0]?.minutes || 0;
  const dailyGoalMinutes = req.user.preferences?.dailyGoalMinutes || 120;

  // Build recent activity feed
  const recentActivity = recentSessions.map((s) => ({
    _id: s._id,
    type: 'session',
    title: `Completed ${s.durationMinutes}m focus session`,
    subtitle: `${s.subject}${s.room ? ` • ${s.room.name}` : ''}`,
    timestamp: s.completedAt,
    qualifiesForStreak: s.qualifiesForStreak,
  }));

  res.json({
    success: true,
    dashboard: {
      today: {
        minutes: todayMinutes,
        sessions: todayAgg[0]?.sessions || 0,
        dailyGoalMinutes,
        goalProgressPercent: Math.min(100, Math.round((todayMinutes / dailyGoalMinutes) * 100)),
      },
      streak,
      totalFocusMinutes: streak.totalFocusMinutes,
      totalSessions: streak.totalSessions,
      weeklyChart,
      upcomingChallenges: challenges,
      recentRooms: recentRooms.map((r) => ({
        ...r,
        memberCount: r.members?.length || 0,
      })),
      pendingTasks,
      recentActivity,
      streakReminder:
        !streak.studiedToday && streak.currentStreak > 0
          ? `Study ${env.minStreakSessionMinutes}+ minutes today to keep your ${streak.currentStreak}-day streak alive!`
          : null,
    },
  });
});

module.exports = { getDashboardData };
