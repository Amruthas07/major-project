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
import {
  PregnancyDonutChart,
  DailyNutritionDonutChart,
  HydrationProgressRing,
  DailyMealCompletionChart,
  WeeklyNutritionBarChart
} from './charts';
import { WeeklyNutritionDetailsView } from './Dashboard/WeeklyNutritionDetailsView';
import { usePregnancyStage } from '../hooks/usePregnancyStage';
import { StageAlertBanner } from './StageAlertBanner';
import { ICMR_NIN_2020_BASE_TARGETS } from '../config/icmr_nin_2020_targets';
import { evaluateFoodSafetyForProfile } from '../utils/food_safety_evaluator';
import { WeightTrackerCard } from './WeightTrackerCard';
import {
  MEAL_CATEGORY_ORDER,
  DEFAULT_USER_TIMEZONE,
  getDateStrInTimeZone,
  getMealWindowState
} from '../utils/meal_schedule_utils';


import { getLocalDateStr, formatLocalizedLocalDate } from '../utils/timezone_date';
import { isVisibleUserMealLog } from '../utils/food_log_migration';

interface DashboardViewProps {
  onNavigateTab?: (tab: NavTabId) => void;
  onOpenProfile?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigateTab, onOpenProfile }) => {
  const {
    userProfile,
    globalLocation,
    selectedTrimester,
    selectedDay,
    trimesterRdaTargets,
    waterIntakeMl,
    updateWaterIntake,
    setIsProfileModalOpen,
    setActiveTab: contextSetActiveTab,
    loggedMeals
  } = useAppContext();

  const handleNavigate = onNavigateTab || contextSetActiveTab;
  const handleEditProfile = onOpenProfile || (() => setIsProfileModalOpen(true));
  const { t, currentLanguageCode } = useLanguage();
  const stage = usePregnancyStage();
  const activeTrimester = stage.trimester || selectedTrimester;
  const stageTargetSpec = ICMR_NIN_2020_BASE_TARGETS[activeTrimester];
  const [heroImgError, setHeroImgError] = useState(false);

  // Interactive Weekly Nutrition Details View state
  const [isWeeklyDetailsOpen, setIsWeeklyDetailsOpen] = useState<boolean>(false);
  const [selectedWeekDate, setSelectedWeekDate] = useState<Date>(() => new Date());
  const [selectedWeekDayStr, setSelectedWeekDayStr] = useState<string>(() => getLocalDateStr(new Date()));

  // Time-based polite greeting in selected language
  const greeting = useMemo(() => {
    const hour = getLocalHour();
    const key = getTimeGreetingKey(hour);
    const fallback = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    return t(key, fallback);
  }, [t, currentLanguageCode]);

  // Real totals from user-confirmed visible Food Log entries for TODAY (Asia/Kolkata local_date)
  const todayLocalStr = getLocalDateStr(new Date());
  const todayVisibleLogs = useMemo(() => {
    return (loggedMeals || []).filter((m) => {
      if (!isVisibleUserMealLog(m as any)) return false;
      const d = m.local_date || m.date || (m.timestamp ? getLocalDateStr(m.timestamp) : '');
      return d === todayLocalStr;
    });
  }, [loggedMeals, todayLocalStr]);

  const todayTotals = useMemo(() => {
    return todayVisibleLogs.reduce(
      (acc, m) => ({
        calories: acc.calories + (Number(m.nutrients?.calories) || 0),
        protein: acc.protein + (Number(m.nutrients?.protein) || 0),
        carbs: acc.carbs + (Number(m.nutrients?.carbohydrates) || 0),
        fat: acc.fat + (Number(m.nutrients?.fat) || 0),
        fiber: acc.fiber + (Number(m.nutrients?.fiber) || 0),
        iron: acc.iron + (Number(m.nutrients?.iron) || 0),
        calcium: acc.calcium + (Number(m.nutrients?.calcium) || 0)
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, iron: 0, calcium: 0 }
    );
  }, [todayVisibleLogs]);

  const targetCalories = trimesterRdaTargets.calories;
  const targetProtein = trimesterRdaTargets.protein;
  const targetCarbs = trimesterRdaTargets.carbs;
  const targetFiber = trimesterRdaTargets.fiber;
  const targetIron = trimesterRdaTargets.iron;
  const targetCalcium = trimesterRdaTargets.calcium;
  const targetWaterMl = trimesterRdaTargets.waterMl || 2500;
  const savedState = userProfile.state || globalLocation.state || 'Karnataka';

  return (
    <div className="space-y-6 pb-24 animate-in fade-in duration-300 max-w-7xl mx-auto">
      {/* ======================================================== */}
      {/* 1. WELCOME HEADER (Full-Width Maternal Hero Scene)       */}
      {/* ======================================================== */}
      <div className="relative overflow-hidden rounded-[24px] bg-[#F2F0DF] border border-[#959D90]/35 shadow-sm flex flex-col md:flex-row md:items-center md:h-[352px] text-[#223030]">
        {/* Mobile: Photo on top (~200px); Desktop: Right-aligned background cover keeping face & belly visible */}
        <div className="relative w-full h-[200px] overflow-hidden shrink-0 md:absolute md:inset-y-0 md:right-0 md:w-[68%] lg:w-[65%] md:h-full bg-gradient-to-br from-[#F2F0DF] via-[#E8DFC8] to-[#D4E0D8]">
          {!heroImgError && (
            <img
              src="/assets/aistudio/_CCDCC782-6B9F-4E90-850A-61C08BC7F7B4__89bd6e92.png"
              alt={
                currentLanguageCode === 'kn'
                  ? 'PregNutri AI - ಗರ್ಭಿಣಿ ತಾಯಿ ಪೌಷ್ಟಿಕಾಂಶ ಪ್ರಯಾಣ'
                  : 'PregNutri AI - Expectant Mother Maternal Nutrition Journey'
              }
              className="w-full h-full object-cover object-[right_center] scale-[1.03] md:scale-100"
              loading="eager"
              onError={() => setHeroImgError(true)}
            />
          )}
        </div>

        {/* Desktop: Soft cream gradient behind text (solid on left, transparent by middle) */}
        <div
          aria-hidden="true"
          className="hidden md:block absolute inset-0 pointer-events-none z-[1] bg-[linear-gradient(to_right,#F2F0DF_0%,#F2F0DF_36%,rgba(242,240,223,0.88)_44%,rgba(242,240,223,0)_56%)]"
        />

        {/* Greeting, badge & description: below photo on mobile; vertically centered within left 45% on desktop */}
        <div className="relative z-10 w-full p-5 sm:p-6 md:p-0 md:pl-8 md:pr-4 md:py-6 md:w-[45%] md:max-w-[45%] flex flex-col justify-center space-y-2.5 md:space-y-3 bg-[#F2F0DF] md:bg-transparent">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#2E4A43] text-[#F4F8F6] text-[11px] sm:text-xs font-semibold shadow-xs w-fit max-w-full">
            <Sparkles className="w-3.5 h-3.5 text-[#A3C9BE] shrink-0" />
            <span className="leading-snug break-words">
              {stage.isPregnancyEnded ? (
                <>
                  {stage.pregnancyStatus === 'delivered'
                    ? t('stage.delivered_badge', 'Delivery Recorded')
                    : t('stage.ended_badge', 'Tracking Ended')}{' '}
                  • {formatLocalizedWeekday(selectedDay, currentLanguageCode, false)}
                </>
              ) : !stage.hasStageData || stage.week === null ? (
                <>
                  {t('stage.missing_badge', 'Set LMP / Due Date')} • {formatLocalizedWeekday(selectedDay, currentLanguageCode, false)}
                </>
              ) : stage.termStatus === 'post_term_urgent' ? (
                <>
                  {stage.gestationalAgeShort} • Please contact your doctor/hospital today
                </>
              ) : stage.termStatus === 'past_due' ? (
                <>
                  {stage.gestationalAgeShort} • {stage.overdueDays} {stage.overdueDays === 1 ? 'day' : 'days'} past due date
                </>
              ) : stage.termStatus === 'due_today' ? (
                <>
                  {stage.gestationalAgeShort} • Due today
                </>
              ) : stage.termStatus === 'full_term' ? (
                <>
                  {stage.gestationalAgeShort} • Full term • {stage.daysToDelivery} {stage.daysToDelivery === 1 ? 'day' : 'days'} to due date
                </>
              ) : (
                <>
                  {stage.gestationalAgeShort} • {t(activeTrimester === '1st Trimester' ? 'trimester.1st' : activeTrimester === '2nd Trimester' ? 'trimester.2nd' : 'trimester.3rd', activeTrimester)} • {formatLocalizedWeekday(selectedDay, currentLanguageCode, false)}
                </>
              )}
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl lg:text-[26px] xl:text-[28px] font-extrabold tracking-tight text-[#1F2F2B] leading-tight break-words">
            {greeting}, {userProfile.name ? userProfile.name.split(' ')[0] : t('common.mother', 'Mother')} 🙏
          </h1>

          <p className="text-xs sm:text-sm text-[#465A54] leading-relaxed break-words">
            {t('dashboard.welcomeSubtitle', 'Here is your nutrition summary for today. Track meals, stay hydrated, and reach your maternal wellness goals.')}
          </p>
        </div>
      </div>

      {/* Stage Alerts: Missing Date Input, Overdue (>40w), Ended/Delivered, or Trimester Change Notice */}
      <StageAlertBanner onOpenProfileModal={handleEditProfile} />

      {/* ======================================================== */}
      {/* 1.1 SUMMARY ROW: TODAY'S CALORIES + FOOD DATABASE LINK    */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-8 bg-[#EFEFE9] border border-[#959D90]/40 rounded-3xl p-5 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-black text-[#223030] flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#523D35]" />
                <span>{t('dashboard.todaysIntakeSummary', "Today's Calories vs Target")}</span>
              </h2>
              <p className="text-[11px] text-[#523D35]">
                {formatLocalizedLocalDate(todayLocalStr, currentLanguageCode)} • {todayVisibleLogs.length} {t('dashboard.loggedMealsCount', 'logged')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleNavigate('food-scanner')}
              className="px-3 py-1.5 rounded-xl bg-[#223030] hover:bg-[#523D35] text-[#EFEFE9] text-xs font-bold cursor-pointer transition flex items-center gap-1 self-start sm:self-auto"
            >
              <Camera className="w-3.5 h-3.5 text-[#BBA58F]" />
              <span>{t('dashboard.logMeal', 'Log / Scan Meal')}</span>
            </button>
          </div>

          {todayVisibleLogs.length === 0 ? (
            <div className="bg-white/90 rounded-2xl border border-[#959D90]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#523D35]">
                {t('foodLog.emptyToday', "You haven't logged anything today. Tap + to add your first meal.")}
              </p>
              <span className="text-xs font-black text-[#223030] shrink-0">
                0 / {targetCalories.toLocaleString()} kcal
              </span>
            </div>
          ) : (
            <div className="bg-white/90 rounded-2xl border border-[#959D90]/30 p-4 space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-2xl font-black text-[#223030]">
                  {Math.round(todayTotals.calories).toLocaleString()}
                  <span className="text-xs font-semibold text-[#523D35] ml-1">
                    / {targetCalories.toLocaleString()} kcal
                  </span>
                </span>
                <span className="text-xs font-bold text-[#523D35]">
                  {Math.min(100, Math.round((todayTotals.calories / Math.max(1, targetCalories)) * 100))}%
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#E8D9CD] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#523D35] rounded-full transition-all"
                  style={{ width: `${Math.min(100, Math.round((todayTotals.calories / Math.max(1, targetCalories)) * 100))}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-[#523D35]">
                <span>{t('nutrient.protein', 'Protein')}: {todayTotals.protein.toFixed(1)} / {targetProtein} g</span>
                <span>{t('nutrient.iron', 'Iron')}: {todayTotals.iron.toFixed(1)} / {targetIron} mg</span>
                <span>{t('nutrient.calcium', 'Calcium')}: {Math.round(todayTotals.calcium)} / {targetCalcium} mg</span>
              </div>
            </div>
          )}
        </section>

        {/* Small Food Database Link Card (No food lists on Dashboard) */}
        <button
          type="button"
          onClick={() => handleNavigate('food-database')}
          className="lg:col-span-4 bg-[#EFEFE9] hover:bg-[#E8D9CD]/60 border border-[#959D90]/40 hover:border-[#523D35] rounded-3xl p-5 shadow-xs text-left flex flex-col justify-between transition cursor-pointer"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-10 h-10 rounded-2xl bg-[#223030] text-[#EFEFE9] flex items-center justify-center shrink-0">
              <Database className="w-5 h-5 text-[#BBA58F]" />
            </div>
            <span className="text-[10px] font-bold text-[#523D35] bg-white px-2 py-0.5 rounded-full border border-[#959D90]/30">
              {savedState}
            </span>
          </div>
          <div className="my-2">
            <h2 className="text-sm font-black text-[#223030]">
              {t('nav.foodDatabase', 'Food Database')}
            </h2>
            <p className="text-[11px] text-[#523D35] mt-1 leading-relaxed">
              {t('dashboard.foodDbSummary', 'Filtered to your saved diet, state, and current trimester.')}
            </p>
          </div>
          <div className="flex items-center justify-between text-xs font-bold text-[#523D35]">
            <span>{t('dashboard.viewFoodDatabase', 'View Food Database')}</span>
            <ChevronRight className="w-4 h-4 text-[#523D35]" />
          </div>
        </button>
      </div>

      {/* ======================================================== */}
      {/* 1.2 PRIORITY 2: THIS WEEK'S WEIGHT CHECK                  */}
      {/* ======================================================== */}
      <WeightTrackerCard compact />

      {/* ======================================================== */}
      {/* 1.5 PRIORITY 3: PREGNANCY WEEK & DUE DATE                 */}
      {/* ======================================================== */}
      <div className="bg-[#EFEFE9] border border-[#959D90]/40 rounded-3xl p-5 sm:p-6 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* Left: Clean Week Progress Indicator (No decorative portrait image) */}
        <div className="md:col-span-4 flex items-center gap-4 bg-white/80 p-4 rounded-2xl border border-[#959D90]/30 shadow-2xs">
          <div className="w-16 h-16 rounded-2xl bg-[#2E4A43] text-[#F4F8F6] shrink-0 flex flex-col items-center justify-center border border-[#BBA58F]/30 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#A3C9BE]">
              {t('common.week', 'Week')}
            </span>
            <span className="text-xl font-black leading-none">
              {stage.hasStageData && stage.week !== null ? stage.week : '—'}
            </span>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider font-extrabold text-[#523D35] block">{t('dashboard.maternalJourney', 'Maternal Journey')}</span>
            {stage.isPregnancyEnded ? (
              <>
                <span className="text-base font-black text-[#223030] block">
                  {stage.pregnancyStatus === 'delivered'
                    ? t('stage.delivered_badge', 'Delivery Recorded')
                    : t('stage.ended_badge', 'Tracking Ended')}
                </span>
                <span className="text-[11px] text-[#523D35] font-semibold mt-1 block">
                  {stage.deliveryDate ? `${stage.deliveryDate}` : t('stage.stopped', 'Pregnancy reminders stopped')}
                </span>
              </>
            ) : !stage.hasStageData || stage.week === null ? (
              <>
                <span className="text-base font-black text-[#223030] block">{t('stage.notSet', 'Dates Needed')}</span>
                <button
                  type="button"
                  onClick={handleEditProfile}
                  className="mt-1.5 text-[11px] font-bold text-[#523D35] underline hover:text-[#223030] cursor-pointer"
                >
                  {t('stage.setDates', 'Enter LMP / Due Date')}
                </button>
              </>
            ) : (
              <>
                <span className="text-lg font-black text-[#223030] block">
                  {stage.gestationalAgeShort || `${t('common.week', 'Week')} ${stage.week}`}
                  {stage.termStatus === 'full_term' && (
                    <span className="ml-2 text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 align-middle">
                      Full term
                    </span>
                  )}
                  {stage.termStatus === 'due_today' && (
                    <span className="ml-2 text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-900 border border-teal-300 align-middle">
                      Due today
                    </span>
                  )}
                </span>
                <div className="w-28 sm:w-32 bg-[#E8D9CD] h-2 rounded-full overflow-hidden mt-1.5 border border-[#959D90]/30">
                  <div
                    className={`h-full rounded-full transition-all ${
                      stage.termStatus === 'post_term_urgent'
                        ? 'bg-rose-600'
                        : stage.termStatus === 'past_due'
                        ? 'bg-[#8C705F]'
                        : 'bg-[#523D35]'
                    }`}
                    style={{ width: `${stage.progressPercent}%` }}
                  />
                </div>
                <span
                  className={`text-[10px] mt-1 block ${
                    stage.termStatus === 'post_term_urgent'
                      ? 'text-rose-700 font-bold'
                      : 'text-[#523D35] font-semibold'
                  }`}
                >
                  {stage.termStatusDetail}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Center: Trimester Clinical & Nutritional Highlights */}
        <div className="md:col-span-5 space-y-1.5 px-1 sm:px-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full bg-[#523D35] text-[#EFEFE9] text-xs font-extrabold">
              {stage.hasStageData && !stage.isPregnancyEnded
                ? `${t(activeTrimester === '1st Trimester' ? 'trimester.1st' : activeTrimester === '2nd Trimester' ? 'trimester.2nd' : 'trimester.3rd', activeTrimester)} ${t('dashboard.focusSuffix', 'Focus')}`
                : t('dashboard.dailyFocus', 'Daily Focus')}
            </span>
          </div>
          <p className="text-xs text-[#523D35] leading-relaxed">
            {stage.isPregnancyEnded
              ? t('stage.reminders_stopped', 'All pregnancy-specific water, meal, and prenatal reminders are now stopped.')
              : !stage.hasStageData
              ? t('stage.missing_desc', 'Enter your LMP, original due date, or doctor-revised due date to calculate your trimester and daily nutrition targets.')
              : stage.termStatus === 'post_term_urgent'
              ? 'Please contact your doctor or hospital today for a check-up.'
              : stage.termStatus === 'past_due'
              ? `${stage.overdueDays} ${stage.overdueDays === 1 ? 'day' : 'days'} past your due date – stay in touch with your doctor.`
              : `${t('dashboard.dailyTargets', 'Daily targets')}: ${targetCalories.toLocaleString()} kcal, ${targetProtein}g ${t('nutrient.protein', 'Protein')}, ${targetCalcium.toLocaleString()} mg ${t('nutrient.calcium', 'Calcium')}, ${targetIron} mg ${t('nutrient.iron', 'Iron')}, ${(targetWaterMl / 1000).toFixed(1)} L.`}
          </p>
        </div>

        {/* Right: Quick Daily Compliance Badges */}
        <div className="md:col-span-3 flex md:flex-col justify-between sm:justify-start gap-2.5">
          <div className="flex-1 bg-white/80 p-2.5 rounded-xl border border-[#959D90]/30 text-xs">
            <span className="text-[10px] font-bold text-[#959D90] uppercase block">{t('dashboard.hydration', 'Hydration')}</span>
            <span className="text-sm font-black text-[#223030]">{(waterIntakeMl / 1000).toFixed(1)} / {(targetWaterMl / 1000).toFixed(1)} L</span>
          </div>
          <div className="flex-1 bg-white/80 p-2.5 rounded-xl border border-[#959D90]/30 text-xs">
            <span className="text-[10px] font-bold text-[#959D90] uppercase block">{t('dashboard.loggedMeals', 'Logged Meals')}</span>
            <span className="text-sm font-black text-[#223030]">{todayVisibleLogs.length} {t('dashboard.loggedTodaySuffix', 'today')}</span>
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
            currentWeek={stage.week}
            gestationalAgeShort={stage.gestationalAgeShort}
            daysToDelivery={stage.daysToDelivery}
            overdueDays={stage.overdueDays}
            termStatus={stage.termStatus}
            termStatusLabel={stage.termStatusLabel}
            termStatusDetail={stage.termStatusDetail}
            expectedDueDate={stage.effectiveDueDate || userProfile.revisedDueDate || userProfile.dueDate}
            isOverdue={stage.isOverdue}
            isPregnancyEnded={stage.isPregnancyEnded}
            pregnancyStatus={stage.pregnancyStatus}
          />
          <DailyNutritionDonutChart
            proteinGrams={Number(todayTotals.protein.toFixed(1))}
            carbsGrams={Number(todayTotals.carbs.toFixed(1))}
            fatGrams={Number(todayTotals.fat.toFixed(1))}
            targetCalories={targetCalories}
            targetProteinGrams={targetProtein}
            targetCarbsGrams={targetCarbs}
            targetFatGrams={trimesterRdaTargets.fat || stageTargetSpec.fat}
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
            targetFat={trimesterRdaTargets.fat || stageTargetSpec.fat}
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
                {userProfile.state || globalLocation.state || 'India'}
              </span>
            </div>
            <div>
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-sm font-black text-[#223030] group-hover:text-[#523D35] transition">
                  {t('nav.foodDatabase', 'Food Database')}
                </span>
              </div>
              <p className="text-[11px] text-[#523D35] mt-1 line-clamp-2 leading-relaxed">
                {t('dashboard.cardFoodDatabaseDesc', 'Regional food nutrition, calorie & nutrient profiles, and trimester safety guides.')}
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
                {t('badge.trimesterMenu', 'Trimester Menu')}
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
                {t('badge.cameraPhoto', 'Camera / Photo')}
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
                {t('badge.pdfTrends', 'PDF & Trends')}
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
                {t('badge.dbtWelfare', 'DBT & Welfare')}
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
                {t('badge.delivery247', '24/7 Delivery')}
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
      {/* 4. NUTRITION TRACKING CARDS (Real Logged Meals Today)     */}
      {/* ======================================================== */}
      <div className="space-y-3">
        <NutritionCards
          nutritionData={{
            calories: Math.round(todayTotals.calories),
            protein: Number(todayTotals.protein.toFixed(1)),
            carbs: Number(todayTotals.carbs.toFixed(1)),
            fibre: Number(todayTotals.fiber.toFixed(1)),
            iron: Number(todayTotals.iron.toFixed(1)),
            calcium: Math.round(todayTotals.calcium)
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
