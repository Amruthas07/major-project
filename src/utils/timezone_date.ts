/**
 * Centralized Timezone-Safe Date & Time Utilities for PregNutri AI.
 * Default timezone: Asia/Kolkata (IST, UTC+05:30).
 *
 * Always use `getLocalDateStr()` (local_date) instead of `toISOString().split('T')[0]`
 * so meals logged between 00:00 and 05:29 AM IST are attributed to the correct local day.
 */

export const DEFAULT_TIMEZONE = 'Asia/Kolkata';

const KANNADA_MONTHS = [
  'ಜನವರಿ', 'ಫೆಬ್ರವರಿ', 'ಮಾರ್ಚ್', 'ಏಪ್ರಿಲ್', 'ಮೇ', 'ಜೂನ್',
  'ಜುಲೈ', 'ಆಗಸ್ಟ್', 'ಸೆಪ್ಟೆಂಬರ್', 'ಅಕ್ಟೋಬರ್', 'ನವೆಂಬರ್', 'ಡಿಸೆಂಬರ್'
];

const ENGLISH_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

/**
 * Returns YYYY-MM-DD in the user's timezone (defaults to Asia/Kolkata).
 */
export function getLocalDateStr(
  dateInput: Date | string | number = new Date(),
  timeZone: string = DEFAULT_TIMEZONE
): string {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    return getLocalDateStr(new Date(), timeZone);
  }
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    const parts = formatter.formatToParts(d);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    if (y && m && day) return `${y}-${m}-${day}`;
    return formatter.format(d);
  } catch {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
}

/**
 * Adds deltaDays to a YYYY-MM-DD local_date string purely in calendar math (DST/TZ safe).
 */
export function addCalendarDays(dateStr: string, deltaDays: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return dateStr;
  const ms = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) + deltaDays * 86400000;
  const target = new Date(ms);
  const y = target.getUTCFullYear();
  const m = String(target.getUTCMonth() + 1).padStart(2, '0');
  const d = String(target.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayLocalDateStr(now: Date = new Date(), timeZone: string = DEFAULT_TIMEZONE): string {
  return addCalendarDays(getLocalDateStr(now, timeZone), -1);
}

/**
 * Returns the Monday (start of week) YYYY-MM-DD for the week containing `now` in `timeZone`.
 */
export function getWeekStartLocalDateStr(now: Date = new Date(), timeZone: string = DEFAULT_TIMEZONE): string {
  const today = getLocalDateStr(now, timeZone);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(today);
  if (!match) return today;
  const utcDay = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))).getUTCDay(); // 0=Sun..6=Sat
  const daysFromMonday = utcDay === 0 ? 6 : utcDay - 1;
  return addCalendarDays(today, -daysFromMonday);
}

/**
 * Returns the 1st of the current month YYYY-MM-DD in `timeZone`.
 */
export function getMonthStartLocalDateStr(now: Date = new Date(), timeZone: string = DEFAULT_TIMEZONE): string {
  const today = getLocalDateStr(now, timeZone);
  return `${today.slice(0, 7)}-01`;
}

/**
 * Formats a UTC ISO timestamp as a human-readable time in the user's timezone (e.g. "12:40 AM").
 */
export function formatTimeInTimeZone(
  isoOrDate: string | Date,
  timeZone: string = DEFAULT_TIMEZONE,
  lang: string = 'en'
): string {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(lang === 'kn' ? 'kn-IN' : 'en-IN', {
      timeZone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).format(d);
  } catch {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}

/**
 * Formats a YYYY-MM-DD date string into localized display form.
 * Example (kn): "13 ಡಿಸೆಂಬರ್ 2026"
 * Example (en): "13 December 2026"
 */
export function formatLocalizedLocalDate(dateStr: string, lang: string = 'en'): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  if (!match) return dateStr || '';
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIdx < 0 || monthIdx > 11) return dateStr;
  const monthName = lang === 'kn' ? KANNADA_MONTHS[monthIdx] : ENGLISH_MONTHS[monthIdx];
  return `${day} ${monthName} ${year}`;
}

/**
 * Returns relative day age in plain English or Kannada from a YYYY-MM-DD date.
 */
export function describeDaysAgo(
  dateStr: string,
  now: Date = new Date(),
  lang: string = 'en',
  timeZone: string = DEFAULT_TIMEZONE
): { daysAgo: number; label: string } {
  const today = getLocalDateStr(now, timeZone);
  const tMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(today);
  const dMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!tMatch || !dMatch) return { daysAgo: 0, label: '' };
  const tMs = Date.UTC(Number(tMatch[1]), Number(tMatch[2]) - 1, Number(tMatch[3]));
  const dMs = Date.UTC(Number(dMatch[1]), Number(dMatch[2]) - 1, Number(dMatch[3]));
  const diff = Math.round((tMs - dMs) / 86400000);
  if (lang === 'kn') {
    if (diff <= 0) return { daysAgo: 0, label: 'ಇಂದು' };
    if (diff === 1) return { daysAgo: 1, label: 'ನಿನ್ನೆ' };
    return { daysAgo: diff, label: `${diff} ದಿನಗಳ ಹಿಂದೆ` };
  }
  if (diff <= 0) return { daysAgo: 0, label: 'today' };
  if (diff === 1) return { daysAgo: 1, label: '1 day ago' };
  return { daysAgo: diff, label: `${diff} days ago` };
}

/**
 * Builds canonical timestamp fields when creating a meal log record.
 * Stores both UTC ISO timestamp and `local_date` in the user's timezone.
 */
export function buildMealTimestampFields(
  eatenAt: Date = new Date(),
  timeZone: string = DEFAULT_TIMEZONE,
  lang: string = 'en'
): { timestamp: string; local_date: string; date: string; time: string; timezone: string } {
  const local_date = getLocalDateStr(eatenAt, timeZone);
  return {
    timestamp: eatenAt.toISOString(),
    local_date,
    date: local_date,
    time: formatTimeInTimeZone(eatenAt, timeZone, lang),
    timezone: timeZone
  };
}
