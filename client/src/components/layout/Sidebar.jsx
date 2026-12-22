import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Timer,
  Users,
  CheckSquare,
  Trophy,
  BarChart3,
  Award,
  User,
  Settings,
  LogOut,
  X,
  Flame,
} from 'lucide-react';
import { Avatar, BrandLogo } from '../common';
import { useAuth } from '../../context/AuthContext';
import { useTimer } from '../../context/TimerContext';
import { formatTimer } from '../../utils/formatters';

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/pomodoro', label: 'Pomodoro Timer', icon: Timer },
  { to: '/rooms', label: 'Study Rooms', icon: Users },
  { to: '/tasks', label: 'My Tasks', icon: CheckSquare },
  { to: '/challenges', label: 'Challenges', icon: Trophy },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/leaderboard', label: 'Leaderboard', icon: Award },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const Sidebar = ({ mobileOpen, onClose }) => {
  const { user, logout } = useAuth();
  const { status, secondsLeft, mode } = useTimer();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const content = (
    <div className="flex flex-col h-full bg-[#0D1326]/95 backdrop-blur-xl border-r border-fm-border w-64">
      <div className="px-5 py-5 flex items-center justify-between border-b border-fm-border">
        <NavLink to="/dashboard" onClick={onClose}>
          <BrandLogo showTagline />
        </NavLink>
        {mobileOpen && (
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-fm-muted hover:text-fm-text hover:bg-white/5"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Live Mini Timer indicator inside sidebar if running/paused */}
      {status !== 'idle' && (
        <NavLink
          to="/pomodoro"
          onClick={onClose}
          className="mx-3 mt-3 p-3 rounded-xl bg-fm-primary/15 border border-fm-primary/35 flex items-center justify-between hover:bg-fm-primary/20 transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2 h-2 rounded-full ${
                status === 'running' ? 'bg-fm-accent animate-pulse' : 'bg-amber-400'
              }`}
            />
            <span className="text-xs font-semibold text-fm-text truncate">
              {mode === 'focus' ? 'Focusing' : 'Break'}
            </span>
          </div>
          <span className="font-mono text-sm font-bold text-fm-secondary">
            {formatTimer(secondsLeft)}
          </span>
        </NavLink>
      )}

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-fm-primary/25 to-fm-secondary/10 text-white border border-fm-primary/35 shadow-sm'
                  : 'text-fm-muted hover:text-fm-text hover:bg-white/5 border border-transparent'
              }`
            }
          >
            <Icon className="w-[18px] h-[18px] shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Bottom User Card */}
      <div className="p-3 border-t border-fm-border space-y-2">
        <div className="p-2.5 rounded-xl bg-fm-surface/80 border border-fm-border flex items-center gap-3">
          <Avatar src={user?.avatar} name={user?.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-fm-text truncate">{user?.name}</p>
            <p className="text-[11px] text-fm-muted flex items-center gap-1">
              <Flame className="w-3 h-3 text-amber-400" />
              {user?.stats?.currentStreak || 0} day streak
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-fm-muted hover:text-fm-danger hover:bg-fm-danger/10 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block fixed inset-y-0 left-0 z-30">{content}</aside>
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/65 backdrop-blur-sm" onClick={onClose} />
          <div className="relative z-10 h-full animate-fade-in">{content}</div>
        </div>
      )}
    </>
  );
};
