import React, { useMemo, useState } from 'react';
import { BarChart3, TrendingUp, ChevronLeft, ChevronRight, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { useLanguage } from '../../services/language_service';
import { LoggedMealRecord } from '../../types';
import { getLocalDateString, getLocalTodayDateString, getIntlLocale } from '../../utils/date_utils';

interface WeeklyNutritionBarChartProps {
  loggedMeals: LoggedMealRecord[];
  targetCalories?: number;
  className?: string;
  referenceDate?: Date;
  onNavigateWeek?: (newDate: Date) => void;
  selectedDateStr?: string | null;
  onSelectDay?: (dateStr: string) => void;
  onOpenWeeklyDetails?: (dateStr: string) => void;
  isDetailsOpen?: boolean;
  onToggleDetails?: () => void;
}

interface DayData {
  dayName: string;
  dateStr: string;
  dayNumber: number;
  isToday: boolean;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export const WeeklyNutritionBarChart: React.FC<WeeklyNutritionBarChartProps> = ({
  loggedMeals = [],
  targetCalories = 2250,
  className = '',
  referenceDate,
  onNavigateWeek,
  selectedDateStr,
  onSelectDay,
  onOpenWeeklyDetails,
  isDetailsOpen = false,
  onToggleDetails
}) => {
  const { t, currentLanguageCode } = useLanguage();
  const [internalDayIdx, setInternalDayIdx] = useState<number | null>(null);

  const activeRefDate = useMemo(() => referenceDate || new Date(), [referenceDate]);
  const todayStr = useMemo(() => getLocalTodayDateString(), []);

  // Calculate the 7 days of the selected week (Sunday through Saturday)
  const weekDays: DayData[] = useMemo(() => {
    const d = new Date(activeRefDate);
    const dayOfWeek = d.getDay(); // 0 is Sunday, 6 is Saturday
    const sunday = new Date(d);
    sunday.setDate(d.getDate() - dayOfWeek);
    sunday.setHours(0, 0, 0, 0);

    const weekdayKeys = [
      'day.sunday',
      'day.monday',
      'day.tuesday',
      'day.wednesday',
      'day.thursday',
      'day.friday',
      'day.saturday'
    ];

    const days: DayData[] = [];

    for (let i = 0; i < 7; i++) {
      const dayDate = new Date(sunday);
      dayDate.setDate(sunday.getDate() + i);
      const dateStr = getLocalDateString(dayDate);

      // Localized short day name
      const dayName = t(weekdayKeys[i], dayDate.toLocaleDateString(getIntlLocale(currentLanguageCode), { weekday: 'short' }));

      // Sum meals for this specific date
      const mealsForDay = loggedMeals.filter((m) => {
        if (m.date) return m.date === dateStr;
        if ((m as any).loggedAt) return (m as any).loggedAt.startsWith(dateStr);
        return false;
      });

      let cals = 0;
      let p = 0;
      let c = 0;
      let f = 0;

      mealsForDay.forEach((m) => {
        cals += m.nutrients?.calories || (m as any).calories || 0;
        p += m.nutrients?.protein || (m as any).protein || 0;
        c += m.nutrients?.carbohydrates || (m as any).carbs || 0;
        f += m.nutrients?.fat || (m as any).fat || 0;
      });

      // If user has meals but no timestamps and this is today, provide fallback
      if (dateStr === todayStr && cals === 0 && loggedMeals.length > 0 && mealsForDay.length === 0) {
        loggedMeals.forEach((m) => {
          cals += m.nutrients?.calories || (m as any).calories || 0;
          p += m.nutrients?.protein || (m as any).protein || 0;
          c += m.nutrients?.carbohydrates || (m as any).carbs || 0;
          f += m.nutrients?.fat || (m as any).fat || 0;
        });
      }

      days.push({
        dayName,
        dateStr,
        dayNumber: dayDate.getDate(),
        isToday: dateStr === todayStr,
        calories: Math.round(cals),
        protein: Math.round(p),
        carbs: Math.round(c),
        fat: Math.round(f)
      });
    }

    return days;
  }, [activeRefDate, loggedMeals, todayStr, t]);

  const maxCalorieValue = useMemo(() => {
    const maxLogged = Math.max(...weekDays.map((d) => d.calories), 0);
    return Math.max(targetCalories * 1.15, maxLogged * 1.1, 2500);
  }, [weekDays, targetCalories]);

  // Determine active day
  const activeDay = useMemo(() => {
    if (selectedDateStr) {
      const match = weekDays.find((d) => d.dateStr === selectedDateStr);
      if (match) return match;
    }
    if (internalDayIdx !== null && weekDays[internalDayIdx]) {
      return weekDays[internalDayIdx];
    }
    const todayMatch = weekDays.find((d) => d.isToday);
    return todayMatch || weekDays[0];
  }, [selectedDateStr, internalDayIdx, weekDays]);

  // Formatted date range label (e.g. 8 Nov – 14 Nov 2026)
  const weekRangeLabel = useMemo(() => {
    if (weekDays.length < 7) return '';
    const start = new Date(weekDays[0].dateStr);
    const end = new Date(weekDays[6].dateStr);
    const locale = currentLanguageCode === 'kn' ? 'kn-IN' : currentLanguageCode === 'hi' ? 'hi-IN' : 'en-IN';
    const startFormatted = start.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
    const endFormatted = end.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
    return `${startFormatted} – ${endFormatted}`;
  }, [weekDays, currentLanguageCode]);

  // Handle bar click
  const handleBarClick = (day: DayData, idx: number) => {
    setInternalDayIdx(idx);
    if (onSelectDay) onSelectDay(day.dateStr);
    if (onOpenWeeklyDetails) onOpenWeeklyDetails(day.dateStr);
  };

  const handlePrevWeek = () => {
    if (onNavigateWeek) {
      const prev = new Date(activeRefDate);
      prev.setDate(prev.getDate() - 7);
      onNavigateWeek(prev);
    }
  };

  const handleNextWeek = () => {
    if (onNavigateWeek) {
      const next = new Date(activeRefDate);
      next.setDate(next.getDate() + 7);
      onNavigateWeek(next);
    }
  };

  return (
    <div className={`p-5 bg-white/90 backdrop-blur-sm rounded-3xl border border-[#BBA58F]/30 shadow-sm transition hover:shadow-md ${className}`}>
      {/* Header with Title, Week Navigation, Target, and Details Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-[#BBA58F]/20">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 shadow-xs">
            <BarChart3 className="w-5 h-5 text-teal-600" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-[#223030]">
                {t('charts.weeklyNutritionSummary', 'Weekly Nutrition Summary')}
              </h3>
              {weekRangeLabel && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-teal-50 text-teal-900 border border-teal-200">
                  {weekRangeLabel}
                </span>
              )}
            </div>
            <p className="text-[11px] font-semibold text-[#523D35]/80">
              {t('common.last7Days', 'Sunday to Saturday actual confirmed meal nutrition')}
            </p>
          </div>
        </div>

        {/* Controls: Prev/Next week & Details CTA */}
        <div className="flex items-center gap-2 flex-wrap">
          {onNavigateWeek && (
            <div className="inline-flex items-center bg-[#FAF8F5] rounded-xl border border-[#BBA58F]/30 p-0.5 shadow-2xs">
              <button
                type="button"
                onClick={handlePrevWeek}
                className="p-1 hover:bg-[#EFEFE9] rounded-lg text-[#223030] transition cursor-pointer"
                title={t('common.prevWeek', 'Previous Week')}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextWeek}
                className="p-1 hover:bg-[#EFEFE9] rounded-lg text-[#223030] transition cursor-pointer"
                title={t('common.nextWeek', 'Next Week')}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-bold">
            <TrendingUp className="w-3.5 h-3.5 text-teal-600" />
            <span>{t('charts.target', 'Target')}: {targetCalories} kcal</span>
          </div>

          {onToggleDetails && (
            <button
              type="button"
              onClick={onToggleDetails}
              className="px-2.5 py-1 rounded-full bg-[#223030] hover:bg-[#523D35] text-white text-[11px] font-bold flex items-center gap-1 transition cursor-pointer shadow-xs"
            >
              <Sparkles className="w-3 h-3 text-[#BBA58F]" />
              <span>{isDetailsOpen ? t('common.hideDetails', 'Hide Details') : t('common.inspectWeek', 'Inspect Week')}</span>
              {isDetailsOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          )}
        </div>
      </div>

      {/* Chart Visual Area */}
      <div className="pt-2 pb-1">
        <div className="relative h-44 flex items-end justify-between gap-2 px-1 border-b border-[#BBA58F]/30 pb-2">
          {/* Target Calorie Guide Line */}
          <div
            className="absolute left-0 right-0 border-t-2 border-dashed border-teal-500/60 pointer-events-none z-10 flex items-center justify-end pr-1"
            style={{ bottom: `${(targetCalories / maxCalorieValue) * 100}%` }}
          >
            <span className="text-[9px] font-extrabold text-teal-700 bg-white/90 px-1 rounded shadow-xs -mt-3.5">
              {targetCalories} kcal
            </span>
          </div>

          {/* 7 Day Bars (Sunday to Saturday) */}
          {weekDays.map((day, idx) => {
            const heightPct = Math.min(100, (day.calories / maxCalorieValue) * 100);
            const isSelected = activeDay?.dateStr === day.dateStr;
            const isMet = day.calories >= targetCalories * 0.9;

            return (
              <div
                key={day.dateStr}
                onClick={() => handleBarClick(day, idx)}
                className={`flex-1 flex flex-col items-center h-full justify-end group cursor-pointer transition-transform ${
                  isSelected ? 'scale-105' : 'hover:scale-102'
                }`}
                title={`Click to inspect ${day.dayName} (${day.dateStr})`}
              >
                {/* Bar Value Tooltip on Hover or Select */}
                <div
                  className={`text-[10px] font-extrabold mb-1 px-1 rounded transition-all duration-200 ${
                    isSelected
                      ? 'text-[#223030] bg-[#E8D9CD] scale-105 shadow-xs ring-1 ring-[#523D35]/30'
                      : 'text-[#523D35]/70 opacity-0 group-hover:opacity-100'
                  }`}
                >
                  {day.calories > 0 ? `${day.calories}` : '0'}
                </div>

                {/* Vertical Bar */}
                <div
                  className={`w-full max-w-[36px] rounded-t-xl h-full flex items-end overflow-hidden transition ${
                    isSelected ? 'bg-teal-100/60 ring-2 ring-teal-600 ring-offset-1' : 'bg-[#E8D9CD]/40'
                  }`}
                >
                  <div
                    className={`w-full rounded-t-xl transition-all duration-700 ${
                      isSelected
                        ? isMet
                          ? 'bg-gradient-to-t from-teal-700 to-teal-500'
                          : 'bg-gradient-to-t from-amber-600 to-amber-400'
                        : isMet
                        ? 'bg-teal-600/70 group-hover:bg-teal-600'
                        : 'bg-[#BBA58F]/60 group-hover:bg-[#BBA58F]'
                    }`}
                    style={{ height: `${Math.max(6, heightPct)}%` }}
                  />
                </div>

                {/* Day Label & Date Number */}
                <div className="mt-2 text-center">
                  <span
                    className={`block text-[11px] font-bold ${
                      day.isToday
                        ? 'text-teal-800 font-black'
                        : isSelected
                        ? 'text-[#223030] font-black'
                        : 'text-[#523D35]/70'
                    }`}
                  >
                    {day.dayName}
                  </span>
                  <span className="block text-[9px] text-[#959D90] font-medium leading-tight">
                    {day.dayNumber}
                  </span>
                  {day.isToday && (
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-600 mx-auto mt-0.5 block" />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Day Macro Breakdown Ribbon with Click CTA */}
        {activeDay && (
          <div
            onClick={() => {
              if (onOpenWeeklyDetails) onOpenWeeklyDetails(activeDay.dateStr);
            }}
            className="mt-4 p-3 rounded-2xl bg-[#FBF8F5] border border-[#BBA58F]/25 flex flex-wrap items-center justify-between gap-3 text-xs cursor-pointer hover:bg-[#FAF6F0] transition group shadow-2xs"
          >
            <div className="flex items-center gap-2">
              <span className="font-bold text-[#223030]">
                {activeDay.dayName} ({activeDay.dateStr})
              </span>
              <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-white border border-[#BBA58F]/20 text-[#523D35]">
                {activeDay.calories} kcal
              </span>
            </div>

            <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
              <div className="flex items-center gap-1.5 font-semibold text-[#0D9488]">
                <span className="w-2 h-2 rounded-full bg-[#0D9488]" />
                <span>{t('macro.protein', 'Protein')}: <b>{activeDay.protein}g</b></span>
              </div>
              <div className="flex items-center gap-1.5 font-semibold text-[#D97706]">
                <span className="w-2 h-2 rounded-full bg-[#D97706]" />
                <span>{t('macro.carbohydrates', 'Carbs')}: <b>{activeDay.carbs}g</b></span>
              </div>
              <div className="flex items-center gap-1.5 font-semibold text-[#E11D48]">
                <span className="w-2 h-2 rounded-full bg-[#E11D48]" />
                <span>{t('macro.fat', 'Fat')}: <b>{activeDay.fat}g</b></span>
              </div>
            </div>

            <span className="text-[10px] font-bold text-teal-800 group-hover:underline flex items-center gap-1">
              <span>{t('charts.clickForDetails', 'Tap to view full day details')}</span>
              <span>→</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
