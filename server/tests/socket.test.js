const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const { createRequire } = require('node:module');

const clientRequire = createRequire(require('node:path').resolve(__dirname, '../../client/package.json'));
const { io: ioClient } = clientRequire('socket.io-client');

const app = require('../app');
const connectDB = require('../config/db');
const initSocket = require('../sockets');
const User = require('../models/User');
const StudyRoom = require('../models/StudyRoom');
const RoomMessage = require('../models/RoomMessage');
const { signToken } = require('../utils/jwt');

let server;
let socketUrl;
let room;
let hostUser;
let peerUser;

describe('FocusMate Socket.IO Real-Time Verification', () => {
  before(async () => {
    await connectDB();
    server = http.createServer(app);
    initSocket(server);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    socketUrl = `http://127.0.0.1:${port}`;

    hostUser = await User.findOne({ email: 'priyanshu@focusmate.app' });
    peerUser = await User.findOne({ email: 'maya@focusmate.app' });
    room = await StudyRoom.create({
      name: 'Socket Live Test Room',
      subject: 'Computer Science',
      visibility: 'public',
      inviteCode: `ST${Date.now().toString().slice(-6)}`,
      creator: hostUser._id,
      admins: [hostUser._id],
      members: [
        { user: hostUser._id, status: 'studying' },
        { user: peerUser._id, status: 'idle' },
      ],
    });
  });

  after(async () => {
    if (room) {
      await RoomMessage.deleteMany({ room: room._id });
      await StudyRoom.deleteOne({ _id: room._id });
    }
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  });

  it('rejects unauthenticated socket connections', async () => {
    await new Promise((resolve, reject) => {
      const s = ioClient(socketUrl, { reconnection: false, timeout: 3000 });
      s.on('connect', () => {
        s.disconnect();
        reject(new Error('Should not have connected without JWT'));
      });
      s.on('connect_error', (err) => {
        assert.match(err.message, /Authentication/i);
        s.disconnect();
        resolve();
      });
    });
  });

  it('syncs participants, chat messages, and shared timer between two users', async () => {
    const sHost = ioClient(socketUrl, {
      auth: { token: signToken({ id: hostUser._id, role: hostUser.role }) },
      transports: ['websocket'],
    });
    const sPeer = ioClient(socketUrl, {
      auth: { token: signToken({ id: peerUser._id, role: peerUser.role }) },
      transports: ['websocket'],
    });

    await Promise.all([
      new Promise((res) => sHost.on('connect', res)),
      new Promise((res) => sPeer.on('connect', res)),
    ]);

    const roomId = room._id.toString();

    const hostJoin = await new Promise((res) => sHost.emit('room:join', { roomId }, res));
    assert.equal(hostJoin.ok, true);

    const peerJoin = await new Promise((res) => sPeer.emit('room:join', { roomId }, res));
    assert.equal(peerJoin.ok, true);
    assert.equal(peerJoin.participants.length, 2);

    // Chat broadcast check
    const msgReceived = new Promise((res) => sPeer.once('chat:message', res));
    const sendAck = await new Promise((res) =>
      sHost.emit('chat:send', { roomId, content: 'Real-time Socket.IO test!' }, res)
    );
    assert.equal(sendAck.ok, true);
    const msg = await msgReceived;
    assert.equal(msg.content, 'Real-time Socket.IO test!');

    // Shared timer: peer cannot control it, host can
    const peerTimerTry = await new Promise((res) =>
      sPeer.emit('timer:action', { roomId, action: 'start' }, res)
    );
    assert.equal(peerTimerTry.ok, false);

    const timerSynced = new Promise((res) => sPeer.once('timer:sync', res));
    const hostTimerStart = await new Promise((res) =>
      sHost.emit('timer:action', { roomId, action: 'start', mode: 'focus', durationMinutes: 25 }, res)
    );
    assert.equal(hostTimerStart.ok, true);
    const syncedPayload = await timerSynced;
    assert.equal(syncedPayload.sharedTimer.isRunning, true);
    assert.equal(syncedPayload.sharedTimer.mode, 'focus');

    sHost.disconnect();
    sPeer.disconnect();
  });
});
