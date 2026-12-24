import React, { useMemo, useState } from 'react';
import { FileDown } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ChallengeState } from '../../types/app';
import { MILESTONE_DAYS } from '../../lib/constants';
import { generateTransformationPdf } from '../../lib/pdfReport';
import {
  formatPace,
  getCompletedDaysCount,
  getDayCompletionStats,
} from '../../lib/utils';
import { ExecutionMap } from '../shared/ExecutionMap';
import { PhotoView } from '../ui/PhotoView';

interface AnalyticsScreenProps {
  state: ChallengeState;
  onNotify: (msg: string) => void;
}

export const AnalyticsScreen: React.FC<AnalyticsScreenProps> = ({ state, onNotify }) => {
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const dayList = useMemo(
    () => Object.values(state.days).sort((a, b) => a.dayNumber - b.dayNumber),
    [state.days]
  );

  // Daily completion series
  const completionData = useMemo(
    () =>
      dayList.map((d) => ({
        day: `D${d.dayNumber}`,
        rate: getDayCompletionStats(state, d).percent,
        pages: d.readingEntries.reduce((s, r) => s + r.pagesRead, 0),
        study: Number(d.studyHours.toFixed(1)),
        sleep: d.recovery?.sleepHours ?? null,
      })),
    [dayList, state]
  );

  // Weekly consistency (Weeks 1..11)
  const weeklyData = useMemo(() => {
    const weeks = Array.from({ length: 11 }, (_, i) => ({
      week: `W${i + 1}`,
      completed: 0,
      possible: i === 10 ? 5 : 7,
    }));
    dayList.forEach((d) => {
      const idx = Math.min(10, Math.floor((d.dayNumber - 1) / 7));
      if (d.status === 'completed') weeks[idx].completed += 1;
    });
    return weeks
      .filter((_, idx) => idx <= Math.floor((state.currentDay - 1) / 7) || weeks[idx].completed > 0)
      .map((w) => ({
        week: w.week,
        consistency: Math.round((w.completed / w.possible) * 100),
      }));
  }, [dayList, state.currentDay]);

  // Weight & measurement series
  const measurementData = useMemo(
    () =>
      [...state.measurements]
        .sort((a, b) => a.dayNumber - b.dayNumber)
        .map((m) => ({
          day: `D${m.dayNumber}`,
          weight: m.weightKg,
          waist: m.waistCm ?? null,
          chest: m.chestCm ?? null,
        })),
    [state.measurements]
  );

  // Strength & running series
  const strengthData = useMemo(
    () =>
      [...state.gymLogs]
        .sort((a, b) => a.loggedAt.localeCompare(b.loggedAt))
        .slice(-15)
        .map((g) => ({
          day: `D${g.dayNumber}`,
          weight: g.bestWeightKg,
        })),
    [state.gymLogs]
  );

  const runningData = useMemo(
    () =>
      [...state.runningLogs]
        .sort((a, b) => a.loggedAt.localeCompare(b.loggedAt))
        .slice(-15)
        .map((r) => ({
          day: `D${r.dayNumber}`,
          distance: r.distanceKm,
          pace: Number(r.paceMinPerKm.toFixed(2)),
        })),
    [state.runningLogs]
  );

  // Milestone comparisons: Day 1, 15, 30, 45, 60, 75
  const milestoneRows = useMemo(() => {
    return MILESTONE_DAYS.map((mDay) => {
      const log = state.days[mDay];
      const meas = state.measurements.find((m) => m.dayNumber === mDay);
      const runs = state.runningLogs.filter((r) => r.dayNumber <= mDay);
      const bestPace = runs.length ? Math.min(...runs.map((r) => r.paceMinPerKm)) : null;
      const pagesCum = dayList
        .filter((d) => d.dayNumber <= mDay)
        .reduce((s, d) => s + d.readingEntries.reduce((rs, r) => rs + r.pagesRead, 0), 0);
      const studyCum = dayList
        .filter((d) => d.dayNumber <= mDay)
        .reduce((s, d) => s + d.studyHours, 0);
      return {
        day: mDay,
        logged: !!log || !!meas,
        completion: log ? `${getDayCompletionStats(state, log).percent}%` : '—',
        weight: meas ? `${meas.weightKg.toFixed(1)} kg` : '—',
        waist: meas?.waistCm ? `${meas.waistCm.toFixed(1)} cm` : '—',
        bestPace: bestPace ? formatPace(bestPace) : '—',
        pagesCum: pagesCum > 0 ? `${pagesCum} pgs` : '—',
        studyCum: studyCum > 0 ? `${studyCum.toFixed(1)}h` : '—',
      };
    });
  }, [state, dayList]);

  // Final report summary
  const completedDays = getCompletedDaysCount(state);
  const totalPages = dayList.reduce((s, d) => s + d.readingEntries.reduce((rs, r) => rs + r.pagesRead, 0), 0);
  const totalStudy = dayList.reduce((s, d) => s + d.studyHours, 0);
  const totalDistance = state.runningLogs.reduce((s, r) => s + r.distanceKm, 0);
  const sortedMeas = [...state.measurements].sort((a, b) => a.dayNumber - b.dayNumber);
  const startW = sortedMeas[0]?.weightKg ?? state.profile.startingWeightKg;
  const endW = sortedMeas[sortedMeas.length - 1]?.weightKg ?? startW;

  const photoRecords = [
    ...sortedMeas.filter((m) => m.photoId).map((m) => ({ day: m.dayNumber, id: m.photoId! })),
    ...dayList.filter((d) => d.progressPhotoId).map((d) => ({ day: d.dayNumber, id: d.progressPhotoId! })),
  ].sort((a, b) => a.day - b.day);
  const beforePhoto = photoRecords[0];
  const afterPhoto = photoRecords.length > 1 ? photoRecords[photoRecords.length - 1] : undefined;

  const handleDownloadPdf = async () => {
    setGeneratingPdf(true);
    try {
      await generateTransformationPdf(state);
      onNotify('Transformation PDF report downloaded.');
    } catch {
      onNotify('Could not generate PDF report.');
    } finally {
      setGeneratingPdf(false);
    }
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#F5F5F7]">
            Analytics & Reports
          </h1>
          <p className="mt-1 text-sm text-[#9EA3AE]">
            Real data trends computed directly from your logged days.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleDownloadPdf()}
          disabled={generatingPdf}
          className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#20C997] px-5 text-sm font-semibold text-[#05140F] transition-colors hover:bg-[#1AB386] disabled:opacity-60 whitespace-nowrap"
        >
          <FileDown className="h-4 w-4" />
          {generatingPdf ? 'Generating PDF...' : 'Download PDF Report'}
        </button>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Daily Completion Rate */}
        <section className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-[#F5F5F7]">Daily Completion Rate (%)</h2>
          {completionData.length === 0 ? (
            <EmptyChartState text="Start logging daily tasks to plot your completion rate." />
          ) : (
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={completionData}>
                  <defs>
                    <linearGradient id="emeraldFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#20C997" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#20C997" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1E1E24" strokeDasharray="3 3" />
                  <XAxis dataKey="day" stroke="#6E737D" fontSize={11} />
                  <YAxis stroke="#6E737D" fontSize={11} domain={[0, 100]} unit="%" />
                  <Tooltip contentStyle={{ backgroundColor: '#121214', border: '1px solid #2A2A32', borderRadius: 12 }} />
                  <Area type="monotone" dataKey="rate" stroke="#20C997" fill="url(#emeraldFill)" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Weekly Consistency */}
        <section className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-[#F5F5F7]">Weekly Consistency (%)</h2>
          {weeklyData.length === 0 ? (
            <EmptyChartState text="Complete days to track weekly consistency." />
          ) : (
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
                  <CartesianGrid stroke="#1E1E24" strokeDasharray="3 3" />
                  <XAxis dataKey="week" stroke="#6E737D" fontSize={11} />
                  <YAxis stroke="#6E737D" fontSize={11} domain={[0, 100]} unit="%" />
                  <Tooltip contentStyle={{ backgroundColor: '#121214', border: '1px solid #2A2A32', borderRadius: 12 }} />
                  <Bar dataKey="consistency" fill="#20C997" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Weight & Body Measurements */}
        <section className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-[#F5F5F7]">Weight & Waist Trend</h2>
          {measurementData.length === 0 ? (
            <EmptyChartState text="Add body measurements in Fitness → Body." />
          ) : (
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={measurementData}>
                  <CartesianGrid stroke="#1E1E24" strokeDasharray="3 3" />
                  <XAxis dataKey="day" stroke="#6E737D" fontSize={11} />
                  <YAxis stroke="#6E737D" fontSize={11} domain={['auto', 'auto']} />
                  <Tooltip contentStyle={{ backgroundColor: '#121214', border: '1px solid #2A2A32', borderRadius: 12 }} />
                  <Line type="monotone" dataKey="weight" name="Weight (kg)" stroke="#20C997" strokeWidth={2.5} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="waist" name="Waist (cm)" stroke="#9EA3AE" strokeWidth={2} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Strength & Running */}
        <section className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-[#F5F5F7]">
            {strengthData.length >= runningData.length ? 'Strength Progression (kg)' : 'Running Distance (km)'}
          </h2>
          {strengthData.length === 0 && runningData.length === 0 ? (
            <EmptyChartState text="Log workouts or runs in the Fitness tab." />
          ) : strengthData.length >= runningData.length ? (
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={strengthData}>
                  <CartesianGrid stroke="#1E1E24" strokeDasharray="3 3" />
                  <XAxis dataKey="day" stroke="#6E737D" fontSize={11} />
                  <YAxis stroke="#6E737D" fontSize={11} unit="kg" />
                  <Tooltip contentStyle={{ backgroundColor: '#121214', border: '1px solid #2A2A32', borderRadius: 12 }} />
                  <Line type="monotone" dataKey="weight" stroke="#20C997" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={runningData}>
                  <CartesianGrid stroke="#1E1E24" strokeDasharray="3 3" />
                  <XAxis dataKey="day" stroke="#6E737D" fontSize={11} />
                  <YAxis stroke="#6E737D" fontSize={11} unit="km" />
                  <Tooltip contentStyle={{ backgroundColor: '#121214', border: '1px solid #2A2A32', borderRadius: 12 }} />
                  <Line type="monotone" dataKey="distance" stroke="#20C997" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Reading & Study Hours */}
        <section className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-[#F5F5F7]">Reading & Study Output</h2>
          {completionData.length === 0 ? (
            <EmptyChartState text="Log reading pages or focus timer blocks." />
          ) : (
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={completionData}>
                  <CartesianGrid stroke="#1E1E24" strokeDasharray="3 3" />
                  <XAxis dataKey="day" stroke="#6E737D" fontSize={11} />
                  <YAxis stroke="#6E737D" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#121214', border: '1px solid #2A2A32', borderRadius: 12 }} />
                  <Bar dataKey="pages" name="Pages Read" fill="#20C997" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="study" name="Study (hrs)" fill="#3F4450" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Sleep Trends */}
        <section className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-[#F5F5F7]">Sleep Trend (hrs)</h2>
          {completionData.every((d) => d.sleep === null) ? (
            <EmptyChartState text="Log recovery check-ins to track sleep duration." />
          ) : (
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={completionData}>
                  <CartesianGrid stroke="#1E1E24" strokeDasharray="3 3" />
                  <XAxis dataKey="day" stroke="#6E737D" fontSize={11} />
                  <YAxis stroke="#6E737D" fontSize={11} domain={[0, 12]} unit="h" />
                  <Tooltip contentStyle={{ backgroundColor: '#121214', border: '1px solid #2A2A32', borderRadius: 12 }} />
                  <Line type="monotone" dataKey="sleep" name="Sleep (hrs)" stroke="#20C997" strokeWidth={2.5} connectNulls dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Milestone Comparison Table */}
      <section className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-[#F5F5F7]">
          Checkpoint Comparison
        </h2>
        <p className="mt-0.5 text-xs text-[#9EA3AE]">
          Day 1 vs Day 15 vs Day 30 vs Day 45 vs Day 60 vs Day 75
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#222228] text-xs text-[#6E737D]">
                <th className="pb-3 font-medium">Checkpoint</th>
                <th className="pb-3 font-medium">Completion</th>
                <th className="pb-3 font-medium">Weight</th>
                <th className="pb-3 font-medium">Waist</th>
                <th className="pb-3 font-medium">Best Pace</th>
                <th className="pb-3 font-medium">Reading Total</th>
                <th className="pb-3 font-medium">Study Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1C22] font-mono-num">
              {milestoneRows.map((row) => (
                <tr key={row.day} className="text-[#E5E7EB]">
                  <td className="py-3 font-semibold text-[#F5F5F7]">Day {row.day}</td>
                  <td className="py-3">{row.completion}</td>
                  <td className="py-3">{row.weight}</td>
                  <td className="py-3">{row.waist}</td>
                  <td className="py-3">{row.bestPace}</td>
                  <td className="py-3">{row.pagesCum}</td>
                  <td className="py-3">{row.studyCum}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Final Transformation Report Preview */}
      <section className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F5F5F7]">
              Transformation Report Snapshot
            </h2>
            <p className="mt-0.5 text-xs text-[#9EA3AE]">
              Live summary included in your downloadable PDF report.
            </p>
          </div>
          <span className="font-mono-num text-xs text-[#20C997]">
            {completedDays}/75 days ({Math.round((completedDays / 75) * 100)}%)
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl bg-[#18181C] p-4">
            <div className="text-xs text-[#9EA3AE]">Weight Delta</div>
            <div className="mt-1 font-mono-num text-lg font-bold text-[#F5F5F7]">
              {endW - startW >= 0 ? '+' : ''}
              {(endW - startW).toFixed(1)} kg
            </div>
          </div>
          <div className="rounded-2xl bg-[#18181C] p-4">
            <div className="text-xs text-[#9EA3AE]">Pages Completed</div>
            <div className="mt-1 font-mono-num text-lg font-bold text-[#F5F5F7]">{totalPages}</div>
          </div>
          <div className="rounded-2xl bg-[#18181C] p-4">
            <div className="text-xs text-[#9EA3AE]">Study Hours</div>
            <div className="mt-1 font-mono-num text-lg font-bold text-[#F5F5F7]">{totalStudy.toFixed(1)}h</div>
          </div>
          <div className="rounded-2xl bg-[#18181C] p-4">
            <div className="text-xs text-[#9EA3AE]">Total Run</div>
            <div className="mt-1 font-mono-num text-lg font-bold text-[#F5F5F7]">{totalDistance.toFixed(1)} km</div>
          </div>
        </div>

        {beforePhoto && (
          <div className="mt-5 grid grid-cols-2 gap-4 max-w-md">
            <div>
              <div className="aspect-[3/4] overflow-hidden rounded-2xl border border-[#232329] bg-[#0B0B0D]">
                <PhotoView photoId={beforePhoto.id} alt={`Before Day ${beforePhoto.day}`} />
              </div>
              <div className="mt-1.5 text-xs text-[#9EA3AE]">Before · Day {beforePhoto.day}</div>
            </div>
            {afterPhoto && (
              <div>
                <div className="aspect-[3/4] overflow-hidden rounded-2xl border border-[#232329] bg-[#0B0B0D]">
                  <PhotoView photoId={afterPhoto.id} alt={`After Day ${afterPhoto.day}`} />
                </div>
                <div className="mt-1.5 text-xs text-[#9EA3AE]">Latest · Day {afterPhoto.day}</div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Full Execution Map */}
      <ExecutionMap state={state} />
    </div>
  );
};

const EmptyChartState: React.FC<{ text: string }> = ({ text }) => (
  <div className="mt-4 flex h-48 items-center justify-center rounded-2xl border border-dashed border-[#24242C] bg-[#0E0E11] px-4 text-center text-xs text-[#6E737D]">
    {text}
  </div>
);
