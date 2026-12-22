import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Flame, Search, ShieldCheck, UserPlus, UserCheck } from 'lucide-react';
import { leaderboardService, socialService } from '../services';
import { userService } from '../services/userService';
import { useToast } from '../context/ToastContext';
import { Avatar, Badge, ErrorState, PageHeader, PageLoader } from '../components/common';
import { formatMinutes, getApiErrorMessage } from '../utils/formatters';

export const LeaderboardPage = () => {
  const toast = useToast();

  const [period, setPeriod] = useState('weekly');
  const [metric, setMetric] = useState('minutes');
  const [scope, setScope] = useState('global');
  const [entries, setEntries] = useState([]);
  const [feed, setFeed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [studentQuery, setStudentQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  const load = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const [lb, fd] = await Promise.all([
        leaderboardService.get({ period, metric, scope }),
        socialService.getFeed(),
      ]);
      setEntries(lb.entries || []);
      setFeed(fd.feed || []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [period, metric, scope]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!studentQuery.trim()) {
      setSearchResults([]);
      return undefined;
    }
    const t = setTimeout(async () => {
      try {
        const res = await userService.searchStudents(studentQuery.trim(), 8);
        setSearchResults(res.students || []);
      } catch (_err) {
        // Ignore
      }
    }, 250);
    return () => clearTimeout(t);
  }, [studentQuery]);

  const handleToggleFollow = async (userId) => {
    try {
      const res = await socialService.toggleFollow(userId);
      toast.success(res.message);
      setSearchResults((prev) =>
        prev.map((s) => (s._id === userId ? { ...s, isFollowing: res.following } : s))
      );
      if (scope === 'following') load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leaderboard & Community"
        subtitle="Rankings are calculated exclusively from server-verified focus sessions."
        actions={
          <Badge variant="accent">
            <ShieldCheck className="w-3.5 h-3.5" />
            Verified Stats Only
          </Badge>
        }
      />

      {/* Controls */}
      <div className="fm-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-fm-bg border border-fm-border">
            {[
              { k: 'daily', l: 'Today' },
              { k: 'weekly', l: 'This Week' },
              { k: 'monthly', l: '30 Days' },
              { k: 'all_time', l: 'All Time' },
            ].map((p) => (
              <button
                key={p.k}
                onClick={() => setPeriod(p.k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  period === p.k ? 'bg-fm-primary text-white' : 'text-fm-muted hover:text-fm-text'
                }`}
              >
                {p.l}
              </button>
            ))}
          </div>

          <select
            className="fm-input w-auto py-1.5 text-xs"
            value={metric}
            onChange={(e) => setMetric(e.target.value)}
          >
            <option value="minutes">By Focus Time</option>
            <option value="sessions">By Sessions</option>
            {period === 'all_time' && <option value="streak">By Current Streak</option>}
          </select>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-fm-bg border border-fm-border">
          {['global', 'following'].map((sc) => (
            <button
              key={sc}
              onClick={() => setScope(sc)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                scope === sc ? 'bg-fm-secondary text-slate-950' : 'text-fm-muted hover:text-fm-text'
              }`}
            >
              {sc}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Rankings Table */}
        <div className="lg:col-span-8">
          {loading ? (
            <PageLoader label="Loading rankings..." />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : (
            <div className="fm-card overflow-hidden">
              <div className="px-6 py-4 border-b border-fm-border flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-400" />
                <h2 className="text-base font-bold text-fm-text">Top Focused Students</h2>
              </div>
              {entries.length === 0 ? (
                <p className="p-10 text-center text-sm text-fm-muted">
                  No verified sessions logged for this timeframe yet. Be the first on the board!
                </p>
              ) : (
                <div className="divide-y divide-fm-border">
                  {entries.map((entry) => (
                    <div
                      key={entry.user._id}
                      className={`px-5 py-4 flex items-center justify-between gap-4 transition-colors ${
                        entry.isMe ? 'bg-fm-primary/10' : 'hover:bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span
                          className={`font-mono text-base font-extrabold w-8 text-center ${
                            entry.rank === 1
                              ? 'text-amber-400'
                              : entry.rank === 2
                              ? 'text-slate-300'
                              : entry.rank === 3
                              ? 'text-orange-400'
                              : 'text-fm-muted'
                          }`}
                        >
                          #{entry.rank}
                        </span>
                        <Link
                          to={`/students/${entry.user.username}`}
                          className="flex items-center gap-3 min-w-0 hover:opacity-90"
                        >
                          <Avatar src={entry.user.avatar} name={entry.user.name} size="md" />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-fm-text truncate">
                              {entry.user.name}
                              {entry.isMe && (
                                <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-fm-primary/25 text-[#C4B5FD]">
                                  You
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-fm-muted truncate">
                              @{entry.user.username}
                              {entry.user.major ? ` • ${entry.user.major}` : ''}
                            </p>
                          </div>
                        </Link>
                      </div>

                      <div className="flex items-center gap-5 shrink-0 text-right">
                        <div className="hidden sm:block">
                          <p className="text-xs text-amber-400 font-bold flex items-center justify-end gap-1">
                            <Flame className="w-3.5 h-3.5" /> {entry.currentStreak}d
                          </p>
                          <p className="text-[11px] text-fm-muted">{entry.xp} XP</p>
                        </div>
                        <div className="min-w-[80px]">
                          <p className="font-mono text-sm font-extrabold text-fm-text">
                            {metric === 'sessions'
                              ? `${entry.totalSessions} sess`
                              : metric === 'streak'
                              ? `${entry.currentStreak} days`
                              : formatMinutes(entry.totalMinutes)}
                          </p>
                          <p className="text-[11px] text-fm-muted">
                            {metric === 'sessions'
                              ? formatMinutes(entry.totalMinutes)
                              : `${entry.totalSessions} sessions`}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Find Students + Community Feed */}
        <div className="lg:col-span-4 space-y-5">
          <div className="fm-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-fm-text">Find Study Partners</h2>
            <div className="relative">
              <Search className="w-4 h-4 text-fm-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                className="fm-input pl-9 py-2 text-xs"
                placeholder="Search by name, @username, or major..."
                value={studentQuery}
                onChange={(e) => setStudentQuery(e.target.value)}
              />
            </div>
            {searchResults.length > 0 && (
              <div className="space-y-2 pt-1">
                {searchResults.map((s) => (
                  <div
                    key={s._id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-fm-bg/70 border border-fm-border"
                  >
                    <Link
                      to={`/students/${s.username}`}
                      className="flex items-center gap-2.5 min-w-0 hover:opacity-90"
                    >
                      <Avatar src={s.avatar} name={s.name} size="xs" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-fm-text truncate">{s.name}</p>
                        <p className="text-[10px] text-fm-muted truncate">@{s.username}</p>
                      </div>
                    </Link>
                    <button
                      onClick={() => handleToggleFollow(s._id)}
                      className={`p-1.5 rounded-lg text-xs border transition-colors ${
                        s.isFollowing
                          ? 'bg-fm-accent/15 text-fm-accent border-fm-accent/30'
                          : 'bg-fm-elevated text-fm-text border-fm-border hover:border-fm-primary'
                      }`}
                      title={s.isFollowing ? 'Unfollow' : 'Follow'}
                    >
                      {s.isFollowing ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="fm-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-fm-text">Community Activity Feed</h2>
            {feed.length === 0 ? (
              <p className="text-xs text-fm-muted py-4 text-center">
                Follow classmates to see their verified study milestones here!
              </p>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {feed.slice(0, 10).map((item) => (
                  <div key={item._id} className="flex items-start gap-2.5 text-xs">
                    <Avatar src={item.user?.avatar} name={item.user?.name} size="xs" />
                    <div className="min-w-0 flex-1">
                      <p className="text-fm-text leading-snug">
                        <Link
                          to={`/students/${item.user?.username}`}
                          className="font-bold hover:text-fm-secondary"
                        >
                          {item.user?.name}
                        </Link>{' '}
                        focused for{' '}
                        <span className="font-semibold text-fm-accent">
                          {formatMinutes(item.durationMinutes)}
                        </span>{' '}
                        on {item.subject}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
