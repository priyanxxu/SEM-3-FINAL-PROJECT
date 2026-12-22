import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Flame, Menu, Play, Trash2, Timer } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useTimer } from '../../context/TimerContext';
import { Avatar } from '../common';
import { formatTimer, timeAgo } from '../../utils/formatters';

export const Topbar = ({ onOpenMobileNav }) => {
  const { user } = useAuth();
  const { notifications, unreadCount, markRead, markAllRead, removeNotification } =
    useNotifications();
  const { status, secondsLeft, mode } = useTimer();
  const [notifOpen, setNotifOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 bg-fm-bg/80 backdrop-blur-xl border-b border-fm-border">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileNav}
          className="lg:hidden p-2 rounded-xl text-fm-muted hover:text-fm-text hover:bg-fm-surface border border-fm-border"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {status !== 'idle' ? (
          <Link
            to="/pomodoro"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-fm-primary/15 border border-fm-primary/35 text-xs font-semibold text-fm-text hover:bg-fm-primary/25 transition-colors"
          >
            <Timer className="w-3.5 h-3.5 text-fm-secondary" />
            <span className="hidden sm:inline">{mode === 'focus' ? 'Focus' : 'Break'}</span>
            <span className="font-mono font-bold text-fm-secondary">
              {formatTimer(secondsLeft)}
            </span>
          </Link>
        ) : (
          <Link
            to="/pomodoro"
            className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-fm-surface border border-fm-border text-xs font-semibold text-fm-muted hover:text-fm-text hover:border-fm-primary/40 transition-colors"
          >
            <Play className="w-3 h-3 text-fm-accent fill-fm-accent" />
            Quick Focus
          </Link>
        )}
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <div
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-xs font-bold text-amber-400"
          title="Current consecutive study streak"
        >
          <Flame className="w-3.5 h-3.5 fill-amber-400" />
          <span>{user?.stats?.currentStreak || 0}</span>
        </div>

        {/* Notifications Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setNotifOpen((o) => !o)}
            className="relative p-2 rounded-xl bg-fm-surface border border-fm-border text-fm-muted hover:text-fm-text hover:border-fm-primary/40 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-fm-primary text-white text-[10px] font-bold flex items-center justify-center shadow-fm-glow">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-fm-surface border border-fm-border shadow-2xl overflow-hidden animate-slide-up">
              <div className="px-4 py-3 border-b border-fm-border flex items-center justify-between">
                <h3 className="text-sm font-bold text-fm-text">Notifications</h3>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1 text-xs text-fm-secondary hover:underline font-medium"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-fm-border">
                {notifications.length === 0 ? (
                  <p className="p-6 text-center text-xs text-fm-muted">
                    You&apos;re all caught up! No notifications yet.
                  </p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n._id}
                      className={`p-3.5 flex items-start gap-3 transition-colors hover:bg-white/[0.03] ${
                        !n.read ? 'bg-fm-primary/[0.07]' : ''
                      }`}
                    >
                      <div
                        className="flex-1 min-w-0 cursor-pointer"
                        onClick={() => {
                          if (!n.read) markRead(n._id);
                          setNotifOpen(false);
                          if (n.link) navigate(n.link);
                        }}
                      >
                        <div className="flex items-center gap-2">
                          {!n.read && (
                            <span className="w-2 h-2 rounded-full bg-fm-primary shrink-0" />
                          )}
                          <p className="text-xs font-bold text-fm-text truncate">{n.title}</p>
                        </div>
                        <p className="text-xs text-fm-muted mt-0.5 leading-snug">{n.message}</p>
                        <p className="text-[10px] text-fm-muted/70 mt-1">{timeAgo(n.createdAt)}</p>
                      </div>
                      <button
                        onClick={() => removeNotification(n._id)}
                        className="p-1 text-fm-muted/60 hover:text-fm-danger transition-colors"
                        aria-label="Delete notification"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <Link
          to="/profile"
          className="flex items-center gap-2.5 pl-1 pr-2.5 py-1 rounded-full bg-fm-surface border border-fm-border hover:border-fm-primary/40 transition-colors"
        >
          <Avatar src={user?.avatar} name={user?.name} size="xs" />
          <span className="hidden md:inline text-xs font-semibold text-fm-text max-w-[110px] truncate">
            {user?.name?.split(' ')[0]}
          </span>
        </Link>
      </div>
    </header>
  );
};
