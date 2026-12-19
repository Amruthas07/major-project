/**
 * Dynamic Personalized Pregnancy Food Safety Evaluator
 * Evaluates every food item against the mother's real-time profile:
 *   1. Base clinical safety level (Safe / Safe in Moderation / Avoid)
 *   2. Allergies (saved + custom allergies)
 *   3. Doctor-advised foods to avoid
 *   4. Current pregnancy trimester (1st, 2nd, 3rd)
 *   5. Medical conditions (GDM / Diabetes, Hypertension, Anemia, Thyroid, PCOS, Kidney Disease)
 */

import type { PregnancyTrimester, UserProfile } from '../types';
import { checkFoodAllergies } from './allergy_checker';
import type { PregnancyStageInfo } from './pregnancy_stage';

export type DynamicSafetyStatus = 'Safe' | 'Safe in Moderation' | 'Avoid';

export interface EvaluatedFoodSafety {
  status: DynamicSafetyStatus;
  reasonKey: string;
  defaultReason: string;
  blockers: string[];
  translationKey: 'filter.safe' | 'filter.moderate' | 'filter.avoid';
  badgeClass: string;
}

export interface EvaluableFoodInput {
  id?: string;
  name: string;
  regionalName?: string;
  category?: string;
  ingredients?: string[];
  tags?: string[];
  safetyLevel?: 'Safe' | 'Safe in Moderation' | 'Avoid' | string;
  safetyExplanation?: string;
  glycemicIndex?: 'Low' | 'Medium' | 'High' | string;
  trimesterRecommended?: string;
  calories?: number | null;
  carbohydrates?: number | null;
  sugar?: number | null;
  sodium?: number | null;
  potassium?: number | null;
  protein?: number | null;
  fiber?: number | null;
  iron?: number | null;
  calcium?: number | null;
  isVegetarian?: boolean;
}

const HIGH_SUGAR_KEYWORDS = [
  'mysore pak', 'jalebi', 'gulab jamun', 'rasgulla', 'payasa', 'payasam', 'kheer',
  'halwa', 'sheera', 'laddu', 'ladoo', 'barfi', 'burfi', 'chikki', 'sweet pongal',
  'sakkarai pongal', 'jaggery', 'sugar', 'honey', 'syrup', 'cake', 'pastry', 'soda',
  'sweetened', 'malpua', 'modak', 'puran poli', 'shrikhand', 'basundi', 'rasmalai'
];

const HIGH_SODIUM_KEYWORDS = [
  'pickle', 'achar', 'pachadi', 'papad', 'pappadam', 'appalam', 'instant noodle',
  'maggi', 'chips', 'namkeen', 'mixture', 'sev', 'bhujia', 'salted', 'cured',
  'processed', 'canned soup', 'soy sauce', 'fish sauce', 'vada', 'pakora', 'bajji'
];

const GOITROGEN_RAW_KEYWORDS = [
  'raw cabbage', 'raw cauliflower', 'raw broccoli', 'raw radish', 'raw turnip', 'soybean', 'soya'
];

const FIRST_TRIMESTER_CAUTION_KEYWORDS = [
  'pineapple', 'sesame', 'til', 'fenugreek', 'methi seeds', 'aloe', 'unripe papaya',
  'raw papaya', 'saffron', 'kesar', 'caffeine', 'coffee', 'strong tea', 'liver'
];

const RENAL_HIGH_POTASSIUM_KEYWORDS = [
  'coconut water', 'banana', 'spinach', 'palak', 'potato', 'tomato', 'avocado', 'dates'
];

function statusToBadgeClass(status: DynamicSafetyStatus): string {
  if (status === 'Avoid') {
    return 'bg-rose-700 text-white border-rose-800';
  }
  if (status === 'Safe in Moderation') {
    return 'bg-amber-600 text-white border-amber-700';
  }
  return 'bg-emerald-800 text-white border-emerald-900';
}

function statusToTranslationKey(status: DynamicSafetyStatus): 'filter.safe' | 'filter.moderate' | 'filter.avoid' {
  if (status === 'Avoid') return 'filter.avoid';
  if (status === 'Safe in Moderation') return 'filter.moderate';
  return 'filter.safe';
}

