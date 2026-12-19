export type CanonicalMealCategory =
  | 'Breakfast'
  | 'Mid-Morning Snack'
  | 'Lunch'
  | 'Evening Snack'
  | 'Dinner';

export interface MealWindowDefinition {
  category: CanonicalMealCategory;
  startHour: number; // inclusive, 0–23 local time
  endHour: number; // exclusive, 0–24 local time
  label: string;
  timeRangeLabel: string;
  shortWindowLabel: string;
}

export const DEFAULT_USER_TIMEZONE = 'Asia/Kolkata';

export const MEAL_WINDOWS: Record<CanonicalMealCategory, MealWindowDefinition> = {
  Breakfast: {
    category: 'Breakfast',
    startHour: 6,
    endHour: 10,
    label: 'Breakfast',
    timeRangeLabel: '6:00 AM – 10:00 AM',
    shortWindowLabel: '6–10 AM'
  },
  'Mid-Morning Snack': {
    category: 'Mid-Morning Snack',
    startHour: 10,
    endHour: 12,
    label: 'Mid-Morning Snack',
    timeRangeLabel: '10:00 AM – 12:00 PM',
    shortWindowLabel: '10 AM–12 PM'
  },
  Lunch: {
    category: 'Lunch',
    startHour: 12,
    endHour: 15,
    label: 'Lunch',
    timeRangeLabel: '12:00 PM – 3:00 PM',
    shortWindowLabel: '12–3 PM'
  },
  'Evening Snack': {
    category: 'Evening Snack',
    startHour: 16,
    endHour: 19,
    label: 'Evening Snack',
    timeRangeLabel: '4:00 PM – 7:00 PM',
    shortWindowLabel: '4–7 PM'
  },
  Dinner: {
    category: 'Dinner',
    startHour: 19,
    endHour: 22,
    label: 'Dinner',
    timeRangeLabel: '7:00 PM – 10:00 PM',
    shortWindowLabel: '7–10 PM'
  }
};

export const MEAL_CATEGORY_ORDER: CanonicalMealCategory[] = [
  'Breakfast',
  'Mid-Morning Snack',
  'Lunch',
  'Evening Snack',
  'Dinner'
];

export type MealCheckInStatus = 'upcoming' | 'open' | 'missed' | 'done' | 'done_late';

export interface DailyMealCheckIn {
  mealId: string;
  dateStr: string; // YYYY-MM-DD in user's timezone
  completed: boolean;
  loggedLate?: boolean;
  completedAt?: string;
}

export type DailyMealCheckInsMap = Record<string, Record<string, DailyMealCheckIn>>;

export function getDateStrInTimeZone(dateInput: Date = new Date(), timeZone: string = DEFAULT_USER_TIMEZONE): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    const parts = formatter.formatToParts(dateInput);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) {
      return `${y}-${m}-${d}`;
    }
    return formatter.format(dateInput);
  } catch {
    const y = dateInput.getFullYear();
    const m = String(dateInput.getMonth() + 1).padStart(2, '0');
    const d = String(dateInput.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

export function getHourAndMinuteInTimeZone(
  dateInput: Date = new Date(),
  timeZone: string = DEFAULT_USER_TIMEZONE
): { hour: number; minute: number; fractionalHour: number } {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: 'numeric',
      minute: 'numeric',
      hourCycle: 'h23'
    });
    const parts = formatter.formatToParts(dateInput);
    const hRaw = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10);
    const hour = hRaw === 24 ? 0 : hRaw;
    const minute = parseInt(parts.find((p) => p.type === 'minute')?.value || '0', 10) || 0;
    return { hour, minute, fractionalHour: hour + minute / 60 };
  } catch {
    const hour = dateInput.getHours();
    const minute = dateInput.getMinutes();
    return { hour, minute, fractionalHour: hour + minute / 60 };
  }
}

export function normalizeMealCategory(category: string): CanonicalMealCategory {
  const lower = (category || '').toLowerCase().trim();
  if (lower.includes('breakfast')) return 'Breakfast';
  if (lower.includes('mid') || lower.includes('morning')) return 'Mid-Morning Snack';
  if (lower.includes('lunch')) return 'Lunch';
  if (lower.includes('evening') || lower.includes('snack')) return 'Evening Snack';
  if (lower.includes('dinner')) return 'Dinner';
  return 'Lunch';
}

/**
 * Determines the live check-in state for a meal slot on a given calendar date (`YYYY-MM-DD`)
 * in the user's timezone (defaults to `Asia/Kolkata`).
 *
 * Rules:
 * - Already checked in for that exact date -> 'done' or 'done_late'
 * - Future date -> 'upcoming' (cannot check off yet)
 * - Past date -> 'missed' (can be logged late)
 * - Same day:
 *   - Before window startHour -> 'upcoming' (disabled checkbox)
 *   - Within [startHour, endHour) -> 'open' (normal check-off)
 *   - At or after endHour -> 'missed' (can be logged late)
 *
 * Note: Between 15:00 and 16:00 (after Lunch closes, before Evening Snack opens),
 * Lunch is 'missed' (unless done) and Evening Snack is 'upcoming'.
 */
