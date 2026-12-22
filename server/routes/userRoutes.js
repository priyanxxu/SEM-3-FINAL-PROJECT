const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { uploadAvatar } = require('../middleware/upload');
const {
  updateProfile,
  updatePreferences,
  uploadProfileAvatar,
  getAchievements,
  searchStudents,
  getPublicProfile,
  listAllUsersAdmin,
} = require('../controllers/userController');

const router = express.Router();

router.use(protect);

router.get('/search', searchStudents);
router.get('/achievements', getAchievements);
router.get('/achievements/:userId', getAchievements);
router.get('/admin/all', authorize('admin'), listAllUsersAdmin);
router.get('/profile/:username', getPublicProfile);

router.put(
  '/profile',
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 chars.'),
    body('username')
      .optional()
      .trim()
      .matches(/^[a-zA-Z0-9_.-]{3,30}$/)
      .withMessage('Invalid username format.'),
    body('email').optional().isEmail().withMessage('Invalid email address.'),
    body('bio').optional().isLength({ max: 300 }).withMessage('Bio cannot exceed 300 chars.'),
  ],
  validate,
  updateProfile
);

router.put(
  '/preferences',
  [
    body('dailyGoalMinutes').optional().isInt({ min: 15, max: 720 }),
    body('focusDuration').optional().isInt({ min: 5, max: 120 }),
    body('shortBreakDuration').optional().isInt({ min: 1, max: 30 }),
    body('longBreakDuration').optional().isInt({ min: 5, max: 60 }),
    body('longBreakInterval').optional().isInt({ min: 2, max: 8 }),
    body('profileVisibility').optional().isIn(['public', 'private']),
  ],
  validate,
  updatePreferences
);

router.post('/avatar', uploadAvatar, uploadProfileAvatar);

module.exports = router;
