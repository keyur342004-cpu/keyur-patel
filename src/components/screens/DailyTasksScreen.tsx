import React from 'react';
import type {
  ChallengeMode,
  ChallengeState,
  DailySubTab,
  JournalEntry,
  MealCategory,
  ReadingEntry,
  RecoveryEntry,
  UserTargets,
} from '../../types/app';
import { DailyChecklistSection } from './DailyChecklistSection';
import { MindSection } from './MindSection';
import { NutritionSection } from './NutritionSection';
import { RecoverySection } from './RecoverySection';

interface DailyTasksScreenProps {
  state: ChallengeState;
  subTab: DailySubTab;
  onChangeSubTab: (subTab: DailySubTab) => void;
  onSetMode: (mode: ChallengeMode) => void;
  onStartChallenge: (mode?: ChallengeMode) => void;
  onToggleTask: (dayNumber: number, taskId: string) => void;
  onSetProgressPhoto: (dayNumber: number, photoId: string) => void;
  onAddCustomTask: (title: string, description: string) => void;
  onUpdateCustomTask: (id: string, title: string, description: string) => void;
  onDeleteCustomTask: (id: string) => void;
  onCompleteDay: (dayNumber: number) => { ok: boolean; message: string };
  onMarkDayFailed: (dayNumber: number, note?: string) => void;
  onAddWater: (dayNumber: number, deltaMl: number) => void;
  onAddMeal: (
    dayNumber: number,
    meal: { name: string; category: MealCategory; calories: number; protein: number; carbs: number; fat: number }
  ) => void;
  onDeleteMeal: (dayNumber: number, mealId: string) => void;
  onUpdateTargets: (targets: Partial<UserTargets>) => void;
  onAddReading: (dayNumber: number, entry: Omit<ReadingEntry, 'id' | 'loggedAt'>) => void;
  onAddFocusSession: (dayNumber: number, label: string, durationMinutes: number) => void;
  onUpdateJournal: (dayNumber: number, journal: Omit<JournalEntry, 'updatedAt'>) => void;
  onUpdateRecovery: (dayNumber: number, recovery: Omit<RecoveryEntry, 'updatedAt'>) => void;
  onNotify: (msg: string) => void;
}

const SUB_TABS: { id: DailySubTab; label: string }[] = [
  { id: 'checklist', label: 'Checklist' },
  { id: 'nutrition', label: 'Nutrition' },
  { id: 'mind', label: 'Mind & Focus' },
  { id: 'recovery', label: 'Recovery' },
];

export const DailyTasksScreen: React.FC<DailyTasksScreenProps> = (props) => {
  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#F5F5F7]">
            Daily Execution
          </h1>
          <p className="mt-1 text-sm text-[#9EA3AE]">
            Tasks, nutrition, mental development, and recovery for Day {props.state.currentDay}.
          </p>
        </div>

        <div className="flex overflow-x-auto rounded-xl border border-[#232329] bg-[#0B0B0D] p-1">
          {SUB_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => props.onChangeSubTab(t.id)}
              className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                props.subTab === t.id
                  ? 'bg-[#20C997] text-[#05140F]'
                  : 'text-[#9EA3AE] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {props.subTab === 'checklist' && (
        <DailyChecklistSection
          state={props.state}
          onSetMode={props.onSetMode}
          onToggleTask={props.onToggleTask}
          onSetProgressPhoto={props.onSetProgressPhoto}
          onAddCustomTask={props.onAddCustomTask}
          onUpdateCustomTask={props.onUpdateCustomTask}
          onDeleteCustomTask={props.onDeleteCustomTask}
          onCompleteDay={props.onCompleteDay}
          onMarkDayFailed={props.onMarkDayFailed}
          onStartChallenge={props.onStartChallenge}
          onNotify={props.onNotify}
        />
      )}

      {props.subTab === 'nutrition' && (
        <NutritionSection
          state={props.state}
          onAddWater={props.onAddWater}
          onAddMeal={props.onAddMeal}
          onDeleteMeal={props.onDeleteMeal}
          onUpdateTargets={props.onUpdateTargets}
          onNotify={props.onNotify}
        />
      )}

      {props.subTab === 'mind' && (
        <MindSection
          state={props.state}
          onAddReading={props.onAddReading}
          onAddFocusSession={props.onAddFocusSession}
          onUpdateJournal={props.onUpdateJournal}
          onNotify={props.onNotify}
        />
      )}

      {props.subTab === 'recovery' && (
        <RecoverySection
          state={props.state}
          onUpdateRecovery={props.onUpdateRecovery}
          onNotify={props.onNotify}
        />
      )}
    </div>
  );
};
