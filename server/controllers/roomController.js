const crypto = require('crypto');
const StudyRoom = require('../models/StudyRoom');
const RoomMessage = require('../models/RoomMessage');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { cleanString, escapeRegex } = require('../utils/sanitize');
const { createNotification, getSocketIO } = require('../services/notificationService');
const { evaluateAchievements } = require('../services/achievementService');

const generateInviteCode = () =>
  crypto.randomBytes(4).toString('hex').toUpperCase();

const isRoomMember = (room, userId) =>
  room.members.some((m) => (m.user._id || m.user).toString() === userId.toString());

const isRoomAdmin = (room, userId) =>
  (room.creator._id || room.creator).toString() === userId.toString() ||
  room.admins.some((a) => (a._id || a).toString() === userId.toString());

const sanitizeRoom = (room, userId) => {
  const member = isRoomMember(room, userId);
  const admin = isRoomAdmin(room, userId);
  return {
    _id: room._id,
    name: room.name,
    description: room.description,
    subject: room.subject,
    tags: room.tags,
    visibility: room.visibility,
    inviteCode: admin || (member && room.visibility === 'private') ? room.inviteCode : undefined,
    maxParticipants: room.maxParticipants,
    creator: room.creator,
    admins: room.admins,
    members: room.members,
    memberCount: room.members?.length || 0,
    sharedTimer: room.sharedTimer,
    isMember: member,
    isAdmin: admin,
    isCreator: (room.creator._id || room.creator).toString() === userId.toString(),
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
  };
};

