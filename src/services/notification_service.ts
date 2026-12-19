/**
 * Notification Service for PregNutri AI
 * Handles browser Web Notifications, quiet hours, preference defaults,
 * smart in-app reminder generation, and cross-tab deduplication.
 *
 * Honest Notification Disclosure:
 * - App Open (Foreground): In-app Notification Centre + banner + optional browser notification.
 * - App in Background (Tab minimized / open): Native browser notifications fire via Web Notification API.
 * - App Fully Closed: Background push alerts will NOT fire because no persistent Web Push / Service Worker
 *   push server is configured on the backend.
 */

import { UserProfile } from '../types';
import { PregnancyStageInfo } from '../utils/pregnancy_stage';
import {
  DEFAULT_USER_TIMEZONE,
  MEAL_CATEGORY_ORDER,
  getDateStrInTimeZone,
  getHourAndMinuteInTimeZone,
  getMealWindowState,
  DailyMealCheckInsMap
} from '../utils/meal_schedule_utils';

export type NotificationPreferences = NonNullable<UserProfile['notificationPreferences']>;

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  weeklyWeighIn: true,
  weeklyWeighInDay: 0, // Sunday
  weeklyWeighInTime: '08:00',
  monthlySummary: true,
  mealReminders: true,
  waterReminders: true,
  ironFolicAcidReminder: true,
  calciumReminder: true,
  appointmentReminder: true,
  dueDateCountdown: true,
  quietHoursEnabled: true,
  quietHoursStart: '22:00',
  quietHoursEnd: '06:00'
};

export interface SmartNotificationItem {
  id: string;
  category:
    | 'weigh_in'
    | 'monthly_summary'
    | 'meal'
    | 'water'
    | 'supplement'
    | 'appointment'
    | 'due_date';
  title: string;
  body: string;
  priority: 'info' | 'action' | 'urgent';
  timeLabel: string;
  navigateTab?: string;
}

export function getEffectiveNotificationPreferences(
  profile?: Partial<UserProfile> | null
): NotificationPreferences {
  return {
    ...DEFAULT_NOTIFICATION_PREFERENCES,
    ...(profile?.notificationPreferences || {})
  };
}

function parseTimeToMinutes(hhmm: string, fallbackMinutes: number): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec((hhmm || '').trim());
  if (!match) return fallbackMinutes;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return fallbackMinutes;
  return h * 60 + m;
}

/**
 * Checks whether a timestamp falls within user quiet hours (default 22:00–06:00 IST),
 * accurately handling overnight windows that cross midnight.
 */
export function isWithinQuietHours(
  dateInput: Date = new Date(),
  quietStart: string = '22:00',
  quietEnd: string = '06:00',
  timeZone: string = DEFAULT_USER_TIMEZONE
): boolean {
  const { hour, minute } = getHourAndMinuteInTimeZone(dateInput, timeZone);
  const currentMins = hour * 60 + minute;
  const startMins = parseTimeToMinutes(quietStart, 22 * 60);
  const endMins = parseTimeToMinutes(quietEnd, 6 * 60);

  if (startMins === endMins) return false;
  if (startMins < endMins) {
    return currentMins >= startMins && currentMins < endMins;
  }
  // Overnight wrap (e.g. 22:00 -> 06:00)
  return currentMins >= startMins || currentMins < endMins;
}

export function getDayOfWeekIndexInTimeZone(
  dateInput: Date = new Date(),
  timeZone: string = DEFAULT_USER_TIMEZONE
): number {
  try {
    const label = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short' }).format(dateInput);
    const map: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6
    };
    return map[label] ?? dateInput.getDay();
  } catch {
    return dateInput.getDay();
  }
}

