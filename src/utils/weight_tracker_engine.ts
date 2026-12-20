/**
 * Pregnancy Weight-Gain Tracker Engine
 * Uses IOM/NAM 2009 + ICMR-NIN 2020 guidelines for singleton and twin pregnancies.
 * Pure, deterministic functions so unit tests can verify every edge case directly.
 */

import {
  BmiCategory,
  WEIGHT_GAIN_GUIDELINES,
  WeightGainGuideline,
  RedFlagSymptomId
} from '../data/weight_gain_guidelines';

export interface WeeklyWeightEntry {
  id: string;
  date: string; // ISO YYYY-MM-DD
  week: number; // gestational week 0–42
  weightKg: number;
  symptoms?: RedFlagSymptomId[];
  notes?: string;
}

export type WeightStatus =
  | 'on_track'
  | 'slightly_low'
  | 'slightly_high'
  | 'needs_doctor_attention';

export interface WeightRangeForWeek {
  expectedMinKg: number;
  expectedMaxKg: number;
  expectedGainMinKg: number;
  expectedGainMaxKg: number;
}

export interface WeightAssessment {
  bmi: number;
  bmiCategory: BmiCategory;
  guideline: WeightGainGuideline;
  expectedForWeek: WeightRangeForWeek;
  totalGainKg: number;
  status: WeightStatus;
  statusLabel: string;
  guidanceTitle: string;
  guidanceBody: string;
  redFlags: string[];
  hasRedFlags: boolean;
}

export interface WeightChartPoint {
  week: number;
  label: string;
  recommendedMinKg: number;
  recommendedMaxKg: number;
  recommendedBandRange: [number, number];
  actualWeightKg: number | null;
}

export function calculateBmi(weightKg: number, heightCm: number): number {
  if (!weightKg || weightKg <= 0 || !heightCm || heightCm <= 0) return 0;
  const hM = heightCm / 100;
  return Number((weightKg / (hM * hM)).toFixed(1));
}

export function getBmiCategory(bmi: number): BmiCategory {
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25.0) return 'normal';
  if (bmi < 30.0) return 'overweight';
  return 'obese';
}

export function normalizePlurality(raw?: string): 'singleton' | 'twins' {
  if (!raw) return 'singleton';
  const low = raw.toLowerCase();
  if (low.includes('twin') || low.includes('triplet') || low.includes('multiple')) {
    return 'twins';
  }
  return 'singleton';
}

export function getWeightGainGuideline(
  bmi: number,
  pregnancyType?: string
): WeightGainGuideline {
  const cat = getBmiCategory(bmi || 21.5);
  const plurality = normalizePlurality(pregnancyType);
  return (
    WEIGHT_GAIN_GUIDELINES.find(
      (g) => g.bmiCategory === cat && g.plurality === plurality
    ) || WEIGHT_GAIN_GUIDELINES[1]
  );
}

/**
 * Expected cumulative weight range (in kg) for a given gestational week.
 * Linear ramp across Weeks 1–13, then IOM weekly rate for Weeks 14–40.
 */
export function getExpectedWeightRangeForWeek(
  prePregnancyWeightKg: number,
  week: number,
  guideline: WeightGainGuideline
): WeightRangeForWeek {
  const w = Math.max(0, Math.min(40, week));
  let gainMin = 0;
  let gainMax = 0;

  if (w <= 13) {
    const frac = w / 13;
    gainMin = guideline.firstTrimesterMinKg * frac;
    gainMax = guideline.firstTrimesterMaxKg * frac;
  } else {
    const extraWeeks = w - 13;
    gainMin = guideline.firstTrimesterMinKg + extraWeeks * guideline.weeklyGainMinKg;
    gainMax = guideline.firstTrimesterMaxKg + extraWeeks * guideline.weeklyGainMaxKg;
  }

  // Cap at guideline total range for display consistency
  gainMin = Number(Math.min(gainMin, guideline.totalGainMinKg).toFixed(1));
  gainMax = Number(Math.min(gainMax, guideline.totalGainMaxKg).toFixed(1));

  return {
    expectedGainMinKg: gainMin,
    expectedGainMaxKg: gainMax,
    expectedMinKg: Number((prePregnancyWeightKg + gainMin).toFixed(1)),
    expectedMaxKg: Number((prePregnancyWeightKg + gainMax).toFixed(1))
  };
}

