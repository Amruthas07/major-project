import React, { useState, useMemo } from 'react';
import {
  Flame,
  Dumbbell,
  Wheat,
  Droplets,
  HeartPulse,
  ChefHat,
  ShieldCheck,
  Camera,
  BarChart3,
  Info,
  CheckCircle2,
  PieChart as PieChartIcon
} from 'lucide-react';
import { CalculatedMealNutrition, ConfirmedMealItem } from '../nutrition_engine';
import { RegionalRecipe } from '../types/recipe';
import { useLanguage, LanguageService } from '../services/language_service';
import { getRecipeForFood } from '../services/recipe_service';

export interface MacronutrientDistribution {
  protein: { grams: number; calories: number; percent: number };
  carbs: { grams: number; calories: number; percent: number };
  fat: { grams: number; calories: number; percent: number };
  totalCalories: number;
}

/**
 * Calculates calorie-based macronutrient distribution:
 * - Protein: 4 kcal/g
 * - Carbs: 4 kcal/g
 * - Fat: 9 kcal/g
 * - Percentages sum up to strictly 100% with rounding remainder adjusted on largest sector.
 */
export function calculateMacroCalorieDistribution(
  proteinG: number = 0,
  carbsG: number = 0,
  fatG: number = 0
): MacronutrientDistribution {
  const pCal = Math.max(0, proteinG * 4);
  const cCal = Math.max(0, carbsG * 4);
  const fCal = Math.max(0, fatG * 9);
  const totalCal = pCal + cCal + fCal;

  if (totalCal <= 0) {
    return {
      protein: { grams: proteinG, calories: 0, percent: 0 },
      carbs: { grams: carbsG, calories: 0, percent: 0 },
      fat: { grams: fatG, calories: 0, percent: 0 },
      totalCalories: 0
    };
  }

  let pPct = Math.round((pCal / totalCal) * 100);
  let cPct = Math.round((cCal / totalCal) * 100);
  let fPct = Math.round((fCal / totalCal) * 100);

  // Exact 100% remainder adjustment on the largest sector
  const sum = pPct + cPct + fPct;
  const remainder = 100 - sum;
  if (remainder !== 0) {
    if (pCal >= cCal && pCal >= fCal) {
      pPct += remainder;
    } else if (cCal >= pCal && cCal >= fCal) {
      cPct += remainder;
    } else {
      fPct += remainder;
    }
  }

  return {
    protein: {
      grams: Number(proteinG.toFixed(1)),
      calories: Math.round(pCal),
      percent: pPct
    },
    carbs: {
      grams: Number(carbsG.toFixed(1)),
      calories: Math.round(cCal),
      percent: cPct
    },
    fat: {
      grams: Number(fatG.toFixed(1)),
      calories: Math.round(fCal),
      percent: fPct
    },
    totalCalories: Math.round(totalCal)
  };
}

interface MacronutrientPieChartProps {
  proteinG: number;
  carbsG: number;
  fatG: number;
  className?: string;
}

/**
 * Responsive Calorie-Distribution Macronutrient Donut/Pie Chart
 * - Theme-aligned palette: Soft Blue (Protein), Cyan/Teal (Carbs), Warm Rose/Coral (Fat)
 * - Interactive slice hover & legend with localized labels, percentage, calories, and grams
 */
