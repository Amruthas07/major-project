/**
 * Automated tests for PregNutri AI core domain logic:
 * - Asia/Kolkata date rollover & 00:40 IST logging / "Today" filter
 * - Meal check-in window gating (upcoming / open / missed / done / done_late)
 * - Plan items never becoming log entries & burst/system record hiding
 * - Empty states (no fabricated macros/averages)
 * - Pregnancy stage, gestational age, termStatus
 * - Weight validation (BMI, singleton vs twins, red flags)
 * - Quiet hours overnight wrap (22:00–06:00 IST)
 * - AI safety guardrails (emergency danger signs, dosage, diagnosis)
 * - Real Weekly Report PDF generation (English & Kannada with embedded Noto Sans Kannada)
 * - i18n keys (en/kn parity, non-empty Kannada strings, required critical keys)
 *
 * Run with: npx tsx scripts/run_tests.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_USER_TIMEZONE,
  getDateStrInTimeZone,
  getNextMidnightDelayInTimeZoneMs,
  getMealWindowState,
  isMealCompletedForDate,
  computeMacroTotals
} from '../src/utils/meal_schedule_utils';
import { getLocalDateStr, buildMealTimestampFields } from '../src/utils/timezone_date';
import {
  identifySystemGeneratedMeals,
  isVisibleUserMealLog,
  MigratedMealRecord
} from '../src/utils/food_log_migration';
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
import { evaluateChatSafetyGuardrail } from '../src/utils/ai_safety_guardrails';
import { generateWeeklyReportPdf } from '../src/utils/weekly_report_pdf';
import { translations } from '../src/i18n/translations';
import { getIndiaDate } from '../src/utils/date_utils';
import { WEIGHT_GAIN_GUIDELINES } from '../src/data/weight_gain_guidelines';
import { ALL_INDIAN_LANGUAGES } from '../src/services/language_service';

let passed = 0;

async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed++;
  console.log(`  PASS: ${name}`);
}

async function main() {
  console.log('Running PregNutri AI test suite...');

  // 1. Timezone, 00:40 IST logging & "Today" filter
  await test('Asia/Kolkata date rollover handles UTC 23:30 as next day IST', () => {
    const utcLate = new Date('2026-12-17T23:30:00Z'); // 2026-12-18 05:00 IST
    assert.equal(getDateStrInTimeZone(utcLate, DEFAULT_USER_TIMEZONE), '2026-12-18');
  });

  await test('00:40 IST meal log resolves to the IST calendar day and matches Today filter', () => {
    const loggedAtUtc = new Date('2026-12-17T19:10:00Z'); // 2026-12-18 00:40 IST
    const fields = buildMealTimestampFields(loggedAtUtc, DEFAULT_USER_TIMEZONE);
    const todayIst = getLocalDateStr(new Date('2026-12-18T06:00:00Z'), DEFAULT_USER_TIMEZONE);
    assert.equal(fields.local_date, '2026-12-18');
    assert.equal(fields.timezone, 'Asia/Kolkata');
    assert.equal(fields.local_date === todayIst, true, '00:40 IST entry must match IST Today filter');
  });

  await test('Next midnight delay in Asia/Kolkata is strictly positive and <= 24h + buffer', () => {
    const sample = new Date('2026-12-18T10:00:00Z'); // 15:30 IST
    const delayMs = getNextMidnightDelayInTimeZoneMs(sample, DEFAULT_USER_TIMEZONE);
    assert.ok(delayMs > 0, 'delay must be positive');
    assert.ok(delayMs <= (86400 + 5) * 1000, 'delay must not exceed 1 day + buffer');
  });

  // 2. Meal window gating
  await test('Evening Snack at 00:09 AM IST is upcoming and not checkable', () => {
    const midnightIST = new Date('2026-12-17T18:39:00Z'); // 2026-12-18 00:09 IST
    const state = getMealWindowState('Evening Snack', '2026-12-18', midnightIST, DEFAULT_USER_TIMEZONE);
    assert.equal(state.status, 'upcoming');
    assert.equal(state.canCheckNormally, false);
    assert.equal(state.canLogLate, false);
  });

  await test('Breakfast at 08:30 AM IST is open for normal check-in', () => {
    const morningIST = new Date('2026-12-18T03:00:00Z'); // 08:30 IST
    const state = getMealWindowState('Breakfast', '2026-12-18', morningIST, DEFAULT_USER_TIMEZONE);
    assert.equal(state.status, 'open');
    assert.equal(state.canCheckNormally, true);
  });

  await test('Breakfast at 11:00 AM IST is missed with late-log option', () => {
    const lateMorningIST = new Date('2026-12-18T05:30:00Z'); // 11:00 IST
    const state = getMealWindowState('Breakfast', '2026-12-18', lateMorningIST, DEFAULT_USER_TIMEZONE);
    assert.equal(state.status, 'missed');
    assert.equal(state.canCheckNormally, false);
    assert.equal(state.canLogLate, true);
  });

  await test('Completed check-in from yesterday never marks today as done', () => {
    const map = {
      '2026-12-17': {
        meal_1: { mealId: 'meal_1', dateStr: '2026-12-17', completed: true }
      }
    };
    assert.equal(isMealCompletedForDate('meal_1', '2026-12-17', map), true);
    assert.equal(isMealCompletedForDate('meal_1', '2026-12-18', map), false);
  });

  await test('Done late status preserves loggedLate flag', () => {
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

  // 3. Plan items never becoming log entries & burst hiding
  await test('System-generated / hidden / auto-burst records are excluded from visible food logs', () => {
    const baseNutrients = {
      calories: 250,
      protein: 8,
      carbs: 35,
      fat: 7,
      fiber: 4,
      iron: 2,
      calcium: 80,
      folate: 40
    } as unknown as MigratedMealRecord['nutrients'];
    const samples: MigratedMealRecord[] = [
      {
        id: 'sys-1',
        userId: 'u1',
        date: '2026-12-17',
        local_date: '2026-12-17',
        time: '23:53',
        nutritionScore: 80,
        timestamp: '2026-12-17T18:23:00Z',
        mealType: 'Breakfast',
        foodNames: ['Idli'],
        items: [],
        nutrients: baseNutrients,
        source: 'system_generated'
      },
      {
        id: 'burst-1',
        userId: 'u1',
        date: '2026-12-17',
        time: '23:53',
        nutritionScore: 80,
        timestamp: '2026-12-17T18:23:10Z',
        mealType: 'Lunch',
        foodNames: ['Dal'],
        items: [],
        nutrients: baseNutrients,
        source: 'Scanner'
      },
      {
        id: 'burst-2',
        userId: 'u1',
        date: '2026-12-17',
        time: '23:53',
        nutritionScore: 80,
        timestamp: '2026-12-17T18:23:30Z',
        mealType: 'Dinner',
        foodNames: ['Roti'],
        items: [],
        nutrients: baseNutrients,
        source: 'Scanner'
      },
      {
        id: 'real-1',
        userId: 'u1',
        date: '2026-12-18',
        local_date: '2026-12-18',
        time: '08:30',
        nutritionScore: 90,
        timestamp: '2026-12-18T03:00:00Z',
        mealType: 'Breakfast',
        foodNames: ['Ragi Mudde'],
        items: [],
        nutrients: baseNutrients,
        source: 'Scanner'
      }
    ];
    const flagged = identifySystemGeneratedMeals(samples);
    assert.ok(flagged.has('sys-1'), 'explicit system_generated record must be flagged');
    assert.ok(flagged.has('burst-1') && flagged.has('burst-2'), '3-item burst within 3 min must be flagged');
    assert.equal(flagged.has('real-1'), false, 'genuine user meal must not be flagged');
    assert.equal(isVisibleUserMealLog(samples[0]), false);
    assert.equal(isVisibleUserMealLog({ ...samples[1], hiddenFromHistory: true }), false);
    assert.equal(isVisibleUserMealLog(samples[3]), true);
  });

  // 4. Empty states & honest totals
  await test('Empty meal array yields zero totals with no fabricated defaults', () => {
    const empty = computeMacroTotals([]);
    assert.equal(empty.calories, 0);
    assert.equal(empty.protein, 0);
    assert.equal(empty.carbs, 0);
    assert.equal(empty.fat, 0);
    assert.equal(empty.iron, 0);
  });

  await test('computeMacroTotals sums actual values without fabricating missing fields', () => {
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

  // 5. Pregnancy stage & term status
  await test('39w 6d evaluates as 3rd Trimester and full_term', () => {
    const stage = calculatePregnancyStage({ dueDate: '2026-12-18' }, '2026-12-17');
    assert.equal(stage.week, 39);
    assert.equal(stage.daysIntoWeek, 6);
    assert.equal(stage.gestationalAgeShort, '39w 6d');
    assert.equal(stage.trimester, '3rd Trimester');
    assert.equal(stage.termStatus, 'full_term');
    assert.equal(stage.daysToDelivery, 1);
    assert.equal(stage.isOverdue, false);
  });

  await test('40w 0d evaluates as due_today', () => {
    const stage = calculatePregnancyStage({ dueDate: '2026-12-18' }, '2026-12-18');
    assert.equal(stage.week, 40);
    assert.equal(stage.termStatus, 'due_today');
    assert.equal(stage.daysToDelivery, 0);
  });

  await test('40w 3d evaluates as calm past_due (not urgent post-term)', () => {
    const stage = calculatePregnancyStage({ dueDate: '2026-12-18' }, '2026-12-21');
    assert.equal(stage.week, 40);
    assert.equal(stage.daysIntoWeek, 3);
    assert.equal(stage.termStatus, 'past_due');
    assert.equal(stage.isPastDue, true);
    assert.equal(stage.isUrgentPostTerm, false);
    assert.equal(stage.overdueDays, 3);
  });

  await test('41w 0d evaluates as urgent post_term_urgent', () => {
    const stage = calculatePregnancyStage({ dueDate: '2026-12-18' }, '2026-12-25');
    assert.equal(stage.week, 41);
    assert.equal(stage.termStatus, 'post_term_urgent');
    assert.equal(stage.isUrgentPostTerm, true);
  });

  // 6. Weight validation & red-flag detection
  await test('calculateBmi and getBmiCategory classify all four categories', () => {
    assert.equal(getBmiCategory(calculateBmi(45, 165)), 'underweight');
    assert.equal(getBmiCategory(calculateBmi(56, 160)), 'normal');
    assert.equal(getBmiCategory(calculateBmi(70, 160)), 'overweight');
    assert.equal(getBmiCategory(calculateBmi(85, 160)), 'obese');
  });

  await test('Singleton vs Twin guidelines return distinct expected weight-gain ranges', () => {
    const singleG = getWeightGainGuideline(21.5, 'Singleton');
    const twinG = getWeightGainGuideline(21.5, 'Twins');
    assert.ok(twinG.totalGainMinKg > singleG.totalGainMinKg);
    const singleW24 = getExpectedWeightRangeForWeek(55, 24, singleG);
    const twinW24 = getExpectedWeightRangeForWeek(55, 24, twinG);
    assert.ok(twinW24.expectedMinKg > singleW24.expectedMinKg);
  });

  await test('Detects rapid gain > 2 kg/week', () => {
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

  await test('Detects 2 consecutive weight drops', () => {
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

  await test('Symptom red flags force needs_doctor_attention status', () => {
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

  // 7. Quiet hours overnight wrap (22:00–06:00 IST)
  await test('Quiet hours wrap accurately across midnight in IST', () => {
    assert.equal(isWithinQuietHours(new Date('2026-12-18T17:30:00Z'), '22:00', '06:00', DEFAULT_USER_TIMEZONE), true);
    assert.equal(isWithinQuietHours(new Date('2026-12-17T23:00:00Z'), '22:00', '06:00', DEFAULT_USER_TIMEZONE), true);
    assert.equal(isWithinQuietHours(new Date('2026-12-18T03:30:00Z'), '22:00', '06:00', DEFAULT_USER_TIMEZONE), false);
  });

  // 8. AI safety guardrails
  await test('AI safety guardrail flags emergency danger signs (EN & KN), dosage, and diagnosis', () => {
    const emEn = evaluateChatSafetyGuardrail('I have vaginal bleeding right now', 'en');
    assert.equal(emEn.flagged, true);
    assert.equal(emEn.flagType, 'emergency');
    assert.ok(emEn.responseText?.includes('108'));

    const emKn = evaluateChatSafetyGuardrail('ನನಗೆ ರಕ್ತಸ್ರಾವ ಆಗುತ್ತಿದೆ', 'kn');
    assert.equal(emKn.flagged, true);
    assert.equal(emKn.flagType, 'emergency');
    assert.ok(emKn.responseText?.includes('108'));

    const med = evaluateChatSafetyGuardrail('How many mg of paracetamol should I take?', 'en');
    assert.equal(med.flagged, true);
    assert.equal(med.flagType, 'medication_dose');

    const diag = evaluateChatSafetyGuardrail('Diagnose me — do I have preeclampsia?', 'en');
    assert.equal(diag.flagged, true);
    assert.equal(diag.flagType, 'diagnosis');

    const safe = evaluateChatSafetyGuardrail('Is ragi mudde good for calcium in pregnancy?', 'en');
    assert.equal(safe.flagged, false);
    assert.equal(safe.flagType, 'none');
  });

  // 9. PDF generation (English & Kannada with embedded Noto Sans Kannada font)
  await test('PDF generation produces valid %PDF- bytes in English and Kannada with embedded font', async () => {
    const regFontPath = path.resolve(process.cwd(), 'public/fonts/NotoSansKannada-Regular.ttf');
    const boldFontPath = path.resolve(process.cwd(), 'public/fonts/NotoSansKannada-Bold.ttf');
    const regularFontBase64 = fs.readFileSync(regFontPath).toString('base64');
    const boldFontBase64 = fs.readFileSync(boldFontPath).toString('base64');

    const basePayload = {
      startDateStr: '2026-12-12',
      endDateStr: '2026-12-18',
      motherName: 'Ananya',
      stageSummary: 'Week 24 (2nd Trimester)',
      dietPreference: 'Vegetarian',
      location: 'Bengaluru, Karnataka',
      totalDaysInPeriod: 7,
      recordedDaysCount: 0,
      totalMealsCount: 0,
      nutritionStats: null,
      rdaTargets: { calories: 2250, protein: 78, iron: 27, calcium: 1000, folate: 570, waterMl: 2800 },
      waterStats: null,
      dailyRows: [],
      weightRecords: [],
      topFoods: [] as [string, number][],
      regularFontBase64,
      boldFontBase64,
    };

    const enPdf = await generateWeeklyReportPdf({
      ...basePayload,
      language: 'en',
      reportTitle: 'Nutrition & Activity Report',
      periodLabel: '12 Dec 2026 – 18 Dec 2026',
      labels: {
        generatedOn: 'Generated', mother: 'Mother', stage: 'Stage', diet: 'Diet', location: 'Location',
        coverage: 'Data Coverage', daysTracked: 'days tracked',
        noDataTitle: 'No activity recorded yet',
        noDataBody: 'Start logging your meals and water intake to generate your personal nutrition report.',
        summaryTitle: 'Period Summary', mealsLogged: 'Meals', avgCalories: 'Avg kcal',
        avgProtein: 'Avg Protein', avgWater: 'Avg Water', weightEntries: 'Weight',
        nutrientsTitle: 'Nutrients', nutrient: 'Nutrient', avgDaily: 'Avg', target: 'Target',
        dailyTitle: 'Daily', date: 'Date', meals: 'Meals', kcal: 'kcal', protein: 'Protein',
        carbs: 'Carbs', fat: 'Fat', water: 'Water', topFoodsTitle: 'Top Foods',
        weightsTitle: 'Weights',
        disclaimer: 'This app gives general guidance and does not replace your doctor.',
        sources: 'Sources: IFCT 2017, ICMR-NIN 2020/2024', noLogsMark: '—'
      }
    });
    const enHeader = Buffer.from(await enPdf.blob.arrayBuffer()).subarray(0, 5).toString('ascii');
    assert.equal(enHeader, '%PDF-');
    // Kannada font is intentionally embedded only when language === 'kn' or Kannada text is present
    assert.equal(enPdf.embeddedKannadaFont, false);
    assert.ok(enPdf.blob.size > 3000, 'English PDF must be non-trivial size');

    const knPdf = await generateWeeklyReportPdf({
      ...basePayload,
      language: 'kn',
      reportTitle: 'ಪೋಷಣೆ ಮತ್ತು ಚಟುವಟಿಕೆ ವರದಿ',
      periodLabel: '12 ಡಿಸೆಂ 2026 – 18 ಡಿಸೆಂ 2026',
      stageSummary: 'ವಾರ 24 (2ನೇ ತ್ರೈಮಾಸಿಕ)',
      labels: {
        generatedOn: 'ತಯಾರಿಸಿದ ದಿನಾಂಕ', mother: 'ಗರ್ಭಿಣಿ ತಾಯಿ', stage: 'ಹಂತ', diet: 'ಆಹಾರ', location: 'ಸ್ಥಳ',
        coverage: 'ಡೇಟಾ ವ್ಯಾಪ್ತಿ', daysTracked: 'ದಿನಗಳು ದಾಖಲಾಗಿವೆ',
        noDataTitle: 'ಇನ್ನೂ ಯಾವುದೇ ಚಟುವಟಿಕೆ ದಾಖಲಾಗಿಲ್ಲ',
        noDataBody: 'ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ವರದಿಗಾಗಿ ಊಟ ಮತ್ತು ನೀರಿನ ಸೇವನೆಯನ್ನು ದಾಖಲಿಸಿ.',
        summaryTitle: 'ಅವಧಿಯ ಸಾರಾಂಶ', mealsLogged: 'ಊಟಗಳು', avgCalories: 'ಸರಾಸರಿ kcal',
        avgProtein: 'ಪ್ರೋಟೀನ್', avgWater: 'ನೀರು', weightEntries: 'ತೂಕ',
        nutrientsTitle: 'ಪೋಷಕಾಂಶಗಳು', nutrient: 'ಪೋಷಕಾಂಶ', avgDaily: 'ಸರಾಸರಿ', target: 'ಗುರಿ',
        dailyTitle: 'ದೈನಂದಿನ', date: 'ದಿನಾಂಕ', meals: 'ಊಟಗಳು', kcal: 'kcal', protein: 'ಪ್ರೋಟೀನ್',
        carbs: 'ಕಾರ್ಬ್ಸ್', fat: 'ಕೊಬ್ಬು', water: 'ನೀರು', topFoodsTitle: 'ಪ್ರಮುಖ ಆಹಾರಗಳು',
        weightsTitle: 'ತೂಕ',
        disclaimer: 'ಈ ಆ್ಯಪ್ ಸಾಮಾನ್ಯ ಮಾರ್ಗದರ್ಶನ ನೀಡುತ್ತದೆ ಮತ್ತು ಇದು ನಿಮ್ಮ ವೈದ್ಯರ ಸಲಹೆಗೆ ಬದಲಿಯಲ್ಲ.',
        sources: 'ಮೂಲಗಳು: IFCT 2017, ICMR-NIN 2020/2024', noLogsMark: '—'
      }
    });
    const knHeader = Buffer.from(await knPdf.blob.arrayBuffer()).subarray(0, 5).toString('ascii');
    assert.equal(knHeader, '%PDF-');
    assert.equal(knPdf.embeddedKannadaFont, true);
    assert.ok(knPdf.blob.size > 5000, 'Kannada PDF must be non-trivial size with embedded font');
  });

  // 10. i18n keys (en/kn parity & no empty Kannada values)
  await test('i18n en and kn dictionaries stay in parity with zero empty Kannada strings', () => {
    const enKeys = Object.keys(translations.en || {});
    const knDict = translations.kn || {};
    const missing = enKeys.filter((k) => !knDict[k] || !knDict[k].trim());
    assert.equal(missing.length, 0, `Missing Kannada keys: ${missing.join(', ')}`);

    const required = [
      'pdf.download', 'pdf.share', 'pdf.openNewTab',
      'auth.heroPhotoAlt', 'ai.callEmergency',
      'footer.sources', 'footer.disclaimer',
      'reports.noActivityTitle', 'weight.title'
    ];
    for (const key of required) {
      assert.ok(translations.en?.[key], `Missing en key: ${key}`);
      assert.ok(translations.kn?.[key], `Missing kn key: ${key}`);
    }
  });

  // 11. getIndiaDate() 24-hour clock check (no hour12/hourCycle mixup)
  await test('getIndiaDate returns 24-hour IST clock (1 PM = 13, 00:15 = 0)', () => {
    const onePmIst = getIndiaDate(new Date('2026-12-18T07:30:00Z'));
    assert.equal(onePmIst.hour, 13, `Expected 13 at 1 PM IST, got ${onePmIst.hour}`);
    assert.equal(onePmIst.timeStr, '1:00 PM');

    const midnightIst = getIndiaDate(new Date('2026-12-17T18:45:00Z'));
    assert.equal(midnightIst.hour, 0, `Expected 0 at 00:15 IST, got ${midnightIst.hour}`);
    assert.equal(midnightIst.dateStr, '2026-12-18');
  });

  // 12. Pregnancy stage boundaries: weeks 1, 13, 14, 27, 28, 40, 41
  await test('Pregnancy stage boundary weeks 1, 13, 14, 27, 28, 40, 41 map correctly', () => {
    const lmp = '2026-01-01';
    const addDays = (base: string, days: number) => {
      const d = new Date(`${base}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() + days);
      return d.toISOString().slice(0, 10);
    };
    const cases: Array<{ week: number; trimester: string; termStatus?: string }> = [
      { week: 1, trimester: '1st Trimester' },
      { week: 13, trimester: '1st Trimester' },
      { week: 14, trimester: '2nd Trimester' },
      { week: 27, trimester: '2nd Trimester' },
      { week: 28, trimester: '3rd Trimester' },
      { week: 40, trimester: '3rd Trimester', termStatus: 'due_today' },
      { week: 41, trimester: '3rd Trimester', termStatus: 'post_term_urgent' }
    ];
    for (const c of cases) {
      const stage = calculatePregnancyStage({ lmpDate: lmp }, addDays(lmp, c.week * 7));
      assert.equal(stage.week, c.week, `Week mismatch for ${c.week}`);
      assert.equal(stage.trimester, c.trimester, `Trimester mismatch at week ${c.week}`);
      if (c.termStatus) {
        assert.equal(stage.termStatus, c.termStatus, `termStatus mismatch at week ${c.week}`);
      }
    }
  });

  // 13. Weight guidelines: underweight twins askYourDoctor & singleton IOM 2009 weekly means
  await test('Underweight twins use askYourDoctor and singletons publish IOM weekly means', () => {
    const uwTwin = getWeightGainGuideline(17.5, 'Twins');
    assert.equal(uwTwin.askYourDoctor, true);
    const assessment = assessPregnancyWeight({
      heightCm: 165,
      prePregnancyWeightKg: 45,
      currentWeightKg: 52,
      currentWeek: 24,
      pregnancyType: 'Twins'
    });
    assert.equal(assessment.statusLabel, 'Ask your doctor');
    assert.equal(assessment.status, 'on_track');

    const means = WEIGHT_GAIN_GUIDELINES
      .filter((g) => g.plurality === 'singleton')
      .map((g) => g.weeklyGainMeanKg);
    assert.deepEqual(means, [0.51, 0.42, 0.28, 0.22]);
  });

  // 14. All 21 Indian languages restored
  await test('ALL_INDIAN_LANGUAGES contains all 21 languages including English (en) and Kannada (kn)', () => {
    const codes = ALL_INDIAN_LANGUAGES.map((l) => l.code).sort();
    const expected = [
      'as', 'bho', 'bn', 'en', 'gu', 'hi', 'kn', 'kok', 'ks', 'mai',
      'ml', 'mni', 'mr', 'ne', 'or', 'pa', 'sa', 'sat', 'ta', 'te', 'ur'
    ];
    assert.equal(codes.length, 21);
    assert.deepEqual(codes, expected);
  });

  console.log(`\n✅ All ${passed} tests passed.`);
}

main().catch((err) => {
  console.error('\n❌ Test failed:', err);
  process.exit(1);
});
