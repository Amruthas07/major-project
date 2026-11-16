// PregNutri AI - Smart Meal Reminder & Notification Service
import { UserMealSchedule, ScheduledMealEntry, MealSlotType, MealStatus } from '../types';
import { getLocalTodayDateString } from '../utils/date_utils';

export const DEFAULT_MEAL_SCHEDULE: UserMealSchedule['schedule'] = {
  breakfast: { time: '08:00', enabled: true },
  midMorningSnack: { time: '11:00', enabled: true },
  lunch: { time: '13:30', enabled: true },
  eveningSnack: { time: '17:00', enabled: true },
  dinner: { time: '20:30', enabled: true }
};

export const MEAL_LABEL_KEYS: Record<MealSlotType, { titleKey: string; fallback: string; icon: string }> = {
  breakfast: { titleKey: 'meal.breakfast', fallback: 'Breakfast', icon: '🌅' },
  midMorningSnack: { titleKey: 'meal.midMorningSnack', fallback: 'Mid-Morning Snack', icon: '🍎' },
  lunch: { titleKey: 'meal.lunch', fallback: 'Lunch', icon: '🍛' },
  eveningSnack: { titleKey: 'meal.eveningSnack', fallback: 'Evening Snack', icon: '☕' },
  dinner: { titleKey: 'meal.dinner', fallback: 'Dinner', icon: '🌙' },
  customSnack: { titleKey: 'meal.customSnack', fallback: 'Snack / Healthy Bite', icon: '🥗' }
};

export interface MealReminderEvent {
  mealId: string;
  mealType: MealSlotType;
  title: string;
  message: string;
  scheduledTime: string;
  date: string;
}

type ReminderListener = (event: MealReminderEvent) => void;

class NotificationService {
  private static instance: NotificationService;
  private listeners: Set<ReminderListener> = new Set();
  private timerId: any = null;
  private swRegistration: ServiceWorkerRegistration | null = null;

  private constructor() {
    this.initServiceWorker();
    this.initSwMessageListener();
  }

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  public async initServiceWorker(): Promise<void> {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js');
        this.swRegistration = reg;
      } catch (err) {
        // Fallback to in-app notifications if SW is disabled or unsupported
        console.warn('[NotificationService] ServiceWorker registration skipped:', err);
      }
    }
  }

  private initSwMessageListener(): void {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data && event.data.type === 'MEAL_NOTIFICATION_ACTION') {
          window.dispatchEvent(new CustomEvent('PREGNUTRI_MEAL_ACTION', {
            detail: event.data
          }));
        }
      });
    }
  }

  public async requestPermission(): Promise<NotificationPermission> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'denied';
    }
    if (Notification.permission === 'granted') {
      return 'granted';
    }
    try {
      const permission = await Notification.requestPermission();
      return permission;
    } catch (e) {
      return 'denied';
    }
  }

  public hasPermission(): boolean {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    return Notification.permission === 'granted';
  }

  // Deduplication check: key = `${userId}_${date}_${mealType}_${status}`
  private getDeduplicationKey(userId: string, date: string, mealType: string, status: string): string {
    return `meal_alert_${userId}_${date}_${mealType}_${status}`;
  }

  public hasBeenNotified(userId: string, date: string, mealType: string, status: string): boolean {
    try {
      const key = this.getDeduplicationKey(userId, date, mealType, status);
      return localStorage.getItem(key) === 'true';
    } catch {
      return false;
    }
  }

  public markAsNotified(userId: string, date: string, mealType: string, status: string): void {
    try {
      const key = this.getDeduplicationKey(userId, date, mealType, status);
      localStorage.setItem(key, 'true');
    } catch {
      // ignore storage error
    }
  }

  // Parse "HH:mm" into minutes from midnight
  private timeToMinutes(timeStr: string): number {
    const [h, m] = timeStr.split(':').map((s) => parseInt(s, 10) || 0);
    return h * 60 + m;
  }

  // Check schedules and update meal status if time >= scheduled + 15 min
  public evaluateMealStatuses(
    userId: string,
    meals: ScheduledMealEntry[],
    dateStr: string = getLocalTodayDateString()
  ): {
    updatedMeals: ScheduledMealEntry[];
    pendingAlerts: MealReminderEvent[];
  } {
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const isToday = dateStr === getLocalTodayDateString();

    const updatedMeals = [...meals];
    const pendingAlerts: MealReminderEvent[] = [];

    // Only apply time-based automatic pending transitions for today's logs
    if (!isToday) {
      return { updatedMeals, pendingAlerts };
    }

    updatedMeals.forEach((meal, idx) => {
      const scheduledMinutes = this.timeToMinutes(meal.scheduledTime);
      const isPastGracePeriod = currentMinutes >= scheduledMinutes + 15;

      if (meal.status === 'upcoming' && isPastGracePeriod) {
        // Transition to pending
        updatedMeals[idx] = {
          ...meal,
          status: 'pending'
        };

        // Check deduplication
        if (!this.hasBeenNotified(userId, dateStr, meal.mealType, 'pending')) {
          const labelInfo = MEAL_LABEL_KEYS[meal.mealType] || { fallback: 'Meal', icon: '🍽️' };
          const alertEvent: MealReminderEvent = {
            mealId: meal.id,
            mealType: meal.mealType,
            title: `${labelInfo.icon} Meal Reminder: ${meal.customLabel || labelInfo.fallback}`,
            message: `Scheduled time for ${meal.customLabel || labelInfo.fallback} (${meal.scheduledTime}) has passed. View your personalized recommendation or log your meal in Food Scanner!`,
            scheduledTime: meal.scheduledTime,
            date: dateStr
          };
          pendingAlerts.push(alertEvent);
          this.markAsNotified(userId, dateStr, meal.mealType, 'pending');
        }
      }
    });

    return { updatedMeals, pendingAlerts };
  }

  // Trigger both native web notification and in-app alert event
  public triggerNotification(event: MealReminderEvent): void {
    // 1. Dispatch in-app listener
    this.listeners.forEach((listener) => {
      try {
        listener(event);
      } catch (err) {
        console.error('[NotificationService] In-app listener error:', err);
      }
    });

    // 2. Trigger native Notification if granted
    if (this.hasPermission()) {
      try {
        if (this.swRegistration && 'showNotification' in this.swRegistration) {
          this.swRegistration.showNotification(event.title, {
            body: event.message,
            icon: '/assets/aistudio/image_d414d922.png',
            badge: '/assets/aistudio/image_d414d922.png',
            tag: `meal-${event.mealType}-${event.date}`,
            data: {
              url: '/',
              mealId: event.mealId,
              mealType: event.mealType,
              scheduledTime: event.scheduledTime
            }
          });
        } else if ('Notification' in window) {
          new Notification(event.title, {
            body: event.message,
            icon: '/assets/aistudio/image_d414d922.png'
          });
        }
      } catch (e) {
        console.warn('[NotificationService] Native notification failed:', e);
      }
    }
  }

  public subscribe(listener: ReminderListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // Start periodic 30-second checker
  public startScheduler(checkCallback: () => void): () => void {
    if (this.timerId) clearInterval(this.timerId);
    this.timerId = setInterval(() => {
      checkCallback();
    }, 30000); // every 30 seconds
    return () => {
      if (this.timerId) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
    };
  }
}

export const notificationService = NotificationService.getInstance();
