/**
 * personalized_maternal_nutrition.ts
 * Clinical Maternal Nutrition Recommendation & Macro/Micronutrient Calculator
 *
 * Complies with ICMR-NIN (National Institute of Nutrition, Hyderabad) 2020 RDA
 * and FOGSI Clinical Antenatal Guidelines.
 */

import { UserProfile } from '../types';
import { calculateBmi, getBmiCategory } from './maternal_weight_guidance';
import { calculatePregnancyStage, getTrimesterFromWeek } from './pregnancy_stage';
import { getAuthoritativeRdaTargets } from '../config/icmr_nin_2020_targets';

export interface PersonalizedMaternalNutrientTarget {
  name: string;
  key: string;
  target: number;
  unit: string;
  category: 'macronutrient' | 'mineral' | 'vitamin';
  importance: 'critical' | 'high' | 'moderate';
  rationale: string;
  clinicalSource: string;
}

export interface ConditionSpecificClinicalGuidance {
  condition: string;
  title: string;
  foodRecommendations: string[];
  foodsToLimitOrAvoid: string[];
  clinicalAdvisory: string;
  badgeColor: 'teal' | 'amber' | 'rose' | 'purple';
}

export interface PersonalizedMaternalNutritionPlan {
  userState: string;
  currentTrimester: '1st Trimester' | '2nd Trimester' | '3rd Trimester';
  weeksPregnant: number;
  dietPreference: string;

  // Calorie & Macro breakdown
  dailyCalories: number;
  caloriesRationale: string;
  proteinGrams: number;
  proteinRationale: string;
  carbsGrams: number;
  carbsPercentage: number;
  carbsRationale: string;
  fatGrams: number;
  fatPercentage: number;
  fatRationale: string;
  fibreGrams: number;
  fibreRationale: string;

  // Key Micronutrients
  ironMg: number;
  ironRationale: string;
  calciumMg: number;
  calciumRationale: string;
  folateMcg: number;
  folateRationale: string;
  zincMg: number;
  vitaminAMcg: number;
  vitaminCMg: number;
  vitaminDMcg: number;

  // Condition-specific tailored clinical guidance
  conditionGuidances: ConditionSpecificClinicalGuidance[];

  // Active Allergy Warnings
  activeAllergies: string[];

  // Doctor restrictions
  doctorAdvisedFoodsToAvoid: string[];

  // Clinical reference attribution
  clinicalStandardCitation: string;
}

/**
 * Calculates tailored daily maternal nutrition targets based on full maternal profile
 */
