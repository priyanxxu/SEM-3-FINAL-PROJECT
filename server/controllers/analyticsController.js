const asyncHandler = require('../utils/asyncHandler');
const { getUserAnalytics } = require('../services/analyticsService');
const { getStreakOverview } = require('../services/streakService');

const getAnalytics = asyncHandler(async (req, res) => {
  const { range = '30d', startDate, endDate } = req.query;
  const [analytics, streak] = await Promise.all([
    getUserAnalytics(req.user._id, { range, startDate, endDate }),
    getStreakOverview(req.user._id, 90),
  ]);

  res.json({
    success: true,
    analytics: {
      ...analytics,
      streak: {
        currentStreak: streak.currentStreak,
        longestStreak: streak.longestStreak,
        weeklyConsistencyScore: streak.weeklyConsistencyScore,
        qualifiedDaysLast7: streak.qualifiedDaysLast7,
        calendar: streak.calendar,
        rule: streak.rule,
      },
    },
  });
});

module.exports = { getAnalytics };
