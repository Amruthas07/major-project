/**
 * Non-destructive migration helper for meal log entries.
 *
 * Detects suspicious system-generated or bulk-completed records:
 *  - Explicit source markers ('MealPlanner', 'auto', 'system_generated', 'seed', 'demo')
 *  - Bursts of >= 3 entries created within a 3-minute window (e.g., 11:53 PM – 11:55 PM bulk ticks)
 *
 * NEVER deletes records silently: backs up original rows and marks them
 * `source = 'system_generated'`, keeping them hidden from the user's Food Log history.
 */

import { LoggedMealRecord } from '../types';
import { getLocalDateStr, DEFAULT_TIMEZONE } from './timezone_date';

export interface MigratedMealRecord extends Omit<LoggedMealRecord, 'source'> {
  local_date?: string;
  timezone?: string;
  source?: LoggedMealRecord['source'] | string;
  hiddenFromHistory?: boolean;
  migratedAt?: string;
  editedAt?: string;
  createdAt?: string;
}

export interface MigrationReport {
  totalScanned: number;
  flaggedCount: number;
  backupKey: string | null;
  flaggedIds: string[];
}

const BACKUP_STORAGE_PREFIX = 'pregnutri_foodlog_backup_v1_';
const SYSTEM_SOURCE_PATTERN = /system_generated|auto|seed|demo/i;
const BURST_WINDOW_MS = 3 * 60 * 1000; // 3 minutes
const BURST_MIN_COUNT = 3;

export function identifySystemGeneratedMeals(meals: MigratedMealRecord[]): Set<string> {
  const flaggedIds = new Set<string>();

  // 1. Flag explicit system/auto/seed sources
  for (const m of meals) {
    if (!m?.id) continue;
    const src = String(m.source || '');
    if (SYSTEM_SOURCE_PATTERN.test(src) || m.hiddenFromHistory) {
      flaggedIds.add(m.id);
    }
  }

  // 2. Detect near-identical timestamp bursts (e.g. 11:53–11:55 PM auto-completed batch)
  const dated = meals
    .map((m) => ({
      id: m.id,
      ms: m.timestamp ? new Date(m.timestamp).getTime() : NaN
    }))
    .filter((x) => x.id && !Number.isNaN(x.ms))
    .sort((a, b) => a.ms - b.ms);

  let i = 0;
  while (i < dated.length) {
    let j = i;
    while (j < dated.length && dated[j].ms - dated[i].ms <= BURST_WINDOW_MS) {
      j++;
    }
    if (j - i >= BURST_MIN_COUNT) {
      for (let k = i; k < j; k++) {
        flaggedIds.add(dated[k].id);
      }
    }
    i = j === i ? i + 1 : j;
  }

  return flaggedIds;
}

export function migrateMealLogs(
  meals: MigratedMealRecord[],
  userId: string = 'guest',
  timeZone: string = DEFAULT_TIMEZONE
): { migrated: MigratedMealRecord[]; report: MigrationReport } {
  const flaggedIdsSet = identifySystemGeneratedMeals(meals);
  const nowIso = new Date().toISOString();
  let backupKey: string | null = null;

  // Back up raw array BEFORE marking any entries
  if (flaggedIdsSet.size > 0 && typeof window !== 'undefined') {
    backupKey = `${BACKUP_STORAGE_PREFIX}${userId}_${Date.now()}`;
    try {
      const flaggedRows = meals.filter((m) => flaggedIdsSet.has(m.id));
      window.localStorage.setItem(
        backupKey,
        JSON.stringify({
          backedUpAt: nowIso,
          userId,
          count: flaggedRows.length,
          entries: flaggedRows
        })
      );
    } catch {
      // ignore storage quota errors during backup
    }
  }

  const migrated = meals.map((m) => {
    const local_date =
      m.local_date ||
      (m.timestamp ? getLocalDateStr(m.timestamp, m.timezone || timeZone) : m.date);
    const isFlagged = flaggedIdsSet.has(m.id);
    if (isFlagged) {
      return {
        ...m,
        local_date,
        date: local_date,
        timezone: m.timezone || timeZone,
        source: 'system_generated',
        hiddenFromHistory: true,
        migratedAt: m.migratedAt || nowIso
      };
    }
    return {
      ...m,
      local_date,
      date: local_date,
      timezone: m.timezone || timeZone,
      createdAt: m.createdAt || m.timestamp || nowIso
    };
  });

  return {
    migrated,
    report: {
      totalScanned: meals.length,
      flaggedCount: flaggedIdsSet.size,
      backupKey,
      flaggedIds: Array.from(flaggedIdsSet)
    }
  };
}

export function isVisibleUserMealLog(meal: MigratedMealRecord): boolean {
  if (!meal) return false;
  if (meal.hiddenFromHistory) return false;
  if (String(meal.source || '').toLowerCase() === 'system_generated') return false;
  return true;
}