export function getMealWindowState(
  category: string,
  targetDateStr: string,
  now: Date = new Date(),
  timeZone: string = DEFAULT_USER_TIMEZONE,
  checkIn?: DailyMealCheckIn | null
): {
  status: MealCheckInStatus;
  canCheckNormally: boolean;
  canLogLate: boolean;
  canUncheck: boolean;
  window: MealWindowDefinition;
  label: string;
} {
  const canonical = normalizeMealCategory(category);
  const windowDef = MEAL_WINDOWS[canonical];

  if (checkIn && checkIn.completed && checkIn.dateStr === targetDateStr) {
    const isLate = Boolean(checkIn.loggedLate);
    return {
      status: isLate ? 'done_late' : 'done',
      canCheckNormally: false,
      canLogLate: false,
      canUncheck: true,
      window: windowDef,
      label: isLate ? 'Logged late' : 'Done'
    };
  }

  const todayStr = getDateStrInTimeZone(now, timeZone);

  if (targetDateStr > todayStr) {
    return {
      status: 'upcoming',
      canCheckNormally: false,
      canLogLate: false,
      canUncheck: false,
      window: windowDef,
      label: `Upcoming (${windowDef.shortWindowLabel})`
    };
  }

  if (targetDateStr < todayStr) {
    return {
      status: 'missed',
      canCheckNormally: false,
      canLogLate: true,
      canUncheck: false,
      window: windowDef,
      label: 'Missed'
    };
  }

  // Same calendar day in user's timezone
  const { fractionalHour } = getHourAndMinuteInTimeZone(now, timeZone);

  if (fractionalHour < windowDef.startHour) {
    return {
      status: 'upcoming',
      canCheckNormally: false,
      canLogLate: false,
      canUncheck: false,
      window: windowDef,
      label: `Upcoming (${windowDef.shortWindowLabel})`
    };
  }

  if (fractionalHour >= windowDef.endHour) {
    return {
      status: 'missed',
      canCheckNormally: false,
      canLogLate: true,
      canUncheck: false,
      window: windowDef,
      label: 'Missed'
    };
  }

  return {
    status: 'open',
    canCheckNormally: true,
    canLogLate: false,
    canUncheck: false,
    window: windowDef,
    label: `Open now (${windowDef.shortWindowLabel})`
  };
}

/**
 * Checks whether a stored check-in belongs to the target date;
 * stale check-ins from prior days are never treated as done on a new day.
 */
export function isMealCompletedForDate(
  mealId: string,
  targetDateStr: string,
  checkInsMap: DailyMealCheckInsMap
): boolean {
  const dayMap = checkInsMap?.[targetDateStr];
  if (!dayMap) return false;
  const entry = dayMap[mealId];
  return Boolean(entry && entry.completed && entry.dateStr === targetDateStr);
}

export interface MacroNutritionItem {
  id: string;
  calories?: number;
  protein?: number;
  carbohydrates?: number;
  carbs?: number;
  fat?: number;
  fiber?: number;
  fibre?: number;
  iron?: number;
  calcium?: number;
  folate?: number;
  vitC?: number;
  vitA?: number;
  vitB12?: number;
}

export interface MacroTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  iron: number;
  calcium: number;
  folate: number;
  vitC: number;
  vitA: number;
  vitB12: number;
  mealCount: number;
}

/**
 * Single source of truth for daily nutrition totals.
 * Never fabricates missing macro/micronutrient values; only sums actual recorded item values.
 */
export function computeMacroTotals(items: MacroNutritionItem[]): MacroTotals {
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  let fiber = 0;
  let iron = 0;
  let calcium = 0;
  let folate = 0;
  let vitC = 0;
  let vitA = 0;
  let vitB12 = 0;

  for (const item of items) {
    calories += Number(item.calories) || 0;
    protein += Number(item.protein) || 0;
    carbs += Number(item.carbohydrates ?? item.carbs) || 0;
    fat += Number(item.fat) || 0;
    fiber += Number(item.fiber ?? item.fibre) || 0;
    iron += Number(item.iron) || 0;
    calcium += Number(item.calcium) || 0;
    folate += Number(item.folate) || 0;
    vitC += Number(item.vitC) || 0;
    vitA += Number(item.vitA) || 0;
    vitB12 += Number(item.vitB12) || 0;
  }

  return {
    calories: Math.round(calories),
    protein: Number(protein.toFixed(1)),
    carbs: Number(carbs.toFixed(1)),
    fat: Number(fat.toFixed(1)),
    fiber: Number(fiber.toFixed(1)),
    iron: Number(iron.toFixed(1)),
    calcium: Math.round(calcium),
    folate: Math.round(folate),
    vitC: Math.round(vitC),
    vitA: Math.round(vitA),
    vitB12: Number(vitB12.toFixed(1)),
    mealCount: items.length
  };
}

export function computeDayPlannedVsConsumed<T extends MacroNutritionItem>(
  dayMeals: T[],
  targetDateStr: string,
  checkInsMap: DailyMealCheckInsMap
): {
  planned: MacroTotals;
  consumed: MacroTotals;
  completedIds: Set<string>;
} {
  const completedIds = new Set<string>();
  const dayMap = checkInsMap?.[targetDateStr] || {};
  const consumedItems: T[] = [];

  for (const m of dayMeals) {
    const ci = dayMap[m.id];
    if (ci && ci.completed && ci.dateStr === targetDateStr) {
      completedIds.add(m.id);
      consumedItems.push(m);
    }
  }

  return {
    planned: computeMacroTotals(dayMeals),
    consumed: computeMacroTotals(consumedItems),
    completedIds
  };
}

export function getDayOfWeekForDateStr(dateStr: string, timeZone: string = DEFAULT_USER_TIMEZONE): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'long' }).format(d);
  } catch {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[d.getUTCDay()] || 'Monday';
  }
}

export function getNextMidnightDelayInTimeZoneMs(
  now: Date = new Date(),
  timeZone: string = DEFAULT_USER_TIMEZONE
): number {
  const { hour, minute } = getHourAndMinuteInTimeZone(now, timeZone);
  const secondsPassedToday = (hour * 3600) + (minute * 60) + now.getSeconds();
  const secondsUntilMidnight = Math.max(1, 86400 - secondsPassedToday + 2);
  return secondsUntilMidnight * 1000;
}
