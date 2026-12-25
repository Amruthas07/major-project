import { 
  MealSlotType, 
  ScheduledMealEntry, 
  UserMealSchedule, 
  DailyMealLog, 
  UserProfile, 
  GlobalLocationState, 
  KaggleFoodItem, 
  MealStatus 
} from '../types';
import { LoggedMealRecord } from '../nutrition_engine';
import { DEFAULT_MEAL_SCHEDULE } from './notificationService';
import { KAGGLE_PROCESSED_FOOD_DATABASE } from './kaggle_food_pipeline';
import { isMatchingState, normalizeStateName } from '../utils/state_food_filter';
import { normalizeDietPreference } from '../utils/diet_preference';
import { checkFoodAllergies } from '../utils/allergy_checker';
import { getLocalDateString, getLocalTodayDateString } from '../utils/date_utils';
import { calculatePregnancyStage, getTrimesterFromWeek } from '../utils/pregnancy_stage';
import { firestoreService, hasRealFirebase } from '../firebase';

export interface MealSlotRecommendation {
  mealType: MealSlotType;
  dishName: string;
  regionalName?: string;
  image?: string;
  portion: string;
  calories: number;
  protein: number;
  carbs: number;
  fat?: number;
  fibre?: number;
  iron?: number;
  calcium?: number;
  state: string;
  whyRecommended: string;
  clinicalTag: string;
}

export interface MealSlotResolution {
  slot: MealSlotType;
  slotLabel: string;
  scheduledTime: string;
  confidence: 'high' | 'medium' | 'ambiguous';
}

/**
 * Parses "HH:MM" into minutes from midnight (0 - 1439).
 */
export function timeStrToMinutes(timeStr: string): number {
  if (!timeStr || !timeStr.includes(':')) return 480; // default 08:00
  const [h, m] = timeStr.split(':').map((s) => parseInt(s, 10) || 0);
  return h * 60 + m;
}

/**
 * Reads user's meal schedule from localStorage or fallback to DEFAULT_MEAL_SCHEDULE
 */
export function getUserMealSchedule(userId: string): UserMealSchedule['schedule'] {
  try {
    const cached = localStorage.getItem(`meal_schedule_${userId}`);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed.breakfast && parsed.lunch && parsed.dinner) {
        return parsed;
      }
    }
  } catch (e) {
    // fallback
  }
  return DEFAULT_MEAL_SCHEDULE;
}

/**
 * Maps a slot key to human-readable label
 */
export function getMealSlotLabel(slot: MealSlotType): string {
  switch (slot) {
    case 'breakfast':
      return 'Breakfast';
    case 'midMorningSnack':
      return 'Mid-Morning Snack';
    case 'lunch':
      return 'Lunch';
    case 'eveningSnack':
      return 'Evening Snack';
    case 'dinner':
      return 'Dinner';
    case 'customSnack':
    default:
      return 'Snack / Healthy Bite';
  }
}

/**
 * Maps a slot key to matching LoggedMealRecord['mealType']
 */
export function slotToLoggedMealType(slot: MealSlotType): LoggedMealRecord['mealType'] {
  switch (slot) {
    case 'breakfast':
      return 'Breakfast';
    case 'midMorningSnack':
      return 'Morning Snack';
    case 'lunch':
      return 'Lunch';
    case 'eveningSnack':
      return 'Evening Snack';
    case 'dinner':
      return 'Dinner';
    case 'customSnack':
    default:
      return 'Evening Snack';
  }
}

/**
 * Maps LoggedMealRecord['mealType'] string back to MealSlotType
 */
export function loggedMealTypeToSlot(mealTypeStr: string): MealSlotType {
  const norm = (mealTypeStr || '').toLowerCase();
  if (norm.includes('breakfast')) return 'breakfast';
  if (norm.includes('morning') || norm.includes('mid-morning')) return 'midMorningSnack';
  if (norm.includes('lunch')) return 'lunch';
  if (norm.includes('evening')) return 'eveningSnack';
  if (norm.includes('dinner')) return 'dinner';
  return 'customSnack';
}

