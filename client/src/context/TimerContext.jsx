import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { sessionService } from '../services/sessionService';
import { userService } from '../services/userService';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { playChime } from '../utils/audio';
import { formatTimer, getApiErrorMessage } from '../utils/formatters';

const TimerContext = createContext(null);

export const TimerProvider = ({ children }) => {
  const { user, isAuthenticated, refreshUser } = useAuth();
  const toast = useToast();

  const [durations, setDurations] = useState({
    focus: 25,
    short_break: 5,
    long_break: 15,
    longBreakInterval: 4,
    autoStartBreaks: true,
    autoStartFocus: false,
    soundEnabled: true,
  });

  const [mode, setMode] = useState('focus'); // focus | short_break | long_break
  const [status, setStatus] = useState('idle'); // idle | running | paused
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [sessionId, setSessionId] = useState(null);
  const [subject, setSubject] = useState('Computer Science');
  const [title, setTitle] = useState('Deep Focus Session');
  const [completedCycles, setCompletedCycles] = useState(0);
  const [activeTaskId, setActiveTaskId] = useState(null);
  const [activeRoomId, setActiveRoomId] = useState(null);
  const [busy, setBusy] = useState(false);

  const endTimeRef = useRef(null);
  const completingRef = useRef(false);

  // Sync user preferences into timer settings
  useEffect(() => {
    if (user?.preferences) {
      const p = user.preferences;
      const next = {
        focus: p.focusDuration || 25,
        short_break: p.shortBreakDuration || 5,
        long_break: p.longBreakDuration || 15,
        longBreakInterval: p.longBreakInterval || 4,
        autoStartBreaks: p.autoStartBreaks ?? true,
        autoStartFocus: p.autoStartFocus ?? false,
        soundEnabled: p.soundEnabled ?? true,
      };
      setDurations(next);
      if (status === 'idle') {
        const durSec = (next[mode] || 25) * 60;
        setSecondsLeft(durSec);
        setTotalSeconds(durSec);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.preferences]);

  // Restore any active/paused session from MongoDB on login/reload
  useEffect(() => {
    if (!isAuthenticated) return;
    let mounted = true;
    sessionService
      .getActive()
      .then((res) => {
        if (!mounted || !res.session) return;
        const s = res.session;
        const plannedSec = s.plannedDurationMinutes * 60;
        const now = Date.now();
        const pausedSoFar =
          (s.totalPausedMs || 0) +
          (s.status === 'paused' && s.pausedAt ? Math.max(0, now - new Date(s.pausedAt).getTime()) : 0);
        const elapsedSec = Math.floor(
          Math.max(0, now - new Date(s.startedAt).getTime() - pausedSoFar) / 1000
        );
        const rem = Math.max(0, plannedSec - elapsedSec);

        setSessionId(s._id);
        setMode(s.type);
        setSubject(s.subject || 'General');
        setTitle(s.title || 'Focus Session');
        setTotalSeconds(plannedSec);
        setSecondsLeft(rem);
        setActiveRoomId(s.room || null);
        setActiveTaskId(s.task || null);

        if (s.status === 'active' && rem > 0) {
          endTimeRef.current = now + rem * 1000;
          setStatus('running');
        } else {
          setStatus('paused');
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [isAuthenticated]);

  const sendBrowserNotification = useCallback((heading, body) => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (window.Notification.permission === 'granted') {
        new window.Notification(heading, { body });
      }
    }
  }, []);

  const handleComplete = useCallback(
    async (isManualEarly = false) => {
      if (completingRef.current) return;
      completingRef.current = true;
      setBusy(true);

      const finishedMode = mode;
      const currentId = sessionId;

      try {
        if (currentId) {
          const data = await sessionService.complete(currentId, { subject });
          if (durations.soundEnabled) playChime(finishedMode);
          if (finishedMode === 'focus') {
            toast.success(data.message || 'Focus session saved!', 'Session Complete');
            sendBrowserNotification('Focus Session Complete!', data.message || 'Great work.');
            if (Array.isArray(data.newAchievements)) {
              data.newAchievements.forEach((a) =>
                toast.achievement(a.description, `Badge Unlocked: ${a.title}`)
              );
            }
            window.dispatchEvent(new Event('fm:session-completed'));
            refreshUser();
          } else {
            toast.info('Break finished! Ready to focus again?', 'Break Over');
            sendBrowserNotification('Break Complete', 'Time to start your next focus session!');
          }
        }
      } catch (err) {
        if (isManualEarly) {
          toast.error(getApiErrorMessage(err));
        }
      } finally {
        setSessionId(null);
        setStatus('idle');
        endTimeRef.current = null;
        setBusy(false);
        completingRef.current = false;

        // Automatic mode transition
        if (finishedMode === 'focus') {
          const nextCycles = completedCycles + 1;
          setCompletedCycles(nextCycles);
          const nextMode =
            nextCycles % durations.longBreakInterval === 0 ? 'long_break' : 'short_break';
          const nextSec = durations[nextMode] * 60;
          setMode(nextMode);
          setSecondsLeft(nextSec);
          setTotalSeconds(nextSec);
        } else {
          const nextSec = durations.focus * 60;
          setMode('focus');
          setSecondsLeft(nextSec);
          setTotalSeconds(nextSec);
        }
      }
    },
    [mode, sessionId, subject, durations, completedCycles, toast, sendBrowserNotification, refreshUser]
  );

  // Accurate ticking interval driven by target timestamp
  useEffect(() => {
    if (status !== 'running') {
      document.title = 'FocusMate — Study Together. Stay Focused. Achieve More.';
      return undefined;
    }

    const tick = () => {
      const rem = Math.max(0, Math.round((endTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(rem);
      const label = mode === 'focus' ? 'Focus' : 'Break';
      document.title = `${formatTimer(rem)} • ${label} | FocusMate`;
      if (rem <= 0) {
        handleComplete(false);
      }
    };

    tick();
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, [status, mode, handleComplete]);

  const start = async (overrides = {}) => {
    if (busy) return;
    if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'default') {
      window.Notification.requestPermission().catch(() => {});
    }

    const targetMode = overrides.mode || mode;
    const durMin = overrides.durationMinutes || durations[targetMode] || 25;
    const targetSubject = overrides.subject || subject;
    const targetTitle = overrides.title || title;
    const targetRoom = overrides.room !== undefined ? overrides.room : activeRoomId;
    const targetTask = overrides.task !== undefined ? overrides.task : activeTaskId;

    setBusy(true);
    try {
      const data = await sessionService.start({
        type: targetMode,
        plannedDurationMinutes: durMin,
        subject: targetSubject,
        title: targetTitle,
        room: targetRoom || null,
        task: targetTask || null,
      });
      const durSec = durMin * 60;
      setSessionId(data.session._id);
      setMode(targetMode);
      setSubject(targetSubject);
      setTitle(targetTitle);
      setActiveRoomId(targetRoom || null);
      setActiveTaskId(targetTask || null);
      setTotalSeconds(durSec);
      setSecondsLeft(durSec);
      endTimeRef.current = Date.now() + durSec * 1000;
      setStatus('running');
      toast.info(`${targetMode === 'focus' ? 'Focus session' : 'Break'} started (${durMin}m).`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const pause = async () => {
    if (status !== 'running' || !sessionId || busy) return;
    setBusy(true);
    try {
      await sessionService.pause(sessionId);
      const rem = Math.max(0, Math.round((endTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(rem);
      setStatus('paused');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const resume = async () => {
    if (status !== 'paused' || !sessionId || busy) return;
    setBusy(true);
    try {
      await sessionService.resume(sessionId);
      endTimeRef.current = Date.now() + secondsLeft * 1000;
      setStatus('running');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (sessionId) {
        await sessionService.cancel(sessionId);
      }
    } catch (_err) {
      // Non-fatal
    } finally {
      setSessionId(null);
      setStatus('idle');
      endTimeRef.current = null;
      const durSec = (durations[mode] || 25) * 60;
      setSecondsLeft(durSec);
      setTotalSeconds(durSec);
      setBusy(false);
    }
  };

  const switchMode = async (nextMode) => {
    if (status !== 'idle') {
      await reset();
    }
    setMode(nextMode);
    const durSec = (durations[nextMode] || 25) * 60;
    setSecondsLeft(durSec);
    setTotalSeconds(durSec);
  };

  const saveSettings = async (next) => {
    setDurations((prev) => ({ ...prev, ...next }));
    if (status === 'idle') {
      const nextMin = next[mode] ?? durations[mode];
      setSecondsLeft(nextMin * 60);
      setTotalSeconds(nextMin * 60);
    }
    try {
      await userService.updatePreferences({
        focusDuration: next.focus ?? durations.focus,
        shortBreakDuration: next.short_break ?? durations.short_break,
        longBreakDuration: next.long_break ?? durations.long_break,
        longBreakInterval: next.longBreakInterval ?? durations.longBreakInterval,
        autoStartBreaks: next.autoStartBreaks ?? durations.autoStartBreaks,
        autoStartFocus: next.autoStartFocus ?? durations.autoStartFocus,
        soundEnabled: next.soundEnabled ?? durations.soundEnabled,
      });
      refreshUser();
      toast.success('Timer preferences saved.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const progress =
    totalSeconds > 0 ? Math.min(100, ((totalSeconds - secondsLeft) / totalSeconds) * 100) : 0;

  return (
    <TimerContext.Provider
      value={{
        durations,
        mode,
        status,
        secondsLeft,
        totalSeconds,
        progress,
        sessionId,
        subject,
        title,
        completedCycles,
        activeTaskId,
        activeRoomId,
        busy,
        setSubject,
        setTitle,
        setActiveTaskId,
        setActiveRoomId,
        start,
        pause,
        resume,
        reset,
        completeEarly: () => handleComplete(true),
        switchMode,
        saveSettings,
      }}
    >
      {children}
    </TimerContext.Provider>
  );
};

export const useTimer = () => {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useTimer must be used within TimerProvider');
  return ctx;
};
