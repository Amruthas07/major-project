/**
 * Dataset Validation Script
 * Verifies /src/data/normalized_food_database.json:
 *   1. All required fields exist and are non-empty / typed properly
 *   2. Valid meal_slots, trimester_suitability, diet, and safety values
 *   3. Atwater energy check: |calories - (4*protein + 4*carbs + 9*fat)| <= 10%
 *   4. Zero duplicate IDs
 *
 * Run with: npx tsx scripts/validate_foods.ts
 */

import fs from 'fs';
import path from 'path';

interface NormalizedFood {
  id: string;
  name: string;
  localName: string;
  language: string;
  states: string[];
  districts: string[];
  meal_slots: string[];
  trimester_suitability: number[];
  servingSize: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  iron: number;
  calcium: number;
  folate: number;
  diet: string;
  allergens: string[];
  safety: string;
  safetyReason: string;
  recipe: string[];
  sourceName: string;
  sourceUrl: string;
  image: string | null;
  imageAttribution: string;
  imageLicense: string;
  method?: string;
}

const VALID_METHODS = new Set(['ifct_direct', 'calculated_from_ingredients', 'estimated']);

const VALID_MEAL_SLOTS = new Set([
  'Breakfast',
  'Mid-Morning Snack',
  'Lunch',
  'Evening Snack',
  'Dinner'
]);

const VALID_DIETS = new Set(['Vegetarian', 'Eggetarian', 'Non-Vegetarian']);
const VALID_SAFETY = new Set(['Safe', 'Safe in Moderation', 'Avoid']);
const VALID_TRIMESTERS = new Set([1, 2, 3]);

const filePath = path.resolve(process.cwd(), 'src/data/normalized_food_database.json');
const raw = fs.readFileSync(filePath, 'utf-8');
const foods: NormalizedFood[] = JSON.parse(raw);

const errors: string[] = [];
const seenIds = new Set<string>();

foods.forEach((food, idx) => {
  const prefix = `[#${idx + 1} ${food.id || 'UNKNOWN'}]`;

  // Required string fields
  const requiredStrings: Array<keyof NormalizedFood> = [
    'id',
    'name',
    'localName',
    'language',
    'servingSize',
    'diet',
    'safety',
    'safetyReason',
    'sourceName',
    'sourceUrl',
    'imageAttribution',
    'imageLicense'
  ];

  for (const key of requiredStrings) {
    const val = food[key];
    if (typeof val !== 'string' || val.trim().length === 0) {
      errors.push(`${prefix} Missing or empty field: "${key}"`);
    }
  }

  // Unique ID check
  if (food.id) {
    if (seenIds.has(food.id)) {
      errors.push(`${prefix} Duplicate food id: "${food.id}"`);
    }
    seenIds.add(food.id);
  }

  // Array checks
  if (!Array.isArray(food.states) || food.states.length === 0) {
    errors.push(`${prefix} "states" must be a non-empty array`);
  }
  if (!Array.isArray(food.districts)) {
    errors.push(`${prefix} "districts" must be an array`);
  }
  if (!Array.isArray(food.allergens)) {
    errors.push(`${prefix} "allergens" must be an array`);
  }
  if (!Array.isArray(food.recipe) || food.recipe.length === 0) {
    errors.push(`${prefix} "recipe" must be a non-empty array`);
  }
  if (!Array.isArray(food.meal_slots) || food.meal_slots.length === 0) {
    errors.push(`${prefix} "meal_slots" must be a non-empty array`);
  } else {
    for (const slot of food.meal_slots) {
      if (!VALID_MEAL_SLOTS.has(slot)) {
        errors.push(`${prefix} Invalid meal slot: "${slot}"`);
      }
    }
  }
  if (!Array.isArray(food.trimester_suitability) || food.trimester_suitability.length === 0) {
    errors.push(`${prefix} "trimester_suitability" must be a non-empty array`);
  } else {
    for (const t of food.trimester_suitability) {
      if (!VALID_TRIMESTERS.has(t)) {
        errors.push(`${prefix} Invalid trimester value: ${t}`);
      }
    }
  }

  // Enum checks
  if (!VALID_DIETS.has(food.diet)) {
    errors.push(`${prefix} Invalid diet: "${food.diet}"`);
  }
  if (!VALID_SAFETY.has(food.safety)) {
    errors.push(`${prefix} Invalid safety value: "${food.safety}"`);
  }
  if (typeof food.sourceUrl === 'string' && !food.sourceUrl.startsWith('https://')) {
    errors.push(`${prefix} "sourceUrl" must be an https:// URL`);
  }

  // Local photo existence check (when image path is provided)
  if (food.image && food.image.startsWith('/')) {
    const diskPath = path.resolve(process.cwd(), 'public', food.image.replace(/^\//, ''));
    if (!fs.existsSync(diskPath)) {
      errors.push(`${prefix} Image file not found on disk: public${food.image}`);
    }
  }

  // Numeric fields & Atwater ±10% energy consistency
  const numericFields: Array<keyof NormalizedFood> = [
    'calories',
    'protein',
    'carbs',
    'fat',
    'fiber',
    'iron',
    'calcium',
    'folate'
  ];
  for (const nf of numericFields) {
    const v = food[nf];
    if (typeof v !== 'number' || Number.isNaN(v) || v < 0) {
      errors.push(`${prefix} Numeric field "${nf}" must be a non-negative number`);
    }
  }

  if (!food.method || !VALID_METHODS.has(food.method)) {
    errors.push(`${prefix} Invalid or missing "method": "${food.method}"`);
  }

  const atwater = 4 * food.protein + 4 * food.carbs + 9 * food.fat;
  if (food.calories > 0) {
    const diffPct = Math.abs(food.calories - atwater) / food.calories;
    if (diffPct > 0.10) {
      errors.push(
        `${prefix} Atwater mismatch: listed=${food.calories} kcal, calculated=${atwater.toFixed(1)} kcal (${(diffPct * 100).toFixed(1)}% off; limit 10%)`
      );
    }
  }
});

if (errors.length > 0) {
  console.error(`\n❌ Food dataset validation FAILED (${errors.length} error${errors.length === 1 ? '' : 's'}):`);
  errors.forEach((e) => console.error('  -', e));
  process.exit(1);
}

const flaggedExtreme = foods.filter((f) => f.calories < 30 || f.calories > 650);
const missingPhotos = foods.filter((f) => !f.image);
const withLocalPhoto = foods.length - missingPhotos.length;

console.log(`✅ Food dataset validation PASSED: ${foods.length} items, 0 errors, ${withLocalPhoto} with verified local photos, all within ±10% Atwater energy check.`);
console.log(`ℹ️  Flagged unusually low/high single servings (<30 or >650 kcal): ${flaggedExtreme.length === 0 ? 'None' : flaggedExtreme.map((f) => `${f.id} (${f.calories} kcal)`).join(', ')}`);
console.log(`ℹ️  Foods missing verified photos (${missingPhotos.length}): ${missingPhotos.map((f) => `${f.id} (${f.name})`).join(', ')}`);
