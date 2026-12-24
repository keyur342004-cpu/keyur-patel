import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Plus,
  Ruler,
  Timer,
  Trash2,
  Trophy,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { BodyMeasurement, ChallengeState, FitnessSubTab, GymSet } from '../../types/app';
import { MEDIA_ASSETS } from '../../lib/constants';
import { compressImageFile, savePhoto } from '../../lib/photoDb';
import { formatPace, generateId, getTodayDateKey } from '../../lib/utils';
import { PhotoView } from '../ui/PhotoView';

interface FitnessScreenProps {
  state: ChallengeState;
  onAddGymWorkout: (entry: {
    dateKey: string;
    dayNumber: number;
    exercise: string;
    sets: GymSet[];
    notes?: string;
  }) => void;
  onDeleteGymWorkout: (id: string) => void;
  onAddRunningLog: (entry: {
    dateKey: string;
    dayNumber: number;
    distanceKm: number;
    durationMinutes: number;
    notes?: string;
  }) => void;
  onDeleteRunningLog: (id: string) => void;
  onAddMeasurement: (entry: Omit<BodyMeasurement, 'id'>) => void;
  onDeleteMeasurement: (id: string) => void;
  onNotify: (msg: string) => void;
}

const FITNESS_TABS: { id: FitnessSubTab; label: string }[] = [
  { id: 'gym', label: 'Gym' },
  { id: 'running', label: 'Running' },
  { id: 'body', label: 'Body' },
];

