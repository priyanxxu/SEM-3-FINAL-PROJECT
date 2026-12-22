const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { listTasks, createTask, updateTask, deleteTask } = require('../controllers/taskController');

const router = express.Router();
router.use(protect);

router.get('/', listTasks);

router.post(
  '/',
  [
    body('title').trim().isLength({ min: 1, max: 140 }).withMessage('Task title is required.'),
    body('priority').optional().isIn(['low', 'medium', 'high']),
    body('estimatedMinutes').optional().isInt({ min: 5, max: 600 }),
  ],
  validate,
  createTask
);

router.put(
  '/:id',
  [
    body('title').optional().trim().isLength({ min: 1, max: 140 }),
    body('priority').optional().isIn(['low', 'medium', 'high']),
    body('estimatedMinutes').optional().isInt({ min: 5, max: 600 }),
    body('completed').optional().isBoolean(),
  ],
  validate,
  updateTask
);

router.delete('/:id', deleteTask);

module.exports = router;
