import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  X,
  Utensils,
  Droplets,
  Scale,
  Activity,
  Heart,
  CheckCircle2,
  ClockAlert,
  Clock,
  Sparkles,
  ArrowLeft,
  CalendarDays,
  FileText,
  AlertCircle
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { useLanguage } from '../../services/language_service';
import { firestoreService, hasRealFirebase } from '../../firebase';
import { getLocalDateString, getLocalTodayDateString, getIntlLocale } from '../../utils/date_utils';
import { calculatePregnancyWeekForDate, getTrimesterFromWeek } from '../../utils/pregnancy_stage';
import { usePregnancyStage } from '../../hooks/usePregnancyStage';
import { DailyCalendarRecord, DayMealItem, LoggedMealRecord } from '../../types';

interface WeeklyNutritionDetailsViewProps {
  referenceDate: Date;
  onNavigateWeek: (newDate: Date) => void;
  selectedDateStr: string;
  onSelectDate: (dateStr: string) => void;
  onClose: () => void;
  targetCalories?: number;
  targetProtein?: number;
  targetCarbs?: number;
  targetFat?: number;
  targetFibre?: number;
}

interface ProcessedDayDetails {
  dateStr: string;
  dayName: string;
  dayNumber: number;
  isToday: boolean;
  isSelected: boolean;
  gestationalWeek?: number;
  trimester?: string;
  // Nutrition totals
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  calorieTarget: number;
  completionPercentage: number;
  // 5 Scheduled Meal categories + custom snacks
  meals: {
    breakfast: ProcessedMealSlot;
    midMorningSnack: ProcessedMealSlot;
    lunch: ProcessedMealSlot;
    eveningSnack: ProcessedMealSlot;
    dinner: ProcessedMealSlot;
    customSnacks: ProcessedMealSlot[];
  };
  totalLoggedMealsCount: number;
  completedMealsCount: number;
  // Other Daily Information
  weightKg?: number;
  previousWeightKg?: number;
  weightDeltaKg?: number;
  waterIntakeMl: number;
  targetWaterMl: number;
  activities: {
    walkingMinutes?: number;
    prenatalYogaMinutes?: number;
    otherActivities?: string;
  };
  appointments: Array<{
    doctorName?: string;
    hospitalClinic?: string;
    time?: string;
    notes?: string;
  }>;
  personalNotes?: string;
  hasAnyRecord: boolean;
}

interface ProcessedMealSlot {
  slotKey: string;
  categoryLabel: string;
  icon: string;
  scheduledTime?: string;
  actualTime?: string;
  foodName?: string;
  portion?: string;
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  fibre?: number;
  status: 'completed' | 'pending' | 'skipped' | 'unrecorded';
  photoUrl?: string;
  confidenceScore?: number;
}