export function detectWeightRedFlags(
  entries: WeeklyWeightEntry[],
  currentWeek: number,
  activeSymptoms: RedFlagSymptomId[] = []
): string[] {
  const flags: string[] = [];
  const sorted = [...entries].sort((a, b) => a.week - b.week || a.date.localeCompare(b.date));

  // 1. Sudden rapid gain > 2 kg in a single week
  if (sorted.length >= 2) {
    const latest = sorted[sorted.length - 1];
    const prev = sorted[sorted.length - 2];
    const weekDelta = Math.max(1, latest.week - prev.week);
    const weeklyGain = (latest.weightKg - prev.weightKg) / weekDelta;
    if (weeklyGain > 2.0) {
      flags.push(
        `Sudden weight gain of ${(latest.weightKg - prev.weightKg).toFixed(1)} kg in ${weekDelta} week${weekDelta === 1 ? '' : 's'} (over 2 kg/week). Please speak with your doctor promptly to check blood pressure and swelling.`
      );
    }
  }

  // 2. Two consecutive weeks of weight drop
  if (sorted.length >= 3) {
    const n = sorted.length;
    if (sorted[n - 1].weightKg < sorted[n - 2].weightKg && sorted[n - 2].weightKg < sorted[n - 3].weightKg) {
      flags.push(
        'Weight has decreased for 2 consecutive check-ins. Please discuss this with your doctor at your earliest convenience.'
      );
    }
  }

  // 3. Symptom-based red flags
  const symptomLabels: Record<RedFlagSymptomId, string> = {
    swelling_face_hands: 'Sudden swelling of face, hands, or feet can be a sign of high blood pressure in pregnancy — contact your doctor/hospital today.',
    severe_headache: 'A severe, persistent headache in pregnancy needs prompt medical review — contact your doctor/hospital today.',
    blurred_vision: 'Blurred vision or seeing spots needs urgent medical evaluation — contact your doctor/hospital today.',
    upper_abdominal_pain: 'Upper abdominal pain in pregnancy should be checked promptly by your doctor/hospital today.',
    reduced_fetal_movement: currentWeek >= 28
      ? 'Reduced baby movements after 28 weeks needs urgent evaluation — contact your doctor or labour ward today.'
      : 'If you are concerned about baby movements, contact your doctor today.'
  };

  activeSymptoms.forEach((sym) => {
    if (symptomLabels[sym]) flags.push(symptomLabels[sym]);
  });

  return flags;
}

