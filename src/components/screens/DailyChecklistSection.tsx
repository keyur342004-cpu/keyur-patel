import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Edit2,
  Lock,
  Plus,
  Trash2,
} from 'lucide-react';
import type { ChallengeMode, ChallengeState, CoreTask } from '../../types/app';
import { compressImageFile, savePhoto } from '../../lib/photoDb';
import {
  formatShortDate,
  formatTimeRemainingToMidnight,
  generateId,
  getAllTasksForMode,
  getDayCompletionStats,
} from '../../lib/utils';
import { ConfirmModal } from '../ui/ConfirmModal';
import { PhotoView } from '../ui/PhotoView';

interface DailyChecklistSectionProps {
  state: ChallengeState;
  onSetMode: (mode: ChallengeMode) => void;
  onToggleTask: (dayNumber: number, taskId: string) => void;
  onSetProgressPhoto: (dayNumber: number, photoId: string) => void;
  onAddCustomTask: (title: string, description: string) => void;
  onUpdateCustomTask: (id: string, title: string, description: string) => void;
  onDeleteCustomTask: (id: string) => void;
  onCompleteDay: (dayNumber: number) => { ok: boolean; message: string };
  onMarkDayFailed: (dayNumber: number, note?: string) => void;
  onStartChallenge: (mode?: ChallengeMode) => void;
  onNotify: (message: string) => void;
}

