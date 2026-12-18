import React, { useMemo } from 'react';
import { Calendar, CheckCircle2, Clock, Sparkles, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../../services/language_service';

interface TrimesterTimelineChartProps {
  currentWeek?: number | null;
  expectedDueDate?: string;
  isOverdue?: boolean;
  isPregnancyEnded?: boolean;
  className?: string;
}

export const TrimesterTimelineChart: React.FC<TrimesterTimelineChartProps> = ({
  currentWeek = null,
  expectedDueDate,
  isOverdue,
  isPregnancyEnded = false,
  className = ''
}) => {
  const { t, currentLanguageCode } = useLanguage();

  const hasWeek = typeof currentWeek === 'number' && currentWeek > 0;
  const displayWeek = hasWeek ? currentWeek : 0;
  const clampedWeek = hasWeek ? Math.max(1, Math.min(40, displayWeek)) : 0;
  const remainingWeeks = hasWeek ? Math.max(0, 40 - displayWeek) : null;
  const progressPct = hasWeek ? Math.min(100, Math.round((displayWeek / 40) * 100)) : 0;
  const overdue = Boolean(isOverdue ?? (hasWeek && displayWeek > 40));

  // Canonical Trimester Cutoffs:
  // 1st: 1–13, 2nd: 14–27, 3rd: 28–40+
  const trimesters = useMemo(() => [
    {
      id: 'T1',
      nameKey: 'charts.trimester1Name',
      defaultName: '1st Trimester',
      weeks: '1–13',
      startWeek: 1,
      endWeek: 13,
      isCompleted: hasWeek && displayWeek > 13,
      isCurrent: hasWeek && displayWeek >= 1 && displayWeek <= 13
    },
    {
      id: 'T2',
      nameKey: 'charts.trimester2Name',
      defaultName: '2nd Trimester',
      weeks: '14–27',
      startWeek: 14,
      endWeek: 27,
      isCompleted: hasWeek && displayWeek > 27,
      isCurrent: hasWeek && displayWeek >= 14 && displayWeek <= 27
    },
    {
      id: 'T3',
      nameKey: 'charts.trimester3Name',
      defaultName: '3rd Trimester',
      weeks: '28–40',
      startWeek: 28,
      endWeek: 40,
      isCompleted: hasWeek && displayWeek >= 40 && !overdue,
      isCurrent: hasWeek && displayWeek >= 28
    }
  ], [hasWeek, displayWeek, overdue]);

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
          { day: 'numeric', month: 'short', year: 'numeric' }
        );
      }
    } catch {
      // fallback
    }
    return expectedDueDate;
  }, [expectedDueDate, currentLanguageCode, t]);

  return (
    <div className={`p-5 sm:p-6 bg-white/90 backdrop-blur-sm rounded-3xl border border-[#BBA58F]/30 shadow-sm space-y-5 ${className}`}>
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#BBA58F]/20">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-black text-[#223030]">
              {hasWeek ? `${t('common.week', 'Week')} ${displayWeek} of 40` : t('stage.missing_badge', 'Pregnancy Stage Not Set')}
            </span>
            {hasWeek && (
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold border ${
                overdue
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : 'bg-teal-50 text-teal-800 border-teal-200'
              }`}>
                {overdue ? t('stage.overdue_badge', 'Overdue — Contact Doctor') : `${progressPct}% ${t('common.completed', 'Completed')}`}
              </span>
            )}
          </div>
          <p className="text-xs font-semibold text-[#523D35]/80 mt-0.5">
            {isPregnancyEnded
              ? t('stage.stopped', 'Pregnancy tracking ended')
              : !hasWeek
              ? t('stage.addDates', 'Enter your LMP or Due Date to track trimester progress')
              : overdue
              ? t('stage.overdue_title', 'You are past 40 weeks — please contact your doctor promptly.')
              : `${remainingWeeks} ${t('charts.remainingWeeks', 'weeks remaining')}`}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-[#223030] bg-[#FBF8F5] px-3 py-1.5 rounded-2xl border border-[#BBA58F]/25 self-start sm:self-auto">
          {overdue ? (
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          ) : (
            <Calendar className="w-4 h-4 text-rose-500 shrink-0" />
          )}
          <span>{t('charts.expectedDueDate', 'Expected Due Date')}:</span>
          <span className="text-rose-700">{formattedDueDate}</span>
        </div>
      </div>

      {/* 3-Trimester Segmented Progress Bar */}
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {trimesters.map((tItem) => {
            let fillPct = 0;
            if (hasWeek) {
              if (clampedWeek >= tItem.endWeek) {
                fillPct = 100;
              } else if (clampedWeek >= tItem.startWeek) {
                fillPct = Math.round(((clampedWeek - tItem.startWeek + 1) / (tItem.endWeek - tItem.startWeek + 1)) * 100);
              }
            }

            return (
              <div key={tItem.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className={tItem.isCurrent ? 'text-teal-800 font-black' : 'text-[#523D35]/80'}>
                    {t(tItem.nameKey, tItem.defaultName)}
                  </span>
                  <span className="text-[#523D35]/60 text-[10px]">W{tItem.weeks}</span>
                </div>
                <div className="h-2.5 w-full bg-[#E8D9CD]/40 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      tItem.isCurrent
                        ? overdue
                          ? 'bg-gradient-to-r from-amber-500 to-red-500'
                          : 'bg-gradient-to-r from-teal-600 to-teal-400'
                        : tItem.isCompleted
                        ? 'bg-teal-700'
                        : 'bg-transparent'
                    }`}
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Trimester Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
        {trimesters.map((tItem) => (
          <div
            key={tItem.id}
            className={`p-3 rounded-2xl border transition ${
              tItem.isCurrent
                ? 'bg-teal-50/70 border-teal-300 ring-1 ring-teal-200'
                : tItem.isCompleted
                ? 'bg-[#FBF8F5] border-teal-200/60'
                : 'bg-[#FBF8F5] border-[#BBA58F]/25 opacity-70'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-[#223030]">
                {t(tItem.nameKey, tItem.defaultName)}
              </span>
              {tItem.isCompleted ? (
                <CheckCircle2 className="w-4 h-4 text-teal-600" />
              ) : tItem.isCurrent ? (
                <Sparkles className="w-4 h-4 text-teal-600 animate-pulse" />
              ) : (
                <Clock className="w-4 h-4 text-[#BBA58F]" />
              )}
            </div>
            <p className="text-[11px] text-[#523D35]/80">
              {tItem.weeks} {t('common.weeks', 'Weeks')}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
