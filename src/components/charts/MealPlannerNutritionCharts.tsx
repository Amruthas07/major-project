import React, { useMemo } from 'react';
import { Utensils, Target, PieChart, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../../services/language_service';
import { PlannedMeal } from '../../types';
import { DayNutritionSummary } from '../../context/AppContext';

interface MealPlannerNutritionChartsProps {
  meals: PlannedMeal[];
  dayNutrition?: DayNutritionSummary;
  trimesterRdaTargets?: {
    calories: number;
    protein: number;
    carbs: number;
    fiber: number;
    iron: number;
    calcium: number;
  };
  className?: string;
}

export const MealPlannerNutritionCharts: React.FC<MealPlannerNutritionChartsProps> = ({
  meals = [],
  dayNutrition,
  trimesterRdaTargets = {
    calories: 2250,
    protein: 68,
    carbs: 280,
    fiber: 35,
    iron: 27,
    calcium: 1200
  },
  className = ''
}) => {
  const { t, tCategory } = useLanguage();

  // 1. Group planned meals into 5 categories:
  // Breakfast, Mid-Morning Snack, Lunch, Evening Snack, Dinner
  const mealCategories = useMemo(() => {
    const categories = [
      { id: 'Breakfast', label: 'Breakfast', color: '#0D9488' },
      { id: 'Mid-Morning Snack', label: 'Mid-Morning Snack', color: '#0284C7' },
      { id: 'Lunch', label: 'Lunch', color: '#D97706' },
      { id: 'Evening Snack', label: 'Evening Snack', color: '#EA580C' },
      { id: 'Dinner', label: 'Dinner', color: '#7C3AED' }
    ];

    return categories.map((cat) => {
      const catMeals = meals.filter(
        (m) =>
          m.mealType?.toLowerCase().includes(cat.id.toLowerCase()) ||
          m.category?.toLowerCase().includes(cat.id.toLowerCase())
      );

      const calories = catMeals.reduce((acc, m) => acc + (m.calories || 0), 0);
      const protein = catMeals.reduce((acc, m) => acc + (m.protein || 0), 0);
      const carbs = catMeals.reduce((acc, m) => acc + (m.carbs || 0), 0);
      const fat = catMeals.reduce((acc, m) => acc + (m.fat || 0), 0);

      return {
        ...cat,
        itemCount: catMeals.length,
        calories,
        protein,
        carbs,
        fat
      };
    });
  }, [meals]);

  const totalMealCalories = mealCategories.reduce((acc, c) => acc + c.calories, 0);

  // 2. Compute RDA Target completion percentages
  const targetCals = trimesterRdaTargets.calories || 2250;
  const targetProtein = trimesterRdaTargets.protein || 68;
  const targetCarbs = trimesterRdaTargets.carbs || 280;
  const targetFiber = trimesterRdaTargets.fiber || 35;

  const currentCals = dayNutrition?.calories || totalMealCalories;
  const currentProtein = dayNutrition?.protein || mealCategories.reduce((acc, c) => acc + c.protein, 0);
  const currentCarbs = dayNutrition?.carbs || mealCategories.reduce((acc, c) => acc + c.carbs, 0);
  const currentFiber = dayNutrition?.fiber || 0;

  // Calorie-based macro distribution (4-4-9)
  const pKcal = Math.round(currentProtein * 4);
  const cKcal = Math.round(currentCarbs * 4);
  const fGrams = dayNutrition?.fat || mealCategories.reduce((acc, c) => acc + c.fat, 0);
  const fKcal = Math.round(fGrams * 9);
  const macroTotalKcal = pKcal + cKcal + fKcal;

  const pPct = macroTotalKcal > 0 ? Math.round((pKcal / macroTotalKcal) * 100) : 0;
  const cPct = macroTotalKcal > 0 ? Math.round((cKcal / macroTotalKcal) * 100) : 0;
  const fPct = macroTotalKcal > 0 ? Math.max(0, 100 - (pPct + cPct)) : 0;

  return (
    <div className={`grid grid-cols-1 lg:grid-cols-2 gap-4 ${className}`}>
      {/* 1. Meal-Wise Calorie Distribution Card */}
      <div className="p-5 bg-white/90 backdrop-blur-sm rounded-3xl border border-[#BBA58F]/30 shadow-sm">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#BBA58F]/20">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
              <Utensils className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#223030]">
                {t('charts.mealDistribution', 'Meal-wise Nutrition')}
              </h3>
              <p className="text-[11px] font-semibold text-[#523D35]/80">
                {meals.length} {t('common.plannedItems', 'planned meal items')}
              </p>
            </div>
          </div>
          <span className="text-xs font-black text-[#223030] bg-[#E8D9CD]/50 px-2.5 py-1 rounded-full border border-[#BBA58F]/30">
            {totalMealCalories} kcal
          </span>
        </div>

        {/* Meal categories bars */}
        <div className="space-y-3">
          {mealCategories.map((cat) => {
            const pct = totalMealCalories > 0 ? Math.round((cat.calories / totalMealCalories) * 100) : 0;
            const localizedCat = tCategory(cat.id);

            return (
              <div key={cat.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-[#223030]">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                    <span>{localizedCat}</span>
                    <span className="text-[10px] font-medium text-[#523D35]/60">({cat.itemCount})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-[#223030]">{cat.calories} kcal</span>
                    <span className="text-[11px] text-[#523D35]/70 font-semibold w-8 text-right">{pct}%</span>
                  </div>
                </div>
                <div className="h-2 w-full bg-[#E8D9CD]/40 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: cat.color
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Trimester RDA Targets Completion Card */}
      <div className="p-5 bg-white/90 backdrop-blur-sm rounded-3xl border border-[#BBA58F]/30 shadow-sm">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#BBA58F]/20">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#223030]">
                {t('common.rdaTargets', 'Trimester RDA Targets Completion')}
              </h3>
              <p className="text-[11px] font-semibold text-[#523D35]/80">
                ICMR-NIN 2024 Clinical Guidelines
              </p>
            </div>
          </div>
          <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
            {Math.min(100, Math.round((currentCals / targetCals) * 100))}% {t('common.met', 'Met')}
          </span>
        </div>

        {/* RDA Target progress bars */}
        <div className="space-y-3">
          {/* Calories */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#223030]">{t('common.calories', 'Calories')}</span>
              <span className="font-extrabold text-[#223030]">
                {currentCals} / {targetCals} kcal ({Math.min(100, Math.round((currentCals / targetCals) * 100))}%)
              </span>
            </div>
            <div className="h-2 w-full bg-[#E8D9CD]/40 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-600 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.round((currentCals / targetCals) * 100))}%` }}
              />
            </div>
          </div>

          {/* Protein */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#223030]">{t('macro.protein', 'Protein')}</span>
              <span className="font-extrabold text-[#0D9488]">
                {Math.round(currentProtein)}g / {targetProtein}g ({Math.min(100, Math.round((currentProtein / targetProtein) * 100))}%)
              </span>
            </div>
            <div className="h-2 w-full bg-[#E8D9CD]/40 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0D9488] rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.round((currentProtein / targetProtein) * 100))}%` }}
              />
            </div>
          </div>

          {/* Carbs */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#223030]">{t('macro.carbohydrates', 'Carbohydrates')}</span>
              <span className="font-extrabold text-[#D97706]">
                {Math.round(currentCarbs)}g / {targetCarbs}g ({Math.min(100, Math.round((currentCarbs / targetCarbs) * 100))}%)
              </span>
            </div>
            <div className="h-2 w-full bg-[#E8D9CD]/40 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#D97706] rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.round((currentCarbs / targetCarbs) * 100))}%` }}
              />
            </div>
          </div>

          {/* Dietary Fiber */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#223030]">{t('macro.fiber', 'Dietary Fibre')}</span>
              <span className="font-extrabold text-emerald-700">
                {Math.round(currentFiber)}g / {targetFiber}g ({Math.min(100, Math.round((currentFiber / targetFiber) * 100))}%)
              </span>
            </div>
            <div className="h-2 w-full bg-[#E8D9CD]/40 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.round((currentFiber / targetFiber) * 100))}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
