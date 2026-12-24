import { useCallback, useEffect, useState } from 'react';
import { APP_STORAGE_KEY, INITIAL_STATE } from '../lib/constants';
import { clearAllPhotos, deletePhoto } from '../lib/photoDb';
import {
  addDaysToDateKey,
  createEmptyDayLog,
  generateId,
  getDayCompletionStats,
  getTodayDateKey,
  recalculateStreaks,
} from '../lib/utils';
import type {
  BodyMeasurement,
  ChallengeMode,
  ChallengeState,
  CoreTask,
  DayLog,
  FocusSession,
  GymWorkoutEntry,
  JournalEntry,
  MealEntry,
  ReadingEntry,
  RecoveryEntry,
  RunningEntry,
  UserProfile,
  UserTargets,
} from '../types/app';

function loadInitialState(): ChallengeState {
  try {
    const raw = localStorage.getItem(APP_STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<ChallengeState>;
    return {
      ...INITIAL_STATE,
      ...parsed,
      targets: { ...INITIAL_STATE.targets, ...(parsed.targets ?? {}) },
      profile: { ...INITIAL_STATE.profile, ...(parsed.profile ?? {}) },
      customTasks: Array.isArray(parsed.customTasks) ? parsed.customTasks : [],
      days: parsed.days ?? {},
      measurements: Array.isArray(parsed.measurements) ? parsed.measurements : [],
      gymLogs: Array.isArray(parsed.gymLogs) ? parsed.gymLogs : [],
      runningLogs: Array.isArray(parsed.runningLogs) ? parsed.runningLogs : [],
    };
  } catch {
    return INITIAL_STATE;
  }
}

export function useAppStore() {
  const [state, setState] = useState<ChallengeState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota guard
    }
  }, [state]);

  const mutate = useCallback((updater: (prev: ChallengeState) => ChallengeState) => {
    setState((prev) => {
      const next = updater(prev);
      const streaks = recalculateStreaks(next);
      return {
        ...next,
        currentStreak: streaks.currentStreak,
        longestStreak: streaks.longestStreak,
        lastUpdatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const ensureDay = (prev: ChallengeState, dayNumber: number): DayLog => {
    if (prev.days[dayNumber]) return prev.days[dayNumber];
    const baseDate = prev.startDateKey ?? getTodayDateKey();
    const dateKey = addDaysToDateKey(baseDate, dayNumber - 1);
    return createEmptyDayLog(dayNumber, dateKey);
  };

  const startChallenge = useCallback(
    (mode?: ChallengeMode, startDateKey?: string) => {
      const chosenDate = startDateKey ?? getTodayDateKey();
      mutate((prev) => ({
        ...prev,
        isActive: true,
        isCompleted: false,
        startDateKey: chosenDate,
        currentDay: 1,
        mode: mode ?? prev.mode,
        days: {
          ...prev.days,
          1: prev.days[1] ?? createEmptyDayLog(1, chosenDate),
        },
      }));
    },
    [mutate]
  );

  const setChallengeMode = useCallback(
    (mode: ChallengeMode) => {
      mutate((prev) => ({ ...prev, mode }));
    },
    [mutate]
  );

  const toggleTask = useCallback(
    (dayNumber: number, taskId: string) => {
      mutate((prev) => {
        const day = ensureDay(prev, dayNumber);
        const existing = day.tasks[taskId];
        const nextCompleted = !existing?.completed;
        const updatedDay: DayLog = {
          ...day,
          tasks: {
            ...day.tasks,
            [taskId]: {
              completed: nextCompleted,
              completedAt: nextCompleted ? new Date().toISOString() : undefined,
            },
          },
        };
        return {
          ...prev,
          days: { ...prev.days, [dayNumber]: updatedDay },
        };
      });
    },
    [mutate]
  );

  const setProgressPhotoForDay = useCallback(
    (dayNumber: number, photoId: string) => {
      mutate((prev) => {
        const day = ensureDay(prev, dayNumber);
        return {
          ...prev,
          days: {
            ...prev.days,
            [dayNumber]: {
              ...day,
              progressPhotoId: photoId,
              tasks: {
                ...day.tasks,
                core_photo: {
                  completed: true,
                  completedAt: new Date().toISOString(),
                },
              },
            },
          },
        };
      });
    },
    [mutate]
  );

  const addCustomTask = useCallback(
    (title: string, description: string) => {
      const task: CoreTask = {
        id: generateId('custom'),
        title: title.trim(),
        description: description.trim(),
        isCore: false,
        requiredInOriginal: false,
        requiredInModified: false,
        category: 'custom',
      };
      mutate((prev) => ({
        ...prev,
        customTasks: [...prev.customTasks, task],
      }));
    },
    [mutate]
  );

  const updateCustomTask = useCallback(
    (id: string, title: string, description: string) => {
      mutate((prev) => ({
        ...prev,
        customTasks: prev.customTasks.map((t) =>
          t.id === id ? { ...t, title: title.trim(), description: description.trim() } : t
        ),
      }));
    },
    [mutate]
  );

  const deleteCustomTask = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        customTasks: prev.customTasks.filter((t) => t.id !== id),
      }));
    },
    [mutate]
  );

  const completeAndAdvanceDay = useCallback(
    (dayNumber: number): { ok: boolean; message: string } => {
      let result = { ok: false, message: 'Complete all required tasks before advancing.' };
      setState((prev) => {
        const day = ensureDay(prev, dayNumber);
        const stats = getDayCompletionStats(prev, day);
        if (!stats.allRequiredDone) {
          result = {
            ok: false,
            message: `${stats.requiredCompletedCount}/${stats.requiredTotalCount} required tasks done. Finish all required rules to advance.`,
          };
          return prev;
        }
        const completedDay: DayLog = {
          ...day,
          status: 'completed',
          completedAt: new Date().toISOString(),
        };
        const isFinal = dayNumber >= 75;
        const nextDayNum = isFinal ? 75 : Math.min(75, Math.max(prev.currentDay, dayNumber + 1));
        const baseDate = prev.startDateKey ?? getTodayDateKey();
        const nextDays = {
          ...prev.days,
          [dayNumber]: completedDay,
        };
        if (!isFinal && !nextDays[nextDayNum]) {
          nextDays[nextDayNum] = createEmptyDayLog(nextDayNum, addDaysToDateKey(baseDate, nextDayNum - 1));
        }
        const next: ChallengeState = {
          ...prev,
          currentDay: nextDayNum,
          isCompleted: isFinal,
          days: nextDays,
          lastUpdatedAt: new Date().toISOString(),
        };
        const streaks = recalculateStreaks(next);
        result = {
          ok: true,
          message: isFinal ? 'All 75 days complete. Your transformation report is ready.' : `Day ${dayNumber} locked in. Day ${nextDayNum} unlocked.`,
        };
        return { ...next, currentStreak: streaks.currentStreak, longestStreak: streaks.longestStreak };
      });
      return result;
    },
    []
  );

  const markDayFailed = useCallback(
    (dayNumber: number, note?: string) => {
      mutate((prev) => {
        const day = ensureDay(prev, dayNumber);
        return {
          ...prev,
          days: {
            ...prev.days,
            [dayNumber]: { ...day, status: 'failed', note },
          },
        };
      });
    },
    [mutate]
  );

  const addWater = useCallback(
    (dayNumber: number, deltaMl: number) => {
      mutate((prev) => {
        const day = ensureDay(prev, dayNumber);
        const nextWater = Math.max(0, day.waterMl + deltaMl);
        const reached = nextWater >= prev.targets.waterMl;
        return {
          ...prev,
          days: {
            ...prev.days,
            [dayNumber]: {
              ...day,
              waterMl: nextWater,
              tasks: reached
                ? { ...day.tasks, core_water: { completed: true, completedAt: new Date().toISOString() } }
                : day.tasks,
            },
          },
        };
      });
    },
    [mutate]
  );

  const addMeal = useCallback(
    (dayNumber: number, meal: Omit<MealEntry, 'id' | 'loggedAt'>) => {
      mutate((prev) => {
        const day = ensureDay(prev, dayNumber);
        const entry: MealEntry = {
          ...meal,
          id: generateId('meal'),
          loggedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          days: {
            ...prev.days,
            [dayNumber]: { ...day, meals: [...day.meals, entry] },
          },
        };
      });
    },
    [mutate]
  );

  const deleteMeal = useCallback(
    (dayNumber: number, mealId: string) => {
      mutate((prev) => {
        const day = ensureDay(prev, dayNumber);
        return {
          ...prev,
          days: {
            ...prev.days,
            [dayNumber]: { ...day, meals: day.meals.filter((m) => m.id !== mealId) },
          },
        };
      });
    },
    [mutate]
  );

  const addReadingEntry = useCallback(
    (dayNumber: number, entry: Omit<ReadingEntry, 'id' | 'loggedAt'>) => {
      mutate((prev) => {
        const day = ensureDay(prev, dayNumber);
        const full: ReadingEntry = {
          ...entry,
          id: generateId('read'),
          loggedAt: new Date().toISOString(),
        };
        const totalPages = [...day.readingEntries, full].reduce((s, r) => s + r.pagesRead, 0);
        const hitTarget = totalPages >= prev.targets.readingPages;
        return {
          ...prev,
          activeBook: entry.bookName || prev.activeBook,
          days: {
            ...prev.days,
            [dayNumber]: {
              ...day,
              readingEntries: [...day.readingEntries, full],
              tasks: hitTarget
                ? { ...day.tasks, core_reading: { completed: true, completedAt: new Date().toISOString() } }
                : day.tasks,
            },
          },
        };
      });
    },
    [mutate]
  );

  const addFocusSession = useCallback(
    (dayNumber: number, label: string, durationMinutes: number) => {
      mutate((prev) => {
        const day = ensureDay(prev, dayNumber);
        const session: FocusSession = {
          id: generateId('focus'),
          label: label.trim() || 'Deep work session',
          durationMinutes,
          completedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          days: {
            ...prev.days,
            [dayNumber]: {
              ...day,
              focusSessions: [...day.focusSessions, session],
              studyHours: Number((day.studyHours + durationMinutes / 60).toFixed(2)),
              distractionFreeMinutes: day.distractionFreeMinutes + durationMinutes,
            },
          },
        };
      });
    },
    [mutate]
  );

  const updateJournal = useCallback(
    (dayNumber: number, journal: Omit<JournalEntry, 'updatedAt'>) => {
      mutate((prev) => {
        const day = ensureDay(prev, dayNumber);
        return {
          ...prev,
          days: {
            ...prev.days,
            [dayNumber]: {
              ...day,
              journal: { ...journal, updatedAt: new Date().toISOString() },
            },
          },
        };
      });
    },
    [mutate]
  );

  const updateRecovery = useCallback(
    (dayNumber: number, recovery: Omit<RecoveryEntry, 'updatedAt'>) => {
      mutate((prev) => {
        const day = ensureDay(prev, dayNumber);
        return {
          ...prev,
          days: {
            ...prev.days,
            [dayNumber]: {
              ...day,
              recovery: { ...recovery, updatedAt: new Date().toISOString() },
            },
          },
        };
      });
    },
    [mutate]
  );

  const addBodyMeasurement = useCallback(
    (entry: Omit<BodyMeasurement, 'id'>) => {
      mutate((prev) => ({
        ...prev,
        measurements: [
          ...prev.measurements,
          { ...entry, id: generateId('meas') },
        ].sort((a, b) => a.dayNumber - b.dayNumber || a.dateKey.localeCompare(b.dateKey)),
      }));
    },
    [mutate]
  );

  const deleteBodyMeasurement = useCallback(
    (id: string) => {
      mutate((prev) => {
        const target = prev.measurements.find((m) => m.id === id);
        if (target?.photoId) {
          void deletePhoto(target.photoId);
        }
        return {
          ...prev,
          measurements: prev.measurements.filter((m) => m.id !== id),
        };
      });
    },
    [mutate]
  );

  const addGymWorkout = useCallback(
    (entry: Omit<GymWorkoutEntry, 'id' | 'bestWeightKg' | 'bestVolume' | 'loggedAt'>) => {
      const bestWeightKg = entry.sets.reduce((m, s) => Math.max(m, s.weightKg), 0);
      const bestVolume = entry.sets.reduce((sum, s) => sum + s.reps * s.weightKg, 0);
      mutate((prev) => ({
        ...prev,
        gymLogs: [
          {
            ...entry,
            id: generateId('gym'),
            bestWeightKg,
            bestVolume,
            loggedAt: new Date().toISOString(),
          },
          ...prev.gymLogs,
        ],
      }));
    },
    [mutate]
  );

  const deleteGymWorkout = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        gymLogs: prev.gymLogs.filter((g) => g.id !== id),
      }));
    },
    [mutate]
  );

  const addRunningLog = useCallback(
    (entry: Omit<RunningEntry, 'id' | 'paceMinPerKm' | 'loggedAt'>) => {
      const paceMinPerKm = entry.distanceKm > 0 ? entry.durationMinutes / entry.distanceKm : 0;
      mutate((prev) => ({
        ...prev,
        runningLogs: [
          {
            ...entry,
            id: generateId('run'),
            paceMinPerKm,
            loggedAt: new Date().toISOString(),
          },
          ...prev.runningLogs,
        ],
      }));
    },
    [mutate]
  );

  const deleteRunningLog = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        runningLogs: prev.runningLogs.filter((r) => r.id !== id),
      }));
    },
    [mutate]
  );

  const updateProfile = useCallback(
    (profile: Partial<UserProfile>) => {
      mutate((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...profile },
      }));
    },
    [mutate]
  );

  const updateTargets = useCallback(
    (targets: Partial<UserTargets>) => {
      mutate((prev) => ({
        ...prev,
        targets: { ...prev.targets, ...targets },
      }));
    },
    [mutate]
  );

  const markBackupCreated = useCallback(() => {
    mutate((prev) => ({ ...prev, lastBackupAt: new Date().toISOString() }));
  }, [mutate]);

  const importBackupState = useCallback((jsonString: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(jsonString) as Partial<ChallengeState>;
      if (typeof parsed !== 'object' || parsed === null || !('targets' in parsed)) {
        return { ok: false, message: 'Invalid backup file format.' };
      }
      const next: ChallengeState = {
        ...INITIAL_STATE,
        ...parsed,
        targets: { ...INITIAL_STATE.targets, ...(parsed.targets ?? {}) },
        profile: { ...INITIAL_STATE.profile, ...(parsed.profile ?? {}) },
        customTasks: Array.isArray(parsed.customTasks) ? parsed.customTasks : [],
        days: parsed.days ?? {},
        measurements: Array.isArray(parsed.measurements) ? parsed.measurements : [],
        gymLogs: Array.isArray(parsed.gymLogs) ? parsed.gymLogs : [],
        runningLogs: Array.isArray(parsed.runningLogs) ? parsed.runningLogs : [],
        lastUpdatedAt: new Date().toISOString(),
      };
      const streaks = recalculateStreaks(next);
      setState({ ...next, currentStreak: streaks.currentStreak, longestStreak: streaks.longestStreak });
      return { ok: true, message: 'Backup restored successfully.' };
    } catch {
      return { ok: false, message: 'Could not parse backup JSON file.' };
    }
  }, []);

  const resetChallenge = useCallback(
    async (wipeProfile = false) => {
      await clearAllPhotos();
      setState((prev) => ({
        ...INITIAL_STATE,
        profile: wipeProfile ? INITIAL_STATE.profile : { ...prev.profile, avatarPhotoId: undefined },
        targets: wipeProfile ? INITIAL_STATE.targets : prev.targets,
        lastUpdatedAt: new Date().toISOString(),
      }));
    },
    []
  );

  return {
    state,
    startChallenge,
    setChallengeMode,
    toggleTask,
    setProgressPhotoForDay,
    addCustomTask,
    updateCustomTask,
    deleteCustomTask,
    completeAndAdvanceDay,
    markDayFailed,
    addWater,
    addMeal,
    deleteMeal,
    addReadingEntry,
    addFocusSession,
    updateJournal,
    updateRecovery,
    addBodyMeasurement,
    deleteBodyMeasurement,
    addGymWorkout,
    deleteGymWorkout,
    addRunningLog,
    deleteRunningLog,
    updateProfile,
    updateTargets,
    markBackupCreated,
    importBackupState,
    resetChallenge,
  };
}

export type AppStore = ReturnType<typeof useAppStore>;
