import React, { useEffect, useState } from 'react';
import { BookOpen, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import type { ChallengeState, JournalEntry, ReadingEntry } from '../../types/app';

interface MindSectionProps {
  state: ChallengeState;
  onAddReading: (dayNumber: number, entry: Omit<ReadingEntry, 'id' | 'loggedAt'>) => void;
  onAddFocusSession: (dayNumber: number, label: string, durationMinutes: number) => void;
  onUpdateJournal: (dayNumber: number, journal: Omit<JournalEntry, 'updatedAt'>) => void;
  onNotify: (msg: string) => void;
}

const TIMER_PRESETS = [15, 25, 45, 60];

export const MindSection: React.FC<MindSectionProps> = ({
  state,
  onAddReading,
  onAddFocusSession,
  onUpdateJournal,
  onNotify,
}) => {
  const currentLog = state.days[state.currentDay];

  // Reading form state
  const [bookName, setBookName] = useState(state.activeBook || '');
  const [pagesRead, setPagesRead] = useState('10');
  const [readNotes, setReadNotes] = useState('');
  const [keyLesson, setKeyLesson] = useState('');

  // Focus timer state
  const [presetMinutes, setPresetMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [focusLabel, setFocusLabel] = useState('Deep work block');

  // Journal state
  const [achievement, setAchievement] = useState(currentLog?.journal?.achievement ?? '');
  const [mistake, setMistake] = useState(currentLog?.journal?.mistake ?? '');
  const [learned, setLearned] = useState(currentLog?.journal?.learned ?? '');
  const [tomorrowPriority, setTomorrowPriority] = useState(currentLog?.journal?.tomorrowPriority ?? '');
  const [mood, setMood] = useState(currentLog?.journal?.mood ?? 4);
  const [energy, setEnergy] = useState(currentLog?.journal?.energy ?? 4);

  useEffect(() => {
    setAchievement(currentLog?.journal?.achievement ?? '');
    setMistake(currentLog?.journal?.mistake ?? '');
    setLearned(currentLog?.journal?.learned ?? '');
    setTomorrowPriority(currentLog?.journal?.tomorrowPriority ?? '');
    setMood(currentLog?.journal?.mood ?? 4);
    setEnergy(currentLog?.journal?.energy ?? 4);
  }, [state.currentDay, currentLog?.journal?.updatedAt]);

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          onAddFocusSession(state.currentDay, focusLabel, presetMinutes);
          onNotify(`Logged ${presetMinutes} min distraction-free session.`);
          return presetMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, presetMinutes, focusLabel, onAddFocusSession, state.currentDay, onNotify]);

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsDisplay = String(secondsLeft % 60).padStart(2, '0');

  const pagesToday = currentLog?.readingEntries.reduce((s, r) => s + r.pagesRead, 0) ?? 0;
  const readingHistory = Object.values(state.days)
    .flatMap((d) => d.readingEntries.map((r) => ({ ...r, dayNumber: d.dayNumber })))
    .sort((a, b) => b.loggedAt.localeCompare(a.loggedAt))
    .slice(0, 8);

  const handleLogReading = (e: React.FormEvent) => {
    e.preventDefault();
    const pages = Math.max(1, Math.round(Number(pagesRead) || 0));
    if (!bookName.trim()) {
      onNotify('Please enter a book name.');
      return;
    }
    onAddReading(state.currentDay, {
      bookName: bookName.trim(),
      pagesRead: pages,
      notes: readNotes.trim(),
      keyLesson: keyLesson.trim(),
    });
    setReadNotes('');
    setKeyLesson('');
    onNotify(`Logged ${pages} pages of ${bookName.trim()}.`);
  };

  const handleSaveJournal = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateJournal(state.currentDay, {
      achievement: achievement.trim(),
      mistake: mistake.trim(),
      learned: learned.trim(),
      tomorrowPriority: tomorrowPriority.trim(),
      mood,
      energy,
    });
    onNotify(`Day ${state.currentDay} journal saved.`);
  };

  return (
    <div className="space-y-6">
      {/* Productivity Focus Timer */}
      <section className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#9EA3AE]">
              <Timer className="h-4 w-4 text-[#20C997]" /> Deep Work & Study Timer
            </div>
            <p className="mt-0.5 text-xs text-[#6E737D]">
              Today: {(currentLog?.studyHours ?? 0).toFixed(1)}h / {state.targets.studyHours}h target ·{' '}
              {currentLog?.distractionFreeMinutes ?? 0} min distraction-free
            </p>
          </div>
          <div className="flex gap-1.5">
            {TIMER_PRESETS.map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setPresetMinutes(min);
                  setSecondsLeft(min * 60);
                }}
                className={`min-h-[36px] rounded-lg px-2.5 font-mono-num text-xs font-medium transition-colors ${
                  presetMinutes === min
                    ? 'bg-[#20C997] text-[#05140F] font-semibold'
                    : 'bg-[#18181C] text-[#9EA3AE] hover:text-white'
                }`}
              >
                {min}m
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center">
          <div className="font-mono-num text-5xl font-bold tracking-tight text-[#F5F5F7] sm:text-6xl">
            {minsDisplay}:{secsDisplay}
          </div>
          <input
            type="text"
            value={focusLabel}
            onChange={(e) => setFocusLabel(e.target.value)}
            placeholder="Session focus (e.g., Study algorithms)"
            className="mt-4 min-h-[42px] w-full max-w-sm rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3.5 text-center text-sm text-[#F5F5F7] placeholder:text-[#5B606B] focus:border-[#20C997] focus:outline-none"
          />
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              className="flex min-h-[46px] items-center gap-2 rounded-xl bg-[#20C997] px-6 text-sm font-semibold text-[#05140F] hover:bg-[#1AB386]"
            >
              {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
              {isRunning ? 'Pause' : 'Start Focus'}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRunning(false);
                setSecondsLeft(presetMinutes * 60);
              }}
              aria-label="Reset timer"
              className="flex min-h-[46px] items-center gap-1.5 rounded-xl border border-[#2A2A32] bg-[#18181C] px-4 text-sm font-medium text-[#E5E7EB] hover:bg-[#222228]"
            >
              <RotateCcw className="h-4 w-4" /> Reset
            </button>
            <button
              type="button"
              onClick={() => {
                const elapsedMin = Math.max(1, Math.round((presetMinutes * 60 - secondsLeft) / 60) || presetMinutes);
                setIsRunning(false);
                setSecondsLeft(presetMinutes * 60);
                onAddFocusSession(state.currentDay, focusLabel, elapsedMin);
                onNotify(`Logged ${elapsedMin} min study session.`);
              }}
              className="min-h-[46px] rounded-xl border border-[#2A2A32] bg-[#18181C] px-4 text-sm font-medium text-[#20C997] hover:border-[#20C997]/60"
            >
              Log Session
            </button>
          </div>
        </div>
      </section>

      {/* Reading Tracker */}
      <section className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#9EA3AE]">
              <BookOpen className="h-4 w-4 text-[#20C997]" /> Reading Log
            </div>
            <h3 className="mt-1 font-display text-lg font-semibold text-[#F5F5F7]">
              {pagesToday} / {state.targets.readingPages} pages today
            </h3>
          </div>
        </div>

        <form onSubmit={handleLogReading} className="mt-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Book title"
              value={bookName}
              onChange={(e) => setBookName(e.target.value)}
              className="sm:col-span-2 min-h-[44px] rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3.5 text-sm text-[#F5F5F7] placeholder:text-[#5B606B] focus:border-[#20C997] focus:outline-none"
            />
            <input
              type="number"
              required
              min={1}
              placeholder="Pages"
              value={pagesRead}
              onChange={(e) => setPagesRead(e.target.value)}
              className="min-h-[44px] rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3.5 font-mono-num text-sm text-[#F5F5F7] focus:border-[#20C997] focus:outline-none"
            />
          </div>
          <input
            type="text"
            placeholder="Key lesson learned"
            value={keyLesson}
            onChange={(e) => setKeyLesson(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3.5 text-sm text-[#F5F5F7] placeholder:text-[#5B606B] focus:border-[#20C997] focus:outline-none"
          />
          <textarea
            rows={2}
            placeholder="Daily reading notes (optional)"
            value={readNotes}
            onChange={(e) => setReadNotes(e.target.value)}
            className="w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] p-3.5 text-sm text-[#F5F5F7] placeholder:text-[#5B606B] focus:border-[#20C997] focus:outline-none"
          />
          <button
            type="submit"
            className="min-h-[46px] w-full rounded-xl bg-[#20C997] text-sm font-semibold text-[#05140F] hover:bg-[#1AB386]"
          >
            Save Reading Entry
          </button>
        </form>

        {readingHistory.length > 0 && (
          <ul className="mt-5 divide-y divide-[#1E1E24] border-t border-[#1E1E24] pt-2">
            {readingHistory.map((item) => (
              <li key={item.id} className="py-3">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[#F5F5F7]">{item.bookName}</span>
                  <span className="font-mono-num text-xs text-[#20C997]">
                    Day {item.dayNumber} · {item.pagesRead} pgs
                  </span>
                </div>
                {item.keyLesson && (
                  <p className="mt-1 text-xs text-[#C7CBD4]">Lesson: {item.keyLesson}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Daily Journaling */}
      <form
        onSubmit={handleSaveJournal}
        className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6 space-y-4"
      >
        <h3 className="font-display text-lg font-semibold text-[#F5F5F7]">Daily Reflection Journal</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs text-[#9EA3AE]">Today&apos;s achievement</label>
            <textarea
              rows={2}
              value={achievement}
              onChange={(e) => setAchievement(e.target.value)}
              placeholder="What did you execute well today?"
              className="w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] p-3 text-sm text-[#F5F5F7] placeholder:text-[#5B606B] focus:border-[#20C997] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#9EA3AE]">Biggest mistake</label>
            <textarea
              rows={2}
              value={mistake}
              onChange={(e) => setMistake(e.target.value)}
              placeholder="Where did you slip or hesitate?"
              className="w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] p-3 text-sm text-[#F5F5F7] placeholder:text-[#5B606B] focus:border-[#20C997] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#9EA3AE]">What I learned</label>
            <textarea
              rows={2}
              value={learned}
              onChange={(e) => setLearned(e.target.value)}
              placeholder="Key insight from today"
              className="w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] p-3 text-sm text-[#F5F5F7] placeholder:text-[#5B606B] focus:border-[#20C997] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#9EA3AE]">Tomorrow&apos;s priority</label>
            <textarea
              rows={2}
              value={tomorrowPriority}
              onChange={(e) => setTomorrowPriority(e.target.value)}
              placeholder="Single most important target tomorrow"
              className="w-full rounded-xl border border-[#2A2A32] bg-[#0B0B0D] p-3 text-sm text-[#F5F5F7] placeholder:text-[#5B606B] focus:border-[#20C997] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-2 flex justify-between text-xs text-[#9EA3AE]">
              <span>Mood</span>
              <span className="font-mono-num text-[#F5F5F7]">{mood}/5</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setMood(n)}
                  className={`min-h-[40px] rounded-xl font-mono-num text-sm font-medium ${
                    mood === n ? 'bg-[#20C997] text-[#05140F] font-semibold' : 'bg-[#18181C] text-[#9EA3AE]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 flex justify-between text-xs text-[#9EA3AE]">
              <span>Energy Level</span>
              <span className="font-mono-num text-[#F5F5F7]">{energy}/5</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setEnergy(n)}
                  className={`min-h-[40px] rounded-xl font-mono-num text-sm font-medium ${
                    energy === n ? 'bg-[#20C997] text-[#05140F] font-semibold' : 'bg-[#18181C] text-[#9EA3AE]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="min-h-[46px] w-full rounded-xl bg-[#20C997] text-sm font-semibold text-[#05140F] hover:bg-[#1AB386]"
        >
          Save Journal Entry
        </button>
      </form>
    </div>
  );
};