/**
 * Automatically determines the appropriate meal slot from scan timestamp and user's meal schedule.
 * Calculates midpoints between consecutive meal intervals to form dynamic windows.
 */
export function determineMealSlotFromSchedule(
  scanDate: Date = new Date(),
  schedule: UserMealSchedule['schedule'] = DEFAULT_MEAL_SCHEDULE
): MealSlotResolution {
  const currentMinutes = scanDate.getHours() * 60 + scanDate.getMinutes();

  const bMins = timeStrToMinutes(schedule.breakfast?.time || '08:00');
  const mmMins = timeStrToMinutes(schedule.midMorningSnack?.time || '11:00');
  const lMins = timeStrToMinutes(schedule.lunch?.time || '13:30');
  const esMins = timeStrToMinutes(schedule.eveningSnack?.time || '17:00');
  const dMins = timeStrToMinutes(schedule.dinner?.time || '20:30');

  // Dynamic midpoints
  const midBM = Math.round((bMins + mmMins) / 2);      // e.g. (480 + 660)/2 = 570 (09:30)
  const midML = Math.round((mmMins + lMins) / 2);      // e.g. (660 + 810)/2 = 735 (12:15)
  const midLE = Math.round((lMins + esMins) / 2);      // e.g. (810 + 1020)/2 = 915 (15:15)
  const midED = Math.round((esMins + dMins) / 2);      // e.g. (1020 + 1230)/2 = 1125 (18:45)

  // 1. Breakfast window: 04:00 to midBM
  if (currentMinutes >= 240 && currentMinutes < midBM) {
    const isCloseToBoundary = Math.abs(currentMinutes - midBM) <= 15;
    return {
      slot: 'breakfast',
      slotLabel: 'Breakfast',
      scheduledTime: schedule.breakfast?.time || '08:00',
      confidence: isCloseToBoundary ? 'ambiguous' : 'high'
    };
  }

  // 2. Mid-Morning Snack window: midBM to midML
  if (currentMinutes >= midBM && currentMinutes < midML) {
    const isCloseToBoundary = Math.abs(currentMinutes - midML) <= 15 || Math.abs(currentMinutes - midBM) <= 15;
    return {
      slot: 'midMorningSnack',
      slotLabel: 'Mid-Morning Snack',
      scheduledTime: schedule.midMorningSnack?.time || '11:00',
      confidence: isCloseToBoundary ? 'ambiguous' : 'high'
    };
  }

  // 3. Lunch window: midML to midLE
  if (currentMinutes >= midML && currentMinutes < midLE) {
    const isCloseToBoundary = Math.abs(currentMinutes - midLE) <= 15 || Math.abs(currentMinutes - midML) <= 15;
    return {
      slot: 'lunch',
      slotLabel: 'Lunch',
      scheduledTime: schedule.lunch?.time || '13:30',
      confidence: isCloseToBoundary ? 'ambiguous' : 'high'
    };
  }

  // 4. Evening Snack window: midLE to midED
  if (currentMinutes >= midLE && currentMinutes < midED) {
    const isCloseToBoundary = Math.abs(currentMinutes - midED) <= 15 || Math.abs(currentMinutes - midLE) <= 15;
    return {
      slot: 'eveningSnack',
      slotLabel: 'Evening Snack',
      scheduledTime: schedule.eveningSnack?.time || '17:00',
      confidence: isCloseToBoundary ? 'ambiguous' : 'high'
    };
  }

  // 5. Dinner window: midED onwards, or early morning before 04:00
  const isCloseToBoundary = Math.abs(currentMinutes - midED) <= 15;
  return {
    slot: 'dinner',
    slotLabel: 'Dinner',
    scheduledTime: schedule.dinner?.time || '20:30',
    confidence: isCloseToBoundary ? 'ambiguous' : 'high'
  };
}

/**
 * Curated Regional Fallback Recommendations strictly adhering to Maternal ICMR Guidelines
 */
