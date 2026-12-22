const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  listChallenges,
  getChallengeById,
  createChallenge,
  joinChallenge,
  leaveChallenge,
  deleteChallenge,
} = require('../controllers/challengeController');

const router = express.Router();
router.use(protect);

router.get('/', listChallenges);

router.post(
  '/',
  [
    body('title').trim().isLength({ min: 4, max: 100 }).withMessage('Title must be 4–100 chars.'),
    body('description').trim().isLength({ min: 4, max: 600 }).withMessage('Description is required.'),
    body('metric').isIn(['minutes', 'sessions', 'streak_days']),
    body('targetValue').isInt({ min: 1 }).withMessage('Target must be a positive number.'),
    body('endDate').isISO8601().withMessage('Valid end date is required.'),
  ],
  validate,
  createChallenge
);

router.get('/:id', getChallengeById);
router.post('/:id/join', joinChallenge);
router.post('/:id/leave', leaveChallenge);
router.delete('/:id', deleteChallenge);

module.exports = router;
