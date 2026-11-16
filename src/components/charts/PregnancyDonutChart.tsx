import React, { useMemo } from 'react';
import { Baby, Calendar, Sparkles, Heart } from 'lucide-react';
import { useLanguage } from '../../services/language_service';
import { PregnancyTrimester } from '../../types';

interface PregnancyDonutChartProps {
  currentWeek: number;
  expectedDueDate?: string;
  className?: string;
}

export const PregnancyDonutChart: React.FC<PregnancyDonutChartProps> = ({
  currentWeek = 24,
  expectedDueDate,
  className = ''
}) => {
  const { t, currentLanguageCode } = useLanguage();

  const totalWeeks = 40;
  const clampedWeek = Math.max(1, Math.min(totalWeeks, currentWeek));
  const progressPct = Math.round((clampedWeek / totalWeeks) * 100);
  const remainingWeeks = Math.max(0, totalWeeks - clampedWeek);

  const currentTrimester: PregnancyTrimester = useMemo(() => {
    if (clampedWeek <= 12) return '1st Trimester';
    if (clampedWeek <= 26) return '2nd Trimester';
    return '3rd Trimester';
  }, [clampedWeek]);

  const trimesterLabel = useMemo(() => {
    if (currentTrimester === '1st Trimester') return t('charts.trimester1', '1st Trimester (Weeks 1–12)');
    if (currentTrimester === '2nd Trimester') return t('charts.trimester2', '2nd Trimester (Weeks 13–26)');
    return t('charts.trimester3', '3rd Trimester (Weeks 27–40)');
  }, [currentTrimester, t]);

  // SVG circular dimensions
  const size = 180;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clampedWeek / totalWeeks) * circumference;

  // Formatted EDD
  const formattedDueDate = useMemo(() => {
    if (!expectedDueDate) {
      const today = new Date();
      const daysRemaining = remainingWeeks * 7;
      const targetDate = new Date(today.getTime() + daysRemaining * 86400000);
      return targetDate.toLocaleDateString(currentLanguageCode === 'kn' ? 'kn-IN' : currentLanguageCode === 'hi' ? 'hi-IN' : 'en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    }
    try {
      const d = new Date(expectedDueDate);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString(currentLanguageCode === 'kn' ? 'kn-IN' : currentLanguageCode === 'hi' ? 'hi-IN' : 'en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        });
      }
    } catch {
      // fallback
    }
    return expectedDueDate;
  }, [expectedDueDate, remainingWeeks, currentLanguageCode]);

  return (
    <div className={`p-5 bg-white/90 backdrop-blur-sm rounded-3xl border border-[#BBA58F]/30 shadow-sm transition hover:shadow-md ${className}`}>
      <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-[#BBA58F]/20">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 shadow-xs">
            <Baby className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#223030]">
              {t('charts.pregnancyProgress', 'Pregnancy Progress')}
            </h3>
            <p className="text-[11px] font-semibold text-teal-800">
              {trimesterLabel}
            </p>
          </div>
        </div>
        <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-[#E8D9CD]/50 text-[#523D35] border border-[#BBA58F]/30">
          {progressPct}% {t('common.complete', 'Complete')}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-around gap-6">
        {/* Interactive SVG Circular Donut */}
        <div className="relative flex items-center justify-center shrink-0">
          <svg width={size} height={size} className="transform -rotate-90">
            {/* Background Track */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="#E8D9CD"
              strokeWidth={strokeWidth}
              fill="transparent"
              className="opacity-40"
            />
            {/* Progress Arc */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="url(#pregnancyGrad)"
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
              className="transition-all duration-1000 ease-out"
            />
            {/* Gradient definition */}
            <defs>
              <linearGradient id="pregnancyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0D9488" />
                <stop offset="50%" stopColor="#14B8A6" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
            </defs>
          </svg>

          {/* Center Content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none pointer-events-none">
            <span className="text-[10px] font-bold tracking-wider uppercase text-[#523D35]/80">
              {t('common.week', 'Week')}
            </span>
            <div className="flex items-baseline gap-0.5">
              <span className="text-3xl font-black text-[#223030] tracking-tight">{clampedWeek}</span>
              <span className="text-sm font-bold text-[#523D35]/60">/{totalWeeks}</span>
            </div>
            <span className="text-[10px] font-semibold text-teal-700 mt-0.5 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-teal-600" />
              {remainingWeeks} {t('charts.remainingWeeks', 'weeks left')}
            </span>
          </div>
        </div>

        {/* Milestone & Metrics Breakdown */}
        <div className="flex-1 w-full space-y-2.5 max-w-xs">
          {/* Completed Weeks Box */}
          <div className="p-2.5 rounded-2xl bg-[#FBF8F5] border border-[#BBA58F]/25 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#523D35]">
              {t('charts.completedWeeks', 'Completed Weeks')}
            </span>
            <span className="text-xs font-black text-[#223030] bg-white px-2 py-0.5 rounded-lg border border-[#BBA58F]/20">
              {clampedWeek} {t('common.weeks', 'Weeks')}
            </span>
          </div>

          {/* Remaining Weeks Box */}
          <div className="p-2.5 rounded-2xl bg-[#FBF8F5] border border-[#BBA58F]/25 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#523D35]">
              {t('charts.remainingWeeks', 'Remaining Weeks')}
            </span>
            <span className="text-xs font-black text-teal-800 bg-teal-50 px-2 py-0.5 rounded-lg border border-teal-200">
              {remainingWeeks} {t('common.weeks', 'Weeks')}
            </span>
          </div>

          {/* Expected Due Date Box */}
          <div className="p-2.5 rounded-2xl bg-[#FBF8F5] border border-[#BBA58F]/25 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#523D35]">
              <Calendar className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              <span>{t('charts.expectedDueDate', 'Expected Due Date')}</span>
            </div>
            <span className="text-xs font-bold text-[#223030]">
              {formattedDueDate}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