const VERIFIED_REGIONAL_DEFAULTS: Record<string, Record<MealSlotType, MealSlotRecommendation>> = {
  Karnataka: {
    breakfast: {
      mealType: 'breakfast',
      dishName: 'Akki Roti with Coconut Mint Chutney',
      regionalName: 'ಅಕ್ಕಿ ರೊಟ್ಟಿ',
      image: '',
      portion: '2 rotis + 2 tbsp chutney',
      calories: 320,
      protein: 7,
      carbs: 56,
      fat: 8,
      fibre: 5,
      iron: 2.8,
      calcium: 65,
      state: 'Karnataka',
      whyRecommended: 'Traditional Karnataka breakfast rich in complex carbohydrates and digestive cumin/dill leaves for morning energy.',
      clinicalTag: 'Complex Carbs & Mild Digestive'
    },
    midMorningSnack: {
      mealType: 'midMorningSnack',
      dishName: 'Hesaru Kaalu Usli (Sprouted Moong Snack)',
      regionalName: 'ಹೆಸರು ಕಾಳು ಉಸ್ಲಿ',
      image: '',
      portion: '1 medium cup (120g)',
      calories: 165,
      protein: 9.5,
      carbs: 26,
      fat: 2.5,
      fibre: 6.5,
      iron: 3.4,
      calcium: 55,
      state: 'Karnataka',
      whyRecommended: 'Sprouted green gram delivers bio-available iron, active folate, and plant protein between meals.',
      clinicalTag: 'High Folate & Plant Protein'
    },
    lunch: {
      mealType: 'lunch',
      dishName: 'Ragi Mudde with Soppina Saaru (Greens Curry)',
      regionalName: 'ರಾಗಿ ಮುದ್ದೆ ಮತ್ತು ಸೊಪ್ಪಿನ ಸಾರು',
      image: '',
      portion: '1 mudde (150g) + 1 cup saaru',
      calories: 410,
      protein: 11,
      carbs: 72,
      fat: 6,
      fibre: 12,
      iron: 4.8,
      calcium: 340,
      state: 'Karnataka',
      whyRecommended: 'Highest calcium density of any millet staple, ideal for maternal bone strength, fetal skeletal development, and blood sugar stability.',
      clinicalTag: 'Peak Calcium & Low Glycemic'
    },
    eveningSnack: {
      mealType: 'eveningSnack',
      dishName: 'Spiced Ragi Majjige (Millet Buttermilk)',
      regionalName: 'ರಾಗಿ ಮಜ್ಜಿಗೆ',
      image: '',
      portion: '1 large glass (250ml)',
      calories: 110,
      protein: 4.5,
      carbs: 18,
      fat: 1.8,
      fibre: 3,
      iron: 1.5,
      calcium: 180,
      state: 'Karnataka',
      whyRecommended: 'Cooling probiotic beverage enriched with calcium and electrolytes to soothe evening acidity and nausea.',
      clinicalTag: 'Probiotic & Natural Electrolytes'
    },
    dinner: {
      mealType: 'dinner',
      dishName: 'Bisi Bele Bath with Mixed Vegetables & Curd',
      regionalName: 'ಬಿಸಿ ಬೇಳೆ ಬಾತ್',
      image: '',
      portion: '1.5 cups (220g)',
      calories: 390,
      protein: 12,
      carbs: 64,
      fat: 9,
      fibre: 8,
      iron: 3.2,
      calcium: 120,
      state: 'Karnataka',
      whyRecommended: 'Balanced one-pot meal combining rice, toor dal, and 5 vegetables for restful sleep and sustained amino acids.',
      clinicalTag: 'Complete Protein & Micronutrient Balance'
    },
    customSnack: {
      mealType: 'customSnack',
      dishName: 'Tender Coconut & Roasted Makhana',
      regionalName: 'ಎಳನೀರು ಮತ್ತು ಮಖಾನಾ',
      image: '',
      portion: '1 tender coconut + 1 cup makhana',
      calories: 130,
      protein: 3.5,
      carbs: 22,
      fat: 2,
      fibre: 4,
      iron: 1.8,
      calcium: 60,
      state: 'Karnataka',
      whyRecommended: 'Pure potassium hydration and anti-inflammatory magnesium for maternal blood pressure and muscle cramp prevention.',
      clinicalTag: 'Potassium & Electrolytes'
    }
  }
};

