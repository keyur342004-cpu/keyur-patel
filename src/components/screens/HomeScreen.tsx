import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Droplets,
  Flame,
  Moon,
  Play,
  Trophy,
} from 'lucide-react';
import type { ChallengeMode, ChallengeState, DailySubTab, NavTab } from '../../types/app';
import { MEDIA_ASSETS } from '../../lib/constants';
import {
  analyzeRecoveryWarnings,
  formatTimeRemainingToMidnight,
  getCompletedDaysCount,
  getDayCompletionStats,
  getMealTotals,
  getMotivationalQuote,
  getNextMilestone,
} from '../../lib/utils';
import { ExecutionMap } from '../shared/ExecutionMap';

interface HomeScreenProps {
  state: ChallengeState;
  onStartChallenge: (mode: ChallengeMode) => void;
  onNavigateTab: (tab: NavTab) => void;
  onNavigateDailySubTab: (subTab: DailySubTab) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  state,
  onStartChallenge,
  onNavigateTab,
  onNavigateDailySubTab,
}) => {
  const [countdown, setCountdown] = useState(() => formatTimeRemainingToMidnight());
  const [showStartPicker, setShowStartPicker] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(formatTimeRemainingToMidnight());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const currentLog = state.days[state.currentDay];
  const dayStats = getDayCompletionStats(state, currentLog);
  const completedDays = getCompletedDaysCount(state);
  const overallPercent = Math.round((completedDays / 75) * 100);
  const milestone = getNextMilestone(completedDays);
  const quote = getMotivationalQuote(state.currentDay);
  const macros = getMealTotals(currentLog);
  const warnings = analyzeRecoveryWarnings(state);
  const pagesToday = currentLog?.readingEntries.reduce((s, r) => s + r.pagesRead, 0) ?? 0;

  // Progress ring math
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (dayStats.percent / 100) * circumference;

  return (
    <div className="animate-fade-in space-y-6">
      {/* Hero Discipline Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#232329] bg-[#121214]">
        <div className="absolute inset-0">
          <img
            src={MEDIA_ASSETS.heroBanner}
            alt="Outdoor runner silhouetted at dawn"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#080808] via-[#080808]/88 to-[#080808]/35" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080808]/95 via-transparent to-[#080808]/40" />
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-end">
          <div className="max-w-xl">
            <div className="text-xs font-medium tracking-wide text-[#20C997]">
              {state.isCompleted
                ? '75 HARD Completed'
                : state.isActive
                ? '75 HARD Active'
                : '75 HARD Ready'}{' '}
              <span className="text-[#6E737D]">·</span>{' '}
              <span className="text-[#C7CBD4]">
                {state.mode === 'original' ? 'Original Rules' : 'Modified Mode'}
              </span>
            </div>

            <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-[#F5F5F7] sm:text-5xl">
              {state.isCompleted
                ? 'Transformation Complete'
                : state.isActive
                ? `Day ${state.currentDay} of 75`
                : 'Start Your 75-Day Reset'}
            </h1>

            <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#C7CBD4] sm:text-[15px]">
              {quote}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {!state.isActive ? (
                <button
                  type="button"
                  onClick={() => setShowStartPicker(true)}
                  className="flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl bg-[#20C997] px-6 py-3 text-sm font-semibold text-[#05140F] transition-all hover:bg-[#1AB386] active:scale-[0.98] whitespace-nowrap"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Start Challenge
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigateDailySubTab('checklist')}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#20C997] px-6 py-3 text-sm font-semibold text-[#05140F] transition-all hover:bg-[#1AB386] active:scale-[0.98] whitespace-nowrap"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Open Today&apos;s Tasks
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigateTab('analytics')}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#2F323B] bg-[#121216]/85 px-5 py-3 text-sm font-medium text-[#F5F5F7] backdrop-blur-sm transition-colors hover:border-[#4B505E] whitespace-nowrap"
              >
                View Analytics
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Midnight Countdown Block */}
          <div className="rounded-2xl border border-[#2A2A32] bg-[#0B0B0D]/90 px-5 py-4 backdrop-blur-md lg:min-w-[230px]">
            <div className="text-xs text-[#9EA3AE]">Remaining until midnight</div>
            <div className="mt-1 font-mono-num text-3xl font-semibold tracking-tight text-[#F5F5F7]">
              {countdown.hours}:{countdown.minutes}:{countdown.seconds}
            </div>
            <div className="mt-1.5 text-xs text-[#6E737D]">
              Next milestone: Day {milestone.day} ({milestone.daysAway}d left)
            </div>
          </div>
        </div>
      </section>

      {/* Recovery Warning Alert if triggered */}
      {warnings.length > 0 && (
        <button
          type="button"
          onClick={() => onNavigateDailySubTab('recovery')}
          className="flex w-full items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-left transition-colors hover:bg-amber-500/15"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-amber-200">{warnings[0].title}</div>
            <p className="mt-0.5 text-xs leading-relaxed text-amber-100/80">{warnings[0].message}</p>
          </div>
          <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-amber-300" />
        </button>
      )}

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {/* Daily Task Ring */}
        <div className="col-span-2 flex items-center justify-between gap-4 rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:col-span-1">
          <div>
            <div className="text-xs text-[#9EA3AE]">Today&apos;s Tasks</div>
            <div className="mt-1.5 font-mono-num text-2xl font-bold text-[#F5F5F7]">
              {dayStats.completedCount}/{dayStats.totalCount}
            </div>
            <div className="mt-1 text-xs text-[#20C997]">{dayStats.percent}% done</div>
          </div>
          <svg className="h-[80px] w-[80px] shrink-0 -rotate-90" viewBox="0 0 80 80">
            <circle cx="40" cy="40" r={radius} fill="none" stroke="#1E1E24" strokeWidth="7" />
            <circle
              cx="40"
              cy="40"
              r={radius}
              fill="none"
              stroke="#20C997"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-300"
            />
          </svg>
        </div>

        {/* Overall Progress */}
        <div className="rounded-3xl border border-[#222228] bg-[#121214] p-5">
          <div className="text-xs text-[#9EA3AE]">Completed</div>
          <div className="mt-1.5 font-mono-num text-2xl font-bold text-[#F5F5F7]">
            {completedDays}<span className="text-base font-normal text-[#6E737D]">/75</span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1E1E24]">
            <div
              className="h-full rounded-full bg-[#20C997] transition-all duration-300"
              style={{ width: `${overallPercent}%` }}
            />
          </div>
          <div className="mt-1.5 font-mono-num text-xs text-[#9EA3AE]">{overallPercent}% overall</div>
        </div>

        {/* Current Streak */}
        <div className="rounded-3xl border border-[#222228] bg-[#121214] p-5">
          <div className="flex items-center justify-between text-xs text-[#9EA3AE]">
            <span>Current Streak</span>
            <Flame className="h-4 w-4 text-[#20C997]" />
          </div>
          <div className="mt-1.5 font-mono-num text-2xl font-bold text-[#F5F5F7]">
            {state.currentStreak} <span className="text-sm font-normal text-[#6E737D]">days</span>
          </div>
          <div className="mt-2 text-xs text-[#6E737D]">
            Longest: <span className="font-mono-num text-[#C7CBD4]">{state.longestStreak} days</span>
          </div>
        </div>

        {/* Next Milestone */}
        <div className="rounded-3xl border border-[#222228] bg-[#121214] p-5">
          <div className="flex items-center justify-between text-xs text-[#9EA3AE]">
            <span>Next Milestone</span>
            <Trophy className="h-4 w-4 text-[#20C997]" />
          </div>
          <div className="mt-1.5 font-mono-num text-2xl font-bold text-[#F5F5F7]">
            Day {milestone.day}
          </div>
          <div className="mt-2 text-xs text-[#9EA3AE] truncate">{milestone.label}</div>
        </div>
      </section>

      {/* Quick Daily Modules Jump Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigateDailySubTab('nutrition')}
          className="group flex items-center justify-between rounded-3xl border border-[#222228] bg-[#121214] p-5 text-left transition-colors hover:border-[#20C997]/40"
        >
          <div>
            <div className="flex items-center gap-2 text-xs text-[#9EA3AE]">
              <Droplets className="h-4 w-4 text-[#20C997]" /> Nutrition & Hydration
            </div>
            <div className="mt-2 font-mono-num text-lg font-semibold text-[#F5F5F7]">
              {macros.calories} <span className="text-xs font-normal text-[#6E737D]">/ {state.targets.dailyCalories} kcal</span>
            </div>
            <div className="mt-1 font-mono-num text-xs text-[#9EA3AE]">
              Water: {currentLog?.waterMl ?? 0} / {state.targets.waterMl} ml
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[#6E737D] transition-transform group-hover:translate-x-0.5 group-hover:text-[#20C997]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateDailySubTab('mind')}
          className="group flex items-center justify-between rounded-3xl border border-[#222228] bg-[#121214] p-5 text-left transition-colors hover:border-[#20C997]/40"
        >
          <div>
            <div className="flex items-center gap-2 text-xs text-[#9EA3AE]">
              <Brain className="h-4 w-4 text-[#20C997]" /> Mental Development
            </div>
            <div className="mt-2 font-mono-num text-lg font-semibold text-[#F5F5F7]">
              {pagesToday} <span className="text-xs font-normal text-[#6E737D]">/ {state.targets.readingPages} pages</span>
            </div>
            <div className="mt-1 font-mono-num text-xs text-[#9EA3AE]">
              Deep work: {(currentLog?.studyHours ?? 0).toFixed(1)}h today
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[#6E737D] transition-transform group-hover:translate-x-0.5 group-hover:text-[#20C997]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateDailySubTab('recovery')}
          className="group flex items-center justify-between rounded-3xl border border-[#222228] bg-[#121214] p-5 text-left transition-colors hover:border-[#20C997]/40"
        >
          <div>
            <div className="flex items-center gap-2 text-xs text-[#9EA3AE]">
              <Moon className="h-4 w-4 text-[#20C997]" /> Recovery Check-In
            </div>
            <div className="mt-2 font-mono-num text-lg font-semibold text-[#F5F5F7]">
              {currentLog?.recovery ? `${currentLog.recovery.sleepHours}h sleep` : 'Not logged'}
            </div>
            <div className="mt-1 text-xs text-[#9EA3AE]">
              {currentLog?.recovery
                ? `Energy ${currentLog.recovery.energy}/5 · Soreness ${currentLog.recovery.soreness}/5`
                : 'Log sleep, soreness & energy'}
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[#6E737D] transition-transform group-hover:translate-x-0.5 group-hover:text-[#20C997]" />
        </button>
      </section>

      {/* 75-Day Execution Map */}
      <ExecutionMap
        state={state}
        compact
        onJumpToDay={() => onNavigateDailySubTab('checklist')}
      />

      {/* Start Challenge Mode Modal */}
      {showStartPicker && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-sheet-in w-full max-w-md rounded-3xl border border-[#232329] bg-[#121214] p-6 shadow-2xl">
            <h3 className="font-display text-xl font-bold text-[#F5F5F7]">
              Choose Your Challenge Mode
            </h3>
            <p className="mt-1.5 text-sm text-[#9EA3AE]">
              You can adjust custom targets anytime in Profile.
            </p>
            <div className="mt-5 space-y-3">
              <button
                type="button"
                onClick={() => {
                  onStartChallenge('original');
                  setShowStartPicker(false);
                }}
                className="w-full rounded-2xl border border-[#20C997]/40 bg-[#20C997]/10 p-4 text-left transition-colors hover:bg-[#20C997]/16"
              >
                <div className="text-sm font-semibold text-[#F5F5F7]">Original 75 Hard</div>
                <p className="mt-1 text-xs leading-relaxed text-[#C7CBD4]">
                  Strict diet, two 45-min workouts (one outdoor), daily water target, 10 pages read, and daily progress photo required to advance.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  onStartChallenge('modified');
                  setShowStartPicker(false);
                }}
                className="w-full rounded-2xl border border-[#2A2A32] bg-[#18181C] p-4 text-left transition-colors hover:border-[#3D3D48]"
              >
                <div className="text-sm font-semibold text-[#F5F5F7]">Modified Challenge</div>
                <p className="mt-1 text-xs leading-relaxed text-[#9EA3AE]">
                  Flexible structure: diet, one 45-min outdoor workout, custom hydration target, and 10 pages read required daily.
                </p>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowStartPicker(false)}
              className="mt-4 min-h-[44px] w-full rounded-xl text-sm font-medium text-[#9EA3AE] hover:text-white"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
