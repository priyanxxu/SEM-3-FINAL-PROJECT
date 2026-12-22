const StudySession = require('../models/StudySession');
const StudyGoal = require('../models/StudyGoal');
const User = require('../models/User');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { cleanString } = require('../utils/sanitize');
const { toUTCDateKey, startOfUTCDay, endOfUTCDay, startOfUTCWeek } = require('../utils/dateUtils');
const { recalculateUserStreak } = require('../services/streakService');
const { evaluateAchievements } = require('../services/achievementService');
const { syncUserChallenges } = require('../services/challengeService');

const startSession = asyncHandler(async (req, res) => {
  const type = req.body.type || 'focus';
  const plannedDurationMinutes = parseInt(req.body.plannedDurationMinutes, 10) || 25;
  const subject = cleanString(req.body.subject || 'General', 60) || 'General';
  const title = cleanString(req.body.title || (type === 'focus' ? 'Focus Session' : 'Break'), 120);
  const notes = cleanString(req.body.notes || '', 500);
  const room = req.body.room || null;
  const task = req.body.task || null;

  // Cancel any stale active/paused session from the same user to avoid overlapping timers
  await StudySession.updateMany(
    { user: req.user._id, status: { $in: ['active', 'paused'] } },
    { $set: { status: 'cancelled' } }
  );

  const now = new Date();
  const session = await StudySession.create({
    user: req.user._id,
    room,
    task,
    type,
    subject,
    title,
    notes,
    plannedDurationMinutes,
    status: 'active',
    startedAt: now,
    dateKey: toUTCDateKey(now),
  });

  res.status(201).json({
    success: true,
    session,
  });
});

const pauseSession = asyncHandler(async (req, res) => {
  const session = await StudySession.findOne({ _id: req.params.id, user: req.user._id });
  if (!session) throw ApiError.notFound('Study session not found.');
  if (session.status !== 'active') {
    throw ApiError.badRequest('Only active sessions can be paused.');
  }

  session.status = 'paused';
  session.pausedAt = new Date();
  await session.save();

  res.json({ success: true, session });
});

const resumeSession = asyncHandler(async (req, res) => {
  const session = await StudySession.findOne({ _id: req.params.id, user: req.user._id });
  if (!session) throw ApiError.notFound('Study session not found.');
  if (session.status !== 'paused') {
    throw ApiError.badRequest('Only paused sessions can be resumed.');
  }

  if (session.pausedAt) {
    session.totalPausedMs += Math.max(0, Date.now() - session.pausedAt.getTime());
    session.pausedAt = null;
  }
  session.status = 'active';
  await session.save();

  res.json({ success: true, session });
});