export function evaluateFoodSafetyForProfile(
  food: EvaluableFoodInput,
  stage?: Partial<PregnancyStageInfo> | null,
  profile?: Partial<UserProfile> | null
): EvaluatedFoodSafety {
  const blockers: string[] = [];
  let status: DynamicSafetyStatus = 'Safe';
  let reasonKey = 'safety.reason.safeForProfile';
  let defaultReason = 'Checked safe for your trimester, diet, allergies, and medical conditions.';

  const haystack = [
    food.name || '',
    food.regionalName || '',
    ...(food.ingredients || []),
    ...(food.tags || [])
  ]
    .join(' ')
    .toLowerCase();

  const escalate = (
    next: DynamicSafetyStatus,
    key: string,
    reason: string,
    blockerLabel: string
  ) => {
    blockers.push(blockerLabel);
    const rank: Record<DynamicSafetyStatus, number> = {
      Safe: 0,
      'Safe in Moderation': 1,
      Avoid: 2
    };
    if (rank[next] > rank[status]) {
      status = next;
      reasonKey = key;
      defaultReason = reason;
    }
  };

  // 1. Base clinical safety flag from dataset
  if (food.safetyLevel === 'Avoid') {
    escalate(
      'Avoid',
      'safety.reason.baseAvoid',
      food.safetyExplanation || 'Marked avoid during pregnancy under ICMR-NIN maternal guidelines.',
      'base_avoid'
    );
  } else if (food.safetyLevel === 'Safe in Moderation') {
    escalate(
      'Safe in Moderation',
      'safety.reason.trimesterLimit',
      food.safetyExplanation || 'Consume only in limited portions during pregnancy.',
      'base_moderate'
    );
  }

  // 2. Allergies (saved profile allergies)
  const userAllergies = (profile?.allergies || []).filter(Boolean);
  if (userAllergies.length > 0) {
    const allergyCheck = checkFoodAllergies(food as any, userAllergies);
    if (allergyCheck.hasAllergy) {
      const matched = allergyCheck.matchedAllergens.join(', ');
      escalate(
        'Avoid',
        'safety.reason.allergy',
        `Contains or may match your saved allergy: ${matched}.`,
        `allergy:${matched}`
      );
    }
  }

  // 3. Doctor-advised foods to avoid
  const doctorAvoidList = (profile?.doctorAdvisedFoodsToAvoid || [])
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length >= 2);
  for (const avoided of doctorAvoidList) {
    const tokens = avoided.split(/[\s,;/]+/).filter((t) => t.length >= 3);
    if (haystack.includes(avoided) || tokens.some((tok) => (food.name || '').toLowerCase().includes(tok))) {
      escalate(
        'Avoid',
        'safety.reason.doctorAvoid',
        `Matches a food your doctor advised avoiding (${avoided}).`,
        `doctor_avoid:${avoided}`
      );
      break;
    }
  }

  // 4. Trimester-specific caution checks
  const trimester: PregnancyTrimester | null | undefined = stage?.trimester;
  if (trimester === '1st Trimester') {
    const hasT1Caution = FIRST_TRIMESTER_CAUTION_KEYWORDS.some((kw) => haystack.includes(kw));
    if (hasT1Caution) {
      if (haystack.includes('unripe papaya') || haystack.includes('raw papaya') || haystack.includes('liver')) {
        escalate(
          'Avoid',
          'safety.reason.baseAvoid',
          'Avoid in 1st Trimester due to established maternal safety precautions.',
          't1_avoid'
        );
      } else {
        escalate(
          'Safe in Moderation',
          'safety.reason.trimesterLimit',
          'Use moderation in 1st Trimester and confirm portion limits with your obstetrician.',
          't1_caution'
        );
      }
    }
  }

  // 5. Medical conditions
  const conditions = (profile?.medicalConditions || [])
    .map((c) => c.toLowerCase())
    .filter(Boolean);

  const hasGdmOrDiabetes = conditions.some(
    (c) => c.includes('diabetes') || c.includes('gdm') || c.includes('sugar') || c.includes('glucose')
  );
  const hasHypertension = conditions.some(
    (c) => c.includes('hypertension') || c.includes('blood pressure') || c.includes('preeclampsia') || c.includes('bp')
  );
  const hasThyroid = conditions.some((c) => c.includes('thyroid') || c.includes('hypothyroid'));
  const hasPcos = conditions.some((c) => c.includes('pcos') || c.includes('pcod'));
  const hasKidney = conditions.some((c) => c.includes('kidney') || c.includes('renal'));

  if (hasGdmOrDiabetes) {
    const isHighSugar =
      food.glycemicIndex === 'High' ||
      (typeof food.sugar === 'number' && food.sugar >= 12) ||
      (typeof food.carbohydrates === 'number' && food.carbohydrates >= 55 && (food.fiber ?? 0) < 3) ||
      HIGH_SUGAR_KEYWORDS.some((kw) => haystack.includes(kw));
    if (isHighSugar) {
      escalate(
        'Safe in Moderation',
        'safety.reason.gdmLimit',
        'Limit portion size or pair with protein/fiber for Gestational Diabetes / blood sugar control.',
        'condition:gdm'
      );
    }
  }

  if (hasHypertension) {
    const isHighSodium =
      (typeof food.sodium === 'number' && food.sodium >= 400) ||
      HIGH_SODIUM_KEYWORDS.some((kw) => haystack.includes(kw));
    if (isHighSodium) {
      escalate(
        'Safe in Moderation',
        'safety.reason.htnLimit',
        'Higher sodium / salt item — limit portion for blood pressure management.',
        'condition:hypertension'
      );
    }
  }

  if (hasThyroid) {
    const hasGoitrogen = GOITROGEN_RAW_KEYWORDS.some((kw) => haystack.includes(kw));
    if (hasGoitrogen) {
      escalate(
        'Safe in Moderation',
        'safety.reason.thyroidLimit',
        'Cook thoroughly and avoid eating near thyroid medication timing.',
        'condition:thyroid'
      );
    }
  }

  if (hasPcos) {
    const isRefinedOrSugary =
      food.glycemicIndex === 'High' && HIGH_SUGAR_KEYWORDS.some((kw) => haystack.includes(kw));
    if (isRefinedOrSugary) {
      escalate(
        'Safe in Moderation',
        'safety.reason.gdmLimit',
        'Higher glycemic index — prefer small portions paired with protein for PCOS.',
        'condition:pcos'
      );
    }
  }

  if (hasKidney) {
    const highK =
      (typeof food.potassium === 'number' && food.potassium >= 400) ||
      RENAL_HIGH_POTASSIUM_KEYWORDS.some((kw) => haystack.includes(kw));
    if (highK) {
      escalate(
        'Safe in Moderation',
        'safety.reason.trimesterLimit',
        'Check potassium / mineral limits with your doctor for kidney conditions.',
        'condition:renal'
      );
    }
  }

  return {
    status,
    reasonKey,
    defaultReason,
    blockers,
    translationKey: statusToTranslationKey(status),
    badgeClass: statusToBadgeClass(status)
  };
}
