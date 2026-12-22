import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Flame, GraduationCap, Lock, UserCheck, UserPlus } from 'lucide-react';
import { userService } from '../services/userService';
import { socialService } from '../services';
import { useToast } from '../context/ToastContext';
import { Avatar, Badge, ErrorState, PageLoader } from '../components/common';
import { formatMinutes, getApiErrorMessage, timeAgo } from '../utils/formatters';

export const StudentProfilePage = () => {
  const { username } = useParams();
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await userService.getPublicProfile(username);
      setProfile(data.profile);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    load();
  }, [load]);

  const handleFollow = async () => {
    if (!profile) return;
    try {
      const res = await socialService.toggleFollow(profile._id);
      toast.success(res.message);
      setProfile((prev) => ({
        ...prev,
        isFollowing: res.following,
        followersCount: res.followersCount,
      }));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Loading student profile..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!profile) return null;

  return (
    <div className="space-y-6">
      <Link
        to="/leaderboard"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-fm-muted hover:text-fm-text"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Community
      </Link>

      <div className="fm-card p-6 sm:p-8 flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
          <Avatar src={profile.avatar} name={profile.name} size="xl" />
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h1 className="text-2xl font-extrabold text-fm-text">{profile.name}</h1>
              <Badge variant="primary">@{profile.username}</Badge>
            </div>
            {profile.isPrivate ? (
              <p className="text-sm text-fm-muted inline-flex items-center gap-1.5">
                <Lock className="w-4 h-4" /> This student&apos;s profile details are private.
              </p>
            ) : (
              <>
                <p className="text-sm text-fm-muted max-w-xl">{profile.bio || 'Focused FocusMate student.'}</p>
                {(profile.academic?.major || profile.academic?.institution) && (
                  <p className="text-xs text-fm-secondary inline-flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4" />
                    {[profile.academic.major, profile.academic.institution, profile.academic.year]
                      .filter(Boolean)
                      .join(' • ')}
                  </p>
                )}
              </>
            )}
            <div className="flex items-center justify-center sm:justify-start gap-5 pt-1 text-xs text-fm-muted">
              <span>
                <strong className="text-fm-text">{profile.followersCount}</strong> Followers
              </span>
              <span>
                <strong className="text-fm-text">{profile.followingCount}</strong> Following
              </span>
              <span className="inline-flex items-center gap-1 text-amber-400 font-bold">
                <Flame className="w-3.5 h-3.5" /> {profile.stats?.currentStreak || 0}d streak
              </span>
            </div>
          </div>
        </div>

        {!profile.isSelf && (
          <button
            onClick={handleFollow}
            className={profile.isFollowing ? 'fm-btn-secondary' : 'fm-btn-primary'}
          >
            {profile.isFollowing ? (
              <>
                <UserCheck className="w-4 h-4 text-fm-accent" /> Following
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" /> Follow
              </>
            )}
          </button>
        )}
      </div>

      {!profile.isPrivate && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 fm-card p-6 space-y-4">
            <h2 className="text-base font-bold text-fm-text flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              Earned Badges ({profile.achievements?.length || 0})
            </h2>
            {(profile.achievements || []).length === 0 ? (
              <p className="text-sm text-fm-muted">No badges earned yet.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {profile.achievements.map((a) => (
                  <div key={a._id} className="p-3 rounded-xl bg-fm-bg/70 border border-fm-border">
                    <p className="text-xs font-bold text-fm-text">{a.title}</p>
                    <p className="text-[11px] text-fm-muted mt-0.5">{a.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 fm-card p-6 space-y-4">
            <h2 className="text-base font-bold text-fm-text">Recent Verified Sessions</h2>
            {(profile.recentSessions || []).length === 0 ? (
              <p className="text-sm text-fm-muted">No public study sessions yet.</p>
            ) : (
              <div className="divide-y divide-fm-border">
                {profile.recentSessions.map((s) => (
                  <div key={s._id} className="py-3 flex items-center justify-between text-sm">
                    <span className="font-medium text-fm-text">{s.subject}</span>
                    <div className="flex items-center gap-4">
                      <span className="font-mono font-bold text-fm-secondary">
                        {formatMinutes(s.durationMinutes)}
                      </span>
                      <span className="text-xs text-fm-muted">{timeAgo(s.completedAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
