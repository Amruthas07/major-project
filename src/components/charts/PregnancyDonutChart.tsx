import React, { useMemo } from 'react';
import { Baby, Calendar, Sparkles, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../../services/language_service';
import {
  getTrimesterFromWeek,
  getTrimesterNumber,
  PregnancyTermStatus
} from '../../utils/pregnancy_stage';
import { getIntlLocale } from '../../utils/date_utils';

interface PregnancyDonutChartProps {
  currentWeek?: number | null;
  gestationalAgeShort?: string | null;
  daysToDelivery?: number | null;
  overdueDays?: number;
  termStatus?: PregnancyTermStatus;
  termStatusLabel?: string;
  termStatusDetail?: string;
  expectedDueDate?: string;
  isOverdue?: boolean;
  isPregnancyEnded?: boolean;
  pregnancyStatus?: 'active' | 'delivered' | 'ended';
  className?: string;
}

export const PregnancyDonutChart: React.FC<PregnancyDonutChartProps> = ({
  currentWeek = null,
  gestationalAgeShort,
  daysToDelivery,
  overdueDays = 0,
  termStatus = 'none',
  termStatusLabel,
  termStatusDetail,
  expectedDueDate,
  isOverdue,
  isPregnancyEnded = false,
  pregnancyStatus = 'active',
  className = ''
}) => {
  const { t, currentLanguageCode } = useLanguage();

  const totalWeeks = 40;
  const hasWeek = typeof currentWeek === 'number' && currentWeek >= 0;
  const displayWeek = hasWeek ? currentWeek : 0;
  const clampedWeek = hasWeek ? Math.max(0, Math.min(totalWeeks, displayWeek)) : 0;
  const progressPct = hasWeek ? Math.min(100, Math.round((clampedWeek / totalWeeks) * 100)) : 0;
  const remainingWeeks = hasWeek ? Math.max(0, totalWeeks - displayWeek) : null;
  const isUrgent = termStatus === 'post_term_urgent';
  const isPastDue = termStatus === 'past_due' || Boolean(isOverdue && !isUrgent);

  const gaLabel = gestationalAgeShort || (hasWeek ? `${displayWeek}w 0d` : '--');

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
    if (isUrgent) return `${t('trimester.3rd', '3rd Trimester')} • ${t('charts.contactDoctorToday', 'Contact doctor today')}`;
    if (isPastDue) return `${t('trimester.3rd', '3rd Trimester')} • ${t('stage.past_due_calm_badge', 'Past Due Date')}`;
    if (termStatus === 'due_today') return `${t('trimester.3rd', '3rd Trimester')} • ${t('stage.dueToday', 'Due today')}`;
    if (termStatus === 'full_term') return `${t('trimester.3rd', '3rd Trimester')} • ${t('stage.fullTerm', 'Full term')}`;
    return t('charts.trimester3', '3rd Trimester (Weeks 28–40)');
  }, [currentTrimester, isPregnancyEnded, pregnancyStatus, isUrgent, isPastDue, termStatus, t]);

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
        return parsed.toLocaleDateString(getIntlLocale(currentLanguageCode), {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        });
      }
    } catch {
      // fallback to raw string
    }
    return expectedDueDate;
  }, [expectedDueDate, currentLanguageCode, t]);

  const statusBadgeText = useMemo(() => {
    if (isPregnancyEnded) return t('stage.stopped', 'Tracking ended');
    if (!hasWeek) return t('stage.pendingSetup', 'Dates Needed');
    if (termStatus === 'due_today') return t('stage.dueToday', 'Due today');
    if (termStatus === 'full_term') return t('stage.fullTerm', 'Full term');
    if (isUrgent) return t('charts.contactDoctorToday', 'Contact doctor today');
    if (isPastDue) return `${overdueDays} ${t('common.dayPlural', 'days')} ${t('charts.pastDueShort', 'past due')}`;
    return `${progressPct}% ${t('common.complete', 'Complete')}`;
  }, [isPregnancyEnded, hasWeek, termStatus, isUrgent, isPastDue, overdueDays, progressPct, t]);

  const centerSubLabel = useMemo(() => {
    if (isPregnancyEnded) return t('stage.stopped', 'Tracking ended');
    if (!hasWeek) return t('stage.addDates', 'Add LMP / EDD');
    if (termStatus === 'due_today') return t('stage.dueToday', 'Due today');
    if (termStatus === 'full_term' && typeof daysToDelivery === 'number') {
      return `${daysToDelivery} ${daysToDelivery === 1 ? t('common.daySingular', 'day') : t('common.dayPlural', 'days')} ${t('notif.toDueDate', 'to due date')}`;
    }
    if (isUrgent) return t('charts.contactDoctorToday', 'Call doctor today');
    if (isPastDue) return `${overdueDays} ${t('common.dayPlural', 'days')} ${t('charts.pastDueShort', 'past due')}`;
    if (typeof daysToDelivery === 'number') {
      return `${daysToDelivery} ${daysToDelivery === 1 ? t('common.daySingular', 'day') : t('common.dayPlural', 'days')} ${t('notif.toDueDate', 'to due date')}`;
    }
    return `${remainingWeeks} ${t('charts.remainingWeeks', 'weeks left')}`;
  }, [isPregnancyEnded, hasWeek, termStatus, daysToDelivery, isUrgent, isPastDue, overdueDays, remainingWeeks, t]);

  return (
    <div className={`p-5 bg-white/90 backdrop-blur-sm rounded-3xl border border-[#BBA58F]/30 shadow-sm transition hover:shadow-md ${className}`}>
      <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-[#BBA58F]/20">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-2xl border flex items-center justify-center shadow-xs ${
              isUrgent
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : isPastDue
                ? 'bg-[#FBF6EE] border-[#BBA58F]/60 text-[#523D35]'
                : 'bg-teal-50 border-teal-200 text-teal-700'
            }`}
          >
            {isUrgent ? <AlertTriangle className="w-5 h-5" /> : <Baby className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#223030]">
              {t('charts.pregnancyProgress', 'Pregnancy Progress')}
            </h3>
            <p className={`text-[11px] font-semibold ${isUrgent ? 'text-rose-700' : 'text-teal-800'}`}>
              {trimesterLabel}
            </p>
          </div>
        </div>
        <span
          className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full border ${
            isUrgent
              ? 'bg-rose-100 text-rose-900 border-rose-300'
              : isPastDue
              ? 'bg-[#FBF6EE] text-[#523D35] border-[#BBA58F]'
              : 'bg-[#E8D9CD]/50 text-[#523D35] border-[#BBA58F]/30'
          }`}
        >
          {statusBadgeText}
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
              stroke={isUrgent ? 'url(#pregnancyUrgentGrad)' : 'url(#pregnancyGrad)'}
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
              <linearGradient id="pregnancyUrgentGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#E11D48" />
                <stop offset="100%" stopColor="#BE123C" />
              </linearGradient>
            </defs>
          </svg>

          {/* Center Content — shows exact gestational age (e.g. 39w 6d), never conflates 40/40 + Overdue */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none pointer-events-none px-4">
            <span className="text-[10px] font-bold tracking-wider uppercase text-[#523D35]/80">
              {t('common.gestationalAge', 'Gestational Age')}
            </span>
            <span className="text-3xl font-black text-[#223030] tracking-tight mt-0.5">
              {gaLabel}
            </span>
            <span
              className={`text-[10px] font-semibold mt-1 flex items-center gap-1 ${
                isUrgent ? 'text-rose-700' : isPastDue ? 'text-[#523D35]' : 'text-teal-700'
              }`}
            >
              <Sparkles className={`w-3 h-3 ${isUrgent ? 'text-rose-600' : isPastDue ? 'text-[#8C705F]' : 'text-teal-600'}`} />
              {centerSubLabel}
            </span>
          </div>
        </div>

        {/* Milestone & Metrics Breakdown */}
        <div className="flex-1 w-full space-y-2.5 max-w-xs">
          <div className="p-2.5 rounded-2xl bg-[#FBF8F5] border border-[#BBA58F]/25 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#523D35]">
              {t('charts.currentStage', 'Current Stage')}
            </span>
            <span className="text-xs font-black text-[#223030] bg-white px-2 py-0.5 rounded-lg border border-[#BBA58F]/20">
              {hasWeek ? gaLabel : '--'}
            </span>
          </div>

          <div className="p-2.5 rounded-2xl bg-[#FBF8F5] border border-[#BBA58F]/25 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#523D35]">
              {isPastDue || isUrgent
                ? t('stage.statusLabel', 'Status')
                : t('charts.countdown', 'Countdown')}
            </span>
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-lg border text-right ${
                isUrgent
                  ? 'text-rose-900 bg-rose-50 border-rose-300'
                  : isPastDue
                  ? 'text-[#523D35] bg-[#FBF6EE] border-[#BBA58F]'
                  : 'text-teal-800 bg-teal-50 border-teal-200'
              }`}
            >
              {!hasWeek
                ? '--'
                : termStatus === 'due_today'
                ? t('stage.dueToday', 'Due today')
                : isUrgent
                ? t('charts.contactDoctorToday', 'Contact doctor today')
                : isPastDue
                ? `${overdueDays} ${overdueDays === 1 ? t('common.daySingular', 'day') : t('common.dayPlural', 'days')} ${t('charts.pastDueShort', 'past due')}`
                : typeof daysToDelivery === 'number'
                ? `${daysToDelivery} ${daysToDelivery === 1 ? t('common.daySingular', 'day') : t('common.dayPlural', 'days')} ${t('notif.toDueDate', 'to due date')}`
                : termStatusLabel || `${remainingWeeks} ${t('charts.remainingWeeks', 'weeks left')}`}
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

          {hasWeek && (isPastDue || isUrgent) && termStatusDetail && (
            <p className={`text-[11px] px-2.5 py-1.5 rounded-xl border ${
              isUrgent
                ? 'bg-rose-50 text-rose-900 border-rose-200 font-semibold'
                : 'bg-[#FBF6EE] text-[#523D35] border-[#BBA58F]/50'
            }`}>
              {termStatusDetail}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