export const MacronutrientPieChart: React.FC<MacronutrientPieChartProps> = ({
  proteinG,
  carbsG,
  fatG,
  className = ''
}) => {
  const { t, currentLanguageCode } = useLanguage();
  const [hoveredSlice, setHoveredSlice] = useState<'protein' | 'carbs' | 'fat' | null>(null);

  const distribution = useMemo(
    () => calculateMacroCalorieDistribution(proteinG, carbsG, fatG),
    [proteinG, carbsG, fatG]
  );

  const sectors = useMemo(() => {
    return [
      {
        id: 'carbs' as const,
        name: t('nutrient.carbs', 'Carbohydrates'),
        color: '#0D9488', // Cyan / Teal
        hoverColor: '#0F766E',
        bgColor: 'bg-[#0D9488]',
        lightBg: 'bg-teal-50',
        borderColor: 'border-teal-200',
        textColor: 'text-teal-900',
        data: distribution.carbs
      },
      {
        id: 'protein' as const,
        name: t('nutrient.protein', 'Protein'),
        color: '#3B82F6', // Soft Blue
        hoverColor: '#2563EB',
        bgColor: 'bg-[#3B82F6]',
        lightBg: 'bg-blue-50',
        borderColor: 'border-blue-200',
        textColor: 'text-blue-900',
        data: distribution.protein
      },
      {
        id: 'fat' as const,
        name: t('nutrient.fat', 'Total Fat'),
        color: '#E11D48', // Warm Rose / Coral
        hoverColor: '#BE123C',
        bgColor: 'bg-[#E11D48]',
        lightBg: 'bg-rose-50',
        borderColor: 'border-rose-200',
        textColor: 'text-rose-900',
        data: distribution.fat
      }
    ];
  }, [distribution, t, currentLanguageCode]);

  // Compute SVG Donut Arc Paths
  // Outer radius = 80, inner radius = 50, center = 100, 100
  const size = 200;
  const center = 100;
  const radius = 80;
  const innerRadius = 52;

  let cumulativeAngle = -90; // Start at 12 o'clock

  const slices = sectors.map((sector) => {
    const fraction = distribution.totalCalories > 0 ? sector.data.percent / 100 : 0;
    const angle = fraction * 360;
    const startAngle = cumulativeAngle;
    const endAngle = cumulativeAngle + angle;
    cumulativeAngle = endAngle;

    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const x1 = center + radius * Math.cos(toRad(startAngle));
    const y1 = center + radius * Math.sin(toRad(startAngle));
    const x2 = center + radius * Math.cos(toRad(endAngle));
    const y2 = center + radius * Math.sin(toRad(endAngle));

    const ix1 = center + innerRadius * Math.cos(toRad(endAngle));
    const iy1 = center + innerRadius * Math.sin(toRad(endAngle));
    const ix2 = center + innerRadius * Math.cos(toRad(startAngle));
    const iy2 = center + innerRadius * Math.sin(toRad(startAngle));

    const largeArc = angle > 180 ? 1 : 0;

    const pathData =
      fraction >= 0.999
        ? `M ${center - radius} ${center} A ${radius} ${radius} 0 1 0 ${center + radius} ${center} A ${radius} ${radius} 0 1 0 ${center - radius} ${center} M ${center - innerRadius} ${center} A ${innerRadius} ${innerRadius} 0 1 1 ${center + innerRadius} ${center} A ${innerRadius} ${innerRadius} 0 1 1 ${center - innerRadius} ${center} Z`
        : `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${ix2} ${iy2} Z`;

    return {
      ...sector,
      pathData
    };
  });

  return (
    <div className={`bg-[#FDFBF7] border border-[#EBE3D8] rounded-3xl p-5 sm:p-6 shadow-xs ${className}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#EBE3D8]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-[#523D35] text-[#EFEFE9] flex items-center justify-center shrink-0 shadow-xs">
            <PieChartIcon className="w-4 h-4 text-[#BBA58F]" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black text-[#223030]">
              {t('macroChart.title', 'Macronutrient Calorie Distribution')}
            </h3>
            <p className="text-[11px] text-[#523D35]">
              {t('macroChart.subtitle', 'Calorie ratio from Protein (4 kcal/g), Carbs (4 kcal/g), and Fat (9 kcal/g)')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 self-start sm:self-auto px-3 py-1 bg-[#E8D9CD] text-[#523D35] rounded-full text-xs font-black border border-[#BBA58F]/30">
          <span>{distribution.totalCalories}</span>
          <span className="text-[10px] uppercase font-bold text-[#523D35]/80">
            {t('unit.kcal', 'kcal')}
          </span>
        </div>
      </div>

      {/* Main Grid: Donut SVG + Interactive Legend */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center pt-5">
        
        {/* Left: Donut Chart with Center Hole Metrics */}
        <div className="md:col-span-5 flex flex-col items-center justify-center relative">
          <div className="relative w-48 h-48 sm:w-52 sm:h-52">
            <svg
              viewBox={`0 0 ${size} ${size}`}
              className="w-full h-full transform -rotate-90 filter drop-shadow-xs"
            >
              {slices.map((slice) => {
                const isHovered = hoveredSlice === slice.id;
                return (
                  <path
                    key={slice.id}
                    d={slice.pathData}
                    fill={isHovered ? slice.hoverColor : slice.color}
                    className="transition-all duration-200 cursor-pointer"
                    onMouseEnter={() => setHoveredSlice(slice.id)}
                    onMouseLeave={() => setHoveredSlice(null)}
                    style={{
                      transformOrigin: `${center}px ${center}px`,
                      transform: isHovered ? 'scale(1.04)' : 'scale(1)'
                    }}
                  />
                );
              })}
            </svg>

            {/* Donut Center Display */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#523D35]">
                {hoveredSlice
                  ? sectors.find((s) => s.id === hoveredSlice)?.name
                  : t('macroChart.macroCalories', 'Macro Calories')}
              </span>
              <span className="text-xl sm:text-2xl font-black text-[#223030] tracking-tight leading-none mt-0.5">
                {hoveredSlice
                  ? `${sectors.find((s) => s.id === hoveredSlice)?.data.percent}%`
                  : `${distribution.totalCalories}`}
              </span>
              <span className="text-[10px] font-bold text-[#523D35]/80 mt-0.5">
                {hoveredSlice
                  ? `${sectors.find((s) => s.id === hoveredSlice)?.data.calories} ${t('unit.kcal', 'kcal')}`
                  : t('unit.kcal', 'kcal')}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Interactive Legend with Gram Weights & Percentages */}
        <div className="md:col-span-7 space-y-3">
          {sectors.map((sector) => {
            const isHovered = hoveredSlice === sector.id;
            return (
              <div
                key={sector.id}
                onMouseEnter={() => setHoveredSlice(sector.id)}
                onMouseLeave={() => setHoveredSlice(null)}
                className={`p-3.5 rounded-2xl border transition-all duration-200 cursor-pointer ${
                  isHovered
                    ? `${sector.lightBg} ${sector.borderColor} shadow-xs scale-[1.01]`
                    : 'bg-white border-[#EBE3D8] hover:bg-[#FAF6F0]'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-3.5 h-3.5 rounded-md ${sector.bgColor} shrink-0 shadow-2xs`}
                    />
                    <div>
                      <span className="text-xs sm:text-sm font-bold text-[#223030] block">
                        {sector.name}
                      </span>
                      <span className="text-[10px] text-[#523D35] font-medium block">
                        {sector.data.calories} {t('unit.kcal', 'kcal')} •{' '}
                        {sector.id === 'fat' ? '9 kcal/g' : '4 kcal/g'}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-base sm:text-lg font-black text-[#223030] leading-none block">
                      {sector.data.percent}%
                    </span>
                    <span className="text-xs font-black text-[#523D35] bg-[#E8D9CD]/60 px-2 py-0.5 rounded-md mt-0.5 inline-block">
                      {sector.data.grams} {t('unit.g', 'g')}
                    </span>
                  </div>
                </div>

                {/* Micro Percentage Bar */}
                <div className="w-full bg-[#EBE3D8]/50 h-1.5 rounded-full overflow-hidden mt-2.5">
                  <div
                    className={`h-full ${sector.bgColor} rounded-full transition-all duration-500`}
                    style={{ width: `${sector.data.percent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </div>
  );
};

export interface FoodAnalysisProps {
  calculatedNutrition: CalculatedMealNutrition;
  confirmedItems: ConfirmedMealItem[];
  selectedMealType?: string;
  onSelectMealType?: (mealType: string) => void;
  onOpenRecipeModal?: (recipe: RegionalRecipe) => void;
  className?: string;
}

/**
 * FoodAnalysis Component
 * Complete, 100% localized food & meal nutrition analysis view with:
 * - Calorie-distribution macronutrient pie/donut chart
 * - Numerical macronutrient cards (Calories, Protein, Carbs, Fat, Fibre)
 * - Matched traditional recipe discovery with ICMR-NIN verification
 * - Clinical notes, allergy alerts, and IFCT 2017 nutrient breakdowns
 */
export const FoodAnalysis: React.FC<FoodAnalysisProps> = ({
  calculatedNutrition,
  confirmedItems,
  selectedMealType = 'Lunch',
  onSelectMealType,
  onOpenRecipeModal,
  className = ''
}) => {
  const { t, currentLanguageCode } = useLanguage();
  const [activeNutrientCategory, setActiveNutrientCategory] = useState<
    'macros' | 'vitamins' | 'minerals' | 'other'
  >('macros');

  const totals = calculatedNutrition.totals;

  // Find matched traditional recipes for confirmed food items
  const matchedRecipes = useMemo(() => {
    return confirmedItems
      .map((it) => getRecipeForFood(it.name))
      .filter((r): r is RegionalRecipe => Boolean(r));
  }, [confirmedItems]);

  const mealTypeOptions = [
    { value: 'Breakfast', label: t('meal.breakfast', 'Breakfast') },
    { value: 'Morning Snack', label: t('meal.snack', 'Mid-Morning Snack') },
    { value: 'Lunch', label: t('meal.lunch', 'Lunch') },
    { value: 'Evening Snack', label: t('meal.snack', 'Evening Snack') },
    { value: 'Dinner', label: t('meal.dinner', 'Dinner') }
  ];

  return (
    <div className={`space-y-6 max-w-4xl mx-auto font-sans ${className}`}>
      
      {/* 1. Header Bar: Report Title & Meal Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#959D90]/30 pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[#223030] flex items-center gap-2">
            <span>🍽️</span>
            <span>{t('scanner.mealNutritionReport', 'Meal Nutrition & Safety Report')}</span>
          </h2>
          <p className="text-xs text-[#523D35] mt-1">
            {t('scanner.calculatedFromConfirmed', 'Calculated from confirmed foods & serving sizes')} (
            {confirmedItems
              .map((i) => {
                const localizedItemName = LanguageService.tFood(i.name).primary || i.name;
                return `${localizedItemName} ${i.quantity}${i.unit}`;
              })
              .join(', ')}
            )
          </p>
        </div>

        {onSelectMealType && (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-bold text-[#523D35]">
              {t('scanner.mealType', 'Meal Type')}:
            </span>
            <select
              value={selectedMealType}
              onChange={(e) => onSelectMealType(e.target.value)}
              className="text-xs font-bold bg-[#E8D9CD] text-[#223030] border border-[#959D90]/50 rounded-xl px-3 py-1.5 cursor-pointer outline-none focus:border-[#523D35]"
            >
              {mealTypeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* 2. Methodology & Scientific Distinction Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="p-3 bg-[#FDFBF7] border border-[#EBE3D8] rounded-2xl flex items-center gap-2.5 text-[#223030] text-xs shadow-2xs">
          <Camera className="w-4 h-4 text-[#523D35] shrink-0" />
          <div>
            <p className="font-bold text-[11px] text-[#223030]">
              {t('scanner.imageRecognition', 'Image Recognition')}
            </p>
            <p className="text-[10px] text-[#523D35]">
              {t('scanner.visualPlateId', 'Visual Plate Identification')}
            </p>
          </div>
        </div>

        <div className="p-3 bg-[#FDFBF7] border border-[#EBE3D8] rounded-2xl flex items-center gap-2.5 text-[#223030] text-xs shadow-2xs">
          <BarChart3 className="w-4 h-4 text-emerald-700 shrink-0" />
          <div>
            <p className="font-bold text-[11px] text-[#223030]">
              {t('scanner.icmrIfctTitle', 'ICMR-NIN IFCT 2017')}
            </p>
            <p className="text-[10px] text-[#523D35]">
              {t('scanner.authoritativeFoodComp', 'Authoritative Food Composition')}
            </p>
          </div>
        </div>

        <div className="p-3 bg-amber-50/80 border border-amber-200/80 rounded-2xl flex items-center gap-2.5 text-amber-950 text-xs shadow-2xs">
          <Info className="w-4 h-4 text-amber-700 shrink-0" />
          <div>
            <p className="font-bold text-[11px] text-amber-950">
              {t('scanner.estimatedValues', 'Estimated Values')}
            </p>
            <p className="text-[10px] text-amber-800">
              {t('scanner.educationalEstimate', 'Educational estimation, not lab test')}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Maternal Clinical Notes & Alerts */}
      {((calculatedNutrition.safetyAlerts && calculatedNutrition.safetyAlerts.length > 0) ||
        (calculatedNutrition.allergyAlerts && calculatedNutrition.allergyAlerts.length > 0)) && (
        <div className="p-4 bg-emerald-50/90 border border-emerald-200 rounded-2xl space-y-2">
          <h4 className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>{t('scanner.maternalClinicalNotes', 'Maternal Clinical Notes & Highlights')}</span>
          </h4>
          {calculatedNutrition.safetyAlerts && (
            <div className="space-y-1">
              {calculatedNutrition.safetyAlerts.map((sc, i) => (
                <p key={i} className="text-xs text-emerald-900 font-medium flex items-center gap-1.5">
                  <span>💡</span> {sc}
                </p>
              ))}
            </div>
          )}
          {calculatedNutrition.allergyAlerts && calculatedNutrition.allergyAlerts.length > 0 && (
            <div className="pt-2 border-t border-emerald-200/60 space-y-1">
              {calculatedNutrition.allergyAlerts.map((al, i) => (
                <p key={i} className="text-xs text-rose-800 font-bold flex items-center gap-1.5">
                  <span>⚠️</span> {al}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. Related Traditional Recipe Available Section */}
      {matchedRecipes.length > 0 && (
        <div className="p-4 sm:p-5 bg-[#FAF6EE] border border-[#E5DAC8] rounded-3xl space-y-3 shadow-xs">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h4 className="text-xs font-black text-[#2C211A] uppercase tracking-wider flex items-center gap-1.5">
              <ChefHat className="w-4 h-4 text-[#523D35]" />
              <span>
                {t('scanner.relatedRecipeAvailable', 'Related Traditional Recipe Available')} ({matchedRecipes.length})
              </span>
            </h4>
            <span className="text-[11px] text-[#523D35] font-black bg-[#E8D9CD] px-3 py-1 rounded-full border border-[#BBA58F]/40 shadow-2xs">
              ✓ {t('scanner.icmrVerified', 'ICMR-NIN Verified')}
            </span>
          </div>

          <p className="text-xs text-[#523D35] leading-relaxed">
            {t(
              'scanner.recipeMatchDesc',
              'This scanned food matches a verified traditional Indian recipe with exact ingredient quantities, 21-point nutritional breakdown, trimester recommendations, and cooking steps.'
            )}
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            {matchedRecipes.map((rec) => {
              const localizedDishName =
                (currentLanguageCode !== 'en' ? rec.nameLocal : null) ||
                LanguageService.tFood(rec.nameEnglish || rec.traditionalName).primary ||
                rec.traditionalName ||
                rec.nameEnglish;

              return (
                <button
                  key={rec.recipeId}
                  type="button"
                  onClick={() => onOpenRecipeModal?.(rec)}
                  className="px-4 py-2.5 bg-[#523D35] hover:bg-[#223030] text-[#EFEFE9] rounded-xl text-xs font-black shadow-xs flex items-center gap-2 transition cursor-pointer"
                >
                  <ChefHat className="w-4 h-4 text-[#BBA58F]" />
                  <span>
                    📖 {t('scanner.viewFullRecipe', 'View Full Recipe')}: {localizedDishName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Macronutrient Calorie-Distribution Pie/Donut Chart */}
      <MacronutrientPieChart
        proteinG={totals.protein || 0}
        carbsG={totals.carbohydrates || 0}
        fatG={totals.fat || 0}
      />

      {/* 6. Accessible Numerical Macronutrient Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {/* Calories */}
        <div className="p-3.5 bg-amber-50/80 border border-amber-200/80 rounded-2xl text-center shadow-2xs">
          <Flame className="w-5 h-5 text-amber-600 mx-auto mb-1" />
          <p className="text-[10px] uppercase font-bold text-amber-800">
            {t('nutrient.calories', 'Calories')}
          </p>
          <p className="text-xl sm:text-2xl font-black text-[#223030] mt-0.5">
            {totals.calories}
          </p>
          <p className="text-[10px] font-bold text-slate-500">
            {t('unit.kcal', 'kcal')}
          </p>
        </div>

        {/* Protein */}
        <div className="p-3.5 bg-blue-50/80 border border-blue-200/80 rounded-2xl text-center shadow-2xs">
          <Dumbbell className="w-5 h-5 text-blue-600 mx-auto mb-1" />
          <p className="text-[10px] uppercase font-bold text-blue-800">
            {t('nutrient.protein', 'Protein')}
          </p>
          <p className="text-xl sm:text-2xl font-black text-[#223030] mt-0.5">
            {totals.protein}
          </p>
          <p className="text-[10px] font-bold text-slate-500">
            {t('unit.g', 'g')}
          </p>
        </div>

        {/* Carbohydrates */}
        <div className="p-3.5 bg-teal-50/80 border border-teal-200/80 rounded-2xl text-center shadow-2xs">
          <Wheat className="w-5 h-5 text-teal-600 mx-auto mb-1" />
          <p className="text-[10px] uppercase font-bold text-teal-800">
            {t('nutrient.carbs', 'Carbohydrates')}
          </p>
          <p className="text-xl sm:text-2xl font-black text-[#223030] mt-0.5">
            {totals.carbohydrates}
          </p>
          <p className="text-[10px] font-bold text-slate-500">
            {t('unit.g', 'g')}
          </p>
        </div>

        {/* Total Fat */}
        <div className="p-3.5 bg-rose-50/80 border border-rose-200/80 rounded-2xl text-center shadow-2xs">
          <Droplets className="w-5 h-5 text-rose-600 mx-auto mb-1" />
          <p className="text-[10px] uppercase font-bold text-rose-800">
            {t('nutrient.fat', 'Total Fat')}
          </p>
          <p className="text-xl sm:text-2xl font-black text-[#223030] mt-0.5">
            {totals.fat}
          </p>
          <p className="text-[10px] font-bold text-slate-500">
            {t('unit.g', 'g')}
          </p>
        </div>

        {/* Fibre */}
        <div className="p-3.5 bg-emerald-50/80 border border-emerald-200/80 rounded-2xl text-center col-span-2 sm:col-span-1 shadow-2xs">
          <HeartPulse className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
          <p className="text-[10px] uppercase font-bold text-emerald-800">
            {t('nutrient.fiber', 'Fibre')}
          </p>
          <p className="text-xl sm:text-2xl font-black text-[#223030] mt-0.5">
            {totals.fiber}
          </p>
          <p className="text-[10px] font-bold text-slate-500">
            {t('unit.g', 'g')}
          </p>
        </div>
      </div>

      {/* 7. Comprehensive Nutrient Composition Tabs */}
      <div className="bg-[#FDFBF7] border border-[#EBE3D8] rounded-3xl p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#EBE3D8] pb-3 gap-2">
          <div>
            <h3 className="text-sm font-black text-[#223030]">
              {t('scanner.comprehensiveNutrientComp', 'Comprehensive Nutrient Composition')}
            </h3>
            <p className="text-[11px] text-[#523D35]">
              {t('scanner.ifctDbNote', 'Database: ICMR-NIN Indian Food Composition Tables (IFCT 2017)')}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'macros' as const, label: t('scanner.tabMacros', 'Macros') },
              { id: 'vitamins' as const, label: t('scanner.tabVitamins', 'Vitamins (13)') },
              { id: 'minerals' as const, label: t('scanner.tabMinerals', 'Minerals (11)') },
              { id: 'other' as const, label: t('scanner.tabOther', 'Choline & Omega-3') }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveNutrientCategory(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeNutrientCategory === tab.id
                    ? 'bg-[#223030] text-[#EFEFE9] shadow-xs'
                    : 'bg-[#E8D9CD] text-[#523D35] hover:bg-[#BBA58F]/30'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab 1: Macros */}
        {activeNutrientCategory === 'macros' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
            {[
              { name: t('nutrient.calories', 'Calories'), val: totals.calories, unit: t('unit.kcal', 'kcal') },
              { name: t('nutrient.protein', 'Protein'), val: totals.protein, unit: t('unit.g', 'g') },
              { name: t('nutrient.carbs', 'Carbohydrates'), val: totals.carbohydrates, unit: t('unit.g', 'g') },
              { name: t('nutrient.fat', 'Total Fat'), val: totals.fat, unit: t('unit.g', 'g') },
              { name: t('nutrient.saturatedFat', 'Saturated Fat'), val: totals.saturatedFat || 0, unit: t('unit.g', 'g') },
              { name: t('nutrient.fiber', 'Dietary Fibre'), val: totals.fiber, unit: t('unit.g', 'g') }
            ].map((item, idx) => (
              <div
                key={idx}
                className="p-3 bg-white rounded-xl border border-[#EBE3D8] flex items-center justify-between"
              >
                <span className="text-xs text-[#523D35] font-medium">{item.name}</span>
                <span className="text-xs font-black text-[#223030]">
                  {item.val} {item.unit}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Tab 2: Vitamins */}
        {activeNutrientCategory === 'vitamins' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
            {[
              { name: 'Vitamin A', val: totals.vitaminA, unit: `mcg RAE` },
              { name: 'Thiamine (B1)', val: totals.vitaminB1, unit: t('unit.mg', 'mg') },
              { name: 'Riboflavin (B2)', val: totals.vitaminB2, unit: t('unit.mg', 'mg') },
              { name: 'Niacin (B3)', val: totals.vitaminB3, unit: t('unit.mg', 'mg') },
              { name: 'Pantothenic Acid (B5)', val: totals.vitaminB5, unit: t('unit.mg', 'mg') },
              { name: 'Pyridoxine (B6)', val: totals.vitaminB6, unit: t('unit.mg', 'mg') },
              { name: 'Biotin (B7)', val: totals.vitaminB7, unit: `mcg` },
              { name: 'Folate / Folic Acid (B9)', val: totals.vitaminB9, unit: `mcg` },
              { name: 'Vitamin B12', val: totals.vitaminB12, unit: `mcg` },
              { name: 'Vitamin C', val: totals.vitaminC, unit: t('unit.mg', 'mg') },
              { name: 'Vitamin D', val: totals.vitaminD, unit: `mcg` },
              { name: 'Vitamin E', val: totals.vitaminE, unit: t('unit.mg', 'mg') },
              { name: 'Vitamin K', val: totals.vitaminK, unit: `mcg` }
            ].map((v) => (
              <div
                key={v.name}
                className="p-3 bg-white rounded-xl border border-[#EBE3D8] flex items-center justify-between"
              >
                <span className="text-xs text-[#523D35] font-medium">{v.name}</span>
                <span className="text-xs font-black text-[#223030]">
                  {v.val} {v.unit}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: Minerals */}
        {activeNutrientCategory === 'minerals' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
            {[
              { name: 'Calcium (Ca)', val: totals.calcium, unit: t('unit.mg', 'mg') },
              { name: 'Iron (Fe)', val: totals.iron, unit: t('unit.mg', 'mg') },
              { name: 'Magnesium (Mg)', val: totals.magnesium, unit: t('unit.mg', 'mg') },
              { name: 'Phosphorus (P)', val: totals.phosphorus, unit: t('unit.mg', 'mg') },
              { name: 'Potassium (K)', val: totals.potassium, unit: t('unit.mg', 'mg') },
              { name: 'Sodium (Na)', val: totals.sodium, unit: t('unit.mg', 'mg') },
              { name: 'Zinc (Zn)', val: totals.zinc, unit: t('unit.mg', 'mg') },
              { name: 'Copper (Cu)', val: totals.copper, unit: t('unit.mg', 'mg') },
              { name: 'Manganese (Mn)', val: totals.manganese, unit: t('unit.mg', 'mg') },
              { name: 'Selenium (Se)', val: totals.selenium, unit: `mcg` },
              { name: 'Iodine (I)', val: totals.iodine, unit: `mcg` }
            ].map((m) => (
              <div
                key={m.name}
                className="p-3 bg-white rounded-xl border border-[#EBE3D8] flex items-center justify-between"
              >
                <span className="text-xs text-[#523D35] font-medium">{m.name}</span>
                <span className="text-xs font-black text-[#223030]">
                  {m.val} {m.unit}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Tab 4: Other */}
        {activeNutrientCategory === 'other' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
            {[
              { name: 'Choline', val: totals.choline, unit: t('unit.mg', 'mg') },
              { name: 'Omega-3 (DHA/EPA)', val: totals.omega3, unit: t('unit.g', 'g') }
            ].map((o) => (
              <div
                key={o.name}
                className="p-3 bg-white rounded-xl border border-[#EBE3D8] flex items-center justify-between"
              >
                <span className="text-xs text-[#523D35] font-medium">{o.name}</span>
                <span className="text-xs font-black text-[#223030]">
                  {o.val} {o.unit}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};

export default FoodAnalysis;
