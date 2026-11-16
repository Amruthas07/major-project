import React, { useMemo } from 'react';
import { PieChart, Flame, CheckCircle, AlertCircle } from 'lucide-react';
import { useLanguage } from '../../services/language_service';

interface DailyNutritionDonutChartProps {
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  targetCalories?: number;
  targetProteinGrams?: number;
  targetCarbsGrams?: number;
  targetFatGrams?: number;
  className?: string;
}

export const DailyNutritionDonutChart: React.FC<DailyNutritionDonutChartProps> = ({
  proteinGrams = 0,
  carbsGrams = 0,
  fatGrams = 0,
  targetCalories = 2250,
  targetProteinGrams = 68,
  targetCarbsGrams = 280,
  targetFatGrams = 50,
  className = ''
}) => {
  const { t } = useLanguage();

  // 1. Calorie calculations based on ICMR-NIN standards:
  // Protein = grams * 4 kcal, Carbs = grams * 4 kcal, Fat = grams * 9 kcal
  const { pKcal, cKcal, fKcal, totalKcal, pPct, cPct, fPct } = useMemo(() => {
    const p = Math.max(0, proteinGrams) * 4;
    const c = Math.max(0, carbsGrams) * 4;
    const f = Math.max(0, fatGrams) * 9;
    const total = p + c + f;

    if (total <= 0) {
      return { pKcal: 0, cKcal: 0, fKcal: 0, totalKcal: 0, pPct: 0, cPct: 0, fPct: 0 };
    }

    // Proportional breakdown
    const pRaw = (p / total) * 100;
    const cRaw = (c / total) * 100;
    const fRaw = (f / total) * 100;

    let pInt = Math.floor(pRaw);
    let cInt = Math.floor(cRaw);
    let fInt = Math.floor(fRaw);
    const remainder = 100 - (pInt + cInt + fInt);

    // Distribute remainder by highest fractional parts
    const diffs = [
      { key: 'p', diff: pRaw - pInt },
      { key: 'c', diff: cRaw - cInt },
      { key: 'f', diff: fRaw - fInt }
    ].sort((a, b) => b.diff - a.diff);

    for (let i = 0; i < remainder; i++) {
      if (diffs[i]?.key === 'p') pInt++;
      else if (diffs[i]?.key === 'c') cInt++;
      else if (diffs[i]?.key === 'f') fInt++;
    }

    return {
      pKcal: Math.round(p),
      cKcal: Math.round(c),
      fKcal: Math.round(f),
      totalKcal: Math.round(total),
      pPct: pInt,
      cPct: cInt,
      fPct: fInt
    };
  }, [proteinGrams, carbsGrams, fatGrams]);

  // Donut geometry
  const size = 180;
  const strokeWidth = 16;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Segment strokeDasharray calculations
  const pLength = (pPct / 100) * circumference;
  const cLength = (cPct / 100) * circumference;
  const fLength = (fPct / 100) * circumference;

  const pOffset = 0;
  const cOffset = -pLength;
  const fOffset = -(pLength + cLength);

  const caloriePct = Math.min(100, Math.round((totalKcal / Math.max(1, targetCalories)) * 100));

  return (
    <div className={`p-5 bg-white/90 backdrop-blur-sm rounded-3xl border border-[#BBA58F]/30 shadow-sm transition hover:shadow-md ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-[#BBA58F]/20">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shadow-xs">
            <PieChart className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#223030]">
              {t('charts.dailyNutrition', 'Daily Nutrition Intake')}
            </h3>
            <p className="text-[11px] font-semibold text-[#523D35]/80">
              {t('charts.macroDistribution', 'Macronutrient Distribution')} (4-4-9 kcal)
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E8D9CD]/50 text-[#523D35] border border-[#BBA58F]/30 text-[11px] font-bold">
          <Flame className="w-3.5 h-3.5 text-amber-600" />
          <span>{totalKcal} / {targetCalories} kcal</span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-around gap-6">
        {/* SVG Multi-Segment Donut */}
        <div className="relative flex items-center justify-center shrink-0">
          <svg width={size} height={size} className="transform -rotate-90">
            {/* Empty / Background Ring */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="#E8D9CD"
              strokeWidth={strokeWidth}
              fill="transparent"
              className="opacity-40"
            />
            {totalKcal > 0 && (
              <>
                {/* Protein Segment (Teal) */}
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke="#0D9488"
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${pLength} ${circumference - pLength}`}
                  strokeDashoffset={pOffset}
                  fill="transparent"
                  className="transition-all duration-700 ease-out"
                />
                {/* Carbs Segment (Amber) */}
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke="#D97706"
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${cLength} ${circumference - cLength}`}
                  strokeDashoffset={cOffset}
                  fill="transparent"
                  className="transition-all duration-700 ease-out"
                />
                {/* Fat Segment (Rose) */}
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke="#E11D48"
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${fLength} ${circumference - fLength}`}
                  strokeDashoffset={fOffset}
                  fill="transparent"
                  className="transition-all duration-700 ease-out"
                />
              </>
            )}
          </svg>

          {/* Donut Center Display */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none pointer-events-none">
            <span className="text-[10px] font-bold tracking-wider uppercase text-[#523D35]/80">
              {t('common.calories', 'Calories')}
            </span>
            <div className="flex items-baseline gap-0.5">
              <span className="text-2xl font-black text-[#223030] tracking-tight">{totalKcal}</span>
              <span className="text-xs font-bold text-[#523D35]/60">kcal</span>
            </div>
            <span className="text-[10px] font-semibold text-teal-700 mt-0.5">
              {caloriePct}% {t('charts.target', 'Target')}
            </span>
          </div>
        </div>

        {/* Breakdown & Target Progress Bars */}
        <div className="flex-1 w-full space-y-3 max-w-xs">
          {/* Protein Row */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 font-bold text-[#223030]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0D9488]" />
                <span>{t('macro.protein', 'Protein')}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-[#0D9488]">{pPct}%</span>
                <span className="text-[#523D35]/80 text-[11px]">({proteinGrams}g / {targetProteinGrams}g)</span>
              </div>
            </div>
            <div className="h-1.5 w-full bg-[#E8D9CD]/40 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0D9488] rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.round((proteinGrams / Math.max(1, targetProteinGrams)) * 100))}%` }}
              />
            </div>
          </div>

          {/* Carbs Row */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 font-bold text-[#223030]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
                <span>{t('macro.carbohydrates', 'Carbohydrates')}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-[#D97706]">{cPct}%</span>
                <span className="text-[#523D35]/80 text-[11px]">({carbsGrams}g / {targetCarbsGrams}g)</span>
              </div>
            </div>
            <div className="h-1.5 w-full bg-[#E8D9CD]/40 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#D97706] rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.round((carbsGrams / Math.max(1, targetCarbsGrams)) * 100))}%` }}
              />
            </div>
          </div>

          {/* Fat Row */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 font-bold text-[#223030]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E11D48]" />
                <span>{t('macro.fat', 'Total Fat')}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-[#E11D48]">{fPct}%</span>
                <span className="text-[#523D35]/80 text-[11px]">({fatGrams}g / {targetFatGrams}g)</span>
              </div>
            </div>
            <div className="h-1.5 w-full bg-[#E8D9CD]/40 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#E11D48] rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.round((fatGrams / Math.max(1, targetFatGrams)) * 100))}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
