import type {
  ChallengeState,
  CoreTask,
  DayLog,
  DayStatus,
  RecoveryWarning,
} from '../types/app';
import { CORE_75_HARD_TASKS, DAILY_QUOTES, NEXT_MILESTONES } from './constants';

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateKey(dateKey: string, daysToAdd: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + daysToAdd);
  return getTodayDateKey(dt);
}

export function formatShortDate(dateKey: string): string {
  if (!dateKey) return '';
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatTimeRemainingToMidnight(now = new Date()): {
  hours: string;
  minutes: string;
  seconds: string;
  totalMinutes: number;
} {
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const diffMs = Math.max(0, midnight.getTime() - now.getTime());
  const totalSec = Math.floor(diffMs / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return {
    hours: String(h).padStart(2, '0'),
    minutes: String(m).padStart(2, '0'),
    seconds: String(s).padStart(2, '0'),
    totalMinutes: Math.floor(totalSec / 60),
  };
}

export function formatPace(paceMinPerKm: number): string {
  if (!isFinite(paceMinPerKm) || paceMinPerKm <= 0) return '0:00 /km';
  const mins = Math.floor(paceMinPerKm);
  const secs = Math.round((paceMinPerKm - mins) * 60);
  if (secs === 60) return `${mins + 1}:00 /km`;
  return `${mins}:${String(secs).padStart(2, '0')} /km`;
}

export function createEmptyDayLog(dayNumber: number, dateKey: string): DayLog {
  return {
    dayNumber,
    dateKey,
    status: 'in_progress',
    tasks: {},
    waterMl: 0,
    meals: [],
    readingEntries: [],
    focusSessions: [],
    studyHours: 0,
    distractionFreeMinutes: 0,
  };
}

export function getAllTasksForMode(state: ChallengeState): CoreTask[] {
  const core = CORE_75_HARD_TASKS.filter((t) =>
    state.mode === 'original' ? t.requiredInOriginal : t.requiredInModified
  );
  return [...core, ...state.customTasks];
}

export function getRequiredTasksForMode(state: ChallengeState): CoreTask[] {
  return CORE_75_HARD_TASKS.filter((t) =>
    state.mode === 'original' ? t.requiredInOriginal : t.requiredInModified
  );
}

export function getDayCompletionStats(state: ChallengeState, dayLog: DayLog | undefined) {
  const allTasks = getAllTasksForMode(state);
  const requiredTasks = getRequiredTasksForMode(state);
  if (!dayLog) {
    return {
      completedCount: 0,
      totalCount: allTasks.length,
      percent: 0,
      requiredCompletedCount: 0,
      requiredTotalCount: requiredTasks.length,
      allRequiredDone: false,
    };
  }
  const completedCount = allTasks.filter((t) => dayLog.tasks[t.id]?.completed).length;
  const requiredCompletedCount = requiredTasks.filter((t) => dayLog.tasks[t.id]?.completed).length;
  const percent = allTasks.length > 0 ? Math.round((completedCount / allTasks.length) * 100) : 0;
  return {
    completedCount,
    totalCount: allTasks.length,
    percent,
    requiredCompletedCount,
    requiredTotalCount: requiredTasks.length,
    allRequiredDone: requiredTasks.length > 0 && requiredCompletedCount === requiredTasks.length,
  };
}

export function getDayStatus(state: ChallengeState, dayNumber: number): DayStatus {
  const log = state.days[dayNumber];
  if (log?.status === 'completed') return 'completed';
  if (log?.status === 'failed') return 'failed';
  if (state.isActive && !state.isCompleted && dayNumber === state.currentDay) return 'current';
  return 'upcoming';
}

export function getCompletedDaysCount(state: ChallengeState): number {
  return Object.values(state.days).filter((d) => d.status === 'completed').length;
}

export function recalculateStreaks(state: ChallengeState): { currentStreak: number; longestStreak: number } {
  let longest = 0;
  let running = 0;
  for (let d = 1; d <= 75; d++) {
    if (state.days[d]?.status === 'completed') {
      running++;
      if (running > longest) longest = running;
    } else {
      running = 0;
    }
  }
  // Current streak counts backwards from current completed or previous day
  let current = 0;
  const startCheck = state.days[state.currentDay]?.status === 'completed'
    ? state.currentDay
    : state.currentDay - 1;
  for (let d = startCheck; d >= 1; d--) {
    if (state.days[d]?.status === 'completed') {
      current++;
    } else {
      break;
    }
  }
  return { currentStreak: current, longestStreak: Math.max(longest, state.longestStreak) };
}

export function getNextMilestone(completedDays: number) {
  const found = NEXT_MILESTONES.find((m) => m.day > completedDays);
  if (found) {
    return {
      ...found,
      daysAway: found.day - completedDays,
    };
  }
  return { day: 75, label: 'Transformation Complete', daysAway: 0 };
}

export function getMotivationalQuote(dayNumber: number): string {
  const idx = Math.max(0, dayNumber - 1) % DAILY_QUOTES.length;
  return DAILY_QUOTES[idx];
}

export function getMealTotals(dayLog: DayLog | undefined) {
  if (!dayLog) return { calories: 0, protein: 0, carbs: 0, fat: 0 };
  return dayLog.meals.reduce(
    (acc, meal) => ({
      calories: acc.calories + meal.calories,
      protein: acc.protein + meal.protein,
      carbs: acc.carbs + meal.carbs,
      fat: acc.fat + meal.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
}

export function analyzeRecoveryWarnings(state: ChallengeState): RecoveryWarning[] {
  const recentRecoveryLogs = Object.values(state.days)
    .filter((d) => d.recovery)
    .sort((a, b) => b.dayNumber - a.dayNumber)
    .slice(0, 5);

  if (recentRecoveryLogs.length === 0) return [];
  const warnings: RecoveryWarning[] = [];

  const latest = recentRecoveryLogs[0].recovery!;
  if (latest.painFlag) {
    warnings.push({
      severity: 'critical',
      title: 'Pain signal logged',
      message: 'Sharp pain or injury discomfort was flagged today. Reduce load and prioritize mobility or medical review before heavy sessions.',
    });
  }

  const lowSleepLogs = recentRecoveryLogs.slice(0, 3).filter((d) => (d.recovery?.sleepHours ?? 8) < 6);
  if (lowSleepLogs.length >= 2) {
    warnings.push({
      severity: 'warning',
      title: 'Sleep debt accumulating',
      message: `${lowSleepLogs.length} of your last ${Math.min(3, recentRecoveryLogs.length)} logs recorded under 6 hours of sleep. Aim for ${state.targets.sleepHours}h tonight.`,
    });
  }

  const highSorenessLogs = recentRecoveryLogs.slice(0, 3).filter((d) => (d.recovery?.soreness ?? 0) >= 4);
  if (highSorenessLogs.length >= 2) {
    warnings.push({
      severity: 'warning',
      title: 'Persistent muscle soreness',
      message: 'Elevated soreness logged across consecutive days. Swap one session to low-impact walking or active stretching.',
    });
  }

  const lowEnergyLogs = recentRecoveryLogs.slice(0, 3).filter((d) => (d.recovery?.energy ?? 5) <= 2);
  if (lowEnergyLogs.length >= 2) {
    warnings.push({
      severity: 'warning',
      title: 'Sustained low energy',
      message: 'Check hydration, carbohydrate fueling, and stress load to avoid overtraining fatigue.',
    });
  }

  return warnings;
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function buildCsvExport(state: ChallengeState): string {
  const header = ['Day', 'Date', 'Status', 'CompletionPct', 'WaterMl', 'Calories', 'ProteinG', 'PagesRead', 'StudyHours', 'SleepHours', 'Energy'];
  const rows = Object.values(state.days)
    .sort((a, b) => a.dayNumber - b.dayNumber)
    .map((day) => {
      const stats = getDayCompletionStats(state, day);
      const macros = getMealTotals(day);
      const pages = day.readingEntries.reduce((s, r) => s + r.pagesRead, 0);
      return [
        day.dayNumber,
        day.dateKey,
        day.status,
        stats.percent,
        day.waterMl,
        macros.calories,
        macros.protein,
        pages,
        day.studyHours.toFixed(1),
        day.recovery?.sleepHours ?? '',
        day.recovery?.energy ?? '',
      ].join(',');
    });
  return [header.join(','), ...rows].join('\n');
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
