const StudySession = require('../models/StudySession');
const User = require('../models/User');
const env = require('../config/env');
const { toUTCDateKey, diffDaysUTC, addDaysUTC } = require('../utils/dateUtils');

/**
 * Streak Qualification Rule (single source of truth):
 * A calendar day (UTC) counts toward a user's study streak if and only if
 * the user completed at least ONE verified focus session with duration >= MIN_STREAK_SESSION_MINUTES (default: 15 min).
 */
const recalculateUserStreak = async (userId) => {
  const sessions = await StudySession.aggregate([
    {
      $match: {
        user: userId,
        type: 'focus',
        status: 'completed',
        qualifiesForStreak: true,
        durationMinutes: { $gte: env.minStreakSessionMinutes },
      },
    },
    {
      $group: {
        _id: '$dateKey',
        minutes: { $sum: '$durationMinutes' },
        sessions: { $sum: 1 },
      },
    },
    { $sort: { _id: -1 } },
  ]);

  const dateKeys = sessions.map((s) => s._id);
  const todayKey = toUTCDateKey(new Date());
  const yesterdayKey = toUTCDateKey(addDaysUTC(new Date(), -1));

  // Longest streak calculation (ascending)
  let longestStreak = 0;
  let running = 0;
  const ascKeys = [...dateKeys].sort();
  for (let i = 0; i < ascKeys.length; i += 1) {
    if (i === 0) {
      running = 1;
    } else {
      const gap = diffDaysUTC(ascKeys[i], ascKeys[i - 1]);
      running = gap === 1 ? running + 1 : 1;
    }
    if (running > longestStreak) longestStreak = running;
  }

  // Current streak (must include today or yesterday to still be active)
  let currentStreak = 0;
  if (dateKeys.length > 0 && (dateKeys[0] === todayKey || dateKeys[0] === yesterdayKey)) {
    currentStreak = 1;
    for (let i = 1; i < dateKeys.length; i += 1) {
      const gap = diffDaysUTC(dateKeys[i - 1], dateKeys[i]);
      if (gap === 1) {
        currentStreak += 1;
      } else {
        break;
      }
    }
  }

  const lastStudyDateKey = dateKeys.length > 0 ? dateKeys[0] : null;

  const totalsAgg = await StudySession.aggregate([
    {
      $match: {
        user: userId,
        type: 'focus',
        status: 'completed',
      },
    },
    {
      $group: {
        _id: null,
        totalMinutes: { $sum: '$durationMinutes' },
        totalSessions: { $sum: 1 },
      },
    },
  ]);

  const totalFocusMinutes = totalsAgg[0]?.totalMinutes || 0;
  const totalSessions = totalsAgg[0]?.totalSessions || 0;

  await User.findByIdAndUpdate(userId, {
    'stats.currentStreak': currentStreak,
    'stats.longestStreak': Math.max(longestStreak, currentStreak),
    'stats.lastStudyDateKey': lastStudyDateKey,
    'stats.totalFocusMinutes': totalFocusMinutes,
    'stats.totalSessions': totalSessions,
  });

  return {
    currentStreak,
    longestStreak: Math.max(longestStreak, currentStreak),
    lastStudyDateKey,
    totalFocusMinutes,
    totalSessions,
    studiedToday: dateKeys.includes(todayKey),
    minQualifyingMinutes: env.minStreakSessionMinutes,
  };
};

const getStreakOverview = async (userId, days = 90) => {
  const streakInfo = await recalculateUserStreak(userId);
  const startDate = addDaysUTC(new Date(), -(days - 1));
  const startKey = toUTCDateKey(startDate);

  const dailyAgg = await StudySession.aggregate([
    {
      $match: {
        user: userId,
        type: 'focus',
        status: 'completed',
        dateKey: { $gte: startKey },
      },
    },
    {
      $group: {
        _id: '$dateKey',
        minutes: { $sum: '$durationMinutes' },
        sessions: { $sum: 1 },
        qualifying: { $max: { $cond: ['$qualifiesForStreak', 1, 0] } },
      },
    },
  ]);

  const map = new Map(dailyAgg.map((d) => [d._id, d]));
  const calendar = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const key = toUTCDateKey(addDaysUTC(new Date(), -i));
    const entry = map.get(key);
    calendar.push({
      dateKey: key,
      minutes: entry?.minutes || 0,
      sessions: entry?.sessions || 0,
      qualified: Boolean(entry?.qualifying),
    });
  }

  const last7 = calendar.slice(-7);
  const qualifiedLast7 = last7.filter((d) => d.qualified).length;
  const weeklyConsistencyScore = Math.round((qualifiedLast7 / 7) * 100);

  return {
    ...streakInfo,
    weeklyConsistencyScore,
    qualifiedDaysLast7: qualifiedLast7,
    calendar,
    rule: `Complete at least one verified focus session of ${env.minStreakSessionMinutes}+ minutes in a day (UTC) to keep your streak alive.`,
  };
};

module.exports = { recalculateUserStreak, getStreakOverview };
