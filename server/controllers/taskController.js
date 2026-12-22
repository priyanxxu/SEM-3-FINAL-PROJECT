const StudyTask = require('../models/StudyTask');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { cleanString, escapeRegex } = require('../utils/sanitize');

const listTasks = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };

  if (req.query.status === 'completed') filter.completed = true;
  if (req.query.status === 'pending') filter.completed = false;
  if (req.query.priority && ['low', 'medium', 'high'].includes(req.query.priority)) {
    filter.priority = req.query.priority;
  }
  if (req.query.subject) {
    filter.subject = cleanString(req.query.subject, 50);
  }
  if (req.query.search) {
    const regex = new RegExp(escapeRegex(cleanString(req.query.search, 60)), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { subject: regex }];
  }

  const sortMap = {
    dueDate: { completed: 1, dueDate: 1, createdAt: -1 },
    priority: { completed: 1, priority: -1, createdAt: -1 },
    newest: { createdAt: -1 },
  };
  const sort = sortMap[req.query.sort] || sortMap.dueDate;

  const [tasks, totalCount, completedCount] = await Promise.all([
    StudyTask.find(filter).sort(sort).populate('goal', 'title type').lean(),
    StudyTask.countDocuments({ user: req.user._id }),
    StudyTask.countDocuments({ user: req.user._id, completed: true }),
  ]);

  res.json({
    success: true,
    tasks,
    stats: {
      total: totalCount,
      completed: completedCount,
      pending: totalCount - completedCount,
      completionRate: totalCount ? Math.round((completedCount / totalCount) * 100) : 0,
    },
  });
});

const createTask = asyncHandler(async (req, res) => {
  const task = await StudyTask.create({
    user: req.user._id,
    goal: req.body.goal || null,
    title: cleanString(req.body.title, 140),
    description: cleanString(req.body.description || '', 600),
    subject: cleanString(req.body.subject || 'General', 50) || 'General',
    priority: req.body.priority || 'medium',
    dueDate: req.body.dueDate ? new Date(req.body.dueDate) : null,
    estimatedMinutes: parseInt(req.body.estimatedMinutes, 10) || 25,
  });

  res.status(201).json({
    success: true,
    message: 'Task added to your planner.',
    task,
  });
});

const updateTask = asyncHandler(async (req, res) => {
  const task = await StudyTask.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) throw ApiError.notFound('Task not found.');

  if (req.body.title !== undefined) task.title = cleanString(req.body.title, 140);
  if (req.body.description !== undefined) task.description = cleanString(req.body.description, 600);
  if (req.body.subject !== undefined) task.subject = cleanString(req.body.subject, 50) || 'General';
  if (req.body.priority !== undefined) task.priority = req.body.priority;
  if (req.body.dueDate !== undefined) {
    task.dueDate = req.body.dueDate ? new Date(req.body.dueDate) : null;
  }
  if (req.body.estimatedMinutes !== undefined) {
    task.estimatedMinutes = parseInt(req.body.estimatedMinutes, 10) || 25;
  }
  if (req.body.goal !== undefined) {
    task.goal = req.body.goal || null;
  }
  if (req.body.completed !== undefined) {
    const nextDone = Boolean(req.body.completed);
    task.completed = nextDone;
    task.completedAt = nextDone ? new Date() : null;
  }

  await task.save();

  res.json({
    success: true,
    message: 'Task updated.',
    task,
  });
});

const deleteTask = asyncHandler(async (req, res) => {
  const task = await StudyTask.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!task) throw ApiError.notFound('Task not found.');

  res.json({ success: true, message: 'Task deleted.' });
});

module.exports = { listTasks, createTask, updateTask, deleteTask };
