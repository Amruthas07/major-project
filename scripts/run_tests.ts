/**
 * Unit tests for core PregNutri AI domain logic:
 * - Asia/Kolkata date rollover & midnight delay
 * - Meal check-in window gating (upcoming / open / missed / done / done_late)
 * - Gestational age, week, trimester, and termStatus
 * - BMI calculation & category
 * - Expected pregnancy weight-gain range (singleton & twins)
 * - Red-flag detection (>2 kg/wk, 2 consecutive drops, symptoms)
 * - Quiet hours overnight wrap (22:00–06:00)
 *
 * Run with: npx tsx scripts/run_tests.ts
 */

import assert from 'node:assert/strict';
import {
  DEFAULT_USER_TIMEZONE,
  getDateStrInTimeZone,
  getNextMidnightDelayInTimeZoneMs,
  getMealWindowState,
  isMealCompletedForDate,
  computeMacroTotals
} from '../src/utils/meal_schedule_utils';
import { calculatePregnancyStage } from '../src/utils/pregnancy_stage';
import {
  calculateBmi,
  getBmiCategory,
  getWeightGainGuideline,
  getExpectedWeightRangeForWeek,
  detectWeightRedFlags,
  assessPregnancyWeight
} from '../src/utils/weight_tracker_engine';
import { isWithinQuietHours } from '../src/services/notification_service';

let passed = 0;

