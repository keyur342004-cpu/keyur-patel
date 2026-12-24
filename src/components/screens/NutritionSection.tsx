import React, { useState } from 'react';
import { Droplets, Minus, Plus, Trash2 } from 'lucide-react';
import type { ChallengeState, MealCategory, UserTargets } from '../../types/app';
import { getMealTotals } from '../../lib/utils';

interface NutritionSectionProps {
  state: ChallengeState;
  onAddWater: (dayNumber: number, deltaMl: number) => void;
  onAddMeal: (
    dayNumber: number,
    meal: { name: string; category: MealCategory; calories: number; protein: number; carbs: number; fat: number }
  ) => void;
  onDeleteMeal: (dayNumber: number, mealId: string) => void;
  onUpdateTargets: (targets: Partial<UserTargets>) => void;
  onNotify: (msg: string) => void;
}

const MEAL_CATEGORIES: { id: MealCategory; label: string }[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snack', label: 'Snack' },
];

export const NutritionSection: React.FC<NutritionSectionProps> = ({
  state,
  onAddWater,
  onAddMeal,
  onDeleteMeal,
  onUpdateTargets,
  onNotify,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<MealCategory>('breakfast');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [editingWaterTarget, setEditingWaterTarget] = useState(false);
  const [waterTargetInput, setWaterTargetInput] = useState(String(state.targets.waterMl));

  const currentLog = state.days[state.currentDay];
  const waterMl = currentLog?.waterMl ?? 0;
  const waterPct = Math.min(100, Math.round((waterMl / Math.max(1, state.targets.waterMl)) * 100));
  const totals = getMealTotals(currentLog);
  const remainingCal = state.targets.dailyCalories - totals.calories;

  const macroRows = [
    { label: 'Protein', current: totals.protein, target: state.targets.proteinG, unit: 'g' },
    { label: 'Carbs', current: totals.carbs, target: state.targets.carbsG, unit: 'g' },
    { label: 'Fat', current: totals.fat, target: state.targets.fatG, unit: 'g' },
  ];

  const handleLogMeal = (e: React.FormEvent) => {
    e.preventDefault();
    const calNum = Number(calories);
    if (!name.trim() || !Number.isFinite(calNum) || calNum <= 0) {
      onNotify('Enter a meal name and valid calorie amount.');
      return;
    }
    onAddMeal(state.currentDay, {
      name: name.trim(),
      category,
      calories: Math.round(calNum),
      protein: Math.max(0, Math.round(Number(protein) || 0)),
      carbs: Math.max(0, Math.round(Number(carbs) || 0)),
      fat: Math.max(0, Math.round(Number(fat) || 0)),
    });
    setName('');
    setCalories('');
    setProtein('');
    setCarbs('');
    setFat('');
    onNotify('Meal logged.');
  };

  const handleSaveWaterTarget = () => {
    const val = Math.round(Number(waterTargetInput));
    if (Number.isFinite(val) && val >= 500 && val <= 10000) {
      onUpdateTargets({ waterMl: val });
      onNotify(`Daily hydration target set to ${val} ml.`);
    }
    setEditingWaterTarget(false);
  };

  return (
    <div className="space-y-6">
      {/* Calorie & Macro Overview */}
      <section className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F5F5F7]">Nutrition Summary</h2>
            <p className="mt-0.5 text-xs text-[#9EA3AE]">
              Day {state.currentDay} target: {state.targets.dailyCalories} kcal
            </p>
          </div>
          <div className="text-right">
            <div className="font-mono-num text-2xl font-bold text-[#F5F5F7]">
              {Math.abs(remainingCal)}{' '}
              <span className="text-xs font-normal text-[#9EA3AE]">
                {remainingCal >= 0 ? 'kcal left' : 'kcal over'}
              </span>
            </div>
            <div className="font-mono-num text-xs text-[#20C997]">{totals.calories} consumed</div>
          </div>
        </div>

        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#1C1C22]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              remainingCal >= 0 ? 'bg-[#20C997]' : 'bg-[#F59E0B]'
            }`}
            style={{
              width: `${Math.min(100, Math.round((totals.calories / Math.max(1, state.targets.dailyCalories)) * 100))}%`,
            }}
          />
        </div>

        <div className="mt-6 grid grid-cols-3 gap-4">
          {macroRows.map((m) => {
            const pct = Math.min(100, Math.round((m.current / Math.max(1, m.target)) * 100));
            const rem = m.target - m.current;
            return (
              <div key={m.label} className="rounded-2xl bg-[#18181C] p-3.5">
                <div className="text-xs text-[#9EA3AE]">{m.label}</div>
                <div className="mt-1 font-mono-num text-base font-semibold text-[#F5F5F7]">
                  {m.current}
                  <span className="text-xs font-normal text-[#6E737D]">/{m.target}{m.unit}</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#24242C]">
                  <div className="h-full rounded-full bg-[#20C997]" style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-1.5 font-mono-num text-[11px] text-[#6E737D]">
                  {rem >= 0 ? `${rem}${m.unit} left` : `${Math.abs(rem)}${m.unit} over`}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Hydration Tracker */}
      <section className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#9EA3AE]">
              <Droplets className="h-4 w-4 text-[#20C997]" /> Daily Hydration
            </div>
            <div className="mt-1 font-mono-num text-2xl font-bold text-[#F5F5F7]">
              {waterMl}{' '}
              <span className="text-sm font-normal text-[#6E737D]">/ {state.targets.waterMl} ml</span>
            </div>
          </div>

          {editingWaterTarget ? (
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={500}
                max={10000}
                step={100}
                value={waterTargetInput}
                onChange={(e) => setWaterTargetInput(e.target.value)}
                className="min-h-[40px] w-24 rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3 font-mono-num text-sm text-white"
              />
              <button
                type="button"
                onClick={handleSaveWaterTarget}
                className="min-h-[40px] rounded-xl bg-[#20C997] px-3.5 text-xs font-semibold text-[#05140F]"
              >
                Save
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setWaterTargetInput(String(state.targets.waterMl));
                setEditingWaterTarget(true);
              }}
              className="min-h-[40px] rounded-xl border border-[#2A2A32] bg-[#18181C] px-3.5 text-xs font-medium text-[#C7CBD4] hover:border-[#20C997]/60"
            >
              Edit target
            </button>
          )}
        </div>

        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#1C1C22]">
          <div className="h-full rounded-full bg-[#20C997] transition-all duration-300" style={{ width: `${waterPct}%` }} />
        </div>

        <div className="mt-4 grid grid-cols-4 gap-2.5">
          {[250, 500, 750].map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => onAddWater(state.currentDay, amt)}
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-[#2A2A32] bg-[#18181C] font-mono-num text-xs font-semibold text-[#F5F5F7] transition-colors hover:border-[#20C997]/60 hover:text-[#20C997]"
            >
              <Plus className="h-3.5 w-3.5" />
              {amt}ml
            </button>
          ))}
          <button
            type="button"
            onClick={() => onAddWater(state.currentDay, -250)}
            className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-[#2A2A32] bg-[#0E0E11] font-mono-num text-xs font-medium text-[#9EA3AE] hover:text-white"
          >
            <Minus className="h-3.5 w-3.5" />
            250ml
          </button>
        </div>
        <p className="mt-3 text-xs text-[#6E737D]">
          Hydration targets are fully customizable based on your body weight, climate, and activity level.
        </p>
      </section>

      {/* Meal Logging Form */}
      <form
        onSubmit={handleLogMeal}
        className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6 space-y-4"
      >
        <h3 className="font-display text-lg font-semibold text-[#F5F5F7]">Log a Meal</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {MEAL_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`min-h-[40px] rounded-xl text-xs font-medium transition-colors ${
                category === c.id
                  ? 'bg-[#20C997] text-[#05140F] font-semibold'
                  : 'border border-[#2A2A32] bg-[#18181C] text-[#9EA3AE] hover:text-white'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            placeholder="Meal name (e.g., Eggs & oats)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="min-h-[44px] rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3.5 text-sm text-[#F5F5F7] placeholder:text-[#5B606B] focus:border-[#20C997] focus:outline-none"
          />
          <input
            type="number"
            required
            min={1}
            placeholder="Calories (kcal)"
            value={calories}
            onChange={(e) => setCalories(e.target.value)}
            className="min-h-[44px] rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3.5 font-mono-num text-sm text-[#F5F5F7] placeholder:text-[#5B606B] focus:border-[#20C997] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <input
            type="number"
            min={0}
            placeholder="Protein (g)"
            value={protein}
            onChange={(e) => setProtein(e.target.value)}
            className="min-h-[44px] rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3 font-mono-num text-sm text-[#F5F5F7] placeholder:text-[#5B606B] focus:border-[#20C997] focus:outline-none"
          />
          <input
            type="number"
            min={0}
            placeholder="Carbs (g)"
            value={carbs}
            onChange={(e) => setCarbs(e.target.value)}
            className="min-h-[44px] rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3 font-mono-num text-sm text-[#F5F5F7] placeholder:text-[#5B606B] focus:border-[#20C997] focus:outline-none"
          />
          <input
            type="number"
            min={0}
            placeholder="Fat (g)"
            value={fat}
            onChange={(e) => setFat(e.target.value)}
            className="min-h-[44px] rounded-xl border border-[#2A2A32] bg-[#0B0B0D] px-3 font-mono-num text-sm text-[#F5F5F7] placeholder:text-[#5B606B] focus:border-[#20C997] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="min-h-[46px] w-full rounded-xl bg-[#20C997] text-sm font-semibold text-[#05140F] transition-colors hover:bg-[#1AB386]"
        >
          Add Meal
        </button>
      </form>

      {/* Logged Meals List */}
      <section className="rounded-3xl border border-[#222228] bg-[#121214] p-5 sm:p-6">
        <h3 className="font-display text-lg font-semibold text-[#F5F5F7]">Today&apos;s Meals</h3>
        {!currentLog?.meals.length ? (
          <p className="mt-3 text-sm text-[#6E737D]">No meals logged yet for Day {state.currentDay}.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[#1E1E24]">
            {currentLog.meals.map((meal) => (
              <li key={meal.id} className="flex items-center justify-between gap-3 py-3.5">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-[#F5F5F7]">{meal.name}</div>
                  <div className="mt-0.5 font-mono-num text-xs text-[#9EA3AE] capitalize">
                    {meal.category} · P {meal.protein}g · C {meal.carbs}g · F {meal.fat}g
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono-num text-sm font-semibold text-[#20C997]">
                    {meal.calories} kcal
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${meal.name}`}
                    onClick={() => onDeleteMeal(state.currentDay, meal.id)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[#6E737D] hover:bg-[#EF4444]/15 hover:text-[#EF4444]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
