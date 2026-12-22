import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useTimer } from '../context/TimerContext';
import { sessionService } from '../services/sessionService';
import { taskService } from '../services/taskService';
import { Badge, Modal, PageHeader } from '../components/common';
import { MIN_STREAK_SESSION_MINUTES, SUBJECTS } from '../utils/constants';
import { formatMinutes, formatTimer, timeAgo } from '../utils/formatters';

const MODES = [
  { key: 'focus', label: 'Focus' },
  { key: 'short_break', label: 'Short Break' },
  { key: 'long_break', label: 'Long Break' },
];

export const PomodoroPage = () => {
  const {
    durations,
    mode,
    status,
    secondsLeft,
    progress,
    subject,
    title,
    completedCycles,
    activeTaskId,
    busy,
    setSubject,
    setTitle,
    setActiveTaskId,
    start,
    pause,
    resume,
    reset,
    completeEarly,
    switchMode,
    saveSettings,
  } = useTimer();

  const [stats, setStats] = useState({ today: { minutes: 0, sessions: 0 }, week: { minutes: 0, sessions: 0 } });
  const [recentSessions, setRecentSessions] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [customMinutes, setCustomMinutes] = useState('');
  const [draftSettings, setDraftSettings] = useState(durations);

  const loadMeta = useCallback(async () => {
    try {
      const [sStats, sList, tList] = await Promise.all([
        sessionService.getStats(),
        sessionService.list({ type: 'focus', status: 'completed', limit: 8 }),
        taskService.list({ status: 'pending' }),
      ]);
      setStats({ today: sStats.today, week: sStats.week });
      setRecentSessions(sList.sessions || []);
      setTasks(tList.tasks || []);
    } catch (_err) {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    loadMeta();
    window.addEventListener('fm:session-completed', loadMeta);
    return () => window.removeEventListener('fm:session-completed', loadMeta);
  }, [loadMeta]);

  useEffect(() => {
    setDraftSettings(durations);
  }, [durations]);

  const radius = 126;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progress / 100) * circumference;

  const ringColor =
    mode === 'focus' ? '#7C5CFC' : mode === 'short_break' ? '#38BDF8' : '#22C55E';

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    await saveSettings({
      focus: Math.min(120, Math.max(5, parseInt(draftSettings.focus, 10) || 25)),
      short_break: Math.min(30, Math.max(1, parseInt(draftSettings.short_break, 10) || 5)),
      long_break: Math.min(60, Math.max(5, parseInt(draftSettings.long_break, 10) || 15)),
      longBreakInterval: Math.min(8, Math.max(2, parseInt(draftSettings.longBreakInterval, 10) || 4)),
      autoStartBreaks: Boolean(draftSettings.autoStartBreaks),
      soundEnabled: Boolean(draftSettings.soundEnabled),
    });
    setSettingsOpen(false);
  };

  const handleCustomStart = () => {
    const mins = parseInt(customMinutes, 10);
    if (!mins || mins < 5 || mins > 180) return;
    start({ mode: 'focus', durationMinutes: mins });
    setCustomMinutes('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pomodoro Focus Timer"
        subtitle="Timer persists as you browse FocusMate and verifies every session on the server."
        actions={
          <button
            onClick={() => setSettingsOpen(true)}
            className="fm-btn-secondary text-sm"
          >
            <Settings2 className="w-4 h-4" />
            Customize Timer
          </button>
        }
      />

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Main Timer Panel */}
        <div className="lg:col-span-7 fm-card p-6 sm:p-8 flex flex-col items-center">
          {/* Mode Tabs */}
          <div className="inline-flex p-1 rounded-2xl bg-fm-bg/90 border border-fm-border mb-7">
            {MODES.map((m) => (
              <button
                key={m.key}
                onClick={() => switchMode(m.key)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  mode === m.key
                    ? 'bg-fm-primary text-white shadow-fm-glow'
                    : 'text-fm-muted hover:text-fm-text'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Circular Progress Ring */}
          <div className="relative w-72 h-72 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 280 280">
              <circle
                cx="140"
                cy="140"
                r={radius}
                fill="none"
                stroke="rgba(148,163,184,0.12)"
                strokeWidth="12"
              />
              <circle
                cx="140"
                cy="140"
                r={radius}
                fill="none"
                stroke={ringColor}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500 ease-out"
                style={{ filter: `drop-shadow(0 0 12px ${ringColor}66)` }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
              <Badge variant={mode === 'focus' ? 'primary' : mode === 'short_break' ? 'secondary' : 'accent'}>
                {mode === 'focus'
                  ? 'Focus Mode'
                  : mode === 'short_break'
                  ? 'Short Break'
                  : 'Long Break'}
              </Badge>
              <span className="font-mono text-6xl font-bold text-fm-text tracking-tight my-2">
                {formatTimer(secondsLeft)}
              </span>
              <span className="text-xs text-fm-muted font-medium truncate max-w-[180px]">
                {subject} • Cycle {completedCycles % durations.longBreakInterval + 1}/
                {durations.longBreakInterval}
              </span>
            </div>
          </div>

          {/* Session Metadata Inputs */}
          <div className="w-full grid sm:grid-cols-2 gap-3 mt-7">
            <div>
              <label className="fm-label" htmlFor="timer-subject">
                Subject
              </label>
              <select
                id="timer-subject"
                className="fm-input"
                value={subject}
                disabled={status !== 'idle'}
                onChange={(e) => setSubject(e.target.value)}
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="fm-label" htmlFor="timer-task">
                Link Task (optional)
              </label>
              <select
                id="timer-task"
                className="fm-input"
                value={activeTaskId || ''}
                disabled={status !== 'idle'}
                onChange={(e) => setActiveTaskId(e.target.value || null)}
              >
                <option value="">No specific task</option>
                {tasks.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="w-full mt-3">
            <input
              type="text"
              className="fm-input"
              placeholder="What are you focusing on? (e.g., Chapter 4 Trees & Graphs)"
              value={title}
              disabled={status !== 'idle'}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
            {status === 'idle' && (
              <button
                onClick={() => start()}
                disabled={busy}
                className="fm-btn-primary px-8 py-3 text-base"
              >
                <Play className="w-5 h-5 fill-white" />
                Start {mode === 'focus' ? 'Focus' : 'Break'}
              </button>
            )}
            {status === 'running' && (
              <button
                onClick={pause}
                disabled={busy}
                className="fm-btn-secondary px-7 py-3 text-base border-amber-400/40 text-amber-300"
              >
                <Pause className="w-5 h-5" />
                Pause
              </button>
            )}
            {status === 'paused' && (
              <button
                onClick={resume}
                disabled={busy}
                className="fm-btn-primary px-7 py-3 text-base"
              >
                <Play className="w-5 h-5 fill-white" />
                Resume
              </button>
            )}
            {status !== 'idle' && (
              <>
                <button
                  onClick={completeEarly}
                  disabled={busy}
                  className="fm-btn-accent px-5 py-3 text-sm"
                  title="Complete & save verified elapsed minutes"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Finish & Save
                </button>
                <button
                  onClick={reset}
                  disabled={busy}
                  className="fm-btn-danger px-4 py-3 text-sm"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset
                </button>
              </>
            )}
          </div>

          {/* Quick Custom Duration */}
          {status === 'idle' && (
            <div className="w-full mt-6 pt-5 border-t border-fm-border flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-fm-muted">
                <ShieldCheck className="w-4 h-4 text-fm-accent shrink-0" />
                <span>
                  Focus sessions ≥ {MIN_STREAK_SESSION_MINUTES} min count toward your daily streak.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={5}
                  max={180}
                  placeholder="Custom min"
                  className="fm-input w-28 py-1.5 text-xs"
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                />
                <button onClick={handleCustomStart} className="fm-btn-secondary py-1.5 px-3 text-xs">
                  Go
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Stats & History */}
        <div className="lg:col-span-5 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="fm-card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-fm-muted">
                Focused Today
              </p>
              <p className="text-2xl font-extrabold text-fm-text mt-1">
                {formatMinutes(stats.today.minutes)}
              </p>
              <p className="text-xs text-fm-secondary mt-1">
                {stats.today.sessions} session{stats.today.sessions === 1 ? '' : 's'}
              </p>
            </div>
            <div className="fm-card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-fm-muted">
                This Week
              </p>
              <p className="text-2xl font-extrabold text-fm-text mt-1">
                {formatMinutes(stats.week.minutes)}
              </p>
              <p className="text-xs text-fm-accent mt-1">
                {stats.week.sessions} session{stats.week.sessions === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <div className="fm-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-fm-text flex items-center gap-2">
                <Clock className="w-4 h-4 text-fm-primary" />
                Recent Focus Sessions
              </h2>
              <button
                onClick={() => saveSettings({ soundEnabled: !durations.soundEnabled })}
                className="p-1.5 rounded-lg text-fm-muted hover:text-fm-text hover:bg-white/5"
                title={durations.soundEnabled ? 'Mute chime' : 'Enable chime'}
              >
                {durations.soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-fm-accent" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>
            </div>

            {recentSessions.length === 0 ? (
              <p className="text-sm text-fm-muted text-center py-8">
                Your completed verified sessions will appear here.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {recentSessions.map((s) => (
                  <div
                    key={s._id}
                    className="p-3 rounded-xl bg-fm-bg/70 border border-fm-border flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-fm-text truncate">{s.title}</p>
                      <p className="text-xs text-fm-muted">
                        {s.subject} • {timeAgo(s.completedAt)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-mono font-bold text-fm-secondary">
                        {formatMinutes(s.durationMinutes)}
                      </p>
                      {s.qualifiesForStreak && (
                        <span className="text-[10px] font-semibold text-fm-accent">Streak ✓</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Timer Settings Modal */}
      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Customize Pomodoro Timer"
        subtitle="Changes sync automatically to your FocusMate account."
      >
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="fm-label">Focus (min)</label>
              <input
                type="number"
                min={5}
                max={120}
                className="fm-input"
                value={draftSettings.focus}
                onChange={(e) => setDraftSettings({ ...draftSettings, focus: e.target.value })}
              />
            </div>
            <div>
              <label className="fm-label">Short (min)</label>
              <input
                type="number"
                min={1}
                max={30}
                className="fm-input"
                value={draftSettings.short_break}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, short_break: e.target.value })
                }
              />
            </div>
            <div>
              <label className="fm-label">Long (min)</label>
              <input
                type="number"
                min={5}
                max={60}
                className="fm-input"
                value={draftSettings.long_break}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, long_break: e.target.value })
                }
              />
            </div>
          </div>

          <div>
            <label className="fm-label">Long break after how many focus cycles?</label>
            <input
              type="number"
              min={2}
              max={8}
              className="fm-input"
              value={draftSettings.longBreakInterval}
              onChange={(e) =>
                setDraftSettings({ ...draftSettings, longBreakInterval: e.target.value })
              }
            />
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl bg-fm-bg/70 border border-fm-border cursor-pointer">
            <span className="text-sm text-fm-text">Completion sound chime</span>
            <input
              type="checkbox"
              checked={Boolean(draftSettings.soundEnabled)}
              onChange={(e) =>
                setDraftSettings({ ...draftSettings, soundEnabled: e.target.checked })
              }
              className="w-4 h-4 accent-fm-primary"
            />
          </label>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="fm-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="fm-btn-primary">
              Save Preferences
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
