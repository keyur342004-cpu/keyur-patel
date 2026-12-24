import React, { useRef, useState } from 'react';
import {
  Bell,
  Camera,
  Download,
  RotateCcw,
  Save,
  Upload,
} from 'lucide-react';
import type { ChallengeMode, ChallengeState, UserProfile, UserTargets } from '../../types/app';
import { MEDIA_ASSETS } from '../../lib/constants';
import { compressImageFile, savePhoto } from '../../lib/photoDb';
import { buildCsvExport, downloadTextFile, generateId } from '../../lib/utils';
import { ConfirmModal } from '../ui/ConfirmModal';
import { PhotoView } from '../ui/PhotoView';
import { PWAInstallButton } from '../ui/PWAInstallButton';

interface ProfileScreenProps {
  state: ChallengeState;
  onUpdateProfile: (profile: Partial<UserProfile>) => void;
  onUpdateTargets: (targets: Partial<UserTargets>) => void;
  onSetMode: (mode: ChallengeMode) => void;
  onStartChallenge: (mode?: ChallengeMode, startDateKey?: string) => void;
  onBackupCreated: () => void;
  onImportBackup: (json: string) => { ok: boolean; message: string };
  onResetChallenge: (wipeProfile?: boolean) => Promise<void>;
  onNotify: (msg: string) => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  state,
  onUpdateProfile,
  onUpdateTargets,
  onSetMode,
  onStartChallenge,
  onBackupCreated,
  onImportBackup,
  onResetChallenge,
  onNotify,
}) => {
  const [name, setName] = useState(state.profile.name);
  const [heightCm, setHeightCm] = useState(String(state.profile.heightCm));
  const [startingWeightKg, setStartingWeightKg] = useState(String(state.profile.startingWeightKg));
  const [startDateKey, setStartDateKey] = useState(state.startDateKey ?? '');
  const [targets, setTargets] = useState(state.targets);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 512, 0.85);
      const id = generateId('avatar');
      await savePhoto(id, compressed);
      onUpdateProfile({ avatarPhotoId: id });
      onNotify('Profile photo updated.');
    } catch {
      onNotify('Could not upload photo.');
    }
    e.target.value = '';
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      name: name.trim() || 'Athlete',
      heightCm: Math.max(80, Number(heightCm) || 175),
      startingWeightKg: Math.max(25, Number(startingWeightKg) || 75),
    });
    if (startDateKey && startDateKey !== state.startDateKey) {
      onStartChallenge(state.mode, startDateKey);
    }
    onNotify('Profile settings saved.');
  };

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateTargets({
      dailyCalories: Math.max(800, Math.round(Number(targets.dailyCalories) || 2200)),
      proteinG: Math.max(20, Math.round(Number(targets.proteinG) || 160)),
      carbsG: Math.max(20, Math.round(Number(targets.carbsG) || 220)),
      fatG: Math.max(15, Math.round(Number(targets.fatG) || 70)),
      waterMl: Math.max(500, Math.round(Number(targets.waterMl) || 3000)),
      readingPages: Math.max(1, Math.round(Number(targets.readingPages) || 10)),
      studyHours: Math.max(0.5, Number(targets.studyHours) || 2),
      sleepHours: Math.max(4, Number(targets.sleepHours) || 7.5),
    });
    onNotify('Custom targets updated.');
  };

  const handleToggleNotifications = async () => {
    if (!state.profile.notificationsEnabled) {
      if ('Notification' in window) {
        const perm = await Notification.requestPermission();
        if (perm === 'granted') {
          onUpdateProfile({ notificationsEnabled: true });
          new Notification('75 HARD Reminders Enabled', {
            body: 'We will remind you to complete your daily protocol.',
          });
          onNotify('Notifications enabled.');
        } else {
          onNotify('Browser notification permission was denied.');
        }
      } else {
        onNotify('Notifications are not supported in this browser.');
      }
    } else {
      onUpdateProfile({ notificationsEnabled: false });
      onNotify('Notifications turned off.');
    }
  };

  const handleExportJson = () => {
    downloadTextFile(
      `75-hard-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(state, null, 2),
      'application/json'
    );
    onBackupCreated();
    onNotify('JSON backup downloaded.');
  };

  const handleExportCsv = () => {
    downloadTextFile(
      `75-hard-logs-${new Date().toISOString().slice(0, 10)}.csv`,
      buildCsvExport(state),
      'text/csv'
    );
    onNotify('CSV log export downloaded.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportBackup(String(reader.result ?? ''));
      onNotify(res.message);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F5F5F7]">
          Profile & Settings
        </h1>
        <p className="mt-1 text-sm text-[#9EA3AE]">
          Personal targets, challenge rules, offline backup, and app installation.
        </p>
      </div>

      {/* Athlete Card */}
      <section className="flex flex-col gap-5 rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-4">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-[#2A2A32] bg-[#0B0B0D]">
            <PhotoView
              photoId={state.profile.avatarPhotoId}
              fallbackSrc={MEDIA_ASSETS.defaultAvatar}
              alt={state.profile.name}
            />
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleAvatarUpload(e)}
            />
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              aria-label="Upload profile picture"
              className="absolute bottom-1 right-1 flex h-8 w-8 items-center justify-center rounded-lg bg-[#080808]/85 text-[#20C997] backdrop-blur-sm hover:bg-[#080808]"
            >
              <Camera className="h-4 w-4" />
            </button>
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-[#F5F5F7]">{state.profile.name}</h2>
            <p className="mt-0.5 text-xs text-[#9EA3AE]">
              {state.mode === 'original' ? 'Original 75 Hard' : 'Modified Challenge'} · Day {state.currentDay}
            </p>
            <p className="mt-1 font-mono-num text-xs text-[#6E737D]">
              {state.profile.heightCm} cm · Starting {state.profile.startingWeightKg} kg
            </p>
          </div>
        </div>
        <div className="sm:w-44">
          <PWAInstallButton />
        </div>
      </section>

      {/* Personal Profile Form */}
      <form onSubmit={handleSaveProfile} className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#F5F5F7]">Athlete Details</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs text-[#9EA3AE]">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3.5 text-sm text-[#F5F5F7]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#9EA3AE]">Challenge Start Date</label>
            <input
              type="date"
              value={startDateKey}
              onChange={(e) => setStartDateKey(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3.5 font-mono-num text-sm text-[#F5F5F7]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#9EA3AE]">Height (cm)</label>
            <input
              type="number"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3.5 font-mono-num text-sm text-[#F5F5F7]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#9EA3AE]">Starting Weight (kg)</label>
            <input
              type="number"
              step="0.1"
              value={startingWeightKg}
              onChange={(e) => setStartingWeightKg(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3.5 font-mono-num text-sm text-[#F5F5F7]"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs text-[#9EA3AE]">Challenge Mode</label>
          <div className="inline-flex rounded-xl border border-[#232329] bg-[#0B0B0D] p-1">
            <button
              type="button"
              onClick={() => onSetMode('original')}
              className={`min-h-[40px] rounded-lg px-4 text-xs font-semibold ${
                state.mode === 'original' ? 'bg-[#20C997] text-[#05140F]' : 'text-[#9EA3AE]'
              }`}
            >
              Original 75 Hard
            </button>
            <button
              type="button"
              onClick={() => onSetMode('modified')}
              className={`min-h-[40px] rounded-lg px-4 text-xs font-semibold ${
                state.mode === 'modified' ? 'bg-[#20C997] text-[#05140F]' : 'text-[#9EA3AE]'
              }`}
            >
              Modified
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#20C997] px-5 text-sm font-semibold text-[#05140F] hover:bg-[#1AB386]"
        >
          <Save className="h-4 w-4" /> Save Profile
        </button>
      </form>

      {/* Custom Targets */}
      <form onSubmit={handleSaveTargets} className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#F5F5F7]">Custom Daily Targets</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Calories (kcal)', key: 'dailyCalories' as const },
            { label: 'Protein (g)', key: 'proteinG' as const },
            { label: 'Carbs (g)', key: 'carbsG' as const },
            { label: 'Fat (g)', key: 'fatG' as const },
            { label: 'Water (ml)', key: 'waterMl' as const },
            { label: 'Reading (pages)', key: 'readingPages' as const },
            { label: 'Study (hours)', key: 'studyHours' as const },
            { label: 'Sleep (hours)', key: 'sleepHours' as const },
          ].map((field) => (
            <div key={field.key}>
              <label className="mb-1 block text-xs text-[#9EA3AE]">{field.label}</label>
              <input
                type="number"
                step={field.key === 'studyHours' || field.key === 'sleepHours' ? '0.5' : '1'}
                value={targets[field.key]}
                onChange={(e) => setTargets((prev) => ({ ...prev, [field.key]: Number(e.target.value) }))}
                className="min-h-[42px] w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3 font-mono-num text-sm text-[#F5F5F7]"
              />
            </div>
          ))}
        </div>
        <button
          type="submit"
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#2A2A32] bg-[#18181C] px-5 text-sm font-semibold text-[#F5F5F7] hover:border-[#20C997]/60"
        >
          Update Targets
        </button>
      </form>

      {/* Notifications & Local Data Backup */}
      <section className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#F5F5F7]">Reminders & Data Safety</h3>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#202026] bg-[#16161A] p-4">
          <div className="flex items-center gap-3">
            <Bell className="h-5 w-5 text-[#20C997]" />
            <div>
              <div className="text-sm font-semibold text-[#F5F5F7]">Daily Reminder Notifications</div>
              <div className="text-xs text-[#9EA3AE]">
                {state.profile.notificationsEnabled ? 'Enabled in this browser' : 'Disabled'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleToggleNotifications()}
            className="min-h-[40px] rounded-xl border border-[#2A2A32] bg-[#1F1F26] px-4 text-xs font-medium text-[#F5F5F7] hover:border-[#20C997]/60"
          >
            {state.profile.notificationsEnabled ? 'Disable' : 'Enable'}
          </button>
        </div>

        <p className="text-xs leading-relaxed text-[#9EA3AE]">
          All logs and progress photos are stored locally on this device (offline-first). Download periodic backups to preserve your history across devices.
          {state.lastBackupAt && ` Last backup: ${new Date(state.lastBackupAt).toLocaleString()}.`}
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#2A2A32] bg-[#18181C] px-4 text-xs font-semibold text-[#F5F5F7] hover:border-[#20C997]/60"
          >
            <Download className="h-4 w-4 text-[#20C997]" /> Backup JSON
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#2A2A32] bg-[#18181C] px-4 text-xs font-semibold text-[#F5F5F7] hover:border-[#20C997]/60"
          >
            <Download className="h-4 w-4 text-[#20C997]" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#2A2A32] bg-[#18181C] px-4 text-xs font-semibold text-[#F5F5F7] hover:border-[#20C997]/60"
          >
            <Upload className="h-4 w-4 text-[#20C997]" /> Restore Backup
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportFile}
          />
        </div>
      </section>

      {/* Danger Zone */}
      <section className="rounded-3xl border border-[#EF4444]/30 bg-[#181011] p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-red-100">Reset Challenge</h3>
            <p className="mt-0.5 text-xs text-red-200/75">
              Wipes all daily progress, workouts, runs, measurements, and stored photos back to Day 1.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#EF4444] px-5 text-xs font-semibold text-white hover:bg-[#DC2626] whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" /> Reset Challenge
          </button>
        </div>
      </section>

      <ConfirmModal
        open={showResetConfirm}
        title="Reset entire 75-day challenge?"
        description="This permanently clears all logged days, workouts, runs, meals, journal notes, and progress photos on this device. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Yes, Reset Everything"
        variant="danger"
        onConfirm={() => {
          void onResetChallenge(false).then(() => {
            onNotify('Challenge reset to Day 1.');
            setShowResetConfirm(false);
          });
        }}
        onCancel={() => setShowResetConfirm(false)}
      />
    </div>
  );
};