export function generateSmartNotifications(params: {
  profile: UserProfile;
  stage: PregnancyStageInfo;
  waterIntakeMl: number;
  targetWaterMl: number;
  todayMeals?: { id: string; category: string; name: string }[];
  dailyMealCheckIns?: DailyMealCheckInsMap;
  now?: Date;
  timeZone?: string;
  t?: (key: string, fallback: string) => string;
}): SmartNotificationItem[] {
  const {
    profile,
    stage,
    waterIntakeMl,
    targetWaterMl,
    todayMeals = [],
    dailyMealCheckIns = {},
    now = new Date(),
    timeZone = DEFAULT_USER_TIMEZONE,
    t = (_k, fb) => fb
  } = params;

  if (stage.isPregnancyEnded) {
    return [];
  }

  const prefs = getEffectiveNotificationPreferences(profile);
  const todayStr = getDateStrInTimeZone(now, timeZone);
  const { hour } = getHourAndMinuteInTimeZone(now, timeZone);
  const dayOfWeek = getDayOfWeekIndexInTimeZone(now, timeZone);
  const items: SmartNotificationItem[] = [];

  // 1. Due-date countdown & post-due gentle reminders
  if (prefs.dueDateCountdown && stage.hasStageData && stage.week !== null) {
    if (stage.termStatus === 'post_term_urgent') {
      items.push({
        id: `due-urgent-${todayStr}`,
        category: 'due_date',
        priority: 'urgent',
        title: t('notif.postTermTitle', 'Contact your doctor today'),
        body: t(
          'notif.postTermBody',
          `You are at ${stage.gestationalAgeShort}. Please contact your doctor or hospital today for a check-up.`
        ),
        timeLabel: stage.gestationalAgeShort || '',
        navigateTab: 'health-facilities'
      });
    } else if (stage.termStatus === 'past_due') {
      items.push({
        id: `due-past-${todayStr}`,
        category: 'due_date',
        priority: 'action',
        title: t('notif.pastDueTitle', 'Past your due date'),
        body: t(
          'notif.pastDueBody',
          `${stage.overdueDays} ${stage.overdueDays === 1 ? 'day' : 'days'} past due date – stay in touch with your doctor.`
        ),
        timeLabel: stage.gestationalAgeShort || ''
      });
    } else if (stage.termStatus === 'due_today') {
      items.push({
        id: `due-today-${todayStr}`,
        category: 'due_date',
        priority: 'action',
        title: t('notif.dueTodayTitle', 'Due date is today'),
        body: t(
          'notif.dueTodayBody',
          'Keep your hospital bag and emergency contacts ready. Stay in touch with your doctor.'
        ),
        timeLabel: t('stage.dueToday', 'Due today')
      });
    } else if (stage.termStatus === 'full_term' && stage.daysToDelivery !== null) {
      items.push({
        id: `due-countdown-${todayStr}`,
        category: 'due_date',
        priority: 'info',
        title: t('notif.fullTermTitle', 'Full term countdown'),
        body: `${stage.daysToDelivery} ${stage.daysToDelivery === 1 ? 'day' : 'days'} ${t('notif.toDueDate', 'to your due date')}.`,
        timeLabel: stage.gestationalAgeShort || ''
      });
    }
  }

  // 2. Weekly weigh-in prompt (default Sunday 8 AM IST)
  if (prefs.weeklyWeighIn) {
    const isWeighInDay = dayOfWeek === prefs.weeklyWeighInDay;
    items.push({
      id: `weigh-in-${todayStr}`,
      category: 'weigh_in',
      priority: isWeighInDay ? 'action' : 'info',
      title: isWeighInDay
        ? t('notif.weighInToday', 'Weekly weigh-in day')
        : t('notif.weighInReminder', 'Weekly weight check'),
      body: isWeighInDay
        ? t('notif.weighInTodayBody', 'Record your weight this morning to track healthy pregnancy gain.')
        : t('notif.weighInScheduleBody', `Scheduled every Sunday at ${prefs.weeklyWeighInTime} IST.`),
      timeLabel: isWeighInDay ? t('notif.today', 'Today') : `${prefs.weeklyWeighInTime} IST`,
      navigateTab: 'reports'
    });
  }

  // 3. Open meal window reminders
  if (prefs.mealReminders) {
    for (const cat of MEAL_CATEGORY_ORDER) {
      const meal = todayMeals.find((m) => m.category === cat);
      const checkIn = meal ? dailyMealCheckIns?.[todayStr]?.[meal.id] || null : null;
      const winState = getMealWindowState(cat, todayStr, now, timeZone, checkIn);
      if (winState.status === 'open') {
        items.push({
          id: `meal-open-${cat}-${todayStr}`,
          category: 'meal',
          priority: 'action',
          title: `${cat} ${t('notif.windowOpen', 'window is open')}`,
          body: meal
            ? `${meal.name} (${winState.window.timeRangeLabel})`
            : `${t('notif.checkInPrompt', 'Log your meal in Meal Planner')} (${winState.window.timeRangeLabel})`,
          timeLabel: winState.window.shortWindowLabel,
          navigateTab: 'meal-planner'
        });
      }
    }
  }

  // 4. Water reminder
  if (prefs.waterReminders && targetWaterMl > 0 && waterIntakeMl < targetWaterMl && hour >= 6 && hour < 22) {
    const remainingL = ((targetWaterMl - waterIntakeMl) / 1000).toFixed(1);
    items.push({
      id: `water-${todayStr}-${Math.floor(hour / 2)}`,
      category: 'water',
      priority: 'info',
      title: t('notif.waterTitle', 'Hydration reminder'),
      body: `${remainingL} L ${t('notif.waterRemaining', 'remaining toward today’s water goal.')}`,
      timeLabel: `${(waterIntakeMl / 1000).toFixed(1)} / ${(targetWaterMl / 1000).toFixed(1)} L`
    });
  }

  // 5. Iron-folic acid & Calcium reminders (separate times so calcium doesn't block iron absorption)
  if (prefs.ironFolicAcidReminder) {
    items.push({
      id: `ifa-${todayStr}`,
      category: 'supplement',
      priority: hour >= 9 && hour <= 13 ? 'action' : 'info',
      title: t('notif.ifaTitle', 'Iron & Folic Acid reminder'),
      body: t(
        'notif.ifaBody',
        'Take as prescribed by your doctor (best with vitamin C-rich foods, separate from milk/calcium).'
      ),
      timeLabel: '10:00 AM'
    });
  }
  if (prefs.calciumReminder) {
    items.push({
      id: `calcium-${todayStr}`,
      category: 'supplement',
      priority: hour >= 19 && hour <= 21 ? 'action' : 'info',
      title: t('notif.calciumTitle', 'Calcium reminder'),
      body: t(
        'notif.calciumBody',
        'Take as prescribed by your doctor, at least 2 hours apart from iron tablets.'
      ),
      timeLabel: '08:00 PM'
    });
  }

  // 6. Appointment / scan reminder
  const nextDate = profile.nextDoctorVisit?.date || profile.doctorDetails?.nextAppointmentDate;
  if (prefs.appointmentReminder && nextDate) {
    items.push({
      id: `appt-${nextDate}`,
      category: 'appointment',
      priority: nextDate === todayStr ? 'action' : 'info',
      title: t('notif.apptTitle', 'Upcoming doctor visit / scan'),
      body: `${nextDate}${profile.doctorDetails?.hospital ? ` • ${profile.doctorDetails.hospital}` : ''}`,
      timeLabel: nextDate
    });
  }

  // 7. Monthly summary (1st of month or always discoverable in centre)
  if (prefs.monthlySummary) {
    const dayOfMonth = Number(todayStr.slice(8, 10));
    if (dayOfMonth === 1 || items.length < 3) {
      items.push({
        id: `monthly-${todayStr.slice(0, 7)}`,
        category: 'monthly_summary',
        priority: 'info',
        title: t('notif.monthlyTitle', 'Monthly nutrition & weight summary'),
        body: t('notif.monthlyBody', 'Review your monthly nutrition, water, and weight trend in Reports.'),
        timeLabel: t('reports.monthly', 'Monthly'),
        navigateTab: 'reports'
      });
    }
  }

  return items;
}

