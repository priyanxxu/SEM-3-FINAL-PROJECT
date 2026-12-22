const StudyRoom = require('../models/StudyRoom');
const RoomMessage = require('../models/RoomMessage');
const { cleanString } = require('../utils/sanitize');
const { isRoomMember, isRoomAdmin } = require('../controllers/roomController');

// Track live online users per room: Map<roomId, Map<userId, { user, status, sockets: Set<socketId> }>>
const roomPresence = new Map();

const getRoomParticipantsPayload = (roomId) => {
  const map = roomPresence.get(roomId);
  if (!map) return [];
  return [...map.values()].map((entry) => ({
    ...entry.user,
    status: entry.status,
    online: true,
  }));
};

const addPresence = (roomId, user, socketId, initialStatus = 'idle') => {
  if (!roomPresence.has(roomId)) {
    roomPresence.set(roomId, new Map());
  }
  const map = roomPresence.get(roomId);
  const uid = user._id.toString();
  if (map.has(uid)) {
    const existing = map.get(uid);
    existing.sockets.add(socketId);
    existing.status = initialStatus || existing.status;
  } else {
    map.set(uid, {
      user: {
        _id: uid,
        name: user.name,
        username: user.username,
        avatar: user.avatar,
      },
      status: initialStatus,
      sockets: new Set([socketId]),
    });
  }
};

const removePresence = (roomId, userId, socketId) => {
  const map = roomPresence.get(roomId);
  if (!map) return;
  const uid = userId.toString();
  const entry = map.get(uid);
  if (!entry) return;
  entry.sockets.delete(socketId);
  if (entry.sockets.size === 0) {
    map.delete(uid);
  }
  if (map.size === 0) {
    roomPresence.delete(roomId);
  }
};

const computeCurrentRemaining = (timer) => {
  if (!timer) return 25 * 60;
  if (!timer.isRunning || !timer.startedAt) return timer.remainingSeconds || timer.durationMinutes * 60;
  const elapsedSec = Math.floor((Date.now() - new Date(timer.startedAt).getTime()) / 1000);
  return Math.max(0, (timer.remainingSeconds || timer.durationMinutes * 60) - elapsedSec);
};

