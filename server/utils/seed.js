const connectDB = require('../config/db');
const User = require('../models/User');
const StudySession = require('../models/StudySession');
const StudyRoom = require('../models/StudyRoom');
const RoomMessage = require('../models/RoomMessage');
const StudyTask = require('../models/StudyTask');
const StudyGoal = require('../models/StudyGoal');
const Challenge = require('../models/Challenge');
const ChallengeParticipation = require('../models/ChallengeParticipation');
const Follow = require('../models/Follow');
const Notification = require('../models/Notification');
const { ensureDefaultAchievements, evaluateAchievements } = require('../services/achievementService');
const { recalculateUserStreak } = require('../services/streakService');
const { syncUserChallenges } = require('../services/challengeService');
const { addDaysUTC, endOfUTCDay, startOfUTCDay, toUTCDateKey } = require('../utils/dateUtils');

const DEMO_PASSWORD = 'Password@123';

const STUDENTS = [
  {
    name: 'Priyanshu Kumar',
    username: 'priyanshu',
    email: 'priyanshu@focusmate.app',
    role: 'admin',
    bio: 'Computer Science undergraduate building FocusMate and grinding DSA + MERN stack.',
    academic: {
      institution: 'National Institute of Technology',
      major: 'Computer Science',
      year: 'Semester 3',
      subjects: ['Data Structures', 'Web Development', 'Mathematics', 'Computer Science'],
    },
    dailyGoalMinutes: 150,
  },
  {
    name: 'Maya Patel',
    username: 'maya_patel',
    email: 'maya@focusmate.app',
    role: 'student',
    bio: 'ML enthusiast & night-owl study buddy. Always up for a 50/10 deep work sprint.',
    academic: {
      institution: 'National Institute of Technology',
      major: 'Data Science & AI',
      year: 'Semester 5',
      subjects: ['Machine Learning', 'Mathematics', 'Computer Science'],
    },
    dailyGoalMinutes: 120,
  },
  {
    name: 'Rohan Sharma',
    username: 'rohan_s',
    email: 'rohan@focusmate.app',
    role: 'student',
    bio: 'Physics & Calculus tutor. Trying to hit a 30-day streak before finals.',
    academic: {
      institution: 'State Engineering College',
      major: 'Mechanical Engineering',
      year: 'Semester 4',
      subjects: ['Physics', 'Mathematics', 'Economics'],
    },
    dailyGoalMinutes: 120,
  },
  {
    name: 'Ananya Verma',
    username: 'ananya_v',
    email: 'ananya@focusmate.app',
    role: 'student',
    bio: 'Full-stack learner passionate about clean UI, databases, and open source.',
    academic: {
      institution: 'Metro University',
      major: 'Information Technology',
      year: 'Semester 3',
      subjects: ['Web Development', 'Data Structures', 'Computer Science'],
    },
    dailyGoalMinutes: 180,
  },
];