class NotificationService {
  private inMemoryAlerts: Record<string, number> = {};

  /**
   * Checks whether the current browser environment supports the Web Notification API.
   */
  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'Notification' in window;
  }

  /**
   * Returns current notification permission state ('default' | 'granted' | 'denied').
   */
  public getPermission(): NotificationPermission {
    if (!this.isSupported()) return 'denied';
    try {
      return Notification.permission;
    } catch {
      return 'denied';
    }
  }

  /**
   * Requests permission from the user for desktop/browser notifications.
   */
  public async requestPermission(): Promise<NotificationPermission> {
    if (!this.isSupported()) return 'denied';
    if (Notification.permission === 'granted' || Notification.permission === 'denied') {
      return Notification.permission;
    }
    try {
      const res = await Notification.requestPermission();
      return res;
    } catch (e) {
      console.warn('[NotificationService] Permission request error:', e);
      return 'denied';
    }
  }

  /**
   * Dispatches a notification if permitted, outside quiet hours (unless urgent),
   * and deduplicates across tabs using localStorage.
   */
  public sendNotification(
    dedupeKey: string,
    title: string,
    options: {
      body: string;
      icon?: string;
      cooldownSeconds?: number;
      urgent?: boolean;
      quietHoursEnabled?: boolean;
      quietHoursStart?: string;
      quietHoursEnd?: string;
      timeZone?: string;
    }
  ): boolean {
    if (
      !options.urgent &&
      options.quietHoursEnabled &&
      isWithinQuietHours(new Date(), options.quietHoursStart, options.quietHoursEnd, options.timeZone)
    ) {
      return false;
    }

    const cooldownMs = (options.cooldownSeconds || 180) * 1000;
    const now = Date.now();

    // 1. Cross-tab deduplication check via localStorage
    try {
      const storageKey = `pregnutri_alert_ts_${dedupeKey}`;
      const lastFired = localStorage.getItem(storageKey);
      if (lastFired) {
        const lastTs = Number(lastFired);
        if (now - lastTs < cooldownMs) {
          return false;
        }
      }
      localStorage.setItem(storageKey, String(now));
    } catch {
      // LocalStorage access fallback
    }

    // 2. In-memory deduplication check
    if (this.inMemoryAlerts[dedupeKey] && now - this.inMemoryAlerts[dedupeKey] < cooldownMs) {
      return false;
    }
    this.inMemoryAlerts[dedupeKey] = now;

    // 3. Native Browser Notification (if granted)
    if (this.isSupported() && this.getPermission() === 'granted') {
      try {
        new Notification(title, {
          body: options.body,
          ...(options.icon ? { icon: options.icon } : {}),
          tag: dedupeKey
        });
        return true;
      } catch (err) {
        console.warn('[NotificationService] Native notification dispatch error:', err);
      }
    }

    return false;
  }
}

export const notificationService = new NotificationService();
