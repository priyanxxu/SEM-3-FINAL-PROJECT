export const SUBJECTS = [
  'Computer Science',
  'Mathematics',
  'Data Structures',
  'Physics',
  'Chemistry',
  'Web Development',
  'Machine Learning',
  'Economics',
  'Literature',
  'History',
  'Biology',
  'General',
];

export const SUBJECT_COLORS = {
  'Computer Science': '#7C5CFC',
  'Data Structures': '#38BDF8',
  'Web Development': '#22C55E',
  'Machine Learning': '#A855F7',
  Mathematics: '#F59E0B',
  Physics: '#06B6D4',
  Chemistry: '#EC4899',
  Economics: '#14B8A6',
  Literature: '#FB7185',
  History: '#EAB308',
  Biology: '#10B981',
  General: '#94A3B8',
};

export const PRIORITY_META = {
  high: { label: 'High', color: 'text-rose-400 bg-rose-500/15 border-rose-500/30' },
  medium: { label: 'Medium', color: 'text-amber-400 bg-amber-500/15 border-amber-500/30' },
  low: { label: 'Low', color: 'text-sky-400 bg-sky-500/15 border-sky-500/30' },
};

export const ROOM_STATUS_META = {
  studying: { label: 'Focusing', dot: 'bg-fm-accent', text: 'text-fm-accent' },
  on_break: { label: 'On Break', dot: 'bg-amber-400', text: 'text-amber-400' },
  idle: { label: 'Online', dot: 'bg-fm-secondary', text: 'text-fm-secondary' },
};

export const METRIC_LABELS = {
  minutes: 'Study Minutes',
  sessions: 'Focus Sessions',
  streak_days: 'Qualifying Days',
};

export const MIN_STREAK_SESSION_MINUTES = 15;