const seedDatabase = async () => {
  await connectDB();
  await ensureDefaultAchievements();

  console.log('[seed] Checking existing demo users...');
  const users = [];
  for (const data of STUDENTS) {
    let user = await User.findOne({ email: data.email });
    if (!user) {
      user = await User.create({
        name: data.name,
        username: data.username,
        email: data.email,
        password: DEMO_PASSWORD,
        role: data.role,
        bio: data.bio,
        academic: data.academic,
        preferences: {
          dailyGoalMinutes: data.dailyGoalMinutes,
          focusDuration: 25,
          shortBreakDuration: 5,
          longBreakDuration: 15,
        },
      });
      console.log(`[seed] Created user @${user.username}`);
    }
    users.push(user);
  }

  const [primary, maya, rohan, ananya] = users;

  // Create follows if empty
  const existingFollows = await Follow.countDocuments();
  if (existingFollows === 0) {
    await Follow.insertMany([
      { follower: primary._id, following: maya._id },
      { follower: primary._id, following: rohan._id },
      { follower: primary._id, following: ananya._id },
      { follower: maya._id, following: primary._id },
      { follower: ananya._id, following: primary._id },
      { follower: rohan._id, following: maya._id },
    ]);
    console.log('[seed] Created social follows');
  }

  // Create Study Rooms if empty
  let rooms = await StudyRoom.find({ isActive: true });
  if (rooms.length === 0) {
    const r1 = await StudyRoom.create({
      name: 'Late Night DSA Grind',
      description: 'Solving LeetCode Medium/Hard graphs, DP, and trees together using 25/5 Pomodoros.',
      subject: 'Data Structures',
      visibility: 'public',
      inviteCode: 'DSA2026X',
      creator: primary._id,
      admins: [primary._id],
      members: [
        { user: primary._id, status: 'studying' },
        { user: maya._id, status: 'studying' },
        { user: ananya._id, status: 'on_break' },
      ],
    });
    const r2 = await StudyRoom.create({
      name: 'MERN Stack Builders Lab',
      description: 'Silent co-working room for semester full-stack web dev projects and debugging.',
      subject: 'Web Development',
      visibility: 'public',
      inviteCode: 'MERNLAB1',
      creator: ananya._id,
      admins: [ananya._id],
      members: [
        { user: ananya._id, status: 'studying' },
        { user: primary._id, status: 'idle' },
      ],
    });
    const r3 = await StudyRoom.create({
      name: 'Calculus & Linear Algebra Prep',
      description: 'Midterm revision group — quiet focus blocks with quick Q&A during breaks.',
      subject: 'Mathematics',
      visibility: 'public',
      inviteCode: 'MATHQUIZ',
      creator: rohan._id,
      admins: [rohan._id],
      members: [
        { user: rohan._id, status: 'studying' },
        { user: maya._id, status: 'idle' },
      ],
    });
    const r4 = await StudyRoom.create({
      name: 'ML Research Paper Club',
      description: 'Private weekly paper reading & implementation circle.',
      subject: 'Machine Learning',
      visibility: 'private',
      inviteCode: 'MLCLUB99',
      creator: maya._id,
      admins: [maya._id],
      members: [
        { user: maya._id, status: 'studying' },
        { user: primary._id, status: 'idle' },
      ],
    });
    rooms = [r1, r2, r3, r4];

    await RoomMessage.insertMany([
      { room: r1._id, sender: primary._id, content: 'Welcome everyone! Starting a 25m Graphs sprint now.', type: 'text' },
      { room: r1._id, sender: maya._id, content: 'Count me in! Working on Dijkstra shortest path.', type: 'text' },
      { room: r1._id, sender: ananya._id, content: 'Let’s crush this session 🔥', type: 'text' },
      { room: r2._id, sender: ananya._id, content: 'Deploying the API endpoints today!', type: 'text' },
    ]);
    console.log('[seed] Created 4 study rooms and chat messages');
  }

  // Create realistic study sessions across past 21 days if empty
  const existingSessions = await StudySession.countDocuments();
  if (existingSessions === 0) {
    const sessionsToInsert = [];
    const now = new Date();
    const subjectPoolByUser = [
      ['Data Structures', 'Web Development', 'Computer Science', 'Mathematics'],
      ['Machine Learning', 'Mathematics', 'Computer Science'],
      ['Physics', 'Mathematics', 'Economics'],
      ['Web Development', 'Data Structures', 'Computer Science'],
    ];

    users.forEach((u, uIdx) => {
      const subjects = subjectPoolByUser[uIdx];
      // Give primary user a strong 12-day streak + scattered earlier days
      const activeDaysBack = uIdx === 0 ? 20 : 14;
      for (let d = 0; d < activeDaysBack; d += 1) {
        if (uIdx !== 0 && d % 4 === 2) continue; // realistic rest days
        if (uIdx === 0 && d === 13) continue; // break before 13-day current streak
        const sessionCount = uIdx === 0 ? 2 + (d % 3) : 1 + (d % 3);
        for (let s = 0; s < sessionCount; s += 1) {
          const dayDate = addDaysUTC(now, -d);
          const completedAt = new Date(
            Date.UTC(
              dayDate.getUTCFullYear(),
              dayDate.getUTCMonth(),
              dayDate.getUTCDate(),
              10 + s * 2,
              30,
              0
            )
          );
          if (completedAt > now) {
            completedAt.setTime(now.getTime() - (s + 1) * 35 * 60000);
          }
          const duration = s % 2 === 0 ? 25 : 45;
          const startedAt = new Date(completedAt.getTime() - duration * 60000);
          const subj = subjects[(d + s) % subjects.length];
          sessionsToInsert.push({
            user: u._id,
            room: s === 0 ? rooms[uIdx % rooms.length]._id : null,
            type: 'focus',
            subject: subj,
            title: `${subj} Focus Block`,
            plannedDurationMinutes: duration,
            durationMinutes: duration,
            status: 'completed',
            startedAt,
            completedAt,
            dateKey: toUTCDateKey(completedAt),
            qualifiesForStreak: true,
            verified: true,
          });
        }
      }
    });

    await StudySession.insertMany(sessionsToInsert);
    console.log(`[seed] Inserted ${sessionsToInsert.length} verified study sessions`);
  }

  // Create tasks & goals for primary user if empty
  const existingTasks = await StudyTask.countDocuments({ user: primary._id });
  if (existingTasks === 0) {
    const now = new Date();
    await StudyTask.insertMany([
      {
        user: primary._id,
        title: 'Revise BFS & DFS graph traversals',
        subject: 'Data Structures',
        priority: 'high',
        dueDate: addDaysUTC(now, 1),
        estimatedMinutes: 50,
        completed: false,
      },
      {
        user: primary._id,
        title: 'Finish JWT refresh & Socket.IO documentation',
        subject: 'Web Development',
        priority: 'high',
        dueDate: addDaysUTC(now, 2),
        estimatedMinutes: 45,
        completed: false,
      },
      {
        user: primary._id,
        title: 'Practice 10 probability distribution problems',
        subject: 'Mathematics',
        priority: 'medium',
        dueDate: addDaysUTC(now, 3),
        estimatedMinutes: 60,
        completed: false,
      },
      {
        user: primary._id,
        title: 'Complete REST API security checklist',
        subject: 'Computer Science',
        priority: 'medium',
        dueDate: addDaysUTC(now, -1),
        estimatedMinutes: 30,
        completed: true,
        completedAt: addDaysUTC(now, -1),
      },
    ]);
    await StudyGoal.insertMany([
      {
        user: primary._id,
        title: 'Daily Deep Work Target',
        type: 'daily',
        subject: 'All Subjects',
        targetMinutes: 150,
        currentMinutes: 95,
        startDate: startOfUTCDay(now),
        endDate: endOfUTCDay(now),
        completed: false,
      },
      {
        user: primary._id,
        title: 'Weekly DSA Mastery',
        type: 'weekly',
        subject: 'Data Structures',
        targetMinutes: 300,
        currentMinutes: 185,
        startDate: startOfUTCDay(addDaysUTC(now, -6)),
        endDate: endOfUTCDay(now),
        completed: false,
      },
    ]);
    console.log('[seed] Created sample tasks and goals');
  }

  // Create Official Group Challenges if empty
  const existingChallenges = await Challenge.countDocuments();
  if (existingChallenges === 0) {
    const now = new Date();
    const challengeDefs = [
      {
        title: '7-Day Study Challenge',
        description: 'Complete at least one verified 15+ minute focus session every day for 7 days.',
        metric: 'streak_days',
        targetValue: 7,
        subject: 'All Subjects',
        badgeColor: '#22C55E',
        startDate: startOfUTCDay(addDaysUTC(now, -5)),
        endDate: endOfUTCDay(addDaysUTC(now, 10)),
        creator: primary._id,
        isOfficial: true,
      },
      {
        title: '20 Hours in One Week',
        description: 'Push your endurance by logging 1,200 minutes of focused study within the challenge window.',
        metric: 'minutes',
        targetValue: 1200,
        subject: 'All Subjects',
        badgeColor: '#38BDF8',
        startDate: startOfUTCDay(addDaysUTC(now, -6)),
        endDate: endOfUTCDay(addDaysUTC(now, 8)),
        creator: maya._id,
        isOfficial: true,
      },
      {
        title: '30-Day Consistency Challenge',
        description: 'Build an unbreakable academic routine across a full month of daily study blocks.',
        metric: 'streak_days',
        targetValue: 30,
        subject: 'All Subjects',
        badgeColor: '#7C5CFC',
        startDate: startOfUTCDay(addDaysUTC(now, -10)),
        endDate: endOfUTCDay(addDaysUTC(now, 25)),
        creator: primary._id,
        isOfficial: true,
      },
      {
        title: '100 Pomodoro Sessions Challenge',
        description: 'Complete 100 verified focus sessions with the FocusMate community.',
        metric: 'sessions',
        targetValue: 100,
        subject: 'All Subjects',
        badgeColor: '#F59E0B',
        startDate: startOfUTCDay(addDaysUTC(now, -14)),
        endDate: endOfUTCDay(addDaysUTC(now, 45)),
        creator: ananya._id,
        isOfficial: true,
      },
    ];

    const createdChallenges = await Challenge.insertMany(challengeDefs);
    const parts = [];
    for (const ch of createdChallenges) {
      for (const u of users) {
        parts.push({ challenge: ch._id, user: u._id, progress: 0 });
      }
    }
    await ChallengeParticipation.insertMany(parts);
    console.log('[seed] Created 4 official challenges & enrolled demo students');
  }

  // Recalculate streaks, challenges, XP, and achievements
  for (const u of users) {
    await recalculateUserStreak(u._id);
    await syncUserChallenges(u._id);
    await evaluateAchievements(u._id);
  }

  const notifCount = await Notification.countDocuments({ recipient: primary._id });
  if (notifCount === 0) {
    await Notification.create({
      recipient: primary._id,
      type: 'system',
      title: 'Welcome to FocusMate!',
      message: 'Your workspace is ready with demo rooms, challenges, and analytics. Stay focused!',
      link: '/dashboard',
    });
  }

  console.log('[seed] Complete!');
  console.log(`[seed] Demo login: priyanshu@focusmate.app / ${DEMO_PASSWORD}`);
  process.exit(0);
};

seedDatabase().catch((err) => {
  console.error('[seed] Failed:', err);
  process.exit(1);
});