export const WeeklyNutritionDetailsView: React.FC<WeeklyNutritionDetailsViewProps> = ({
  referenceDate,
  onNavigateWeek,
  selectedDateStr,
  onSelectDate,
  onClose,
  targetCalories = 2250,
  targetProtein = 75,
  targetCarbs = 275,
  targetFat = 50,
  targetFibre = 35
}) => {
  const {
    currentUser,
    userProfile,
    loggedMeals,
    dailyWaterLogs,
    weightRecords
  } = useAppContext();

  const { t, currentLanguageCode } = useLanguage();
  const stage = usePregnancyStage(userProfile);
  const userId = currentUser?.id || (currentUser as any)?.uid || 'user_default';
  const todayStr = stage.referenceDate || getLocalTodayDateString();

  // Real Firestore calendar records cache
  const [calendarRecords, setCalendarRecords] = useState<Record<string, DailyCalendarRecord>>({});
  const [dailyMealLogsMap, setDailyMealLogsMap] = useState<Record<string, any[]>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Calculate Sunday to Saturday week days
  const weekDates: Date[] = useMemo(() => {
    const d = new Date(referenceDate);
    const dayOfWeek = d.getDay(); // 0 is Sunday, 6 is Saturday
    const sunday = new Date(d);
    sunday.setDate(d.getDate() - dayOfWeek);
    sunday.setHours(0, 0, 0, 0);

    const days: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(sunday);
      day.setDate(sunday.getDate() + i);
      days.push(day);
    }
    return days;
  }, [referenceDate]);

  // Load actual user records from Firestore & local storage
  const loadUserRecords = useCallback(async () => {
    setIsLoading(true);
    const cMap: Record<string, DailyCalendarRecord> = {};
    const dMap: Record<string, any[]> = {};

    // 1. Load cached calendar records from localStorage
    try {
      const cached = localStorage.getItem(`calendar_records_${userId}`);
      if (cached) {
        Object.assign(cMap, JSON.parse(cached));
      }
    } catch (e) {
      console.warn('Error reading cached calendar records', e);
    }

    // 2. Load cached daily meal logs for the week
    weekDates.forEach((dateObj) => {
      const dStr = getLocalDateString(dateObj);
      try {
        const raw = localStorage.getItem(`daily_meal_log_${userId}_${dStr}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) dMap[dStr] = parsed;
        }
      } catch (e) {}
    });

    // 3. Fetch from real Firestore if available
    if (hasRealFirebase && userId) {
      try {
        const colPath = `users/${userId}/calendar_records`;
        const snap = await firestoreService.getDocs(colPath);
        if (snap && snap.docs && snap.docs.length > 0) {
          snap.docs.forEach((docItem: any) => {
            const data = typeof docItem.data === 'function' ? docItem.data() : docItem;
            const docId = docItem.id || data.date;
            if (docId) {
              cMap[docId] = { ...data, id: docId, date: data.date || docId };
            }
          });
          try {
            localStorage.setItem(`calendar_records_${userId}`, JSON.stringify(cMap));
          } catch (e) {}
        }
      } catch (err) {
        console.warn('[WeeklyDetails] Notice fetching calendar records:', err);
      }

      // Check daily_meal_logs for each date
      for (const dateObj of weekDates) {
        const dStr = getLocalDateString(dateObj);
        try {
          const docSnap = await firestoreService.getDoc('daily_meal_logs', `${userId}_${dStr}`);
          if (docSnap && docSnap.exists()) {
            const data = docSnap.data();
            if (data?.meals && Array.isArray(data.meals)) {
              dMap[dStr] = data.meals;
            }
          }
        } catch (e) {}
      }
    }

    setCalendarRecords(cMap);
    setDailyMealLogsMap(dMap);
    setIsLoading(false);
  }, [userId, weekDates]);

  useEffect(() => {
    loadUserRecords();
  }, [loadUserRecords]);

  // Format week date range title
  const weekRangeLabel = useMemo(() => {
    if (weekDates.length < 7) return '';
    const start = weekDates[0];
    const end = weekDates[6];
    const locale = currentLanguageCode === 'kn' ? 'kn-IN' : currentLanguageCode === 'hi' ? 'hi-IN' : 'en-IN';
    const startFormatted = start.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
    const endFormatted = end.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
    return `${startFormatted} – ${endFormatted}`;
  }, [weekDates, currentLanguageCode]);

  // Process data for all 7 days of the selected week
  const processedWeekDays: ProcessedDayDetails[] = useMemo(() => {
    return weekDates.map((dateObj, idx) => {
      const dateStr = getLocalDateString(dateObj);
      const isToday = dateStr === todayStr;
      const isSelected = dateStr === selectedDateStr;

      // Localized weekday names
      const weekdayKeys = [
        'day.sunday',
        'day.monday',
        'day.tuesday',
        'day.wednesday',
        'day.thursday',
        'day.friday',
        'day.saturday'
      ];
      const dayName = t(weekdayKeys[idx], dateObj.toLocaleDateString(getIntlLocale(currentLanguageCode), { weekday: 'short' }));

      const calRecord = calendarRecords[dateStr] || {};
      const dailyMealEntries = dailyMealLogsMap[dateStr] || [];

      // AppContext logged meals on this date
      const appMealsForDate = loggedMeals.filter((m) => {
        if (m.date) return m.date === dateStr;
        if ((m as any).loggedAt) return (m as any).loggedAt.startsWith(dateStr);
        return false;
      });

      // Gestational week calculation from single source of truth (date-derived; never assume a default week)
      const gestationalWeek =
        calRecord.gestationalWeek && calRecord.gestationalWeek > 0
          ? calRecord.gestationalWeek
          : calculatePregnancyWeekForDate(userProfile, dateStr) ?? undefined;

      const trimesterObj = gestationalWeek ? getTrimesterFromWeek(gestationalWeek) : null;
      const trimester = trimesterObj
        ? trimesterObj === '1st Trimester'
          ? t('trimester.first', '1st Trimester')
          : trimesterObj === '2nd Trimester'
          ? t('trimester.second', '2nd Trimester')
          : t('trimester.third', '3rd Trimester')
        : t('stage.notSet', 'Dates Needed');

      // Initialize standard 5 meal slots
      const defaultSlots: Record<string, ProcessedMealSlot> = {
        breakfast: {
          slotKey: 'breakfast',
          categoryLabel: t('meal.breakfast', 'Breakfast'),
          icon: '🍳',
          scheduledTime: '08:00 AM',
          status: 'unrecorded'
        },
        midMorningSnack: {
          slotKey: 'midMorningSnack',
          categoryLabel: t('meal.midMorning', 'Mid-Morning Snack'),
          icon: '🍎',
          scheduledTime: '11:00 AM',
          status: 'unrecorded'
        },
        lunch: {
          slotKey: 'lunch',
          categoryLabel: t('meal.lunch', 'Lunch'),
          icon: '🍛',
          scheduledTime: '01:30 PM',
          status: 'unrecorded'
        },
        eveningSnack: {
          slotKey: 'eveningSnack',
          categoryLabel: t('meal.eveningSnack', 'Evening Snack'),
          icon: '☕',
          scheduledTime: '05:00 PM',
          status: 'unrecorded'
        },
        dinner: {
          slotKey: 'dinner',
          categoryLabel: t('meal.dinner', 'Dinner'),
          icon: '🍲',
          scheduledTime: '08:30 PM',
          status: 'unrecorded'
        }
      };

      const customSnacks: ProcessedMealSlot[] = [];

      // 1. Overlay from dailyMealEntries (highest fidelity)
      dailyMealEntries.forEach((entry) => {
        const slotKey = entry.mealType;
        if (slotKey === 'customSnack') {
          customSnacks.push({
            slotKey: entry.id || `custom_${Math.random()}`,
            categoryLabel: entry.customLabel || t('meal.snacks', 'Custom Snack'),
            icon: '🍪',
            scheduledTime: entry.scheduledTime,
            actualTime: entry.actualTime ? formatTime(entry.actualTime) : undefined,
            foodName: entry.foodName,
            portion: entry.portion,
            calories: entry.nutrition?.calories,
            protein: entry.nutrition?.protein,
            carbs: entry.nutrition?.carbs,
            fat: entry.nutrition?.fat,
            fibre: entry.nutrition?.fibre,
            status: entry.status || 'completed',
            photoUrl: entry.photoUrl,
            confidenceScore: entry.confidenceScore
          });
        } else if (defaultSlots[slotKey]) {
          defaultSlots[slotKey] = {
            ...defaultSlots[slotKey],
            scheduledTime: entry.scheduledTime || defaultSlots[slotKey].scheduledTime,
            actualTime: entry.actualTime ? formatTime(entry.actualTime) : undefined,
            foodName: entry.foodName || defaultSlots[slotKey].foodName,
            portion: entry.portion || defaultSlots[slotKey].portion,
            calories: entry.nutrition?.calories || defaultSlots[slotKey].calories,
            protein: entry.nutrition?.protein || defaultSlots[slotKey].protein,
            carbs: entry.nutrition?.carbs || defaultSlots[slotKey].carbs,
            fat: entry.nutrition?.fat || defaultSlots[slotKey].fat,
            fibre: entry.nutrition?.fibre || defaultSlots[slotKey].fibre,
            status: entry.status || 'completed',
            photoUrl: entry.photoUrl || defaultSlots[slotKey].photoUrl,
            confidenceScore: entry.confidenceScore || defaultSlots[slotKey].confidenceScore
          };
        }
      });

      // 2. Overlay from calendarRecords
      if (calRecord.meals) {
        const cMeals = calRecord.meals;
        const mapKey = (k: string) => (k === 'morningSnack' ? 'midMorningSnack' : k);
        Object.entries(cMeals).forEach(([slot, item]: [string, any]) => {
          const targetKey = mapKey(slot);
          if (defaultSlots[targetKey] && item && (item.name || item.completed)) {
            if (!defaultSlots[targetKey].foodName) {
              defaultSlots[targetKey].foodName = item.name;
              defaultSlots[targetKey].calories = item.calories;
              defaultSlots[targetKey].protein = item.protein;
              defaultSlots[targetKey].portion = item.portion;
              defaultSlots[targetKey].photoUrl = item.image || item.photoUrl;
              defaultSlots[targetKey].status = item.completed ? 'completed' : 'unrecorded';
              if (item.actualTime) defaultSlots[targetKey].actualTime = formatTime(item.actualTime);
            }
          }
        });
      }

      // 3. Overlay from AppContext loggedMeals
      appMealsForDate.forEach((lm) => {
        const typeStr = (lm.mealType || '').toLowerCase();
        let targetKey = 'lunch';
        if (typeStr.includes('breakfast')) targetKey = 'breakfast';
        else if (typeStr.includes('morning')) targetKey = 'midMorningSnack';
        else if (typeStr.includes('lunch')) targetKey = 'lunch';
        else if (typeStr.includes('evening')) targetKey = 'eveningSnack';
        else if (typeStr.includes('dinner')) targetKey = 'dinner';

        if (defaultSlots[targetKey] && !defaultSlots[targetKey].foodName) {
          defaultSlots[targetKey].foodName = lm.foodNames?.join(', ') || lm.items?.map((i) => i.name).join(', ') || 'Confirmed Meal';
          defaultSlots[targetKey].calories = Math.round(lm.nutrients?.calories || (lm as any).calories || 0);
          defaultSlots[targetKey].protein = Math.round(((lm.nutrients?.protein || (lm as any).protein || 0)) * 10) / 10;
          defaultSlots[targetKey].carbs = Math.round(((lm.nutrients?.carbohydrates || (lm as any).carbs || 0)) * 10) / 10;
          defaultSlots[targetKey].fat = Math.round(((lm.nutrients?.fat || (lm as any).fat || 0)) * 10) / 10;
          defaultSlots[targetKey].fibre = Math.round(((lm.nutrients?.fiber || (lm as any).fibre || 0)) * 10) / 10;
          defaultSlots[targetKey].status = 'completed';
          defaultSlots[targetKey].photoUrl = lm.foodImage;
          if (lm.time) defaultSlots[targetKey].actualTime = lm.time;
          else if (lm.timestamp) defaultSlots[targetKey].actualTime = formatTime(lm.timestamp);
        }
      });

      // Sum nutrition from confirmed/completed meals
      let totalCals = 0;
      let totalProtein = 0;
      let totalCarbs = 0;
      let totalFat = 0;
      let totalFibre = 0;
      let completedCount = 0;
      let loggedCount = 0;

      const allActiveSlots = [...Object.values(defaultSlots), ...customSnacks];
      allActiveSlots.forEach((slot) => {
        if (slot.foodName || slot.status === 'completed') {
          loggedCount++;
          if (slot.status === 'completed') completedCount++;
          totalCals += slot.calories || 0;
          totalProtein += slot.protein || 0;
          totalCarbs += slot.carbs || 0;
          totalFat += slot.fat || 0;
          totalFibre += slot.fibre || 0;
        }
      });

      // Weight & Delta
      let weightKg = calRecord.weightKg;
      const appWeight = weightRecords.find((w) => w.date === dateStr);
      if (weightKg === undefined && appWeight) {
        weightKg = appWeight.weightKg;
      }

      // Compute weight delta relative to previous record
      const sortedWeights = [...weightRecords].sort((a, b) => (a.date > b.date ? 1 : -1));
      let previousWeight: number | undefined;
      for (let i = sortedWeights.length - 1; i >= 0; i--) {
        if (sortedWeights[i].date < dateStr) {
          previousWeight = sortedWeights[i].weightKg;
          break;
        }
      }
      if (previousWeight === undefined && userProfile.prePregnancyWeightKg) {
        previousWeight = userProfile.prePregnancyWeightKg;
      }

      const weightDeltaKg =
        weightKg !== undefined && previousWeight !== undefined
          ? Math.round((weightKg - previousWeight) * 10) / 10
          : calRecord.weightDeltaKg;

      // Hydration
      const appWater = dailyWaterLogs[dateStr] || 0;
      const waterIntakeMl = calRecord.waterIntakeMl !== undefined ? calRecord.waterIntakeMl : appWater;
      const targetWaterMl = userProfile.waterIntakeGoalMl || (userProfile as any).dailyWaterTargetMl || 2500;

      // Appointments
      const appointments = calRecord.appointments ? [...calRecord.appointments] : [];
      if (userProfile.nextDoctorVisit?.date === dateStr && appointments.length === 0) {
        appointments.push({
          doctorName: userProfile.nextDoctorVisit.doctorName || 'Obstetrician & Gynaecologist',
          hospitalClinic: userProfile.nextDoctorVisit.hospitalName || 'Maternity Center',
          time: userProfile.nextDoctorVisit.time || '10:30 AM',
          notes: 'Regular prenatal checkup & fetal growth scan'
        });
      }

      const hasAnyRecord =
        loggedCount > 0 ||
        weightKg !== undefined ||
        waterIntakeMl > 0 ||
        Boolean(calRecord.activities?.walkingMinutes || calRecord.activities?.prenatalYogaMinutes) ||
        appointments.length > 0 ||
        Boolean(calRecord.personalNotes);

      const completionPct = Math.min(100, Math.round((totalCals / targetCalories) * 100));

      return {
        dateStr,
        dayName,
        dayNumber: dateObj.getDate(),
        isToday,
        isSelected,
        gestationalWeek,
        trimester,
        calories: Math.round(totalCals),
        protein: Math.round(totalProtein * 10) / 10,
        carbs: Math.round(totalCarbs * 10) / 10,
        fat: Math.round(totalFat * 10) / 10,
        fibre: Math.round(totalFibre * 10) / 10,
        calorieTarget: targetCalories,
        completionPercentage: completionPct,
        meals: {
          breakfast: defaultSlots.breakfast,
          midMorningSnack: defaultSlots.midMorningSnack,
          lunch: defaultSlots.lunch,
          eveningSnack: defaultSlots.eveningSnack,
          dinner: defaultSlots.dinner,
          customSnacks
        },
        totalLoggedMealsCount: loggedCount,
        completedMealsCount: completedCount,
        weightKg,
        previousWeightKg: previousWeight,
        weightDeltaKg,
        waterIntakeMl,
        targetWaterMl,
        activities: calRecord.activities || {},
        appointments,
        personalNotes: calRecord.personalNotes,
        hasAnyRecord
      };
    });
  }, [
    weekDates,
    todayStr,
    selectedDateStr,
    t,
    calendarRecords,
    dailyMealLogsMap,
    loggedMeals,
    userProfile,
    weightRecords,
    dailyWaterLogs,
    targetCalories
  ]);

  // Active selected day record
  const activeDay = useMemo(() => {
    return (
      processedWeekDays.find((d) => d.dateStr === selectedDateStr) ||
      processedWeekDays.find((d) => d.isToday) ||
      processedWeekDays[0]
    );
  }, [processedWeekDays, selectedDateStr]);

  // Navigate to previous week (-7 days)
  const handlePrevWeek = () => {
    const prev = new Date(referenceDate);
    prev.setDate(prev.getDate() - 7);
    onNavigateWeek(prev);
    // Auto-select Sunday of previous week
    const prevSunday = new Date(prev);
    prevSunday.setDate(prev.getDate() - prev.getDay());
    onSelectDate(getLocalDateString(prevSunday));
  };

  // Navigate to next week (+7 days)
  const handleNextWeek = () => {
    const next = new Date(referenceDate);
    next.setDate(next.getDate() + 7);
    onNavigateWeek(next);
    // Auto-select Sunday of next week
    const nextSunday = new Date(next);
    nextSunday.setDate(next.getDate() - next.getDay());
    onSelectDate(getLocalDateString(nextSunday));
  };

  // Jump back to current week
  const handleJumpToCurrentWeek = () => {
    const now = new Date();
    onNavigateWeek(now);
    onSelectDate(getLocalTodayDateString());
  };

  return (
    <div
      id="weekly-nutrition-details-panel"
      className="bg-[#FAF8F5] border-2 border-teal-600/30 rounded-3xl p-4 sm:p-6 shadow-md space-y-6 transition-all duration-300"
    >
      {/* 1. TOP HEADER & WEEK NAVIGATION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#959D90]/30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-teal-700 text-white flex items-center justify-center font-bold shadow-xs">
            <CalendarDays className="w-5 h-5 text-teal-100" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-black text-[#223030]">
                {t('charts.weeklyNutritionDetails', 'Weekly Nutrition & Daily Records')}
              </h2>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-900 border border-teal-300">
                {weekRangeLabel}
              </span>
            </div>
            <p className="text-xs text-[#523D35] mt-0.5">
              {t(
                'charts.weeklySubtitle',
                'Comprehensive 7-day breakdown of maternal nutrition, meals, hydration, weight, and activities'
              )}
            </p>
          </div>
        </div>

        {/* Action Controls: Previous/Next Week & Return to Dashboard */}
        <div className="flex items-center gap-2 flex-wrap self-start md:self-auto">
          {/* Week Navigation Buttons */}
          <div className="inline-flex items-center bg-white rounded-xl border border-[#959D90]/40 p-1 shadow-2xs">
            <button
              type="button"
              onClick={handlePrevWeek}
              className="p-1.5 hover:bg-[#EFEFE9] rounded-lg text-[#223030] transition cursor-pointer"
              title={t('common.prevWeek', 'Previous Week')}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleJumpToCurrentWeek}
              className="px-2.5 py-1 text-xs font-bold text-[#523D35] hover:text-[#223030] transition cursor-pointer"
              title={t('common.thisWeek', 'Current Week')}
            >
              {t('common.thisWeek', 'This Week')}
            </button>
            <button
              type="button"
              onClick={handleNextWeek}
              className="p-1.5 hover:bg-[#EFEFE9] rounded-lg text-[#223030] transition cursor-pointer"
              title={t('common.nextWeek', 'Next Week')}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Return to Dashboard Button */}
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl bg-[#223030] hover:bg-[#523D35] text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs active:scale-95"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#BBA58F]" />
            <span>{t('common.returnToDashboard', 'Return to Dashboard')}</span>
          </button>
        </div>
      </div>

      {/* 2. INTERACTIVE 7-DAY SELECTOR BAR (Sunday through Saturday) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-bold text-[#523D35] px-1">
          <span>{t('charts.selectDayToInspect', 'Select Day of Week (Sun – Sat):')}</span>
          <span className="text-[11px] text-[#959D90]">
            {activeDay.dayName}, {activeDay.dateStr}
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
          {processedWeekDays.map((day) => {
            const isSel = day.dateStr === activeDay.dateStr;
            const hasMeals = day.totalLoggedMealsCount > 0;
            const targetMet = day.calories >= targetCalories * 0.9;

            return (
              <button
                key={day.dateStr}
                type="button"
                onClick={() => onSelectDate(day.dateStr)}
                className={`p-2 sm:p-3 rounded-2xl border text-center transition flex flex-col items-center justify-between min-h-[74px] sm:min-h-[84px] cursor-pointer shadow-2xs group relative ${
                  isSel
                    ? 'bg-[#223030] text-[#EFEFE9] border-[#223030] ring-2 ring-teal-600 ring-offset-2'
                    : day.isToday
                    ? 'bg-teal-50 border-teal-400 text-teal-900 hover:bg-teal-100'
                    : 'bg-white border-[#959D90]/30 hover:border-[#523D35] text-[#223030] hover:bg-[#FAF8F5]'
                }`}
              >
                {/* Day name (Sun, Mon, Tue...) */}
                <span
                  className={`text-[10px] sm:text-xs font-black uppercase tracking-wider ${
                    isSel ? 'text-[#BBA58F]' : 'text-[#523D35]'
                  }`}
                >
                  {day.dayName}
                </span>

                {/* Day Number */}
                <span className="text-base sm:text-lg font-black my-0.5 leading-none">
                  {day.dayNumber}
                </span>

                {/* Nutrition indicator pill */}
                <div className="w-full flex items-center justify-center">
                  {day.calories > 0 ? (
                    <span
                      className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md truncate max-w-full ${
                        isSel
                          ? 'bg-teal-800 text-white'
                          : targetMet
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {day.calories} kcal
                    </span>
                  ) : (
                    <span
                      className={`text-[9px] font-semibold ${
                        isSel ? 'text-gray-400' : 'text-gray-400'
                      }`}
                    >
                      —
                    </span>
                  )}
                </div>

                {/* Today tiny indicator dot */}
                {day.isToday && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-teal-500 ring-1 ring-white" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. SELECTED DAY METADATA BANNER */}
      <div className="p-3.5 bg-white rounded-2xl border border-[#959D90]/30 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center font-bold">
            <Sparkles className="w-4 h-4 text-teal-700" />
          </div>
          <div>
            <h3 className="text-sm font-black text-[#223030]">
              {activeDay.dayName}, {formatFullDate(activeDay.dateStr, currentLanguageCode)}
            </h3>
            <p className="text-[11px] text-[#523D35]">
              {activeDay.gestationalWeek
                ? `${t('calendar.gestationalWeek', 'Gestational Week')} ${activeDay.gestationalWeek} • ${activeDay.trimester}`
                : t('stage.missing_badge', 'Set LMP / Due Date')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap text-xs">
          <span className="px-2.5 py-1 rounded-xl bg-[#EFEFE9] text-[#223030] font-bold border border-[#959D90]/30">
            {activeDay.completedMealsCount} {t('planner.of', 'of')} 5 {t('calendar.meals', 'Meals Logged')}
          </span>
          <span
            className={`px-2.5 py-1 rounded-xl font-bold border ${
              activeDay.completionPercentage >= 90
                ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                : activeDay.calories > 0
                ? 'bg-amber-100 text-amber-900 border-amber-300'
                : 'bg-gray-100 text-gray-700 border-gray-300'
            }`}
          >
            {activeDay.completionPercentage}% {t('charts.target', 'Target Met')}
          </span>
        </div>
      </div>

      {/* 4. THREE MAIN DETAIL SECTIONS FOR SELECTED DAY */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* SECTION A: DAILY NUTRITION TARGETS & MACROS */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#959D90]/30 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#959D90]/20">
            <h3 className="text-sm font-bold text-[#223030] flex items-center gap-2">
              <Utensils className="w-4 h-4 text-teal-700" />
              <span>{t('macro.nutritionOverview', 'Daily Nutrition & Targets')}</span>
            </h3>
            <span className="text-[11px] font-bold text-[#523D35]">
              {activeDay.calories} / {activeDay.calorieTarget} kcal
            </span>
          </div>

          {/* Calorie Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-[#523D35]">
              <span>{t('nutrient.calories', 'Total Calories')}</span>
              <span>{activeDay.completionPercentage}%</span>
            </div>
            <div className="w-full h-3 bg-[#E8D9CD]/50 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  activeDay.completionPercentage >= 90
                    ? 'bg-emerald-600'
                    : 'bg-teal-600'
                }`}
                style={{ width: `${Math.min(100, activeDay.completionPercentage)}%` }}
              />
            </div>
          </div>

          {/* Macro Breakdown Grid */}
          <div className="grid grid-cols-2 gap-2.5 pt-2">
            {/* Protein */}
            <div className="p-2.5 rounded-xl bg-teal-50/70 border border-teal-200">
              <div className="text-[10px] font-bold text-teal-800 uppercase">
                {t('macro.protein', 'Protein')}
              </div>
              <div className="text-base font-black text-teal-950 mt-0.5">
                {activeDay.protein}g
              </div>
              <div className="text-[10px] text-teal-700/80">
                {t('charts.target', 'Target')}: {targetProtein}g
              </div>
            </div>

            {/* Carbohydrates */}
            <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200">
              <div className="text-[10px] font-bold text-amber-800 uppercase">
                {t('macro.carbohydrates', 'Carbs')}
              </div>
              <div className="text-base font-black text-amber-950 mt-0.5">
                {activeDay.carbs}g
              </div>
              <div className="text-[10px] text-amber-700/80">
                {t('charts.target', 'Target')}: {targetCarbs}g
              </div>
            </div>

            {/* Fat */}
            <div className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-200">
              <div className="text-[10px] font-bold text-rose-800 uppercase">
                {t('macro.fat', 'Fat')}
              </div>
              <div className="text-base font-black text-rose-950 mt-0.5">
                {activeDay.fat}g
              </div>
              <div className="text-[10px] text-rose-700/80">
                {t('charts.target', 'Target')}: {targetFat}g
              </div>
            </div>

            {/* Fibre */}
            <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <div className="text-[10px] font-bold text-emerald-800 uppercase">
                {t('macro.fibre', 'Fibre')}
              </div>
              <div className="text-base font-black text-emerald-950 mt-0.5">
                {activeDay.fibre}g
              </div>
              <div className="text-[10px] text-emerald-700/80">
                {t('charts.target', 'Target')}: {targetFibre}g
              </div>
            </div>
          </div>

          {/* Honest Data Source Notice */}
          <div className="p-2.5 rounded-xl bg-[#FAF8F5] border border-[#959D90]/20 flex items-start gap-2 text-[11px] text-[#523D35]">
            <Heart className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
            <span>
              {t(
                'charts.verifiedActuals',
                'Aggregated strictly from confirmed Food Scanner logs and clinical nutrition records for this specific date.'
              )}
            </span>
          </div>
        </div>

        {/* SECTION B: 5-PART MEALS BREAKDOWN */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-5 border border-[#959D90]/30 shadow-2xs space-y-3.5">
          <div className="flex items-center justify-between pb-2 border-b border-[#959D90]/20">
            <h3 className="text-sm font-bold text-[#223030] flex items-center gap-2">
              <Utensils className="w-4 h-4 text-teal-700" />
              <span>{t('calendar.meals', 'Daily Meals (5 Intervals)')}</span>
            </h3>
            <span className="text-xs font-black text-teal-800">
              {activeDay.completedMealsCount} / 5 {t('meal.completed', 'Completed')}
            </span>
          </div>

          {/* List of 5 Core Scheduled Meal Cards */}
          <div className="space-y-2.5">
            {[
              activeDay.meals.breakfast,
              activeDay.meals.midMorningSnack,
              activeDay.meals.lunch,
              activeDay.meals.eveningSnack,
              activeDay.meals.dinner
            ].map((slot) => {
              const isRecorded = Boolean(slot.foodName);
              const isCompleted = slot.status === 'completed';

              return (
                <div
                  key={slot.slotKey}
                  className={`p-3 rounded-xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isCompleted
                      ? 'bg-[#FAF8F5] border-emerald-300'
                      : isRecorded
                      ? 'bg-amber-50/40 border-amber-300'
                      : 'bg-gray-50/60 border-gray-200'
                  }`}
                >
                  {/* Left: Category Icon, Title, and Scheduled Time */}
                  <div className="flex items-start gap-3 min-w-[180px]">
                    <div className="w-8 h-8 rounded-lg bg-white border border-[#959D90]/30 flex items-center justify-center text-sm shadow-2xs shrink-0">
                      <span>{slot.icon}</span>
                    </div>
                    <div>
                      <div className="text-xs font-black text-[#223030]">
                        {slot.categoryLabel}
                      </div>
                      <div className="text-[10px] text-[#523D35] flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#959D90]" />
                        <span>{t('meal.scheduled', 'Scheduled')}: {slot.scheduledTime}</span>
                      </div>
                    </div>
                  </div>

                  {/* Middle: Food Names & Portions */}
                  <div className="flex-1 text-xs">
                    {isRecorded ? (
                      <div className="space-y-0.5">
                        <div className="font-bold text-[#223030] flex items-center gap-2 flex-wrap">
                          <span>{slot.foodName}</span>
                          {slot.portion && (
                            <span className="text-[10px] font-normal text-[#523D35] px-1.5 py-0.2 rounded bg-white border border-[#959D90]/20">
                              {slot.portion}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#523D35] flex items-center gap-2 flex-wrap">
                          {slot.calories !== undefined && (
                            <span className="font-semibold text-teal-800">{slot.calories} kcal</span>
                          )}
                          {slot.protein !== undefined && (
                            <span>• {slot.protein}g protein</span>
                          )}
                          {slot.carbs !== undefined && (
                            <span>• {slot.carbs}g carbs</span>
                          )}
                          {slot.actualTime && (
                            <span className="text-emerald-700 font-semibold">• {t('calendar.loggedAt', 'Logged')}: {slot.actualTime}</span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400 italic">
                        {t('meal.unrecorded', 'No meal logged for this scheduled interval')}
                      </span>
                    )}
                  </div>

                  {/* Right: Status Badge & Photo Thumbnail */}
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    {slot.photoUrl && (
                      <img
                        src={slot.photoUrl}
                        alt={slot.foodName || 'Meal photo'}
                        className="w-8 h-8 rounded-lg object-cover border border-[#959D90]/30 shadow-2xs"
                      />
                    )}
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold">
                        <CheckCircle2 className="w-3 h-3 text-emerald-700 shrink-0" />
                        <span>{t('meal.completed', 'Completed')}</span>
                      </span>
                    ) : slot.status === 'pending' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                        <ClockAlert className="w-3 h-3 text-amber-700 shrink-0" />
                        <span>{t('meal.pending', 'Pending')}</span>
                      </span>
                    ) : slot.status === 'skipped' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-bold">
                        <span>{t('meal.skipped', 'Skipped')}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200 text-[10px] font-bold">
                        <span>{t('meal.notLogged', 'Not Logged')}</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Custom Snacks if logged on this date */}
            {activeDay.meals.customSnacks.length > 0 && (
              <div className="pt-2 border-t border-[#959D90]/20 space-y-1.5">
                <span className="text-[11px] font-bold text-[#523D35] uppercase tracking-wider block">
                  {t('meal.additionalSnacks', 'Additional Snacks')}
                </span>
                {activeDay.meals.customSnacks.map((snack) => (
                  <div
                    key={snack.slotKey}
                    className="p-2.5 rounded-xl bg-purple-50/50 border border-purple-200 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-base">{snack.icon}</span>
                      <div>
                        <span className="font-bold text-[#223030]">{snack.foodName || snack.categoryLabel}</span>
                        {snack.calories !== undefined && (
                          <span className="text-[10px] text-purple-900 ml-2">({snack.calories} kcal)</span>
                        )}
                      </div>
                    </div>
                    <span className="text-[10px] text-purple-800 font-semibold">
                      {snack.actualTime || t('meal.completed', 'Completed')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Empty state when NO meals were recorded at all */}
          {activeDay.totalLoggedMealsCount === 0 && (
            <div className="p-4 rounded-xl bg-[#FAF8F5] border border-dashed border-[#959D90]/40 text-center space-y-1">
              <Utensils className="w-5 h-5 text-[#BBA58F] mx-auto" />
              <p className="text-xs font-bold text-[#223030]">
                {t('meal.noMealsTitle', 'No Meals Recorded for this Day')}
              </p>
              <p className="text-[11px] text-[#523D35]">
                {t('meal.noMealsDesc', 'Open the Food Scanner at any time during the day to capture and automatically log your meal.')}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 5. SECTION C: OTHER DAILY INFORMATION (Weight, Hydration, Activities, Appointments) */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#959D90]/30 shadow-2xs space-y-3.5">
        <h3 className="text-sm font-bold text-[#223030] pb-2 border-b border-[#959D90]/20 flex items-center gap-2">
          <Activity className="w-4 h-4 text-teal-700" />
          <span>{t('calendar.otherDailyInfo', 'Other Daily Information & Clinical Tracking')}</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* 1. Maternal Weight */}
          <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#959D90]/20 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-[#523D35]">
              <span className="flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-teal-700" />
                <span>{t('calendar.weight', 'Weight')}</span>
              </span>
              {activeDay.weightKg !== undefined && (
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-bold">
                  {t('common.recorded', 'Recorded')}
                </span>
              )}
            </div>

            {activeDay.weightKg !== undefined ? (
              <div>
                <div className="text-lg font-black text-[#223030]">
                  {activeDay.weightKg} kg
                </div>
                {activeDay.weightDeltaKg !== undefined && (
                  <div
                    className={`text-[11px] font-semibold ${
                      activeDay.weightDeltaKg > 0
                        ? 'text-emerald-700'
                        : activeDay.weightDeltaKg < 0
                        ? 'text-rose-700'
                        : 'text-gray-500'
                    }`}
                  >
                    {activeDay.weightDeltaKg > 0 ? `+${activeDay.weightDeltaKg}` : activeDay.weightDeltaKg} kg {t('calendar.fromPrevious', 'from previous')}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-gray-400 italic pt-1">
                {t('calendar.noWeightLogged', 'No weight recorded for this date')}
              </p>
            )}
          </div>

          {/* 2. Hydration */}
          <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#959D90]/20 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-[#523D35]">
              <span className="flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-teal-700" />
                <span>{t('calendar.hydration', 'Hydration')}</span>
              </span>
              <span className="text-[10px] font-bold text-teal-800">
                {Math.round((activeDay.waterIntakeMl / activeDay.targetWaterMl) * 100)}%
              </span>
            </div>

            <div>
              <div className="text-lg font-black text-[#223030]">
                {activeDay.waterIntakeMl} ml
              </div>
              <div className="text-[11px] text-[#523D35]">
                {t('charts.target', 'Target')}: {activeDay.targetWaterMl} ml ({Math.round(activeDay.waterIntakeMl / 250)} / 10 glasses)
              </div>
            </div>

            <div className="w-full h-1.5 bg-teal-100 rounded-full overflow-hidden mt-1">
              <div
                className="h-full bg-teal-600 rounded-full"
                style={{
                  width: `${Math.min(100, (activeDay.waterIntakeMl / activeDay.targetWaterMl) * 100)}%`
                }}
              />
            </div>
          </div>

          {/* 3. Physical Activities */}
          <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#959D90]/20 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-[#523D35]">
              <span className="flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-teal-700" />
                <span>{t('calendar.activities', 'Activities')}</span>
              </span>
            </div>

            {activeDay.activities.walkingMinutes || activeDay.activities.prenatalYogaMinutes || activeDay.activities.otherActivities ? (
              <div className="text-xs space-y-1 pt-0.5">
                {Boolean(activeDay.activities.walkingMinutes) && (
                  <div className="font-bold text-[#223030]">
                    🚶 {activeDay.activities.walkingMinutes} mins walking
                  </div>
                )}
                {Boolean(activeDay.activities.prenatalYogaMinutes) && (
                  <div className="font-bold text-teal-900">
                    🧘 {activeDay.activities.prenatalYogaMinutes} mins prenatal yoga
                  </div>
                )}
                {Boolean(activeDay.activities.otherActivities) && (
                  <div className="text-[11px] text-[#523D35]">
                    {activeDay.activities.otherActivities}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-gray-400 italic pt-1">
                {t('calendar.noActivities', 'No physical activities logged for this date')}
              </p>
            )}
          </div>

          {/* 4. Appointments & Notes */}
          <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#959D90]/20 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-[#523D35]">
              <span className="flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-teal-700" />
                <span>{t('calendar.appointmentsNotes', 'Appointments & Notes')}</span>
              </span>
            </div>

            {activeDay.appointments.length > 0 || activeDay.personalNotes ? (
              <div className="text-xs space-y-1 pt-0.5">
                {activeDay.appointments.map((app, i) => (
                  <div key={i} className="text-[#223030] font-bold line-clamp-1">
                    🩺 {app.doctorName || app.hospitalClinic} ({app.time || 'Checkup'})
                  </div>
                ))}
                {activeDay.personalNotes && (
                  <p className="text-[11px] text-[#523D35] line-clamp-2 italic">
                    "{activeDay.personalNotes}"
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-gray-400 italic pt-1">
                {t('calendar.noAppointments', 'No clinical visits or notes for this date')}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Helper: Format ISO timestamp or time string into clean readable AM/PM
function formatTime(timeVal?: string): string {
  if (!timeVal) return '';
  if (timeVal.includes('AM') || timeVal.includes('PM')) return timeVal;
  try {
    const d = new Date(timeVal);
    if (!isNaN(d.getTime())) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
  } catch (e) {}
  return timeVal;
}

// Helper: Format full date string
function formatFullDate(dateStr: string, langCode: string): string {
  try {
    const d = new Date(dateStr);
    const locale = langCode === 'kn' ? 'kn-IN' : langCode === 'hi' ? 'hi-IN' : 'en-IN';
    return d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
  } catch (e) {
    return dateStr;
  }
}