const listRooms = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { search, subject, visibility, mine } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(40, Math.max(1, parseInt(req.query.limit, 10) || 12));

  const filter = { isActive: true };

  if (mine === 'true') {
    filter['members.user'] = userId;
  } else {
    // Only show public rooms, or private rooms the user created/joined/was invited to
    filter.$or = [
      { visibility: 'public' },
      { creator: userId },
      { 'members.user': userId },
      { invitedUsers: userId },
    ];
  }

  if (visibility && ['public', 'private'].includes(visibility)) {
    filter.visibility = visibility;
  }
  if (subject && subject !== 'All') {
    filter.subject = cleanString(subject, 50);
  }
  if (search) {
    const regex = new RegExp(escapeRegex(cleanString(search, 60)), 'i');
    const searchClause = [{ name: regex }, { description: regex }, { subject: regex }];
    filter.$and = [...(filter.$and || []), { $or: searchClause }];
  }

  const [rooms, total, subjects] = await Promise.all([
    StudyRoom.find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('creator', 'name username avatar')
      .populate('members.user', 'name username avatar')
      .lean(),
    StudyRoom.countDocuments(filter),
    StudyRoom.distinct('subject', { isActive: true }),
  ]);

  res.json({
    success: true,
    rooms: rooms.map((r) => sanitizeRoom(r, userId)),
    subjects: subjects.filter(Boolean).sort(),
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

const createRoom = asyncHandler(async (req, res) => {
  const name = cleanString(req.body.name, 80);
  const description = cleanString(req.body.description || '', 400);
  const subject = cleanString(req.body.subject, 50);
  const visibility = req.body.visibility === 'private' ? 'private' : 'public';
  const maxParticipants = Math.min(100, Math.max(2, parseInt(req.body.maxParticipants, 10) || 25));
  const tags = Array.isArray(req.body.tags)
    ? req.body.tags.map((t) => cleanString(t, 30)).filter(Boolean).slice(0, 6)
    : [];

  const room = await StudyRoom.create({
    name,
    description,
    subject,
    tags,
    visibility,
    inviteCode: generateInviteCode(),
    maxParticipants,
    creator: req.user._id,
    admins: [req.user._id],
    members: [{ user: req.user._id, status: 'idle', joinedAt: new Date() }],
  });

  await RoomMessage.create({
    room: room._id,
    sender: req.user._id,
    content: `${req.user.name} created the study room.`,
    type: 'system',
  });

  await evaluateAchievements(req.user._id);

  const populated = await StudyRoom.findById(room._id)
    .populate('creator', 'name username avatar')
    .populate('members.user', 'name username avatar')
    .lean();

  res.status(201).json({
    success: true,
    message: 'Study room created successfully.',
    room: sanitizeRoom(populated, req.user._id),
  });
});

const getRoomById = asyncHandler(async (req, res) => {
  const room = await StudyRoom.findOne({ _id: req.params.id, isActive: true })
    .populate('creator', 'name username avatar')
    .populate('members.user', 'name username avatar stats.currentStreak')
    .lean();

  if (!room) throw ApiError.notFound('Study room not found.');

  const member = isRoomMember(room, req.user._id);
  const invited = room.invitedUsers?.some((id) => id.toString() === req.user._id.toString());

  if (room.visibility === 'private' && !member && !invited && req.user.role !== 'admin') {
    throw ApiError.forbidden('This is a private study room. You need an invite code to join.');
  }

  res.json({
    success: true,
    room: sanitizeRoom(room, req.user._id),
  });
});

const joinRoom = asyncHandler(async (req, res) => {
  const room = await StudyRoom.findOne({ _id: req.params.id, isActive: true });
  if (!room) throw ApiError.notFound('Study room not found.');

  const alreadyMember = isRoomMember(room, req.user._id);
  if (!alreadyMember) {
    const invited = room.invitedUsers.some((id) => id.toString() === req.user._id.toString());
    const providedCode = cleanString(req.body.inviteCode || '', 20).toUpperCase();

    if (room.visibility === 'private' && !invited && providedCode !== room.inviteCode) {
      throw ApiError.forbidden('Valid invite code required to join this private room.');
    }

    if (room.members.length >= room.maxParticipants) {
      throw ApiError.badRequest('This study room is currently full.');
    }

    room.members.push({ user: req.user._id, status: 'idle', joinedAt: new Date() });
    room.invitedUsers = room.invitedUsers.filter(
      (id) => id.toString() !== req.user._id.toString()
    );
    await room.save();

    await RoomMessage.create({
      room: room._id,
      sender: req.user._id,
      content: `${req.user.name} joined the room.`,
      type: 'system',
    });

    const io = getSocketIO();
    if (io) {
      io.to(`room:${room._id}`).emit('room:updated', { roomId: room._id.toString() });
    }
  }

  const populated = await StudyRoom.findById(room._id)
    .populate('creator', 'name username avatar')
    .populate('members.user', 'name username avatar stats.currentStreak')
    .lean();

  res.json({
    success: true,
    message: alreadyMember ? 'Already a member of this room.' : 'Joined study room!',
    room: sanitizeRoom(populated, req.user._id),
  });
});

const joinByInviteCode = asyncHandler(async (req, res) => {
  const inviteCode = cleanString(req.body.inviteCode || '', 20).toUpperCase();
  if (!inviteCode) throw ApiError.badRequest('Invite code is required.');

  const room = await StudyRoom.findOne({ inviteCode, isActive: true });
  if (!room) throw ApiError.notFound('No active study room matches that invite code.');

  if (!isRoomMember(room, req.user._id)) {
    if (room.members.length >= room.maxParticipants) {
      throw ApiError.badRequest('This study room is currently full.');
    }
    room.members.push({ user: req.user._id, status: 'idle', joinedAt: new Date() });
    await room.save();

    await RoomMessage.create({
      room: room._id,
      sender: req.user._id,
      content: `${req.user.name} joined via invite code.`,
      type: 'system',
    });
  }

  const populated = await StudyRoom.findById(room._id)
    .populate('creator', 'name username avatar')
    .populate('members.user', 'name username avatar stats.currentStreak')
    .lean();

  res.json({
    success: true,
    message: `Joined "${room.name}"!`,
    room: sanitizeRoom(populated, req.user._id),
  });
});

const leaveRoom = asyncHandler(async (req, res) => {
  const room = await StudyRoom.findOne({ _id: req.params.id, isActive: true });
  if (!room) throw ApiError.notFound('Study room not found.');

  if (!isRoomMember(room, req.user._id)) {
    throw ApiError.badRequest('You are not a member of this room.');
  }

  room.members = room.members.filter((m) => m.user.toString() !== req.user._id.toString());
  room.admins = room.admins.filter((a) => a.toString() !== req.user._id.toString());

  // Transfer creator ownership if creator leaves while others remain
  if (room.creator.toString() === req.user._id.toString() && room.members.length > 0) {
    room.creator = room.members[0].user;
    if (!room.admins.some((a) => a.toString() === room.creator.toString())) {
      room.admins.push(room.creator);
    }
  }

  await room.save();

  await RoomMessage.create({
    room: room._id,
    sender: req.user._id,
    content: `${req.user.name} left the room.`,
    type: 'system',
  });

  const io = getSocketIO();
  if (io) {
    io.to(`room:${room._id}`).emit('room:updated', { roomId: room._id.toString() });
  }

  res.json({ success: true, message: 'You left the study room.' });
});

const deleteRoom = asyncHandler(async (req, res) => {
  const room = await StudyRoom.findOne({ _id: req.params.id, isActive: true });
  if (!room) throw ApiError.notFound('Study room not found.');

  if (!isRoomAdmin(room, req.user._id) && req.user.role !== 'admin') {
    throw ApiError.forbidden('Only the room creator or admin can delete this room.');
  }

  room.isActive = false;
  await room.save();

  const io = getSocketIO();
  if (io) {
    io.to(`room:${room._id}`).emit('room:deleted', {
      roomId: room._id.toString(),
      message: `Room "${room.name}" was closed by its host.`,
    });
  }

  res.json({ success: true, message: 'Study room deleted.' });
});

const updateRoom = asyncHandler(async (req, res) => {
  const room = await StudyRoom.findOne({ _id: req.params.id, isActive: true });
  if (!room) throw ApiError.notFound('Study room not found.');

  if (!isRoomAdmin(room, req.user._id) && req.user.role !== 'admin') {
    throw ApiError.forbidden('Only room admins can update room settings.');
  }

  if (req.body.name !== undefined) room.name = cleanString(req.body.name, 80);
  if (req.body.description !== undefined) room.description = cleanString(req.body.description, 400);
  if (req.body.subject !== undefined) room.subject = cleanString(req.body.subject, 50);
  if (req.body.visibility && ['public', 'private'].includes(req.body.visibility)) {
    room.visibility = req.body.visibility;
  }
  if (req.body.maxParticipants !== undefined) {
    room.maxParticipants = Math.min(100, Math.max(2, parseInt(req.body.maxParticipants, 10) || 25));
  }
  await room.save();

  const populated = await StudyRoom.findById(room._id)
    .populate('creator', 'name username avatar')
    .populate('members.user', 'name username avatar stats.currentStreak')
    .lean();

  res.json({
    success: true,
    message: 'Room updated.',
    room: sanitizeRoom(populated, req.user._id),
  });
});

const getRoomMessages = asyncHandler(async (req, res) => {
  const room = await StudyRoom.findOne({ _id: req.params.id, isActive: true });
  if (!room) throw ApiError.notFound('Study room not found.');

  if (!isRoomMember(room, req.user._id) && req.user.role !== 'admin') {
    throw ApiError.forbidden('Join the room to view chat messages.');
  }

  const limit = Math.min(100, Math.max(10, parseInt(req.query.limit, 10) || 50));
  const messages = await RoomMessage.find({ room: room._id })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('sender', 'name username avatar')
    .lean();

  res.json({
    success: true,
    messages: messages.reverse(),
  });
});

const postRoomMessage = asyncHandler(async (req, res) => {
  const room = await StudyRoom.findOne({ _id: req.params.id, isActive: true });
  if (!room) throw ApiError.notFound('Study room not found.');

  if (!isRoomMember(room, req.user._id)) {
    throw ApiError.forbidden('Join the room to send messages.');
  }

  const content = cleanString(req.body.content || '', 1000);
  if (!content) throw ApiError.badRequest('Message cannot be empty.');

  const msg = await RoomMessage.create({
    room: room._id,
    sender: req.user._id,
    content,
    type: 'text',
  });

  const populated = await RoomMessage.findById(msg._id)
    .populate('sender', 'name username avatar')
    .lean();

  const io = getSocketIO();
  if (io) {
    io.to(`room:${room._id}`).emit('chat:message', populated);
  }

  res.status(201).json({ success: true, message: populated });
});

const inviteToRoom = asyncHandler(async (req, res) => {
  const room = await StudyRoom.findOne({ _id: req.params.id, isActive: true });
  if (!room) throw ApiError.notFound('Study room not found.');

  if (!isRoomMember(room, req.user._id)) {
    throw ApiError.forbidden('Only room members can invite others.');
  }

  const username = cleanString(req.body.username || '', 30).toLowerCase();
  const target = await User.findOne({ username, isActive: true });
  if (!target) throw ApiError.notFound('No student found with that username.');
  if (target._id.toString() === req.user._id.toString()) {
    throw ApiError.badRequest('You cannot invite yourself.');
  }

  if (
    !room.invitedUsers.some((id) => id.toString() === target._id.toString()) &&
    !isRoomMember(room, target._id)
  ) {
    room.invitedUsers.push(target._id);
    await room.save();
  }

  await createNotification({
    recipient: target._id,
    actor: req.user._id,
    type: 'room_invite',
    title: `Study Room Invitation`,
    message: `${req.user.name} invited you to join "${room.name}" (${room.subject}).`,
    link: `/rooms/${room._id}`,
    metadata: { roomId: room._id, inviteCode: room.inviteCode },
  });

  res.json({
    success: true,
    message: `Invitation sent to @${target.username}!`,
  });
});

module.exports = {
  listRooms,
  createRoom,
  getRoomById,
  joinRoom,
  joinByInviteCode,
  leaveRoom,
  deleteRoom,
  updateRoom,
  getRoomMessages,
  postRoomMessage,
  inviteToRoom,
  isRoomMember,
  isRoomAdmin,
};
