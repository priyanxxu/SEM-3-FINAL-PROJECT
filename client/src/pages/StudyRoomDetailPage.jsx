import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Copy,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Send,
  Trash2,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  Lock,
  Globe,
} from 'lucide-react';
import { roomService } from '../services/roomService';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import {
  Avatar,
  Badge,
  ConfirmDialog,
  ErrorState,
  Modal,
  PageLoader,
} from '../components/common';
import { ROOM_STATUS_META } from '../utils/constants';
import { formatTimer, getApiErrorMessage, timeAgo } from '../utils/formatters';

export const StudyRoomDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  const toast = useToast();

  const [room, setRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [myStatus, setMyStatus] = useState('studying');
  const [chatText, setChatText] = useState('');
  const [typingUsers, setTypingUsers] = useState([]);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteUsername, setInviteUsername] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  // Shared timer state synced from server timestamps
  const [sharedTimer, setSharedTimer] = useState({
    mode: 'focus',
    durationMinutes: 25,
    isRunning: false,
    remainingSeconds: 25 * 60,
  });
  const timerTargetRef = useRef(null);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const loadRoom = useCallback(async () => {
    setError('');
    try {
      const data = await roomService.getById(id);
      setRoom(data.room);
      if (data.room.isMember) {
        const msgData = await roomService.getMessages(id, 80);
        setMessages(msgData.messages || []);
      }
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadRoom();
  }, [loadRoom]);

  // Apply synced shared timer payload
  const applyTimerSync = useCallback((timer) => {
    if (!timer) return;
    setSharedTimer({
      mode: timer.mode || 'focus',
      durationMinutes: timer.durationMinutes || 25,
      isRunning: Boolean(timer.isRunning),
      remainingSeconds: timer.remainingSeconds ?? (timer.durationMinutes || 25) * 60,
    });
    if (timer.isRunning) {
      timerTargetRef.current = Date.now() + (timer.remainingSeconds || 0) * 1000;
    } else {
      timerTargetRef.current = null;
    }
  }, []);

  // Local tick for shared timer display
  useEffect(() => {
    if (!sharedTimer.isRunning || !timerTargetRef.current) return undefined;
    const interval = setInterval(() => {
      const rem = Math.max(0, Math.round((timerTargetRef.current - Date.now()) / 1000));
      setSharedTimer((prev) => ({ ...prev, remainingSeconds: rem }));
      if (rem === 0) {
        setSharedTimer((prev) => ({ ...prev, isRunning: false }));
      }
    }, 500);
    return () => clearInterval(interval);
  }, [sharedTimer.isRunning]);

  // Connect Socket.IO room events
  useEffect(() => {
    if (!socket || !room?.isMember) return undefined;

    socket.emit('room:join', { roomId: id }, (res) => {
      if (res?.ok) {
        setParticipants(res.participants || []);
        applyTimerSync(res.sharedTimer);
        socket.emit('room:status', { roomId: id, status: myStatus });
      }
    });

    const onParticipants = ({ roomId, participants: list }) => {
      if (roomId === id) setParticipants(list || []);
    };
    const onMessage = (msg) => {
      setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
    };
    const onTimerSync = ({ roomId, sharedTimer: t }) => {
      if (roomId === id) applyTimerSync(t);
    };
    const onTyping = ({ roomId, user: typer, isTyping }) => {
      if (roomId !== id || typer._id === user._id) return;
      setTypingUsers((prev) => {
        const filtered = prev.filter((u) => u._id !== typer._id);
        return isTyping ? [...filtered, typer] : filtered;
      });
    };
    const onDeleted = ({ roomId, message }) => {
      if (roomId === id) {
        toast.info(message || 'Room closed.');
        navigate('/rooms');
      }
    };
    const onUpdated = ({ roomId }) => {
      if (roomId === id) loadRoom();
    };

    socket.on('room:participants', onParticipants);
    socket.on('chat:message', onMessage);
    socket.on('timer:sync', onTimerSync);
    socket.on('chat:typing', onTyping);
    socket.on('room:deleted', onDeleted);
    socket.on('room:updated', onUpdated);

    return () => {
      socket.emit('room:leave', { roomId: id });
      socket.off('room:participants', onParticipants);
      socket.off('chat:message', onMessage);
      socket.off('timer:sync', onTimerSync);
      socket.off('chat:typing', onTyping);
      socket.off('room:deleted', onDeleted);
      socket.off('room:updated', onUpdated);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, room?.isMember, id, user?._id]);

  // Auto-scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleStatusChange = (nextStatus) => {
    setMyStatus(nextStatus);
    socket?.emit('room:status', { roomId: id, status: nextStatus });
  };

  const handleTimerAction = (action, modeOverride) => {
    if (!socket) return;
    socket.emit(
      'timer:action',
      {
        roomId: id,
        action,
        mode: modeOverride || sharedTimer.mode,
        durationMinutes:
          modeOverride === 'short_break' ? 5 : modeOverride === 'long_break' ? 15 : modeOverride === 'focus' ? 25 : undefined,
      },
      (res) => {
        if (!res?.ok) toast.error(res?.message || 'Could not update shared timer.');
      }
    );
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    const content = chatText.trim();
    if (!content) return;
    setChatText('');
    socket?.emit('chat:typing', { roomId: id, isTyping: false });

    if (socket && connected) {
      socket.emit('chat:send', { roomId: id, content }, (res) => {
        if (!res?.ok) toast.error(res?.message || 'Message failed to send.');
      });
    } else {
      try {
        const res = await roomService.sendMessage(id, content);
        setMessages((prev) => [...prev, res.message]);
      } catch (err) {
        toast.error(getApiErrorMessage(err));
      }
    }
  };

  const handleChatInput = (val) => {
    setChatText(val);
    if (!socket) return;
    socket.emit('chat:typing', { roomId: id, isTyping: true });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('chat:typing', { roomId: id, isTyping: false });
    }, 1200);
  };

  const handleJoinRoom = async () => {
    try {
      const data = await roomService.join(id);
      setRoom(data.room);
      toast.success('Joined room!');
      const msgData = await roomService.getMessages(id, 80);
      setMessages(msgData.messages || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleLeave = async () => {
    try {
      await roomService.leave(id);
      toast.info('Left study room.');
      navigate('/rooms');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    try {
      await roomService.remove(id);
      toast.success('Study room deleted.');
      navigate('/rooms');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    try {
      const res = await roomService.invite(id, inviteUsername.trim());
      toast.success(res.message);
      setInviteUsername('');
      setInviteOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const copyCode = () => {
    if (!room?.inviteCode) return;
    navigator.clipboard.writeText(room.inviteCode);
    toast.success('Invite code copied!');
  };

  if (loading) return <PageLoader label="Entering study room..." />;
  if (error) return <ErrorState message={error} onRetry={loadRoom} />;
  if (!room) return null;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/rooms"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-fm-muted hover:text-fm-text"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Study Rooms
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-extrabold text-fm-text">{room.name}</h1>
            <Badge variant="primary">{room.subject}</Badge>
            <Badge variant={room.visibility === 'private' ? 'warning' : 'accent'}>
              {room.visibility === 'private' ? (
                <>
                  <Lock className="w-3 h-3" /> Private
                </>
              ) : (
                <>
                  <Globe className="w-3 h-3" /> Public
                </>
              )}
            </Badge>
          </div>
          {room.description && <p className="text-sm text-fm-muted">{room.description}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {room.isMember && (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border ${
                connected
                  ? 'bg-fm-accent/10 text-fm-accent border-fm-accent/30'
                  : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
              }`}
            >
              {connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {connected ? 'Live' : 'Reconnecting'}
            </span>
          )}
          {room.inviteCode && (
            <button onClick={copyCode} className="fm-btn-secondary text-xs py-2">
              <Copy className="w-3.5 h-3.5" />
              Code: <span className="font-mono">{room.inviteCode}</span>
            </button>
          )}
          {room.isMember && (
            <button onClick={() => setInviteOpen(true)} className="fm-btn-secondary text-xs py-2">
              <UserPlus className="w-3.5 h-3.5" />
              Invite
            </button>
          )}
          {room.isMember && (
            <button onClick={handleLeave} className="fm-btn-secondary text-xs py-2">
              <LogOut className="w-3.5 h-3.5" />
              Leave
            </button>
          )}
          {room.isAdmin && (
            <button onClick={() => setDeleteConfirm(true)} className="fm-btn-danger text-xs py-2">
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          )}
        </div>
      </div>

      {!room.isMember ? (
        <div className="fm-card p-10 text-center space-y-4">
          <Users className="w-10 h-10 text-fm-secondary mx-auto" />
          <h2 className="text-xl font-bold text-fm-text">Join this room to study together</h2>
          <p className="text-sm text-fm-muted max-w-md mx-auto">
            Connect to the shared room timer, see live studying members, and chat in real time.
          </p>
          <button onClick={handleJoinRoom} className="fm-btn-primary">
            Join Study Room
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-5">
          {/* Left: Shared Timer + Participants */}
          <div className="lg:col-span-5 space-y-5">
            {/* Shared Room Timer */}
            <div className="fm-card p-6 text-center space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-fm-secondary">
                  Shared Room Timer
                </span>
                <Badge variant={sharedTimer.isRunning ? 'accent' : 'default'}>
                  {sharedTimer.isRunning ? 'Running' : 'Paused'}
                </Badge>
              </div>

              <div className="py-4 rounded-2xl bg-fm-bg/90 border border-fm-border">
                <p className="text-xs uppercase tracking-widest text-fm-muted font-semibold">
                  {sharedTimer.mode.replace('_', ' ')}
                </p>
                <p className="font-mono text-5xl font-bold text-fm-text my-2 tracking-wider">
                  {formatTimer(sharedTimer.remainingSeconds)}
                </p>
              </div>

              {room.isAdmin ? (
                <div className="space-y-3">
                  <div className="flex justify-center gap-2">
                    {['focus', 'short_break', 'long_break'].map((m) => (
                      <button
                        key={m}
                        onClick={() => handleTimerAction('reset', m)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                          sharedTimer.mode === m
                            ? 'bg-fm-primary/20 text-[#C4B5FD] border-fm-primary/40'
                            : 'bg-fm-bg border-fm-border text-fm-muted hover:text-fm-text'
                        }`}
                      >
                        {m === 'focus' ? '25m Focus' : m === 'short_break' ? '5m Break' : '15m Long'}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-center gap-2.5">
                    {sharedTimer.isRunning ? (
                      <button
                        onClick={() => handleTimerAction('pause')}
                        className="fm-btn-secondary py-2"
                      >
                        <Pause className="w-4 h-4" /> Pause
                      </button>
                    ) : (
                      <button
                        onClick={() => handleTimerAction('start')}
                        className="fm-btn-primary py-2"
                      >
                        <Play className="w-4 h-4 fill-white" /> Start
                      </button>
                    )}
                    <button
                      onClick={() => handleTimerAction('reset')}
                      className="fm-btn-secondary py-2"
                    >
                      <RotateCcw className="w-4 h-4" /> Reset
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-fm-muted">
                  Controlled by room host ({room.creator?.name}). Synced live for everyone.
                </p>
              )}

              {/* My Live Status Selector */}
              <div className="pt-4 border-t border-fm-border">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-fm-muted mb-2">
                  Your Study Status
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {Object.entries(ROOM_STATUS_META).map(([key, meta]) => (
                    <button
                      key={key}
                      onClick={() => handleStatusChange(key)}
                      className={`px-2 py-1.5 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all ${
                        myStatus === key
                          ? 'bg-fm-elevated border-fm-primary/50 text-fm-text'
                          : 'bg-fm-bg/50 border-fm-border text-fm-muted hover:text-fm-text'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Participants & Members */}
            <div className="fm-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-fm-text flex items-center gap-2">
                  <Users className="w-4 h-4 text-fm-secondary" />
                  Participants ({participants.length} live / {room.memberCount} total)
                </h2>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {room.members.map((m) => {
                  const u = m.user;
                  const live = participants.find((p) => p._id === (u?._id || u));
                  const statusKey = live?.status || m.status || 'idle';
                  const meta = ROOM_STATUS_META[statusKey] || ROOM_STATUS_META.idle;
                  return (
                    <div
                      key={u?._id || m._id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-fm-bg/60 border border-fm-border"
                    >
                      <Link
                        to={`/students/${u?.username}`}
                        className="flex items-center gap-2.5 min-w-0 hover:opacity-90"
                      >
                        <div className="relative">
                          <Avatar src={u?.avatar} name={u?.name} size="sm" />
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-fm-bg ${
                              live ? meta.dot : 'bg-slate-600'
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-fm-text truncate">
                            {u?.name}
                            {(u?._id || u) === room.creator?._id && (
                              <span className="ml-1.5 text-[10px] text-fm-primary">Host</span>
                            )}
                          </p>
                          <p className="text-[11px] text-fm-muted">@{u?.username}</p>
                        </div>
                      </Link>
                      <span className={`text-[11px] font-semibold ${live ? meta.text : 'text-slate-500'}`}>
                        {live ? meta.label : 'Offline'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Live Room Chat */}
          <div className="lg:col-span-7 fm-card flex flex-col h-[600px] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-fm-border flex items-center justify-between">
              <h2 className="text-sm font-bold text-fm-text">Room Chat</h2>
              <span className="text-xs text-fm-muted">{messages.length} messages</span>
            </div>

            <div className="flex-1 p-4 space-y-3 overflow-y-auto">
              {messages.map((msg) => {
                if (msg.type === 'system') {
                  return (
                    <div key={msg._id} className="text-center">
                      <span className="inline-block px-3 py-1 rounded-full bg-fm-bg text-[11px] text-fm-muted border border-fm-border">
                        {msg.content}
                      </span>
                    </div>
                  );
                }
                const isMine = msg.sender?._id === user?._id;
                return (
                  <div
                    key={msg._id}
                    className={`flex gap-2.5 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}
                  >
                    <Avatar src={msg.sender?.avatar} name={msg.sender?.name} size="xs" />
                    <div
                      className={`max-w-[75%] rounded-2xl px-3.5 py-2 ${
                        isMine
                          ? 'bg-fm-primary text-white rounded-tr-sm'
                          : 'bg-fm-elevated border border-fm-border text-fm-text rounded-tl-sm'
                      }`}
                    >
                      {!isMine && (
                        <p className="text-[11px] font-bold text-fm-secondary mb-0.5">
                          {msg.sender?.name}
                        </p>
                      )}
                      <p className="text-sm break-words leading-snug">{msg.content}</p>
                      <p
                        className={`text-[10px] mt-1 ${
                          isMine ? 'text-white/70 text-right' : 'text-fm-muted'
                        }`}
                      >
                        {timeAgo(msg.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
              {typingUsers.length > 0 && (
                <p className="text-xs text-fm-muted italic">
                  {typingUsers.map((t) => t.name).join(', ')} typing...
                </p>
              )}
              <div ref={messagesEndRef} />
            </div>

            <form
              onSubmit={handleSendChat}
              className="p-3.5 border-t border-fm-border flex items-center gap-2.5 bg-fm-bg/40"
            >
              <input
                type="text"
                className="fm-input flex-1"
                placeholder="Share a quick check-in or encouragement..."
                maxLength={1000}
                value={chatText}
                onChange={(e) => handleChatInput(e.target.value)}
              />
              <button
                type="submit"
                disabled={!chatText.trim()}
                className="fm-btn-primary px-4 py-2.5"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Invite Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite a Student"
        subtitle="Send an instant room invitation notification by username."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleInvite} className="space-y-4">
          <input
            type="text"
            required
            className="fm-input"
            placeholder="Enter username (e.g. maya_patel)"
            value={inviteUsername}
            onChange={(e) => setInviteUsername(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setInviteOpen(false)} className="fm-btn-secondary">
              Cancel
            </button>
            <button type="submit" className="fm-btn-primary">
              Send Invite
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteConfirm}
        onClose={() => setDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete Study Room?"
        message="This will close the room for all members. This action cannot be undone."
        confirmLabel="Delete Room"
      />
    </div>
  );
};
