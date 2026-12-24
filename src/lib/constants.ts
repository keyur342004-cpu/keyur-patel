import type { ChallengeState, CoreTask, UserTargets } from '../types/app';

export const APP_STORAGE_KEY = '75hard_tracker_state_v1';

export const MEDIA_ASSETS = {
  heroBanner: '/src/assets/images/hero_discipline_dark_1798091148257.jpg',
  fitnessGymBanner: '/src/assets/images/fitness_gym_dark_1798091147993.jpg',
  runningTrackBanner: '/src/assets/images/running_track_dark_1798091148780.jpg',
  defaultAvatar: '/src/assets/images/avatar_athlete_1798091147561.jpg',
} as const;

export const CORE_75_HARD_TASKS: CoreTask[] = [
  {
    id: 'core_diet',
    title: 'Follow structured diet',
    description: 'Zero cheat meals and zero alcohol today. Stick to your defined nutrition plan.',
    isCore: true,
    requiredInOriginal: true,
    requiredInModified: true,
    category: 'diet',
  },
  {
    id: 'core_workout_outdoor',
    title: 'First 45-min outdoor workout',
    description: 'Complete 45 continuous minutes training outdoors, regardless of weather.',
    isCore: true,
    requiredInOriginal: true,
    requiredInModified: true,
    category: 'workout',
  },
  {
    id: 'core_workout_second',
    title: 'Second 45-min workout',
    description: 'Complete a separate 45-minute session indoors or outdoors.',
    isCore: true,
    requiredInOriginal: true,
    requiredInModified: false,
    category: 'workout',
  },
  {
    id: 'core_water',
    title: 'Hit daily hydration target',
    description: 'Reach your custom water intake target logged in millilitres.',
    isCore: true,
    requiredInOriginal: true,
    requiredInModified: true,
    category: 'hydration',
  },
  {
    id: 'core_reading',
    title: 'Read 10 pages',
    description: 'Read 10 pages of a non-fiction or personal development book (no audiobooks).',
    isCore: true,
    requiredInOriginal: true,
    requiredInModified: true,
    category: 'reading',
  },
  {
    id: 'core_photo',
    title: 'Take daily progress photo',
    description: 'Capture and save one visual check-in photograph for today.',
    isCore: true,
    requiredInOriginal: true,
    requiredInModified: false,
    category: 'photo',
  },
];

export const DEFAULT_TARGETS: UserTargets = {
  dailyCalories: 2200,
  proteinG: 160,
  carbsG: 220,
  fatG: 70,
  waterMl: 3000,
  readingPages: 10,
  studyHours: 2,
  sleepHours: 7.5,
  workoutMinutes: 45,
};

export const MILESTONE_DAYS = [1, 15, 30, 45, 60, 75] as const;

export const NEXT_MILESTONES = [
  { day: 7, label: 'First Week Locked' },
  { day: 15, label: 'Quarter Rhythm' },
  { day: 30, label: 'Month One Complete' },
  { day: 45, label: 'Past The Halfway Mark' },
  { day: 60, label: 'Final Push Phase' },
  { day: 75, label: 'Transformation Complete' },
];

export const DAILY_QUOTES: string[] = [
  'Discipline is keeping the promise you made to yourself after the mood has left.',
  'Small non-negotiable standards repeated daily reshape identity.',
  'Win the morning session and the rest of the day follows your lead.',
  'Consistency outperforms intensity when measured across seventy-five days.',
  'Every logged rep, page, and glass of water is a vote for who you are becoming.',
  'Do not negotiate with fatigue—execute the checklist calmly and honestly.',
  'Conditions are rarely ideal. Standards are what bridge the gap.',
  'Track the reality, respect recovery, and return stronger tomorrow.',
  'Clarity comes from action. Finish what sits in front of you right now.',
  'Quiet effort on ordinary days builds extraordinary results.',
];

export const INITIAL_STATE: ChallengeState = {
  isActive: false,
  isCompleted: false,
  startDateKey: null,
  currentDay: 1,
  mode: 'original',
  longestStreak: 0,
  currentStreak: 0,
  customTasks: [],
  days: {},
  measurements: [],
  gymLogs: [],
  runningLogs: [],
  activeBook: '',
  targets: DEFAULT_TARGETS,
  profile: {
    name: 'Athlete',
    email: '',
    heightCm: 175,
    startingWeightKg: 75,
    unitSystem: 'metric',
    notificationsEnabled: false,
    reminderTime: '20:00',
  },
  lastUpdatedAt: new Date().toISOString(),
};
