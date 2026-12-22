const Achievement = require('../models/Achievement');
const UserAchievement = require('../models/UserAchievement');
const User = require('../models/User');
const Follow = require('../models/Follow');
const ChallengeParticipation = require('../models/ChallengeParticipation');
const StudyRoom = require('../models/StudyRoom');
const { createNotification } = require('./notificationService');

const DEFAULT_ACHIEVEMENTS = [
  {
    code: 'FIRST_SESSION',
    title: 'First Spark',
    description: 'Complete your very first focus session.',
    category: 'sessions',
    icon: 'zap',
    color: '#38BDF8',
    threshold: 1,
    xpReward: 50,
  },
  {
    code: 'SESSIONS_10',
    title: 'Focused Ten',
    description: 'Complete 10 verified focus sessions.',
    category: 'sessions',
    icon: 'target',
    color: '#7C5CFC',
    threshold: 10,
    xpReward: 150,
  },
  {
    code: 'SESSIONS_50',
    title: 'Deep Worker',
    description: 'Complete 50 verified focus sessions.',
    category: 'sessions',
    icon: 'flame',
    color: '#F59E0B',
    threshold: 50,
    xpReward: 400,
  },
  {
    code: 'SESSIONS_100',
    title: 'Centurion Mind',
    description: 'Complete 100 verified focus sessions.',
    category: 'sessions',
    icon: 'crown',
    color: '#FACC15',
    threshold: 100,
    xpReward: 800,
  },
  {
    code: 'HOURS_5',
    title: 'Rising Scholar',
    description: 'Accumulate 5 hours of focused study time.',
    category: 'hours',
    icon: 'clock',
    color: '#22C55E',
    threshold: 300,
    xpReward: 120,
  },
  {
    code: 'HOURS_25',
    title: 'Marathon Learner',
    description: 'Accumulate 25 hours of focused study time.',
    category: 'hours',
    icon: 'book-open',
    color: '#38BDF8',
    threshold: 1500,
    xpReward: 350,
  },
  {
    code: 'HOURS_100',
    title: 'Academic Legend',
    description: 'Accumulate 100 hours of focused study time.',
    category: 'hours',
    icon: 'trophy',
    color: '#EAB308',
    threshold: 6000,
    xpReward: 1000,
  },
  {
    code: 'STREAK_3',
    title: 'Hat Trick',
    description: 'Maintain a 3-day study streak.',
    category: 'streak',
    icon: 'flame',
    color: '#F97316',
    threshold: 3,
    xpReward: 100,
  },
  {
    code: 'STREAK_7',
    title: 'Weekly Warrior',
    description: 'Maintain a 7-day study streak.',
    category: 'streak',
    icon: 'calendar',
    color: '#22C55E',
    threshold: 7,
    xpReward: 250,
  },
  {
    code: 'STREAK_30',
    title: 'Unstoppable Habit',
    description: 'Maintain a 30-day study streak.',
    category: 'streak',
    icon: 'shield',
    color: '#7C5CFC',
    threshold: 30,
    xpReward: 900,
  },
  {
    code: 'SOCIAL_1',
    title: 'Study Buddy',
    description: 'Follow your first fellow student.',
    category: 'social',
    icon: 'users',
    color: '#EC4899',
    threshold: 1,
    xpReward: 50,
  },
  {
    code: 'ROOM_HOST',
    title: 'Room Host',
    description: 'Create a collaborative study room.',
    category: 'room',
    icon: 'home',
    color: '#06B6D4',
    threshold: 1,
    xpReward: 100,
  },
  {
    code: 'CHALLENGE_FINISHER',
    title: 'Challenge Victor',
    description: 'Complete a group study challenge.',
    category: 'challenge',
    icon: 'award',
    color: '#A855F7',
    threshold: 1,
    xpReward: 300,
  },
];

const ensureDefaultAchievements = async () => {
  const ops = DEFAULT_ACHIEVEMENTS.map((item) => ({
    updateOne: {
      filter: { code: item.code },
      update: { $setOnInsert: item },
      upsert: true,
    },
  }));
  await Achievement.bulkWrite(ops);
};

const evaluateAchievements = async (userId) => {
  await ensureDefaultAchievements();
  const user = await User.findById(userId).lean();
  if (!user) return [];

  const [allAchievements, existing, followingCount, hostedRooms, completedChallenges] =
    await Promise.all([
      Achievement.find().lean(),
      UserAchievement.find({ user: userId }).select('achievement').lean(),
      Follow.countDocuments({ follower: userId }),
      StudyRoom.countDocuments({ creator: userId }),
      ChallengeParticipation.countDocuments({ user: userId, completed: true }),
    ]);

  const unlockedIds = new Set(existing.map((e) => e.achievement.toString()));
  const newlyUnlocked = [];

  for (const ach of allAchievements) {
    if (unlockedIds.has(ach._id.toString())) continue;

    let current = 0;
    switch (ach.category) {
      case 'sessions':
        current = user.stats?.totalSessions || 0;
        break;
      case 'hours':
        current = user.stats?.totalFocusMinutes || 0;
        break;
      case 'streak':
        current = Math.max(user.stats?.currentStreak || 0, user.stats?.longestStreak || 0);
        break;
      case 'social':
        current = followingCount;
        break;
      case 'room':
        current = hostedRooms;
        break;
      case 'challenge':
        current = completedChallenges;
        break;
      default:
        current = 0;
    }

    if (current >= ach.threshold) {
      try {
        await UserAchievement.create({ user: userId, achievement: ach._id });
        await User.findByIdAndUpdate(userId, { $inc: { 'stats.xp': ach.xpReward || 50 } });
        newlyUnlocked.push(ach);
        await createNotification({
          recipient: userId,
          type: 'achievement',
          title: `Badge Unlocked: ${ach.title}`,
          message: ach.description,
          link: '/profile',
          metadata: { achievementCode: ach.code, xpReward: ach.xpReward },
        });
      } catch (_err) {
        // Ignore duplicate race condition
      }
    }
  }

  return newlyUnlocked;
};

module.exports = { DEFAULT_ACHIEVEMENTS, ensureDefaultAchievements, evaluateAchievements };
