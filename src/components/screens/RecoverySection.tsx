import React, { useEffect, useState } from 'react';
import { AlertTriangle, Moon } from 'lucide-react';
import type { ChallengeState, RecoveryEntry } from '../../types/app';
import { analyzeRecoveryWarnings } from '../../lib/utils';

interface RecoverySectionProps {
  state: ChallengeState;
  onUpdateRecovery: (dayNumber: number, recovery: Omit<RecoveryEntry, 'updatedAt'>) => void;
  onNotify: (msg: string) => void;
}

export const RecoverySection: React.FC<RecoverySectionProps> = ({
  state,
  onUpdateRecovery,
  onNotify,
}) => {
  const existing = state.days[state.currentDay]?.recovery;
  const [sleepHours, setSleepHours] = useState(String(existing?.sleepHours ?? 7.5));
  const [sleepQuality, setSleepQuality] = useState(existing?.sleepQuality ?? 4);
  const [soreness, setSoreness] = useState(existing?.soreness ?? 2);
  const [energy, setEnergy] = useState(existing?.energy ?? 4);
  const [mood, setMood] = useState(existing?.mood ?? 4);
  const [painFlag, setPainFlag] = useState(existing?.painFlag ?? false);
  const [notes, setNotes] = useState(existing?.notes ?? '');

  useEffect(() => {
    setSleepHours(String(existing?.sleepHours ?? 7.5));
    setSleepQuality(existing?.sleepQuality ?? 4);
    setSoreness(existing?.soreness ?? 2);
    setEnergy(existing?.energy ?? 4);
    setMood(existing?.mood ?? 4);
    setPainFlag(existing?.painFlag ?? false);
    setNotes(existing?.notes ?? '');
  }, [state.currentDay, existing?.updatedAt]);

  const warnings = analyzeRecoveryWarnings(state);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const hours = Math.max(0, Math.min(24, Number(sleepHours) || 0));
    onUpdateRecovery(state.currentDay, {
      sleepHours: Number(hours.toFixed(1)),
      sleepQuality,
      soreness,
      energy,
      mood,
      painFlag,
      notes: notes.trim(),
    });
    onNotify('Recovery log saved.');
  };

  const renderRating = (
    label: string,
    hint: string,
    value: number,
    onChange: (n: number) => void
  ) => (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-xs font-medium text-[#E5E7EB]">{label}</span>
        <span className="text-[11px] text-[#6E737D]">{hint}</span>
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`min-h-[42px] rounded-xl font-mono-num text-sm font-medium transition-colors ${
              value === n ? 'bg-[#20C997] text-[#05140F] font-semibold' : 'bg-[#18181C] text-[#9EA3AE] hover:text-white'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {warnings.length > 0 && (
        <div className="space-y-3">
          {warnings.map((w, i) => (
            <div
              key={i}
              className={`flex items-start gap-3 rounded-2xl border p-4 ${
                w.severity === 'critical'
                  ? 'border-[#EF4444]/40 bg-[#EF4444]/10 text-red-100'
                  : 'border-amber-500/35 bg-amber-500/10 text-amber-100'
              }`}
            >
              <AlertTriangle
                className={`mt-0.5 h-5 w-5 shrink-0 ${
                  w.severity === 'critical' ? 'text-[#EF4444]' : 'text-amber-400'
                }`}
              />
              <div>
                <div className="text-sm font-semibold">{w.title}</div>
                <p className="mt-0.5 text-xs leading-relaxed opacity-85">{w.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#9EA3AE]">
              <Moon className="h-4 w-4 text-[#20C997]" /> Recovery Check-In
            </div>
            <h2 className="mt-1 font-display text-xl font-bold text-[#F5F5F7]">
              Day {state.currentDay} Readiness
            </h2>
          </div>
          <div className="text-right text-xs text-[#6E737D]">
            Target: {state.targets.sleepHours}h sleep
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#E5E7EB]">
            Sleep Duration (hours)
          </label>
          <input
            type="number"
            step="0.5"
            min="0"
            max="18"
            value={sleepHours}
            onChange={(e) => setSleepHours(e.target.value)}
            className="min-h-[46px] w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-4 font-mono-num text-base font-semibold text-[#F5F5F7] focus:border-[#20C997] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {renderRating('Sleep Quality', '1 poor · 5 restful', sleepQuality, setSleepQuality)}
          {renderRating('Muscle Soreness', '1 fresh · 5 severe', soreness, setSoreness)}
          {renderRating('Energy Level', '1 drained · 5 peak', energy, setEnergy)}
          {renderRating('Mood', '1 low · 5 strong', mood, setMood)}
        </div>

        <label className="flex min-h-[48px] cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#2A2A32] bg-[#18181C] px-4 py-3">
          <div>
            <div className="text-sm font-medium text-[#F5F5F7]">Joint or injury pain present</div>
            <div className="text-xs text-[#9EA3AE]">Flags a recovery warning to avoid worsening strain</div>
          </div>
          <input
            type="checkbox"
            checked={painFlag}
            onChange={(e) => setPainFlag(e.target.checked)}
            className="h-5 w-5 accent-[#EF4444]"
          />
        </label>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#E5E7EB]">Recovery Notes</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Stretching, mobility, foam rolling, or fatigue observations..."
            className="w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] p-3.5 text-sm text-[#F5F5F7] placeholder:text-[#5B606B] focus:border-[#20C997] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="min-h-[48px] w-full rounded-xl bg-[#20C997] text-sm font-semibold text-[#05140F] hover:bg-[#1AB386]"
        >
          Save Recovery Check-In
        </button>
      </form>
    </div>
  );
};
