import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Calendar, Loader2, Plus, Trophy, Users } from 'lucide-react';
import { challengeService } from '../services';
import { useToast } from '../context/ToastContext';
import {
  Badge,
  EmptyState,
  ErrorState,
  Modal,
  PageHeader,
  PageLoader,
  ProgressBar,
} from '../components/common';
import { METRIC_LABELS, SUBJECTS } from '../utils/constants';
import { formatDate, formatMetricValue, getApiErrorMessage } from '../utils/formatters';

export const ChallengesPage = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [challenges, setChallenges] = useState([]);
  const [statusTab, setStatusTab] = useState('active'); // active | joined | past
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const defaultEnd = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const [form, setForm] = useState({
    title: '',
    description: '',
    metric: 'minutes',
    targetValue: 600,
    subject: 'All Subjects',
    endDate: defaultEnd,
  });

  const loadChallenges = useCallback(async () => {
    setError('');
    try {
      const data = await challengeService.list({ status: statusTab });
      setChallenges(data.challenges || []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusTab]);

  useEffect(() => {
    loadChallenges();
  }, [loadChallenges]);

  const handleJoin = async (id) => {
    try {
      await challengeService.join(id);
      toast.success('Joined challenge! Good luck!');
      loadChallenges();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await challengeService.create(form);
      toast.success('Challenge created!');
      setCreateOpen(false);
      navigate(`/challenges/${res.challenge._id}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Group Study Challenges"
        subtitle="Stay motivated with shared targets, progress bars, completion badges, and leaderboards."
        actions={
          <button onClick={() => setCreateOpen(true)} className="fm-btn-primary">
            <Plus className="w-4 h-4" />
            Create Challenge
          </button>
        }
      />

      <div className="inline-flex p-1 rounded-xl bg-fm-surface border border-fm-border">
        {[
          { key: 'active', label: 'Active' },
          { key: 'joined', label: 'My Challenges' },
          { key: 'past', label: 'History' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusTab(tab.key)}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              statusTab === tab.key
                ? 'bg-fm-primary text-white shadow-fm-glow'
                : 'text-fm-muted hover:text-fm-text'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader label="Loading challenges..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadChallenges} />
      ) : challenges.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No challenges here yet"
          description="Launch a 7-day consistency sprint or weekly hour goal for the community."
          action={
            <button onClick={() => setCreateOpen(true)} className="fm-btn-primary">
              <Plus className="w-4 h-4" /> Create Challenge
            </button>
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {challenges.map((c) => (
            <div key={c._id} className="fm-card-hover p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: `${c.badgeColor || '#7C5CFC'}28`, border: `1px solid ${c.badgeColor || '#7C5CFC'}66` }}
                  >
                    <Trophy className="w-5 h-5" style={{ color: c.badgeColor || '#7C5CFC' }} />
                  </div>
                  <div className="flex flex-wrap gap-1.5 justify-end">
                    {c.isOfficial && <Badge variant="secondary">Official</Badge>}
                    {c.myCompleted && <Badge variant="accent">Completed</Badge>}
                  </div>
                </div>

                <div>
                  <Link
                    to={`/challenges/${c._id}`}
                    className="text-lg font-bold text-fm-text hover:text-fm-secondary transition-colors"
                  >
                    {c.title}
                  </Link>
                  <p className="text-sm text-fm-muted mt-1 line-clamp-2">{c.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-fm-muted">
                  <span className="font-semibold text-fm-text">
                    Target: {formatMetricValue(c.targetValue, c.metric)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> {c.participantCount}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> Ends {formatDate(c.endDate)}
                  </span>
                </div>

                {c.joined && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-fm-muted">Your Progress</span>
                      <span className="font-bold text-fm-text">
                        {formatMetricValue(c.myProgress, c.metric)} ({c.myProgressPercent}%)
                      </span>
                    </div>
                    <ProgressBar
                      value={c.myProgressPercent}
                      color={c.myCompleted ? 'bg-fm-accent' : 'bg-fm-primary'}
                    />
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-fm-border flex items-center justify-between gap-2">
                <Link
                  to={`/challenges/${c._id}`}
                  className="text-xs font-semibold text-fm-secondary hover:underline inline-flex items-center gap-1"
                >
                  Leaderboard <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                {!c.ended && !c.joined && (
                  <button
                    onClick={() => handleJoin(c._id)}
                    className="fm-btn-primary py-1.5 px-3.5 text-xs"
                  >
                    Join Challenge
                  </button>
                )}
                {c.joined && (
                  <Badge variant={c.myCompleted ? 'accent' : 'primary'}>
                    {c.myCompleted ? 'Badge Earned' : 'Joined'}
                  </Badge>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Challenge Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Group Challenge"
        subtitle="Progress updates automatically from verified study sessions."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="fm-label">Challenge Title</label>
            <input
              type="text"
              required
              minLength={4}
              maxLength={100}
              className="fm-input"
              placeholder="e.g., 20 Hours in One Week"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div>
            <label className="fm-label">Description</label>
            <textarea
              rows={3}
              required
              className="fm-input resize-none"
              placeholder="Describe the goal and encourage peers to join..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="fm-label">Metric</label>
              <select
                className="fm-input"
                value={form.metric}
                onChange={(e) => setForm({ ...form, metric: e.target.value })}
              >
                {Object.entries(METRIC_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="fm-label">Target Value</label>
              <input
                type="number"
                required
                min={1}
                className="fm-input"
                value={form.targetValue}
                onChange={(e) =>
                  setForm({ ...form, targetValue: parseInt(e.target.value, 10) || 1 })
                }
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="fm-label">Subject</label>
              <select
                className="fm-input"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              >
                <option value="All Subjects">All Subjects</option>
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="fm-label">End Date</label>
              <input
                type="date"
                required
                className="fm-input"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="fm-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="fm-btn-primary">
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Create Challenge
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
