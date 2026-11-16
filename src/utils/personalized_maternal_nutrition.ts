/**
 * personalized_maternal_nutrition.ts
 * Clinical Maternal Nutrition Recommendation & Macro/Micronutrient Calculator
 *
 * Complies with ICMR-NIN (National Institute of Nutrition, Hyderabad) 2020 RDA
 * and FOGSI Clinical Antenatal Guidelines.
 */

import { UserProfile } from '../types';
import { calculateBmi, getBmiCategory } from './maternal_weight_guidance';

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
  const weeks = Math.min(40, Math.max(1, profile.weeksPregnant || 20));
  const currentTrimester: '1st Trimester' | '2nd Trimester' | '3rd Trimester' =
    weeks <= 13 ? '1st Trimester' : weeks <= 26 ? '2nd Trimester' : '3rd Trimester';

  const userState = profile.state || 'Karnataka';
  const dietPreference = profile.dietPreference || 'Vegetarian';
  const medicalConditions = profile.medicalConditions || [];
  const allergies = profile.allergies || [];
  const doctorAvoids = profile.doctorAdvisedFoodsToAvoid || [];

  const heightCm = profile.heightCm || 162;
  const prePregnancyWeight = profile.prePregnancyWeightKg || profile.currentWeightKg || 55;
  const prePregnancyBmi = calculateBmi(prePregnancyWeight, heightCm);
  const { category: bmiCategory } = getBmiCategory(prePregnancyBmi);

  // 1. BASE CALORIES (ICMR-NIN 2020: Base non-pregnant reference woman ~1660 to 2130 kcal)
  let baseCalories = 1850;
  if (prePregnancyWeight > 65) baseCalories = 1950;
  if (prePregnancyWeight < 45) baseCalories = 1750;

  // Trimester addition:
  // 1st trimester: +0 kcal (quality over quantity)
  // 2nd trimester: +350 kcal
  // 3rd trimester: +450 kcal
  let trimesterCalorieAdd = 0;
  let caloriesRationale = '1st Trimester: Focus is on nutrient density, folate, and anti-nausea hydration rather than extra calories.';

  if (currentTrimester === '2nd Trimester') {
    trimesterCalorieAdd = 350;
    caloriesRationale = '2nd Trimester (+350 kcal ICMR 2020 RDA): Supports maternal tissue expansion, blood volume, and accelerating fetal growth.';
  } else if (currentTrimester === '3rd Trimester') {
    trimesterCalorieAdd = 420;
    caloriesRationale = '3rd Trimester (+420 kcal ICMR 2020 RDA): Fuels peak fetal brain development, subcutaneous fat deposition, and maternal energy reserves.';
  }

  // Pre-pregnancy BMI adjustments
  if (bmiCategory === 'Underweight') {
    baseCalories += 150;
    caloriesRationale += ' (+150 kcal added for pre-pregnancy underweight BMI to support healthy weight trajectory).';
  } else if (bmiCategory === 'Obese') {
    trimesterCalorieAdd = Math.min(trimesterCalorieAdd, 300);
    caloriesRationale += ' (Calorie surplus tailored to avoid excessive gestational gain while safeguarding fetal development).';
  }

  const dailyCalories = Math.round(baseCalories + trimesterCalorieAdd);

  // 2. PROTEIN (ICMR 2020: +9.5g in 2nd trimester, +22.0g in 3rd trimester over base 46g)
  let proteinGrams = 55;
  let proteinRationale = '1st Trimester: 55g/day supports embryonic cellular foundation and maternal blood volume.';

  if (currentTrimester === '2nd Trimester') {
    proteinGrams = 68;
    proteinRationale = '2nd Trimester (68g/day per ICMR RDA): Essential for placenta construction, amniotic fluid, and fetal muscle tissue.';
  } else if (currentTrimester === '3rd Trimester') {
    proteinGrams = 78;
    proteinRationale = '3rd Trimester (78g/day per ICMR RDA): Highest maternal protein demand to support fetal tissue rapid growth and colostrum preparation.';
  }

  if (profile.pregnancyType === 'twins' || profile.pregnancyType === 'multiple') {
    proteinGrams += 15;
    proteinRationale += ' (+15g additional protein for multiple gestation).';
  }

  // 3. CARBOHYDRATES & FIBRE
  const hasDiabetes = medicalConditions.some(c =>
    c.toLowerCase().includes('diabetes') || c.toLowerCase().includes('gestational diabetes')
  );

  let carbsPercentage = hasDiabetes ? 48 : 55;
  const carbsCalories = (dailyCalories * carbsPercentage) / 100;
  const carbsGrams = Math.round(carbsCalories / 4);
  const carbsRationale = hasDiabetes
    ? 'Gestational Diabetes Carbs Protocol: 45–48% of calories from low-glycemic, complex carbohydrates (ragi, whole millets, dal). Refined sugars and flours must be avoided.'
    : '50–55% of daily calories from wholesome complex grains, millets, and pulses to provide steady glucose fuel for maternal cellular energy and fetal brain metabolism.';

  const fibreGrams = hasDiabetes ? 35 : 30;
  const fibreRationale = '30–35g dietary fibre per day prevents gestational constipation, blunts glycemic spikes, and promotes healthy gut microbiome.';

  // 4. TOTAL FAT
  const fatPercentage = hasDiabetes ? 28 : 25;
  const fatCalories = (dailyCalories * fatPercentage) / 100;
  const fatGrams = Math.round(fatCalories / 9);
  const fatRationale = '25–28% of calories from essential fatty acids (linoleic & alpha-linolenic), nuts, and cold-pressed regional oils supporting hormone synthesis and fetal neural development.';

  // 5. MICRONUTRIENTS (ICMR-NIN 2020 Standards)
  const hasAnemia = medicalConditions.some(c => c.toLowerCase().includes('anemia'));
  const ironMg = hasAnemia ? 35 : 27;
  const ironRationale = hasAnemia
    ? 'Increased to 35 mg/day (Anemia Management): Prioritize non-heme iron (moringa/drumstick leaves, methi, dates) paired with Vitamin C (lemon, amla) for optimal absorption. Review doctor-prescribed IFA supplements.'
    : '27 mg/day (ICMR 2020 RDA) supports expanded maternal red blood cell mass and fetal liver iron reserve storage.';

  const hasHypertension = medicalConditions.some(c =>
    c.toLowerCase().includes('blood pressure') || c.toLowerCase().includes('hypertension')
  );

  const calciumMg = 1000;
  const calciumRationale = '1,000 mg/day (ICMR 2020 RDA): Builds fetal skeletal architecture, teeth buds, and preserves maternal bone density. Excellent sources: Ragi mudde, curd, paneer, and sesame.';

  const folateMcg = 570;
  const folateRationale = '570 mcg/day (ICMR 2020 RDA): Crucial prevention of neural tube defects (NTDs) and supports rapid placental cell replication.';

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