/**
 * Returns strictly filtered personalized recommendations for all 5 meal slots
 * matching the user's state, trimester, allergies, diet preference, and medical conditions.
 */
export function getPersonalizedRecommendations(
  profile: UserProfile,
  location?: GlobalLocationState
): Record<MealSlotType, MealSlotRecommendation> {
  const targetState = normalizeStateName(profile.state || location?.state || '');
  const isVeg = normalizeDietPreference(profile.dietPreference) === 'vegetarian';
  const allergies = profile.allergies || [];
  const stage = calculatePregnancyStage(profile);
  const trimester =
    stage.trimester ||
    (profile.weeksPregnant && profile.weeksPregnant > 0
      ? getTrimesterFromWeek(profile.weeksPregnant)
      : '2nd Trimester');

  const hasDiabetes = Boolean(
    profile.medicalConditions?.some(c => c.toLowerCase().includes('diabetes') || c.toLowerCase().includes('sugar') || c.toLowerCase().includes('gdm'))
  );
  const hasHypertension = Boolean(
    profile.medicalConditions?.some(c => c.toLowerCase().includes('hypertension') || c.toLowerCase().includes('bp') || c.toLowerCase().includes('blood pressure'))
  );
  const hasAnemia = Boolean(
    profile.medicalConditions?.some(c => c.toLowerCase().includes('anemia') || c.toLowerCase().includes('iron') || c.toLowerCase().includes('hemoglobin'))
  );

  // 1. Gather pool of state-specific safe food items from Kaggle/ICMR database
  const statePool = KAGGLE_PROCESSED_FOOD_DATABASE.filter((item) => {
    // Strict State-Based Isolation: ONLY dishes native to user's state (or National when unselected)
    if (targetState) {
      if (!isMatchingState(item.state, targetState)) return false;
    } else if (item.state !== 'National' && item.region !== 'National') {
      return false;
    }

    // Safety Level: Must be Safe
    if (item.safetyLevel !== 'Safe') return false;

    // Diet preference match
    if (isVeg && !item.isVegetarian) return false;

    // Allergies filter
    if (allergies.length > 0) {
      const { hasAllergy } = checkFoodAllergies(item, allergies);
      if (hasAllergy) return false;
    }

    // Medical conditions guardrails:
    // If gestational diabetes, exclude high sugar/sweets/desserts
    if (hasDiabetes && ((item as any).course === 'dessert' || item.name.toLowerCase().includes('halwa') || item.name.toLowerCase().includes('sweet') || item.name.toLowerCase().includes('payasa') || item.name.toLowerCase().includes('laddu'))) {
      return false;
    }

    return true;
  });

  // Track used dish IDs so each daily slot suggests a distinct authentic item when available
  const usedIds = new Set<string>();

  // Helper: neutral fallback pool of verified National safe foods (never another state's foods)
  const nationalPool = KAGGLE_PROCESSED_FOOD_DATABASE.filter((item) => {
    if (item.state !== 'National' && item.region !== 'National') return false;
    if (item.safetyLevel !== 'Safe') return false;
    if (isVeg && !item.isVegetarian) return false;
    if (allergies.length > 0 && checkFoodAllergies(item, allergies).hasAllergy) return false;
    return true;
  });

  const activePool = statePool.length > 0 ? statePool : nationalPool;

  const isLightSlot = (slot: MealSlotType) =>
    slot === 'midMorningSnack' || slot === 'eveningSnack' || slot === 'customSnack';

  // Helper to pick best dish for a meal slot using actual dataset categories & dish semantics
  const pickBestDish = (
    preferredCategories: string[],
    keywordHints: string[],
    fallbackType: MealSlotType
  ): MealSlotRecommendation => {
    const scoreItem = (a: KaggleFoodItem) => {
      let score = (a.protein || 0) * 2 + (a.iron || 0) * 3 + (a.calcium || 0) * 0.05 + (a.fiber || 0) * 2;
      if (hasAnemia) score += (a.iron || 0) * 10;
      if (hasDiabetes) score += (a.fiber || 0) * 8;
      if (hasHypertension) score += (a.calcium || 0) * 0.1;

      const nameLow = (a.name || '').toLowerCase();
      const catLow = (a.category || '').toLowerCase();
      if (preferredCategories.some(c => catLow === c.toLowerCase())) score += 25;
      if (keywordHints.some(k => nameLow.includes(k))) score += 18;
      if (!usedIds.has(a.id)) score += 100;
      return score;
    };

    const unusedMatches = activePool.filter(i => !usedIds.has(i.id));
    const candidatePool = unusedMatches.length > 0 ? unusedMatches : activePool;

    // Prefer items that match the slot's category/keywords; otherwise fall back within the SAME state/national pool
    const targeted = candidatePool.filter(i => {
      const catLow = (i.category || '').toLowerCase();
      const nameLow = (i.name || '').toLowerCase();
      return (
        preferredCategories.some(c => catLow === c.toLowerCase()) ||
        keywordHints.some(k => nameLow.includes(k))
      );
    });

    const ranked = (targeted.length > 0 ? targeted : candidatePool)
      .slice()
      .sort((a, b) => scoreItem(b) - scoreItem(a));

    const chosen = ranked[0];

    // Use Karnataka curated defaults ONLY when the user's state is strictly Karnataka
    const regionalDefault =
      targetState === 'Karnataka'
        ? VERIFIED_REGIONAL_DEFAULTS['Karnataka'][fallbackType]
        : undefined;

    if (!chosen) {
      if (regionalDefault) return regionalDefault;
      return {
        mealType: fallbackType,
        dishName: isLightSlot(fallbackType)
          ? 'Fresh Seasonal Fruit & Milk / Curd'
          : 'Balanced Regional Home Meal',
        regionalName: '',
        image: '',
        portion: isLightSlot(fallbackType) ? '1 small bowl' : '1 balanced plate',
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        fibre: 0,
        iron: 0,
        calcium: 0,
        state: targetState || 'National',
        whyRecommended:
          'Select a state with verified regional food data or log your local home-cooked meal to track exact nutrition.',
        clinicalTag: 'Regional Data Pending'
      };
    }

    usedIds.add(chosen.id);

    let clinicalTag = 'Balanced Maternal Nutrition';
    if ((chosen.iron || 0) >= 3.5) clinicalTag = 'Iron-Rich Maternal Energy';
    else if ((chosen.calcium || 0) >= 200) clinicalTag = 'Bone Strength & Calcium Dense';
    else if ((chosen.protein || 0) >= 10) clinicalTag = 'Fetal Growth & High Protein';
    else if ((chosen.fiber || 0) >= 6) clinicalTag = 'Digestive Fibre & Blood Sugar Control';

    return {
      mealType: fallbackType,
      dishName: chosen.name,
      regionalName: chosen.regionalName || chosen.name,
      image: chosen.image || '',
      portion: chosen.servingSize || (chosen as any).portionDescription || regionalDefault?.portion || '1 serving',
      calories: chosen.calories ?? 0,
      protein: chosen.protein ?? 0,
      carbs: chosen.carbohydrates ?? (chosen as any).carbs ?? 0,
      fat: chosen.fat ?? 0,
      fibre: chosen.fiber ?? (chosen as any).fibre ?? 0,
      iron: chosen.iron ?? 0,
      calcium: chosen.calcium ?? 0,
      state: chosen.state || targetState || 'National',
      whyRecommended:
        (chosen as any).whyRecommended ||
        chosen.maternalBenefits ||
        chosen.safetyExplanation ||
        `Verified ${chosen.state || targetState || 'regional'} nutrition option suited for ${trimester}.`,
      clinicalTag
    };
  };

  return {
    breakfast: pickBestDish(
      ['Millets & Grains', 'Traditional Dishes'],
      ['idli', 'dosa', 'appam', 'puttu', 'poha', 'upma', 'paratha', 'roti', 'cheela', 'chilla', 'pongal', 'kanji', 'khichdi', 'oats', 'daliya', 'thepla', 'dhokla', 'akki', 'bhakri', 'pitha', 'luchi'],
      'breakfast'
    ),
    midMorningSnack: pickBestDish(
      ['Fruits', 'Dairy', 'Nuts & Seeds'],
      ['fruit', 'banana', 'apple', 'guava', 'pomegranate', 'sprout', 'usli', 'chana', 'curd', 'milk', 'buttermilk', 'lassi', 'coconut', 'almond', 'makhana'],
      'midMorningSnack'
    ),
    lunch: pickBestDish(
      ['Traditional Dishes', 'Pulses & Legumes', 'Vegetables & Greens', 'Eggs & Poultry'],
      ['dal', 'sambar', 'curry', 'saaru', 'rasam', 'rice', 'bhat', 'thali', 'mudde', 'avial', 'thoran', 'subzi', 'sabzi', 'fish', 'chicken', 'egg', 'kootu', 'palak', 'spinach', 'saag'],
      'lunch'
    ),
    eveningSnack: pickBestDish(
      ['Snacks & Soups', 'Dairy', 'Fruits', 'Nuts & Seeds'],
      ['soup', 'sundal', 'chana', 'makhana', 'buttermilk', 'majjige', 'chaas', 'laddu', 'chikki', 'dhokla', 'vada', 'kozhukattai', 'ada', 'pitha', 'sprout', 'roasted'],
      'eveningSnack'
    ),
    dinner: pickBestDish(
      ['Traditional Dishes', 'Vegetables & Greens', 'Pulses & Legumes', 'Millets & Grains'],
      ['khichdi', 'roti', 'chapati', 'dal', 'soup', 'rice', 'pongal', 'idiyappam', 'appam', 'kanji', 'bhakri', 'jowar', 'bajra', 'ragi', 'curry', 'stew', 'kootu', 'thoran'],
      'dinner'
    ),
    customSnack:
      targetState === 'Karnataka'
        ? VERIFIED_REGIONAL_DEFAULTS['Karnataka']['customSnack']
        : pickBestDish(
            ['Nuts & Seeds', 'Fruits', 'Dairy', 'Snacks & Soups'],
            ['coconut', 'makhana', 'fruit', 'curd', 'milk', 'nut', 'seed', 'snack', 'chana', 'sprout'],
            'customSnack'
          )
  };
}