const completeSession = asyncHandler(async (req, res) => {
  const session = await StudySession.findOne({ _id: req.params.id, user: req.user._id });
  if (!session) throw ApiError.notFound('Study session not found.');
  if (session.status === 'completed') {
    return res.json({ success: true, session, alreadyCompleted: true });
  }
  if (session.status === 'cancelled') {
    throw ApiError.badRequest('Cannot complete a cancelled session.');
  }

  const now = new Date();
  let totalPausedMs = session.totalPausedMs || 0;
  if (session.status === 'paused' && session.pausedAt) {
    totalPausedMs += Math.max(0, now.getTime() - session.pausedAt.getTime());
    session.pausedAt = null;
  }

  // Server-side elapsed time verification (prevents clients from spoofing study hours)
  const elapsedMs = Math.max(0, now.getTime() - session.startedAt.getTime() - totalPausedMs);
  const elapsedMinutes = Math.floor(elapsedMs / 60000);
  const elapsedSeconds = Math.floor(elapsedMs / 1000);

  // Allow tiny clock/network skew (up to 15 seconds) when completing full timer
  const adjustedElapsedMinutes =
    elapsedSeconds >= session.plannedDurationMinutes * 60 - 15
      ? session.plannedDurationMinutes
      : elapsedMinutes;

  const verifiedMinutes = Math.min(session.plannedDurationMinutes, adjustedElapsedMinutes);

  if (session.type === 'focus' && verifiedMinutes < 1) {
    throw ApiError.badRequest(
      'Focus sessions must run for at least 1 verified minute before saving.'
    );
  }

  session.totalPausedMs = totalPausedMs;
  session.durationMinutes = Math.max(1, verifiedMinutes);
  session.status = 'completed';
  session.completedAt = now;
  session.dateKey = toUTCDateKey(now);
  session.verified = true;
  session.qualifiesForStreak =
    session.type === 'focus' && session.durationMinutes >= env.minStreakSessionMinutes;

  if (req.body.notes !== undefined) {
    session.notes = cleanString(req.body.notes, 500);
  }
  if (req.body.subject !== undefined) {
    session.subject = cleanString(req.body.subject, 60) || session.subject;
  }

  await session.save();

  let streakInfo = null;
  let newAchievements = [];

  if (session.type === 'focus') {
    // Award XP proportional to verified focus minutes
    const xpGain = session.durationMinutes * 2;
    await User.findByIdAndUpdate(req.user._id, { $inc: { 'stats.xp': xpGain } });

    // Update active matching daily/weekly goals
    await StudyGoal.updateMany(
      {
        user: req.user._id,
        completed: false,
        startDate: { $lte: now },
        endDate: { $gte: now },
        $or: [{ subject: 'All Subjects' }, { subject: session.subject }],
      },
      { $inc: { currentMinutes: session.durationMinutes } }
    );
    await StudyGoal.updateMany(
      {
        user: req.user._id,
        completed: false,
        $expr: { $gte: ['$currentMinutes', '$targetMinutes'] },
      },
      { $set: { completed: true, completedAt: now } }
    );

    streakInfo = await recalculateUserStreak(req.user._id);
    await syncUserChallenges(req.user._id);
    newAchievements = await evaluateAchievements(req.user._id);
  }

  res.json({
    success: true,
    message: session.qualifiesForStreak
      ? `Great job! ${session.durationMinutes} min focus session saved & counted toward your streak.`
      : `${session.durationMinutes} min session saved.`,
    session,
    streak: streakInfo,
    newAchievements,
  });
});

const cancelSession = asyncHandler(async (req, res) => {
  const session = await StudySession.findOne({ _id: req.params.id, user: req.user._id });
  if (!session) throw ApiError.notFound('Study session not found.');
  if (session.status === 'completed') {
    throw ApiError.badRequest('Completed sessions cannot be cancelled.');
  }

  session.status = 'cancelled';
  await session.save();

  res.json({ success: true, message: 'Session cancelled.', session });
});

const getActiveSession = asyncHandler(async (req, res) => {
  const session = await StudySession.findOne({
    user: req.user._id,
    status: { $in: ['active', 'paused'] },
  }).sort({ startedAt: -1 });

  res.json({ success: true, session });
});

const listSessions = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
  const filter = { user: req.user._id };

  if (req.query.type) filter.type = req.query.type;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.subject) filter.subject = cleanString(req.query.subject, 60);
  if (req.query.dateKey) filter.dateKey = cleanString(req.query.dateKey, 10);

  const [sessions, total] = await Promise.all([
    StudySession.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('room', 'name subject')
      .populate('task', 'title')
      .lean(),
    StudySession.countDocuments(filter),
  ]);

  res.json({
    success: true,
    sessions,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

const getSessionStats = asyncHandler(async (req, res) => {
  const now = new Date();
  const todayStart = startOfUTCDay(now);
  const todayEnd = endOfUTCDay(now);
  const weekStart = startOfUTCWeek(now);

  const [todayAgg, weekAgg] = await Promise.all([
    StudySession.aggregate([
      {
        $match: {
          user: req.user._id,
          type: 'focus',
          status: 'completed',
          completedAt: { $gte: todayStart, $lte: todayEnd },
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
          user: req.user._id,
          type: 'focus',
          status: 'completed',
          completedAt: { $gte: weekStart, $lte: todayEnd },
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
  ]);

  res.json({
    success: true,
    today: {
      minutes: todayAgg[0]?.minutes || 0,
      sessions: todayAgg[0]?.sessions || 0,
    },
    week: {
      minutes: weekAgg[0]?.minutes || 0,
      sessions: weekAgg[0]?.sessions || 0,
    },
    minStreakSessionMinutes: env.minStreakSessionMinutes,
  });
});

module.exports = {
  startSession,
  pauseSession,
  resumeSession,
  completeSession,
  cancelSession,
  getActiveSession,
  listSessions,
  getSessionStats,
};
