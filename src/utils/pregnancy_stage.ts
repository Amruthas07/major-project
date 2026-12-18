import type { PregnancyTrimester } from '../types/index.ts';

export const PREGNANCY_TOTAL_DAYS = 280;
export const PREGNANCY_TOTAL_WEEKS = 40;
export const OVERDUE_WEEK_THRESHOLD = 40;

export type PregnancyTrackingStatus = 'active' | 'delivered' | 'ended';
export type PregnancyDueDateSource = 'revised_due_date' | 'lmp' | 'due_date' | 'none';

export interface PregnancyStageInput {
  lmpDate?: string | null;
  dueDate?: string | null;
  revisedDueDate?: string | null;
  pregnancyStatus?: PregnancyTrackingStatus | string | null;
  deliveryDate?: string | null;
  endedAt?: string | null;
}

export interface PregnancyStageInfo {
  hasStageData: boolean;
  needsDateInput: boolean;
  isPregnancyEnded: boolean;
  pregnancyStatus: PregnancyTrackingStatus;
  deliveryDate: string | null;
  endedAt: string | null;
  week: number | null;
  trimester: PregnancyTrimester | null;
  trimesterNumber: 1 | 2 | 3 | null;
  trimesterWeekRange: string | null;
  weeksToDelivery: number | null;
  daysToDelivery: number | null;
  pregnancyMonth: number | null;
  progressPercent: number;
  isOverdue: boolean;
  overdueDays: number;
  dueDateSource: PregnancyDueDateSource;
  effectiveLmpDate: string | null;
  effectiveDueDate: string | null;
  remindersActive: boolean;
  referenceDate: string;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function getTodayLocalIsoDate(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDateUtcMs(dateStr?: string | null): number | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return ms;
}

export function isValidIsoDate(dateStr?: string | null): dateStr is string {
  return parseIsoDateUtcMs(dateStr) !== null;
}

export function addDaysIso(dateStr: string, deltaDays: number): string {
  const ms = parseIsoDateUtcMs(dateStr);
  if (ms === null) return '';
  const target = new Date(ms + deltaDays * MS_PER_DAY);
  const y = target.getUTCFullYear();
  const m = String(target.getUTCMonth() + 1).padStart(2, '0');
  const d = String(target.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function diffCalendarDaysIso(startDateStr: string, endDateStr: string): number {
  const startMs = parseIsoDateUtcMs(startDateStr);
  const endMs = parseIsoDateUtcMs(endDateStr);
  if (startMs === null || endMs === null) return 0;
  return Math.round((endMs - startMs) / MS_PER_DAY);
}

export function calculateDueDateFromLmp(lmpDate: string): string {
  return addDaysIso(lmpDate, PREGNANCY_TOTAL_DAYS);
}

export function calculateLmpFromDueDate(dueDate: string): string {
  return addDaysIso(dueDate, -PREGNANCY_TOTAL_DAYS);
}

/**
 * Helper for onboarding/profile inputs only when a user knows their current
 * week but does not remember exact LMP or due date. Immediately materializes
 * real LMP & due dates so the single source of truth stays purely date-based.
 */
export function estimateDatesFromWeek(
  weeks: number,
  referenceDateStr: string = getTodayLocalIsoDate()
): { lmpDate: string; dueDate: string } {
  const safeWeeks = Math.max(1, Math.min(42, Math.round(weeks)));
  const lmpDate = addDaysIso(referenceDateStr, -(safeWeeks * 7));
  const dueDate = calculateDueDateFromLmp(lmpDate);
  return { lmpDate, dueDate };
}

/**
 * Canonical trimester classification:
 * - Weeks 1–13: 1st Trimester
 * - Weeks 14–27: 2nd Trimester
 * - Week 28 onward: 3rd Trimester
 */
export function getTrimesterFromWeek(week: number): PregnancyTrimester {
  const safeWeek = Math.max(1, Math.round(week));
  if (safeWeek <= 13) return '1st Trimester';
  if (safeWeek <= 27) return '2nd Trimester';
  return '3rd Trimester';
}

export function getTrimesterNumber(trimester: PregnancyTrimester): 1 | 2 | 3 {
  if (trimester === '1st Trimester') return 1;
  if (trimester === '2nd Trimester') return 2;
  return 3;
}

export function getTrimesterWeekRange(trimester: PregnancyTrimester): {
  startWeek: number;
  endWeek: number;
  label: string;
} {
  if (trimester === '1st Trimester') {
    return { startWeek: 1, endWeek: 13, label: 'Weeks 1–13' };
  }
  if (trimester === '2nd Trimester') {
    return { startWeek: 14, endWeek: 27, label: 'Weeks 14–27' };
  }
  return { startWeek: 28, endWeek: 40, label: 'Weeks 28–40' };
}

function normalizeStatus(input?: PregnancyStageInput | null): PregnancyTrackingStatus {
  const raw = (input?.pregnancyStatus || '').toString().trim().toLowerCase();
  if (raw === 'delivered') return 'delivered';
  if (raw === 'ended') return 'ended';
  if (raw === 'active') return 'active';
  if (isValidIsoDate(input?.deliveryDate)) return 'delivered';
  if (input?.endedAt) return 'ended';
  return 'active';
}

export function calculatePregnancyStage(
  profile?: PregnancyStageInput | null,
  referenceDateStr: string = getTodayLocalIsoDate()
): PregnancyStageInfo {
  const refDate = isValidIsoDate(referenceDateStr) ? referenceDateStr : getTodayLocalIsoDate();
  const status = normalizeStatus(profile);

  if (status === 'delivered' || status === 'ended') {
    return {
      hasStageData: false,
      needsDateInput: false,
      isPregnancyEnded: true,
      pregnancyStatus: status,
      deliveryDate: isValidIsoDate(profile?.deliveryDate) ? profile!.deliveryDate! : null,
      endedAt: profile?.endedAt || null,
      week: null,
      trimester: null,
      trimesterNumber: null,
      trimesterWeekRange: null,
      weeksToDelivery: null,
      daysToDelivery: null,
      pregnancyMonth: null,
      progressPercent: 0,
      isOverdue: false,
      overdueDays: 0,
      dueDateSource: 'none',
      effectiveLmpDate: null,
      effectiveDueDate: null,
      remindersActive: false,
      referenceDate: refDate
    };
  }

  let effectiveLmpDate: string | null = null;
  let effectiveDueDate: string | null = null;
  let dueDateSource: PregnancyDueDateSource = 'none';

  // Strict precedence:
  // 1. Doctor's revised due date
  // 2. Last Menstrual Period (LMP)
  // 3. Original due date (LMP = due date - 280 days)
  if (isValidIsoDate(profile?.revisedDueDate)) {
    effectiveDueDate = profile!.revisedDueDate!.trim();
    effectiveLmpDate = calculateLmpFromDueDate(effectiveDueDate);
    dueDateSource = 'revised_due_date';
  } else if (isValidIsoDate(profile?.lmpDate)) {
    effectiveLmpDate = profile!.lmpDate!.trim();
    effectiveDueDate = calculateDueDateFromLmp(effectiveLmpDate);
    dueDateSource = 'lmp';
  } else if (isValidIsoDate(profile?.dueDate)) {
    effectiveDueDate = profile!.dueDate!.trim();
    effectiveLmpDate = calculateLmpFromDueDate(effectiveDueDate);
    dueDateSource = 'due_date';
  }

  if (!effectiveLmpDate || !effectiveDueDate) {
    return {
      hasStageData: false,
      needsDateInput: true,
      isPregnancyEnded: false,
      pregnancyStatus: 'active',
      deliveryDate: null,
      endedAt: null,
      week: null,
      trimester: null,
      trimesterNumber: null,
      trimesterWeekRange: null,
      weeksToDelivery: null,
      daysToDelivery: null,
      pregnancyMonth: null,
      progressPercent: 0,
      isOverdue: false,
      overdueDays: 0,
      dueDateSource: 'none',
      effectiveLmpDate: null,
      effectiveDueDate: null,
      remindersActive: true,
      referenceDate: refDate
    };
  }

  const rawElapsedDays = diffCalendarDaysIso(effectiveLmpDate, refDate);
  const clampedElapsedDays = Math.max(0, rawElapsedDays);
  const week = clampedElapsedDays <= 7 ? 1 : Math.ceil(clampedElapsedDays / 7);
  const trimester = getTrimesterFromWeek(week);
  const trimesterNumber = getTrimesterNumber(trimester);
  const trimesterWeekRange = getTrimesterWeekRange(trimester).label;

  const rawDaysRemaining = diffCalendarDaysIso(refDate, effectiveDueDate);
  const daysToDelivery = Math.max(0, rawDaysRemaining);
  const weeksToDelivery = Math.max(0, PREGNANCY_TOTAL_WEEKS - week);
  const isOverdue = week > OVERDUE_WEEK_THRESHOLD;
  const overdueDays = rawDaysRemaining < 0 ? Math.abs(rawDaysRemaining) : 0;
  const pregnancyMonth = Math.max(1, Math.min(9, Math.ceil(week / 4.44)));
  const progressPercent = Math.min(100, Math.max(0, Math.round((week / PREGNANCY_TOTAL_WEEKS) * 100)));

  return {
    hasStageData: true,
    needsDateInput: false,
    isPregnancyEnded: false,
    pregnancyStatus: 'active',
    deliveryDate: null,
    endedAt: null,
    week,
    trimester,
    trimesterNumber,
    trimesterWeekRange,
    weeksToDelivery,
    daysToDelivery,
    pregnancyMonth,
    progressPercent,
    isOverdue,
    overdueDays,
    dueDateSource,
    effectiveLmpDate,
    effectiveDueDate,
    remindersActive: true,
    referenceDate: refDate
  };
}

export function calculatePregnancyWeekForDate(
  profile: PregnancyStageInput | null | undefined,
  targetDateStr: string
): number | null {
  const stage = calculatePregnancyStage(profile, targetDateStr);
  return stage.hasStageData ? stage.week : null;
}

export function isReminderActiveForStage(stage: PregnancyStageInfo): boolean {
  return !stage.isPregnancyEnded;
}

export function getNextMidnightDelayMs(now: Date = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    1,
    0
  );
  return Math.max(1000, nextMidnight.getTime() - now.getTime());
}
