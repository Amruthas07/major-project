import React, { useMemo, useState } from 'react';
import {
  Flame,
  Droplets,
  Calendar,
  Plus,
  CheckCircle2,
  Volume2,
  VolumeX,
  Utensils,
  Camera,
  FileBarChart2,
  ChevronRight,
  Check,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  Database,
  FileText,
  Landmark,
  MapPin,
  Building2,
  Apple,
  Salad
} from 'lucide-react';
import { useAppContext, MealCategory } from '../context/AppContext';
import { useLanguage, DualText, DualFoodName, FoodSubtitle } from '../services/language_service';
import {
  getLocalHour,
  getTimeGreetingKey,
  formatLocalizedWeekday,
  formatLocalizedDate,
  getIndiaDate,
  getLocalTodayDateString
} from '../utils/date_utils';
import { NavTabId } from './MainNavigation';
import { KaggleFoodItem } from '../types';
import { normalizeDietPreference } from '../utils/diet_preference';
import { checkFoodAllergies } from '../utils/allergy_checker';
import { KAGGLE_PROCESSED_FOOD_DATABASE } from '../services/kaggle_food_pipeline';
import { isMatchingState } from '../utils/state_food_filter';
import { VerifiedFoodImage } from './VerifiedFoodImage';
import NutritionCards from './NutritionCards';
import { Maternal3DArt } from './Maternal3DArt';
import { MaternalFood3DVisual } from './MaternalFood3DVisual';
import {
  PregnancyDonutChart,
  DailyNutritionDonutChart,
  HydrationProgressRing,
  DailyMealCompletionChart,
  WeeklyNutritionBarChart
} from './charts';
import { WeeklyNutritionDetailsView } from './Dashboard/WeeklyNutritionDetailsView';


