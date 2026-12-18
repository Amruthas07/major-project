import React, { useMemo } from 'react';
import { Baby, Calendar, Sparkles, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../../services/language_service';
import { getTrimesterFromWeek, getTrimesterNumber } from '../../utils/pregnancy_stage';

interface PregnancyDonutChartProps {
  currentWeek?: number | null;
  expectedDueDate?: string;
  isOverdue?: boolean;
  isPregnancyEnded?: boolean;
  pregnancyStatus?: 'active' | 'delivered' | 'ended';
  className?: string;
}

export const PregnancyDonutChart: React.FC<PregnancyDonutChartProps> = ({
  currentWeek = null,
  expectedDueDate,
  isOverdue,
  isPregnancyEnded = false,
  pregnancyStatus = 'active',
  className = ''
}) => {
  const { t, currentLanguageCode } = useLanguage();

  const totalWeeks = 40;
  const hasWeek = typeof currentWeek === 'number' && currentWeek > 0;
  const displayWeek = hasWeek ? currentWeek : 0;
  const clampedWeek = hasWeek ? Math.max(1, Math.min(totalWeeks, displayWeek)) : 0;
  const progressPct = hasWeek ? Math.min(100, Math.round((displayWeek / totalWeeks) * 100)) : 0;
  const remainingWeeks = hasWeek ? Math.max(0, totalWeeks - displayWeek) : null;
  const overdue = Boolean(isOverdue ?? (hasWeek && displayWeek > 40));

  const currentTrimester = useMemo(() => {
    if (!hasWeek) return null;
    return getTrimesterFromWeek(displayWeek);
  }, [hasWeek, displayWeek]);

  const trimesterLabel = useMemo(() => {
    if (isPregnancyEnded) {
      return pregnancyStatus === 'delivered'
        ? t('stage.delivered_badge', 'Delivery Recorded')
        : t('stage.ended_badge', 'Pregnancy Tracking Ended');
    }
    if (!currentTrimester) {
      return t('stage.missing_badge', 'Enter LMP or Due Date');
    }
    const num = getTrimesterNumber(currentTrimester);
    if (num === 1) return t('charts.trimester1', '1st Trimester (Weeks 1–13)');
    if (num === 2) return t('charts.trimester2', '2nd Trimester (Weeks 14–27)');
    if (overdue) return t('charts.trimester3Overdue', '3rd Trimester (Overdue — Contact Doctor)');
    return t('charts.trimester3', '3rd Trimester (Weeks 28–40)');
  }, [currentTrimester, isPregnancyEnded, pregnancyStatus, overdue, t]);

  // SVG circular dimensions
  const size = 180;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clampedWeek / totalWeeks) * circumference;

  const formattedDueDate = useMemo(() => {
    if (!expectedDueDate) {
      return t('stage.notSet', 'Not set');
    }
    try {
      const parsed = expectedDueDate.includes('T')
        ? new Date(expectedDueDate)
        : new Date(`${expectedDueDate}T00:00:00`);
      if (!isNaN(parsed.getTime())) {
        return parsed.toLocaleDateString(
          currentLanguageCode === 'kn' ? 'kn-IN' : currentLanguageCode === 'hi' ? 'hi-IN' : 'en-IN',
          {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
          }
        );
      }
    } catch {
      // fallback to raw string
    }
    return expectedDueDate;
  }, [expectedDueDate, currentLanguageCode, t]);

  return (
    <div className={`p-5 bg-white/90 backdrop-blur-sm rounded-3xl border border-[#BBA58F]/30 shadow-sm transition hover:shadow-md ${className}`}>
      <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-[#BBA58F]/20">
        <div className="flex items-center gap-2.5">
          <div className={`w-9 h-9 rounded-2xl border flex items-center justify-center shadow-xs ${
            overdue
              ? 'bg-amber-50 border-amber-200 text-amber-700'
              : 'bg-teal-50 border-teal-200 text-teal-700'
          }`}>
            {overdue ? <AlertTriangle className="w-5 h-5" /> : <Baby className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#223030]">
              {t('charts.pregnancyProgress', 'Pregnancy Progress')}
            </h3>
            <p className={`text-[11px] font-semibold ${overdue ? 'text-amber-800' : 'text-teal-800'}`}>
              {trimesterLabel}
            </p>
          </div>
        </div>
        <span className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full border ${
          overdue
            ? 'bg-amber-100 text-amber-900 border-amber-300'
            : 'bg-[#E8D9CD]/50 text-[#523D35] border-[#BBA58F]/30'
        }`}>
          {hasWeek ? `${progressPct}% ${t('common.complete', 'Complete')}` : t('stage.pendingSetup', 'Dates Needed')}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-around gap-6">
        {/* Interactive SVG Circular Donut */}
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
              stroke={overdue ? 'url(#pregnancyOverdueGrad)' : 'url(#pregnancyGrad)'}
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
              className="transition-all duration-1000 ease-out"
            />
            <defs>
              <linearGradient id="pregnancyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0D9488" />
                <stop offset="50%" stopColor="#14B8A6" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
              <linearGradient id="pregnancyOverdueGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#DC2626" />
              </linearGradient>
            </defs>
          </svg>

          {/* Center Content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none pointer-events-none px-4">
            <span className="text-[10px] font-bold tracking-wider uppercase text-[#523D35]/80">
              {t('common.week', 'Week')}
            </span>
            <div className="flex items-baseline gap-0.5">
              <span className="text-3xl font-black text-[#223030] tracking-tight">
                {hasWeek ? displayWeek : '--'}
              </span>
              <span className="text-sm font-bold text-[#523D35]/60">/{totalWeeks}</span>
            </div>
            <span className={`text-[10px] font-semibold mt-0.5 flex items-center gap-1 ${
              overdue ? 'text-amber-700' : 'text-teal-700'
            }`}>
              <Sparkles className={`w-3 h-3 ${overdue ? 'text-amber-600' : 'text-teal-600'}`} />
              {isPregnancyEnded
                ? t('stage.stopped', 'Tracking ended')
                : !hasWeek
                ? t('stage.addDates', 'Add LMP / EDD')
                : overdue
                ? t('stage.overdueShort', 'Overdue — call doctor')
                : `${remainingWeeks} ${t('charts.remainingWeeks', 'weeks left')}`}
            </span>
          </div>
        </div>

        {/* Milestone & Metrics Breakdown */}
        <div className="flex-1 w-full space-y-2.5 max-w-xs">
          <div className="p-2.5 rounded-2xl bg-[#FBF8F5] border border-[#BBA58F]/25 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#523D35]">
              {t('charts.completedWeeks', 'Completed Weeks')}
            </span>
            <span className="text-xs font-black text-[#223030] bg-white px-2 py-0.5 rounded-lg border border-[#BBA58F]/20">
              {hasWeek ? `${displayWeek} ${t('common.weeks', 'Weeks')}` : '--'}
            </span>
          </div>

          <div className="p-2.5 rounded-2xl bg-[#FBF8F5] border border-[#BBA58F]/25 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#523D35]">
              {t('charts.remainingWeeks', 'Remaining Weeks')}
            </span>
            <span className={`text-xs font-black px-2 py-0.5 rounded-lg border ${
              overdue
                ? 'text-amber-900 bg-amber-50 border-amber-300'
                : 'text-teal-800 bg-teal-50 border-teal-200'
            }`}>
              {!hasWeek
                ? '--'
                : overdue
                ? t('stage.overdue', 'Overdue')
                : `${remainingWeeks} ${t('common.weeks', 'Weeks')}`}
            </span>
          </div>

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
