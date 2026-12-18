import type { PregnancyTrimester } from '../types/index.ts';

export interface IcmrTrimesterTargetSpec {
  trimester: PregnancyTrimester;
  trimesterNumber: 1 | 2 | 3;
  weekRange: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  iron: number;
  calcium: number;
  folate: number;
  zinc: number;
  vitA: number;
  vitC: number;
  vitD: number;
  waterMl: number;
  waterGlasses: number;
  clinicalFocus: string;
  nutrientHighlights: string[];
  transitionChanges: string[];
}

export interface StageTargetProfileInput {
  prePregnancyWeightKg?: number;
  currentWeightKg?: number;
  heightCm?: number;
  pregnancyType?: 'singleton' | 'twins' | 'multiple';
  medicalConditions?: string[];
  waterIntakeGoalMl?: number;
}

export interface AuthoritativeMaternalTargets extends IcmrTrimesterTargetSpec {
  source: string;
  adjustmentsApplied: string[];
}

export const ICMR_NIN_2020_SOURCE =
  'ICMR-NIN 2020 Recommended Dietary Allowances (Pregnant Women, Moderate Activity Reference)';

export const ICMR_NIN_2020_BASE_TARGETS: Record<PregnancyTrimester, IcmrTrimesterTargetSpec> = {
  '1st Trimester': {
    trimester: '1st Trimester',
    trimesterNumber: 1,
    weekRange: 'Weeks 1–13',
    calories: 2050,
    protein: 60,
    carbs: 260,
    fat: 50,
    fiber: 28,
    iron: 27,
    calcium: 1000,
    folate: 570,
    zinc: 14.5,
    vitA: 900,
    vitC: 80,
    vitD: 15,
    waterMl: 2500,
    waterGlasses: 10,
    clinicalFocus: 'Neural tube protection, early organogenesis, gentle digestion, and nausea management',
    nutrientHighlights: [
      'Folate (570 mcg/day) to support neural tube formation',
      'Vitamin B6 & small frequent meals for morning sickness relief',
      '2.5 L daily hydration and steady complex carbohydrates'
    ],
    transitionChanges: [
      'Baseline pregnancy energy target set to 2,050 kcal/day with 60 g protein/day',
      'Folate requirement prioritized at 570 mcg/day for neural tube development'
    ]
  },
  '2nd Trimester': {
    trimester: '2nd Trimester',
    trimesterNumber: 2,
    weekRange: 'Weeks 14–27',
    calories: 2350,
    protein: 68,
    carbs: 310,
    fat: 55,
    fiber: 28,
    iron: 27,
    calcium: 1000,
    folate: 570,
    zinc: 14.5,
    vitA: 900,
    vitC: 80,
    vitD: 15,
    waterMl: 2500,
    waterGlasses: 10,
    clinicalFocus: 'Rapid fetal organ & skeletal growth, expanding maternal blood volume, and anemia prevention',
    nutrientHighlights: [
      'Calories increase by +300 kcal/day (2,350 kcal total)',
      'Protein rises to 68 g/day (+8 g) for fetal tissue & placenta growth',
      'Iron (27 mg) paired with Vitamin C (80 mg) for hemoglobin synthesis'
    ],
    transitionChanges: [
      'Daily calories increased from 2,050 kcal to 2,350 kcal (+300 kcal/day)',
      'Daily protein increased from 60 g to 68 g (+8 g/day) for rapid fetal tissue growth',
      'Carbohydrates adjusted to 310 g/day and healthy fats to 55 g/day'
    ]
  },
  '3rd Trimester': {
    trimester: '3rd Trimester',
    trimesterNumber: 3,
    weekRange: 'Weeks 28–40+',
    calories: 2550,
    protein: 78,
    carbs: 330,
    fat: 60,
    fiber: 30,
    iron: 27,
    calcium: 1200,
    folate: 570,
    zinc: 14.5,
    vitA: 900,
    vitC: 80,
    vitD: 15,
    waterMl: 2700,
    waterGlasses: 11,
    clinicalFocus: 'Peak fetal weight gain, brain myelination, bone mineralization, and delivery preparation',
    nutrientHighlights: [
      'Calories reach 2,550 kcal/day (+200 kcal over 2nd Trimester)',
      'Protein increases to 78 g/day (+10 g) and Calcium rises to 1,200 mg/day',
      'Fiber rises to 30 g/day and hydration increases to 2.7 L/day'
    ],
    transitionChanges: [
      'Daily calories increased from 2,350 kcal to 2,550 kcal (+200 kcal/day)',
      'Daily protein increased from 68 g to 78 g (+10 g/day) for third-trimester fetal growth',
      'Calcium increased from 1,000 mg to 1,200 mg/day for fetal bone mineralization',
      'Daily hydration increased to 2,700 ml (2.7 L) and fiber increased to 30 g/day'
    ]
  }
};

