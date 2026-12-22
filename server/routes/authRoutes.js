const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const {
  register,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  changePassword,
} = require('../controllers/authController');

const router = express.Router();

router.post(
  '/register',
  authLimiter,
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters.'),
    body('username')
      .trim()
      .matches(/^[a-zA-Z0-9_.-]{3,30}$/)
      .withMessage('Username must be 3–30 chars (letters, numbers, _, ., -).'),
    body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email address.'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long.'),
  ],
  validate,
  register
);

router.post(
  '/login',
  authLimiter,
  [
    body('password').notEmpty().withMessage('Password is required.'),
    body().custom((bodyData) => {
      if (!bodyData.email && !bodyData.identifier) {
        throw new Error('Email or username is required.');
      }
      return true;
    }),
  ],
  validate,
  login
);

router.post('/logout', logout);
router.get('/me', protect, getMe);

router.post(
  '/forgot-password',
  authLimiter,
  [body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email address.')],
  validate,
  forgotPassword
);

router.post(
  '/reset-password/:token',
  authLimiter,
  [
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long.'),
  ],
  validate,
  resetPassword
);

router.put(
  '/change-password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('New password must be at least 8 characters long.'),
  ],
  validate,
  changePassword
);

module.exports = router;
