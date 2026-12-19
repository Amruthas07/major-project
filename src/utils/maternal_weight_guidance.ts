/**
 * maternal_weight_guidance.ts
 * Clinical Maternal Weight Recommendations & Progression Engine
 *
 * Compliant with ICMR-NIN (National Institute of Nutrition, India),
 * FOGSI (Federation of Obstetric and Gynaecological Societies of India),
 * and Institute of Medicine (IOM) clinical reference standards for pregnancy weight gain.
 */

import { calculatePregnancyStage, type PregnancyStageInput } from './pregnancy_stage';

export type BmiCategory = 'Underweight' | 'Normal Weight' | 'Overweight' | 'Obese';

export type WeightGainStatus = 'within' | 'below' | 'above' | 'insufficient_data';

export interface WeeklyWeightCurvePoint {
  week: number;
  minGainKg: number;
  maxGainKg: number;
  minTotalWeightKg: number;
  maxTotalWeightKg: number;
  midWeightKg: number;
}

export interface MaternalWeightGuidanceResult {
  canCalculate: boolean;
  missingDataReason?: string;
  heightCm: number;
  prePregnancyWeightKg: number;
  currentWeightKg: number;
  currentWeek: number;
  pregnancyType: 'singleton' | 'twins' | 'multiple';

  // BMI calculations
  prePregnancyBmi: number;
  bmiCategory: BmiCategory;
  bmiCategoryLabel: string;
  bmiCategoryDescription: string;

  // Weight changes
  totalWeightChangeKg: number;
  currentExpectedMinGainKg: number;
  currentExpectedMaxGainKg: number;
  recommendedMinTotalWeightKg: number;
  recommendedMaxTotalWeightKg: number;

  // Status & Trajectory
  status: WeightGainStatus;
  statusLabel: string;
  statusColor: 'green' | 'amber' | 'rose' | 'gray';
  statusAdvice: string;

  // Coming month trajectory (next 4 weeks)
  suggestedMonthlyGainMinKg: number;
  suggestedMonthlyGainMaxKg: number;
  suggestedMonthlyTrendText: string;

  // Total pregnancy recommended gain
  totalRecommendedGainMinKg: number;
  totalRecommendedGainMaxKg: number;
  totalRecommendedGainText: string;

  // 40-week curve for visualization
  referenceCurve: WeeklyWeightCurvePoint[];

  // Clinical source & disclaimers
  clinicalSource: string;
  disclaimer: string;
}

/**
 * Calculates BMI: Weight (kg) / Height (m)²
 */
export function calculateBmi(weightKg: number, heightCm: number): number {
  if (!weightKg || !heightCm || heightCm <= 0) return 0;
  const heightM = heightCm / 100;
  return Number((weightKg / (heightM * heightM)).toFixed(1));
}

/**
 * Categorizes Pre-Pregnancy BMI according to ICMR-NIN / WHO standards
 */
export function getBmiCategory(bmi: number): {
  category: BmiCategory;
  label: string;
  description: string;
} {
  if (bmi <= 0) {
    return {
      category: 'Normal Weight',
      label: 'Pending Baseline Data',
      description: 'Please enter pre-pregnancy weight and height.'
    };
  }
  if (bmi < 18.5) {
    return {
      category: 'Underweight',
      label: 'Underweight (BMI < 18.5)',
      description: 'Higher gestational weight gain recommended to support healthy fetal growth and prevent low birth weight.'
    };
  }
  if (bmi <= 24.9) {
    return {
      category: 'Normal Weight',
      label: 'Normal Weight (BMI 18.5 – 24.9)',
      description: 'Healthy baseline BMI. Steady, gradual weight gain supports maternal tissue expansion and fetal vitality.'
    };
  }
  if (bmi <= 29.9) {
    return {
      category: 'Overweight',
      label: 'Overweight (BMI 25.0 – 29.9)',
      description: 'Controlled, steady weight gain recommended to mitigate gestational diabetes and pre-eclampsia risks.'
    };
  }
  return {
    category: 'Obese',
    label: 'Obese (BMI ≥ 30.0)',
    description: 'Carefully monitored weight trajectory. Weight loss is NOT recommended; focus on nutrient density.'
  };
}

/**
 * Calculates comprehensive clinical maternal weight guidance
 */