function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS: ${name}`);
}

console.log('Running PregNutri AI unit tests...');

// 1. Timezone & date rollover
test('Asia/Kolkata date rollover handles UTC 23:30 as next day IST', () => {
  const utcLate = new Date('2026-12-17T23:30:00Z'); // 2026-12-18 05:00 IST
  assert.equal(getDateStrInTimeZone(utcLate, DEFAULT_USER_TIMEZONE), '2026-12-18');
});

test('Next midnight delay in Asia/Kolkata is strictly positive and <= 24h + buffer', () => {
  const sample = new Date('2026-12-18T10:00:00Z'); // 15:30 IST
  const delayMs = getNextMidnightDelayInTimeZoneMs(sample, DEFAULT_USER_TIMEZONE);
  assert.ok(delayMs > 0, 'delay must be positive');
  assert.ok(delayMs <= (86400 + 5) * 1000, 'delay must not exceed 1 day + buffer');
});

// 2. Meal window gating
test('Evening Snack at 00:09 AM IST is upcoming and not checkable', () => {
  const midnightIST = new Date('2026-12-17T18:39:00Z'); // 2026-12-18 00:09 IST
  const state = getMealWindowState('Evening Snack', '2026-12-18', midnightIST, DEFAULT_USER_TIMEZONE);
  assert.equal(state.status, 'upcoming');
  assert.equal(state.canCheckNormally, false);
  assert.equal(state.canLogLate, false);
});

test('Breakfast at 08:30 AM IST is open for normal check-in', () => {
  const morningIST = new Date('2026-12-18T03:00:00Z'); // 08:30 IST
  const state = getMealWindowState('Breakfast', '2026-12-18', morningIST, DEFAULT_USER_TIMEZONE);
  assert.equal(state.status, 'open');
  assert.equal(state.canCheckNormally, true);
});

test('Breakfast at 11:00 AM IST is missed with late-log option', () => {
  const lateMorningIST = new Date('2026-12-18T05:30:00Z'); // 11:00 IST
  const state = getMealWindowState('Breakfast', '2026-12-18', lateMorningIST, DEFAULT_USER_TIMEZONE);
  assert.equal(state.status, 'missed');
  assert.equal(state.canCheckNormally, false);
  assert.equal(state.canLogLate, true);
});

test('Completed check-in from yesterday never marks today as done', () => {
  const map = {
    '2026-12-17': {
      meal_1: { mealId: 'meal_1', dateStr: '2026-12-17', completed: true }
    }
  };
  assert.equal(isMealCompletedForDate('meal_1', '2026-12-17', map), true);
  assert.equal(isMealCompletedForDate('meal_1', '2026-12-18', map), false);
});

test('Done late status preserves loggedLate flag', () => {
  const lateMorningIST = new Date('2026-12-18T05:30:00Z');
  const state = getMealWindowState('Breakfast', '2026-12-18', lateMorningIST, DEFAULT_USER_TIMEZONE, {
    mealId: 'b1',
    dateStr: '2026-12-18',
    completed: true,
    loggedLate: true
  });
  assert.equal(state.status, 'done_late');
  assert.equal(state.canUncheck, true);
});

test('computeMacroTotals sums actual values without fabricating missing fields', () => {
  const totals = computeMacroTotals([
    { id: '1', calories: 200, protein: 8 },
    { id: '2', calories: 150, protein: 5.5, iron: 2 }
  ]);
  assert.equal(totals.calories, 350);
  assert.equal(totals.protein, 13.5);
  assert.equal(totals.carbs, 0);
  assert.equal(totals.fat, 0);
  assert.equal(totals.iron, 2);
});

// 3. Pregnancy stage & term status
test('39w 6d evaluates as 3rd Trimester and full_term', () => {
  const stage = calculatePregnancyStage({ dueDate: '2026-12-18' }, '2026-12-17');
  assert.equal(stage.week, 39);
  assert.equal(stage.daysIntoWeek, 6);
  assert.equal(stage.gestationalAgeShort, '39w 6d');
  assert.equal(stage.trimester, '3rd Trimester');
  assert.equal(stage.termStatus, 'full_term');
  assert.equal(stage.daysToDelivery, 1);
  assert.equal(stage.isOverdue, false);
});

test('40w 0d evaluates as due_today', () => {
  const stage = calculatePregnancyStage({ dueDate: '2026-12-18' }, '2026-12-18');
  assert.equal(stage.week, 40);
  assert.equal(stage.termStatus, 'due_today');
  assert.equal(stage.daysToDelivery, 0);
});

test('40w 3d evaluates as calm past_due (not urgent post-term)', () => {
  const stage = calculatePregnancyStage({ dueDate: '2026-12-18' }, '2026-12-21');
  assert.equal(stage.week, 40);
  assert.equal(stage.daysIntoWeek, 3);
  assert.equal(stage.termStatus, 'past_due');
  assert.equal(stage.isPastDue, true);
  assert.equal(stage.isUrgentPostTerm, false);
  assert.equal(stage.overdueDays, 3);
});

test('41w 0d evaluates as urgent post_term_urgent', () => {
  const stage = calculatePregnancyStage({ dueDate: '2026-12-18' }, '2026-12-25');
  assert.equal(stage.week, 41);
  assert.equal(stage.termStatus, 'post_term_urgent');
  assert.equal(stage.isUrgentPostTerm, true);
});

// 4. BMI & Weight-gain guidelines
test('calculateBmi and getBmiCategory classify all four categories', () => {
  assert.equal(getBmiCategory(calculateBmi(45, 165)), 'underweight');
  assert.equal(getBmiCategory(calculateBmi(56, 160)), 'normal');
  assert.equal(getBmiCategory(calculateBmi(70, 160)), 'overweight');
  assert.equal(getBmiCategory(calculateBmi(85, 160)), 'obese');
});

test('Singleton vs Twin guidelines return distinct expected weight-gain ranges', () => {
  const singleG = getWeightGainGuideline(21.5, 'Singleton');
  const twinG = getWeightGainGuideline(21.5, 'Twins');
  assert.ok(twinG.totalGainMinKg > singleG.totalGainMinKg);
  const singleW24 = getExpectedWeightRangeForWeek(55, 24, singleG);
  const twinW24 = getExpectedWeightRangeForWeek(55, 24, twinG);
  assert.ok(twinW24.expectedMinKg > singleW24.expectedMinKg);
});

// 5. Red-flag detection
test('Detects rapid gain > 2 kg/week', () => {
  const flags = detectWeightRedFlags(
    [
      { id: '1', date: '2026-12-01', week: 24, weightKg: 60 },
      { id: '2', date: '2026-12-08', week: 25, weightKg: 62.6 }
    ],
    25,
    []
  );
  assert.ok(flags.some((f) => f.includes('2 kg/week')));
});

test('Detects 2 consecutive weight drops', () => {
  const flags = detectWeightRedFlags(
    [
      { id: '1', date: '2026-12-01', week: 22, weightKg: 62.0 },
      { id: '2', date: '2026-12-08', week: 23, weightKg: 61.3 },
      { id: '3', date: '2026-12-15', week: 24, weightKg: 60.8 }
    ],
    24,
    []
  );
  assert.ok(flags.some((f) => f.includes('2 consecutive')));
});

test('Symptom red flags force needs_doctor_attention status', () => {
  const assessment = assessPregnancyWeight({
    heightCm: 160,
    prePregnancyWeightKg: 55,
    currentWeightKg: 63,
    currentWeek: 30,
    activeSymptoms: ['reduced_fetal_movement', 'blurred_vision']
  });
  assert.equal(assessment.status, 'needs_doctor_attention');
  assert.equal(assessment.hasRedFlags, true);
  assert.equal(assessment.redFlags.length, 2);
});

// 6. Quiet hours overnight wrap (22:00–06:00 IST)
test('Quiet hours wrap accurately across midnight in IST', () => {
  // 23:00 IST = 17:30 UTC
  assert.equal(isWithinQuietHours(new Date('2026-12-18T17:30:00Z'), '22:00', '06:00', DEFAULT_USER_TIMEZONE), true);
  // 04:30 IST = 23:00 UTC previous day
  assert.equal(isWithinQuietHours(new Date('2026-12-17T23:00:00Z'), '22:00', '06:00', DEFAULT_USER_TIMEZONE), true);
  // 09:00 IST = 03:30 UTC
  assert.equal(isWithinQuietHours(new Date('2026-12-18T03:30:00Z'), '22:00', '06:00', DEFAULT_USER_TIMEZONE), false);
});

console.log(`\n✅ All ${passed} unit tests passed.`);