export function assessPregnancyWeight(params: {
  heightCm: number;
  prePregnancyWeightKg: number;
  currentWeightKg: number;
  currentWeek: number;
  pregnancyType?: string;
  entries?: WeeklyWeightEntry[];
  activeSymptoms?: RedFlagSymptomId[];
}): WeightAssessment {
  const {
    heightCm,
    prePregnancyWeightKg,
    currentWeightKg,
    currentWeek,
    pregnancyType,
    entries = [],
    activeSymptoms = []
  } = params;

  const bmi = calculateBmi(prePregnancyWeightKg, heightCm);
  const bmiCategory = getBmiCategory(bmi);
  const guideline = getWeightGainGuideline(bmi, pregnancyType);
  const expectedForWeek = getExpectedWeightRangeForWeek(
    prePregnancyWeightKg,
    currentWeek,
    guideline
  );
  const totalGainKg = Number((currentWeightKg - prePregnancyWeightKg).toFixed(1));
  const redFlags = detectWeightRedFlags(entries, currentWeek, activeSymptoms);
  const hasRedFlags = redFlags.length > 0;

  let status: WeightStatus = 'on_track';
  let statusLabel = 'On track';
  let guidanceTitle = 'Your weight gain is right in the recommended range';
  let guidanceBody = guideline.clinicalNote;

  if (hasRedFlags) {
    status = 'needs_doctor_attention';
    statusLabel = 'Needs doctor attention';
    guidanceTitle = 'Please contact your doctor or hospital';
    guidanceBody = redFlags[0];
  } else if (guideline.askYourDoctor) {
    status = 'on_track';
    statusLabel = 'Ask your doctor';
    guidanceTitle = 'Ask your doctor for your target range';
    guidanceBody = guideline.clinicalNote;
  } else if (currentWeightKg < expectedForWeek.expectedMinKg - 2.0) {
    status = 'needs_doctor_attention';
    statusLabel = 'Needs doctor attention';
    guidanceTitle = 'Weight is below the expected range — check in with your doctor';
    guidanceBody = 'Gaining slowly can happen due to nausea or busy routines, and your doctor can help you with safe ways to nourish yourself and your baby.';
  } else if (currentWeightKg < expectedForWeek.expectedMinKg) {
    status = 'slightly_low';
    statusLabel = 'Slightly low';
    guidanceTitle = 'A little below the target range this week';
    guidanceBody = 'No need to worry. Try adding one small calorie- and protein-rich snack daily (such as ragi malt with milk, boiled chana, soaked nuts, or curd with fruit) and mention it at your next visit.';
  } else if (currentWeightKg > expectedForWeek.expectedMaxKg + 2.5) {
    status = 'needs_doctor_attention';
    statusLabel = 'Needs doctor attention';
    guidanceTitle = 'Weight is above the expected range — check in with your doctor';
    guidanceBody = 'Never skip meals or diet during pregnancy. Share your weight trend with your doctor so they can check blood pressure, swelling, and blood sugar peacefully.';
  } else if (currentWeightKg > expectedForWeek.expectedMaxKg) {
    status = 'slightly_high';
    statusLabel = 'Slightly high';
    guidanceTitle = 'A little above the target range this week';
    guidanceBody = 'Stay calm and never restrict meals. Focus on whole dals, vegetables, home-cooked millets, plenty of water, and gentle walking if approved by your doctor.';
  }

  return {
    bmi,
    bmiCategory,
    guideline,
    expectedForWeek,
    totalGainKg,
    status,
    statusLabel,
    guidanceTitle,
    guidanceBody,
    redFlags,
    hasRedFlags
  };
}

/**
 * Generates monthly/4-week milestones from Week 0 to Week 40 for the Recharts band chart.
 */
export function buildMonthlyWeightChartSeries(params: {
  prePregnancyWeightKg: number;
  guideline: WeightGainGuideline;
  entries: WeeklyWeightEntry[];
}): WeightChartPoint[] {
  const { prePregnancyWeightKg, guideline, entries } = params;
  const weeks = [0, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40];
  const byWeek = new Map<number, number>();
  entries.forEach((e) => {
    byWeek.set(e.week, e.weightKg);
  });

  // Also snap any entry to its nearest 4-week bucket if exact bucket empty
  const findNearestActual = (w: number): number | null => {
    if (byWeek.has(w)) return byWeek.get(w)!;
    const close = entries
      .filter((e) => Math.abs(e.week - w) <= 1)
      .sort((a, b) => Math.abs(a.week - w) - Math.abs(b.week - w))[0];
    return close ? close.weightKg : null;
  };

  return weeks.map((week) => {
    const exp = getExpectedWeightRangeForWeek(prePregnancyWeightKg, week, guideline);
    return {
      week,
      label: `W${week}`,
      recommendedMinKg: exp.expectedMinKg,
      recommendedMaxKg: exp.expectedMaxKg,
      recommendedBandRange: [exp.expectedMinKg, exp.expectedMaxKg],
      actualWeightKg: week === 0 ? prePregnancyWeightKg : findNearestActual(week)
    };
  });
}
