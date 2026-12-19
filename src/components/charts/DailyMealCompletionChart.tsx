import React, { useMemo } from 'react';
import { Utensils, CheckCircle2, Clock, CircleDot } from 'lucide-react';
import { useLanguage } from '../../services/language_service';
import { LoggedMealRecord } from '../../types';
import { getLocalDateStr } from '../../utils/timezone_date';

interface DailyMealCompletionChartProps {
  loggedMeals: LoggedMealRecord[];
  targetMeals?: number;
  className?: string;
}

interface MealSlotInfo {
  category: string;
  labelKey: string;
  defaultLabel: string;
  color: string;
  isLogged: boolean;
  calories: number;
}

export const DailyMealCompletionChart: React.FC<DailyMealCompletionChartProps> = ({
  loggedMeals = [],
  targetMeals = 4,
  className = ''
}) => {
  const { t, tCategory } = useLanguage();

  const todayStr = useMemo(() => getLocalDateStr(new Date()), []);

  // Filter today's visible logged meals using local_date
  const todaysMeals = useMemo(() => {
    return loggedMeals.filter((m: any) => {
      if (m?.hiddenFromHistory || String(m?.source || '').toLowerCase() === 'system_generated') return false;
      const d = m.local_date || m.date || (m.timestamp ? getLocalDateStr(m.timestamp) : '');
      if (d) return d === todayStr;
      if (m.loggedAt) return getLocalDateStr(m.loggedAt) === todayStr;
      return false;
    });
  }, [loggedMeals, todayStr]);

  // Define 4 primary maternal meal slots
  const mealSlots: MealSlotInfo[] = useMemo(() => {
    const slots = [
      { category: 'Breakfast', labelKey: 'meal.breakfast', defaultLabel: 'Breakfast', color: '#0D9488' },
      { category: 'Lunch', labelKey: 'meal.lunch', defaultLabel: 'Lunch', color: '#0284C7' },
      { category: 'Snack', labelKey: 'meal.snacks', defaultLabel: 'Snacks', color: '#D97706' },
      { category: 'Dinner', labelKey: 'meal.dinner', defaultLabel: 'Dinner', color: '#7C3AED' }
    ];

    return slots.map((slot) => {
      const match = todaysMeals.find(
        (m) =>
          m.mealType?.toLowerCase().includes(slot.category.toLowerCase()) ||
          (m as any).mealCategory?.toLowerCase().includes(slot.category.toLowerCase())
      );
      const cals = match ? (match.nutrients?.calories || (match as any).calories || 0) : 0;
      return {
        ...slot,
        isLogged: !!match,
        calories: Math.round(cals)
      };
    });
  }, [todaysMeals]);

  const completedCount = mealSlots.filter((s) => s.isLogged).length;
  const completionPct = Math.round((completedCount / mealSlots.length) * 100);

  // SVG Geometry
  const size = 160;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (completionPct / 100) * circumference;

  return (
    <div className={`p-5 bg-white/90 backdrop-blur-sm rounded-3xl border border-[#BBA58F]/30 shadow-sm transition hover:shadow-md ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-[#BBA58F]/20">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shadow-xs">
            <Utensils className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#223030]">
              {t('charts.dailyMealCompletion', 'Daily Meal Completion')}
            </h3>
            <p className="text-[11px] font-semibold text-[#523D35]/80">
              {completedCount} / {mealSlots.length} {t('common.mealsCompleted', 'meals logged today')}
            </p>
          </div>
        </div>
        <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
          {completionPct}% {t('common.done', 'Done')}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-around gap-6">
        {/* Circular Ring Gauge */}
        <div className="relative flex items-center justify-center shrink-0">
          <svg width={size} height={size} className="transform -rotate-90">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="#E8D9CD"
              strokeWidth={strokeWidth}
              fill="transparent"
              className="opacity-40"
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="url(#mealGrad)"
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
              className="transition-all duration-700 ease-out"
            />
            <defs>
              <linearGradient id="mealGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#10B981" />
                <stop offset="50%" stopColor="#059669" />
                <stop offset="100%" stopColor="#047857" />
              </linearGradient>
            </defs>
          </svg>

          {/* Center Info */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none pointer-events-none">
            <div className="flex items-baseline gap-0.5">
              <span className="text-3xl font-black text-[#223030] tracking-tight">{completedCount}</span>
              <span className="text-sm font-bold text-[#523D35]/60">/{mealSlots.length}</span>
            </div>
            <span className="text-[10px] font-bold text-[#523D35]/80 uppercase tracking-wide">
              {t('common.meals', 'Meals')}
            </span>
          </div>
        </div>

        {/* Meal Slots Checklist & Calories */}
        <div className="flex-1 w-full space-y-2 max-w-xs">
          {mealSlots.map((slot) => {
            const localizedName = tCategory(slot.category);
            return (
              <div
                key={slot.category}
                className={`p-2 px-3 rounded-2xl border transition-all flex items-center justify-between ${
                  slot.isLogged
                    ? 'bg-emerald-50/60 border-emerald-200/80 text-[#223030]'
                    : 'bg-[#FBF8F5] border-[#BBA58F]/25 text-[#523D35]/70'
                }`}
              >
                <div className="flex items-center gap-2 text-xs">
                  {slot.isLogged ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <CircleDot className="w-4 h-4 text-[#BBA58F] shrink-0" />
                  )}
                  <span className={`font-bold ${slot.isLogged ? 'text-[#223030]' : 'text-[#523D35]/80'}`}>
                    {localizedName}
                  </span>
                </div>
                <div className="text-[11px] font-extrabold">
                  {slot.isLogged ? (
                    <span className="text-emerald-700 bg-emerald-100/60 px-2 py-0.5 rounded-lg">
                      {slot.calories > 0 ? `${slot.calories} kcal` : t('common.logged', 'Logged')}
                    </span>
                  ) : (
                    <span className="text-[#523D35]/50 flex items-center gap-1 font-medium">
                      <Clock className="w-3 h-3" />
                      {t('common.pending', 'Pending')}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
