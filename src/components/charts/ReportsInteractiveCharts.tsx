import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  Flame,
  Droplets,
  Scale,
  Calendar,
  Sparkles,
  BarChart2,
  PieChart,
  Info
} from 'lucide-react';
import { useLanguage } from '../../services/language_service';
import { WeightRecord } from '../../types';

interface DayReportData {
  dateStr: string;
  dayLabel: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  waterMl: number;
  mealsCount: number;
  hasData: boolean;
}

interface ReportsInteractiveChartsProps {
  daysData: DayReportData[];
  weightRecords?: WeightRecord[];
  targetCalories?: number;
  targetWaterMl?: number;
  className?: string;
}

export const ReportsInteractiveCharts: React.FC<ReportsInteractiveChartsProps> = ({
  daysData = [],
  weightRecords = [],
  targetCalories = 2250,
  targetWaterMl = 2500,
  className = ''
}) => {
  const { t, currentLanguageCode } = useLanguage();
  const [activeTab, setActiveTab] = useState<'calories' | 'macros' | 'hydration' | 'weight'>('calories');

  // Count days with actual data
  const recordedDaysCount = useMemo(() => {
    return daysData.filter((d) => d.hasData || d.calories > 0 || d.waterMl > 0).length;
  }, [daysData]);

  // Max values for scaling
  const maxCalories = useMemo(() => {
    const maxVal = Math.max(...daysData.map((d) => d.calories), targetCalories);
    return Math.max(maxVal * 1.15, 2500);
  }, [daysData, targetCalories]);

  const maxWater = useMemo(() => {
    const maxVal = Math.max(...daysData.map((d) => d.waterMl), targetWaterMl);
    return Math.max(maxVal * 1.15, 3000);
  }, [daysData, targetWaterMl]);

  // Weight records sorted by date
  const sortedWeights = useMemo(() => {
    return [...weightRecords].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [weightRecords]);

  // If fewer than 2 days with data, display a realistic, friendly empty state per requirements
  if (recordedDaysCount < 2 && sortedWeights.length < 2) {
    return (
      <div className={`p-6 rounded-3xl bg-white/90 border border-[#BBA58F]/30 shadow-sm text-center ${className}`}>
        <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto mb-3">
          <Info className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-[#223030]">
          {t('charts.noDataYet', 'Insufficient Data Logged')}
        </h3>
        <p className="text-xs text-[#523D35]/80 mt-1 max-w-md mx-auto">
          {t('charts.logMoreData', 'Log meals and weight for at least 2 days to view trends.')}
        </p>
      </div>
    );
  }

  return (
    <div className={`p-5 sm:p-6 bg-white/90 backdrop-blur-sm rounded-3xl border border-[#BBA58F]/30 shadow-sm space-y-5 ${className}`}>
      {/* Header and Chart Tab Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#BBA58F]/20">
        <div>
          <h3 className="text-base font-bold text-[#223030] flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-teal-700" />
            <span>{t('reports.dailyTrends', 'Interactive Activity & Health Trends')}</span>
          </h3>
          <p className="text-xs text-[#523D35]/80 mt-0.5">
            {t('common.verifiedMaternalInsights', 'Real-time maternal tracking trends')}
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="inline-flex p-1 bg-[#E8D9CD]/40 rounded-2xl border border-[#BBA58F]/30 self-start sm:self-auto overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('calories')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'calories'
                ? 'bg-white text-[#223030] shadow-xs'
                : 'text-[#523D35]/80 hover:text-[#223030]'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-amber-600" />
            <span>{t('common.calories', 'Calories')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('macros')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'macros'
                ? 'bg-white text-[#223030] shadow-xs'
                : 'text-[#523D35]/80 hover:text-[#223030]'
            }`}
          >
            <PieChart className="w-3.5 h-3.5 text-teal-600" />
            <span>{t('charts.macroDistribution', 'Macros')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('hydration')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'hydration'
                ? 'bg-white text-[#223030] shadow-xs'
                : 'text-[#523D35]/80 hover:text-[#223030]'
            }`}
          >
            <Droplets className="w-3.5 h-3.5 text-cyan-600" />
            <span>{t('common.water', 'Water')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('weight')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'weight'
                ? 'bg-white text-[#223030] shadow-xs'
                : 'text-[#523D35]/80 hover:text-[#223030]'
            }`}
          >
            <Scale className="w-3.5 h-3.5 text-rose-600" />
            <span>{t('common.weight', 'Weight')}</span>
          </button>
        </div>
      </div>

      {/* 1. Calories Trend View */}
      {activeTab === 'calories' && (
        <div className="pt-2">
          <div className="relative h-48 flex items-end justify-between gap-2 px-1 border-b border-[#BBA58F]/30 pb-2">
            {/* Target Line */}
            <div
              className="absolute left-0 right-0 border-t-2 border-dashed border-teal-500/60 pointer-events-none z-10 flex items-center justify-end pr-1"
              style={{ bottom: `${(targetCalories / maxCalories) * 100}%` }}
            >
              <span className="text-[9px] font-extrabold text-teal-700 bg-white/90 px-1 rounded shadow-xs -mt-3.5">
                {targetCalories} kcal {t('charts.target', 'Target')}
              </span>
            </div>

            {daysData.map((d) => {
              const heightPct = Math.min(100, (d.calories / maxCalories) * 100);
              const isLogged = d.calories > 0;
              return (
                <div key={d.dateStr} className="flex-1 flex flex-col items-center justify-end h-full group">
                  {isLogged ? (
                    <div className="w-full flex flex-col items-center">
                      <span className="text-[10px] font-extrabold text-[#223030] mb-1 opacity-0 group-hover:opacity-100 transition whitespace-nowrap bg-[#E8D9CD] px-1 rounded">
                        {d.calories}
                      </span>
                      <div
                        className="w-full max-w-[36px] bg-gradient-to-t from-teal-700 to-teal-500 hover:from-teal-800 hover:to-teal-600 rounded-t-xl transition-all"
                        style={{ height: `${Math.max(8, heightPct)}%` }}
                      />
                    </div>
                  ) : (
                    <div className="w-full max-w-[36px] h-6 border-2 border-dashed border-[#BBA58F]/40 rounded-t-xl flex items-center justify-center">
                      <span className="text-[8px] font-bold text-[#523D35]/50">--</span>
                    </div>
                  )}
                  <span className="text-[10px] font-bold text-[#223030] mt-2 block">{d.dayLabel}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Macronutrients Trend View */}
      {activeTab === 'macros' && (
        <div className="pt-2">
          <div className="flex items-center gap-4 text-xs font-bold mb-3">
            <span className="flex items-center gap-1.5 text-[#0D9488]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0D9488]" />
              {t('macro.protein', 'Protein (g)')}
            </span>
            <span className="flex items-center gap-1.5 text-[#D97706]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
              {t('macro.carbohydrates', 'Carbs (g)')}
            </span>
            <span className="flex items-center gap-1.5 text-[#E11D48]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E11D48]" />
              {t('macro.fat', 'Fat (g)')}
            </span>
          </div>

          <div className="relative h-48 flex items-end justify-between gap-3 px-1 border-b border-[#BBA58F]/30 pb-2">
            {daysData.map((d) => {
              const maxGram = 300;
              const pHeight = Math.min(100, (d.protein / maxGram) * 100);
              const cHeight = Math.min(100, (d.carbs / maxGram) * 100);
              const fHeight = Math.min(100, (d.fat / maxGram) * 100);
              const isLogged = d.protein > 0 || d.carbs > 0 || d.fat > 0;

              return (
                <div key={d.dateStr} className="flex-1 flex flex-col items-center justify-end h-full">
                  {isLogged ? (
                    <div className="w-full flex items-end justify-center gap-1 h-full">
                      <div
                        className="w-2 sm:w-2.5 bg-[#0D9488] rounded-t-md"
                        style={{ height: `${Math.max(6, pHeight)}%` }}
                        title={`Protein: ${d.protein}g`}
                      />
                      <div
                        className="w-2 sm:w-2.5 bg-[#D97706] rounded-t-md"
                        style={{ height: `${Math.max(6, cHeight)}%` }}
                        title={`Carbs: ${d.carbs}g`}
                      />
                      <div
                        className="w-2 sm:w-2.5 bg-[#E11D48] rounded-t-md"
                        style={{ height: `${Math.max(6, fHeight)}%` }}
                        title={`Fat: ${d.fat}g`}
                      />
                    </div>
                  ) : (
                    <div className="w-8 h-6 border-2 border-dashed border-[#BBA58F]/40 rounded-t-md flex items-center justify-center">
                      <span className="text-[8px] font-bold text-[#523D35]/50">--</span>
                    </div>
                  )}
                  <span className="text-[10px] font-bold text-[#223030] mt-2 block">{d.dayLabel}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Hydration Trend View */}
      {activeTab === 'hydration' && (
        <div className="pt-2">
          <div className="relative h-48 flex items-end justify-between gap-2 px-1 border-b border-[#BBA58F]/30 pb-2">
            {/* Target Line */}
            <div
              className="absolute left-0 right-0 border-t-2 border-dashed border-cyan-500/60 pointer-events-none z-10 flex items-center justify-end pr-1"
              style={{ bottom: `${(targetWaterMl / maxWater) * 100}%` }}
            >
              <span className="text-[9px] font-extrabold text-cyan-800 bg-white/90 px-1 rounded shadow-xs -mt-3.5">
                {targetWaterMl} ml {t('charts.target', 'Target')}
              </span>
            </div>

            {daysData.map((d) => {
              const heightPct = Math.min(100, (d.waterMl / maxWater) * 100);
              const isLogged = d.waterMl > 0;
              return (
                <div key={d.dateStr} className="flex-1 flex flex-col items-center justify-end h-full group">
                  {isLogged ? (
                    <div className="w-full flex flex-col items-center">
                      <span className="text-[10px] font-extrabold text-[#223030] mb-1 opacity-0 group-hover:opacity-100 transition whitespace-nowrap bg-cyan-100 px-1 rounded">
                        {d.waterMl} ml
                      </span>
                      <div
                        className="w-full max-w-[36px] bg-gradient-to-t from-cyan-600 to-sky-400 hover:from-cyan-700 hover:to-sky-500 rounded-t-xl transition-all"
                        style={{ height: `${Math.max(8, heightPct)}%` }}
                      />
                    </div>
                  ) : (
                    <div className="w-full max-w-[36px] h-6 border-2 border-dashed border-[#BBA58F]/40 rounded-t-xl flex items-center justify-center">
                      <span className="text-[8px] font-bold text-[#523D35]/50">--</span>
                    </div>
                  )}
                  <span className="text-[10px] font-bold text-[#223030] mt-2 block">{d.dayLabel}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Weight Tracking Trend View */}
      {activeTab === 'weight' && (
        <div className="pt-2">
          {sortedWeights.length < 2 ? (
            <div className="p-4 rounded-2xl bg-[#FBF8F5] border border-[#BBA58F]/25 text-center text-xs text-[#523D35]">
              {t('charts.logMoreData', 'Log at least 2 weight records to view your pregnancy weight gain trajectory.')}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-bold text-[#223030]">
                <span>{t('charts.weightTrend', 'Weight Tracking Trend')} (kg)</span>
                <span className="text-teal-800 bg-teal-50 px-2 py-0.5 rounded-lg border border-teal-200">
                  {sortedWeights[sortedWeights.length - 1].weightKg} kg (Latest)
                </span>
              </div>

              {/* Step / Line Representation */}
              <div className="p-4 rounded-2xl bg-[#FBF8F5] border border-[#BBA58F]/25 space-y-2">
                {sortedWeights.slice(-5).map((w, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs py-1 border-b border-[#BBA58F]/20 last:border-0">
                    <span className="text-[#523D35] font-medium">{w.date}</span>
                    <span className="font-extrabold text-[#223030]">{w.weightKg} kg</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
