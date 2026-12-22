const crypto = require('crypto');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken, sendAuthCookie, clearAuthCookie } = require('../utils/jwt');
const { cleanString } = require('../utils/sanitize');
const { sendPasswordResetEmail } = require('../services/emailService');
const env = require('../config/env');

const register = asyncHandler(async (req, res) => {
  const name = cleanString(req.body.name, 80);
  const username = cleanString(req.body.username, 30).toLowerCase();
  const email = cleanString(req.body.email, 120).toLowerCase();
  const password = req.body.password;

  const existing = await User.findOne({ $or: [{ email }, { username }] });
  if (existing) {
    if (existing.email === email) {
      throw ApiError.conflict('An account with this email already exists.');
    }
    throw ApiError.conflict('This username is already taken.');
  }

  const user = await User.create({
    name,
    username,
    email,
    password,
    academic: {
      institution: cleanString(req.body.institution || '', 120),
      major: cleanString(req.body.major || '', 100),
      year: cleanString(req.body.year || '', 40),
      subjects: [],
    },
  });

  const token = signToken({ id: user._id, role: user.role });
  sendAuthCookie(res, token);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: user.toSafeJSON(),
  });
});

const login = asyncHandler(async (req, res) => {
  const identifier = cleanString(req.body.email || req.body.identifier || '', 120).toLowerCase();
  const password = req.body.password;

  const user = await User.findOne({
    $or: [{ email: identifier }, { username: identifier }],
  }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email/username or password.');
  }

  if (!user.isActive) {
    throw ApiError.forbidden('Your account has been deactivated. Please contact support.');
  }

  const token = signToken({ id: user._id, role: user.role });
  sendAuthCookie(res, token);

  res.json({
    success: true,
    message: 'Signed in successfully.',
    token,
    user: user.toSafeJSON(),
  });
});

const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Signed out successfully.' });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user.toSafeJSON(),
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const email = cleanString(req.body.email, 120).toLowerCase();
  const user = await User.findOne({ email });

  // Always return a neutral success response to prevent account enumeration
  if (!user) {
    return res.json({
      success: true,
      message: 'If an account matches that email, a password reset link has been sent.',
    });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const clientBase = env.clientUrls[0] || 'http://localhost:5173';
  const resetUrl = `${clientBase}/reset-password/${rawToken}`;

  const emailResult = await sendPasswordResetEmail({
    to: user.email,
    name: user.name,
    resetUrl,
  });

  return res.json({
    success: true,
    message: 'If an account matches that email, a password reset link has been sent.',
    ...(!env.isProd && emailResult.devPreview ? { devResetPreviewUrl: resetUrl } : {}),
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires +password');

  if (!user) {
    throw ApiError.badRequest('Password reset link is invalid or has expired.');
  }

  user.password = password;
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;
  await user.save();

  const authToken = signToken({ id: user._id, role: user.role });
  sendAuthCookie(res, authToken);

  res.json({
    success: true,
    message: 'Password reset successfully.',
    token: authToken,
    user: user.toSafeJSON(),
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (!(await user.comparePassword(currentPassword))) {
    throw ApiError.badRequest('Current password is incorrect.');
  }

  if (currentPassword === newPassword) {
    throw ApiError.badRequest('New password must be different from your current password.');
  }

  user.password = newPassword;
  await user.save();

  const token = signToken({ id: user._id, role: user.role });
  sendAuthCookie(res, token);

  res.json({
    success: true,
    message: 'Password updated successfully.',
    token,
  });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  changePassword,
};
