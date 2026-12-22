import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, Flame, Trophy, Users } from 'lucide-react';
import { challengeService } from '../services';
import { useToast } from '../context/ToastContext';
import { Avatar, Badge, ErrorState, PageLoader, ProgressBar } from '../components/common';
import { formatDate, formatMetricValue, getApiErrorMessage } from '../utils/formatters';

export const ChallengeDetailPage = () => {
  const { id } = useParams();
  const toast = useToast();

  const [challenge, setChallenge] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await challengeService.getById(id);
      setChallenge(data.challenge);
      setLeaderboard(data.leaderboard || []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleJoin = async () => {
    try {
      await challengeService.join(id);
      toast.success('Joined challenge!');
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleLeave = async () => {
    try {
      await challengeService.leave(id);
      toast.info('Left challenge.');
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Loading challenge details..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!challenge) return null;

  return (
    <div className="space-y-6">
      <Link
        to="/challenges"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-fm-muted hover:text-fm-text"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Challenges
      </Link>

      {/* Hero Card */}
      <div className="fm-card p-6 sm:p-8 flex flex-col lg:flex-row justify-between gap-6">
        <div className="space-y-3 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {challenge.isOfficial && <Badge variant="secondary">Official</Badge>}
            <Badge variant="primary">{challenge.subject}</Badge>
            {challenge.ended && <Badge variant="danger">Ended</Badge>}
            {challenge.myCompleted && (
              <Badge variant="accent">
                <CheckCircle2 className="w-3 h-3" /> Completed
              </Badge>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-fm-text">{challenge.title}</h1>
          <p className="text-sm text-fm-muted max-w-2xl leading-relaxed">{challenge.description}</p>
          <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-fm-muted">
            <span className="inline-flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              Goal: <strong className="text-fm-text">{formatMetricValue(challenge.targetValue, challenge.metric)}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-4 h-4 text-fm-secondary" />
              {challenge.participantCount} participants
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-fm-primary" />
              {formatDate(challenge.startDate)} → {formatDate(challenge.endDate)}
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-center gap-3 shrink-0 min-w-[200px]">
          {!challenge.ended && !challenge.joined && (
            <button onClick={handleJoin} className="fm-btn-primary py-3">
              Join Challenge
            </button>
          )}
          {challenge.joined && !challenge.ended && (
            <button onClick={handleLeave} className="fm-btn-secondary py-2.5 text-xs">
              Leave Challenge
            </button>
          )}
        </div>
      </div>

      {/* Progress Cards */}
      <div className="grid sm:grid-cols-2 gap-5">
        <div className="fm-card p-6 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="font-bold text-fm-text">Your Progress</span>
            <span className="font-mono font-bold text-fm-primary">
              {formatMetricValue(challenge.myProgress, challenge.metric)} /{' '}
              {formatMetricValue(challenge.targetValue, challenge.metric)}
            </span>
          </div>
          <ProgressBar
            value={challenge.myProgressPercent}
            height="h-3"
            color={challenge.myCompleted ? 'bg-fm-accent' : 'bg-fm-primary'}
          />
          <p className="text-xs text-fm-muted">
            {challenge.joined
              ? `${challenge.myProgressPercent}% of personal target achieved.`
              : 'Join this challenge to start tracking your personal progress.'}
          </p>
        </div>

        <div className="fm-card p-6 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="font-bold text-fm-text">Group Progress</span>
            <span className="font-mono font-bold text-fm-secondary">
              {challenge.groupProgressPercent}%
            </span>
          </div>
          <ProgressBar
            value={challenge.groupProgressPercent}
            height="h-3"
            color="bg-gradient-to-r from-fm-secondary to-fm-accent"
          />
          <p className="text-xs text-fm-muted">
            Combined: {formatMetricValue(challenge.groupProgress, challenge.metric)} of{' '}
            {formatMetricValue(challenge.groupTarget, challenge.metric)} collective goal.
          </p>
        </div>
      </div>

      {/* Leaderboard */}
      <div className="fm-card overflow-hidden">
        <div className="px-6 py-4 border-b border-fm-border">
          <h2 className="text-base font-bold text-fm-text">Challenge Leaderboard</h2>
        </div>
        {leaderboard.length === 0 ? (
          <p className="p-8 text-center text-sm text-fm-muted">
            No participants yet. Be the first to join!
          </p>
        ) : (
          <div className="divide-y divide-fm-border">
            {leaderboard.map((row) => (
              <div
                key={row.user._id}
                className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <span
                    className={`font-mono text-sm font-extrabold w-7 text-center ${
                      row.rank === 1
                        ? 'text-amber-400'
                        : row.rank === 2
                        ? 'text-slate-300'
                        : row.rank === 3
                        ? 'text-orange-400'
                        : 'text-fm-muted'
                    }`}
                  >
                    #{row.rank}
                  </span>
                  <Link
                    to={`/students/${row.user.username}`}
                    className="flex items-center gap-3 min-w-0 hover:opacity-90"
                  >
                    <Avatar src={row.user.avatar} name={row.user.name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-fm-text truncate">{row.user.name}</p>
                      <p className="text-xs text-fm-muted flex items-center gap-2">
                        @{row.user.username}
                        <span className="inline-flex items-center gap-0.5 text-amber-400">
                          <Flame className="w-3 h-3" /> {row.user.stats?.currentStreak || 0}d
                        </span>
                      </p>
                    </div>
                  </Link>
                </div>

                <div className="flex items-center gap-4 w-44 sm:w-56 shrink-0">
                  <div className="flex-1 hidden sm:block">
                    <ProgressBar
                      value={row.progressPercent}
                      height="h-2"
                      color={row.completed ? 'bg-fm-accent' : 'bg-fm-secondary'}
                    />
                  </div>
                  <div className="text-right min-w-[72px]">
                    <p className="font-mono text-sm font-bold text-fm-text">
                      {formatMetricValue(row.progress, challenge.metric)}
                    </p>
                    {row.completed && (
                      <span className="text-[10px] font-bold text-fm-accent">Completed</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