export const DailyChecklistSection: React.FC<DailyChecklistSectionProps> = ({
  state,
  onSetMode,
  onToggleTask,
  onSetProgressPhoto,
  onAddCustomTask,
  onUpdateCustomTask,
  onDeleteCustomTask,
  onCompleteDay,
  onMarkDayFailed,
  onStartChallenge,
  onNotify,
}) => {
  const [countdown, setCountdown] = useState(() => formatTimeRemainingToMidnight());
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingTask, setEditingTask] = useState<CoreTask | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [pendingUncheck, setPendingUncheck] = useState<CoreTask | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CoreTask | null>(null);
  const [showFailConfirm, setShowFailConfirm] = useState(false);
  const [showAdvanceConfirm, setShowAdvanceConfirm] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setCountdown(formatTimeRemainingToMidnight()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const currentLog = state.days[state.currentDay];
  const allTasks = getAllTasksForMode(state);
  const stats = getDayCompletionStats(state, currentLog);
  const isDayLockedCompleted = currentLog?.status === 'completed';

  const handleTaskPress = (task: CoreTask) => {
    if (!state.isActive) {
      onStartChallenge(state.mode);
    }
    if (isDayLockedCompleted) return;
    const isCompleted = !!currentLog?.tasks[task.id]?.completed;
    if (isCompleted) {
      // Prevent accidental unchecking
      setPendingUncheck(task);
      return;
    }
    onToggleTask(state.currentDay, task.id);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const compressed = await compressImageFile(file);
      const id = generateId(`day${state.currentDay}_photo`);
      await savePhoto(id, compressed);
      if (!state.isActive) onStartChallenge(state.mode);
      onSetProgressPhoto(state.currentDay, id);
      onNotify(`Day ${state.currentDay} progress photo saved.`);
    } catch {
      onNotify('Could not process that image file.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSaveTaskForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    if (editingTask) {
      onUpdateCustomTask(editingTask.id, taskTitle, taskDesc);
      onNotify('Custom task updated.');
    } else {
      onAddCustomTask(taskTitle, taskDesc);
      onNotify('Custom task added.');
    }
    setTaskTitle('');
    setTaskDesc('');
    setEditingTask(null);
    setShowAddForm(false);
  };

  return (
    <div className="space-y-5">
      {/* Summary & Challenge Mode Switch */}
      <div className="flex flex-col gap-4 rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-xs text-[#9EA3AE]">
            Day {state.currentDay} of 75 · {currentLog?.dateKey ? formatShortDate(currentLog.dateKey) : 'Today'} · Deadline{' '}
            <span className="font-mono-num text-[#F5F5F7]">
              {countdown.hours}:{countdown.minutes}:{countdown.seconds}
            </span>
          </div>
          <div className="mt-1.5 flex items-baseline gap-3">
            <h2 className="font-display text-2xl font-bold text-[#F5F5F7]">
              Daily Protocol
            </h2>
            <span className="font-mono-num text-sm font-semibold text-[#20C997]">
              {stats.percent}%
            </span>
          </div>
          <div className="mt-3 h-2 w-full max-w-sm overflow-hidden rounded-full bg-[#1C1C22]">
            <div
              className="h-full rounded-full bg-[#20C997] transition-all duration-300"
              style={{ width: `${stats.percent}%` }}
            />
          </div>
        </div>

        {/* Mode Segmented Control */}
        <div className="inline-flex shrink-0 self-start rounded-xl border border-[#232329] bg-[#0B0B0D] p-1 sm:self-center">
          <button
            type="button"
            onClick={() => onSetMode('original')}
            className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              state.mode === 'original'
                ? 'bg-[#20C997] text-[#05140F]'
                : 'text-[#9EA3AE] hover:text-white'
            }`}
          >
            Original 75 Hard
          </button>
          <button
            type="button"
            onClick={() => onSetMode('modified')}
            className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              state.mode === 'modified'
                ? 'bg-[#20C997] text-[#05140F]'
                : 'text-[#9EA3AE] hover:text-white'
            }`}
          >
            Modified
          </button>
        </div>
      </div>

      {/* Checklist Items */}
      <div className="divide-y divide-[#1E1E24] overflow-hidden rounded-3xl border border-[#222228] bg-[#121214]">
        {allTasks.map((task) => {
          const record = currentLog?.tasks[task.id];
          const done = !!record?.completed;
          const isPhotoTask = task.id === 'core_photo';
          return (
            <div
              key={task.id}
              className="flex flex-col gap-3 p-4 transition-colors hover:bg-[#16161A] sm:flex-row sm:items-center sm:justify-between sm:p-5"
            >
              <button
                type="button"
                onClick={() => handleTaskPress(task)}
                className="flex min-h-[44px] flex-1 items-start gap-3.5 text-left"
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-all ${
                    done
                      ? 'animate-check-pop border-[#20C997] bg-[#20C997] text-[#05140F]'
                      : 'border-[#32323D] bg-[#0B0B0D] text-transparent hover:border-[#20C997]/60'
                  }`}
                >
                  <Check className="h-4 w-4 stroke-[2.75]" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-sm font-semibold transition-colors sm:text-[15px] ${
                        done ? 'text-[#9EA3AE] line-through' : 'text-[#F5F5F7]'
                      }`}
                    >
                      {task.title}
                    </span>
                    <span className="text-[11px] text-[#6E737D]">
                      {task.isCore ? 'Required' : 'Custom'}
                    </span>
                  </div>
                  {task.description && (
                    <p className="mt-0.5 text-xs leading-relaxed text-[#8E94A0]">
                      {task.description}
                    </p>
                  )}
                  {done && record?.completedAt && (
                    <div className="mt-1 font-mono-num text-[11px] text-[#20C997]">
                      Completed at {new Date(record.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  )}
                </div>
              </button>

              <div className="flex items-center gap-2 pl-10 sm:pl-0">
                {isPhotoTask && (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => void handlePhotoUpload(e)}
                    />
                    {currentLog?.progressPhotoId && (
                      <div className="h-10 w-10 overflow-hidden rounded-lg border border-[#2B2B33]">
                        <PhotoView
                          photoId={currentLog.progressPhotoId}
                          alt="Today's progress"
                        />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingPhoto}
                      className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#2A2A32] bg-[#18181C] px-3 py-1.5 text-xs font-medium text-[#E5E7EB] hover:border-[#20C997]/60 whitespace-nowrap"
                    >
                      <Camera className="h-3.5 w-3.5 text-[#20C997]" />
                      {uploadingPhoto ? 'Saving...' : currentLog?.progressPhotoId ? 'Replace' : 'Upload Photo'}
                    </button>
                  </>
                )}

                {!task.isCore && (
                  <>
                    <button
                      type="button"
                      aria-label={`Edit ${task.title}`}
                      onClick={() => {
                        setEditingTask(task);
                        setTaskTitle(task.title);
                        setTaskDesc(task.description);
                        setShowAddForm(true);
                      }}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-[#9EA3AE] hover:bg-[#222228] hover:text-white"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${task.title}`}
                      onClick={() => setPendingDelete(task)}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-[#9EA3AE] hover:bg-[#EF4444]/15 hover:text-[#EF4444]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Custom Task Trigger / Form */}
      {showAddForm ? (
        <form
          onSubmit={handleSaveTaskForm}
          className="rounded-3xl border border-[#222228] bg-[#121214] p-5 space-y-4"
        >
          <h3 className="font-display text-base font-semibold text-[#F5F5F7]">
            {editingTask ? 'Edit Custom Task' : 'New Custom Task'}
          </h3>
          <div>
            <label className="mb-1.5 block text-xs text-[#9EA3AE]">Task Title</label>
            <input
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g., 10 min cold shower or mobility work"
              className="min-h-[44px] w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3.5 text-sm text-[#F5F5F7] placeholder:text-[#5B606B] focus:border-[#20C997] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#9EA3AE]">Description (optional)</label>
            <input
              type="text"
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              placeholder="Short rule or detail"
              className="min-h-[44px] w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3.5 text-sm text-[#F5F5F7] placeholder:text-[#5B606B] focus:border-[#20C997] focus:outline-none"
            />
          </div>
          <div className="flex gap-2.5">
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[#20C997] px-5 text-sm font-semibold text-[#05140F] hover:bg-[#1AB386]"
            >
              {editingTask ? 'Save Changes' : 'Add Task'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setEditingTask(null);
                setTaskTitle('');
                setTaskDesc('');
              }}
              className="min-h-[44px] rounded-xl border border-[#2A2A32] bg-[#18181C] px-5 text-sm font-medium text-[#E5E7EB]"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setShowAddForm(true)}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#2F2F39] bg-[#121214]/60 text-sm font-medium text-[#C7CBD4] transition-colors hover:border-[#20C997]/60 hover:text-white"
        >
          <Plus className="h-4 w-4 text-[#20C997]" />
          Add Custom Daily Task
        </button>
      )}

      {/* Day Advancement / Strict Rule Enforcement */}
      <div className="flex flex-col gap-3 rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F5F7]">
            {stats.allRequiredDone ? (
              <Check className="h-4 w-4 text-[#20C997]" />
            ) : (
              <Lock className="h-4 w-4 text-[#6E737D]" />
            )}
            {stats.allRequiredDone
              ? `Ready to lock in Day ${state.currentDay}`
              : `${stats.requiredCompletedCount}/${stats.requiredTotalCount} required rules complete`}
          </div>
          <p className="mt-1 text-xs text-[#9EA3AE]">
            You can only advance to Day {Math.min(75, state.currentDay + 1)} once all required tasks for{' '}
            {state.mode === 'original' ? 'Original 75 Hard' : 'Modified Mode'} are checked off.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {state.isActive && (
            <button
              type="button"
              onClick={() => setShowFailConfirm(true)}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 px-4 text-xs font-medium text-red-200 hover:bg-[#EF4444]/20 whitespace-nowrap"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-[#EF4444]" />
              Mark Day Missed
            </button>
          )}
          <button
            type="button"
            disabled={!stats.allRequiredDone || state.isCompleted}
            onClick={() => setShowAdvanceConfirm(true)}
            className="min-h-[44px] rounded-xl bg-[#20C997] px-5 text-sm font-semibold text-[#05140F] transition-colors hover:bg-[#1AB386] disabled:cursor-not-allowed disabled:bg-[#1E1E24] disabled:text-[#6E737D] whitespace-nowrap"
          >
            {state.currentDay === 75 ? 'Finish Day 75' : `Complete Day ${state.currentDay}`}
          </button>
        </div>
      </div>

      {/* Confirmation Modals */}
      <ConfirmModal
        open={!!pendingUncheck}
        title="Uncheck completed task?"
        description={`"${pendingUncheck?.title}" is already marked complete. Unchecking prevents accidental edits to your daily record.`}
        confirmLabel="Uncheck Task"
        variant="danger"
        onConfirm={() => {
          if (pendingUncheck) onToggleTask(state.currentDay, pendingUncheck.id);
          setPendingUncheck(null);
        }}
        onCancel={() => setPendingUncheck(null)}
      />

      <ConfirmModal
        open={!!pendingDelete}
        title="Delete custom task?"
        description={`Remove "${pendingDelete?.title}" from your daily checklist? Historical records remain intact.`}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={() => {
          if (pendingDelete) {
            onDeleteCustomTask(pendingDelete.id);
            onNotify('Custom task removed.');
          }
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />

      <ConfirmModal
        open={showAdvanceConfirm}
        title={`Lock in Day ${state.currentDay}?`}
        description="Your completed tasks will be permanently saved for this day and the next day will unlock."
        confirmLabel="Complete & Advance"
        onConfirm={() => {
          const res = onCompleteDay(state.currentDay);
          onNotify(res.message);
          setShowAdvanceConfirm(false);
        }}
        onCancel={() => setShowAdvanceConfirm(false)}
      />

      <ConfirmModal
        open={showFailConfirm}
        title={`Mark Day ${state.currentDay} as missed?`}
        description="This records Day as red on your 75-Day Execution Map for honest tracking. You can still reset the challenge from Profile."
        confirmLabel="Mark Missed"
        variant="danger"
        onConfirm={() => {
          onMarkDayFailed(state.currentDay, 'Marked missed by user.');
          onNotify(`Day ${state.currentDay} recorded as missed.`);
          setShowFailConfirm(false);
        }}
        onCancel={() => setShowFailConfirm(false)}
      />
    </div>
  );
};
