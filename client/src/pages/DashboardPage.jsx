import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  Play,
  Target,
  Timer,
  Trophy,
  Users,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { dashboardService } from '../services';
import { useAuth } from '../context/AuthContext';
import { Badge, ErrorState, PageLoader, ProgressBar, StatCard } from '../components/common';
import { formatMetricValue, formatMinutes, getApiErrorMessage, timeAgo } from '../utils/formatters';

export const DashboardPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await dashboardService.get();
      setData(res.dashboard);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener('fm:session-completed', load);
    return () => window.removeEventListener('fm:session-completed', load);
  }, [load]);

  if (loading) return <PageLoader label="Loading your dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-fm-text tracking-tight">
            {greeting}, <span className="fm-gradient-text">{user?.name?.split(' ')[0]}</span>
          </h1>
          <p className="text-sm text-fm-muted mt-1">
            Stay consistent — every verified 15+ minute focus block builds your streak.
          </p>
        </div>
        <Link to="/pomodoro" className="fm-btn-primary shrink-0">
          <Play className="w-4 h-4 fill-white" />
          Start Focus Session
        </Link>
      </div>

      {/* Streak Reminder */}
      {data.streakReminder && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm text-amber-300 font-medium">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{data.streakReminder}</span>
          </div>
          <Link to="/pomodoro" className="text-xs font-bold text-amber-300 hover:underline">
            Start now →
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={Clock}
          label="Today's Study Time"
          value={formatMinutes(data.today.minutes)}
          subtext={`${data.today.sessions} session${data.today.sessions === 1 ? '' : 's'} completed`}
          color="secondary"
        />
        <StatCard
          icon={Target}
          label="Daily Study Goal"
          value={`${data.today.goalProgressPercent}%`}
          subtext={`${formatMinutes(data.today.minutes)} / ${formatMinutes(data.today.dailyGoalMinutes)}`}
          color="accent"
        />
        <StatCard
          icon={Flame}
          label="Current Streak"
          value={`${data.streak.currentStreak}d`}
          subtext={`Best: ${data.streak.longestStreak} day${data.streak.longestStreak === 1 ? '' : 's'}`}
          color="warning"
        />
        <StatCard
          icon={Timer}
          label="Total Focus Sessions"
          value={data.totalSessions}
          subtext={`${formatMinutes(data.totalFocusMinutes)} total verified`}
          color="primary"
        />
      </div>

      {/* Daily Goal Progress Bar */}
      <div className="fm-card p-5 space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-fm-text">Daily Goal Progress</span>
          <span className="font-mono font-bold text-fm-accent">
            {formatMinutes(data.today.minutes)} / {formatMinutes(data.today.dailyGoalMinutes)}
          </span>
        </div>
        <ProgressBar
          value={data.today.goalProgressPercent}
          height="h-3"
          color="bg-gradient-to-r from-fm-primary via-fm-secondary to-fm-accent"
        />
      </div>

      {/* Weekly Chart + Upcoming Challenges */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 fm-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-fm-text">Weekly Productivity</h2>
              <p className="text-xs text-fm-muted">Focus hours logged over the past 7 days</p>
            </div>
            <Link
              to="/analytics"
              className="text-xs font-semibold text-fm-secondary hover:underline inline-flex items-center gap-1"
            >
              Full Analytics
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.weeklyChart}>
                <defs>
                  <linearGradient id="weeklyHoursGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C5CFC" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#7C5CFC" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `${v}h`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#151C32',
                    borderColor: 'rgba(148,163,184,0.2)',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                  formatter={(value, _name, props) => [
                    `${formatMinutes(props.payload.minutes)} (${props.payload.sessions} sessions)`,
                    'Focus',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="hours"
                  stroke="#7C5CFC"
                  strokeWidth={2.5}
                  fill="url(#weeklyHoursGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Challenges */}
        <div className="lg:col-span-5 fm-card p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-fm-text flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              Active Challenges
            </h2>
            <Link to="/challenges" className="text-xs font-semibold text-fm-secondary hover:underline">
              Explore all
            </Link>
          </div>
          {data.upcomingChallenges.length === 0 ? (
            <p className="text-sm text-fm-muted py-10 text-center">
              No active challenges yet. Create one to rally your peers!
            </p>
          ) : (
            <div className="space-y-3 flex-1">
              {data.upcomingChallenges.map((c) => {
                const pct = Math.min(
                  100,
                  Math.round((c.myProgress / Math.max(1, c.targetValue)) * 100)
                );
                return (
                  <Link
                    key={c._id}
                    to={`/challenges/${c._id}`}
                    className="block p-3.5 rounded-xl bg-fm-bg/70 border border-fm-border hover:border-fm-primary/40 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <p className="text-sm font-semibold text-fm-text truncate">{c.title}</p>
                      <Badge variant={c.myCompleted ? 'accent' : c.joined ? 'primary' : 'default'}>
                        {c.myCompleted ? 'Done' : c.joined ? `${pct}%` : 'Open'}
                      </Badge>
                    </div>
                    <p className="text-xs text-fm-muted mb-2">
                      Target: {formatMetricValue(c.targetValue, c.metric)} • {c.participantCount}{' '}
                      joined
                    </p>
                    {c.joined && <ProgressBar value={pct} height="h-1.5" color="bg-fm-secondary" />}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Rooms + Recent Activity */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 fm-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-fm-text flex items-center gap-2">
              <Users className="w-4 h-4 text-fm-secondary" />
              Your Study Rooms
            </h2>
            <Link to="/rooms" className="text-xs font-semibold text-fm-secondary hover:underline">
              Browse rooms
            </Link>
          </div>
          {data.recentRooms.length === 0 ? (
            <div className="text-center py-8 space-y-3">
              <p className="text-sm text-fm-muted">You haven&apos;t joined any study rooms yet.</p>
              <Link to="/rooms" className="fm-btn-secondary text-xs">
                Find a Study Room
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.recentRooms.map((r) => (
                <Link
                  key={r._id}
                  to={`/rooms/${r._id}`}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-fm-bg/70 border border-fm-border hover:border-fm-secondary/40 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-fm-text truncate">{r.name}</p>
                    <p className="text-xs text-fm-muted">{r.subject}</p>
                  </div>
                  <Badge variant="secondary">{r.memberCount} members</Badge>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 fm-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-fm-text flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-fm-accent" />
              Recent Activity
            </h2>
            <Link to="/tasks" className="text-xs font-semibold text-fm-secondary hover:underline">
              My Tasks
            </Link>
          </div>
          {data.recentActivity.length === 0 ? (
            <p className="text-sm text-fm-muted text-center py-8">
              Complete your first Pomodoro session to see your verified activity here.
            </p>
          ) : (
            <div className="space-y-3">
              {data.recentActivity.map((item) => (
                <div
                  key={item._id}
                  className="flex items-start justify-between gap-3 pb-3 border-b border-fm-border last:border-0 last:pb-0"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-fm-accent/15 text-fm-accent flex items-center justify-center shrink-0 mt-0.5">
                      <Timer className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-fm-text">{item.title}</p>
                      <p className="text-xs text-fm-muted">{item.subtitle}</p>
                    </div>
                  </div>
                  <span className="text-[11px] text-fm-muted whitespace-nowrap">
                    {timeAgo(item.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
