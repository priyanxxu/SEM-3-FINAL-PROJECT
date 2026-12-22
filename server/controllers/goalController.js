const StudyGoal = require('../models/StudyGoal');
const StudySession = require('../models/StudySession');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { cleanString } = require('../utils/sanitize');
const { startOfUTCDay, endOfUTCDay, addDaysUTC } = require('../utils/dateUtils');

const listGoals = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.type && ['daily', 'weekly'].includes(req.query.type)) {
    filter.type = req.query.type;
  }

  const goals = await StudyGoal.find(filter).sort({ createdAt: -1 }).lean();

  res.json({
    success: true,
    goals: goals.map((g) => ({
      ...g,
      progressPercentage: Math.min(
        100,
        Math.round(((g.currentMinutes || 0) / Math.max(1, g.targetMinutes)) * 100)
      ),
    })),
  });
});

const createGoal = asyncHandler(async (req, res) => {
  const type = req.body.type === 'weekly' ? 'weekly' : 'daily';
  const start = req.body.startDate
    ? startOfUTCDay(new Date(req.body.startDate))
    : startOfUTCDay(new Date());
  const end = req.body.endDate
    ? endOfUTCDay(new Date(req.body.endDate))
    : endOfUTCDay(type === 'weekly' ? addDaysUTC(start, 6) : start);

  const subject = cleanString(req.body.subject || 'All Subjects', 50) || 'All Subjects';

  // Sync any existing completed sessions already inside the goal window
  const sessionMatch = {
    user: req.user._id,
    type: 'focus',
    status: 'completed',
    completedAt: { $gte: start, $lte: end },
  };
  if (subject !== 'All Subjects') sessionMatch.subject = subject;
  const agg = await StudySession.aggregate([
    { $match: sessionMatch },
    { $group: { _id: null, total: { $sum: '$durationMinutes' } } },
  ]);
  const currentMinutes = agg[0]?.total || 0;
  const targetMinutes = parseInt(req.body.targetMinutes, 10) || (type === 'weekly' ? 600 : 120);
  const completed = currentMinutes >= targetMinutes;

  const goal = await StudyGoal.create({
    user: req.user._id,
    title: cleanString(req.body.title, 140),
    description: cleanString(req.body.description || '', 400),
    type,
    subject,
    targetMinutes,
    currentMinutes,
    startDate: start,
    endDate: end,
    completed,
    completedAt: completed ? new Date() : null,
  });

  res.status(201).json({
    success: true,
    message: 'Study goal created.',
    goal: {
      ...goal.toObject(),
      progressPercentage: Math.min(100, Math.round((currentMinutes / targetMinutes) * 100)),
    },
  });
});

const updateGoal = asyncHandler(async (req, res) => {
  const goal = await StudyGoal.findOne({ _id: req.params.id, user: req.user._id });
  if (!goal) throw ApiError.notFound('Study goal not found.');

  if (req.body.title !== undefined) goal.title = cleanString(req.body.title, 140);
  if (req.body.description !== undefined) goal.description = cleanString(req.body.description, 400);
  if (req.body.targetMinutes !== undefined) {
    goal.targetMinutes = Math.max(15, parseInt(req.body.targetMinutes, 10) || goal.targetMinutes);
  }
  if (req.body.subject !== undefined) {
    goal.subject = cleanString(req.body.subject, 50) || 'All Subjects';
  }
  goal.completed = goal.currentMinutes >= goal.targetMinutes;
  if (goal.completed && !goal.completedAt) goal.completedAt = new Date();
  await goal.save();

  res.json({
    success: true,
    message: 'Goal updated.',
    goal: {
      ...goal.toObject(),
      progressPercentage: Math.min(
        100,
        Math.round((goal.currentMinutes / Math.max(1, goal.targetMinutes)) * 100)
      ),
    },
  });
});

const deleteGoal = asyncHandler(async (req, res) => {
  const goal = await StudyGoal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!goal) throw ApiError.notFound('Study goal not found.');
  res.json({ success: true, message: 'Goal deleted.' });
});

module.exports = { listGoals, createGoal, updateGoal, deleteGoal };
