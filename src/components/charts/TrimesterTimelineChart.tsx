import React, { useMemo } from 'react';
import { Calendar, CheckCircle2, Circle, Clock, Sparkles } from 'lucide-react';
import { useLanguage } from '../../services/language_service';
import { PregnancyTrimester } from '../../types';

interface TrimesterTimelineChartProps {
  currentWeek: number;
  expectedDueDate?: string;
  className?: string;
}

export const TrimesterTimelineChart: React.FC<TrimesterTimelineChartProps> = ({
  currentWeek = 24,
  expectedDueDate,
  className = ''
}) => {
  const { t, currentLanguageCode } = useLanguage();

  const clampedWeek = Math.max(1, Math.min(40, currentWeek));
  const remainingWeeks = Math.max(0, 40 - clampedWeek);
  const progressPct = Math.round((clampedWeek / 40) * 100);

  const currentTrimester: PregnancyTrimester = useMemo(() => {
    if (clampedWeek <= 12) return '1st Trimester';
    if (clampedWeek <= 26) return '2nd Trimester';
    return '3rd Trimester';
  }, [clampedWeek]);

  // Trimesters config per user specification:
  // 1st: 1-12, 2nd: 13-26, 3rd: 27-40
  const trimesters = [
    {
      id: 'T1',
      nameKey: 'charts.trimester1',
      defaultName: '1st Trimester',
      weeks: '1–12',
      startWeek: 1,
      endWeek: 12,
      isCompleted: clampedWeek > 12,
      isCurrent: clampedWeek >= 1 && clampedWeek <= 12
    },
    {
      id: 'T2',
      nameKey: 'charts.trimester2',
      defaultName: '2nd Trimester',
      weeks: '13–26',
      startWeek: 13,
      endWeek: 26,
      isCompleted: clampedWeek > 26,
      isCurrent: clampedWeek >= 13 && clampedWeek <= 26
    },
    {
      id: 'T3',
      nameKey: 'charts.trimester3',
      defaultName: '3rd Trimester',
      weeks: '27–40',
      startWeek: 27,
      endWeek: 40,
      isCompleted: clampedWeek >= 40,
      isCurrent: clampedWeek >= 27 && clampedWeek <= 40
    }
  ];

  const formattedDueDate = useMemo(() => {
    if (!expectedDueDate) {
      const today = new Date();
      const daysRemaining = remainingWeeks * 7;
      const targetDate = new Date(today.getTime() + daysRemaining * 86400000);
      return targetDate.toLocaleDateString(
        currentLanguageCode === 'kn' ? 'kn-IN' : currentLanguageCode === 'hi' ? 'hi-IN' : 'en-IN',
        { day: 'numeric', month: 'short', year: 'numeric' }
      );
    }
    try {
      const d = new Date(expectedDueDate);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString(
          currentLanguageCode === 'kn' ? 'kn-IN' : currentLanguageCode === 'hi' ? 'hi-IN' : 'en-IN',
          { day: 'numeric', month: 'short', year: 'numeric' }
        );
      }
    } catch {
      // fallback
    }
    return expectedDueDate;
  }, [expectedDueDate, remainingWeeks, currentLanguageCode]);

  return (
    <div className={`p-5 sm:p-6 bg-white/90 backdrop-blur-sm rounded-3xl border border-[#BBA58F]/30 shadow-sm space-y-5 ${className}`}>
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#BBA58F]/20">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-black text-[#223030]">
              {t('common.week', 'Week')} {clampedWeek} of 40
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-teal-50 text-teal-800 border border-teal-200">
              {progressPct}% {t('common.completed', 'Completed')}
            </span>
          </div>
          <p className="text-xs font-semibold text-[#523D35]/80 mt-0.5">
            {remainingWeeks} {t('charts.remainingWeeks', 'weeks remaining')}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-[#223030] bg-[#FBF8F5] px-3 py-1.5 rounded-2xl border border-[#BBA58F]/25 self-start sm:self-auto">
          <Calendar className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{t('charts.expectedDueDate', 'Expected Due Date')}:</span>
          <span className="text-rose-700">{formattedDueDate}</span>
        </div>
      </div>

      {/* 3-Trimester Segmented Progress Bar */}
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {trimesters.map((tItem) => {
            let fillPct = 0;
            if (clampedWeek >= tItem.endWeek) {
              fillPct = 100;
            } else if (clampedWeek >= tItem.startWeek) {
              fillPct = Math.round(((clampedWeek - tItem.startWeek + 1) / (tItem.endWeek - tItem.startWeek + 1)) * 100);
            }

            return (
              <div key={tItem.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className={tItem.isCurrent ? 'text-teal-800 font-black' : 'text-[#523D35]/80'}>
                    {t(tItem.nameKey, tItem.defaultName)}
                  </span>
                  <span className="text-[#523D35]/60 text-[10px]">W{tItem.weeks}</span>
                </div>
                {/* Track */}
                <div className="h-2.5 w-full bg-[#E8D9CD]/40 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      tItem.isCurrent
                        ? 'bg-gradient-to-r from-teal-600 to-teal-400'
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