export const FitnessScreen: React.FC<FitnessScreenProps> = ({
  state,
  onAddGymWorkout,
  onDeleteGymWorkout,
  onAddRunningLog,
  onDeleteRunningLog,
  onAddMeasurement,
  onDeleteMeasurement,
  onNotify,
}) => {
  const [tab, setTab] = useState<FitnessSubTab>('gym');

  // Gym state
  const [exercise, setExercise] = useState('');
  const [sets, setSets] = useState<GymSet[]>([
    { reps: 8, weightKg: 60 },
    { reps: 8, weightKg: 60 },
  ]);
  const [gymNotes, setGymNotes] = useState('');

  // Running state
  const [distanceKm, setDistanceKm] = useState('');
  const [durationMin, setDurationMin] = useState('');
  const [runNotes, setRunNotes] = useState('');

  // Body measurement state
  const [weightKg, setWeightKg] = useState(String(state.profile.startingWeightKg));
  const [heightCm, setHeightCm] = useState(String(state.profile.heightCm));
  const [chestCm, setChestCm] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [armsCm, setArmsCm] = useState('');
  const [thighsCm, setThighsCm] = useState('');
  const [bodyPhotoId, setBodyPhotoId] = useState<string | undefined>(undefined);
  const bodyPhotoInputRef = useRef<HTMLInputElement | null>(null);

  // Strength PR map & previous performance
  const strengthPrs = useMemo(() => {
    const map = new Map<string, number>();
    state.gymLogs.forEach((log) => {
      const key = log.exercise.trim().toLowerCase();
      map.set(key, Math.max(map.get(key) ?? 0, log.bestWeightKg));
    });
    return map;
  }, [state.gymLogs]);

  const previousForExercise = useMemo(() => {
    const key = exercise.trim().toLowerCase();
    if (!key) return null;
    return state.gymLogs.find((l) => l.exercise.trim().toLowerCase() === key) ?? null;
  }, [exercise, state.gymLogs]);

  // Gym chart data (best lift per session)
  const gymChartData = useMemo(() => {
    return [...state.gymLogs]
      .sort((a, b) => a.loggedAt.localeCompare(b.loggedAt))
      .slice(-12)
      .map((l) => ({
        label: `D${l.dayNumber}`,
        weight: l.bestWeightKg,
        exercise: l.exercise,
      }));
  }, [state.gymLogs]);

  // Running stats & chart
  const bestPace = state.runningLogs.length
    ? Math.min(...state.runningLogs.map((r) => r.paceMinPerKm))
    : 0;
  const totalRunKm = state.runningLogs.reduce((s, r) => s + r.distanceKm, 0);
  const longestRunKm = state.runningLogs.length
    ? Math.max(...state.runningLogs.map((r) => r.distanceKm))
    : 0;
  const runChartData = useMemo(() => {
    return [...state.runningLogs]
      .sort((a, b) => a.loggedAt.localeCompare(b.loggedAt))
      .slice(-12)
      .map((r) => ({
        label: `D${r.dayNumber}`,
        distance: Number(r.distanceKm.toFixed(2)),
        pace: Number(r.paceMinPerKm.toFixed(2)),
      }));
  }, [state.runningLogs]);

  // Body chart
  const bodyChartData = useMemo(() => {
    return [...state.measurements]
      .sort((a, b) => a.dayNumber - b.dayNumber)
      .map((m) => ({
        label: `D${m.dayNumber}`,
        weight: m.weightKg,
        waist: m.waistCm ?? null,
      }));
  }, [state.measurements]);

  const handleLogGym = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exercise.trim()) return;
    const validSets = sets.filter((s) => s.reps > 0 && s.weightKg >= 0);
    if (validSets.length === 0) return;
    onAddGymWorkout({
      dateKey: getTodayDateKey(),
      dayNumber: state.currentDay,
      exercise: exercise.trim(),
      sets: validSets,
      notes: gymNotes.trim(),
    });
    const newBest = Math.max(...validSets.map((s) => s.weightKg));
    const prevBest = strengthPrs.get(exercise.trim().toLowerCase()) ?? 0;
    onNotify(newBest > prevBest && prevBest > 0 ? `New PR logged for ${exercise.trim()}: ${newBest} kg!` : 'Workout logged.');
    setExercise('');
    setGymNotes('');
  };

  const handleLogRun = (e: React.FormEvent) => {
    e.preventDefault();
    const d = Number(distanceKm);
    const t = Number(durationMin);
    if (!Number.isFinite(d) || d <= 0 || !Number.isFinite(t) || t <= 0) {
      onNotify('Enter valid distance and duration.');
      return;
    }
    onAddRunningLog({
      dateKey: getTodayDateKey(),
      dayNumber: state.currentDay,
      distanceKm: Number(d.toFixed(2)),
      durationMinutes: Number(t.toFixed(1)),
      notes: runNotes.trim(),
    });
    setDistanceKm('');
    setDurationMin('');
    setRunNotes('');
    onNotify('Run logged.');
  };

  const handleBodyPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      const id = generateId('body_photo');
      await savePhoto(id, dataUrl);
      setBodyPhotoId(id);
      onNotify('Body photo attached. Save entry to record.');
    } catch {
      onNotify('Could not load photo.');
    }
    e.target.value = '';
  };

  const handleSaveMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Number(weightKg);
    const h = Number(heightCm);
    if (!Number.isFinite(w) || w <= 0) {
      onNotify('Enter a valid weight.');
      return;
    }
    onAddMeasurement({
      dateKey: getTodayDateKey(),
      dayNumber: state.currentDay,
      weightKg: Number(w.toFixed(1)),
      heightCm: Number(h.toFixed(1)) || state.profile.heightCm,
      chestCm: chestCm ? Number(chestCm) : undefined,
      waistCm: waistCm ? Number(waistCm) : undefined,
      armsCm: armsCm ? Number(armsCm) : undefined,
      thighsCm: thighsCm ? Number(thighsCm) : undefined,
      photoId: bodyPhotoId,
    });
    setChestCm('');
    setWaistCm('');
    setArmsCm('');
    setThighsCm('');
    setBodyPhotoId(undefined);
    onNotify('Body measurements saved.');
  };

  const computedLivePace =
    Number(distanceKm) > 0 && Number(durationMin) > 0
      ? formatPace(Number(durationMin) / Number(distanceKm))
      : '—';

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#F5F5F7]">
            Fitness & Performance
          </h1>
          <p className="mt-1 text-sm text-[#9EA3AE]">
            Strength PRs, running pace, and body transformation metrics.
          </p>
        </div>

        <div className="inline-flex self-start rounded-xl border border-[#232329] bg-[#0B0B0D] p-1">
          {FITNESS_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[40px] rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === t.id ? 'bg-[#20C997] text-[#05140F]' : 'text-[#9EA3AE] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* GYM TAB */}
      {tab === 'gym' && (
        <div className="space-y-6">
          <div className="relative h-40 overflow-hidden rounded-3xl border border-[#232329] bg-[#121214] sm:h-48">
            <img
              src={MEDIA_ASSETS.fitnessGymBanner}
              alt="Barbell and cast-iron plates"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover opacity-60"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#080808]/95 via-[#080808]/65 to-transparent" />
            <div className="relative z-10 flex h-full flex-col justify-end p-6">
              <div className="text-xs text-[#20C997]">Strength Progression</div>
              <div className="mt-1 font-display text-2xl font-bold text-[#F5F5F7]">
                {state.gymLogs.length} Sessions Logged · {strengthPrs.size} Exercises Tracked
              </div>
            </div>
          </div>

          <form onSubmit={handleLogGym} className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#F5F5F7]">Log Strength Exercise</h2>
            <div>
              <input
                type="text"
                required
                value={exercise}
                onChange={(e) => setExercise(e.target.value)}
                placeholder="Exercise name (e.g., Bench Press, Squat, Deadlift)"
                className="min-h-[44px] w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3.5 text-sm text-[#F5F5F7] placeholder:text-[#5B606B] focus:border-[#20C997] focus:outline-none"
              />
              {previousForExercise && (
                <p className="mt-1.5 text-xs text-[#20C997]">
                  Last session (Day {previousForExercise.dayNumber}): Best {previousForExercise.bestWeightKg} kg ·{' '}
                  {previousForExercise.sets.length} sets · Volume {previousForExercise.bestVolume} kg
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="grid grid-cols-12 gap-2 text-[11px] text-[#6E737D] px-1">
                <span className="col-span-2">Set</span>
                <span className="col-span-4">Reps</span>
                <span className="col-span-4">Weight (kg)</span>
                <span className="col-span-2" />
              </div>
              {sets.map((s, idx) => (
                <div key={idx} className="grid grid-cols-12 items-center gap-2">
                  <span className="col-span-2 pl-2 font-mono-num text-xs text-[#9EA3AE]">{idx + 1}</span>
                  <input
                    type="number"
                    min={1}
                    value={s.reps}
                    onChange={(e) =>
                      setSets((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, reps: Number(e.target.value) } : item))
                      )
                    }
                    className="col-span-4 min-h-[42px] rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3 font-mono-num text-sm text-[#F5F5F7]"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={s.weightKg}
                    onChange={(e) =>
                      setSets((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, weightKg: Number(e.target.value) } : item))
                      )
                    }
                    className="col-span-4 min-h-[42px] rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3 font-mono-num text-sm text-[#F5F5F7]"
                  />
                  <button
                    type="button"
                    disabled={sets.length <= 1}
                    onClick={() => setSets((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-2 flex h-10 items-center justify-center rounded-xl text-[#6E737D] hover:text-[#EF4444] disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setSets((prev) => [...prev, { ...(prev[prev.length - 1] ?? { reps: 8, weightKg: 40 }) }])
                }
                className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-dashed border-[#2F2F39] px-3.5 text-xs font-medium text-[#C7CBD4] hover:border-[#20C997]/60"
              >
                <Plus className="h-3.5 w-3.5 text-[#20C997]" /> Add Set
              </button>
            </div>

            <input
              type="text"
              placeholder="Notes (optional)"
              value={gymNotes}
              onChange={(e) => setGymNotes(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3.5 text-sm text-[#F5F5F7] placeholder:text-[#5B606B]"
            />

            <button
              type="submit"
              className="min-h-[46px] w-full rounded-xl bg-[#20C997] text-sm font-semibold text-[#05140F] hover:bg-[#1AB386]"
            >
              Save Workout
            </button>
          </form>

          {/* Chart & PRs */}
          {gymChartData.length > 0 && (
            <div className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
              <h3 className="font-display text-base font-semibold text-[#F5F5F7]">Strength Trend (Top Weight)</h3>
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={gymChartData}>
                    <CartesianGrid stroke="#1E1E24" strokeDasharray="3 3" />
                    <XAxis dataKey="label" stroke="#6E737D" fontSize={11} />
                    <YAxis stroke="#6E737D" fontSize={11} unit="kg" />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#121214', border: '1px solid #2A2A32', borderRadius: 12 }}
                      labelStyle={{ color: '#9EA3AE' }}
                    />
                    <Line type="monotone" dataKey="weight" stroke="#20C997" strokeWidth={2.5} dot={{ r: 4, fill: '#20C997' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Workout History */}
          <div className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
            <h3 className="font-display text-lg font-semibold text-[#F5F5F7]">Workout History</h3>
            {state.gymLogs.length === 0 ? (
              <p className="mt-3 text-sm text-[#6E737D]">No workouts logged yet. Log your first lift above.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#1E1E24]">
                {state.gymLogs.map((log) => {
                  const isPr = log.bestWeightKg === strengthPrs.get(log.exercise.trim().toLowerCase());
                  return (
                    <li key={log.id} className="flex items-center justify-between gap-3 py-3.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#F5F5F7]">{log.exercise}</span>
                          {isPr && (
                            <span className="flex items-center gap-1 text-[11px] font-medium text-[#20C997]">
                              <Trophy className="h-3 w-3" /> PR
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 font-mono-num text-xs text-[#9EA3AE]">
                          Day {log.dayNumber} · {log.sets.map((s) => `${s.reps}×${s.weightKg}kg`).join(', ')}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteGymWorkout(log.id)}
                        aria-label="Delete workout"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#6E737D] hover:bg-[#EF4444]/15 hover:text-[#EF4444]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* RUNNING TAB */}
      {tab === 'running' && (
        <div className="space-y-6">
          <div className="relative h-40 overflow-hidden rounded-3xl border border-[#232329] bg-[#121214] sm:h-48">
            <img
              src={MEDIA_ASSETS.runningTrackBanner}
              alt="Athletic running track lanes in mist"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover opacity-65"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#080808]/95 via-[#080808]/65 to-transparent" />
            <div className="relative z-10 flex h-full flex-col justify-end p-6">
              <div className="text-xs text-[#20C997]">Running Performance</div>
              <div className="mt-1 font-display text-2xl font-bold text-[#F5F5F7]">
                {totalRunKm.toFixed(1)} km Total · Best Pace {bestPace > 0 ? formatPace(bestPace) : '—'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-2xl border border-[#222228] bg-[#121214] p-4">
              <div className="text-xs text-[#9EA3AE]">Total Distance</div>
              <div className="mt-1 font-mono-num text-xl font-bold text-[#F5F5F7]">{totalRunKm.toFixed(1)} km</div>
            </div>
            <div className="rounded-2xl border border-[#222228] bg-[#121214] p-4">
              <div className="text-xs text-[#9EA3AE]">Longest Run</div>
              <div className="mt-1 font-mono-num text-xl font-bold text-[#F5F5F7]">{longestRunKm.toFixed(1)} km</div>
            </div>
            <div className="rounded-2xl border border-[#222228] bg-[#121214] p-4">
              <div className="text-xs text-[#9EA3AE]">Best Pace</div>
              <div className="mt-1 font-mono-num text-xl font-bold text-[#20C997]">
                {bestPace > 0 ? formatPace(bestPace) : '—'}
              </div>
            </div>
          </div>

          <form onSubmit={handleLogRun} className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#F5F5F7]">Log Run</h2>
              <span className="flex items-center gap-1.5 font-mono-num text-xs text-[#20C997]">
                <Timer className="h-3.5 w-3.5" /> Pace: {computedLivePace}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                required
                step="0.01"
                min="0.1"
                placeholder="Distance (km)"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className="min-h-[44px] rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3.5 font-mono-num text-sm text-[#F5F5F7]"
              />
              <input
                type="number"
                required
                step="0.1"
                min="1"
                placeholder="Duration (min)"
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
                className="min-h-[44px] rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3.5 font-mono-num text-sm text-[#F5F5F7]"
              />
            </div>
            <input
              type="text"
              placeholder="Route or weather notes (optional)"
              value={runNotes}
              onChange={(e) => setRunNotes(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3.5 text-sm text-[#F5F5F7]"
            />
            <button
              type="submit"
              className="min-h-[46px] w-full rounded-xl bg-[#20C997] text-sm font-semibold text-[#05140F] hover:bg-[#1AB386]"
            >
              Save Run
            </button>
          </form>

          {runChartData.length > 0 && (
            <div className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
              <h3 className="font-display text-base font-semibold text-[#F5F5F7]">Distance History (km)</h3>
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={runChartData}>
                    <CartesianGrid stroke="#1E1E24" strokeDasharray="3 3" />
                    <XAxis dataKey="label" stroke="#6E737D" fontSize={11} />
                    <YAxis stroke="#6E737D" fontSize={11} unit="km" />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#121214', border: '1px solid #2A2A32', borderRadius: 12 }}
                    />
                    <Line type="monotone" dataKey="distance" stroke="#20C997" strokeWidth={2.5} dot={{ r: 4, fill: '#20C997' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
            <h3 className="font-display text-lg font-semibold text-[#F5F5F7]">Running History</h3>
            {state.runningLogs.length === 0 ? (
              <p className="mt-3 text-sm text-[#6E737D]">No runs logged yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#1E1E24]">
                {state.runningLogs.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-3.5">
                    <div>
                      <div className="font-mono-num text-sm font-semibold text-[#F5F5F7]">
                        {r.distanceKm.toFixed(2)} km · {r.durationMinutes.toFixed(0)} min
                      </div>
                      <div className="mt-0.5 font-mono-num text-xs text-[#9EA3AE]">
                        Day {r.dayNumber} · {formatPace(r.paceMinPerKm)}
                        {r.paceMinPerKm === bestPace ? ' · Personal Best' : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteRunningLog(r.id)}
                      aria-label="Delete run"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-[#6E737D] hover:bg-[#EF4444]/15 hover:text-[#EF4444]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* BODY TAB */}
      {tab === 'body' && (
        <div className="space-y-6">
          <form onSubmit={handleSaveMeasurement} className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Ruler className="h-4 w-4 text-[#20C997]" />
                <h2 className="font-display text-lg font-semibold text-[#F5F5F7]">Log Body Measurements</h2>
              </div>
              <span className="text-xs text-[#6E737D]">Day {state.currentDay}</span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-[#9EA3AE]">Weight (kg)</label>
                <input
                  type="number"
                  required
                  step="0.1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3 font-mono-num text-sm text-[#F5F5F7]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#9EA3AE]">Height (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3 font-mono-num text-sm text-[#F5F5F7]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#9EA3AE]">Chest (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Optional"
                  value={chestCm}
                  onChange={(e) => setChestCm(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3 font-mono-num text-sm text-[#F5F5F7]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#9EA3AE]">Waist (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Optional"
                  value={waistCm}
                  onChange={(e) => setWaistCm(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3 font-mono-num text-sm text-[#F5F5F7]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#9EA3AE]">Arms (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Optional"
                  value={armsCm}
                  onChange={(e) => setArmsCm(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3 font-mono-num text-sm text-[#F5F5F7]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#9EA3AE]">Thighs (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Optional"
                  value={thighsCm}
                  onChange={(e) => setThighsCm(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3 font-mono-num text-sm text-[#F5F5F7]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={bodyPhotoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleBodyPhoto(e)}
              />
              <button
                type="button"
                onClick={() => bodyPhotoInputRef.current?.click()}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#2A2A32] bg-[#18181C] px-4 text-xs font-medium text-[#E5E7EB] hover:border-[#20C997]/60"
              >
                <Camera className="h-4 w-4 text-[#20C997]" />
                {bodyPhotoId ? 'Replace Body Photo' : 'Attach Body Photo'}
              </button>
              {bodyPhotoId && (
                <div className="h-11 w-11 overflow-hidden rounded-lg border border-[#20C997]/40">
                  <PhotoView photoId={bodyPhotoId} alt="Preview" />
                </div>
              )}
            </div>

            <button
              type="submit"
              className="min-h-[46px] w-full rounded-xl bg-[#20C997] text-sm font-semibold text-[#05140F] hover:bg-[#1AB386]"
            >
              Save Measurements
            </button>
          </form>

          {bodyChartData.length > 0 && (
            <div className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
              <h3 className="font-display text-base font-semibold text-[#F5F5F7]">Weight Trend (kg)</h3>
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={bodyChartData}>
                    <CartesianGrid stroke="#1E1E24" strokeDasharray="3 3" />
                    <XAxis dataKey="label" stroke="#6E737D" fontSize={11} />
                    <YAxis stroke="#6E737D" fontSize={11} unit="kg" domain={['auto', 'auto']} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#121214', border: '1px solid #2A2A32', borderRadius: 12 }}
                    />
                    <Line type="monotone" dataKey="weight" stroke="#20C997" strokeWidth={2.5} dot={{ r: 4, fill: '#20C997' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
            <h3 className="font-display text-lg font-semibold text-[#F5F5F7]">Measurement History & Photos</h3>
            {state.measurements.length === 0 ? (
              <p className="mt-3 text-sm text-[#6E737D]">No body measurements logged yet.</p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[...state.measurements].reverse().map((m) => (
                  <div
                    key={m.id}
                    className="flex gap-3.5 rounded-2xl border border-[#202026] bg-[#16161A] p-3.5"
                  >
                    {m.photoId && (
                      <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-[#0B0B0D]">
                        <PhotoView photoId={m.photoId} alt={`Day ${m.dayNumber} check-in`} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-mono-num text-sm font-semibold text-[#F5F5F7]">
                            {m.weightKg.toFixed(1)} kg
                          </div>
                          <div className="text-[11px] text-[#9EA3AE]">
                            Day {m.dayNumber} · {m.dateKey}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteMeasurement(m.id)}
                          aria-label="Delete measurement"
                          className="text-[#6E737D] hover:text-[#EF4444]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 font-mono-num text-[11px] text-[#9EA3AE]">
                        {m.chestCm && <span>Chest {m.chestCm}</span>}
                        {m.waistCm && <span>Waist {m.waistCm}</span>}
                        {m.armsCm && <span>Arms {m.armsCm}</span>}
                        {m.thighsCm && <span>Thighs {m.thighsCm}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
