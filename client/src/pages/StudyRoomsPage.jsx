import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Globe,
  KeyRound,
  Lock,
  Plus,
  Search,
  Users,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { roomService } from '../services/roomService';
import { useToast } from '../context/ToastContext';
import {
  Avatar,
  Badge,
  EmptyState,
  ErrorState,
  Modal,
  PageHeader,
  PageLoader,
} from '../components/common';
import { SUBJECTS } from '../utils/constants';
import { getApiErrorMessage } from '../utils/formatters';

export const StudyRoomsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('All');
  const [mineOnly, setMineOnly] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    description: '',
    subject: 'Computer Science',
    visibility: 'public',
    maxParticipants: 25,
  });

  const loadRooms = useCallback(async () => {
    setError('');
    try {
      const data = await roomService.list({
        search: search.trim() || undefined,
        subject: subject !== 'All' ? subject : undefined,
        mine: mineOnly ? 'true' : undefined,
      });
      setRooms(data.rooms || []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, subject, mineOnly]);

  useEffect(() => {
    const t = setTimeout(loadRooms, 220);
    return () => clearTimeout(t);
  }, [loadRooms]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await roomService.create(form);
      toast.success('Study room created!');
      setCreateOpen(false);
      navigate(`/rooms/${data.room._id}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinByCode = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await roomService.joinByCode(inviteCode.trim());
      toast.success(data.message);
      setCodeOpen(false);
      setInviteCode('');
      navigate(`/rooms/${data.room._id}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoin = async (room) => {
    if (room.isMember) {
      navigate(`/rooms/${room._id}`);
      return;
    }
    try {
      await roomService.join(room._id);
      toast.success(`Joined "${room.name}"!`);
      navigate(`/rooms/${room._id}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Virtual Study Rooms"
        subtitle="Collaborate in live rooms with synchronized timers, status presence, and chat."
        actions={
          <>
            <button onClick={() => setCodeOpen(true)} className="fm-btn-secondary">
              <KeyRound className="w-4 h-4" />
              Join with Code
            </button>
            <button onClick={() => setCreateOpen(true)} className="fm-btn-primary">
              <Plus className="w-4 h-4" />
              Create Room
            </button>
          </>
        }
      />

      {/* Search & Filters */}
      <div className="fm-card p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-fm-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            className="fm-input pl-10"
            placeholder="Search rooms by name, topic, or subject..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="fm-input md:w-52"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        >
          <option value="All">All Subjects</option>
          {SUBJECTS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button
          onClick={() => setMineOnly((v) => !v)}
          className={`fm-btn px-4 ${
            mineOnly
              ? 'bg-fm-primary/20 text-[#C4B5FD] border border-fm-primary/40'
              : 'fm-btn-secondary'
          }`}
        >
          My Rooms
        </button>
      </div>

      {/* Rooms Grid */}
      {loading ? (
        <PageLoader label="Loading study rooms..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadRooms} />
      ) : rooms.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No study rooms found"
          description="Try clearing your filters or create a brand-new study room for your classmates."
          action={
            <button onClick={() => setCreateOpen(true)} className="fm-btn-primary">
              <Plus className="w-4 h-4" />
              Create Study Room
            </button>
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {rooms.map((room) => (
            <div key={room._id} className="fm-card-hover p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <Badge variant="primary">{room.subject}</Badge>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-fm-muted">
                    {room.visibility === 'private' ? (
                      <>
                        <Lock className="w-3.5 h-3.5 text-amber-400" /> Private
                      </>
                    ) : (
                      <>
                        <Globe className="w-3.5 h-3.5 text-fm-accent" /> Public
                      </>
                    )}
                  </span>
                </div>

                <div>
                  <Link
                    to={`/rooms/${room._id}`}
                    className="text-lg font-bold text-fm-text hover:text-fm-secondary transition-colors line-clamp-1"
                  >
                    {room.name}
                  </Link>
                  <p className="text-sm text-fm-muted mt-1 line-clamp-2 min-h-[40px]">
                    {room.description || 'Collaborative focus session room.'}
                  </p>
                </div>

                {/* Members preview */}
                <div className="flex items-center justify-between pt-1">
                  <div className="flex -space-x-2">
                    {(room.members || []).slice(0, 4).map((m) => (
                      <Avatar
                        key={m.user?._id || m._id}
                        src={m.user?.avatar}
                        name={m.user?.name || 'S'}
                        size="xs"
                        className="ring-2 ring-fm-surface"
                      />
                    ))}
                  </div>
                  <span className="text-xs font-semibold text-fm-muted">
                    {room.memberCount} / {room.maxParticipants} members
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-fm-border flex items-center justify-between gap-2">
                <span className="text-xs text-fm-muted truncate">
                  Host: <span className="text-fm-text font-medium">{room.creator?.name}</span>
                </span>
                <button
                  onClick={() => handleJoin(room)}
                  className={room.isMember ? 'fm-btn-secondary py-1.5 px-3 text-xs' : 'fm-btn-primary py-1.5 px-3 text-xs'}
                >
                  {room.isMember ? 'Enter' : 'Join'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Room Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a Study Room"
        subtitle="Bring students together with a shared timer and real-time chat."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="fm-label">Room Name</label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={80}
              className="fm-input"
              placeholder="e.g., DSA Night Grind"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="fm-label">Description</label>
            <textarea
              rows={3}
              maxLength={400}
              className="fm-input resize-none"
              placeholder="What will everyone be working on?"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="fm-label">Subject</label>
              <select
                className="fm-input"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="fm-label">Visibility</label>
              <select
                className="fm-input"
                value={form.visibility}
                onChange={(e) => setForm({ ...form, visibility: e.target.value })}
              >
                <option value="public">Public (Anyone can join)</option>
                <option value="private">Private (Invite code only)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="fm-label">Max Participants</label>
            <input
              type="number"
              min={2}
              max={100}
              className="fm-input"
              value={form.maxParticipants}
              onChange={(e) =>
                setForm({ ...form, maxParticipants: parseInt(e.target.value, 10) || 25 })
              }
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="fm-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="fm-btn-primary">
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Create Room
            </button>
          </div>
        </form>
      </Modal>

      {/* Join by Invite Code Modal */}
      <Modal
        open={codeOpen}
        onClose={() => setCodeOpen(false)}
        title="Join Private Study Room"
        subtitle="Enter the 8-character room invite code shared by your friend."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleJoinByCode} className="space-y-4">
          <input
            type="text"
            required
            className="fm-input font-mono uppercase text-center tracking-widest text-base"
            placeholder="A1B2C3D4"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
          />
          <div className="flex justify-end gap-2.5">
            <button type="button" onClick={() => setCodeOpen(false)} className="fm-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="fm-btn-primary">
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Join Room
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