export function calculatePersonalizedMaternalNutrition(
  profile: Partial<UserProfile>
): PersonalizedMaternalNutritionPlan {
  const stage = calculatePregnancyStage(profile);
  const weeks =
    stage.hasStageData && stage.week !== null
      ? stage.week
      : profile.weeksPregnant && profile.weeksPregnant > 0
      ? Math.min(42, Math.max(0, profile.weeksPregnant))
      : 0;
  const currentTrimester: '1st Trimester' | '2nd Trimester' | '3rd Trimester' =
    stage.trimester || (stage.hasStageData || (profile.weeksPregnant && profile.weeksPregnant > 0) ? getTrimesterFromWeek(weeks) : '1st Trimester');

  const userState = profile.state || 'Karnataka';
  const dietPreference = profile.dietPreference || 'Vegetarian';
  const medicalConditions = profile.medicalConditions || [];
  const allergies = profile.allergies || [];
  const doctorAvoids = profile.doctorAdvisedFoodsToAvoid || [];

  const heightCm = profile.heightCm || 162;
  const prePregnancyWeight = profile.prePregnancyWeightKg || profile.currentWeightKg || 55;
  const prePregnancyBmi = calculateBmi(prePregnancyWeight, heightCm);
  const { category: bmiCategory } = getBmiCategory(prePregnancyBmi);

  const rawPlurality = (profile.pregnancyType || '').toLowerCase();
  const normalizedPlurality: 'singleton' | 'twins' | 'multiple' = rawPlurality.includes('triplet') || rawPlurality.includes('multiple')
    ? 'multiple'
    : rawPlurality.includes('twin')
    ? 'twins'
    : 'singleton';

  const authTargets = getAuthoritativeRdaTargets(currentTrimester, {
    prePregnancyWeightKg: prePregnancyWeight,
    currentWeightKg: profile.currentWeightKg,
    heightCm,
    pregnancyType: normalizedPlurality,
    medicalConditions,
    waterIntakeGoalMl: profile.waterIntakeGoalMl
  });

  const dailyCalories = authTargets.calories;
  let caloriesRationale =
    currentTrimester === '1st Trimester'
      ? '1st Trimester (2,050 kcal ICMR-NIN 2020): Focus is on nutrient density, folate, and anti-nausea hydration.'
      : currentTrimester === '2nd Trimester'
      ? '2nd Trimester (2,350 kcal ICMR-NIN 2020, +300 kcal): Supports maternal tissue expansion, blood volume, and accelerating fetal growth.'
      : '3rd Trimester (2,550 kcal ICMR-NIN 2020, +500 kcal): Fuels peak fetal brain development, subcutaneous fat deposition, and maternal energy reserves.';

  if (bmiCategory === 'Underweight') {
    caloriesRationale += ' (+150 kcal added for pre-pregnancy underweight BMI to support healthy weight trajectory).';
  } else if (bmiCategory === 'Obese' || bmiCategory === 'Overweight') {
    caloriesRationale += ' (Calorie target moderated for BMI category while safeguarding fetal development).';
  }

  const proteinGrams = authTargets.protein;
  let proteinRationale =
    currentTrimester === '1st Trimester'
      ? `1st Trimester (${proteinGrams} g/day ICMR-NIN 2020): Supports embryonic cellular foundation and maternal blood volume.`
      : currentTrimester === '2nd Trimester'
      ? `2nd Trimester (${proteinGrams} g/day ICMR-NIN 2020): Essential for placenta construction, amniotic fluid, and fetal muscle tissue.`
      : `3rd Trimester (${proteinGrams} g/day ICMR-NIN 2020): Highest maternal protein demand to support third-trimester fetal growth and lactation preparation.`;

  if (profile.pregnancyType === 'twins' || profile.pregnancyType === 'multiple') {
    proteinRationale += ' (+15 g additional protein for multiple gestation).';
  }

  const hasDiabetes = medicalConditions.some((c) =>
    c.toLowerCase().includes('diabetes') || c.toLowerCase().includes('gestational diabetes') || c.toLowerCase().includes('gdm')
  );

  const carbsGrams = authTargets.carbs;
  const carbsPercentage = Math.round(((carbsGrams * 4) / dailyCalories) * 100);
  const carbsRationale = hasDiabetes
    ? 'Gestational Diabetes Carbs Protocol: ~45% of calories from low-glycemic, complex carbohydrates (ragi, whole millets, dal). Refined sugars and flours must be avoided.'
    : '50–55% of daily calories from wholesome complex grains, millets, and pulses to provide steady glucose fuel for maternal cellular energy and fetal brain metabolism.';

  const fibreGrams = authTargets.fiber;
  const fibreRationale = `${fibreGrams} g dietary fibre per day prevents gestational constipation, blunts glycemic spikes, and promotes a healthy gut microbiome.`;

  const fatGrams = authTargets.fat;
  const fatPercentage = Math.round(((fatGrams * 9) / dailyCalories) * 100);
  const fatRationale = '25–28% of calories from essential fatty acids (linoleic & alpha-linolenic), nuts, and cold-pressed regional oils supporting hormone synthesis and fetal neural development.';

  const hasAnemia = medicalConditions.some((c) => c.toLowerCase().includes('anemia'));
  const ironMg = authTargets.iron;
  const ironRationale = hasAnemia
    ? `Increased to ${ironMg} mg/day (Anemia Management): Prioritize non-heme iron (moringa/drumstick leaves, methi, dates) paired with Vitamin C (lemon, amla) for optimal absorption. Review doctor-prescribed IFA supplements.`
    : `${ironMg} mg/day (ICMR-NIN 2020 RDA) supports expanded maternal red blood cell mass and fetal liver iron reserve storage.`;

  const hasHypertension = medicalConditions.some((c) =>
    c.toLowerCase().includes('blood pressure') || c.toLowerCase().includes('hypertension')
  );

  const calciumMg = authTargets.calcium;
  const calciumRationale = `${calciumMg.toLocaleString()} mg/day (ICMR-NIN 2020 RDA for ${currentTrimester}): Builds fetal skeletal architecture, tooth buds, and preserves maternal bone density. Excellent sources: Ragi mudde, curd, paneer, and sesame.`;

  const folateMcg = authTargets.folate;
  const folateRationale = `${folateMcg} mcg/day (ICMR-NIN 2020 RDA): Crucial prevention of neural tube defects (NTDs) and supports rapid placental cell replication.`;

  // 6. TAILORED CONDITION-SPECIFIC GUIDANCE
  const conditionGuidances: ConditionSpecificClinicalGuidance[] = [];

  if (hasDiabetes) {
    conditionGuidances.push({
      condition: 'Gestational Diabetes',
      title: 'Carbohydrate-Conscious Maternal Nutrition',
      foodRecommendations: [
        'Finger Millet (Ragi Mudde, Ragi Roti)',
        'Foxtail & Barnyard Millet Upma',
        'Sprouted Moong & Kala Chana Sundal',
        'Gongura Pappu & Palakura Dal',
        'Methi (Fenugreek) Leaves Curry'
      ],
      foodsToLimitOrAvoid: [
        'White polished rice without fibre pairing',
        'Sweets (Mysore Pak, Payasam, Laddu)',
        'Refined wheat flour (Maida bakery items)',
        'Packaged fruit juices and aerated drinks'
      ],
      clinicalAdvisory: 'Maintain steady meal timings. Pair carbohydrates with dietary fibre and protein to blunt postprandial glucose excursions. Monitor blood glucose logs with your obstetrician.',
      badgeColor: 'teal'
    });
  }

  if (hasHypertension) {
    conditionGuidances.push({
      condition: 'High Blood Pressure',
      title: 'DASH & Potassium-Supportive Antenatal Plan',
      foodRecommendations: [
        'Tender Coconut Water (natural potassium)',
        'Drumstick Leaves & Bottle Gourd (Sorakkai)',
        'Fresh Curd & Chaas (salt-free buttermilk)',
        'Vegetable Thoran & Avial with minimal salt'
      ],
      foodsToLimitOrAvoid: [
        'Pickles (Uppinakai / Achar) & Papadams',
        'Deep fried salty snacks (Murukku, Chips)',
        'Processed canned gravies & MSG-rich foods'
      ],
      clinicalAdvisory: 'Keep dietary sodium under 2,000 mg/day. Prioritize potassium-rich greens, maintain calm hydration, and follow scheduled BP checks with your healthcare team.',
      badgeColor: 'amber'
    });
  }

  if (hasAnemia) {
    conditionGuidances.push({
      condition: 'Gestational Anemia',
      title: 'Iron-Bioavailability & Erythropoiesis Focus',
      foodRecommendations: [
        'Moringa (Drumstick leaves) Sambar & Poriyal',
        'Kala Chana (Black Chickpeas) & Sprouted Green Gram',
        'Dates (Khajur), Raisins, and Roasted Sesame Laddu (Jaggery)',
        'Fresh Amla (Indian Gooseberry) & Lemon water'
      ],
      foodsToLimitOrAvoid: [
        'Tea or coffee taken within 1 hour of meals (tannins inhibit iron absorption)',
        'Excessive unfermented bran that binds non-heme iron'
      ],
      clinicalAdvisory: 'Always take plant iron with a Vitamin C source (lemon, amla, tomato). Take prescribed Iron-Folic Acid (IFA) tablets on an empty stomach or with citrus water, never with milk or tea.',
      badgeColor: 'rose'
    });
  }

  const hasThyroid = medicalConditions.some(c => c.toLowerCase().includes('thyroid'));
  if (hasThyroid) {
    conditionGuidances.push({
      condition: 'Thyroid Condition',
      title: 'Iodine & Selenium Balance Protocol',
      foodRecommendations: [
        'Iodized salt used in home cooking',
        'Cooked spinach, carrots, and bottle gourd',
        'Dairy (Milk, Curd, Paneer) for natural iodine',
        'Soaked almonds and sunflower seeds for selenium'
      ],
      foodsToLimitOrAvoid: [
        'Raw, uncooked cruciferous vegetables (raw cabbage, raw cauliflower, raw broccoli)',
        'Soy-heavy unfermented products in excessive quantities'
      ],
      clinicalAdvisory: 'Ensure cabbage and cauliflower are always thoroughly boiled/cooked to inactivate goitrogens. Take thyroid medication on an empty stomach 30-45 minutes before breakfast.',
      badgeColor: 'purple'
    });
  }

  const hasPcos = medicalConditions.some(c => c.toLowerCase().includes('pcos') || c.toLowerCase().includes('pcod'));
  if (hasPcos) {
    conditionGuidances.push({
      condition: 'PCOS / PCOD',
      title: 'Insulin-Sensitizing & Anti-Inflammatory Nutrition',
      foodRecommendations: [
        'Whole unpolished millets (Jowar, Bajra, Ragi)',
        'Methi seeds soaked overnight in water',
        'Flaxseeds, Chia seeds, and Walnuts',
        'High-fibre leafy vegetables and gourd varieties'
      ],
      foodsToLimitOrAvoid: [
        'Sugary confectionery, pastries, and fried bakery items',
        'Refined seed oils reheated multiple times'
      ],
      clinicalAdvisory: 'Keep meals rich in dietary fibre and plant proteins to optimize insulin sensitivity and support steady gestational weight progression.',
      badgeColor: 'teal'
    });
  }

  const clinicalStandardCitation = 'ICMR-NIN (National Institute of Nutrition, Hyderabad) 2020 Recommended Dietary Allowances & FOGSI Indian Clinical Antenatal Guidelines';

  return {
    userState,
    currentTrimester,
    weeksPregnant: weeks,
    dietPreference,
    dailyCalories,
    caloriesRationale,
    proteinGrams,
    proteinRationale,
    carbsGrams,
    carbsPercentage,
    carbsRationale,
    fatGrams,
    fatPercentage,
    fatRationale,
    fibreGrams,
    fibreRationale,
    ironMg,
    ironRationale,
    calciumMg,
    calciumRationale,
    folateMcg,
    folateRationale,
    zincMg: 14.5,
    vitaminAMcg: 900,
    vitaminCMg: 80,
    vitaminDMcg: 15,
    conditionGuidances,
    activeAllergies: allergies,
    doctorAdvisedFoodsToAvoid: doctorAvoids,
    clinicalStandardCitation
  };
}
