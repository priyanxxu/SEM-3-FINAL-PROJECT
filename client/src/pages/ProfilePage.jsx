import { useCallback, useEffect, useRef, useState } from 'react';
import { Award, Camera, Clock, Flame, GraduationCap, Loader2, Save, Trophy, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { userService } from '../services/userService';
import { useToast } from '../context/ToastContext';
import { Avatar, Badge, PageHeader, StatCard } from '../components/common';
import { formatMinutes, getApiErrorMessage } from '../utils/formatters';

export const ProfilePage = () => {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const fileRef = useRef(null);

  const [achievements, setAchievements] = useState([]);
  const [unlockedCount, setUnlockedCount] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: user?.name || '',
    username: user?.username || '',
    email: user?.email || '',
    bio: user?.bio || '',
    institution: user?.academic?.institution || '',
    major: user?.academic?.major || '',
    year: user?.academic?.year || '',
    subjects: (user?.academic?.subjects || []).join(', '),
  });

  const loadAchievements = useCallback(async () => {
    try {
      const data = await userService.getAchievements();
      setAchievements(data.achievements || []);
      setUnlockedCount(data.unlockedCount || 0);
    } catch (_err) {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    loadAchievements();
  }, [loadAchievements]);

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image must be smaller than 2MB.');
      return;
    }
    setUploading(true);
    try {
      const res = await userService.uploadAvatar(file);
      updateUser(res.user);
      toast.success('Profile picture updated!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await userService.updateProfile({
        name: form.name.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        bio: form.bio.trim(),
        academic: {
          institution: form.institution.trim(),
          major: form.major.trim(),
          year: form.year.trim(),
          subjects: form.subjects
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        },
      });
      updateUser(res.user);
      toast.success('Profile saved successfully!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        subtitle="Manage your academic profile, avatar, and earned achievement badges."
      />

      {/* Profile Summary Header */}
      <div className="fm-card p-6 flex flex-col sm:flex-row items-center sm:items-start gap-5">
        <div className="relative group">
          <Avatar src={user?.avatar} name={user?.name} size="xl" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="absolute inset-0 rounded-full bg-black/55 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white"
            aria-label="Upload avatar"
          >
            {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleAvatarChange}
          />
        </div>

        <div className="text-center sm:text-left flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <h2 className="text-2xl font-extrabold text-fm-text">{user?.name}</h2>
            <Badge variant="primary">@{user?.username}</Badge>
            {user?.role === 'admin' && <Badge variant="warning">Admin</Badge>}
          </div>
          <p className="text-sm text-fm-muted">
            {user?.bio || 'Add a short bio about your study goals.'}
          </p>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1 text-xs text-fm-muted">
            {(user?.academic?.institution || user?.academic?.major) && (
              <span className="inline-flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-fm-secondary" />
                {[user.academic.major, user.academic.institution, user.academic.year]
                  .filter(Boolean)
                  .join(' • ')}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Clock}
          label="Total Focus"
          value={formatMinutes(user?.stats?.totalFocusMinutes || 0)}
          color="primary"
        />
        <StatCard
          icon={Trophy}
          label="Sessions"
          value={user?.stats?.totalSessions || 0}
          color="secondary"
        />
        <StatCard
          icon={Flame}
          label="Current Streak"
          value={`${user?.stats?.currentStreak || 0}d`}
          subtext={`Longest: ${user?.stats?.longestStreak || 0}d`}
          color="warning"
        />
        <StatCard
          icon={Zap}
          label="Total XP"
          value={user?.stats?.xp || 0}
          subtext={`${unlockedCount}/${achievements.length} badges`}
          color="accent"
        />
      </div>

      {/* Edit Form + Achievements */}
      <div className="grid lg:grid-cols-12 gap-6">
        <form onSubmit={handleSave} className="lg:col-span-6 fm-card p-6 space-y-4">
          <h3 className="text-base font-bold text-fm-text">Edit Profile & Academic Details</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="fm-label">Full Name</label>
              <input
                type="text"
                required
                className="fm-input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="fm-label">Username</label>
              <input
                type="text"
                required
                className="fm-input"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="fm-label">Email</label>
            <input
              type="email"
              required
              className="fm-input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div>
            <label className="fm-label">Bio</label>
            <textarea
              rows={3}
              maxLength={300}
              className="fm-input resize-none"
              placeholder="Tell classmates what you're studying..."
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="fm-label">Institution</label>
              <input
                type="text"
                className="fm-input"
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
              />
            </div>
            <div>
              <label className="fm-label">Major / Branch</label>
              <input
                type="text"
                className="fm-input"
                value={form.major}
                onChange={(e) => setForm({ ...form, major: e.target.value })}
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="fm-label">Academic Year</label>
              <input
                type="text"
                className="fm-input"
                placeholder="e.g., Sophomore / Sem 3"
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
              />
            </div>
            <div>
              <label className="fm-label">Subjects (comma-separated)</label>
              <input
                type="text"
                className="fm-input"
                placeholder="DSA, DBMS, Math"
                value={form.subjects}
                onChange={(e) => setForm({ ...form, subjects: e.target.value })}
              />
            </div>
          </div>
          <button type="submit" disabled={saving} className="fm-btn-primary">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Profile
          </button>
        </form>

        {/* Achievements */}
        <div className="lg:col-span-6 fm-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-fm-text flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              Achievement Badges
            </h3>
            <Badge variant="accent">
              {unlockedCount} / {achievements.length} unlocked
            </Badge>
          </div>
          <div className="grid sm:grid-cols-2 gap-3 max-h-[460px] overflow-y-auto pr-1">
            {achievements.map((ach) => (
              <div
                key={ach._id}
                className={`p-3.5 rounded-xl border flex items-start gap-3 transition-all ${
                  ach.unlocked
                    ? 'bg-fm-elevated/90 border-fm-primary/35'
                    : 'bg-fm-bg/50 border-fm-border opacity-50 grayscale'
                }`}
              >
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${ach.color}25`, color: ach.color }}
                >
                  <Award className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-fm-text truncate">{ach.title}</p>
                  <p className="text-[11px] text-fm-muted leading-snug mt-0.5">{ach.description}</p>
                  <p className="text-[10px] font-semibold text-fm-secondary mt-1">
                    +{ach.xpReward} XP {ach.unlocked ? '• Earned ✓' : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
