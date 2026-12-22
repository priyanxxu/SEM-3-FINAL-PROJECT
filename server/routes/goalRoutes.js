const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { listGoals, createGoal, updateGoal, deleteGoal } = require('../controllers/goalController');

const router = express.Router();
router.use(protect);

router.get('/', listGoals);

router.post(
  '/',
  [
    body('title').trim().isLength({ min: 1, max: 140 }).withMessage('Goal title is required.'),
    body('type').optional().isIn(['daily', 'weekly']),
    body('targetMinutes').optional().isInt({ min: 15, max: 3000 }),
  ],
  validate,
  createGoal
);

router.put(
  '/:id',
  [
    body('title').optional().trim().isLength({ min: 1, max: 140 }),
    body('targetMinutes').optional().isInt({ min: 15, max: 3000 }),
  ],
  validate,
  updateGoal
);

router.delete('/:id', deleteGoal);

module.exports = router;
