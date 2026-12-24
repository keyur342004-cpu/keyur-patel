import React, { useState } from 'react';
import { AlertTriangle, BookOpen, Check, Clock, Droplets, Flame, X } from 'lucide-react';
import type { ChallengeState } from '../../types/app';
import {
  formatShortDate,
  getAllTasksForMode,
  getDayCompletionStats,
  getDayStatus,
  getMealTotals,
} from '../../lib/utils';
import { PhotoView } from '../ui/PhotoView';

interface ExecutionMapProps {
  state: ChallengeState;
  compact?: boolean;
  onJumpToDay?: (dayNumber: number) => void;
}

export const ExecutionMap: React.FC<ExecutionMapProps> = ({ state, compact = false, onJumpToDay }) => {
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const selectedLog = selectedDay ? state.days[selectedDay] : undefined;
  const selectedStatus = selectedDay ? getDayStatus(state, selectedDay) : null;
  const allTasks = getAllTasksForMode(state);

  const days = Array.from({ length: 75 }, (_, i) => i + 1);
  const completedCount = days.filter((d) => getDayStatus(state, d) === 'completed').length;
  const failedCount = days.filter((d) => getDayStatus(state, d) === 'failed').length;

  return (
    <section className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F5F5F7]">
            75-Day Execution Map
          </h2>
          <p className="mt-0.5 text-xs text-[#9EA3AE]">
            {completedCount} completed · {failedCount} missed · Tap any logged day to inspect
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[#9EA3AE]">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#20C997]" /> Done
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[#20C997] bg-transparent" /> Today
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#EF4444]" /> Missed
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#1F1F25]" /> Upcoming
          </span>
        </div>
      </div>

      <div
        className={`mt-5 grid gap-1.5 sm:gap-2 ${
          compact ? 'grid-cols-10 sm:grid-cols-15' : 'grid-cols-7 sm:grid-cols-10 md:grid-cols-15'
        }`}
      >
        {days.map((dayNum) => {
          const status = getDayStatus(state, dayNum);
          const canOpen = status === 'completed' || status === 'current' || status === 'failed';
          let cellStyle =
            'bg-[#1B1B21] text-[#6E737D] border border-transparent hover:border-[#32323D]';
          if (status === 'completed') {
            cellStyle = 'bg-[#20C997] text-[#05140F] font-semibold border border-[#20C997] hover:bg-[#1AB386]';
          } else if (status === 'current') {
            cellStyle = 'bg-[#20C997]/10 text-[#20C997] font-semibold border-2 border-[#20C997]';
          } else if (status === 'failed') {
            cellStyle = 'bg-[#EF4444]/90 text-white font-semibold border border-[#EF4444] hover:bg-[#DC2626]';
          }

          return (
            <button
              key={dayNum}
              type="button"
              onClick={() => (canOpen ? setSelectedDay(dayNum) : undefined)}
              disabled={!canOpen}
              aria-label={`Day ${dayNum}, ${status}`}
              className={`flex aspect-square min-h-[34px] items-center justify-center rounded-lg font-mono-num text-[11px] transition-transform active:scale-95 disabled:cursor-default ${cellStyle}`}
            >
              {status === 'completed' && !compact ? (
                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
              ) : (
                dayNum
              )}
            </button>
          );
        })}
      </div>

      {/* Day Detail Drawer / Modal */}
      {selectedDay !== null && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-sheet-in max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#232329] bg-[#121214] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#202026] pb-4">
              <div>
                <div className="text-xs text-[#9EA3AE]">
                  {selectedLog?.dateKey ? formatShortDate(selectedLog.dateKey) : 'Unlogged'} ·{' '}
                  <span className="capitalize">{selectedStatus}</span>
                </div>
                <h3 className="mt-1 font-display text-2xl font-bold text-[#F5F5F7]">
                  Day {selectedDay}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                aria-label="Close day detail"
                className="flex h-10 w-10 items-center justify-center rounded-full text-[#9EA3AE] hover:bg-[#1E1E24] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedLog ? (
              <div className="mt-5 space-y-5">
                {/* Summary row */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-[#18181C] p-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#9EA3AE]">
                      <Droplets className="h-3.5 w-3.5 text-[#20C997]" /> Water
                    </div>
                    <div className="mt-1 font-mono-num text-sm font-semibold text-[#F5F5F7]">
                      {selectedLog.waterMl} ml
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#18181C] p-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#9EA3AE]">
                      <Flame className="h-3.5 w-3.5 text-[#20C997]" /> Calories
                    </div>
                    <div className="mt-1 font-mono-num text-sm font-semibold text-[#F5F5F7]">
                      {getMealTotals(selectedLog).calories} kcal
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#18181C] p-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#9EA3AE]">
                      <BookOpen className="h-3.5 w-3.5 text-[#20C997]" /> Reading
                    </div>
                    <div className="mt-1 font-mono-num text-sm font-semibold text-[#F5F5F7]">
                      {selectedLog.readingEntries.reduce((s, r) => s + r.pagesRead, 0)} pgs
                    </div>
                  </div>
                </div>

                {/* Progress photo */}
                {selectedLog.progressPhotoId && (
                  <div className="overflow-hidden rounded-2xl border border-[#232329] bg-[#0D0D10]">
                    <div className="aspect-[4/3] w-full">
                      <PhotoView
                        photoId={selectedLog.progressPhotoId}
                        alt={`Day ${selectedDay} progress photograph`}
                      />
                    </div>
                  </div>
                )}

                {/* Task breakdown */}
                <div>
                  <div className="flex items-center justify-between text-xs text-[#9EA3AE]">
                    <span>Checklist</span>
                    <span className="font-mono-num">
                      {getDayCompletionStats(state, selectedLog).percent}% complete
                    </span>
                  </div>
                  <ul className="mt-2.5 divide-y divide-[#1E1E24] rounded-2xl border border-[#202026] bg-[#16161A]">
                    {allTasks.map((task) => {
                      const done = !!selectedLog.tasks[task.id]?.completed;
                      return (
                        <li key={task.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                          <span className={done ? 'text-[#F5F5F7]' : 'text-[#6E737D]'}>{task.title}</span>
                          <span className={`text-xs font-medium ${done ? 'text-[#20C997]' : 'text-[#6E737D]'}`}>
                            {done ? 'Done' : 'Pending'}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Study & Recovery */}
                <div className="flex flex-wrap gap-4 text-xs text-[#9EA3AE]">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-[#20C997]" />
                    {selectedLog.studyHours.toFixed(1)}h deep work
                  </span>
                  {selectedLog.recovery && (
                    <span>Sleep: {selectedLog.recovery.sleepHours}h · Energy {selectedLog.recovery.energy}/5</span>
                  )}
                </div>

                {/* Journal highlight */}
                {selectedLog.journal?.achievement && (
                  <div className="rounded-2xl bg-[#18181C] p-4">
                    <div className="text-xs text-[#9EA3AE]">Achievement</div>
                    <p className="mt-1 text-sm text-[#F5F5F7]">{selectedLog.journal.achievement}</p>
                    {selectedLog.journal.learned && (
                      <>
                        <div className="mt-3 text-xs text-[#9EA3AE]">Lesson Learned</div>
                        <p className="mt-1 text-sm text-[#D1D5DB]">{selectedLog.journal.learned}</p>
                      </>
                    )}
                  </div>
                )}

                {selectedStatus === 'failed' && selectedLog.note && (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3.5 text-sm text-red-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
                    <span>{selectedLog.note}</span>
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-5 text-sm text-[#9EA3AE]">No logs saved for Day {selectedDay} yet.</p>
            )}

            <div className="mt-6 flex gap-3">
              {selectedStatus === 'current' && onJumpToDay && (
                <button
                  type="button"
                  onClick={() => {
                    onJumpToDay(selectedDay);
                    setSelectedDay(null);
                  }}
                  className="min-h-[44px] flex-1 rounded-xl bg-[#20C997] py-2.5 text-sm font-semibold text-[#05140F] hover:bg-[#1AB386]"
                >
                  Open Day {selectedDay} Tasks
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="min-h-[44px] flex-1 rounded-xl border border-[#2A2A32] bg-[#18181C] py-2.5 text-sm font-medium text-[#E5E7EB] hover:bg-[#222228]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