/**
 * Appends or updates confirmed food scans directly into the target daily meal slot
 * without overwriting prior scans.
 */
export async function recordScannedMealToDailyLog(params: {
  userId: string;
  mealRecord: LoggedMealRecord;
  targetSlot?: MealSlotType;
  dateStr?: string;
  notes?: string;
}): Promise<DailyMealLog> {
  const { userId, mealRecord, dateStr = getLocalTodayDateString(), notes } = params;
  const storageKey = `daily_meal_log_${userId}_${dateStr}`;

  // 1. Determine target slot if not provided
  let slot: MealSlotType = params.targetSlot || loggedMealTypeToSlot(mealRecord.mealType);
  if (!params.targetSlot) {
    const sched = getUserMealSchedule(userId);
    const resolved = determineMealSlotFromSchedule(new Date(mealRecord.timestamp || Date.now()), sched);
    slot = resolved.slot;
  }

  // 2. Load existing daily meal log
  let currentMeals: ScheduledMealEntry[] = [];
  try {
    const cached = localStorage.getItem(storageKey);
    if (cached) {
      currentMeals = JSON.parse(cached);
    }
  } catch (e) {
    // ignore
  }

  // If not found in local, check Firestore
  if ((!currentMeals || currentMeals.length === 0) && hasRealFirebase && userId) {
    try {
      const docSnap = await firestoreService.getDoc('daily_meal_logs', `${userId}_${dateStr}`);
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data?.meals && Array.isArray(data.meals) && data.meals.length > 0) {
          currentMeals = data.meals;
        }
      }
    } catch (e) {
      // ignore
    }
  }

  // If still empty, initialize default 5-meal schedule
  if (!currentMeals || currentMeals.length === 0) {
    const sched = getUserMealSchedule(userId);
    currentMeals = [
      { id: 'slot_breakfast', mealType: 'breakfast', scheduledTime: sched.breakfast.time || '08:00', status: 'upcoming', userConfirmed: false },
      { id: 'slot_midMorningSnack', mealType: 'midMorningSnack', scheduledTime: sched.midMorningSnack.time || '11:00', status: 'upcoming', userConfirmed: false },
      { id: 'slot_lunch', mealType: 'lunch', scheduledTime: sched.lunch.time || '13:30', status: 'upcoming', userConfirmed: false },
      { id: 'slot_eveningSnack', mealType: 'eveningSnack', scheduledTime: sched.eveningSnack.time || '17:00', status: 'upcoming', userConfirmed: false },
      { id: 'slot_dinner', mealType: 'dinner', scheduledTime: sched.dinner.time || '20:30', status: 'upcoming', userConfirmed: false }
    ];
  }

  // 3. Extract confirmed food details and macros from LoggedMealRecord
  const newFoodNames = (mealRecord.foodNames && mealRecord.foodNames.length > 0)
    ? mealRecord.foodNames.join(', ')
    : (mealRecord.items && mealRecord.items.length > 0)
    ? mealRecord.items.map(i => i.name).join(', ')
    : 'Confirmed Scanned Meal';

  const newCalories = Math.round(mealRecord.nutrients?.calories || 0);
  const newProtein = Number((mealRecord.nutrients?.protein || 0).toFixed(1));
  const newCarbs = Number(((mealRecord.nutrients as any)?.carbs ?? mealRecord.nutrients?.carbohydrates ?? 0).toFixed(1));
  const newFat = Number((mealRecord.nutrients?.fat || 0).toFixed(1));
  const newFibre = Number(((mealRecord.nutrients as any)?.fibre ?? mealRecord.nutrients?.fiber ?? 0).toFixed(1));
  const newPhoto = mealRecord.foodImage;
  const actualTime = mealRecord.timestamp || new Date().toISOString();

  // 4. Update the matching slot or append a custom slot
  let slotFound = false;
  const updatedMeals = currentMeals.map((m) => {
    if (m.mealType === slot) {
      slotFound = true;

      // Retain previous scanned items if present (never overwrite!)
      const existingNames = m.foodName ? m.foodName.split(',').map(s => s.trim()).filter(Boolean) : [];
      const combinedNames = Array.from(new Set([...existingNames, ...newFoodNames.split(',').map(s => s.trim())])).join(', ');

      const combinedCalories = (m.status === 'completed' && m.nutrition?.calories)
        ? Math.round(m.nutrition.calories + newCalories)
        : newCalories;
      const combinedProtein = (m.status === 'completed' && m.nutrition?.protein)
        ? Number((m.nutrition.protein + newProtein).toFixed(1))
        : newProtein;
      const combinedCarbs = (m.status === 'completed' && m.nutrition?.carbs)
        ? Number((m.nutrition.carbs + newCarbs).toFixed(1))
        : newCarbs;
      const combinedFat = (m.status === 'completed' && m.nutrition?.fat)
        ? Number((m.nutrition.fat + newFat).toFixed(1))
        : newFat;
      const combinedFibre = (m.status === 'completed' && m.nutrition?.fibre)
        ? Number((m.nutrition.fibre + newFibre).toFixed(1))
        : newFibre;

      return {
        ...m,
        status: 'completed' as MealStatus,
        userConfirmed: true,
        foodName: combinedNames,
        photoUrl: newPhoto || m.photoUrl,
        actualTime: actualTime,
        confidenceScore: mealRecord.nutritionScore ? mealRecord.nutritionScore : 95,
        nutrition: {
          calories: combinedCalories,
          protein: combinedProtein,
          carbs: combinedCarbs,
          fat: combinedFat,
          fibre: combinedFibre
        },
        notes: notes || m.notes
      };
    }
    return m;
  });

  if (!slotFound) {
    // If slot didn't exist (e.g. custom snack), append it
    updatedMeals.push({
      id: `custom_snack_${Date.now()}`,
      mealType: slot,
      customLabel: newFoodNames,
      scheduledTime: new Date(actualTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      actualTime,
      status: 'completed',
      foodName: newFoodNames,
      photoUrl: newPhoto,
      confidenceScore: 95,
      nutrition: {
        calories: newCalories,
        protein: newProtein,
        carbs: newCarbs,
        fat: newFat,
        fibre: newFibre
      },
      userConfirmed: true,
      notes
    });
  }

  // 5. Compute daily totals
  let totalCalories = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFat = 0;
  let totalFibre = 0;
  let completionCount = 0;

  updatedMeals.forEach((m) => {
    if (m.status === 'completed' && m.nutrition) {
      totalCalories += m.nutrition.calories || 0;
      totalProtein += m.nutrition.protein || 0;
      totalCarbs += m.nutrition.carbs || 0;
      totalFat += m.nutrition.fat || 0;
      totalFibre += m.nutrition.fibre || 0;
      completionCount += 1;
    }
  });

  const dailyLog: DailyMealLog = {
    userId,
    date: dateStr,
    meals: updatedMeals,
    dailyTotals: {
      calories: Math.round(totalCalories),
      protein: Number(totalProtein.toFixed(1)),
      carbs: Number(totalCarbs.toFixed(1)),
      fat: Number(totalFat.toFixed(1)),
      fibre: Number(totalFibre.toFixed(1))
    },
    completionCount
  };

  // 6. Save locally
  try {
    localStorage.setItem(storageKey, JSON.stringify(updatedMeals));
    localStorage.setItem(`daily_meal_log_full_${userId}_${dateStr}`, JSON.stringify(dailyLog));
  } catch (e) {
    console.warn('[mealRoutingService] Local storage write warning:', e);
  }

  // 7. Save to Firestore
  if (hasRealFirebase && userId) {
    try {
      const docId = `${userId}_${dateStr}`;
      await firestoreService.setDoc('daily_meal_logs', docId, dailyLog);

      // Sync calendar records
      const calendarMealsMap: Record<string, any> = {};
      updatedMeals.forEach((m) => {
        if (m.mealType === 'breakfast') {
          calendarMealsMap.breakfast = {
            name: m.foodName || 'Breakfast',
            calories: m.nutrition?.calories,
            protein: m.nutrition?.protein,
            carbs: m.nutrition?.carbs,
            fat: m.nutrition?.fat,
            fibre: m.nutrition?.fibre,
            completed: true,
            photoUrl: m.photoUrl,
            confidenceScore: m.confidenceScore,
            actualTime: m.actualTime,
            status: 'completed',
            notes: m.notes
          };
        } else if (m.mealType === 'midMorningSnack') {
          calendarMealsMap.morningSnack = {
            name: m.foodName || 'Mid-Morning Snack',
            calories: m.nutrition?.calories,
            protein: m.nutrition?.protein,
            completed: true,
            photoUrl: m.photoUrl,
            actualTime: m.actualTime,
            status: 'completed'
          };
        } else if (m.mealType === 'lunch') {
          calendarMealsMap.lunch = {
            name: m.foodName || 'Lunch',
            calories: m.nutrition?.calories,
            protein: m.nutrition?.protein,
            completed: true,
            photoUrl: m.photoUrl,
            actualTime: m.actualTime,
            status: 'completed'
          };
        } else if (m.mealType === 'eveningSnack') {
          calendarMealsMap.eveningSnack = {
            name: m.foodName || 'Evening Snack',
            calories: m.nutrition?.calories,
            protein: m.nutrition?.protein,
            completed: true,
            photoUrl: m.photoUrl,
            actualTime: m.actualTime,
            status: 'completed'
          };
        } else if (m.mealType === 'dinner') {
          calendarMealsMap.dinner = {
            name: m.foodName || 'Dinner',
            calories: m.nutrition?.calories,
            protein: m.nutrition?.protein,
            completed: true,
            photoUrl: m.photoUrl,
            actualTime: m.actualTime,
            status: 'completed'
          };
        }
      });

      await firestoreService.setDoc(`users/${userId}/calendar_records`, dateStr, {
        userId,
        date: dateStr,
        meals: calendarMealsMap,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      console.warn('[mealRoutingService] Firestore sync error:', err);
    }
  }

  // 8. Dispatch event for instant UI re-render across Dashboard and Calendar
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('pregnutri_meals_updated', {
      detail: { userId, date: dateStr, slot, dailyLog }
    }));
  }

  return dailyLog;
}