export function getAuthoritativeRdaTargets(
  trimester: PregnancyTrimester,
  profile?: StageTargetProfileInput | null
): AuthoritativeMaternalTargets {
  const base = ICMR_NIN_2020_BASE_TARGETS[trimester] || ICMR_NIN_2020_BASE_TARGETS['1st Trimester'];
  let calories = base.calories;
  let protein = base.protein;
  let carbs = base.carbs;
  let fat = base.fat;
  let fiber = base.fiber;
  let iron = base.iron;
  const calcium = base.calcium;
  const folate = base.folate;
  const zinc = base.zinc;
  const vitA = base.vitA;
  const vitC = base.vitC;
  const vitD = base.vitD;
  let waterMl = base.waterMl;
  const adjustmentsApplied: string[] = [];

  if (profile) {
    const heightCm = Number(profile.heightCm || 0);
    const preWt = Number(profile.prePregnancyWeightKg || profile.currentWeightKg || 0);
    if (heightCm > 100 && preWt > 25) {
      const bmi = preWt / Math.pow(heightCm / 100, 2);
      if (bmi < 18.5) {
        calories += 150;
        protein += 5;
        adjustmentsApplied.push('Underweight pre-pregnancy BMI: +150 kcal and +5 g protein');
      } else if (bmi >= 30) {
        calories = Math.max(base.calories - 200, 1850);
        adjustmentsApplied.push('High pre-pregnancy BMI: moderated calorie surplus (-200 kcal)');
      } else if (bmi >= 25) {
        calories = Math.max(base.calories - 100, 1900);
        adjustmentsApplied.push('Overweight pre-pregnancy BMI: moderated calorie surplus (-100 kcal)');
      }
    }

    if (profile.pregnancyType === 'twins' || profile.pregnancyType === 'multiple') {
      calories += 300;
      protein += 15;
      adjustmentsApplied.push('Twin/multiple pregnancy: +300 kcal and +15 g protein');
    }

    const conditions = (profile.medicalConditions || []).map((c) => c.toLowerCase());
    if (conditions.some((c) => c.includes('anemia') || c.includes('iron') || c.includes('hb'))) {
      iron = 35;
      adjustmentsApplied.push('Anemia support: elevated dietary iron goal (35 mg/day)');
    }
    if (conditions.some((c) => c.includes('diabetes') || c.includes('gdm') || c.includes('sugar'))) {
      carbs = Math.round((calories * 0.45) / 4);
      fat = Math.round((calories * 0.30) / 9);
      fiber = Math.max(fiber, 35);
      adjustmentsApplied.push('Gestational Diabetes: lower glycemic carbohydrate ratio (45%) & 35 g fiber');
    }

    if (typeof profile.waterIntakeGoalMl === 'number' && profile.waterIntakeGoalMl >= 1500 && profile.waterIntakeGoalMl <= 4500) {
      // Keep user's explicit hydration override only if it meets or exceeds the trimester minimum
      waterMl = Math.max(base.waterMl, profile.waterIntakeGoalMl);
    }
  }

  return {
    ...base,
    calories,
    protein,
    carbs,
    fat,
    fiber,
    iron,
    calcium,
    folate,
    zinc,
    vitA,
    vitC,
    vitD,
    waterMl,
    waterGlasses: Math.round(waterMl / 250),
    source: ICMR_NIN_2020_SOURCE,
    adjustmentsApplied
  };
}

export function formatIcmrTargetsForPrompt(
  trimester: PregnancyTrimester,
  profile?: StageTargetProfileInput | null
): string {
  const t = getAuthoritativeRdaTargets(trimester, profile);
  const adj = t.adjustmentsApplied.length > 0 ? ` | Clinical adjustments: ${t.adjustmentsApplied.join('; ')}` : '';
  return `Authoritative ${t.source} targets for ${t.trimester} (${t.weekRange}): Calories=${t.calories} kcal/day, Protein=${t.protein} g/day, Carbs=${t.carbs} g/day, Fat=${t.fat} g/day, Fiber=${t.fiber} g/day, Iron=${t.iron} mg/day, Calcium=${t.calcium} mg/day, Folate=${t.folate} mcg/day, Zinc=${t.zinc} mg/day, Vitamin A=${t.vitA} mcg/day, Vitamin C=${t.vitC} mg/day, Vitamin D=${t.vitD} mcg/day, Hydration=${t.waterMl} ml/day (${t.waterGlasses} glasses).${adj} NEVER invent or modify these daily target numbers.`;
}
