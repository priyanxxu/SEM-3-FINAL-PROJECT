import { useState } from 'react';
import { Bell, KeyRound, Loader2, Save, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { userService } from '../services/userService';
import { authService } from '../services/authService';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/common';
import { getApiErrorMessage } from '../utils/formatters';

export const SettingsPage = () => {
  const { user, updateUser, persistAuth } = useAuth();
  const toast = useToast();

  const [prefs, setPrefs] = useState({
    dailyGoalMinutes: user?.preferences?.dailyGoalMinutes || 120,
    focusDuration: user?.preferences?.focusDuration || 25,
    shortBreakDuration: user?.preferences?.shortBreakDuration || 5,
    longBreakDuration: user?.preferences?.longBreakDuration || 15,
    soundEnabled: user?.preferences?.soundEnabled ?? true,
    streakReminders: user?.preferences?.streakReminders ?? true,
    profileVisibility: user?.preferences?.profileVisibility || 'public',
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPw, setSavingPw] = useState(false);

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const res = await userService.updatePreferences({
        ...prefs,
        dailyGoalMinutes: parseInt(prefs.dailyGoalMinutes, 10) || 120,
        focusDuration: parseInt(prefs.focusDuration, 10) || 25,
        shortBreakDuration: parseInt(prefs.shortBreakDuration, 10) || 5,
        longBreakDuration: parseInt(prefs.longBreakDuration, 10) || 15,
      });
      updateUser(res.user);
      toast.success('Preferences saved!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSavingPw(true);
    try {
      const res = await authService.changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      if (res.token) persistAuth(res.token, user);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated successfully!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Settings"
        subtitle="Customize your daily goals, timer defaults, privacy, and account security."
      />

      {/* Study & Privacy Preferences */}
      <form onSubmit={handleSavePrefs} className="fm-card p-6 space-y-5">
        <div className="flex items-center gap-2 text-base font-bold text-fm-text">
          <Bell className="w-5 h-5 text-fm-secondary" />
          Study Preferences & Privacy
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="fm-label">Daily Goal (min)</label>
            <input
              type="number"
              min={15}
              max={720}
              className="fm-input"
              value={prefs.dailyGoalMinutes}
              onChange={(e) => setPrefs({ ...prefs, dailyGoalMinutes: e.target.value })}
            />
          </div>
          <div>
            <label className="fm-label">Focus (min)</label>
            <input
              type="number"
              min={5}
              max={120}
              className="fm-input"
              value={prefs.focusDuration}
              onChange={(e) => setPrefs({ ...prefs, focusDuration: e.target.value })}
            />
          </div>
          <div>
            <label className="fm-label">Short Break (min)</label>
            <input
              type="number"
              min={1}
              max={30}
              className="fm-input"
              value={prefs.shortBreakDuration}
              onChange={(e) => setPrefs({ ...prefs, shortBreakDuration: e.target.value })}
            />
          </div>
          <div>
            <label className="fm-label">Long Break (min)</label>
            <input
              type="number"
              min={5}
              max={60}
              className="fm-input"
              value={prefs.longBreakDuration}
              onChange={(e) => setPrefs({ ...prefs, longBreakDuration: e.target.value })}
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <label className="flex items-center justify-between p-3.5 rounded-xl bg-fm-bg/70 border border-fm-border cursor-pointer">
            <div>
              <p className="text-sm font-medium text-fm-text">Timer completion chime</p>
              <p className="text-xs text-fm-muted">Play a gentle chime when sessions end</p>
            </div>
            <input
              type="checkbox"
              checked={prefs.soundEnabled}
              onChange={(e) => setPrefs({ ...prefs, soundEnabled: e.target.checked })}
              className="w-4 h-4 accent-fm-primary"
            />
          </label>
          <label className="flex items-center justify-between p-3.5 rounded-xl bg-fm-bg/70 border border-fm-border cursor-pointer">
            <div>
              <p className="text-sm font-medium text-fm-text">Streak reminders</p>
              <p className="text-xs text-fm-muted">Show gentle nudges to keep streaks alive</p>
            </div>
            <input
              type="checkbox"
              checked={prefs.streakReminders}
              onChange={(e) => setPrefs({ ...prefs, streakReminders: e.target.checked })}
              className="w-4 h-4 accent-fm-primary"
            />
          </label>
        </div>

        <div>
          <label className="fm-label flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" /> Profile Visibility
          </label>
          <select
            className="fm-input sm:w-80"
            value={prefs.profileVisibility}
            onChange={(e) => setPrefs({ ...prefs, profileVisibility: e.target.value })}
          >
            <option value="public">Public (Visible to FocusMate community)</option>
            <option value="private">Private (Hide bio, academics & session history)</option>
          </select>
        </div>

        <button type="submit" disabled={savingPrefs} className="fm-btn-primary">
          {savingPrefs ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Preferences
        </button>
      </form>

      {/* Change Password */}
      <form onSubmit={handleChangePassword} className="fm-card p-6 space-y-4">
        <div className="flex items-center gap-2 text-base font-bold text-fm-text">
          <KeyRound className="w-5 h-5 text-fm-primary" />
          Change Password
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="fm-label">Current Password</label>
            <input
              type="password"
              required
              className="fm-input"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
            />
          </div>
          <div>
            <label className="fm-label">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              className="fm-input"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
            />
          </div>
          <div>
            <label className="fm-label">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={8}
              className="fm-input"
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
            />
          </div>
        </div>
        <button type="submit" disabled={savingPw} className="fm-btn-secondary">
          {savingPw ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
          Update Password
        </button>
      </form>
    </div>
  );
};
