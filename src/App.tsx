import { useCallback, useEffect, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { AnalyticsScreen } from './components/screens/AnalyticsScreen';
import { DailyTasksScreen } from './components/screens/DailyTasksScreen';
import { FitnessScreen } from './components/screens/FitnessScreen';
import { HomeScreen } from './components/screens/HomeScreen';
import { ProfileScreen } from './components/screens/ProfileScreen';
import { useAppStore } from './store/useAppStore';
import type { DailySubTab, NavTab } from './types/app';

export default function App() {
  const store = useAppStore();
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [dailySubTab, setDailySubTab] = useState<DailySubTab>('checklist');
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleNavigateDailySubTab = useCallback((subTab: DailySubTab) => {
    setDailySubTab(subTab);
    setActiveTab('tasks');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectTab = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      currentDay={store.state.currentDay}
      isActive={store.state.isActive}
      isCompleted={store.state.isCompleted}
    >
      {activeTab === 'home' && (
        <HomeScreen
          state={store.state}
          onStartChallenge={(mode) => {
            store.startChallenge(mode);
            notify(`Started ${mode === 'original' ? 'Original 75 Hard' : 'Modified Challenge'} — Day 1 unlocked.`);
          }}
          onNavigateTab={handleSelectTab}
          onNavigateDailySubTab={handleNavigateDailySubTab}
        />
      )}

      {activeTab === 'tasks' && (
        <DailyTasksScreen
          state={store.state}
          subTab={dailySubTab}
          onChangeSubTab={setDailySubTab}
          onSetMode={store.setChallengeMode}
          onStartChallenge={store.startChallenge}
          onToggleTask={store.toggleTask}
          onSetProgressPhoto={store.setProgressPhotoForDay}
          onAddCustomTask={store.addCustomTask}
          onUpdateCustomTask={store.updateCustomTask}
          onDeleteCustomTask={store.deleteCustomTask}
          onCompleteDay={store.completeAndAdvanceDay}
          onMarkDayFailed={store.markDayFailed}
          onAddWater={store.addWater}
          onAddMeal={store.addMeal}
          onDeleteMeal={store.deleteMeal}
          onUpdateTargets={store.updateTargets}
          onAddReading={store.addReadingEntry}
          onAddFocusSession={store.addFocusSession}
          onUpdateJournal={store.updateJournal}
          onUpdateRecovery={store.updateRecovery}
          onNotify={notify}
        />
      )}

      {activeTab === 'fitness' && (
        <FitnessScreen
          state={store.state}
          onAddGymWorkout={store.addGymWorkout}
          onDeleteGymWorkout={store.deleteGymWorkout}
          onAddRunningLog={store.addRunningLog}
          onDeleteRunningLog={store.deleteRunningLog}
          onAddMeasurement={store.addBodyMeasurement}
          onDeleteMeasurement={store.deleteBodyMeasurement}
          onNotify={notify}
        />
      )}

      {activeTab === 'analytics' && (
        <AnalyticsScreen state={store.state} onNotify={notify} />
      )}

      {activeTab === 'profile' && (
        <ProfileScreen
          state={store.state}
          onUpdateProfile={store.updateProfile}
          onUpdateTargets={store.updateTargets}
          onSetMode={store.setChallengeMode}
          onStartChallenge={store.startChallenge}
          onBackupCreated={store.markBackupCreated}
          onImportBackup={store.importBackupState}
          onResetChallenge={store.resetChallenge}
          onNotify={notify}
        />
      )}

      {/* Subtle Floating Toast */}
      {toast && (
        <div
          role="status"
          className="animate-fade-in fixed left-1/2 top-16 z-50 w-max max-w-[90vw] -translate-x-1/2 rounded-xl border border-[#20C997]/40 bg-[#111916]/95 px-4 py-2.5 text-xs font-medium text-[#E6FCF5] shadow-2xl backdrop-blur-md lg:top-6"
        >
          {toast}
        </div>
      )}
    </AppShell>
  );
}
