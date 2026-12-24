export type NavTab = 'home' | 'tasks' | 'fitness' | 'analytics' | 'profile';
export type DailySubTab = 'checklist' | 'nutrition' | 'mind' | 'recovery';
export type FitnessSubTab = 'gym' | 'running' | 'body';
export type ChallengeMode = 'original' | 'modified';
export type DayStatus = 'completed' | 'current' | 'upcoming' | 'failed';
export type MealCategory = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface CoreTask {
  id: string;
  title: string;
  description: string;
  isCore: boolean;
  requiredInOriginal: boolean;
  requiredInModified: boolean;
  category: 'diet' | 'workout' | 'hydration' | 'reading' | 'photo' | 'custom';
}

export interface DayTaskRecord {
  completed: boolean;
  completedAt?: string;
}

export interface MealEntry {
  id: string;
  name: string;
  category: MealCategory;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  loggedAt: string;
}

export interface FocusSession {
  id: string;
  label: string;
  durationMinutes: number;
  completedAt: string;
}

export interface ReadingEntry {
  id: string;
  bookName: string;
  pagesRead: number;
  notes: string;
  keyLesson: string;
  loggedAt: string;
}

export interface JournalEntry {
  achievement: string;
  mistake: string;
  learned: string;
  tomorrowPriority: string;
  mood: number; // 1-5
  energy: number; // 1-5
  updatedAt: string;
}

export interface RecoveryEntry {
  sleepHours: number;
  sleepQuality: number; // 1-5
  soreness: number; // 1-5 (5 = severe soreness)
  energy: number; // 1-5
  mood: number; // 1-5
  painFlag: boolean;
  notes: string;
  updatedAt: string;
}

export interface DayLog {
  dayNumber: number; // 1..75
  dateKey: string; // YYYY-MM-DD
  status: 'in_progress' | 'completed' | 'failed';
  tasks: Record<string, DayTaskRecord>;
  progressPhotoId?: string;
  waterMl: number;
  meals: MealEntry[];
  readingEntries: ReadingEntry[];
  focusSessions: FocusSession[];
  studyHours: number;
  distractionFreeMinutes: number;
  journal?: JournalEntry;
  recovery?: RecoveryEntry;
  completedAt?: string;
  note?: string;
}

export interface BodyMeasurement {
  id: string;
  dateKey: string;
  dayNumber: number;
  weightKg: number;
  heightCm: number;
  chestCm?: number;
  waistCm?: number;
  armsCm?: number;
  thighsCm?: number;
  photoId?: string;
  note?: string;
}

export interface GymSet {
  reps: number;
  weightKg: number;
}

export interface GymWorkoutEntry {
  id: string;
  dateKey: string;
  dayNumber: number;
  exercise: string;
  sets: GymSet[];
  bestWeightKg: number;
  bestVolume: number;
  notes?: string;
  loggedAt: string;
}

export interface RunningEntry {
  id: string;
  dateKey: string;
  dayNumber: number;
  distanceKm: number;
  durationMinutes: number;
  paceMinPerKm: number;
  notes?: string;
  loggedAt: string;
}

export interface UserTargets {
  dailyCalories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  waterMl: number;
  readingPages: number;
  studyHours: number;
  sleepHours: number;
  workoutMinutes: number;
}

export interface UserProfile {
  name: string;
  email: string;
  avatarPhotoId?: string;
  heightCm: number;
  startingWeightKg: number;
  unitSystem: 'metric' | 'imperial';
  notificationsEnabled: boolean;
  reminderTime: string; // HH:MM
}

export interface ChallengeState {
  isActive: boolean;
  isCompleted: boolean;
  startDateKey: string | null; // YYYY-MM-DD
  currentDay: number; // 1..75
  mode: ChallengeMode;
  longestStreak: number;
  currentStreak: number;
  customTasks: CoreTask[];
  days: Record<number, DayLog>;
  measurements: BodyMeasurement[];
  gymLogs: GymWorkoutEntry[];
  runningLogs: RunningEntry[];
  activeBook: string;
  targets: UserTargets;
  profile: UserProfile;
  lastUpdatedAt: string;
  lastBackupAt?: string;
}

export interface RecoveryWarning {
  severity: 'warning' | 'critical';
  title: string;
  message: string;
}