export function calculateMaternalWeightGuidance(params: {
  heightCm?: number;
  prePregnancyWeightKg?: number;
  currentWeightKg?: number;
  weeksPregnant?: number;
  lmpDate?: string;
  dueDate?: string;
  revisedDueDate?: string;
  pregnancyStatus?: PregnancyStageInput['pregnancyStatus'];
  pregnancyType?: 'singleton' | 'twins' | 'multiple';
}): MaternalWeightGuidanceResult {
  const heightCm = params.heightCm || 0;
  const prePregnancyWeightKg = params.prePregnancyWeightKg || 0;
  const currentWeightKg = params.currentWeightKg || prePregnancyWeightKg;
  const stage = calculatePregnancyStage({
    lmpDate: params.lmpDate,
    dueDate: params.dueDate,
    revisedDueDate: params.revisedDueDate,
    pregnancyStatus: params.pregnancyStatus
  });
  const hasStageWeek = stage.hasStageData && stage.week !== null;
  const rawWeek = hasStageWeek
    ? stage.week!
    : (typeof params.weeksPregnant === 'number' && params.weeksPregnant > 0 ? params.weeksPregnant : null);
  const currentWeek = rawWeek !== null ? Math.min(42, Math.max(0, rawWeek)) : -1;
  const pregnancyType = params.pregnancyType || 'singleton';

  const clinicalSource = 'ICMR-NIN 2020 Dietary Guidelines for Indians & FOGSI Clinical Antenatal Reference';
  const disclaimer = 'Recommendations are clinical reference ranges based on pre-pregnancy BMI. Individual gestational weight trends must be reviewed by your treating obstetrician. Never attempt intentional weight loss during pregnancy.';

  // Check if essential baseline data (including valid pregnancy dates/week) is present
  if (heightCm <= 50 || prePregnancyWeightKg <= 25 || currentWeek < 0) {
    return {
      canCalculate: false,
      missingDataReason:
        currentWeek < 0
          ? 'Pregnancy dates (LMP or Due Date) are missing. Please add your dates in Profile to generate gestational weight-gain guidance.'
          : 'Pre-pregnancy weight or height is missing. Please update your profile to generate reliable weight-gain guidance.',
      heightCm,
      prePregnancyWeightKg,
      currentWeightKg,
      currentWeek,
      pregnancyType,
      prePregnancyBmi: 0,
      bmiCategory: 'Normal Weight',
      bmiCategoryLabel: 'Baseline Data Required',
      bmiCategoryDescription: 'Enter pre-pregnancy weight and height in your profile.',
      totalWeightChangeKg: 0,
      currentExpectedMinGainKg: 0,
      currentExpectedMaxGainKg: 0,
      recommendedMinTotalWeightKg: currentWeightKg,
      recommendedMaxTotalWeightKg: currentWeightKg,
      status: 'insufficient_data',
      statusLabel: 'Baseline Required',
      statusColor: 'gray',
      statusAdvice: 'Please record your height and pre-pregnancy weight in your Maternal Profile.',
      suggestedMonthlyGainMinKg: 1.2,
      suggestedMonthlyGainMaxKg: 1.8,
      suggestedMonthlyTrendText: 'Expected ~1.2 – 1.8 kg/month (once baseline is recorded)',
      totalRecommendedGainMinKg: 11.5,
      totalRecommendedGainMaxKg: 16.0,
      totalRecommendedGainText: '11.5 – 16.0 kg (standard reference)',
      referenceCurve: [],
      clinicalSource,
      disclaimer
    };
  }

  const prePregnancyBmi = calculateBmi(prePregnancyWeightKg, heightCm);
  const { category: bmiCategory, label: bmiCategoryLabel, description: bmiCategoryDescription } = getBmiCategory(prePregnancyBmi);

  // Total gain parameters based on pre-pregnancy BMI & singleton vs multiple
  let totalMinGain = 11.5;
  let totalMaxGain = 16.0;
  let weeklyRateMin = 0.35; // kg/week in 2nd and 3rd trimester
  let weeklyRateMax = 0.50;

  if (pregnancyType === 'twins' || pregnancyType === 'multiple') {
    if (bmiCategory === 'Underweight' || bmiCategory === 'Normal Weight') {
      totalMinGain = 16.8;
      totalMaxGain = 24.5;
      weeklyRateMin = 0.55;
      weeklyRateMax = 0.75;
    } else if (bmiCategory === 'Overweight') {
      totalMinGain = 14.1;
      totalMaxGain = 22.7;
      weeklyRateMin = 0.45;
      weeklyRateMax = 0.65;
    } else {
      totalMinGain = 11.3;
      totalMaxGain = 19.1;
      weeklyRateMin = 0.35;
      weeklyRateMax = 0.55;
    }
  } else {
    // Singleton
    switch (bmiCategory) {
      case 'Underweight':
        totalMinGain = 12.5;
        totalMaxGain = 18.0;
        weeklyRateMin = 0.44;
        weeklyRateMax = 0.58;
        break;
      case 'Normal Weight':
        totalMinGain = 11.5;
        totalMaxGain = 16.0;
        weeklyRateMin = 0.35;
        weeklyRateMax = 0.50;
        break;
      case 'Overweight':
        totalMinGain = 7.0;
        totalMaxGain = 11.5;
        weeklyRateMin = 0.23;
        weeklyRateMax = 0.33;
        break;
      case 'Obese':
        totalMinGain = 5.0;
        totalMaxGain = 9.0;
        weeklyRateMin = 0.17;
        weeklyRateMax = 0.27;
        break;
    }
  }

  // Calculate expected gain for current gestational week:
  // 1st trimester (weeks 1–13): 0.5 to 2.0 kg total gain
  // 2nd & 3rd trimester (weeks 14–40): base + (week - 13) * weeklyRate
  const getExpectedGainForWeek = (wk: number) => {
    if (wk <= 13) {
      const fraction = wk / 13;
      return {
        min: Number((0.5 * fraction).toFixed(1)),
        max: Number((2.0 * fraction).toFixed(1))
      };
    }
    const weeksIn2ndAnd3rd = wk - 13;
    const min = Number((0.5 + weeksIn2ndAnd3rd * weeklyRateMin).toFixed(1));
    const max = Number((2.0 + weeksIn2ndAnd3rd * weeklyRateMax).toFixed(1));
    return { min, max };
  };

  const currentExpected = getExpectedGainForWeek(currentWeek);
  const totalWeightChangeKg = Number((currentWeightKg - prePregnancyWeightKg).toFixed(1));
  const recommendedMinTotalWeightKg = Number((prePregnancyWeightKg + currentExpected.min).toFixed(1));
  const recommendedMaxTotalWeightKg = Number((prePregnancyWeightKg + currentExpected.max).toFixed(1));

  // Determine trajectory status
  let status: WeightGainStatus = 'within';
  let statusLabel = 'Within Recommended Range';
  let statusColor: 'green' | 'amber' | 'rose' | 'gray' = 'green';
  let statusAdvice = 'Your pregnancy weight gain trajectory aligns with ICMR & FOGSI clinical recommendations for your pre-pregnancy BMI.';

  const toleranceMargin = 0.5; // 0.5 kg tolerance band for healthy variation
  if (totalWeightChangeKg < currentExpected.min - toleranceMargin) {
    status = 'below';
    statusLabel = 'Below Recommended Range';
    statusColor = 'amber';
    statusAdvice = 'Weight gain is currently below the expected reference for week ' + currentWeek + '. Review caloric intake, nutrient density, and fetal growth parameters with your obstetrician.';
  } else if (totalWeightChangeKg > currentExpected.max + toleranceMargin) {
    status = 'above';
    statusLabel = 'Above Recommended Range';
    statusColor = 'amber';
    statusAdvice = 'Weight gain is currently above the expected reference for week ' + currentWeek + '. Focus on whole grains, fiber, and reducing refined sugars. Never restrict calories or try to lose weight without clinical guidance.';
  }

  // Suggested monthly trend (for the coming 4 weeks)
  const suggestedMonthlyGainMinKg = Number((weeklyRateMin * 4).toFixed(1));
  const suggestedMonthlyGainMaxKg = Number((weeklyRateMax * 4).toFixed(1));
  const suggestedMonthlyTrendText = currentWeek <= 13
    ? 'Expected ~0.5 – 1.0 kg total during early pregnancy'
    : `+${suggestedMonthlyGainMinKg} to +${suggestedMonthlyGainMaxKg} kg expected over the next month (~${weeklyRateMin.toFixed(2)}–${weeklyRateMax.toFixed(2)} kg/wk)`;

  const totalRecommendedGainText = `${totalMinGain} – ${totalMaxGain} kg total`;

  // Build full 40-week reference curve for visual charting
  const referenceCurve: WeeklyWeightCurvePoint[] = [];
  for (let w = 0; w <= 40; w += 2) {
    const gain = getExpectedGainForWeek(w);
    const minTotal = Number((prePregnancyWeightKg + gain.min).toFixed(1));
    const maxTotal = Number((prePregnancyWeightKg + gain.max).toFixed(1));
    const mid = Number(((minTotal + maxTotal) / 2).toFixed(1));
    referenceCurve.push({
      week: w,
      minGainKg: gain.min,
      maxGainKg: gain.max,
      minTotalWeightKg: minTotal,
      maxTotalWeightKg: maxTotal,
      midWeightKg: mid
    });
  }

  return {
    canCalculate: true,
    heightCm,
    prePregnancyWeightKg,
    currentWeightKg,
    currentWeek,
    pregnancyType,
    prePregnancyBmi,
    bmiCategory,
    bmiCategoryLabel,
    bmiCategoryDescription,
    totalWeightChangeKg,
    currentExpectedMinGainKg: currentExpected.min,
    currentExpectedMaxGainKg: currentExpected.max,
    recommendedMinTotalWeightKg,
    recommendedMaxTotalWeightKg,
    status,
    statusLabel,
    statusColor,
    statusAdvice,
    suggestedMonthlyGainMinKg,
    suggestedMonthlyGainMaxKg,
    suggestedMonthlyTrendText,
    totalRecommendedGainMinKg: totalMinGain,
    totalRecommendedGainMaxKg: totalMaxGain,
    totalRecommendedGainText,
    referenceCurve,
    clinicalSource,
    disclaimer
  };
}
