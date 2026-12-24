import React from 'react';
import { BarChart3, CheckSquare, Dumbbell, Home, User } from 'lucide-react';
import type { NavTab } from '../../types/app';
import { OfflineIndicator, PWAInstallButton } from '../ui/PWAInstallButton';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  currentDay: number;
  isActive: boolean;
  isCompleted: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'tasks', label: 'Daily Tasks', icon: CheckSquare },
  { id: 'fitness', label: 'Fitness', icon: Dumbbell },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'profile', label: 'Profile', icon: User },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  currentDay,
  isActive,
  isCompleted,
  children,
}) => {
  const statusText = isCompleted
    ? 'Challenge Complete'
    : isActive
    ? `Day ${currentDay} of 75`
    : 'Ready to Begin';

  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F5F7]">
      {/* Desktop Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[#1D1D22] bg-[#0B0B0D] px-5 py-7 lg:flex">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-3 text-left rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20C997]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#20C997]/30 bg-[#121214] font-display text-base font-bold text-[#20C997]">
            75
          </div>
          <div className="min-w-0">
            <div className="font-display text-lg font-bold tracking-tight text-[#F5F5F7] leading-tight whitespace-nowrap">
              75 HARD
            </div>
            <div className="text-[11px] text-[#6E737D] truncate">Transformation Tracker</div>
          </div>
        </button>

        <nav className="mt-8 flex flex-1 flex-col gap-1.5" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex min-h-[46px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#20C997]/12 text-[#20C997]'
                    : 'text-[#9EA3AE] hover:bg-[#151519] hover:text-[#F5F5F7]'
                }`}
              >
                <Icon className="h-[19px] w-[19px] shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto space-y-4 border-t border-[#1D1D22] pt-5">
          <div>
            <div className="text-xs text-[#6E737D]">Current Progress</div>
            <div className="mt-1 font-mono-num text-sm font-semibold text-[#F5F5F7]">{statusText}</div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1C1C21]">
              <div
                className="h-full rounded-full bg-[#20C997] transition-all duration-300"
                style={{ width: `${isActive || isCompleted ? Math.min(100, Math.round((currentDay / 75) * 100)) : 0}%` }}
              />
            </div>
          </div>
          <PWAInstallButton />
        </div>
      </aside>

      {/* Mobile Compact Header with direct Install App action */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#1A1A1F] bg-[#080808]/92 px-4 pt-safe backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="font-display text-lg font-bold tracking-tight text-[#F5F5F7] whitespace-nowrap shrink-0"
        >
          75 HARD
        </button>
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="font-mono-num text-[11px] font-medium text-[#9EA3AE] whitespace-nowrap">
            {isActive ? `D${currentDay}/75` : 'Ready'}
          </span>
          <PWAInstallButton compact />
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="mx-auto min-h-screen w-full max-w-6xl px-4 pb-24 pt-5 sm:px-6 lg:ml-64 lg:w-[calc(100%-16rem)] lg:max-w-[1280px] lg:px-10 lg:pb-12 lg:pt-8">
        {children}
      </main>

      {/* Mobile Fixed Bottom Navigation (5 Tabs) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#1D1D22] bg-[#0B0B0D]/95 backdrop-blur-md pb-safe lg:hidden"
      >
        <div className="grid h-16 grid-cols-5 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const mobileLabel = item.id === 'tasks' ? 'Tasks' : item.label;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-[#20C997]' : 'text-[#7C828D] hover:text-[#D1D5DB]'
                }`}
              >
                <Icon className="h-[20px] w-[20px]" />
                <span className="text-[10px] font-medium tracking-tight leading-none whitespace-nowrap">
                  {mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
};