const registerRoomHandlers = (io, socket) => {
  const joinedRooms = new Set();
  const user = socket.user;

  socket.on('room:join', async ({ roomId }, callback) => {
    try {
      if (!roomId) return callback?.({ ok: false, message: 'Room ID required.' });
      const room = await StudyRoom.findOne({ _id: roomId, isActive: true });
      if (!room) return callback?.({ ok: false, message: 'Study room not found.' });

      if (!isRoomMember(room, user._id) && user.role !== 'admin') {
        return callback?.({ ok: false, message: 'Join this room first to connect live.' });
      }

      const key = room._id.toString();
      socket.join(`room:${key}`);
      joinedRooms.add(key);

      const memberRec = room.members.find((m) => m.user.toString() === user._id.toString());
      addPresence(key, user, socket.id, memberRec?.status || 'idle');

      io.to(`room:${key}`).emit('room:participants', {
        roomId: key,
        participants: getRoomParticipantsPayload(key),
      });

      const timer = room.sharedTimer?.toObject ? room.sharedTimer.toObject() : room.sharedTimer;
      return callback?.({
        ok: true,
        participants: getRoomParticipantsPayload(key),
        sharedTimer: {
          ...timer,
          remainingSeconds: computeCurrentRemaining(timer),
          serverTime: Date.now(),
        },
      });
    } catch (err) {
      return callback?.({ ok: false, message: err.message });
    }
  });

  socket.on('room:leave', ({ roomId }) => {
    if (!roomId) return;
    socket.leave(`room:${roomId}`);
    joinedRooms.delete(roomId);
    removePresence(roomId, user._id, socket.id);
    io.to(`room:${roomId}`).emit('room:participants', {
      roomId,
      participants: getRoomParticipantsPayload(roomId),
    });
  });

  socket.on('room:status', async ({ roomId, status }) => {
    if (!roomId || !['studying', 'on_break', 'idle'].includes(status)) return;
    if (!joinedRooms.has(roomId)) return;

    try {
      await StudyRoom.updateOne(
        { _id: roomId, 'members.user': user._id },
        { $set: { 'members.$.status': status } }
      );
      const map = roomPresence.get(roomId);
      const entry = map?.get(user._id.toString());
      if (entry) entry.status = status;

      io.to(`room:${roomId}`).emit('room:participants', {
        roomId,
        participants: getRoomParticipantsPayload(roomId),
      });
    } catch (_err) {
      // Non-fatal
    }
  });

  socket.on('chat:send', async ({ roomId, content }, callback) => {
    try {
      if (!roomId || !joinedRooms.has(roomId)) {
        return callback?.({ ok: false, message: 'Not connected to this room.' });
      }
      const cleaned = cleanString(content || '', 1000);
      if (!cleaned) return callback?.({ ok: false, message: 'Message cannot be empty.' });

      const room = await StudyRoom.findOne({ _id: roomId, isActive: true });
      if (!room || !isRoomMember(room, user._id)) {
        return callback?.({ ok: false, message: 'Unauthorized.' });
      }

      const msg = await RoomMessage.create({
        room: room._id,
        sender: user._id,
        content: cleaned,
        type: 'text',
      });

      const populated = await RoomMessage.findById(msg._id)
        .populate('sender', 'name username avatar')
        .lean();

      io.to(`room:${roomId}`).emit('chat:message', populated);
      return callback?.({ ok: true, message: populated });
    } catch (err) {
      return callback?.({ ok: false, message: err.message });
    }
  });

  socket.on('chat:typing', ({ roomId, isTyping }) => {
    if (!roomId || !joinedRooms.has(roomId)) return;
    socket.to(`room:${roomId}`).emit('chat:typing', {
      roomId,
      user: { _id: user._id.toString(), name: user.name },
      isTyping: Boolean(isTyping),
    });
  });

  socket.on('timer:action', async ({ roomId, action, mode, durationMinutes }, callback) => {
    try {
      if (!roomId || !joinedRooms.has(roomId)) {
        return callback?.({ ok: false, message: 'Not connected to this room.' });
      }
      const room = await StudyRoom.findOne({ _id: roomId, isActive: true });
      if (!room) return callback?.({ ok: false, message: 'Room not found.' });

      if (!isRoomAdmin(room, user._id) && user.role !== 'admin') {
        return callback?.({ ok: false, message: 'Only room hosts can control the shared timer.' });
      }

      const timer = room.sharedTimer;
      if (action === 'start') {
        if (mode && ['focus', 'short_break', 'long_break'].includes(mode)) {
          timer.mode = mode;
        }
        if (durationMinutes) {
          timer.durationMinutes = Math.min(120, Math.max(1, parseInt(durationMinutes, 10)));
        }
        const remaining = computeCurrentRemaining(timer);
        timer.remainingSeconds = remaining > 0 ? remaining : timer.durationMinutes * 60;
        timer.isRunning = true;
        timer.startedAt = new Date();
      } else if (action === 'pause') {
        timer.remainingSeconds = computeCurrentRemaining(timer);
        timer.isRunning = false;
        timer.startedAt = null;
      } else if (action === 'reset') {
        if (mode && ['focus', 'short_break', 'long_break'].includes(mode)) {
          timer.mode = mode;
        }
        const dur = durationMinutes
          ? Math.min(120, Math.max(1, parseInt(durationMinutes, 10)))
          : timer.durationMinutes;
        timer.durationMinutes = dur;
        timer.remainingSeconds = dur * 60;
        timer.isRunning = false;
        timer.startedAt = null;
      } else {
        return callback?.({ ok: false, message: 'Invalid timer action.' });
      }

      timer.updatedBy = user._id;
      await room.save();

      const payload = {
        roomId,
        sharedTimer: {
          mode: timer.mode,
          durationMinutes: timer.durationMinutes,
          isRunning: timer.isRunning,
          startedAt: timer.startedAt,
          remainingSeconds: computeCurrentRemaining(timer),
          updatedBy: user.name,
          serverTime: Date.now(),
        },
      };

      io.to(`room:${roomId}`).emit('timer:sync', payload);
      return callback?.({ ok: true, ...payload });
    } catch (err) {
      return callback?.({ ok: false, message: err.message });
    }
  });

  socket.on('disconnect', () => {
    for (const roomId of joinedRooms) {
      removePresence(roomId, user._id, socket.id);
      io.to(`room:${roomId}`).emit('room:participants', {
        roomId,
        participants: getRoomParticipantsPayload(roomId),
      });
    }
    joinedRooms.clear();
  });
};

module.exports = { registerRoomHandlers, getRoomParticipantsPayload };
