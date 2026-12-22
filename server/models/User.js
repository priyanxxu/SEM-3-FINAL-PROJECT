const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[a-z0-9_.-]{3,30}$/, 'Username must be 3-30 chars (letters, numbers, _, ., -)'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ['student', 'admin'],
      default: 'student',
    },
    avatar: {
      type: String,
      default: '',
    },
    avatarPublicId: {
      type: String,
      default: '',
      select: false,
    },
    bio: {
      type: String,
      default: '',
      maxlength: [300, 'Bio cannot exceed 300 characters'],
      trim: true,
    },
    academic: {
      institution: { type: String, default: '', trim: true, maxlength: 120 },
      major: { type: String, default: '', trim: true, maxlength: 100 },
      year: { type: String, default: '', trim: true, maxlength: 40 },
      subjects: [{ type: String, trim: true, maxlength: 50 }],
    },
    preferences: {
      dailyGoalMinutes: { type: Number, default: 120, min: 15, max: 720 },
      focusDuration: { type: Number, default: 25, min: 5, max: 120 },
      shortBreakDuration: { type: Number, default: 5, min: 1, max: 30 },
      longBreakDuration: { type: Number, default: 15, min: 5, max: 60 },
      longBreakInterval: { type: Number, default: 4, min: 2, max: 8 },
      autoStartBreaks: { type: Boolean, default: true },
      autoStartFocus: { type: Boolean, default: false },
      soundEnabled: { type: Boolean, default: true },
      streakReminders: { type: Boolean, default: true },
      profileVisibility: {
        type: String,
        enum: ['public', 'private'],
        default: 'public',
      },
    },
    stats: {
      totalFocusMinutes: { type: Number, default: 0 },
      totalSessions: { type: Number, default: 0 },
      currentStreak: { type: Number, default: 0 },
      longestStreak: { type: Number, default: 0 },
      lastStudyDateKey: { type: String, default: null },
      xp: { type: Number, default: 0 },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    passwordChangedAt: {
      type: Date,
      default: null,
      select: false,
    },
    resetPasswordToken: {
      type: String,
      default: null,
      select: false,
    },
    resetPasswordExpires: {
      type: Date,
      default: null,
      select: false,
    },
  },
  { timestamps: true }
);

userSchema.index({ 'stats.totalFocusMinutes': -1 });
userSchema.index({ 'stats.currentStreak': -1 });
userSchema.index({ name: 'text', username: 'text', 'academic.major': 'text' });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  if (!this.isNew) {
    this.passwordChangedAt = new Date(Date.now() - 1000);
  }
  return next();
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    _id: this._id,
    name: this.name,
    username: this.username,
    avatar: this.avatar,
    bio: this.bio,
    academic: this.academic,
    stats: this.stats,
    profileVisibility: this.preferences?.profileVisibility || 'public',
    createdAt: this.createdAt,
  };
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    _id: this._id,
    name: this.name,
    username: this.username,
    email: this.email,
    role: this.role,
    avatar: this.avatar,
    bio: this.bio,
    academic: this.academic,
    preferences: this.preferences,
    stats: this.stats,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('User', userSchema);
