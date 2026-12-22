import { useCallback, useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts';
import { Calendar, Clock, Flame, Target, Timer, TrendingUp } from 'lucide-react';
import { analyticsService } from '../services';
import { ErrorState, PageHeader, PageLoader, StatCard } from '../components/common';
import { SUBJECT_COLORS } from '../utils/constants';
import { formatMinutes, getApiErrorMessage } from '../utils/formatters';

const RANGES = [
  { key: '7d', label: '7 Days' },
  { key: '14d', label: '14 Days' },
  { key: '30d', label: '30 Days' },
  { key: '90d', label: '90 Days' },
  { key: '365d', label: '1 Year' },
];

const FALLBACK_COLORS = ['#7C5CFC', '#38BDF8', '#22C55E', '#F59E0B', '#EC4899', '#A855F7', '#06B6D4'];

const heatColor = (minutes) => {
  if (!minutes || minutes <= 0) return 'bg-fm-bg border-fm-border/60';
  if (minutes < 30) return 'bg-fm-primary/30 border-fm-primary/40';
  if (minutes < 60) return 'bg-fm-primary/55 border-fm-primary/60';
  if (minutes < 120) return 'bg-fm-secondary/70 border-fm-secondary/70';
  return 'bg-fm-accent/85 border-fm-accent';
};

export const AnalyticsPage = () => {
  const [range, setRange] = useState('30d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const res = await analyticsService.get({ range });
      setData(res.analytics);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !data) return <PageLoader label="Crunching your study analytics..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const { summary, dailyTrend, monthlyTrend, subjectDistribution, weekdayDistribution, streak } =
    data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Productivity Analytics"
        subtitle="Real insights generated from your verified study sessions stored in MongoDB."
        actions={
          <div className="inline-flex p-1 rounded-xl bg-fm-surface border border-fm-border flex-wrap">
            {RANGES.map((r) => (
              <button
                key={r.key}
                onClick={() => setRange(r.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  range === r.key
                    ? 'bg-fm-primary text-white shadow-fm-glow'
                    : 'text-fm-muted hover:text-fm-text'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        }
      />

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={Clock}
          label="Total Focus Time"
          value={`${summary.totalHours}h`}
          subtext={`${summary.totalSessions} verified sessions`}
          color="primary"
        />
        <StatCard
          icon={TrendingUp}
          label="Avg Daily Focus"
          value={formatMinutes(summary.avgDailyMinutes)}
          subtext={`Avg session: ${summary.avgSessionMinutes}m`}
          color="secondary"
        />
        <StatCard
          icon={Target}
          label="Goal Completion"
          value={`${summary.goalCompletionRate}%`}
          subtext={`Tasks done: ${summary.taskCompletionRate}%`}
          color="accent"
        />
        <StatCard
          icon={Calendar}
          label="Most Productive Day"
          value={summary.mostProductiveDay}
          subtext={`Consistency: ${streak.weeklyConsistencyScore}% (7d)`}
          color="warning"
        />
      </div>

      {/* Daily Trend */}
      <div className="fm-card p-6">
        <div className="mb-4">
          <h2 className="text-base font-bold text-fm-text">Daily Study Hours</h2>
          <p className="text-xs text-fm-muted">
            {data.range.startKey} → {data.range.endKey}
          </p>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dailyTrend}>
              <defs>
                <linearGradient id="dailyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#38BDF8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis
                dataKey="label"
                stroke="#94A3B8"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                stroke="#94A3B8"
                fontSize={11}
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
                formatter={(_val, _name, props) => [
                  `${formatMinutes(props.payload.minutes)} • ${props.payload.sessions} sessions`,
                  'Focus',
                ]}
              />
              <Area
                type="monotone"
                dataKey="hours"
                stroke="#38BDF8"
                strokeWidth={2.5}
                fill="url(#dailyGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Subject Distribution + Most Productive Days */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 fm-card p-6">
          <h2 className="text-base font-bold text-fm-text mb-1">Subject-Wise Distribution</h2>
          <p className="text-xs text-fm-muted mb-5">Where your focused study time goes</p>
          {subjectDistribution.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-fm-muted">
              No completed focus sessions in this date range.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4 items-center">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={subjectDistribution}
                      dataKey="minutes"
                      nameKey="subject"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {subjectDistribution.map((entry, idx) => (
                        <Cell
                          key={entry.subject}
                          fill={
                            SUBJECT_COLORS[entry.subject] ||
                            FALLBACK_COLORS[idx % FALLBACK_COLORS.length]
                          }
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#151C32',
                        borderColor: 'rgba(148,163,184,0.2)',
                        borderRadius: 12,
                        fontSize: 12,
                      }}
                      formatter={(val) => [formatMinutes(val), 'Study Time']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {subjectDistribution.map((s, idx) => (
                  <div key={s.subject} className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{
                          backgroundColor:
                            SUBJECT_COLORS[s.subject] ||
                            FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
                        }}
                      />
                      <span className="text-fm-text truncate">{s.subject}</span>
                    </div>
                    <span className="font-mono text-fm-muted shrink-0">
                      {formatMinutes(s.minutes)} ({s.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 fm-card p-6">
          <h2 className="text-base font-bold text-fm-text mb-1">Productivity by Weekday</h2>
          <p className="text-xs text-fm-muted mb-5">Total focus hours across days of the week</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekdayDistribution}>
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
                  formatter={(_v, _n, props) => [
                    `${formatMinutes(props.payload.minutes)} (${props.payload.sessions} sessions)`,
                    'Total',
                  ]}
                />
                <Bar dataKey="hours" fill="#7C5CFC" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Monthly Trend + 90-day Streak Heatmap */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 fm-card p-6">
          <h2 className="text-base font-bold text-fm-text mb-1 flex items-center gap-2">
            <Timer className="w-4 h-4 text-fm-accent" />
            Monthly Focus Trend
          </h2>
          <p className="text-xs text-fm-muted mb-4">Hours accumulated per calendar month</p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}h`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#151C32',
                    borderColor: 'rgba(148,163,184,0.2)',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                  formatter={(v) => [`${v}h`, 'Study Time']}
                />
                <Bar dataKey="hours" fill="#22C55E" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 fm-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-fm-text flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400" />
                90-Day Streak Activity Calendar
              </h2>
              <p className="text-xs text-fm-muted mt-0.5">{streak.rule}</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <span className="text-amber-400">Current: {streak.currentStreak}d</span>
              <span className="text-fm-secondary">Best: {streak.longestStreak}d</span>
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="grid gap-1.5 min-w-[340px]" style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}>
              {streak.calendar.map((day) => (
                <div
                  key={day.dateKey}
                  title={`${day.dateKey}: ${formatMinutes(day.minutes)} (${day.sessions} sessions)${day.qualified ? ' • Streak qualified ✓' : ''}`}
                  className={`aspect-square rounded-[4px] border transition-transform hover:scale-125 ${heatColor(day.minutes)}`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-fm-muted pt-1">
            <span>Weekly consistency: <strong className="text-fm-accent">{streak.weeklyConsistencyScore}%</strong> ({streak.qualifiedDaysLast7}/7 days)</span>
            <div className="flex items-center gap-1.5">
              <span>Less</span>
              <span className="w-3 h-3 rounded bg-fm-bg border border-fm-border" />
              <span className="w-3 h-3 rounded bg-fm-primary/30" />
              <span className="w-3 h-3 rounded bg-fm-primary/60" />
              <span className="w-3 h-3 rounded bg-fm-secondary/70" />
              <span className="w-3 h-3 rounded bg-fm-accent/85" />
              <span>More</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
