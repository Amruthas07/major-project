import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Utensils,
  Camera,
  CheckCircle2,
  Clock,
  ClockAlert,
  AlertTriangle,
  RotateCcw,
  Plus,
  Settings,
  X,
  ChevronRight,
  Flame,
  Wheat,
  Droplets,
  Scale,
  Sparkles,
  Check,
  Bell,
  BellRing,
  ExternalLink,
  ShieldCheck,
  Apple
} from 'lucide-react';
import {
  ScheduledMealEntry,
  UserMealSchedule,
  DailyMealLog,
  MealSlotType,
  MealStatus,
  UserProfile,
  GlobalLocationState
} from '../../types';
import { useLanguage, DualText } from '../../services/language_service';
import {
  notificationService,
  DEFAULT_MEAL_SCHEDULE,
  MEAL_LABEL_KEYS,
  MealReminderEvent
} from '../../services/notificationService';
import {
  getPersonalizedRecommendations,
  MealSlotRecommendation,
  getUserMealSchedule
} from '../../services/mealRoutingService';
import { getLocalDateString, getLocalTodayDateString } from '../../utils/date_utils';
import { firestoreService, hasRealFirebase } from '../../firebase';
import { MealScheduleModal } from './MealScheduleModal';
import { useAppContext } from '../../context/AppContext';

interface DailyMealListProps {
  userId: string;
  userProfile: UserProfile;
  globalLocation?: GlobalLocationState;
  dateStr?: string; // defaults to today
  onMealsUpdated?: (dailyLog: DailyMealLog) => void;
  onNavigateTab?: (tab: any) => void;
}

