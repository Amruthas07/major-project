import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  Clock,
  Utensils,
  Scale,
  Droplets,
  Activity,
  Heart,
  FileText,
  User,
  AlertCircle,
  X,
  Save,
  Check,
  Sparkles,
  CalendarDays,
  Info
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useLanguage, DualText } from '../services/language_service';
import { firestoreService, hasRealFirebase } from '../firebase';
import { getLocalDateString, getLocalTodayDateString, getUserTimeZone } from '../utils/date_utils';
import { DailyCalendarRecord, DayMealItem, WeightRecord } from '../types';
import { usePregnancyStage } from '../hooks/usePregnancyStage';
import { calculatePregnancyWeekForDate, getTrimesterFromWeek } from '../utils/pregnancy_stage';

interface MaternalHealthCalendarProps {
  className?: string;
}

export const MaternalHealthCalendar: React.FC<MaternalHealthCalendarProps> = ({ className = '' }) => {
  const {
    currentUser,
    userProfile,
    loggedMeals,
    dailyWaterLogs,
    weightRecords,
    selectedTrimester,
    addWeightRecord,
    addLoggedMeal
  } = useAppContext();

  const stage = usePregnancyStage();
  const { t, currentLanguageCode, isEnglish } = useLanguage();
  const todayStr = useMemo(() => getLocalTodayDateString(), []);

  // View state: Year and Month (0-11)
  const [viewDate, setViewDate] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  // Firestore & local calendar records store
  const [calendarRecords, setCalendarRecords] = useState<Record<string, DailyCalendarRecord>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  // CRUD Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [modalTab, setModalTab] = useState<'meals' | 'vitals' | 'activity' | 'notes'>('meals');
  const [editForm, setEditForm] = useState<Partial<DailyCalendarRecord>>({});
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<boolean>(false);

  const userId = currentUser?.id || (currentUser as any)?.uid || 'guest_user';

  // Fetch actual historical calendar records from Firestore
  const loadCalendarRecords = useCallback(async () => {
    setIsLoading(true);
    const recordsMap: Record<string, DailyCalendarRecord> = {};

    // 1. Load cached records from localStorage
    try {
      const cached = localStorage.getItem(`calendar_records_${userId}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        Object.assign(recordsMap, parsed);
      }
    } catch (e) {
      console.warn('Error reading cached calendar records', e);
    }

    // 2. Fetch from real Firestore if available and user is authenticated
    if (hasRealFirebase && currentUser?.id) {
      try {
        const colPath = `users/${currentUser.id}/calendar_records`;
        const snap = await firestoreService.getDocs(colPath);
        if (snap && snap.docs && snap.docs.length > 0) {
          snap.docs.forEach((d: any) => {
            const data = typeof d.data === 'function' ? d.data() : d;
            const docId = d.id || data.date;
            if (docId) {
              recordsMap[docId] = {
                ...data,
                id: docId,
                date: data.date || docId
              };
            }
          });
          // Update cache
          try {
            localStorage.setItem(`calendar_records_${userId}`, JSON.stringify(recordsMap));
          } catch (e) {}
        }
      } catch (err) {
        console.warn('[Calendar] Notice fetching Firestore calendar records:', err);
      }
    }

    setCalendarRecords(recordsMap);
    setIsLoading(false);
  }, [currentUser?.id, userId]);

  useEffect(() => {
    loadCalendarRecords();
  }, [loadCalendarRecords]);

  // Aggregate current date details merging Firestore record, AppContext loggedMeals, water, weight, appointments
  const activeDayRecord = useMemo(() => {
    const directRecord = calendarRecords[selectedDate] || {};

    // Merge AppContext logged meals on this date
    const mealsForDate = loggedMeals.filter((m) => m.date === selectedDate);
    const mergedMeals: Record<string, DayMealItem> = {
      breakfast: directRecord.meals?.breakfast || { name: '', completed: false },
      morningSnack: directRecord.meals?.morningSnack || { name: '', completed: false },
      lunch: directRecord.meals?.lunch || { name: '', completed: false },
      eveningSnack: directRecord.meals?.eveningSnack || { name: '', completed: false },
      dinner: directRecord.meals?.dinner || { name: '', completed: false }
    };

    mealsForDate.forEach((m) => {
      const typeKey =
        m.mealType === 'Breakfast'
          ? 'breakfast'
          : m.mealType === 'Morning Snack'
          ? 'morningSnack'
          : m.mealType === 'Lunch'
          ? 'lunch'
          : m.mealType === 'Evening Snack'
          ? 'eveningSnack'
          : m.mealType === 'Dinner'
          ? 'dinner'
          : null;

      if (typeKey && (!mergedMeals[typeKey] || !mergedMeals[typeKey].name)) {
        mergedMeals[typeKey] = {
          name: m.foodNames?.join(', ') || m.items?.map((it) => it.name).join(', ') || 'Custom Meal',
          calories: Math.round(m.nutrients?.calories || 0),
          protein: Math.round((m.nutrients?.protein || 0) * 10) / 10,
          completed: true,
          image: m.foodImage
        };
      }
    });

    // Merge Daily Meal Log (with AI Vision photo, confidence score, and timestamps)
    try {
      const dailyLogRaw = localStorage.getItem(`daily_meal_log_${userId}_${selectedDate}`);
      if (dailyLogRaw) {
        const parsedLog = JSON.parse(dailyLogRaw);
        if (Array.isArray(parsedLog)) {
          parsedLog.forEach((entry: any) => {
            const slotKey = entry.mealType === 'midMorningSnack' ? 'morningSnack' : entry.mealType;
            if (slotKey && (entry.status === 'completed' || entry.foodName)) {
              mergedMeals[slotKey] = {
                name: entry.foodName || mergedMeals[slotKey]?.name || 'Meal Plate',
                calories: entry.nutrition?.calories || mergedMeals[slotKey]?.calories,
                protein: entry.nutrition?.protein || mergedMeals[slotKey]?.protein,
                carbs: entry.nutrition?.carbs,
                fat: entry.nutrition?.fat,
                fibre: entry.nutrition?.fibre,
                completed: entry.status === 'completed',
                photoUrl: entry.photoUrl,
                confidenceScore: entry.confidenceScore,
                actualTime: entry.actualTime,
                status: entry.status,
                notes: entry.notes || mergedMeals[slotKey]?.notes
              };
            }
          });
        }
      }
    } catch (e) {
      // ignore
    }

    // Merge Water
    const appWater = dailyWaterLogs[selectedDate] || 0;
    const finalWater = directRecord.waterIntakeMl !== undefined ? directRecord.waterIntakeMl : appWater;

    // Merge Weight & compute delta
    let recordedWeight = directRecord.weightKg;
    const appWeightEntry = weightRecords.find((w) => w.date === selectedDate);
    if (recordedWeight === undefined && appWeightEntry) {
      recordedWeight = appWeightEntry.weightKg;
    }

    // Find previous weight record prior to this date for delta computation
    const sortedWeights = [...weightRecords].sort((a, b) => (a.date > b.date ? 1 : -1));
    let previousWeight: number | undefined;
    for (let i = sortedWeights.length - 1; i >= 0; i--) {
      if (sortedWeights[i].date < selectedDate) {
        previousWeight = sortedWeights[i].weightKg;
        break;
      }
    }
    if (previousWeight === undefined && userProfile.prePregnancyWeightKg) {
      previousWeight = userProfile.prePregnancyWeightKg;
    }

    const weightDeltaKg =
      recordedWeight !== undefined && previousWeight !== undefined
        ? Math.round((recordedWeight - previousWeight) * 10) / 10
        : directRecord.weightDeltaKg !== undefined
        ? directRecord.weightDeltaKg
        : undefined;

    // Calculate Gestational Week on Selected Date from canonical date-based stage logic
    const computedWeek =
      directRecord.gestationalWeek && directRecord.gestationalWeek > 0
        ? directRecord.gestationalWeek
        : calculatePregnancyWeekForDate(userProfile, selectedDate);
    const gestationalWeek = computedWeek ?? 0;
    const trimester = computedWeek
      ? getTrimesterFromWeek(computedWeek)
      : (directRecord.trimester || '');

    // Doctor appointment check
    const appointments = directRecord.appointments || [];
    if (
      userProfile.nextDoctorVisit?.date === selectedDate &&
      appointments.length === 0
    ) {
      appointments.push({
        doctorName: userProfile.nextDoctorVisit.doctorName || 'Obstetrician',
        hospitalClinic: userProfile.nextDoctorVisit.hospitalName || 'Maternity Center',
        time: userProfile.nextDoctorVisit.time || '10:30 AM',
        notes: 'Regular prenatal checkup & scan'
      });
    }

    return {
      userId,
      date: selectedDate,
      weightKg: recordedWeight,
      previousWeightKg: previousWeight,
      weightDeltaKg,
      waterIntakeMl: finalWater,
      meals: mergedMeals,
      activities: directRecord.activities || {},
      appointments,
      personalNotes: directRecord.personalNotes || '',
      gestationalWeek,
      trimester
    };
  }, [calendarRecords, selectedDate, loggedMeals, dailyWaterLogs, weightRecords, userProfile, todayStr, userId]);

  // Calendar Grid Generation
  const calendarDays = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();

    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 (Sun) to 6 (Sat)
    const totalDaysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const days: {
      dateStr: string;
      dayNumber: number;
      isCurrentMonth: boolean;
      isToday: boolean;
      isSelected: boolean;
      hasMeals: boolean;
      hasWater: boolean;
      hasWeight: boolean;
      hasActivity: boolean;
      hasAppointment: boolean;
      hasNotes: boolean;
    }[] = [];

    // Previous month padding days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const dNum = prevMonthDays - i;
      const prevDate = new Date(year, month - 1, dNum);
      const dStr = getLocalDateString(prevDate);
      const rec = calendarRecords[dStr];
      const hasMeal = (loggedMeals.some((m) => m.date === dStr)) || Boolean(rec?.meals && (Object.values(rec.meals) as (DayMealItem | undefined)[]).some((m) => Boolean(m?.name)));
      const hasW = (dailyWaterLogs[dStr] || 0) > 0 || (rec?.waterIntakeMl || 0) > 0;
      const hasWt = weightRecords.some((w) => w.date === dStr) || rec?.weightKg !== undefined;
      const hasAct = Boolean(rec?.activities && ((rec.activities.walkingMinutes || 0) > 0 || (rec.activities.prenatalYogaMinutes || 0) > 0));
      const hasApp = Boolean((rec?.appointments && rec.appointments.length > 0) || userProfile.nextDoctorVisit?.date === dStr);

      days.push({
        dateStr: dStr,
        dayNumber: dNum,
        isCurrentMonth: false,
        isToday: dStr === todayStr,
        isSelected: dStr === selectedDate,
        hasMeals: hasMeal,
        hasWater: hasW,
        hasWeight: hasWt,
        hasActivity: hasAct,
        hasAppointment: hasApp,
        hasNotes: Boolean(rec?.personalNotes)
      });
    }

    // Current month days
    for (let day = 1; day <= totalDaysInMonth; day++) {
      const currDate = new Date(year, month, day);
      const dStr = getLocalDateString(currDate);
      const rec = calendarRecords[dStr];
      const hasMeal = (loggedMeals.some((m) => m.date === dStr)) || Boolean(rec?.meals && (Object.values(rec.meals) as (DayMealItem | undefined)[]).some((m) => Boolean(m?.name)));
      const hasW = (dailyWaterLogs[dStr] || 0) > 0 || (rec?.waterIntakeMl || 0) > 0;
      const hasWt = weightRecords.some((w) => w.date === dStr) || rec?.weightKg !== undefined;
      const hasAct = Boolean(rec?.activities && ((rec.activities.walkingMinutes || 0) > 0 || (rec.activities.prenatalYogaMinutes || 0) > 0));
      const hasApp = Boolean((rec?.appointments && rec.appointments.length > 0) || userProfile.nextDoctorVisit?.date === dStr);

      days.push({
        dateStr: dStr,
        dayNumber: day,
        isCurrentMonth: true,
        isToday: dStr === todayStr,
        isSelected: dStr === selectedDate,
        hasMeals: hasMeal,
        hasWater: hasW,
        hasWeight: hasWt,
        hasActivity: hasAct,
        hasAppointment: hasApp,
        hasNotes: Boolean(rec?.personalNotes)
      });
    }

    // Next month padding days to complete 35 or 42 grid cells
    const remaining = (7 - (days.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      const nextDate = new Date(year, month + 1, i);
      const dStr = getLocalDateString(nextDate);
      const rec = calendarRecords[dStr];
      const hasMeal = (loggedMeals.some((m) => m.date === dStr)) || Boolean(rec?.meals && (Object.values(rec.meals) as (DayMealItem | undefined)[]).some((m) => Boolean(m?.name)));
      const hasW = (dailyWaterLogs[dStr] || 0) > 0 || (rec?.waterIntakeMl || 0) > 0;
      const hasWt = weightRecords.some((w) => w.date === dStr) || rec?.weightKg !== undefined;
      const hasAct = Boolean(rec?.activities && ((rec.activities.walkingMinutes || 0) > 0 || (rec.activities.prenatalYogaMinutes || 0) > 0));
      const hasApp = Boolean((rec?.appointments && rec.appointments.length > 0) || userProfile.nextDoctorVisit?.date === dStr);

      days.push({
        dateStr: dStr,
        dayNumber: i,
        isCurrentMonth: false,
        isToday: dStr === todayStr,
        isSelected: dStr === selectedDate,
        hasMeals: hasMeal,
        hasWater: hasW,
        hasWeight: hasWt,
        hasActivity: hasAct,
        hasAppointment: hasApp,
        hasNotes: Boolean(rec?.personalNotes)
      });
    }

    return days;
  }, [viewDate, selectedDate, todayStr, calendarRecords, loggedMeals, dailyWaterLogs, weightRecords, userProfile]);

  // Month navigation handlers
  const handlePrevMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleJumpToToday = () => {
    const now = new Date();
    setViewDate(now);
    setSelectedDate(todayStr);
  };

  // Open Edit Modal with current day data
  const handleOpenEditModal = () => {
    setEditForm({
      date: selectedDate,
      weightKg: activeDayRecord.weightKg || undefined,
      waterIntakeMl: activeDayRecord.waterIntakeMl || 0,
      meals: JSON.parse(JSON.stringify(activeDayRecord.meals || {})),
      activities: JSON.parse(JSON.stringify(activeDayRecord.activities || {})),
      appointments: JSON.parse(JSON.stringify(activeDayRecord.appointments || [])),
      personalNotes: activeDayRecord.personalNotes || '',
      gestationalWeek: activeDayRecord.gestationalWeek,
      trimester: activeDayRecord.trimester
    });
    setModalTab('meals');
    setIsModalOpen(true);
  };

  // Save record to Firestore and local state
  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const recordToSave: DailyCalendarRecord = {
        userId,
        date: selectedDate,
        weightKg: editForm.weightKg ? Number(editForm.weightKg) : undefined,
        weightDeltaKg: activeDayRecord.weightDeltaKg,
        waterIntakeMl: editForm.waterIntakeMl ? Number(editForm.waterIntakeMl) : 0,
        meals: editForm.meals || {},
        activities: editForm.activities || {},
        appointments: editForm.appointments || [],
        personalNotes: editForm.personalNotes?.trim() || '',
        gestationalWeek: activeDayRecord.gestationalWeek,
        trimester: activeDayRecord.trimester,
        updatedAt: new Date().toISOString()
      };

      // 1. Update React state immediately
      const updatedMap = {
        ...calendarRecords,
        [selectedDate]: recordToSave
      };
      setCalendarRecords(updatedMap);

      // 2. Persist to localStorage cache
      try {
        localStorage.setItem(`calendar_records_${userId}`, JSON.stringify(updatedMap));
      } catch (err) {}

      // 3. Save to Real Firestore
      if (hasRealFirebase && currentUser?.id) {
        const docPath = `users/${currentUser.id}/calendar_records`;
        await firestoreService.setDoc(docPath, selectedDate, recordToSave);
      }

      // Also if weight was entered, sync with weightRecords in AppContext
      if (editForm.weightKg && addWeightRecord) {
        addWeightRecord({
          week: activeDayRecord.gestationalWeek > 0 ? activeDayRecord.gestationalWeek : (stage.week || 0),
          weightKg: Number(editForm.weightKg),
          date: selectedDate,
          bmi: 22.5,
          notes: editForm.personalNotes || 'Entered via My Calendar'
        });
      }

      setFeedbackNotice('Record saved successfully!');
      setTimeout(() => setFeedbackNotice(null), 3500);
      setIsModalOpen(false);
    } catch (err: any) {
      console.error('[Calendar Save Error]', err);
      setFeedbackNotice('Failed to save record. Saved locally.');
      setTimeout(() => setFeedbackNotice(null), 3500);
    } finally {
      setIsSaving(false);
    }
  };

  // Delete Record Handler
  const handleDeleteRecord = async () => {
    setIsSaving(true);
    try {
      // 1. Remove from local state
      const updatedMap = { ...calendarRecords };
      delete updatedMap[selectedDate];
      setCalendarRecords(updatedMap);

      try {
        localStorage.setItem(`calendar_records_${userId}`, JSON.stringify(updatedMap));
      } catch (err) {}

      // 2. Delete from Real Firestore
      if (hasRealFirebase && currentUser?.id) {
        const docPath = `users/${currentUser.id}/calendar_records`;
        await firestoreService.deleteDoc(docPath, selectedDate);
      }

      setFeedbackNotice('Record deleted successfully.');
      setTimeout(() => setFeedbackNotice(null), 3500);
      setShowDeleteConfirm(false);
    } catch (err) {
      console.error('[Calendar Delete Error]', err);
      setFeedbackNotice('Error deleting record from server.');
      setTimeout(() => setFeedbackNotice(null), 3500);
    } finally {
      setIsSaving(false);
    }
  };

  // Localized Month & Year header
  const monthName = useMemo(() => {
    try {
      const locale = currentLanguageCode === 'kn' ? 'kn-IN' : currentLanguageCode === 'hi' ? 'hi-IN' : currentLanguageCode === 'ta' ? 'ta-IN' : currentLanguageCode === 'te' ? 'te-IN' : currentLanguageCode === 'ml' ? 'ml-IN' : 'en-IN';
      return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(viewDate);
    } catch (e) {
      return viewDate.toLocaleString('default', { month: 'long', year: 'numeric' });
    }
  }, [viewDate, currentLanguageCode]);

  // Formatted Selected Date String for Header
  const formattedSelectedDate = useMemo(() => {
    try {
      const parts = selectedDate.split('-');
      const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      const locale = currentLanguageCode === 'kn' ? 'kn-IN' : currentLanguageCode === 'hi' ? 'hi-IN' : currentLanguageCode === 'ta' ? 'ta-IN' : currentLanguageCode === 'te' ? 'te-IN' : currentLanguageCode === 'ml' ? 'ml-IN' : 'en-IN';
      return new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch (e) {
      return selectedDate;
    }
  }, [selectedDate, currentLanguageCode]);

  const weekdays = useMemo(() => {
    const labels: Record<string, string[]> = {
      kn: ['ಭಾನು', 'ಸೋಮ', 'ಮಂಗಳ', 'ಬುಧ', 'ಗುರು', 'ಶುಕ್ರ', 'ಶನಿ'],
      hi: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
      ta: ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'],
      te: ['ఆది', 'సోమ', 'మంగళ', 'బుధ', 'గురు', 'శుక్ర', 'శని'],
      ml: ['ഞായർ', 'തിങ്കൾ', 'ചൊവ്വ', 'ബുധൻ', 'വ്യാഴം', 'വെള്ളി', 'ശനി'],
      en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    };
    return labels[currentLanguageCode] || labels.en;
  }, [currentLanguageCode]);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Toast Notification */}
      {feedbackNotice && (
        <div className="fixed top-20 right-6 z-50 bg-[#223030] text-[#EFEFE9] border-2 border-[#BBA58F] px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-bold">{feedbackNotice}</span>
        </div>
      )}

      {/* 1. Header Banner */}
      <div className="bg-[#FFFFFF] rounded-2xl p-5 sm:p-6 border border-[#BBA58F]/40 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-[#523D35] mb-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#523D35] text-[#EFEFE9] font-bold">
              <CalendarIcon className="w-3.5 h-3.5 text-[#BBA58F]" />
              <span>{t('reports.tabCalendar', 'My Calendar')}</span>
            </span>
            <span>•</span>
            <span className="text-[#959D90] font-medium">
              {stage.isPregnancyEnded
                ? stage.pregnancyStatus === 'delivered'
                  ? t('stage.delivered_badge', 'Delivery Recorded')
                  : t('stage.ended_badge', 'Tracking Ended')
                : stage.needsDateInput
                ? t('stage.missing_badge', 'Enter LMP / Due Date')
                : `${t('common.week', 'Week')} ${stage.week} (${stage.trimester})${
                    stage.isOverdue ? ` • ${t('stage.overdueShort', 'Overdue')}` : ''
                  }`}
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-[#223030] tracking-tight flex items-center gap-2">
            <span>📅</span>
            <span>{t('calendar.title', 'Maternal Health & Nutrition Calendar')}</span>
          </h1>

          <p className="text-xs sm:text-sm text-[#523D35] mt-1 font-medium">
            {t('calendar.subtitle', 'Track daily meals, hydration, weight progression, prenatal activities, and doctor appointments')}
          </p>
        </div>

        {/* Quick Today Jump Button & Month Navigator */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleJumpToToday}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#E8D9CD] hover:bg-[#BBA58F]/40 text-[#523D35] border border-[#BBA58F]/50 transition cursor-pointer flex items-center gap-1.5 shadow-2xs"
            title="Jump to Today's Date"
          >
            <CalendarDays className="w-4 h-4 text-[#523D35]" />
            <span>{t('calendar.today', 'Today')}</span>
          </button>
        </div>
      </div>

      {/* 2. Interactive Monthly Calendar Card */}
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#BBA58F]/40 p-4 sm:p-6 shadow-xs space-y-4">
        {/* Month Navigation Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#959D90]/25">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="p-2 rounded-xl bg-[#EFEFE9] hover:bg-[#E8D9CD] text-[#523D35] transition cursor-pointer border border-[#959D90]/30 shadow-2xs"
            title="Previous Month"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="text-center">
            <h2 className="text-base sm:text-lg font-black text-[#223030] tracking-tight capitalize">
              {monthName}
            </h2>
            <div className="text-[11px] text-[#959D90] font-semibold">
              {t('calendar.selectedDate', 'Selected Date')}: <span className="text-[#523D35] font-black">{selectedDate}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNextMonth}
            className="p-2 rounded-xl bg-[#EFEFE9] hover:bg-[#E8D9CD] text-[#523D35] transition cursor-pointer border border-[#959D90]/30 shadow-2xs"
            title="Next Month"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-[11px] font-semibold text-[#523D35] py-1 bg-[#EFEFE9]/60 rounded-xl px-3 border border-[#959D90]/20">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
            <span>Meals (ಊಟ)</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block"></span>
            <span>Water (ನೀರು)</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
            <span>Weight (ತೂಕ)</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500 inline-block"></span>
            <span>Activity (ವ್ಯಾಯಾಮ)</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
            <span>Doctor (ವೈದ್ಯರು)</span>
          </span>
        </div>

        {/* Weekday Column Headers */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-xs font-black text-[#523D35] uppercase tracking-wider py-1.5">
          {weekdays.map((day, idx) => (
            <div key={idx} className={idx === 0 || idx === 6 ? 'text-amber-800' : 'text-[#523D35]'}>
              {day}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {calendarDays.map((cell, idx) => {
            const isSel = cell.isSelected;
            const isTod = cell.isToday;

            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedDate(cell.dateStr)}
                className={`relative min-h-[58px] sm:min-h-[72px] p-1.5 sm:p-2 rounded-xl text-left transition-all duration-150 flex flex-col justify-between cursor-pointer border ${
                  isSel
                    ? 'bg-[#223030] text-[#EFEFE9] border-[#BBA58F] shadow-md ring-2 ring-[#BBA58F]/70'
                    : isTod
                    ? 'bg-[#E8D9CD]/40 text-[#223030] border-[#523D35] font-black'
                    : cell.isCurrentMonth
                    ? 'bg-white hover:bg-[#F9F6F0] text-[#223030] border-[#959D90]/30 shadow-2xs'
                    : 'bg-[#EFEFE9]/40 text-[#959D90]/60 border-transparent hover:bg-[#EFEFE9]'
                }`}
              >
                {/* Day Number and Today Badge */}
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`text-xs sm:text-sm font-black ${
                      isSel
                        ? 'text-white'
                        : isTod
                        ? 'w-6 h-6 rounded-full bg-[#523D35] text-[#EFEFE9] flex items-center justify-center font-bold text-xs shadow-2xs'
                        : cell.isCurrentMonth
                        ? 'text-[#223030]'
                        : 'text-[#959D90]/50'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>

                  {isTod && !isSel && (
                    <span className="hidden sm:inline-block px-1.5 py-0.2 rounded text-[9px] font-black uppercase tracking-wider bg-[#523D35] text-[#E8D9CD]">
                      Today
                    </span>
                  )}
                </div>

                {/* Visual Indicators (Dots) */}
                <div className="flex items-center gap-1 flex-wrap mt-1">
                  {cell.hasMeals && (
                    <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-500 shrink-0" title="Meals Recorded" />
                  )}
                  {cell.hasWater && (
                    <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-blue-500 shrink-0" title="Water Intake Recorded" />
                  )}
                  {cell.hasWeight && (
                    <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-amber-500 shrink-0" title="Weight Recorded" />
                  )}
                  {cell.hasActivity && (
                    <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-purple-500 shrink-0" title="Prenatal Activity Recorded" />
                  )}
                  {cell.hasAppointment && (
                    <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-rose-500 shrink-0" title="Doctor Appointment" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Selected Date Details Panel */}
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#BBA58F]/40 p-5 sm:p-6 shadow-xs space-y-6">
        {/* Date Header Strip & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#959D90]/30">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#523D35] text-[#E8D9CD]">
                {activeDayRecord.gestationalWeek > 0
                  ? `${t('common.week', 'Week')} ${activeDayRecord.gestationalWeek}`
                  : stage.isPregnancyEnded
                  ? t('stage.ended_short', 'Ended')
                  : t('stage.notSet', 'Dates Needed')}
              </span>
              {activeDayRecord.trimester && (
                <span className="text-xs font-bold text-[#523D35] bg-[#E8D9CD] px-2.5 py-0.5 rounded-full">
                  {activeDayRecord.trimester}
                </span>
              )}
              {selectedDate === todayStr && (
                <span className="text-xs font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                  {t('calendar.today', 'Today')}
                </span>
              )}
            </div>
            <h3 className="text-lg sm:text-xl font-black text-[#223030] capitalize">
              {formattedSelectedDate}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenEditModal}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#223030] hover:bg-[#523D35] text-[#EFEFE9] transition flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5 text-[#BBA58F]" />
              <span>{t('calendar.addEditRecord', 'Add / Edit Daily Record')}</span>
            </button>

            {Boolean(calendarRecords[selectedDate]) && (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="p-2 rounded-xl text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition cursor-pointer"
                title="Delete Day's Records"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* 4 Cards Grid: Meals, Weight, Hydration/Activities, Pregnancy/Doctor */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {/* Card 1: Meals across 5 Intervals */}
          <div className="bg-[#EFEFE9]/40 rounded-2xl p-4 sm:p-5 border border-[#959D90]/30 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#959D90]/20">
              <h4 className="text-xs sm:text-sm font-black text-[#223030] flex items-center gap-2">
                <Utensils className="w-4 h-4 text-[#523D35]" />
                <span>{t('calendar.meals', 'Daily Meals (5 Intervals)')}</span>
              </h4>
              <span className="text-[11px] font-bold text-[#523D35]">ICMR-NIN</span>
            </div>

            <div className="space-y-2 text-xs">
              {[
                { key: 'breakfast', label: t('calendar.breakfast', 'Breakfast'), emoji: '🍳' },
                { key: 'morningSnack', label: t('calendar.morningSnack', 'Mid-Morning Snack'), emoji: '🍎' },
                { key: 'lunch', label: t('calendar.lunch', 'Lunch'), emoji: '🥗' },
                { key: 'eveningSnack', label: t('calendar.eveningSnack', 'Evening Snack'), emoji: '🥜' },
                { key: 'dinner', label: t('calendar.dinner', 'Dinner'), emoji: '🍲' }
              ].map(({ key, label, emoji }) => {
                const meal = (activeDayRecord.meals as any)?.[key];
                const hasItem = meal && meal.name;

                return (
                  <div
                    key={key}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl bg-white border border-[#959D90]/20 text-xs gap-2.5"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {meal?.photoUrl || meal?.image ? (
                        <img
                          src={meal.photoUrl || meal.image}
                          alt={meal.name || label}
                          className="w-12 h-12 rounded-xl object-cover border border-[#959D90]/30 shrink-0 shadow-2xs"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-[#FAF8F5] flex items-center justify-center shrink-0 border border-[#959D90]/20 text-base">
                          {emoji}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-extrabold text-[#523D35] text-[11px] uppercase tracking-wide">
                            {label}
                          </span>
                          {meal?.confidenceScore !== undefined && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              {Math.round(meal.confidenceScore <= 1 ? meal.confidenceScore * 100 : meal.confidenceScore)}% AI
                            </span>
                          )}
                        </div>
                        {hasItem ? (
                          <>
                            <span className="font-bold text-[#223030] block truncate text-xs">
                              {meal.name}
                            </span>
                            {meal.actualTime && (
                              <span className="text-[10px] text-emerald-800 font-semibold block">
                                • Logged at {new Date(meal.actualTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-[#959D90] italic text-[11px] block mt-0.5">Not logged yet</span>
                        )}
                      </div>
                    </div>

                    {hasItem && (
                      <div className="text-left sm:text-right shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-[#959D90]/15 flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-1">
                        <div>
                          {meal.calories ? (
                            <span className="text-[11px] font-black text-[#223030] block">
                              {meal.calories} kcal
                            </span>
                          ) : null}
                          <span className="text-[10px] text-[#523D35] font-semibold block">
                            {[
                              meal.protein ? `${meal.protein}g P` : null,
                              meal.carbs ? `${meal.carbs}g C` : null,
                              meal.fat ? `${meal.fat}g F` : null
                            ].filter(Boolean).join(' • ')}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          <Check className="w-3 h-3 text-emerald-600" /> Completed
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Card 2: Maternal Weight & Progression */}
          <div className="bg-[#EFEFE9]/40 rounded-2xl p-4 sm:p-5 border border-[#959D90]/30 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#959D90]/20">
              <h4 className="text-xs sm:text-sm font-black text-[#223030] flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#523D35]" />
                <span>{t('calendar.weight', 'Maternal Weight & Delta')}</span>
              </h4>
              <span className="text-[11px] font-bold text-[#523D35]">Safe Gain Target</span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-3 bg-white rounded-xl border border-[#959D90]/20">
                <span className="text-[10px] font-bold text-[#959D90] uppercase block">
                  Recorded Weight
                </span>
                <span className="text-xl font-black text-[#223030] block mt-1">
                  {activeDayRecord.weightKg !== undefined ? `${activeDayRecord.weightKg} kg` : '—'}
                </span>
                <span className="text-[10px] text-[#523D35] block mt-0.5">
                  {activeDayRecord.gestationalWeek > 0
                    ? `${t('common.week', 'Week')} ${activeDayRecord.gestationalWeek}`
                    : t('stage.notSet', 'Dates Needed')}
                </span>
              </div>

              <div className="p-3 bg-white rounded-xl border border-[#959D90]/20">
                <span className="text-[10px] font-bold text-[#959D90] uppercase block">
                  Delta from Previous
                </span>
                <span
                  className={`text-xl font-black block mt-1 ${
                    activeDayRecord.weightDeltaKg !== undefined
                      ? activeDayRecord.weightDeltaKg > 0
                        ? 'text-emerald-700'
                        : activeDayRecord.weightDeltaKg < 0
                        ? 'text-rose-700'
                        : 'text-[#223030]'
                      : 'text-[#959D90]'
                  }`}
                >
                  {activeDayRecord.weightDeltaKg !== undefined
                    ? `${activeDayRecord.weightDeltaKg > 0 ? '+' : ''}${activeDayRecord.weightDeltaKg} kg`
                    : '—'}
                </span>
                <span className="text-[10px] text-[#523D35] block mt-0.5">
                  {activeDayRecord.previousWeightKg !== undefined
                    ? `Prev: ${activeDayRecord.previousWeightKg} kg`
                    : 'Baseline'}
                </span>
              </div>
            </div>

            <div className="bg-white p-3 rounded-xl border border-[#959D90]/20 text-[11px] text-[#523D35] flex items-start gap-2">
              <Info className="w-4 h-4 text-[#523D35] shrink-0 mt-0.5" />
              <span>
                ICMR 2020 guideline recommends ~0.4 kg/week healthy weight gain during Trimester 2 & 3.
              </span>
            </div>
          </div>

          {/* Card 3: Hydration & Physical Activities */}
          <div className="bg-[#EFEFE9]/40 rounded-2xl p-4 sm:p-5 border border-[#959D90]/30 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#959D90]/20">
              <h4 className="text-xs sm:text-sm font-black text-[#223030] flex items-center gap-2">
                <Droplets className="w-4 h-4 text-blue-600" />
                <span>{t('calendar.hydration', 'Hydration & Water Intake')}</span>
              </h4>
              <span className="text-[11px] font-bold text-blue-800">Target: 2.5L</span>
            </div>

            {/* Hydration row */}
            <div className="p-3 bg-white rounded-xl border border-[#959D90]/20 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#523D35]">Daily Water Consumption</span>
                <span className="text-sm font-black text-blue-800">
                  {activeDayRecord.waterIntakeMl || 0} ml
                  <span className="text-[10px] font-semibold text-[#523D35] ml-1">
                    ({Math.round((activeDayRecord.waterIntakeMl || 0) / 250)} glasses)
                  </span>
                </span>
              </div>
              <div className="w-full bg-[#EFEFE9] rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.round(((activeDayRecord.waterIntakeMl || 0) / 2500) * 100))}%`
                  }}
                />
              </div>
            </div>

            {/* Activities row */}
            <div className="p-3 bg-white rounded-xl border border-[#959D90]/20 space-y-2 text-xs">
              <span className="font-extrabold text-[#523D35] block text-[11px] uppercase tracking-wide">
                {t('calendar.activities', 'Prenatal Physical Activities')}
              </span>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-[#EFEFE9]/60 p-2 rounded-lg">
                  <span className="text-[10px] text-[#959D90] font-bold block">Walking</span>
                  <span className="font-black text-[#223030]">
                    {activeDayRecord.activities?.walkingMinutes
                      ? `${activeDayRecord.activities.walkingMinutes} mins`
                      : 'None logged'}
                  </span>
                </div>
                <div className="bg-[#EFEFE9]/60 p-2 rounded-lg">
                  <span className="text-[10px] text-[#959D90] font-bold block">Prenatal Yoga</span>
                  <span className="font-black text-[#223030]">
                    {activeDayRecord.activities?.prenatalYogaMinutes
                      ? `${activeDayRecord.activities.prenatalYogaMinutes} mins`
                      : 'None logged'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 4: Doctor Appointments & Personal Notes */}
          <div className="bg-[#EFEFE9]/40 rounded-2xl p-4 sm:p-5 border border-[#959D90]/30 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#959D90]/20">
              <h4 className="text-xs sm:text-sm font-black text-[#223030] flex items-center gap-2">
                <Heart className="w-4 h-4 text-rose-600" />
                <span>{t('calendar.appointmentsNotes', 'Doctor Appointments & Notes')}</span>
              </h4>
              <span className="text-[11px] font-bold text-rose-700">Clinical Log</span>
            </div>

            {/* Appointments */}
            <div className="p-3 bg-white rounded-xl border border-[#959D90]/20 space-y-2 text-xs">
              <span className="font-extrabold text-[#523D35] block text-[11px] uppercase tracking-wide">
                Appointments & Scans
              </span>
              {activeDayRecord.appointments && activeDayRecord.appointments.length > 0 ? (
                activeDayRecord.appointments.map((app, i) => (
                  <div key={i} className="bg-rose-50/70 p-2.5 rounded-lg border border-rose-200">
                    <div className="flex items-center justify-between font-black text-[#223030]">
                      <span>🩺 {app.doctorName || 'Doctor Visit'}</span>
                      <span className="text-[11px] text-rose-800">{app.time || '10:00 AM'}</span>
                    </div>
                    <p className="text-[11px] text-[#523D35] mt-0.5">{app.hospitalClinic || 'Maternity Center'}</p>
                    {app.notes && <p className="text-[10px] text-[#959D90] mt-1 italic">{app.notes}</p>}
                  </div>
                ))
              ) : (
                <p className="text-[11px] text-[#959D90] italic">No doctor appointment scheduled for this date.</p>
              )}
            </div>

            {/* Personal Health Notes */}
            <div className="p-3 bg-white rounded-xl border border-[#959D90]/20 space-y-1 text-xs">
              <span className="font-extrabold text-[#523D35] block text-[11px] uppercase tracking-wide">
                Personal Notes & Symptoms
              </span>
              {activeDayRecord.personalNotes ? (
                <p className="text-xs text-[#223030] leading-relaxed whitespace-pre-wrap">
                  {activeDayRecord.personalNotes}
                </p>
              ) : (
                <p className="text-[11px] text-[#959D90] italic">
                  No personal notes or symptoms recorded for this date. Click Add / Edit Record to add.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 4. CRUD Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-[#FFFFFF] rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-[#BBA58F]/50 animate-in fade-in duration-200 my-auto text-[#223030] max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#959D90]/30 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#523D35] text-[#EFEFE9] flex items-center justify-center font-bold">
                  <Edit2 className="w-4 h-4 text-[#BBA58F]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-[#223030]">
                    {t('calendar.addEditRecord', 'Add / Edit Daily Record')}
                  </h3>
                  <span className="text-[11px] text-[#523D35] font-semibold">{selectedDate}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-[#959D90] hover:text-[#223030] hover:bg-[#EFEFE9] transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tab Switcher */}
            <div className="flex items-center gap-1.5 p-1 bg-[#EFEFE9] rounded-xl my-3 shrink-0 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setModalTab('meals')}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  modalTab === 'meals' ? 'bg-[#FFFFFF] text-[#223030] shadow-xs' : 'text-[#523D35]'
                }`}
              >
                🥗 Meals
              </button>
              <button
                type="button"
                onClick={() => setModalTab('vitals')}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  modalTab === 'vitals' ? 'bg-[#FFFFFF] text-[#223030] shadow-xs' : 'text-[#523D35]'
                }`}
              >
                ⚖️ Vitals
              </button>
              <button
                type="button"
                onClick={() => setModalTab('activity')}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  modalTab === 'activity' ? 'bg-[#FFFFFF] text-[#223030] shadow-xs' : 'text-[#523D35]'
                }`}
              >
                🏃 Activity
              </button>
              <button
                type="button"
                onClick={() => setModalTab('notes')}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  modalTab === 'notes' ? 'bg-[#FFFFFF] text-[#223030] shadow-xs' : 'text-[#523D35]'
                }`}
              >
                📝 Notes & Appt
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSaveRecord} className="flex-1 overflow-y-auto pr-1 space-y-4">
              {modalTab === 'meals' && (
                <div className="space-y-3">
                  <p className="text-xs text-[#523D35]">
                    Record food intake across the 5 recommended maternal intervals for {selectedDate}:
                  </p>
                  {[
                    { key: 'breakfast', label: 'Breakfast (ಬೆಳಗಿನ ಉಪಾಹಾರ)' },
                    { key: 'morningSnack', label: 'Mid-Morning Snack (ಲಘು ತಿಂಡಿ)' },
                    { key: 'lunch', label: 'Lunch (ಮಧ್ಯಾಹ್ನದ ಊಟ)' },
                    { key: 'eveningSnack', label: 'Evening Snack (ಸಂಜೆಯ ತಿಂಡಿ)' },
                    { key: 'dinner', label: 'Dinner (ರಾತ್ರಿಯ ಊಟ)' }
                  ].map(({ key, label }) => {
                    const currentMeal = (editForm.meals as any)?.[key] || {};
                    return (
                      <div key={key} className="p-3 bg-[#EFEFE9]/40 rounded-xl border border-[#959D90]/30 space-y-2 text-xs">
                        <span className="font-extrabold text-[#523D35] block">{label}</span>
                        <input
                          type="text"
                          placeholder="Food name (e.g., Ragi Mudde, Sambar, Milk)"
                          value={currentMeal.name || ''}
                          onChange={(e) => {
                            setEditForm((prev) => ({
                              ...prev,
                              meals: {
                                ...prev.meals,
                                [key]: {
                                  ...currentMeal,
                                  name: e.target.value,
                                  completed: Boolean(e.target.value.trim())
                                }
                              }
                            }));
                          }}
                          className="w-full px-3 py-1.5 rounded-lg border border-[#959D90]/40 bg-white text-xs font-medium focus:ring-2 focus:ring-[#523D35] focus:outline-none"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            placeholder="Calories (kcal)"
                            value={currentMeal.calories || ''}
                            onChange={(e) => {
                              setEditForm((prev) => ({
                                ...prev,
                                meals: {
                                  ...prev.meals,
                                  [key]: {
                                    ...currentMeal,
                                    calories: e.target.value ? Number(e.target.value) : undefined
                                  }
                                }
                              }));
                            }}
                            className="w-full px-3 py-1.5 rounded-lg border border-[#959D90]/40 bg-white text-xs font-medium focus:ring-2 focus:ring-[#523D35] focus:outline-none"
                          />
                          <input
                            type="number"
                            placeholder="Protein (g)"
                            value={currentMeal.protein || ''}
                            onChange={(e) => {
                              setEditForm((prev) => ({
                                ...prev,
                                meals: {
                                  ...prev.meals,
                                  [key]: {
                                    ...currentMeal,
                                    protein: e.target.value ? Number(e.target.value) : undefined
                                  }
                                }
                              }));
                            }}
                            className="w-full px-3 py-1.5 rounded-lg border border-[#959D90]/40 bg-white text-xs font-medium focus:ring-2 focus:ring-[#523D35] focus:outline-none"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {modalTab === 'vitals' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-extrabold text-[#523D35] mb-1">
                      Maternal Weight (kg)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="e.g. 62.5"
                      value={editForm.weightKg || ''}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, weightKg: e.target.value ? Number(e.target.value) : undefined }))}
                      className="w-full px-3 py-2 rounded-xl border border-[#959D90]/40 bg-white text-xs font-bold focus:ring-2 focus:ring-[#523D35] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-[#523D35] mb-1">
                      Water Intake (ml) — 1 Glass ≈ 250ml
                    </label>
                    <input
                      type="number"
                      step="50"
                      placeholder="e.g. 2250"
                      value={editForm.waterIntakeMl || ''}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, waterIntakeMl: Number(e.target.value) || 0 }))}
                      className="w-full px-3 py-2 rounded-xl border border-[#959D90]/40 bg-white text-xs font-bold focus:ring-2 focus:ring-[#523D35] focus:outline-none mb-2"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {[1000, 1500, 2000, 2250, 2500, 3000].map((ml) => (
                        <button
                          key={ml}
                          type="button"
                          onClick={() => setEditForm((prev) => ({ ...prev, waterIntakeMl: ml }))}
                          className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-[#EFEFE9] hover:bg-[#E8D9CD] text-[#523D35] border border-[#959D90]/30 transition"
                        >
                          {ml} ml ({ml / 250}g)
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {modalTab === 'activity' && (
                <div className="space-y-4 text-xs">
                  <div>
                    <label className="block text-xs font-extrabold text-[#523D35] mb-1">
                      Walking / Light Exercise Duration (minutes)
                    </label>
                    <input
                      type="number"
                      step="5"
                      placeholder="e.g. 30"
                      value={editForm.activities?.walkingMinutes || ''}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          activities: {
                            ...prev.activities,
                            walkingMinutes: e.target.value ? Number(e.target.value) : undefined
                          }
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#959D90]/40 bg-white text-xs font-bold focus:ring-2 focus:ring-[#523D35] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-[#523D35] mb-1">
                      Prenatal Yoga & Pelvic Stretches Duration (minutes)
                    </label>
                    <input
                      type="number"
                      step="5"
                      placeholder="e.g. 20"
                      value={editForm.activities?.prenatalYogaMinutes || ''}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          activities: {
                            ...prev.activities,
                            prenatalYogaMinutes: e.target.value ? Number(e.target.value) : undefined
                          }
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#959D90]/40 bg-white text-xs font-bold focus:ring-2 focus:ring-[#523D35] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {modalTab === 'notes' && (
                <div className="space-y-4 text-xs">
                  <div>
                    <label className="block text-xs font-extrabold text-[#523D35] mb-1">
                      Personal Health Notes & Symptoms
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Felt baby movements, energy levels, mild backache, hydration notes..."
                      value={editForm.personalNotes || ''}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, personalNotes: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-[#959D90]/40 bg-white text-xs font-medium focus:ring-2 focus:ring-[#523D35] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-[#523D35] mb-1">
                      Doctor Appointment / Clinic Scan on this Date
                    </label>
                    <input
                      type="text"
                      placeholder="Doctor Name (e.g. Dr. Lakshmi, Obstetrician)"
                      value={editForm.appointments?.[0]?.doctorName || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditForm((prev) => ({
                          ...prev,
                          appointments: val
                            ? [
                                {
                                  doctorName: val,
                                  hospitalClinic: prev.appointments?.[0]?.hospitalClinic || 'Maternity Center',
                                  time: prev.appointments?.[0]?.time || '10:00 AM'
                                }
                              ]
                            : []
                        }));
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-[#959D90]/40 bg-white text-xs font-medium focus:ring-2 focus:ring-[#523D35] focus:outline-none mb-2"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Clinic / Hospital"
                        value={editForm.appointments?.[0]?.hospitalClinic || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditForm((prev) => ({
                            ...prev,
                            appointments: prev.appointments?.[0]
                              ? [{ ...prev.appointments[0], hospitalClinic: val }]
                              : [{ doctorName: 'Doctor', hospitalClinic: val, time: '10:00 AM' }]
                          }));
                        }}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#959D90]/40 bg-white text-xs font-medium focus:ring-2 focus:ring-[#523D35] focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Time (e.g. 10:30 AM)"
                        value={editForm.appointments?.[0]?.time || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditForm((prev) => ({
                            ...prev,
                            appointments: prev.appointments?.[0]
                              ? [{ ...prev.appointments[0], time: val }]
                              : [{ doctorName: 'Doctor', hospitalClinic: 'Hospital', time: val }]
                          }));
                        }}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#959D90]/40 bg-white text-xs font-medium focus:ring-2 focus:ring-[#523D35] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-[#959D90]/25 flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#523D35] hover:bg-[#EFEFE9] transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-[#223030] hover:bg-[#523D35] text-[#EFEFE9] transition flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5 text-[#BBA58F]" />
                  <span>{isSaving ? 'Saving...' : 'Save to Calendar'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Delete Confirmation Dialog */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-rose-200 text-[#223030]">
            <h4 className="text-sm font-black text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600" />
              <span>Delete Records for {selectedDate}?</span>
            </h4>
            <p className="text-xs text-[#523D35] mt-2 leading-relaxed">
              This will remove the calendar entries, logged meals, hydration and notes saved for this date.
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#523D35] hover:bg-[#EFEFE9]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteRecord}
                disabled={isSaving}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-rose-700 hover:bg-rose-800 text-white shadow-xs cursor-pointer"
              >
                {isSaving ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
