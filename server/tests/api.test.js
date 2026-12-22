const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');

const app = require('../app');
const connectDB = require('../config/db');
const initSocket = require('../sockets');
const User = require('../models/User');
const StudySession = require('../models/StudySession');
const StudyRoom = require('../models/StudyRoom');
const StudyTask = require('../models/StudyTask');
const StudyGoal = require('../models/StudyGoal');
const Challenge = require('../models/Challenge');
const RoomMessage = require('../models/RoomMessage');
const ChallengeParticipation = require('../models/ChallengeParticipation');

let server;
let baseUrl;
let aliceToken;
let bobToken;
let aliceId;
let privateRoomId;
let privateInviteCode;
let testTaskId;
let testGoalId;
let testChallengeId;

const api = async (path, { method = 'GET', body, token } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

describe('FocusMate API End-to-End Integration Suite', () => {
  before(async () => {
    await connectDB();
    server = http.createServer(app);
    initSocket(server);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api`;

    // Cleanup any leftover test users
    const oldUsers = await User.find({ email: { $in: ['alice_test@fm.dev', 'bob_test@fm.dev'] } });
    const oldIds = oldUsers.map((u) => u._id);
    if (oldIds.length) {
      await Promise.all([
        StudySession.deleteMany({ user: { $in: oldIds } }),
        StudyTask.deleteMany({ user: { $in: oldIds } }),
        StudyGoal.deleteMany({ user: { $in: oldIds } }),
        StudyRoom.deleteMany({ creator: { $in: oldIds } }),
        RoomMessage.deleteMany({ sender: { $in: oldIds } }),
        Challenge.deleteMany({ creator: { $in: oldIds } }),
        ChallengeParticipation.deleteMany({ user: { $in: oldIds } }),
        User.deleteMany({ _id: { $in: oldIds } }),
      ]);
    }
  });

  after(async () => {
    const testUsers = await User.find({ email: { $in: ['alice_test@fm.dev', 'bob_test@fm.dev'] } });
    const ids = testUsers.map((u) => u._id);
    if (ids.length) {
      await Promise.all([
        StudySession.deleteMany({ user: { $in: ids } }),
        StudyTask.deleteMany({ user: { $in: ids } }),
        StudyGoal.deleteMany({ user: { $in: ids } }),
        StudyRoom.deleteMany({ creator: { $in: ids } }),
        RoomMessage.deleteMany({ sender: { $in: ids } }),
        Challenge.deleteMany({ creator: { $in: ids } }),
        ChallengeParticipation.deleteMany({ user: { $in: ids } }),
        User.deleteMany({ _id: { $in: ids } }),
      ]);
    }
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  });

  it('GET /api/health returns healthy status', async () => {
    const res = await api('/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.status, 'healthy');
  });

  it('registers Alice and Bob and enforces duplicate email check', async () => {
    const r1 = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Alice Tester',
        username: 'alice_test_fm',
        email: 'alice_test@fm.dev',
        password: 'StrongPassword123',
      },
    });
    assert.equal(r1.status, 201);
    assert.ok(r1.data.token);
    aliceToken = r1.data.token;
    aliceId = r1.data.user._id;

    const dup = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Alice Dup',
        username: 'alice_dup_fm',
        email: 'alice_test@fm.dev',
        password: 'StrongPassword123',
      },
    });
    assert.equal(dup.status, 409);

    const r2 = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Bob Tester',
        username: 'bob_test_fm',
        email: 'bob_test@fm.dev',
        password: 'StrongPassword123',
      },
    });
    assert.equal(r2.status, 201);
    bobToken = r2.data.token;
  });

  it('blocks unauthenticated access to protected routes', async () => {
    const res = await api('/dashboard');
    assert.equal(res.status, 401);
  });

  it('logs in and fetches authenticated profile', async () => {
    const login = await api('/auth/login', {
      method: 'POST',
      body: { identifier: 'alice_test@fm.dev', password: 'StrongPassword123' },
    });
    assert.equal(login.status, 200);
    assert.ok(login.data.token);
    const me = await api('/auth/me', { token: login.data.token });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.username, 'alice_test_fm');
  });

  it('updates profile and preferences', async () => {
    const up = await api('/users/profile', {
      method: 'PUT',
      token: aliceToken,
      body: { bio: 'Testing FocusMate profile API', academic: { major: 'CS', year: 'Sem 3' } },
    });
    assert.equal(up.status, 200);
    assert.equal(up.data.user.bio, 'Testing FocusMate profile API');

    const pref = await api('/users/preferences', {
      method: 'PUT',
      token: aliceToken,
      body: { dailyGoalMinutes: 180, focusDuration: 30 },
    });
    assert.equal(pref.status, 200);
    assert.equal(pref.data.user.preferences.dailyGoalMinutes, 180);
  });

  it('performs full CRUD for study tasks and goals', async () => {
    const tCreate = await api('/tasks', {
      method: 'POST',
      token: aliceToken,
      body: { title: 'Write unit tests', subject: 'Computer Science', priority: 'high' },
    });
    assert.equal(tCreate.status, 201);
    testTaskId = tCreate.data.task._id;

    const tUpdate = await api(`/tasks/${testTaskId}`, {
      method: 'PUT',
      token: aliceToken,
      body: { completed: true },
    });
    assert.equal(tUpdate.status, 200);
    assert.equal(tUpdate.data.task.completed, true);

    const gCreate = await api('/goals', {
      method: 'POST',
      token: aliceToken,
      body: { title: 'Daily Focus Goal', type: 'daily', targetMinutes: 90 },
    });
    assert.equal(gCreate.status, 201);
    testGoalId = gCreate.data.goal._id;

    const tDel = await api(`/tasks/${testTaskId}`, { method: 'DELETE', token: aliceToken });
    assert.equal(tDel.status, 200);
    const gDel = await api(`/goals/${testGoalId}`, { method: 'DELETE', token: aliceToken });
    assert.equal(gDel.status, 200);
  });

  it('enforces server-side Pomodoro verification (blocks instant 60m spoof)', async () => {
    const start = await api('/sessions/start', {
      method: 'POST',
      token: aliceToken,
      body: { type: 'focus', plannedDurationMinutes: 25, subject: 'Mathematics' },
    });
    assert.equal(start.status, 201);
    const sid = start.data.session._id;

    // Immediately trying to complete must fail (< 1 verified minute elapsed)
    const earlyComplete = await api(`/sessions/${sid}/complete`, {
      method: 'POST',
      token: aliceToken,
    });
    assert.equal(earlyComplete.status, 400);

    // Pause, resume, and cancel work properly
    const paused = await api(`/sessions/${sid}/pause`, { method: 'POST', token: aliceToken });
    assert.equal(paused.status, 200);
    assert.equal(paused.data.session.status, 'paused');

    const resumed = await api(`/sessions/${sid}/resume`, { method: 'POST', token: aliceToken });
    assert.equal(resumed.status, 200);
    assert.equal(resumed.data.session.status, 'active');

    const cancelled = await api(`/sessions/${sid}/cancel`, { method: 'POST', token: aliceToken });
    assert.equal(cancelled.status, 200);
  });

  it('enforces private study room permissions and invite codes', async () => {
    const roomRes = await api('/rooms', {
      method: 'POST',
      token: aliceToken,
      body: {
        name: 'Secret Exam Prep',
        description: 'Private group',
        subject: 'Physics',
        visibility: 'private',
      },
    });
    assert.equal(roomRes.status, 201);
    privateRoomId = roomRes.data.room._id;
    privateInviteCode = roomRes.data.room.inviteCode;
    assert.ok(privateInviteCode);

    // Bob cannot view or join without invite code
    const bobDenied = await api(`/rooms/${privateRoomId}`, { token: bobToken });
    assert.equal(bobDenied.status, 403);

    const bobJoinDenied = await api(`/rooms/${privateRoomId}/join`, {
      method: 'POST',
      token: bobToken,
      body: { inviteCode: 'WRONGCODE' },
    });
    assert.equal(bobJoinDenied.status, 403);

    // Bob CAN join with valid invite code
    const bobJoined = await api(`/rooms/${privateRoomId}/join`, {
      method: 'POST',
      token: bobToken,
      body: { inviteCode: privateInviteCode },
    });
    assert.equal(bobJoined.status, 200);
    assert.equal(bobJoined.data.room.isMember, true);

    // Bob CANNOT delete Alice's room
    const bobDeleteDenied = await api(`/rooms/${privateRoomId}`, {
      method: 'DELETE',
      token: bobToken,
    });
    assert.equal(bobDeleteDenied.status, 403);

    // Chat message persists in MongoDB
    const chat = await api(`/rooms/${privateRoomId}/messages`, {
      method: 'POST',
      token: bobToken,
      body: { content: 'Hey Alice, ready to study!' },
    });
    assert.equal(chat.status, 201);

    // Alice deletes her room
    const aliceDel = await api(`/rooms/${privateRoomId}`, { method: 'DELETE', token: aliceToken });
    assert.equal(aliceDel.status, 200);
  });

  it('creates challenges, joins, fetches analytics, dashboard, and leaderboard', async () => {
    const endDate = new Date(Date.now() + 7 * 86400000).toISOString();
    const ch = await api('/challenges', {
      method: 'POST',
      token: aliceToken,
      body: {
        title: 'API Test Sprint',
        description: 'Focus sprint for testing',
        metric: 'minutes',
        targetValue: 300,
        endDate,
      },
    });
    assert.equal(ch.status, 201);
    testChallengeId = ch.data.challenge._id;

    const bobJoin = await api(`/challenges/${testChallengeId}/join`, {
      method: 'POST',
      token: bobToken,
    });
    assert.equal(bobJoin.status, 201);

    const [dash, analytics, lb, followRes] = await Promise.all([
      api('/dashboard', { token: aliceToken }),
      api('/analytics?range=30d', { token: aliceToken }),
      api('/leaderboard?period=weekly', { token: aliceToken }),
      api(`/social/follow/${aliceId}`, { method: 'POST', token: bobToken }),
    ]);

    assert.equal(dash.status, 200);
    assert.equal(analytics.status, 200);
    assert.equal(lb.status, 200);
    assert.equal(followRes.status, 200);
    assert.equal(followRes.data.following, true);
  });

  it('supports forgot password & reset password flow safely', async () => {
    const forgot = await api('/auth/forgot-password', {
      method: 'POST',
      body: { email: 'alice_test@fm.dev' },
    });
    assert.equal(forgot.status, 200);
    assert.ok(forgot.data.devResetPreviewUrl);
    const token = forgot.data.devResetPreviewUrl.split('/').pop();

    const reset = await api(`/auth/reset-password/${token}`, {
      method: 'POST',
      body: { password: 'NewStrongPassword456' },
    });
    assert.equal(reset.status, 200);
    assert.ok(reset.data.token);

    // Old password no longer works
    const oldLogin = await api('/auth/login', {
      method: 'POST',
      body: { identifier: 'alice_test@fm.dev', password: 'StrongPassword123' },
    });
    assert.equal(oldLogin.status, 401);
  });
});
