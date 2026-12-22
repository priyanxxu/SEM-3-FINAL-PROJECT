const StudySession = require('../models/StudySession');
const StudyTask = require('../models/StudyTask');
const StudyGoal = require('../models/StudyGoal');
const { toUTCDateKey, addDaysUTC, startOfUTCDay, endOfUTCDay } = require('../utils/dateUtils');

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const getRangeDays = (range) => {
  switch (range) {
    case '7d':
      return 7;
    case '14d':
      return 14;
    case '30d':
      return 30;
    case '90d':
      return 90;
    case '365d':
      return 365;
    default:
      return 30;
  }
};

const getUserAnalytics = async (userId, { range = '30d', startDate, endDate } = {}) => {
  const days = getRangeDays(range);
  const start = startDate ? startOfUTCDay(new Date(startDate)) : startOfUTCDay(addDaysUTC(new Date(), -(days - 1)));
  const end = endDate ? endOfUTCDay(new Date(endDate)) : endOfUTCDay(new Date());
  const startKey = toUTCDateKey(start);
  const endKey = toUTCDateKey(end);

  const sessionMatch = {
    user: userId,
    type: 'focus',
    status: 'completed',
    dateKey: { $gte: startKey, $lte: endKey },
  };

  const [dailyAgg, subjectAgg, weekdayAgg, summaryAgg, taskStats, goalStats] = await Promise.all([
    StudySession.aggregate([
      { $match: sessionMatch },
      {
        $group: {
          _id: '$dateKey',
          minutes: { $sum: '$durationMinutes' },
          sessions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    StudySession.aggregate([
      { $match: sessionMatch },
      {
        $group: {
          _id: { $ifNull: ['$subject', 'General'] },
          minutes: { $sum: '$durationMinutes' },
          sessions: { $sum: 1 },
        },
      },
      { $sort: { minutes: -1 } },
    ]),
    StudySession.aggregate([
      { $match: sessionMatch },
      {
        $group: {
          _id: { $dayOfWeek: '$completedAt' }, // 1 = Sun ... 7 = Sat
          minutes: { $sum: '$durationMinutes' },
          sessions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    StudySession.aggregate([
      { $match: sessionMatch },
      {
        $group: {
          _id: null,
          totalMinutes: { $sum: '$durationMinutes' },
          totalSessions: { $sum: 1 },
          avgSessionMinutes: { $avg: '$durationMinutes' },
        },
      },
    ]),
    StudyTask.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          completed: { $sum: { $cond: ['$completed', 1, 0] } },
        },
      },
    ]),
    StudyGoal.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          completed: { $sum: { $cond: ['$completed', 1, 0] } },
        },
      },
    ]),
  ]);

  // Fill every date in range for continuous trend chart
  const dailyMap = new Map(dailyAgg.map((d) => [d._id, d]));
  const totalSpanDays = Math.min(366, Math.max(1, Math.round((end - start) / 86400000) + 1));
  const dailyTrend = [];
  for (let i = 0; i < totalSpanDays; i += 1) {
    const dt = addDaysUTC(start, i);
    const key = toUTCDateKey(dt);
    const item = dailyMap.get(key);
    dailyTrend.push({
      dateKey: key,
      label: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
      minutes: item?.minutes || 0,
      hours: Number(((item?.minutes || 0) / 60).toFixed(2)),
      sessions: item?.sessions || 0,
    });
  }

  // Monthly aggregation from dailyTrend
  const monthlyMap = new Map();
  for (const row of dailyTrend) {
    const monthKey = row.dateKey.slice(0, 7);
    const prev = monthlyMap.get(monthKey) || { month: monthKey, minutes: 0, sessions: 0 };
    prev.minutes += row.minutes;
    prev.sessions += row.sessions;
    monthlyMap.set(monthKey, prev);
  }
  const monthlyTrend = [...monthlyMap.values()].map((m) => ({
    ...m,
    hours: Number((m.minutes / 60).toFixed(2)),
  }));

  // Weekday breakdown (0..6 mapped from Mongo $dayOfWeek 1..7)
  const weekdayMap = new Map(weekdayAgg.map((w) => [w._id - 1, w]));
  const weekdayDistribution = DAY_NAMES.map((day, idx) => ({
    day,
    minutes: weekdayMap.get(idx)?.minutes || 0,
    hours: Number(((weekdayMap.get(idx)?.minutes || 0) / 60).toFixed(2)),
    sessions: weekdayMap.get(idx)?.sessions || 0,
  }));

  const mostProductiveDay = weekdayDistribution.reduce(
    (best, cur) => (cur.minutes > best.minutes ? cur : best),
    weekdayDistribution[0]
  );

  const totalMinutes = summaryAgg[0]?.totalMinutes || 0;
  const totalSessions = summaryAgg[0]?.totalSessions || 0;
  const avgSessionMinutes = Math.round(summaryAgg[0]?.avgSessionMinutes || 0);
  const avgDailyMinutes = Math.round(totalMinutes / totalSpanDays);

  const totalTasks = taskStats[0]?.total || 0;
  const completedTasks = taskStats[0]?.completed || 0;
  const totalGoals = goalStats[0]?.total || 0;
  const completedGoals = goalStats[0]?.completed || 0;

  return {
    range: { startKey, endKey, days: totalSpanDays },
    summary: {
      totalMinutes,
      totalHours: Number((totalMinutes / 60).toFixed(1)),
      totalSessions,
      avgSessionMinutes,
      avgDailyMinutes,
      avgDailyHours: Number((avgDailyMinutes / 60).toFixed(2)),
      mostProductiveDay: mostProductiveDay?.minutes > 0 ? mostProductiveDay.day : 'N/A',
      taskCompletionRate: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0,
      goalCompletionRate: totalGoals ? Math.round((completedGoals / totalGoals) * 100) : 0,
      totalTasks,
      completedTasks,
      totalGoals,
      completedGoals,
    },
    dailyTrend,
    monthlyTrend,
    subjectDistribution: subjectAgg.map((s) => ({
      subject: s._id,
      minutes: s.minutes,
      hours: Number((s.minutes / 60).toFixed(2)),
      sessions: s.sessions,
      percentage: totalMinutes ? Math.round((s.minutes / totalMinutes) * 100) : 0,
    })),
    weekdayDistribution,
  };
};

module.exports = { getUserAnalytics };