export const DailyMealList: React.FC<DailyMealListProps> = ({
  userId,
  userProfile,
  globalLocation,
  dateStr = getLocalTodayDateString(),
  onMealsUpdated,
  onNavigateTab
}) => {
  const { t, currentLanguageCode } = useLanguage();
  const { setActiveTab } = useAppContext();

  const handleNavigateToScanner = () => {
    if (onNavigateTab) {
      onNavigateTab('food-scanner');
    } else if (setActiveTab) {
      setActiveTab('food-scanner');
    }
  };

  // Meal schedule state
  const [schedule, setSchedule] = useState<UserMealSchedule['schedule']>(() => getUserMealSchedule(userId));
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState<boolean>(false);

  // Daily meals list
  const [meals, setMeals] = useState<ScheduledMealEntry[]>([]);

  // Custom snack modal state
  const [isCustomSnackModalOpen, setIsCustomSnackModalOpen] = useState<boolean>(false);
  const [customSnackName, setCustomSnackName] = useState<string>('');
  const [customSnackTime, setCustomSnackTime] = useState<string>('16:00');

  // Active in-app banner for pending reminders
  const [activeAlert, setActiveAlert] = useState<MealReminderEvent | null>(null);

  // Compute strict personalized recommendations based on profile & location
  const recommendations = useMemo(() => {
    return getPersonalizedRecommendations(userProfile, globalLocation);
  }, [userProfile, globalLocation]);

  // Initialize standard 5 meals based on schedule
  const generateDefaultMeals = useCallback((sched: UserMealSchedule['schedule']): ScheduledMealEntry[] => {
    return [
      {
        id: 'slot_breakfast',
        mealType: 'breakfast',
        scheduledTime: sched.breakfast.time || '08:00',
        status: 'upcoming',
        userConfirmed: false
      },
      {
        id: 'slot_midMorningSnack',
        mealType: 'midMorningSnack',
        scheduledTime: sched.midMorningSnack.time || '11:00',
        status: 'upcoming',
        userConfirmed: false
      },
      {
        id: 'slot_lunch',
        mealType: 'lunch',
        scheduledTime: sched.lunch.time || '13:30',
        status: 'upcoming',
        userConfirmed: false
      },
      {
        id: 'slot_eveningSnack',
        mealType: 'eveningSnack',
        scheduledTime: sched.eveningSnack.time || '17:00',
        status: 'upcoming',
        userConfirmed: false
      },
      {
        id: 'slot_dinner',
        mealType: 'dinner',
        scheduledTime: sched.dinner.time || '20:30',
        status: 'upcoming',
        userConfirmed: false
      }
    ];
  }, []);

  // 1. Load user meal schedule from localStorage / Firestore
  useEffect(() => {
    const loadSchedule = async () => {
      let loadedSchedule = getUserMealSchedule(userId);

      if (hasRealFirebase && userId) {
        try {
          const docSnap = await firestoreService.getDoc(`users/${userId}/meal_schedules`, 'default');
          if (docSnap.exists()) {
            const data = docSnap.data();
            if (data?.schedule) {
              loadedSchedule = data.schedule;
            }
          }
        } catch (e) {
          console.warn('[DailyMealList] Firestore schedule load fallback to local:', e);
        }
      }

      setSchedule(loadedSchedule);
    };

    loadSchedule();
  }, [userId]);

  // 2. Load daily meal log for the specified date
  const loadDailyLog = useCallback(async () => {
    const storageKey = `daily_meal_log_${userId}_${dateStr}`;
    let existingMeals: ScheduledMealEntry[] | null = null;

    try {
      const cached = localStorage.getItem(storageKey);
      if (cached) {
        existingMeals = JSON.parse(cached);
      }
    } catch (e) {
      // ignore
    }

    if (hasRealFirebase && userId) {
      try {
        const docId = `${userId}_${dateStr}`;
        const docSnap = await firestoreService.getDoc('daily_meal_logs', docId);
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data?.meals && Array.isArray(data.meals) && data.meals.length > 0) {
            existingMeals = data.meals;
          }
        }
      } catch (e) {
        console.warn('[DailyMealList] Firestore daily log load fallback to local:', e);
      }
    }

    if (existingMeals && existingMeals.length > 0) {
      setMeals(existingMeals);
    } else {
      const defaults = generateDefaultMeals(schedule);
      setMeals(defaults);
    }
  }, [userId, dateStr, schedule, generateDefaultMeals]);

  useEffect(() => {
    loadDailyLog();
  }, [loadDailyLog]);

  // 3. Listen for external meal routing events (when food is scanned in Food Scanner)
  useEffect(() => {
    const handleMealsUpdatedEvent = (event: any) => {
      const updatedUserId = event?.detail?.userId;
      const updatedDate = event?.detail?.date;
      if (!updatedUserId || updatedUserId === userId) {
        if (!updatedDate || updatedDate === dateStr) {
          loadDailyLog();
        }
      }
    };

    window.addEventListener('pregnutri_meals_updated', handleMealsUpdatedEvent);
    return () => {
      window.removeEventListener('pregnutri_meals_updated', handleMealsUpdatedEvent);
    };
  }, [userId, dateStr, loadDailyLog]);

  // 4. Periodic 30s status evaluation for upcoming -> pending transitions & reminders
  useEffect(() => {
    const evaluate = () => {
      if (meals.length === 0) return;
      const { updatedMeals, pendingAlerts } = notificationService.evaluateMealStatuses(userId, meals, dateStr);

      const hasChanged = JSON.stringify(updatedMeals) !== JSON.stringify(meals);
      if (hasChanged) {
        setMeals(updatedMeals);
        persistDailyLog(updatedMeals);
      }

      if (pendingAlerts.length > 0) {
        const latest = pendingAlerts[pendingAlerts.length - 1];
        setActiveAlert(latest);
        notificationService.triggerNotification(latest);
      }
    };

    evaluate();
    const cleanup = notificationService.startScheduler(evaluate);
    return cleanup;
  }, [meals, userId, dateStr]);

  // Save changes to localStorage and Firestore
  const persistDailyLog = useCallback(async (updatedMeals: ScheduledMealEntry[]) => {
    const storageKey = `daily_meal_log_${userId}_${dateStr}`;
    try {
      localStorage.setItem(storageKey, JSON.stringify(updatedMeals));
    } catch (e) {
      // ignore
    }

    // Calculate totals
    let calories = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;
    let fibre = 0;
    let completionCount = 0;

    updatedMeals.forEach((m) => {
      if (m.status === 'completed' && m.nutrition) {
        calories += m.nutrition.calories || 0;
        protein += m.nutrition.protein || 0;
        carbs += m.nutrition.carbs || 0;
        fat += m.nutrition.fat || 0;
        fibre += m.nutrition.fibre || 0;
        completionCount += 1;
      }
    });

    const dailyLog: DailyMealLog = {
      userId,
      date: dateStr,
      meals: updatedMeals,
      dailyTotals: { calories, protein, carbs, fat, fibre },
      completionCount
    };

    if (onMealsUpdated) {
      onMealsUpdated(dailyLog);
    }

    // Save to Firestore
    if (hasRealFirebase && userId) {
      try {
        const docId = `${userId}_${dateStr}`;
        await firestoreService.setDoc('daily_meal_logs', docId, dailyLog);

        // Also sync to calendar_records for complete backwards compatibility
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
              completed: m.status === 'completed',
              photoUrl: m.photoUrl,
              confidenceScore: m.confidenceScore,
              actualTime: m.actualTime,
              status: m.status,
              notes: m.notes
            };
          } else if (m.mealType === 'midMorningSnack') {
            calendarMealsMap.morningSnack = {
              name: m.foodName || 'Mid-Morning Snack',
              calories: m.nutrition?.calories,
              protein: m.nutrition?.protein,
              completed: m.status === 'completed',
              photoUrl: m.photoUrl,
              actualTime: m.actualTime,
              status: m.status
            };
          } else if (m.mealType === 'lunch') {
            calendarMealsMap.lunch = {
              name: m.foodName || 'Lunch',
              calories: m.nutrition?.calories,
              protein: m.nutrition?.protein,
              completed: m.status === 'completed',
              photoUrl: m.photoUrl,
              actualTime: m.actualTime,
              status: m.status
            };
          } else if (m.mealType === 'eveningSnack') {
            calendarMealsMap.eveningSnack = {
              name: m.foodName || 'Evening Snack',
              calories: m.nutrition?.calories,
              protein: m.nutrition?.protein,
              completed: m.status === 'completed',
              photoUrl: m.photoUrl,
              actualTime: m.actualTime,
              status: m.status
            };
          } else if (m.mealType === 'dinner') {
            calendarMealsMap.dinner = {
              name: m.foodName || 'Dinner',
              calories: m.nutrition?.calories,
              protein: m.nutrition?.protein,
              completed: m.status === 'completed',
              photoUrl: m.photoUrl,
              actualTime: m.actualTime,
              status: m.status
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
        console.warn('[DailyMealList] Firestore persist error:', err);
      }
    }
  }, [userId, dateStr, onMealsUpdated]);

  // Quick action: Mark as Eaten
  const handleQuickMarkEaten = (mealId: string) => {
    const updated = meals.map((m) => {
      if (m.id === mealId) {
        const slotKey = m.mealType as MealSlotType;
        const rec = recommendations[slotKey];
        return {
          ...m,
          status: 'completed' as MealStatus,
          userConfirmed: true,
          actualTime: new Date().toISOString(),
          foodName: m.foodName || rec.dishName,
          nutrition: m.nutrition || {
            calories: rec.calories,
            protein: rec.protein,
            carbs: rec.carbs,
            fat: rec.fat || 8,
            fibre: rec.fibre || 5
          }
        };
      }
      return m;
    });

    setMeals(updated);
    persistDailyLog(updated);
    if (activeAlert?.mealId === mealId) setActiveAlert(null);
  };

  // Quick action: Snooze 30 minutes
  const handleSnoozeMeal = (mealId: string) => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 30);
    const newTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const updated = meals.map((m) => {
      if (m.id === mealId) {
        return {
          ...m,
          scheduledTime: newTime,
          status: 'upcoming' as MealStatus
        };
      }
      return m;
    });

    setMeals(updated);
    persistDailyLog(updated);
    if (activeAlert?.mealId === mealId) setActiveAlert(null);
  };

  // Quick action: Skip Meal
  const handleSkipMeal = (mealId: string) => {
    const updated = meals.map((m) => {
      if (m.id === mealId) {
        return {
          ...m,
          status: 'skipped' as MealStatus
        };
      }
      return m;
    });

    setMeals(updated);
    persistDailyLog(updated);
    if (activeAlert?.mealId === mealId) setActiveAlert(null);
  };

  // Quick action: Reset Meal status
  const handleResetMeal = (mealId: string) => {
    const updated = meals.map((m) => {
      if (m.id === mealId) {
        return {
          ...m,
          status: 'upcoming' as MealStatus,
          actualTime: undefined
        };
      }
      return m;
    });

    setMeals(updated);
    persistDailyLog(updated);
  };

  // Add Custom Snack
  const handleAddCustomSnack = () => {
    if (!customSnackName.trim()) return;

    const newSnack: ScheduledMealEntry = {
      id: `custom_snack_${Date.now()}`,
      mealType: 'customSnack',
      customLabel: customSnackName.trim(),
      scheduledTime: customSnackTime || '16:00',
      status: 'upcoming',
      userConfirmed: false
    };

    const updated = [...meals, newSnack];
    setMeals(updated);
    persistDailyLog(updated);
    setCustomSnackName('');
    setIsCustomSnackModalOpen(false);
  };

  const handleDeleteCustomSnack = (mealId: string) => {
    const updated = meals.filter((m) => m.id !== mealId);
    setMeals(updated);
    persistDailyLog(updated);
  };

  // Schedule Modal save handler
  const handleSaveSchedule = async (newSchedule: UserMealSchedule['schedule']) => {
    setSchedule(newSchedule);
    try {
      localStorage.setItem(`meal_schedule_${userId}`, JSON.stringify(newSchedule));
    } catch (e) {
      // ignore
    }

    if (hasRealFirebase && userId) {
      try {
        await firestoreService.setDoc(`users/${userId}/meal_schedules`, 'default', {
          userId,
          schedule: newSchedule,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
          updatedAt: new Date().toISOString()
        });
      } catch (err) {
        console.warn('Failed to save schedule to Firestore:', err);
      }
    }

    // Update scheduled times for existing upcoming slots
    const updated = meals.map((m) => {
      if (m.status === 'upcoming') {
        const slotKey = m.mealType as keyof UserMealSchedule['schedule'];
        if (newSchedule[slotKey]?.time) {
          return {
            ...m,
            scheduledTime: newSchedule[slotKey].time
          };
        }
      }
      return m;
    });

    setMeals(updated);
    persistDailyLog(updated);
    setIsScheduleModalOpen(false);
  };

  // Compute stats
  const dailyTotals = useMemo(() => {
    let calories = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;
    let fibre = 0;
    let completedCount = 0;

    meals.forEach((m) => {
      if (m.status === 'completed' && m.nutrition) {
        calories += m.nutrition.calories || 0;
        protein += m.nutrition.protein || 0;
        carbs += m.nutrition.carbs || 0;
        fat += m.nutrition.fat || 0;
        fibre += m.nutrition.fibre || 0;
        completedCount += 1;
      }
    });

    return {
      calories: Math.round(calories),
      protein: Math.round(protein),
      carbs: Math.round(carbs),
      fat: Math.round(fat),
      fibre: Math.round(fibre),
      completedCount,
      totalCount: meals.length
    };
  }, [meals]);

  const sortedMeals = useMemo(() => {
    const orderMap: Record<string, number> = {
      breakfast: 1,
      midMorningSnack: 2,
      lunch: 3,
      eveningSnack: 4,
      dinner: 5,
      customSnack: 6
    };
    return [...meals].sort((a, b) => {
      const orderA = orderMap[a.mealType] || 99;
      const orderB = orderMap[b.mealType] || 99;
      if (orderA !== orderB) return orderA - orderB;
      return (a.scheduledTime || '').localeCompare(b.scheduledTime || '');
    });
  }, [meals]);

  const coreMeals = useMemo(() => {
    return sortedMeals.filter((m) => m.mealType !== 'customSnack');
  }, [sortedMeals]);

  const customSnacks = useMemo(() => {
    return sortedMeals.filter((m) => m.mealType === 'customSnack');
  }, [sortedMeals]);

  const getStatusBadge = (status: MealStatus) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold shrink-0">
            <CheckCircle2 className="w-3 h-3 text-emerald-700 shrink-0" />
            <span>{t('meal.completed', 'Completed')}</span>
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold shrink-0 animate-pulse">
            <ClockAlert className="w-3 h-3 text-amber-700 shrink-0" />
            <span>{t('meal.pending', 'Pending')}</span>
          </span>
        );
      case 'skipped':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-bold shrink-0">
            <X className="w-3 h-3 text-rose-700 shrink-0" />
            <span>{t('meal.skipped', 'Skipped')}</span>
          </span>
        );
      case 'upcoming':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-300 text-[10px] font-bold shrink-0">
            <Clock className="w-3 h-3 text-gray-500 shrink-0" />
            <span>{t('meal.upcoming', 'Upcoming')}</span>
          </span>
        );
    }
  };

  const renderMealCard = (meal: ScheduledMealEntry, isCustomSnack: boolean = false) => {
    const info = MEAL_LABEL_KEYS[meal.mealType] || { fallback: meal.customLabel || 'Snack', icon: '🍽️' };
    const isCompleted = meal.status === 'completed';
    const isPending = meal.status === 'pending';
    const rec = recommendations[meal.mealType as MealSlotType] || recommendations.breakfast;

    return (
      <div
        key={meal.id}
        className={`bg-white rounded-2xl p-4 border transition duration-200 flex flex-col justify-between space-y-3.5 shadow-2xs hover:shadow-xs ${
          isPending
            ? 'border-amber-400 ring-2 ring-amber-200 bg-amber-50/20'
            : isCompleted
            ? 'border-emerald-300 bg-emerald-50/20'
            : 'border-[#959D90]/35'
        }`}
      >
        {/* Card Header: Slot Icon, Name, Scheduled Time & Status */}
        <div>
          <div className="flex items-start justify-between gap-1.5 pb-2.5 border-b border-[#959D90]/20">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xl shrink-0 p-1 rounded-xl bg-[#FAF8F5] border border-[#959D90]/20 flex items-center justify-center">
                {info.icon}
              </span>
              <div className="min-w-0">
                <h4
                  className="text-xs sm:text-sm font-black text-[#223030] leading-snug truncate"
                  title={meal.customLabel || info.fallback}
                >
                  {meal.customLabel || info.fallback}
                </h4>
                <div className="flex items-center gap-1 text-[10px] text-[#523D35] font-semibold mt-0.5">
                  <Clock className="w-3 h-3 text-[#959D90] shrink-0" />
                  <span className="truncate">{meal.scheduledTime}</span>
                </div>
              </div>
            </div>
            <div className="shrink-0 flex items-center gap-1">
              {getStatusBadge(meal.status)}
              {isCustomSnack && (
                <button
                  type="button"
                  onClick={() => handleDeleteCustomSnack(meal.id)}
                  className="p-1 rounded text-[#959D90] hover:text-rose-600 cursor-pointer"
                  title="Remove snack"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Actual Logged Timestamp Tag */}
          {meal.actualTime && (
            <div className="mt-2 flex items-center gap-1 text-[10px] text-emerald-800 font-bold bg-emerald-50/90 px-2 py-0.5 rounded-md border border-emerald-200/70 w-fit">
              <Check className="w-3 h-3 text-emerald-600 shrink-0" />
              <span>Logged: {new Date(meal.actualTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          )}

          {/* Card Body: Confirmed Scanned Meal OR Personalized Maternal Recommendation */}
          <div className="pt-2.5 space-y-2">
            {isCompleted ? (
              // --------------------------------------------------------
              // CONFIRMED SCANNED MEAL DETAILS
              // --------------------------------------------------------
              <div className="space-y-2 p-2.5 bg-[#FAF8F5] rounded-xl border border-emerald-200/60 min-w-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  {meal.photoUrl ? (
                    <img
                      src={meal.photoUrl}
                      alt={meal.foodName || 'Scanned Meal'}
                      className="w-12 h-12 rounded-lg object-cover border border-[#959D90]/30 shrink-0 shadow-2xs"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-emerald-100/70 border border-emerald-200 text-emerald-800 flex items-center justify-center shrink-0 font-bold text-sm">
                      {info.icon}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <span
                      className="text-xs font-bold text-[#223030] block truncate"
                      title={meal.foodName || 'Confirmed Scanned Meal'}
                    >
                      {meal.foodName || 'Confirmed Scanned Meal'}
                    </span>
                    {meal.confidenceScore !== undefined && (
                      <span className="text-[10px] text-emerald-800 font-bold block truncate">
                        {Math.round(meal.confidenceScore <= 1 ? meal.confidenceScore * 100 : meal.confidenceScore)}% AI Verified
                      </span>
                    )}
                    <span className="text-[10px] text-emerald-700 font-semibold block truncate">
                      ✓ Confirmed &amp; Logged to History
                    </span>
                  </div>
                </div>

                {meal.nutrition && (
                  <div className="pt-1.5 border-t border-[#959D90]/15 grid grid-cols-2 gap-1 text-[10px] text-[#523D35] font-semibold">
                    <span className="truncate">🔥 {meal.nutrition.calories} kcal</span>
                    <span className="truncate">💪 {meal.nutrition.protein}g Prot</span>
                    <span className="truncate">🌾 {meal.nutrition.carbs}g Carb</span>
                    <span className="truncate">🥗 {meal.nutrition.fibre || 0}g Fibre</span>
                  </div>
                )}
              </div>
            ) : (
              // --------------------------------------------------------
              // PERSONALIZED MATERNAL RECOMMENDATION (Strict Regional & Trimester)
              // --------------------------------------------------------
              <div className="space-y-2 p-2.5 bg-[#FAF8F5] rounded-xl border border-[#BBA58F]/30 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#E8D9CD] text-[#523D35]">
                    Recommended
                  </span>
                  <span className="text-[9px] text-[#523D35] font-bold truncate">
                    {rec.clinicalTag}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 min-w-0">
                  {rec.image ? (
                    <img
                      src={rec.image}
                      alt={rec.dishName}
                      className="w-12 h-12 rounded-lg object-cover border border-[#959D90]/30 shrink-0 shadow-2xs"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-[#E8D9CD] flex items-center justify-center shrink-0 text-lg">
                      {info.icon}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-bold text-[#223030] block truncate" title={rec.dishName}>
                      {rec.dishName}
                    </span>
                    {rec.regionalName && rec.regionalName !== rec.dishName && (
                      <span className="text-[10px] text-[#523D35] font-semibold block truncate">
                        {rec.regionalName}
                      </span>
                    )}
                    <span className="text-[10px] text-[#523D35] block truncate font-medium">
                      {rec.portion}
                    </span>
                  </div>
                </div>

                {/* Macro summary */}
                <div className="pt-1.5 border-t border-[#959D90]/15 grid grid-cols-2 gap-1 text-[10px] text-[#523D35] font-semibold">
                  <span className="truncate">🔥 {rec.calories} kcal</span>
                  <span className="truncate">💪 {rec.protein}g Prot</span>
                  <span className="truncate">🌾 {rec.carbs}g Carb</span>
                  <span className="truncate">🥗 {rec.fibre || 4}g Fibre</span>
                </div>

                <p className="text-[10px] text-[#523D35] line-clamp-2 leading-tight italic pt-0.5">
                  "{rec.whyRecommended}"
                </p>
              </div>
            )}

            {meal.notes && (
              <p className="text-[10px] text-[#523D35] italic truncate" title={meal.notes}>
                "{meal.notes}"
              </p>
            )}
          </div>
        </div>

        {/* Action Controls (NO Upload Photo buttons!) */}
        <div className="pt-2.5 border-t border-[#959D90]/20 space-y-1.5">
          {isCompleted ? (
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleNavigateToScanner}
                className="flex-1 py-1.5 px-2.5 rounded-xl bg-[#FAF8F5] hover:bg-[#E8D9CD]/50 border border-[#959D90]/30 text-xs font-bold text-[#523D35] hover:text-[#223030] flex items-center justify-center gap-1.5 transition cursor-pointer"
                title="Scan another food item for this meal in Food Scanner"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Add More via Scanner</span>
              </button>
              <button
                type="button"
                onClick={() => handleResetMeal(meal.id)}
                className="px-2 py-1.5 text-[11px] text-[#959D90] hover:text-[#223030] font-semibold cursor-pointer transition"
                title="Reset meal"
              >
                Reset
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              {/* Scan in Food Scanner shortcut */}
              <button
                type="button"
                onClick={handleNavigateToScanner}
                className="w-full py-1.5 px-3 rounded-xl bg-[#223030] hover:bg-[#523D35] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs active:scale-95"
                title="Open Food Scanner to capture or upload photo"
              >
                <Camera className="w-3.5 h-3.5 text-[#BBA58F]" />
                <span>Scan Food in Scanner</span>
              </button>

              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => handleQuickMarkEaten(meal.id)}
                  className="py-1 px-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border border-emerald-300 text-[10px] font-bold flex items-center justify-center gap-1 transition cursor-pointer active:scale-95 truncate"
                  title="Mark as eaten without photo"
                >
                  <Check className="w-3 h-3 text-emerald-700 shrink-0" />
                  <span className="truncate">Eaten</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSnoozeMeal(meal.id)}
                  className="py-1 px-1.5 rounded-lg bg-[#EFEFE9] hover:bg-[#E8D9CD] text-[#523D35] text-[10px] font-semibold transition cursor-pointer text-center truncate"
                  title="Remind me 30 minutes later"
                >
                  +30m
                </button>

                <button
                  type="button"
                  onClick={() => handleSkipMeal(meal.id)}
                  className="py-1 px-1.5 rounded-lg hover:bg-rose-50 text-rose-700 text-[10px] font-semibold transition cursor-pointer text-center truncate"
                  title="Skip this meal"
                >
                  Skip
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-[#EFEFE9] border border-[#959D90]/40 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
      {/* Header with Title, Schedule settings and completion ratio */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#959D90]/30">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-2xl bg-[#523D35] text-[#EFEFE9] flex items-center justify-center font-bold shadow-xs">
            <Utensils className="w-4 h-4 text-[#BBA58F]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#223030]">
                {t('dashboard.todaysMeals', "Today's Meals & Recommendations")}
              </h2>
              <span className="text-xs font-black px-2 py-0.5 rounded-md bg-[#E8D9CD] text-[#223030]">
                {dailyTotals.completedCount} / {dailyTotals.totalCount} {t('planner.of', 'completed')}
              </span>
            </div>
            <p className="text-[11px] text-[#523D35]">
              Personalized {userProfile.state || globalLocation?.state || 'Karnataka'} clinical recommendations • Capture meals in Food Scanner for instant automatic routing
            </p>
          </div>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={handleNavigateToScanner}
            className="px-3 py-1.5 rounded-xl bg-[#223030] hover:bg-[#523D35] text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
            title="Open Food Scanner"
          >
            <Camera className="w-3.5 h-3.5 text-[#BBA58F]" />
            <span>Food Scanner</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCustomSnackModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#FAF8F5] text-[#223030] text-xs font-bold flex items-center gap-1.5 transition border border-[#959D90]/40 cursor-pointer shadow-2xs"
            title="Add a custom snack or fruit"
          >
            <Plus className="w-3.5 h-3.5 text-[#523D35]" />
            <span>+ Snack</span>
          </button>

          <button
            type="button"
            onClick={() => notificationService.requestPermission()}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#FAF8F5] text-[#223030] text-xs font-semibold flex items-center gap-1.5 transition border border-[#959D90]/40 cursor-pointer shadow-2xs"
            title="Enable browser push notifications"
          >
            <BellRing className="w-3.5 h-3.5 text-amber-700" />
            <span className="hidden sm:inline">Reminders</span>
          </button>

          <button
            type="button"
            onClick={() => setIsScheduleModalOpen(true)}
            className="p-2 rounded-xl bg-white hover:bg-[#FAF8F5] text-[#223030] border border-[#959D90]/40 transition cursor-pointer shadow-2xs"
            title="Configure meal schedule times"
          >
            <Settings className="w-4 h-4 text-[#523D35]" />
          </button>
        </div>
      </div>

      {/* In-App Alert Banner for Pending Meals */}
      {activeAlert && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-start gap-2.5">
            <ClockAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-xs sm:text-sm block">{activeAlert.title}</span>
              <p className="text-[11px] text-amber-900 leading-relaxed">{activeAlert.message}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handleNavigateToScanner}
              className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition flex items-center gap-1 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Scan in Food Scanner</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickMarkEaten(activeAlert.mealId)}
              className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-bold transition cursor-pointer"
            >
              Mark Eaten
            </button>
            <button
              type="button"
              onClick={() => handleSnoozeMeal(activeAlert.mealId)}
              className="px-2.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold transition cursor-pointer"
              title="Snooze 30 minutes"
            >
              +30m
            </button>
            <button
              type="button"
              onClick={() => setActiveAlert(null)}
              className="p-1.5 text-amber-800 hover:text-black cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 5-Part Meal Structure: Breakfast, Mid-Morning Snack, Lunch, Evening Snack, Dinner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4 items-stretch">
        {coreMeals.map((meal) => renderMealCard(meal))}
      </div>

      {/* Additional Custom Snacks (if any logged) */}
      {customSnacks.length > 0 && (
        <div className="pt-3 border-t border-[#959D90]/25 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-[#523D35] uppercase tracking-wider">
              {t('mealSchedule.customSnackTitle', 'Additional Snacks & Healthy Bites')} ({customSnacks.length})
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            {customSnacks.map((snack) => renderMealCard(snack, true))}
          </div>
        </div>
      )}

      {/* Bottom Bar: Guidance on Food Scanner & Add Custom Snack */}
      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-1">
        <div className="flex items-center gap-2 text-xs text-[#523D35]">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            Photos captured in <strong>Food Scanner</strong> are automatically matched to your scheduled meal interval.
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsCustomSnackModalOpen(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white hover:bg-[#FAF8F5] text-[#223030] text-xs font-bold transition border border-[#959D90]/40 cursor-pointer shadow-2xs hover:border-[#523D35] self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-[#523D35]" />
          <span>{t('mealSchedule.addCustomSnack', 'Add Custom Snack')}</span>
          <span className="text-[10px] text-[#523D35] font-normal hidden sm:inline">(Fruits, Nuts, Milk)</span>
        </button>
      </div>

      {/* SCHEDULE TIMES CONFIGURATION MODAL */}
      <MealScheduleModal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        schedule={schedule}
        onSaveSchedule={handleSaveSchedule}
      />

      {/* CUSTOM SNACK CREATOR MODAL */}
      {isCustomSnackModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#959D90]/40 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#959D90]/20">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-[#E8D9CD] text-[#523D35] flex items-center justify-center font-bold">
                  <Apple className="w-4 h-4 text-[#523D35]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#223030]">
                    {t('mealSchedule.customSnackTitle', 'Add Custom Snack')}
                  </h3>
                  <p className="text-xs text-[#523D35]">Log wholesome fruits, dry fruits, buttermilk, or tender coconut</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCustomSnackModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#223030] block mb-1">
                  {t('mealSchedule.customSnackName', 'Snack Name')}
                </label>
                <input
                  type="text"
                  value={customSnackName}
                  onChange={(e) => setCustomSnackName(e.target.value)}
                  placeholder="e.g. Roasted Makhana, Apple Slices, Tender Coconut"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#959D90]/40 focus:border-[#523D35] focus:ring-1 focus:ring-[#523D35] text-sm text-[#223030] bg-[#FAF8F5]"
                  autoFocus
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#223030] block mb-1">
                  {t('mealSchedule.time', 'Time')}
                </label>
                <input
                  type="time"
                  value={customSnackTime}
                  onChange={(e) => setCustomSnackTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#959D90]/40 focus:border-[#523D35] focus:ring-1 focus:ring-[#523D35] text-sm text-[#223030] bg-[#FAF8F5]"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-[#959D90]/20">
              <button
                type="button"
                onClick={() => setIsCustomSnackModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#523D35] hover:bg-slate-100 transition cursor-pointer"
              >
                {t('mealSchedule.cancel', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={handleAddCustomSnack}
                disabled={!customSnackName.trim()}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-[#523D35] hover:bg-[#223030] disabled:bg-slate-300 text-white transition cursor-pointer shadow-xs"
              >
                {t('mealSchedule.add', 'Add Snack')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
