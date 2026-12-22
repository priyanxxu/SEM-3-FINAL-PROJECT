const asyncHandler = require('../utils/asyncHandler');
const { getStreakOverview } = require('../services/streakService');
const { evaluateAchievements } = require('../services/achievementService');

const getMyStreak = asyncHandler(async (req, res) => {
  const days = Math.min(180, Math.max(7, parseInt(req.query.days, 10) || 84));
  const [streak, newlyUnlocked] = await Promise.all([
    getStreakOverview(req.user._id, days),
    evaluateAchievements(req.user._id),
  ]);

  res.json({
    success: true,
    streak,
    newlyUnlocked,
  });
});

module.exports = { getMyStreak };