interface DashboardViewProps {
  onNavigateTab?: (tab: NavTabId) => void;
  onOpenProfile?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigateTab, onOpenProfile }) => {
  const {
    userProfile,
    updateUserProfile,
    globalLocation,
    selectedTrimester,
    selectedDay,
    getSelectedDayNutrition,
    trimesterRdaTargets,
    waterIntakeMl,
    updateWaterIntake,
    toggleMealCompleted,
    openAddToPlanModal,
    setIsProfileModalOpen,
    setActiveTab: contextSetActiveTab,
    loggedMeals,
    currentUser
  } = useAppContext();

  const handleNavigate = onNavigateTab || contextSetActiveTab;
  const handleEditProfile = onOpenProfile || (() => setIsProfileModalOpen(true));
  const { t, currentLanguageCode, isEnglish } = useLanguage();

  // Interactive Weekly Nutrition Details View state
  const [isWeeklyDetailsOpen, setIsWeeklyDetailsOpen] = useState<boolean>(false);
  const [selectedWeekDate, setSelectedWeekDate] = useState<Date>(() => new Date());
  const [selectedWeekDayStr, setSelectedWeekDayStr] = useState<string>(() => getLocalTodayDateString());

  // Time-based polite greeting in selected language
  const greeting = useMemo(() => {
    const hour = getLocalHour();
    const key = getTimeGreetingKey(hour);
    const fallback = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    return t(key, fallback);
  }, [t, currentLanguageCode]);

  // Today's nutrition totals from actual planned/logged meals
  const dayNutrition = getSelectedDayNutrition();
  const targetCalories = trimesterRdaTargets.calories;
  const targetProtein = trimesterRdaTargets.protein;
  const targetCarbs = trimesterRdaTargets.carbs;
  const targetFiber = trimesterRdaTargets.fiber;
  const targetIron = trimesterRdaTargets.iron;
  const targetCalcium = trimesterRdaTargets.calcium;
  const targetWaterMl = trimesterRdaTargets.waterMl || 2500;

  // Percentage calculations
  const calPercent = Math.min(100, Math.round((dayNutrition.calories / targetCalories) * 100));
  const protPercent = Math.min(100, Math.round((dayNutrition.protein / targetProtein) * 100));
  const carbsPercent = Math.min(100, Math.round((dayNutrition.carbs / targetCarbs) * 100));
  const fiberPercent = Math.min(100, Math.round((dayNutrition.fiber / targetFiber) * 100));
  const ironPercent = Math.min(100, Math.round((dayNutrition.iron / targetIron) * 100));
  const calcPercent = Math.min(100, Math.round((dayNutrition.calcium / targetCalcium) * 100));

  // Hydration metrics
  const waterPercent = Math.min(100, Math.round((waterIntakeMl / targetWaterMl) * 100));
  const glassesDrunk = Math.floor(waterIntakeMl / 250);
  const waterLitersDrunk = (waterIntakeMl / 1000).toFixed(1);
  const waterLitersTarget = (targetWaterMl / 1000).toFixed(1);

  // Grouped meals for Today's Meals section
  const breakfastMeals = dayNutrition.mealsByCategory['Breakfast'] || [];
  const lunchMeals = dayNutrition.mealsByCategory['Lunch'] || [];
  const dinnerMeals = dayNutrition.mealsByCategory['Dinner'] || [];
  const snackMeals = [
    ...(dayNutrition.mealsByCategory['Mid-Morning Snack'] || []),
    ...(dayNutrition.mealsByCategory['Evening Snack'] || [])
  ];

  // Curated food recommendations based on profile (location + diet + trimester + allergy check)
  const recommendedFoods = useMemo<KaggleFoodItem[]>(() => {
    const isVeg = normalizeDietPreference(userProfile.dietPreference) === 'vegetarian';
    const userAllergies = userProfile.allergies || [];
    const userState = userProfile.state || globalLocation.state || 'Karnataka';

    return KAGGLE_PROCESSED_FOOD_DATABASE.filter((item) => {
      // 1. Strict State-Based Isolation: ONLY dishes native to user's state
      if (!isMatchingState(item.state, userState)) return false;

      // 2. Must be safe for pregnancy
      if (item.safetyLevel !== 'Safe') return false;

      // 3. Strict diet preference match (Veg: 100% vegetarian; Non-Veg: both veg & non-veg allowed)
      if (isVeg && !item.isVegetarian) return false;

      // 4. Exclude any foods containing user allergens
      if (userAllergies.length > 0) {
        const { hasAllergy } = checkFoodAllergies(item, userAllergies);
        if (hasAllergy) return false;
      }

      return true;
    })
      .slice(0, 4);
  }, [userProfile.dietPreference, userProfile.allergies, userProfile.state, globalLocation.state]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300 max-w-7xl mx-auto">
      {/* ======================================================== */}
      {/* 1. WELCOME HEADER (Natural Maternal Hero Scene)         */}
      {/* ======================================================== */}
      <div className="bg-gradient-to-br from-[#F5F8F6] via-[#EEF5F2] to-[#E5ECE9] border border-[#959D90]/35 rounded-3xl p-5 sm:p-7 text-[#223030] shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative overflow-hidden">
        <div className="space-y-3 max-w-xl relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#2E4A43] text-[#F4F8F6] text-xs font-semibold shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-[#A3C9BE]" />
            <span>
              {t('common.week', 'Week')} {userProfile.weeksPregnant} • {t(selectedTrimester === '1st Trimester' ? 'trimester.1st' : selectedTrimester === '2nd Trimester' ? 'trimester.2nd' : 'trimester.3rd', selectedTrimester)} • {formatLocalizedWeekday(selectedDay, currentLanguageCode, false)}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2F2B]">
            {greeting}, {userProfile.name ? userProfile.name.split(' ')[0] : 'Mother'} 🙏
          </h1>

          <p className="text-xs sm:text-sm text-[#465A54] max-w-lg leading-relaxed">
            {t('dashboard.welcomeSubtitle', 'Here is your nutrition summary for today. Track meals, stay hydrated, and reach your maternal wellness goals.')}
          </p>
        </div>

        {/* PregNutri AI Main Hero Banner (Regional Nutrition, Maternal Health, Government Schemes) */}
        <div className="w-full lg:w-[480px] xl:w-[520px] shrink-0 relative z-10">
          <div className="relative rounded-2xl overflow-hidden border border-[#959D90]/30 shadow-md bg-white group">
            <img
              src="/assets/aistudio/image_d414d922.png"
              alt="PregNutri AI - South Indian Regional Food Nutrition, Maternal Health, and Government Schemes"
              className="w-full h-auto object-cover object-[center_49%] aspect-[2.7/1] max-h-[220px] sm:max-h-[250px] transition-transform duration-500 group-hover:scale-[1.01]"
              loading="eager"
            />
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 1.5 PREGNANCY & WELLNESS OVERVIEW (3D Cards & Progress)  */}
      {/* ======================================================== */}
      <div className="bg-[#EFEFE9] border border-[#959D90]/40 rounded-3xl p-5 sm:p-6 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* Left: Mother & Baby Portrait with Week Progress */}
        <div className="md:col-span-4 flex items-center gap-4 bg-white/80 p-4 rounded-2xl border border-[#959D90]/30 shadow-2xs">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#E8D9CD] p-1 shrink-0 flex items-center justify-center border border-[#BBA58F]/40 shadow-xs overflow-hidden">
            <img
              src="/assets/aistudio/image_e5d39059.png"
              alt="Maternal Journey - Expectant Mother"
              className="w-full h-full object-cover object-center rounded-xl"
              loading="eager"
            />
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider font-extrabold text-[#523D35] block">Maternal Journey</span>
            <span className="text-lg font-black text-[#223030] block">Week {userProfile.weeksPregnant} <span className="text-xs font-normal text-[#959D90]">of 40</span></span>
            <div className="w-28 sm:w-32 bg-[#E8D9CD] h-2 rounded-full overflow-hidden mt-1.5 border border-[#959D90]/30">
              <div
                className="bg-[#523D35] h-full rounded-full transition-all"
                style={{ width: `${Math.min(100, Math.round((userProfile.weeksPregnant / 40) * 100))}%` }}
              />
            </div>
            <span className="text-[10px] text-[#523D35] font-semibold mt-1 block">
              {Math.max(0, 40 - userProfile.weeksPregnant)} weeks to delivery
            </span>
          </div>
        </div>

        {/* Center: Trimester Clinical & Nutritional Highlights */}
        <div className="md:col-span-5 space-y-1.5 px-1 sm:px-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#523D35] text-[#EFEFE9] text-xs font-extrabold">
              {selectedTrimester} Focus
            </span>
            <span className="text-xs font-bold text-[#223030]">ICMR-NIN 2020 Protocol</span>
          </div>
          <p className="text-xs text-[#523D35] leading-relaxed">
            {selectedTrimester === '1st Trimester'
              ? 'Focus on Folate (570 µg), hydration, and iron absorption. Neural tube formation active.'
              : selectedTrimester === '2nd Trimester'
              ? 'Rapid skeletal & organ growth. Target Calcium (1,000 mg), Iron (27 mg), and +350 kcal energy.'
              : 'Maximal fetal weight gain and brain development. Ensure rich protein (78 g), DHA, and fluids.'}
          </p>
        </div>

        {/* Right: Quick Daily Compliance Badges */}
        <div className="md:col-span-3 flex md:flex-col justify-between sm:justify-start gap-2.5">
          <div className="flex-1 bg-white/80 p-2.5 rounded-xl border border-[#959D90]/30 text-xs">
            <span className="text-[10px] font-bold text-[#959D90] uppercase block">Hydration</span>
            <span className="text-sm font-black text-[#223030]">{(waterIntakeMl / 1000).toFixed(1)} / 3.0 L</span>
          </div>
          <div className="flex-1 bg-white/80 p-2.5 rounded-xl border border-[#959D90]/30 text-xs">
            <span className="text-[10px] font-bold text-[#959D90] uppercase block">Logged Meals</span>
            <span className="text-sm font-black text-[#223030]">{dayNutrition.completedMealCount} of {dayNutrition.totalMealCount} eaten</span>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 2. INTERACTIVE MATERNAL & NUTRITION CHARTS                */}
      {/* ======================================================== */}
      <div className="space-y-4">
        {/* Top Charts Row: Pregnancy Donut & Daily Nutrition Donut */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <PregnancyDonutChart
            currentWeek={userProfile.weeksPregnant || 24}
            expectedDueDate={userProfile.dueDate}
          />
          <DailyNutritionDonutChart
            proteinGrams={dayNutrition.protein}
            carbsGrams={dayNutrition.carbs}
            fatGrams={dayNutrition.fat}
            targetCalories={targetCalories}
            targetProteinGrams={targetProtein}
            targetCarbsGrams={targetCarbs}
            targetFatGrams={50}
          />
        </div>

        {/* Middle Charts Row: Hydration Progress Ring & Daily Meal Completion */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <HydrationProgressRing
            currentMl={waterIntakeMl}
            targetMl={targetWaterMl}
            onAddGlass={() => updateWaterIntake(waterIntakeMl + 250)}
          />
          <DailyMealCompletionChart
            loggedMeals={loggedMeals as any || []}
          />
        </div>

        {/* Bottom Chart: Weekly 7-Day Nutrition Summary */}
        <WeeklyNutritionBarChart
          loggedMeals={loggedMeals as any || []}
          targetCalories={targetCalories}
          referenceDate={selectedWeekDate}
          onNavigateWeek={setSelectedWeekDate}
          selectedDateStr={selectedWeekDayStr}
          onSelectDay={(d) => setSelectedWeekDayStr(d)}
          onOpenWeeklyDetails={(d) => {
            setSelectedWeekDayStr(d);
            setIsWeeklyDetailsOpen(true);
            setTimeout(() => {
              document.getElementById('weekly-nutrition-details-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 100);
          }}
          isDetailsOpen={isWeeklyDetailsOpen}
          onToggleDetails={() => setIsWeeklyDetailsOpen((prev) => !prev)}
        />

        {/* Interactive Weekly Details View: 7-Day Inspection Panel */}
        {isWeeklyDetailsOpen && (
          <WeeklyNutritionDetailsView
            referenceDate={selectedWeekDate}
            onNavigateWeek={setSelectedWeekDate}
            selectedDateStr={selectedWeekDayStr}
            onSelectDate={setSelectedWeekDayStr}
            onClose={() => setIsWeeklyDetailsOpen(false)}
            targetCalories={targetCalories}
            targetProtein={targetProtein}
            targetCarbs={targetCarbs}
            targetFat={50}
            targetFibre={targetFiber}
          />
        )}
      </div>

      {/* ======================================================== */}
      {/* 3. QUICK ACCESS (ತ್ವರಿತ ಸೇವೆಗಳು) - Consolidated Features  */}
      {/* ======================================================== */}
      <div className="bg-[#EFEFE9] border border-[#959D90]/40 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#959D90]/30">
          <div>
            <h2 className="text-base sm:text-lg font-black text-[#223030] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#523D35]" />
              <span>{t('dashboard.quickAccess', 'Quick Access')}</span>
            </h2>
            <p className="text-xs text-[#523D35] mt-0.5">
              {t('dashboard.quickAccessSubtitle', 'Essential maternal healthcare services and smart clinical tools')}
            </p>
          </div>
          <span className="self-start sm:self-auto px-3 py-1 rounded-full text-[11px] font-extrabold bg-[#523D35] text-[#EFEFE9] border border-[#BBA58F]/40">
            {t('dashboard.sixDirectServices', '6 Direct Services')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {/* Card 1: Food Database */}
          <button
            type="button"
            onClick={() => handleNavigate('food-database')}
            className="p-4 bg-white hover:bg-[#F9F6F0] border border-[#959D90]/40 hover:border-[#523D35] rounded-2xl transition duration-200 text-left cursor-pointer group shadow-2xs hover:shadow-md flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-3 mb-2.5">
              <div className="w-11 h-11 rounded-2xl bg-[#523D35] text-[#EFEFE9] flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-[#223030] transition shadow-xs">
                <Utensils className="w-5 h-5 text-[#BBA58F]" />
              </div>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#E8D9CD] text-[#523D35] border border-[#BBA58F]/30">
                ICMR-NIN 2020
              </span>
            </div>
            <div>
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-sm font-black text-[#223030] group-hover:text-[#523D35] transition">
                  {t('nav.foodDatabase', 'Food Database')}
                </span>
              </div>
              <p className="text-[11px] text-[#523D35] mt-1 line-clamp-2 leading-relaxed">
                {t('dashboard.cardFoodDatabaseDesc', 'Regional food nutrition, ICMR calorie & nutrient profiles, and trimester safety guides.')}
              </p>
            </div>
            <div className="pt-2.5 mt-2 border-t border-[#959D90]/20 flex items-center justify-between text-[11px] font-bold text-[#523D35] group-hover:text-[#223030]">
              <span>{t('dashboard.exploreFood', 'Explore Food Nutrition')}</span>
              <ChevronRight className="w-4 h-4 text-[#BBA58F] group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Card 2: Meal Plan */}
          <button
            type="button"
            onClick={() => handleNavigate('meal-planner')}
            className="p-4 bg-white hover:bg-[#F9F6F0] border border-[#959D90]/40 hover:border-[#523D35] rounded-2xl transition duration-200 text-left cursor-pointer group shadow-2xs hover:shadow-md flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-3 mb-2.5">
              <div className="w-11 h-11 rounded-2xl bg-[#223030] text-[#EFEFE9] flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-[#523D35] transition shadow-xs">
                <Calendar className="w-5 h-5 text-[#BBA58F]" />
              </div>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                Trimester Menu
              </span>
            </div>
            <div>
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-sm font-black text-[#223030] group-hover:text-[#523D35] transition">
                  {t('nav.mealPlanner', 'Meal Plan')}
                </span>
              </div>
              <p className="text-[11px] text-[#523D35] mt-1 line-clamp-2 leading-relaxed">
                {t('dashboard.cardMealPlanDesc', 'Weekly & daily maternal diet plans tailored for your pregnancy week, trimester, and state diet.')}
              </p>
            </div>
            <div className="pt-2.5 mt-2 border-t border-[#959D90]/20 flex items-center justify-between text-[11px] font-bold text-[#523D35] group-hover:text-[#223030]">
              <span>{t('dashboard.openPlanner', 'Open Meal Planner')}</span>
              <ChevronRight className="w-4 h-4 text-[#BBA58F] group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Card 3: Food Scanner */}
          <button
            type="button"
            onClick={() => handleNavigate('food-scanner')}
            className="p-4 bg-white hover:bg-[#F9F6F0] border border-[#959D90]/40 hover:border-[#523D35] rounded-2xl transition duration-200 text-left cursor-pointer group shadow-2xs hover:shadow-md flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-3 mb-2.5">
              <div className="w-11 h-11 rounded-2xl bg-[#523D35] text-[#EFEFE9] flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-[#223030] transition shadow-xs">
                <Camera className="w-5 h-5 text-[#BBA58F]" />
              </div>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                Camera / Photo
              </span>
            </div>
            <div>
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-sm font-black text-[#223030] group-hover:text-[#523D35] transition">
                  {t('nav.foodScanner', 'Food Scanner')}
                </span>
              </div>
              <p className="text-[11px] text-[#523D35] mt-1 line-clamp-2 leading-relaxed">
                {t('dashboard.cardFoodScannerDesc', 'Instant AI image scanner for your home-cooked meals, thalis, and snacks with nutrition breakdown.')}
              </p>
            </div>
            <div className="pt-2.5 mt-2 border-t border-[#959D90]/20 flex items-center justify-between text-[11px] font-bold text-[#523D35] group-hover:text-[#223030]">
              <span>{t('dashboard.launchScanner', 'Launch Food Scanner')}</span>
              <ChevronRight className="w-4 h-4 text-[#BBA58F] group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Card 4: Clinical Reports */}
          <button
            type="button"
            onClick={() => handleNavigate('reports')}
            className="p-4 bg-white hover:bg-[#F9F6F0] border border-[#959D90]/40 hover:border-[#523D35] rounded-2xl transition duration-200 text-left cursor-pointer group shadow-2xs hover:shadow-md flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-3 mb-2.5">
              <div className="w-11 h-11 rounded-2xl bg-[#223030] text-[#EFEFE9] flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-[#523D35] transition shadow-xs">
                <FileText className="w-5 h-5 text-[#BBA58F]" />
              </div>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-100 text-blue-900 border border-blue-300">
                PDF & Trends
              </span>
            </div>
            <div>
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-sm font-black text-[#223030] group-hover:text-[#523D35] transition">
                  {t('nav.reports', 'Clinical Reports')}
                </span>
              </div>
              <p className="text-[11px] text-[#523D35] mt-1 line-clamp-2 leading-relaxed">
                {t('dashboard.cardReportsDesc', 'Comprehensive weekly maternal nutrition reports, gestational weight gain, and clinical summaries.')}
              </p>
            </div>
            <div className="pt-2.5 mt-2 border-t border-[#959D90]/20 flex items-center justify-between text-[11px] font-bold text-[#523D35] group-hover:text-[#223030]">
              <span>{t('dashboard.viewReports', 'View Clinical Reports')}</span>
              <ChevronRight className="w-4 h-4 text-[#BBA58F] group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Card 5: Government Schemes */}
          <button
            type="button"
            onClick={() => handleNavigate('welfare-schemes')}
            className="p-4 bg-white hover:bg-[#F9F6F0] border border-[#959D90]/40 hover:border-[#523D35] rounded-2xl transition duration-200 text-left cursor-pointer group shadow-2xs hover:shadow-md flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-3 mb-2.5">
              <div className="w-11 h-11 rounded-2xl bg-[#523D35] text-[#EFEFE9] flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-[#223030] transition shadow-xs">
                <Landmark className="w-5 h-5 text-[#BBA58F]" />
              </div>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#E8D9CD] text-[#523D35] border border-[#BBA58F]/30">
                DBT & Welfare
              </span>
            </div>
            <div>
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-sm font-black text-[#223030] group-hover:text-[#523D35] transition">
                  {t('nav.welfareSchemes', 'Government Schemes')}
                </span>
              </div>
              <p className="text-[11px] text-[#523D35] mt-1 line-clamp-2 leading-relaxed">
                {t('dashboard.cardSchemesDesc', 'Official central and state financial compensation schemes, nutrition kits, and institutional delivery cash incentives.')}
              </p>
            </div>
            <div className="pt-2.5 mt-2 border-t border-[#959D90]/20 flex items-center justify-between text-[11px] font-bold text-[#523D35] group-hover:text-[#223030]">
              <span>{t('dashboard.checkSchemes', 'Check Maternal Schemes')}</span>
              <ChevronRight className="w-4 h-4 text-[#BBA58F] group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Card 6: Nearby Hospitals */}
          <button
            type="button"
            onClick={() => handleNavigate('health-facilities')}
            className="p-4 bg-white hover:bg-[#F9F6F0] border border-[#959D90]/40 hover:border-[#523D35] rounded-2xl transition duration-200 text-left cursor-pointer group shadow-2xs hover:shadow-md flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-3 mb-2.5">
              <div className="w-11 h-11 rounded-2xl bg-[#223030] text-[#EFEFE9] flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-[#523D35] transition shadow-xs">
                <MapPin className="w-5 h-5 text-[#BBA58F]" />
              </div>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                24/7 Delivery
              </span>
            </div>
            <div>
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-sm font-black text-[#223030] group-hover:text-[#523D35] transition">
                  {t('nav.healthFacilities', 'Nearby Hospitals')}
                </span>
              </div>
              <p className="text-[11px] text-[#523D35] mt-1 line-clamp-2 leading-relaxed">
                {t('dashboard.cardFacilitiesDesc', 'Emergency PHCs, Taluk hospitals, maternity centres, bed availability, direct phone & map directions.')}
              </p>
            </div>
            <div className="pt-2.5 mt-2 border-t border-[#959D90]/20 flex items-center justify-between text-[11px] font-bold text-[#523D35] group-hover:text-[#223030]">
              <span>{t('dashboard.locateHospitals', 'Locate Hospitals & PHCs')}</span>
              <ChevronRight className="w-4 h-4 text-[#BBA58F] group-hover:translate-x-1 transition-transform" />
            </div>
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 4. RECOMMENDED CLINICAL NUTRITION                         */}
      {/* ======================================================== */}
      <div className="space-y-6">
        {/* Recommended For You */}
        <div className="bg-[#EFEFE9] border border-[#959D90]/40 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#959D90]/30">
            <div>
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-[#523D35]" />
                <h2 className="text-base font-bold text-[#223030]">{t('dashboard.recommendedForYou', 'Recommended For You')}</h2>
              </div>
              <p className="text-[11px] text-[#523D35] mt-0.5">
                {t('dashboard.personalizedFoods', 'Personalized based on your profile:')} {userProfile.dietPreference} • {globalLocation.state || userProfile.state || 'Karnataka'} {t('dashboard.regionalFoods', 'regional foods')} • {selectedTrimester}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleNavigate('food-database')}
              className="px-3.5 py-1.5 rounded-xl bg-[#223030] hover:bg-[#523D35] text-[#EFEFE9] text-xs font-bold flex items-center gap-1.5 transition self-start sm:self-auto cursor-pointer shadow-xs"
            >
              <Database className="w-3.5 h-3.5 text-[#BBA58F]" />
              <span>{t('dashboard.viewFoodDatabase', 'View Food Database')}</span>
              <ChevronRight className="w-3.5 h-3.5 text-[#BBA58F]" />
            </button>
          </div>

          {/* 4 Recommended Food Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recommendedFoods.map((food) => (
              <div
                key={food.id}
                className="bg-white rounded-2xl border border-[#959D90]/30 overflow-hidden flex flex-col justify-between shadow-2xs hover:border-[#523D35] transition"
              >
                {/* Image & Safety Tag */}
                <div className="relative aspect-video w-full bg-[#E8D9CD]">
                  <VerifiedFoodImage
                    src={food.image}
                    alt={food.name}
                    dishName={food.name}
                    isVegetarian={food.isVegetarian}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-emerald-800 text-white text-[10px] font-black shadow-xs flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    <span>{t('filter.safe', 'Safe')}</span>
                  </span>
                  {food.isVegetarian ? (
                    <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-white/95 text-emerald-800 text-[10px] font-bold shadow-xs">
                      🥬 {t('diet.vegetarian', 'Veg')}
                    </span>
                  ) : (
                    <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-white/95 text-amber-900 text-[10px] font-bold shadow-xs">
                      🍗 {t('diet.nonVegetarian', 'Non-Veg')}
                    </span>
                  )}
                </div>

                {/* Details */}
                <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-[#223030] leading-snug line-clamp-1">
                      <DualFoodName foodName={food.name} className="font-black text-[#223030]" />
                    </h3>
                    <div className="text-[10px] text-[#523D35] line-clamp-1">
                      <FoodSubtitle foodName={food.name} regionalName={food.regionalName} />
                    </div>

                    <div className="flex items-center gap-2 mt-2 pt-2 border-t border-[#959D90]/20 text-[11px] font-semibold text-[#523D35]">
                      <span>{food.calories} kcal</span>
                      <span>•</span>
                      <span>{food.protein}g {t('nutrient.protein', 'Protein')}</span>
                      <span>•</span>
                      <span>{food.iron}mg {t('nutrient.iron', 'Iron')}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openAddToPlanModal(food, selectedDay, 'Lunch')}
                    className="w-full py-1.5 px-3 rounded-xl bg-[#E8D9CD] hover:bg-[#523D35] hover:text-white text-[#223030] text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer mt-2"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('recipe.addToMealPlan', 'Add to Meal Plan')}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 5. NUTRITION TRACKING CARDS (Macronutrient & Micronutrient) */}
      {/* ======================================================== */}
      <div className="space-y-3">
        <NutritionCards
          nutritionData={{
            calories: dayNutrition.calories,
            protein: dayNutrition.protein,
            carbs: dayNutrition.carbs,
            fibre: dayNutrition.fiber,
            iron: dayNutrition.iron,
            calcium: dayNutrition.calcium
          }}
          targets={{
            calories: targetCalories,
            protein: targetProtein,
            carbs: targetCarbs,
            fibre: targetFiber,
            iron: targetIron,
            calcium: targetCalcium
          }}
          lang={currentLanguageCode}
        />
      </div>
    </div>
  );
};
