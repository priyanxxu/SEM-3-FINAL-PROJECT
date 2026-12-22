const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const User = require('../models/User');
const Follow = require('../models/Follow');
const UserAchievement = require('../models/UserAchievement');
const Achievement = require('../models/Achievement');
const StudySession = require('../models/StudySession');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { cleanString, escapeRegex } = require('../utils/sanitize');
const {
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
  deleteCloudinaryAsset,
} = require('../config/cloudinary');
const { ensureDefaultAchievements } = require('../services/achievementService');

const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw ApiError.notFound('User not found.');

  if (req.body.name !== undefined) {
    user.name = cleanString(req.body.name, 80);
  }
  if (req.body.username !== undefined) {
    const nextUsername = cleanString(req.body.username, 30).toLowerCase();
    if (nextUsername !== user.username) {
      const taken = await User.findOne({ username: nextUsername, _id: { $ne: user._id } });
      if (taken) throw ApiError.conflict('This username is already taken.');
      user.username = nextUsername;
    }
  }
  if (req.body.email !== undefined) {
    const nextEmail = cleanString(req.body.email, 120).toLowerCase();
    if (nextEmail !== user.email) {
      const taken = await User.findOne({ email: nextEmail, _id: { $ne: user._id } });
      if (taken) throw ApiError.conflict('This email address is already in use.');
      user.email = nextEmail;
    }
  }
  if (req.body.bio !== undefined) {
    user.bio = cleanString(req.body.bio, 300);
  }
  if (req.body.academic && typeof req.body.academic === 'object') {
    if (req.body.academic.institution !== undefined) {
      user.academic.institution = cleanString(req.body.academic.institution, 120);
    }
    if (req.body.academic.major !== undefined) {
      user.academic.major = cleanString(req.body.academic.major, 100);
    }
    if (req.body.academic.year !== undefined) {
      user.academic.year = cleanString(req.body.academic.year, 40);
    }
    if (Array.isArray(req.body.academic.subjects)) {
      user.academic.subjects = req.body.academic.subjects
        .map((s) => cleanString(s, 50))
        .filter(Boolean)
        .slice(0, 12);
    }
  }

  await user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: user.toSafeJSON(),
  });
});

const updatePreferences = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw ApiError.notFound('User not found.');

  const allowed = [
    'dailyGoalMinutes',
    'focusDuration',
    'shortBreakDuration',
    'longBreakDuration',
    'longBreakInterval',
    'autoStartBreaks',
    'autoStartFocus',
    'soundEnabled',
    'streakReminders',
    'profileVisibility',
  ];

  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      user.preferences[key] = req.body[key];
    }
  }

  await user.save();

  res.json({
    success: true,
    message: 'Preferences saved.',
    user: user.toSafeJSON(),
  });
});

const uploadProfileAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest('Please select an image file to upload.');
  }

  const user = await User.findById(req.user._id).select('+avatarPublicId');
  if (!user) throw ApiError.notFound('User not found.');

  if (isCloudinaryConfigured) {
    const result = await uploadBufferToCloudinary(req.file.buffer);
    if (user.avatarPublicId) {
      await deleteCloudinaryAsset(user.avatarPublicId);
    }
    user.avatar = result.secure_url;
    user.avatarPublicId = result.public_id;
  } else {
    // Local disk storage fallback when Cloudinary credentials are not set
    const extMap = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
    const ext = extMap[req.file.mimetype] || '.jpg';
    const filename = `avatar-${user._id}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    const uploadsDir = path.resolve(__dirname, '../uploads');
    fs.mkdirSync(uploadsDir, { recursive: true });
    fs.writeFileSync(path.join(uploadsDir, filename), req.file.buffer);

    // Delete old local avatar file if applicable
    if (user.avatar && user.avatar.includes('/uploads/avatar-')) {
      const oldName = path.basename(user.avatar);
      const oldPath = path.join(uploadsDir, oldName);
      if (fs.existsSync(oldPath)) {
        try {
          fs.unlinkSync(oldPath);
        } catch (_err) {
          // Non-fatal
        }
      }
    }

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    user.avatar = `${baseUrl}/uploads/${filename}`;
    user.avatarPublicId = '';
  }

  await user.save();

  res.json({
    success: true,
    message: 'Profile picture updated.',
    avatar: user.avatar,
    user: user.toSafeJSON(),
  });
});

const getAchievements = asyncHandler(async (req, res) => {
  await ensureDefaultAchievements();
  const targetUserId = req.params.userId || req.user._id;
  const [all, unlocked] = await Promise.all([
    Achievement.find().sort({ category: 1, threshold: 1 }).lean(),
    UserAchievement.find({ user: targetUserId }).lean(),
  ]);

  const unlockedMap = new Map(unlocked.map((u) => [u.achievement.toString(), u.unlockedAt]));
  const items = all.map((ach) => ({
    ...ach,
    unlocked: unlockedMap.has(ach._id.toString()),
    unlockedAt: unlockedMap.get(ach._id.toString()) || null,
  }));

  res.json({
    success: true,
    achievements: items,
    unlockedCount: unlocked.length,
    totalCount: all.length,
  });
});

const searchStudents = asyncHandler(async (req, res) => {
  const q = cleanString(req.query.q || '', 60);
  const limit = Math.min(30, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const filter = {
    isActive: true,
    _id: { $ne: req.user._id },
  };
  if (q) {
    const regex = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: regex }, { username: regex }, { 'academic.major': regex }];
  }

  const users = await User.find(filter)
    .select('name username avatar bio academic stats preferences.profileVisibility')
    .sort({ 'stats.totalFocusMinutes': -1 })
    .limit(limit)
    .lean();

  const followingIds = await Follow.find({
    follower: req.user._id,
    following: { $in: users.map((u) => u._id) },
  }).distinct('following');
  const followingSet = new Set(followingIds.map((id) => id.toString()));

  res.json({
    success: true,
    students: users.map((u) => ({
      _id: u._id,
      name: u.name,
      username: u.username,
      avatar: u.avatar,
      bio: u.preferences?.profileVisibility === 'private' ? '' : u.bio,
      academic: u.preferences?.profileVisibility === 'private' ? {} : u.academic,
      stats: u.stats,
      isFollowing: followingSet.has(u._id.toString()),
    })),
  });
});

const getPublicProfile = asyncHandler(async (req, res) => {
  const { username } = req.params;
  const user = await User.findOne({ username: username.toLowerCase(), isActive: true });
  if (!user) throw ApiError.notFound('Student profile not found.');

  const isSelf = req.user && req.user._id.toString() === user._id.toString();
  const isPrivate = user.preferences?.profileVisibility === 'private' && !isSelf;

  const [followersCount, followingCount, isFollowingDoc, unlockedAchievements, recentSessions] =
    await Promise.all([
      Follow.countDocuments({ following: user._id }),
      Follow.countDocuments({ follower: user._id }),
      req.user && !isSelf
        ? Follow.findOne({ follower: req.user._id, following: user._id }).lean()
        : null,
      isPrivate
        ? []
        : UserAchievement.find({ user: user._id })
            .populate('achievement')
            .sort({ unlockedAt: -1 })
            .lean(),
      isPrivate
        ? []
        : StudySession.find({ user: user._id, type: 'focus', status: 'completed' })
            .select('subject durationMinutes completedAt dateKey')
            .sort({ completedAt: -1 })
            .limit(8)
            .lean(),
    ]);

  res.json({
    success: true,
    profile: {
      ...user.toPublicJSON(),
      bio: isPrivate ? '' : user.bio,
      academic: isPrivate ? {} : user.academic,
      stats: isPrivate
        ? {
            currentStreak: user.stats.currentStreak,
            totalSessions: user.stats.totalSessions,
          }
        : user.stats,
      isPrivate,
      isSelf,
      isFollowing: Boolean(isFollowingDoc),
      followersCount,
      followingCount,
      achievements: unlockedAchievements.map((ua) => ({
        ...ua.achievement,
        unlockedAt: ua.unlockedAt,
      })),
      recentSessions,
    },
  });
});

const listAllUsersAdmin = asyncHandler(async (_req, res) => {
  const users = await User.find()
    .select('name username email role isActive stats createdAt')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json({ success: true, users });
});

module.exports = {
  updateProfile,
  updatePreferences,
  uploadProfileAvatar,
  getAchievements,
  searchStudents,
  getPublicProfile,
  listAllUsersAdmin,
};
