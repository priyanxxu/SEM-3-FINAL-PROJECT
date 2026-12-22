const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  startSession,
  pauseSession,
  resumeSession,
  completeSession,
  cancelSession,
  getActiveSession,
  listSessions,
  getSessionStats,
} = require('../controllers/sessionController');

const router = express.Router();
router.use(protect);

router.get('/', listSessions);
router.get('/active', getActiveSession);
router.get('/stats', getSessionStats);

router.post(
  '/start',
  [
    body('type').optional().isIn(['focus', 'short_break', 'long_break']),
    body('plannedDurationMinutes')
      .isInt({ min: 1, max: 180 })
      .withMessage('Duration must be between 1 and 180 minutes.'),
  ],
  validate,
  startSession
);

router.post('/:id/pause', pauseSession);
router.post('/:id/resume', resumeSession);
router.post('/:id/complete', completeSession);
router.post('/:id/cancel', cancelSession);

module.exports = router;
