import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import {
  UserProfile,
  PlannedMeal,
  GlobalLocationState,
  PregnancyTrimester,
  FoodItemData,
  KaggleFoodItem,
  WeightRecord,
  ClinicalReport,
  MedicationItem,
  AuthUser,
  OnboardingStatus
} from '../types';
import { LoggedMealRecord } from '../nutrition_engine';
import { GlobalLocationService } from '../services/global_location_service';
import { AdministrativeLocationService } from '../services/administrative_location_service';
import { LocationNutritionEngine } from '../services/location_nutrition_engine';
import { authService } from '../services/auth_service';
import { firestoreService, auth, hasRealFirebase } from '../firebase';
import { waterSoundService } from '../services/water_sound_service';
import { notificationService } from '../services/notification_service';
import {
  calculatePregnancyStage,
  calculateDueDateFromLmp,
  calculateLmpFromDueDate,
  PregnancyStageInfo,
  getNextMidnightDelayMs
} from '../utils/pregnancy_stage';
import {
  getAuthoritativeRdaTargets,
  ICMR_NIN_2020_BASE_TARGETS
} from '../config/icmr_nin_2020_targets';
import {
  getLocalTodayDateString,
  getLocalDateString,
  getLocalDayOfWeek,
  getLocalTimeString,
  getUserTimeZone,
  parseTimeInTimeZone,
  calculateNextUpcomingReminder,
  UpcomingReminderInfo,
  getDateForDayOfWeekInCurrentWeek
} from '../utils/date_utils';
import {
  DailyMealCheckIn,
  DailyMealCheckInsMap,
  DEFAULT_USER_TIMEZONE,
  getDateStrInTimeZone,
  getMealWindowState,
  isMealCompletedForDate,
  computeDayPlannedVsConsumed,
  MealCheckInStatus
} from '../utils/meal_schedule_utils';
import { MealReminderSettings } from '../types';
import { INITIAL_USER_PROFILE } from '../data/mockData';
import {
  migrateMealLogs,
  MigrationReport,
  MigratedMealRecord
} from '../utils/food_log_migration';
import {
  buildMealTimestampFields,
  getLocalDateStr,
  DEFAULT_TIMEZONE
} from '../utils/timezone_date';
import { NavTabId } from '../components/MainNavigation';

export interface ActiveMaternalAlert {
  type: 'water' | 'meal' | 'doctor';
  title: string;
  message: string;
  subtext?: string;
  mealKey?: string;
  timestamp: number;
}

export type DayOfWeek = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
export type MealCategory = 'Breakfast' | 'Mid-Morning Snack' | 'Lunch' | 'Evening Snack' | 'Dinner';

export const DAYS_OF_WEEK: DayOfWeek[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday'
];

export const MEAL_CATEGORIES: MealCategory[] = [
  'Breakfast',
  'Mid-Morning Snack',
  'Lunch',
  'Evening Snack',
  'Dinner'
];

export const MEAL_TIME_RANGES: Record<MealCategory, { time: string; icon: string }> = {
  'Breakfast': { time: '7:00 AM – 9:00 AM', icon: '🌅' },
  'Mid-Morning Snack': { time: '10:30 AM – 11:30 AM', icon: '🍎' },
  'Lunch': { time: '12:30 PM – 2:00 PM', icon: '🍛' },
  'Evening Snack': { time: '4:00 PM – 5:30 PM', icon: '☕' },
  'Dinner': { time: '7:00 PM – 9:00 PM', icon: '🌙' }
};

export interface DayNutritionSummary {
  day: DayOfWeek;
  calories: number;
  protein: number;
  iron: number;
  calcium: number;
  folate: number;
  consumedCalories?: number;
  consumedProtein?: number;
  consumedIron?: number;
  consumedCalcium?: number;
  consumedFolate?: number;
  plannedCalories?: number;
  plannedProtein?: number;
  plannedIron?: number;
  plannedCalcium?: number;
  plannedFolate?: number;
  carbs: number;
  fat: number;
  fiber: number;
  vitC: number;
  vitA: number;
  vitB12: number;
  totalMealCount: number;
  completedMealCount: number;
  mealsByCategory: Record<MealCategory, PlannedMeal[]>;
}

export interface WeeklyNutritionSummary {
  days: Record<DayOfWeek, DayNutritionSummary>;
  weeklyTotalCalories: number;
  weeklyAvgCalories: number;
  weeklyAvgProtein: number;
  weeklyAvgIron: number;
  weeklyAvgCalcium: number;
  weeklyAvgFolate: number;
  totalPlannedMeals: number;
  totalCompletedMeals: number;
}

export interface TrimesterRdaTargets {
  trimester: PregnancyTrimester;
  calories: number;
  protein: number;
  iron: number;
  calcium: number;
  folate: number;
  carbs: number;
  fat: number;
  fiber: number;
  waterMl: number;
  keyNutrients: string[];
}

export interface AddFoodToPlanPayload {
  food: KaggleFoodItem | FoodItemData | {
    id?: string;
    name: string;
    regionalName?: string;
    calories: number;
    protein: number;
    iron: number;
    calcium: number;
    folate: number;
    servingSize?: string;
    image?: string;
  };
  day: DayOfWeek;
  category: MealCategory;
  servings?: number;
  customPortion?: string;
}

interface AppContextType {
  // Navigation
  activeTab: NavTabId;
  setActiveTab: (tab: NavTabId) => void;

  // User Profile
  userProfile: UserProfile;
  setUserProfile: (profile: UserProfile | ((prev: UserProfile) => UserProfile)) => void;
  updateUserProfile: (profile: Partial<UserProfile> | ((prev: UserProfile) => UserProfile)) => void;

  // Global Location
  globalLocation: GlobalLocationState;
  setGlobalLocation: (loc: GlobalLocationState) => void;
  updateLocation: (loc: GlobalLocationState) => void;

  // Pregnancy Stage (Single Source of Truth) & Trimester / Day Selectors
  todayDateStr: string;
  pregnancyStage: PregnancyStageInfo;
  trimesterTransitionNotice: {
    fromTrimester: PregnancyTrimester | null;
    toTrimester: PregnancyTrimester;
    changes: string[];
  } | null;
  dismissTrimesterTransitionNotice: () => void;
  recordDeliveryOrEndTracking: (options: { status: 'delivered' | 'ended'; deliveryDate?: string }) => void;
  resumePregnancyTracking: (options: { lmpDate?: string; dueDate?: string; revisedDueDate?: string }) => void;
  selectedTrimester: PregnancyTrimester;
  setSelectedTrimester: (trimester: PregnancyTrimester) => void;
  selectedDay: DayOfWeek;
  setSelectedDay: (day: DayOfWeek) => void;

  // Central Meal Plan State
  meals: PlannedMeal[];
  dailyMealCheckIns: DailyMealCheckInsMap;
  getMealCheckInForDate: (meal: PlannedMeal, dateStr?: string) => {
    status: MealCheckInStatus;
    canCheckNormally: boolean;
    canLogLate: boolean;
    canUncheck: boolean;
    label: string;
    dateStr: string;
    checkIn?: DailyMealCheckIn | null;
  };
  addFoodToPlan: (payload: AddFoodToPlanPayload) => void;
  removeMeal: (mealId: string) => void;
  updateMealServings: (mealId: string, servings: number) => void;
  toggleMealCompleted: (mealId: string, options?: { dateStr?: string; loggedLate?: boolean }) => void;
  clearDayMeals: (day: DayOfWeek) => void;
  regenerateLocationMealPlan: (locationOverride?: GlobalLocationState, trimesterOverride?: PregnancyTrimester) => void;

  // Centralized Nutrition Engine
  getDayNutrition: (day: DayOfWeek) => DayNutritionSummary;
  getSelectedDayNutrition: () => DayNutritionSummary;
  getWeeklyNutrition: () => WeeklyNutritionSummary;
  trimesterRdaTargets: TrimesterRdaTargets;

  // Water Tracker
  waterIntakeMl: number;
  dailyWaterLogs: Record<string, number>;
  updateWaterIntake: (amountMl: number) => void;
  logWaterForDate: (dateStr: string, amountMl: number) => void;
  waterReminderSettings: {
    enabled: boolean;
    intervalMinutes: number;
    scheduleType?: '1hour' | '2hours' | '3hours' | 'custom';
    customMinutes?: number;
    soundEnabled: boolean;
  };
  updateWaterReminder: (settings: {
    enabled?: boolean;
    intervalMinutes?: number;
    scheduleType?: '1hour' | '2hours' | '3hours' | 'custom';
    customMinutes?: number;
    soundEnabled?: boolean;
  }) => void;
  activeWaterAlert: { visible: boolean; timestamp: number } | null;
  dismissWaterAlert: () => void;
  triggerTestWaterReminder: (overrideSound?: boolean) => Promise<boolean>;
  activeReminderAlert: ActiveMaternalAlert | null;
  dismissReminderAlert: () => void;
  nextUpcomingReminder: UpcomingReminderInfo;
  userTimeZone: string;

  // Scanned & Confirmed Food Logs (separate from Meal Plan)
  loggedMeals: LoggedMealRecord[];
  migrationReport: MigrationReport | null;
  addLoggedMeal: (meal: LoggedMealRecord) => void;
  updateLoggedMeal: (mealId: string, patch: Partial<LoggedMealRecord>) => void;
  deleteLoggedMeal: (mealId: string) => void;
  restoreDeletedMeal: (meal: LoggedMealRecord) => void;

  // Clinical & Vitals
  weightRecords: WeightRecord[];
  addWeightRecord: (record: WeightRecord) => void;
  clinicalReports: ClinicalReport[];
  addClinicalReport: (report: ClinicalReport) => void;
  medications: MedicationItem[];
  toggleMedicationTaken: (id: string) => void;
  addMedication: (med: Omit<MedicationItem, 'id'>) => void;

  // Global "Add to Plan" Modal state
  isAddToPlanModalOpen: boolean;
  modalTargetFood: any | null;
  modalPreselectedDay?: DayOfWeek;
  modalPreselectedCategory?: MealCategory;
  openAddToPlanModal: (food: any, day?: DayOfWeek, category?: MealCategory) => void;
  closeAddToPlanModal: () => void;

  // Profile Modal State
  isProfileModalOpen: boolean;
  setIsProfileModalOpen: (open: boolean) => void;
  isSmartReminderModalOpen: boolean;
  setIsSmartReminderModalOpen: (open: boolean) => void;
  isSosModalOpen: boolean;
  setIsSosModalOpen: (open: boolean) => void;

  // Auth & Session
  currentUser: AuthUser | null;
  isAuthenticated: boolean;
  isAuthChecking: boolean;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  isProfileSetupModalOpen: boolean;
  setIsProfileSetupModalOpen: (open: boolean) => void;
  logout: () => void;
  handleAuthSuccess: (user: AuthUser, needsProfileSetup: boolean) => void;
  saveInitialProfileSetup: (profile: UserProfile, location: GlobalLocationState) => void;

  // Doctor Visit & Health Checklist
  updateDoctorVisit: (visit: NonNullable<UserProfile['nextDoctorVisit']>) => void;
  healthChecklist: { id: string; text: string; completed: boolean }[];
  toggleHealthChecklistItem: (id: string) => void;

  // Global Reset
  resetAllData: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Storage Keys
const STORAGE_KEY_PROFILE = 'pregnutri_user_profile_v3';
const STORAGE_KEY_MEALS = 'pregnutri_central_meals_v3';
const STORAGE_KEY_WATER = 'pregnutri_water_intake_v3';
const STORAGE_KEY_DAILY_WATER_LOGS = 'pregnutri_daily_water_logs_v1';
const STORAGE_KEY_WATER_SETTINGS = 'pregnutri_water_settings_v3';
const STORAGE_KEY_WATER_REMINDER_TIME = 'pregnutri_last_water_reminder_ts_v1';
const STORAGE_KEY_LOGGED_MEALS = 'pregnutri_logged_meals_v3';
const STORAGE_KEY_WEIGHT = 'pregnutri_weight_records_v3';
const STORAGE_KEY_REPORTS = 'pregnutri_reports_v3';
const STORAGE_KEY_MEDS = 'pregnutri_medications_v3';
const STORAGE_KEY_LEGACY_TRIMESTER = 'pregnutri_selected_trimester_v3';
const STORAGE_KEY_MEAL_PLAN_TRIMESTER = 'pregnutri_meal_plan_trimester_v1';
const STORAGE_KEY_DAY = 'pregnutri_selected_day_v3';
const STORAGE_KEY_CHECKLIST = 'pregnutri_health_checklist_v3';
const STORAGE_KEY_DAILY_CHECKINS = 'pregnutri_daily_meal_checkins_v1';

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // 0. Authentication State
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    const active = authService.getActiveUser();
    if (active) {
      const isVerified = active.phoneVerified ?? true;
      const onboardingStatus = isVerified ? (active.onboardingStatus || 'active') : 'phone_verification_pending';
      return {
        id: active.id,
        name: active.name,
        emailOrPhone: active.emailOrPhone,
        phoneNumber: active.phoneNumber,
        phoneVerified: isVerified,
        onboardingStatus,
        hasCompletedProfile: active.hasCompletedProfile && isVerified,
        createdAt: active.createdAt
      };
    }
    return null;
  });

  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);
  const isAuthenticated = useMemo(() => {
    return !!currentUser && currentUser.phoneVerified === true && currentUser.onboardingStatus === 'active';
  }, [currentUser]);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(() => {
    const active = authService.getActiveUser();
    if (!active) return true;
    return active.phoneVerified === false || active.onboardingStatus === 'phone_verification_pending';
  });

  const [isProfileSetupModalOpen, setIsProfileSetupModalOpen] = useState<boolean>(
    !!currentUser && currentUser.phoneVerified === true && !currentUser.hasCompletedProfile
  );

  // Check for Google Sign-In redirect completion on mount
  useEffect(() => {
    authService.handleRedirectAuthResult().then((res) => {
      if (res && res.user) {
        console.log('[AppContext] Successfully handled Google Sign-In redirect for:', res.user.name);
      }
    }).catch((err) => {
      console.warn('[AppContext] Redirect auth check notice:', err);
    });
  }, []);

  // Synchronize Firebase Authentication State via onAuthStateChanged
  useEffect(() => {
    let isMounted = true;
    const unsubscribe = auth.onAuthStateChanged(async (fbUser) => {
      if (!isMounted) return;
      if (fbUser) {
        const uid = fbUser.uid;
        let loadedProfile: UserProfile | null = null;
        let hasProfile = false;
        const isGoogleAuth = fbUser.providerData?.some((p: any) => p.providerId === 'google.com') || false;
        const isPasswordAuth = fbUser.providerData?.some((p: any) => p.providerId === 'password') || false;
        const isEmailAuth = !!fbUser.email;
        const isDirectPhoneAuth = !!fbUser.phoneNumber;
        let isPhoneVerified = isDirectPhoneAuth || isGoogleAuth || isPasswordAuth || isEmailAuth;
        let phoneNum = fbUser.phoneNumber || '';
        let onboardingStatus: OnboardingStatus = 'active';

        // 1. Check user-specific localStorage cache
        try {
          const cached = localStorage.getItem(`profile_${uid}`);
          if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed && parsed.name) {
              isPhoneVerified = true;
              onboardingStatus = 'active';
              if (parsed.mobileNumber) {
                phoneNum = parsed.mobileNumber;
              }
              loadedProfile = sanitizeUserProfile(parsed);
              hasProfile = true;
            }
          }
        } catch (e) {}

        // 2. Check Firestore
        try {
          const snap = await firestoreService.getDoc('users', uid);
          if (snap.exists()) {
            const data = snap.data();
            if (data) {
              isPhoneVerified = true;
              onboardingStatus = 'active';
              if (data.phone) {
                phoneNum = data.phone;
              }
              if (data.name) {
                loadedProfile = sanitizeUserProfile({
                  ...INITIAL_USER_PROFILE,
                  ...data,
                  photoURL: fbUser.photoURL || data.photoURL,
                  phoneVerified: isPhoneVerified,
                  onboardingStatus
                });
                hasProfile = true;
                try {
                  localStorage.setItem(`profile_${uid}`, JSON.stringify(loadedProfile));
                  localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(loadedProfile));
                } catch (e) {}
              }
            }
          }
        } catch (e) {
          console.warn('[Firebase Auth] Firestore user fetch notice:', e);
        }

        const userObj: AuthUser = {
          id: uid,
          name: loadedProfile?.name || fbUser.displayName || 'Mother',
          emailOrPhone: fbUser.email || phoneNum,
          email: fbUser.email || undefined,
          phoneNumber: phoneNum,
          photoURL: fbUser.photoURL || loadedProfile?.photoURL,
          phoneVerified: isPhoneVerified,
          onboardingStatus,
          hasCompletedProfile: hasProfile && isPhoneVerified,
          createdAt: new Date().toISOString()
        };

        setCurrentUser(userObj);
        if (loadedProfile) {
          setUserProfile(loadedProfile);
          if (loadedProfile.state) {
            const resolvedLoc = AdministrativeLocationService.resolveHierarchy({ state: loadedProfile.state });
            if (resolvedLoc) {
              const updatedLoc: GlobalLocationState = {
                ...GlobalLocationService.getLocation(),
                state: loadedProfile.state,
                cuisineRegion: loadedProfile.state,
                district: loadedProfile.district || resolvedLoc.district,
                taluk: loadedProfile.taluk || resolvedLoc.taluk,
                village: loadedProfile.village || resolvedLoc.village || '',
                pincode: loadedProfile.pincode || resolvedLoc.pincode || ''
              };
              GlobalLocationService.setLocation(updatedLoc);
              setGlobalLocation(updatedLoc);
            }
          }
        }

        if (isGoogleAuth || isPasswordAuth || isEmailAuth || isPhoneVerified) {
          setIsAuthModalOpen(false);
          setIsProfileSetupModalOpen(!hasProfile);
        } else {
          setIsAuthModalOpen(false);
          setIsProfileSetupModalOpen(!hasProfile);
        }
      } else {
        // Firebase user signed out or null; check active session fallback
        const active = authService.getActiveUser();
        if (active) {
          const isVerified = active.phoneVerified ?? true;
          const onboardingStatus = isVerified ? (active.onboardingStatus || 'active') : 'phone_verification_pending';
          setCurrentUser({
            id: active.id,
            name: active.name,
            emailOrPhone: active.emailOrPhone,
            phoneNumber: active.phoneNumber,
            phoneVerified: isVerified,
            onboardingStatus,
            hasCompletedProfile: active.hasCompletedProfile && isVerified,
            createdAt: active.createdAt
          });
          if (active.profile) {
            setUserProfile(sanitizeUserProfile(active.profile));
          }
          if (active.location) {
            GlobalLocationService.setLocation(active.location);
            setGlobalLocation(active.location);
          }
          if (!isVerified) {
            setIsAuthModalOpen(true);
            setIsProfileSetupModalOpen(false);
          } else {
            setIsAuthModalOpen(false);
            setIsProfileSetupModalOpen(!active.hasCompletedProfile);
          }
        } else {
          setCurrentUser(null);
          setIsAuthModalOpen(true);
        }
      }
      setIsAuthChecking(false);
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  // 1. Navigation Tab
  const [activeTab, setActiveTab] = useState<NavTabId>('dashboard');

  // 2. Global Location with synchronization
  const [globalLocation, setGlobalLocation] = useState<GlobalLocationState>(() =>
    GlobalLocationService.getLocation()
  );

  useEffect(() => {
    const unsubscribe = GlobalLocationService.subscribe((newLoc) => {
      setGlobalLocation(newLoc);
    });
    return () => unsubscribe();
  }, []);

  const updateLocation = (newLoc: GlobalLocationState) => {
    GlobalLocationService.setLocation(newLoc);
    setGlobalLocation(newLoc);
  };

  // Helper to sanitize any legacy cached profile from localStorage
  const sanitizeUserProfile = (profile: any): UserProfile => {
    if (!profile || typeof profile !== 'object') return INITIAL_USER_PROFILE;
    const sanitized = { ...INITIAL_USER_PROFILE, ...profile };
    if (sanitized.name === 'Amrutha' || sanitized.name === 'Amrutha Sharma') {
      sanitized.name = '';
    }
    if (
      sanitized.emergencyContact &&
      (sanitized.emergencyContact.includes('98765') ||
        sanitized.emergencyContact.includes('Rahul Sharma') ||
        sanitized.emergencyContact.includes('Family Emergency'))
    ) {
      sanitized.emergencyContact = '';
      sanitized.emergencyContactName = '';
      sanitized.emergencyContactPhone = '';
    }
    if (
      sanitized.doctorDetails?.name &&
      (sanitized.doctorDetails.name.includes('Sunita') || sanitized.doctorDetails.name.includes('Anita') || sanitized.doctorDetails.name.includes('Primary Obstetrician'))
    ) {
      sanitized.doctorDetails = {
        ...sanitized.doctorDetails,
        name: '',
        phone: '',
        hospital: ''
      };
    }
    if (
      sanitized.doctorDetails?.phone &&
      (sanitized.doctorDetails.phone.includes('2670 1122') || sanitized.doctorDetails.phone.includes('94480 12345'))
    ) {
      sanitized.doctorDetails = {
        ...sanitized.doctorDetails,
        phone: ''
      };
    }
    if (
      sanitized.doctorDetails?.hospital &&
      sanitized.doctorDetails.hospital.includes('Apollo')
    ) {
      sanitized.doctorDetails = {
        ...sanitized.doctorDetails,
        hospital: ''
      };
    }
    return sanitized;
  };

  // 3. User Profile (Single Source of Truth per Authenticated User — never fall back to another account's cache)
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    const active = authService.getActiveUser();
    if (active) {
      try {
        const userSpecific = localStorage.getItem(`profile_${active.id}`);
        if (userSpecific) {
          const parsed = JSON.parse(userSpecific);
          if (parsed) return sanitizeUserProfile(parsed);
        }
      } catch (e) {}

      if (active.profile && active.profile.name) {
        return sanitizeUserProfile(active.profile);
      }
      if (active.name) {
        return {
          ...INITIAL_USER_PROFILE,
          name: active.name,
          email: active.emailOrPhone.includes('@') ? active.emailOrPhone : undefined,
          mobileNumber: !active.emailOrPhone.includes('@') ? active.emailOrPhone : undefined
        };
      }
    }
    return { ...INITIAL_USER_PROFILE };
  });

  const updateUserProfile = (
    profileUpdate: Partial<UserProfile> | ((prev: UserProfile) => UserProfile)
  ) => {
    setUserProfile((prev) => {
      const rawUpdated =
        typeof profileUpdate === 'function'
          ? profileUpdate(prev)
          : { ...prev, ...profileUpdate };

      const normalized = { ...rawUpdated };

      // Keep lmpDate / dueDate / revisedDueDate coherent on partial or modal edits
      const revisedChanged = (rawUpdated.revisedDueDate || '') !== (prev.revisedDueDate || '');
      const dueChanged = (rawUpdated.dueDate || '') !== (prev.dueDate || '');
      const lmpChanged = (rawUpdated.lmpDate || '') !== (prev.lmpDate || '');

      if (dueChanged && !lmpChanged && !revisedChanged) {
        normalized.lmpDate = rawUpdated.dueDate
          ? calculateLmpFromDueDate(rawUpdated.dueDate)
          : '';
        normalized.revisedDueDate = '';
      } else if (lmpChanged && !dueChanged && !revisedChanged) {
        normalized.dueDate = rawUpdated.lmpDate
          ? calculateDueDateFromLmp(rawUpdated.lmpDate)
          : '';
        normalized.revisedDueDate = '';
      } else if (revisedChanged && rawUpdated.revisedDueDate) {
        normalized.lmpDate = calculateLmpFromDueDate(rawUpdated.revisedDueDate);
        normalized.dueDate = rawUpdated.revisedDueDate;
      }

      const stageSnapshot = calculatePregnancyStage(normalized, todayDateStr);
      const updated: UserProfile = {
        ...normalized,
        lmpDate: stageSnapshot.effectiveLmpDate ?? normalized.lmpDate ?? '',
        dueDate: stageSnapshot.effectiveDueDate ?? normalized.dueDate ?? '',
        weeksPregnant: stageSnapshot.week ?? 0,
        pregnancyMonth: stageSnapshot.pregnancyMonth ?? undefined
      };

      try {
        if (currentUser?.id) {
          localStorage.setItem(`profile_${currentUser.id}`, JSON.stringify(updated));
          authService.updateUserProfile(currentUser.id, updated);
          firestoreService.setDoc('users', currentUser.id, {
            ...updated,
            uid: currentUser.id,
            updatedAt: new Date().toISOString()
          }).catch(() => {});
        }
      } catch (e) {}
      return updated;
    });
  };

  // Synchronize globalLocation whenever userProfile location changes (Single Source of Truth)
  useEffect(() => {
    if (userProfile.state || userProfile.district || userProfile.village || userProfile.taluk) {
      const hierarchy = AdministrativeLocationService.resolveHierarchy({
        village: userProfile.village,
        taluk: userProfile.taluk,
        district: userProfile.district || userProfile.city,
        state: userProfile.state
      });

      const updatedLoc: GlobalLocationState = {
        state: hierarchy.state || userProfile.state || '',
        district: hierarchy.district || userProfile.district || '',
        city: hierarchy.district || userProfile.city || userProfile.district || '',
        taluk: hierarchy.taluk || userProfile.taluk || '',
        village: hierarchy.village || userProfile.village || '',
        townOrVillage: hierarchy.village || userProfile.village || '',
        region: (hierarchy.region || 'National') as GlobalLocationState['region'],
        country: 'India',
        latitude: hierarchy.latitude || 0,
        longitude: hierarchy.longitude || 0,
        pincode: userProfile.pincode || hierarchy.pincode || '',
        formattedAddress: [
          hierarchy.village || userProfile.village,
          hierarchy.taluk || userProfile.taluk,
          hierarchy.district || userProfile.district,
          hierarchy.state || userProfile.state
        ].filter(Boolean).join(', ')
      };

      GlobalLocationService.setLocation(updatedLoc);
      setGlobalLocation(updatedLoc);
    }
  }, [userProfile.village, userProfile.taluk, userProfile.district, userProfile.state, userProfile.city, userProfile.pincode]);

  // Live Real-Time Clock, Timezone & Exact Midnight Rollover Tracking
  const [currentLiveTimestamp, setCurrentLiveTimestamp] = useState<number>(Date.now());

  const userTimeZone = useMemo(() => {
    return getUserTimeZone(
      userProfile.state || userProfile.city || globalLocation.state || globalLocation.country
    );
  }, [userProfile.state, userProfile.city, globalLocation.state, globalLocation.country]);

  // Today's local date string - advances automatically at midnight without losing historical logs
  const todayDateStr = useMemo(() => {
    return getLocalDateString(new Date(currentLiveTimestamp), userTimeZone);
  }, [currentLiveTimestamp, userTimeZone]);

  useEffect(() => {
    const onTick = () => {
      setCurrentLiveTimestamp(Date.now());
    };

    let midnightTimeoutId: ReturnType<typeof setTimeout> | null = null;
    const scheduleMidnightTick = () => {
      if (midnightTimeoutId) clearTimeout(midnightTimeoutId);
      midnightTimeoutId = setTimeout(() => {
        onTick();
        scheduleMidnightTick();
      }, getNextMidnightDelayMs(new Date()));
    };
    scheduleMidnightTick();

    document.addEventListener('visibilitychange', onTick);
    window.addEventListener('focus', onTick);
    window.addEventListener('storage', onTick);
    const intervalId = setInterval(onTick, 10000);

    return () => {
      document.removeEventListener('visibilitychange', onTick);
      window.removeEventListener('focus', onTick);
      window.removeEventListener('storage', onTick);
      clearInterval(intervalId);
      if (midnightTimeoutId) clearTimeout(midnightTimeoutId);
    };
  }, [todayDateStr]);

  // 4. Pregnancy Stage (Single Source of Truth derived strictly from LMP / Due Date / Revised Due Date)
  const pregnancyStage = useMemo<PregnancyStageInfo>(() => {
    return calculatePregnancyStage(userProfile, todayDateStr);
  }, [userProfile, todayDateStr]);

  const [trimesterTransitionNotice, setTrimesterTransitionNotice] = useState<{
    fromTrimester: PregnancyTrimester | null;
    toTrimester: PregnancyTrimester;
    changes: string[];
  } | null>(null);

  const [selectedTrimester, setSelectedTrimesterState] = useState<PregnancyTrimester>(() => {
    try {
      // Clear stale hardcoded trimester cache from prior builds
      localStorage.removeItem(STORAGE_KEY_LEGACY_TRIMESTER);
    } catch (e) {}
    return pregnancyStage.trimester || '2nd Trimester';
  });

  const setSelectedTrimester = (trimester: PregnancyTrimester) => {
    setSelectedTrimesterState(trimester);
  };

  // Keep selectedTrimester & cached profile weeks synced with calculated pregnancyStage (including past midnight)
  useEffect(() => {
    if (pregnancyStage.hasStageData && pregnancyStage.trimester && pregnancyStage.week !== null) {
      setSelectedTrimesterState(pregnancyStage.trimester);
      if (
        userProfile.weeksPregnant !== pregnancyStage.week ||
        (pregnancyStage.effectiveDueDate && userProfile.dueDate !== pregnancyStage.effectiveDueDate) ||
        (pregnancyStage.effectiveLmpDate && userProfile.lmpDate !== pregnancyStage.effectiveLmpDate)
      ) {
        updateUserProfile((prev) => ({
          ...prev,
          weeksPregnant: pregnancyStage.week!,
          pregnancyMonth: pregnancyStage.pregnancyMonth || prev.pregnancyMonth,
          lmpDate: pregnancyStage.effectiveLmpDate || prev.lmpDate,
          dueDate: pregnancyStage.effectiveDueDate || prev.dueDate
        }));
      }
    } else if (!pregnancyStage.hasStageData && !pregnancyStage.isPregnancyEnded && userProfile.weeksPregnant !== 0) {
      // Clear stale/assumed week when no valid LMP or due date exists
      updateUserProfile((prev) => ({
        ...prev,
        weeksPregnant: 0,
        pregnancyMonth: undefined
      }));
    }
  }, [
    pregnancyStage.hasStageData,
    pregnancyStage.isPregnancyEnded,
    pregnancyStage.trimester,
    pregnancyStage.week,
    pregnancyStage.pregnancyMonth,
    pregnancyStage.effectiveDueDate,
    pregnancyStage.effectiveLmpDate
  ]);

  const dismissTrimesterTransitionNotice = () => {
    setTrimesterTransitionNotice(null);
    if (pregnancyStage.trimester) {
      updateUserProfile({ lastAcknowledgedTrimester: pregnancyStage.trimester });
    }
  };

  // 5. Selected Day of the Week (defaults to today's day in local timezone)
  const getInitialDayOfWeek = (): DayOfWeek => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_DAY);
      if (saved && DAYS_OF_WEEK.includes(saved as DayOfWeek)) {
        return saved as DayOfWeek;
      }
    } catch (e) {}
    return getLocalDayOfWeek();
  };

  const [selectedDay, setSelectedDayState] = useState<DayOfWeek>(getInitialDayOfWeek);

  const setSelectedDay = (day: DayOfWeek) => {
    setSelectedDayState(day);
    try {
      localStorage.setItem(STORAGE_KEY_DAY, day);
    } catch (e) {}
  };

  // 6. Central Planned Meals (across all 7 days, strictly scoped by active account)
  const [meals, setMeals] = useState<PlannedMeal[]>(() => {
    try {
      const active = authService.getActiveUser();
      if (!active?.id) return [];
      const saved = localStorage.getItem(`meals_${active.id}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load meals from storage', e);
    }
    const loc = GlobalLocationService.getLocation();
    if (!loc.state || !userProfile.dietPreference) {
      return [];
    }
    return LocationNutritionEngine.generateLocationMealPlan(
      loc,
      userProfile.dietPreference,
      pregnancyStage.trimester || '2nd Trimester',
      {
        allergies: userProfile.allergies,
        medicalConditions: userProfile.medicalConditions,
        doctorAdvisedFoodsToAvoid: userProfile.doctorAdvisedFoodsToAvoid
      }
    );
  });

  // Save meals to UID-scoped localStorage whenever updated
  const persistMeals = (updatedMeals: PlannedMeal[]) => {
    setMeals(updatedMeals);
    try {
      if (currentUser?.id) {
        localStorage.setItem(`meals_${currentUser.id}`, JSON.stringify(updatedMeals));
      }
    } catch (e) {}
  };

  // Per-date meal check-ins map keyed by user ID + YYYY-MM-DD (never leaks across accounts)
  const [dailyMealCheckIns, setDailyMealCheckIns] = useState<DailyMealCheckInsMap>(() => {
    try {
      const active = authService.getActiveUser();
      if (!active?.id) return {};
      const saved = localStorage.getItem(`${STORAGE_KEY_DAILY_CHECKINS}_${active.id}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {}
    return {};
  });

  const getMealCheckInForDate = (meal: PlannedMeal, explicitDateStr?: string) => {
    const tz = getUserTimeZone(userProfile?.state || globalLocation?.state || 'Karnataka') || DEFAULT_USER_TIMEZONE;
    const dateStr = explicitDateStr || getDateForDayOfWeekInCurrentWeek(meal.day, undefined, tz);
    const checkIn = dailyMealCheckIns?.[dateStr]?.[meal.id] || null;
    const state = getMealWindowState(meal.category, dateStr, new Date(), tz, checkIn);
    return {
      status: state.status,
      canCheckNormally: state.canCheckNormally,
      canLogLate: state.canLogLate,
      canUncheck: state.canUncheck,
      label: state.label,
      dateStr,
      checkIn
    };
  };

  // 7. Regenerate location meal plan (respecting location, diet, allergies, medical conditions & trimester)
  const regenerateLocationMealPlan = (
    locationOverride?: GlobalLocationState,
    trimesterOverride?: PregnancyTrimester
  ) => {
    const loc = locationOverride || globalLocation;
    const trim = trimesterOverride || pregnancyStage.trimester || selectedTrimester;
    const newPlan = LocationNutritionEngine.generateLocationMealPlan(
      loc,
      userProfile.dietPreference,
      trim,
      {
        allergies: userProfile.allergies,
        medicalConditions: userProfile.medicalConditions,
        doctorAdvisedFoodsToAvoid: userProfile.doctorAdvisedFoodsToAvoid
      }
    );
    persistMeals(newPlan);
    try {
      const planKey = currentUser?.id
        ? `pregnutri_meal_plan_trimester_${currentUser.id}`
        : STORAGE_KEY_MEAL_PLAN_TRIMESTER;
      localStorage.setItem(planKey, trim);
    } catch (e) {}
  };

  // Automatically regenerate upcoming planned meals whenever the user's calculated trimester changes.
  // Never modifies past logs (loggedMeals, dailyWaterLogs, daily_meal_logs, or calendar_records).
  useEffect(() => {
    if (!pregnancyStage.hasStageData || !pregnancyStage.trimester) return;
    const activeTrimester = pregnancyStage.trimester;
    const planKey = currentUser?.id
      ? `pregnutri_meal_plan_trimester_${currentUser.id}`
      : STORAGE_KEY_MEAL_PLAN_TRIMESTER;

    let prevPlanTrimester: string | null = null;
    try {
      prevPlanTrimester = localStorage.getItem(planKey);
    } catch (e) {}

    if (prevPlanTrimester !== activeTrimester) {
      const newPlan = LocationNutritionEngine.generateLocationMealPlan(
        globalLocation,
        userProfile.dietPreference,
        activeTrimester,
        {
          allergies: userProfile.allergies,
          medicalConditions: userProfile.medicalConditions,
          doctorAdvisedFoodsToAvoid: userProfile.doctorAdvisedFoodsToAvoid
        }
      );
      persistMeals(newPlan);
      try {
        localStorage.setItem(planKey, activeTrimester);
      } catch (e) {}

      const acknowledged = userProfile.lastAcknowledgedTrimester;
      const priorTrimester =
        acknowledged && acknowledged !== activeTrimester
          ? acknowledged
          : prevPlanTrimester &&
            prevPlanTrimester !== activeTrimester &&
            (prevPlanTrimester === '1st Trimester' ||
              prevPlanTrimester === '2nd Trimester' ||
              prevPlanTrimester === '3rd Trimester')
          ? (prevPlanTrimester as PregnancyTrimester)
          : null;

      if (priorTrimester) {
        setTrimesterTransitionNotice({
          fromTrimester: priorTrimester,
          toTrimester: activeTrimester,
          changes: ICMR_NIN_2020_BASE_TARGETS[activeTrimester].transitionChanges
        });
      } else if (!acknowledged) {
        updateUserProfile({ lastAcknowledgedTrimester: activeTrimester });
      }
    } else if (
      userProfile.lastAcknowledgedTrimester &&
      userProfile.lastAcknowledgedTrimester !== activeTrimester
    ) {
      setTrimesterTransitionNotice({
        fromTrimester: userProfile.lastAcknowledgedTrimester,
        toTrimester: activeTrimester,
        changes: ICMR_NIN_2020_BASE_TARGETS[activeTrimester].transitionChanges
      });
    }
  }, [
    pregnancyStage.hasStageData,
    pregnancyStage.trimester,
    currentUser?.id,
    globalLocation.state,
    userProfile.dietPreference,
    userProfile.lastAcknowledgedTrimester
  ]);

  // 8. Add food to plan (Centralized handler - keeps planned meals and logged meals synchronized)
  const addFoodToPlan = ({
    food,
    day,
    category,
    servings = 1,
    customPortion
  }: AddFoodToPlanPayload) => {
    const foodId = (food as any).id || `custom-${Date.now()}`;
    const foodName = (food as any).name;
    const unitCal = (food as any).calories || 0;
    const unitProt = (food as any).protein || 0;
    const unitIr = (food as any).iron || 0;
    const unitCalc = (food as any).calcium || 0;
    const unitFol = (food as any).folate || 0;
    const unitCarbs = (food as any).carbohydrates || (food as any).carbs || Math.round((unitCal * 0.55) / 4);
    const unitFat = (food as any).fat || Math.round((unitCal * 0.25) / 9);
    const unitFiber = (food as any).fiber || Math.round(unitProt * 0.4);
    const portionStr = customPortion || (food as any).servingSize || `${servings} ${servings === 1 ? 'Serving' : 'Servings'}`;

    const todayDateStr = getLocalTodayDateString();
    const todayDayName = getLocalDayOfWeek();
    let assignedId = `meal-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

    // 1. Update planned meals
    setMeals((prev) => {
      const existingIndex = prev.findIndex(
        (m) =>
          m.day === day &&
          m.category === category &&
          ((m.foodId && m.foodId === foodId) ||
            m.name.toLowerCase().trim() === foodName.toLowerCase().trim())
      );

      if (existingIndex >= 0) {
        const existing = prev[existingIndex];
        assignedId = existing.id;
        const newServings = (existing.servings || 1) + servings;
        const baseCal = existing.unitCalories || (existing.calories / (existing.servings || 1));
        const baseProt = existing.unitProtein || (existing.protein / (existing.servings || 1));
        const baseIr = existing.unitIron || (existing.iron / (existing.servings || 1));
        const baseCalc = existing.unitCalcium || (existing.calcium / (existing.servings || 1));
        const baseFol = existing.unitFolate || (existing.folate / (existing.servings || 1));

        const updatedMeal: PlannedMeal = {
          ...existing,
          servings: newServings,
          portion: `${newServings} Servings`,
          calories: Math.round(baseCal * newServings),
          protein: Number((baseProt * newServings).toFixed(1)),
          iron: Number((baseIr * newServings).toFixed(1)),
          calcium: Math.round(baseCalc * newServings),
          folate: Math.round(baseFol * newServings)
        };

        const updated = [...prev];
        updated[existingIndex] = updatedMeal;
        try {
          localStorage.setItem(STORAGE_KEY_MEALS, JSON.stringify(updated));
        } catch (e) {}
        return updated;
      }

      const newMeal: PlannedMeal = {
        id: assignedId,
        day,
        category,
        name: foodName,
        portion: portionStr,
        calories: Math.round(unitCal * servings),
        protein: Number((unitProt * servings).toFixed(1)),
        iron: Number((unitIr * servings).toFixed(1)),
        calcium: Math.round(unitCalc * servings),
        folate: Math.round(unitFol * servings),
        isCompleted: false,
        foodId: foodId,
        servings: servings,
        unitCalories: unitCal,
        unitProtein: unitProt,
        unitIron: unitIr,
        unitCalcium: unitCalc,
        unitFolate: unitFol
      };

      const updated = [...prev, newMeal];
      try {
        localStorage.setItem(STORAGE_KEY_MEALS, JSON.stringify(updated));
        if (currentUser?.id) {
          localStorage.setItem(`meals_${currentUser.id}`, JSON.stringify(updated));
        }
      } catch (e) {}
      return updated;
    });
  };

  // 9. Remove meal (removes from planned and logged meals)
  const removeMeal = (mealId: string) => {
    setMeals((prev) => {
      const updated = prev.filter((m) => m.id !== mealId);
      try {
        localStorage.setItem(STORAGE_KEY_MEALS, JSON.stringify(updated));
        if (currentUser?.id) {
          localStorage.setItem(`meals_${currentUser.id}`, JSON.stringify(updated));
        }
      } catch (e) {}
      return updated;
    });
    setLoggedMeals((prev) => {
      const updated = prev.filter((m) => m.id !== mealId && m.id !== `meal-log-${mealId}`);
      try {
        localStorage.setItem(STORAGE_KEY_LOGGED_MEALS, JSON.stringify(updated));
        if (currentUser?.id) {
          localStorage.setItem(`logged_meals_${currentUser.id}`, JSON.stringify(updated));
        }
      } catch (e) {}
      return updated;
    });
  };

  // 10. Update meal servings
  const updateMealServings = (mealId: string, servings: number) => {
    if (servings <= 0) {
      removeMeal(mealId);
      return;
    }

    setMeals((prev) => {
      const updated = prev.map((m) => {
        if (m.id !== mealId) return m;
        const currentServings = m.servings || 1;
        const baseCal = m.unitCalories || (m.calories / currentServings);
        const baseProt = m.unitProtein || (m.protein / currentServings);
        const baseIr = m.unitIron || (m.iron / currentServings);
        const baseCalc = m.unitCalcium || (m.calcium / currentServings);
        const baseFol = m.unitFolate || (m.folate / currentServings);

        return {
          ...m,
          servings,
          portion: `${servings} ${servings === 1 ? 'Serving' : 'Servings'}`,
          calories: Math.round(baseCal * servings),
          protein: Number((baseProt * servings).toFixed(1)),
          iron: Number((baseIr * servings).toFixed(1)),
          calcium: Math.round(baseCalc * servings),
          folate: Math.round(baseFol * servings)
        };
      });
      try {
        localStorage.setItem(STORAGE_KEY_MEALS, JSON.stringify(updated));
        if (currentUser?.id) {
          localStorage.setItem(`meals_${currentUser.id}`, JSON.stringify(updated));
        }
      } catch (e) {}
      return updated;
    });
  };

  // 11. Toggle meal completed / consumed (strictly keyed by YYYY-MM-DD in user timezone + meal window)
  const toggleMealCompleted = (
    mealId: string,
    options?: { dateStr?: string; loggedLate?: boolean }
  ) => {
    const tz = getUserTimeZone(userProfile?.state || globalLocation?.state || 'Karnataka') || DEFAULT_USER_TIMEZONE;
    const meal = meals.find((m) => m.id === mealId);
    if (!meal) return;

    const targetDateStr =
      options?.dateStr || getDateForDayOfWeekInCurrentWeek(meal.day, undefined, tz);
    const existingEntry = dailyMealCheckIns?.[targetDateStr]?.[mealId] || null;
    const windowState = getMealWindowState(meal.category, targetDateStr, new Date(), tz, existingEntry);

    // Prevent checking off upcoming meals before their window opens
    if (!existingEntry?.completed && windowState.status === 'upcoming') {
      return;
    }

    // If missed and user did not confirm late log, only log late when explicitly requested or clicked
    const isNowCompleted = !(existingEntry && existingEntry.completed && existingEntry.dateStr === targetDateStr);
    const isLate = Boolean(
      isNowCompleted && (options?.loggedLate || windowState.status === 'missed')
    );
    const completedAtIso = new Date().toISOString();
    const todayTimeStr = getLocalTimeString(new Date(), tz);
    const currentUid = currentUser?.id || 'guest';

    setDailyMealCheckIns((prev) => {
      const nextDayMap = { ...(prev[targetDateStr] || {}) };
      if (isNowCompleted) {
        nextDayMap[mealId] = {
          mealId,
          dateStr: targetDateStr,
          completed: true,
          loggedLate: isLate,
          completedAt: completedAtIso
        };
      } else {
        delete nextDayMap[mealId];
      }
      const nextAll: DailyMealCheckInsMap = {
        ...prev,
        [targetDateStr]: nextDayMap
      };
      try {
        localStorage.setItem(STORAGE_KEY_DAILY_CHECKINS, JSON.stringify(nextAll));
        if (currentUser?.id) {
          localStorage.setItem(`${STORAGE_KEY_DAILY_CHECKINS}_${currentUser.id}`, JSON.stringify(nextAll));
        }
      } catch {}
      return nextAll;
    });

    // NOTE: Meal Plan check-ins remain strictly separate from Food Log.
    // A planned dish only enters `loggedMeals` when the user explicitly confirms "I ate this"
    // with the real eaten time, portion, and optional photo.
    if (!isNowCompleted) {
      // Optionally unchecking a plan check-in does NOT silently delete a user-confirmed food log.
    }
  };

  // 12. Clear day meals
  const clearDayMeals = (day: DayOfWeek) => {
    setMeals((prev) => {
      const updated = prev.filter((m) => m.day !== day);
      try {
        localStorage.setItem(STORAGE_KEY_MEALS, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
  };

  // 13. Water intake & Daily logs (Strictly per-user keyed, starts at 0 for new accounts)
  const [dailyWaterLogs, setDailyWaterLogs] = useState<Record<string, number>>(() => {
    try {
      const active = authService.getActiveUser();
      if (!active?.id) return {};
      const saved = localStorage.getItem(`daily_water_${active.id}`);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {};
  });

  const waterIntakeMl = dailyWaterLogs[todayDateStr] || 0;

  const updateWaterIntake = (amountMl: number) => {
    const validAmount = Math.max(0, amountMl);
    const today = getLocalDateString(new Date(), userTimeZone);
    setDailyWaterLogs((prev) => {
      const updated = { ...prev, [today]: validAmount };
      try {
        localStorage.setItem(STORAGE_KEY_DAILY_WATER_LOGS, JSON.stringify(updated));
        if (currentUser?.id) {
          localStorage.setItem(`daily_water_${currentUser.id}`, JSON.stringify(updated));
        }
      } catch (e) {}
      return updated;
    });
    try {
      localStorage.setItem(STORAGE_KEY_WATER, String(validAmount));
    } catch (e) {}
    if (currentUser) {
      authService.saveUserWaterData(currentUser.id, validAmount);
    }
  };

  const logWaterForDate = (dateStr: string, amountMl: number) => {
    const validAmount = Math.max(0, amountMl);
    setDailyWaterLogs((prev) => {
      const updated = { ...prev, [dateStr]: validAmount };
      try {
        localStorage.setItem(STORAGE_KEY_DAILY_WATER_LOGS, JSON.stringify(updated));
        if (currentUser?.id) {
          localStorage.setItem(`daily_water_${currentUser.id}`, JSON.stringify(updated));
        }
      } catch (e) {}
      return updated;
    });
  };

  const [waterReminderSettings, setWaterReminderSettings] = useState<{
    enabled: boolean;
    intervalMinutes: number;
    scheduleType?: '1hour' | '2hours' | '3hours' | 'custom';
    customMinutes?: number;
    soundEnabled: boolean;
  }>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_WATER_SETTINGS);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          enabled: parsed.enabled ?? true,
          intervalMinutes: parsed.intervalMinutes ?? 60,
          scheduleType:
            parsed.scheduleType ??
            (parsed.intervalMinutes === 180
              ? '3hours'
              : parsed.intervalMinutes === 120
              ? '2hours'
              : parsed.intervalMinutes === 45
              ? 'custom'
              : '1hour'),
          customMinutes: parsed.customMinutes ?? 45,
          soundEnabled: parsed.soundEnabled ?? true
        };
      }
    } catch (e) {}
    return {
      enabled: true,
      intervalMinutes: 60,
      scheduleType: '1hour',
      customMinutes: 45,
      soundEnabled: true
    };
  });

  const [activeWaterAlert, setActiveWaterAlert] = useState<{ visible: boolean; timestamp: number } | null>(null);
  const [activeReminderAlert, setActiveReminderAlert] = useState<ActiveMaternalAlert | null>(null);

  const dismissWaterAlert = () => {
    setActiveWaterAlert(null);
  };

  const dismissReminderAlert = () => {
    setActiveReminderAlert(null);
    setActiveWaterAlert(null);
  };

  const triggerTestWaterReminder = async (overrideSound?: boolean): Promise<boolean> => {
    waterSoundService.initOrUnlockAudio();
    const shouldPlaySound =
      overrideSound !== undefined
        ? overrideSound
        : waterReminderSettings.enabled && waterReminderSettings.soundEnabled;

    let played = false;
    if (shouldPlaySound) {
      played = await waterSoundService.playWaterReminderSound();
    }
    setActiveWaterAlert({ visible: true, timestamp: Date.now() });
    setActiveReminderAlert({
      type: 'water',
      title: 'Water Intake Reminder',
      message: 'Time to drink a fresh glass of water. Maintain healthy amniotic fluid for baby and mother.',
      subtext: 'Recommended: 250 ml (1 full glass)',
      timestamp: Date.now()
    });
    return played;
  };

  const updateWaterReminder = (settings: {
    enabled?: boolean;
    intervalMinutes?: number;
    scheduleType?: '1hour' | '2hours' | '3hours' | 'custom';
    customMinutes?: number;
    soundEnabled?: boolean;
  }) => {
    waterSoundService.initOrUnlockAudio();

    setWaterReminderSettings((prev) => {
      const updated = {
        ...prev,
        ...settings,
        soundEnabled: settings.soundEnabled !== undefined ? settings.soundEnabled : (prev.soundEnabled ?? true)
      };
      try {
        localStorage.setItem(STORAGE_KEY_WATER_SETTINGS, JSON.stringify(updated));
        localStorage.setItem(STORAGE_KEY_WATER_REMINDER_TIME, String(Date.now()));
      } catch (e) {}
      if (currentUser) {
        authService.saveUserWaterReminder(currentUser.id, updated);
      }
      return updated;
    });
  };

  const recordDeliveryOrEndTracking = ({
    status,
    deliveryDate
  }: {
    status: 'delivered' | 'ended';
    deliveryDate?: string;
  }) => {
    setActiveWaterAlert(null);
    setActiveReminderAlert(null);
    setTrimesterTransitionNotice(null);
    updateUserProfile((prev) => ({
      ...prev,
      pregnancyStatus: status,
      deliveryDate: status === 'delivered' ? deliveryDate || todayDateStr : undefined,
      endedAt: new Date().toISOString()
    }));
  };

  const resumePregnancyTracking = ({
    lmpDate,
    dueDate,
    revisedDueDate
  }: {
    lmpDate?: string;
    dueDate?: string;
    revisedDueDate?: string;
  }) => {
    const nextStage = calculatePregnancyStage(
      { lmpDate, dueDate, revisedDueDate, pregnancyStatus: 'active' },
      todayDateStr
    );
    updateUserProfile((prev) => ({
      ...prev,
      pregnancyStatus: 'active',
      deliveryDate: undefined,
      endedAt: undefined,
      lmpDate: nextStage.effectiveLmpDate || lmpDate || '',
      dueDate: nextStage.effectiveDueDate || dueDate || '',
      revisedDueDate: revisedDueDate || '',
      weeksPregnant: nextStage.week || 0,
      pregnancyMonth: nextStage.pregnancyMonth || undefined,
      lastAcknowledgedTrimester: nextStage.trimester || prev.lastAcknowledgedTrimester
    }));
  };

  // Automated background interval checker for:
  // 1. Water intake reminders
  // 2. 5 maternal meal intervals (Breakfast, Mid-Morning Snack, Lunch, Evening Snack, Dinner)
  // 3. Prenatal doctor visit appointments
  useEffect(() => {
    // Stop all pregnancy reminders immediately if delivery was recorded or tracking ended
    if (pregnancyStage.isPregnancyEnded) {
      return;
    }

    const now = currentLiveTimestamp;
    const todayStr = getLocalDateString(new Date(now), userTimeZone);

    // 1. Water Cadence Check
    if (waterReminderSettings.enabled) {
      try {
        const lastTsStr = localStorage.getItem(STORAGE_KEY_WATER_REMINDER_TIME);
        let lastTs = lastTsStr ? Number(lastTsStr) : 0;
        const intervalMs = Math.max(15, waterReminderSettings.intervalMinutes || 60) * 60 * 1000;

        if (!lastTs) {
          lastTs = now;
          localStorage.setItem(STORAGE_KEY_WATER_REMINDER_TIME, String(now));
        } else if (now - lastTs >= intervalMs) {
          localStorage.setItem(STORAGE_KEY_WATER_REMINDER_TIME, String(now));

          const dedupeKey = `water_${todayStr}_${Math.floor(now / (15 * 60 * 1000))}`;
          notificationService.sendNotification(
            dedupeKey,
            '💧 Maternal Hydration Reminder',
            {
              body: 'Time to drink a fresh glass of water. Maintain healthy amniotic fluid for baby and mother.',
              cooldownSeconds: 120
            }
          );

          if (waterReminderSettings.soundEnabled) {
            waterSoundService.playWaterReminderSound().catch(() => {});
          }

          setActiveReminderAlert({
            type: 'water',
            title: 'Water Intake Reminder',
            message: 'Time to drink a fresh glass of water. Maintain healthy amniotic fluid for baby and mother.',
            subtext: 'Recommended: 250 ml (1 full glass)',
            timestamp: now
          });
          setActiveWaterAlert({ visible: true, timestamp: now });
        }
      } catch (e) {}
    }

    // 2. Five Maternal Meal Reminders Check
    const mealSettings = userProfile.mealReminderSettings;
    const mealsList: { key: keyof MealReminderSettings; label: string; defaultTime: string }[] = [
      { key: 'breakfast', label: 'Breakfast', defaultTime: '08:00' },
      { key: 'morningSnack', label: 'Mid-Morning Snack', defaultTime: '10:30' },
      { key: 'lunch', label: 'Lunch', defaultTime: '13:00' },
      { key: 'eveningSnack', label: 'Evening Snack', defaultTime: '17:00' },
      { key: 'dinner', label: 'Dinner', defaultTime: '20:00' }
    ];

    for (const m of mealsList) {
      const itemConfig = mealSettings?.[m.key];
      const isEnabled = itemConfig ? (itemConfig as any).enabled !== false : true;
      if (!isEnabled) continue;

      const timeStr = (itemConfig as any)?.time || m.defaultTime;
      const [h, min] = timeStr.split(':').map((v: string) => parseInt(v, 10) || 0);
      const scheduledMs = parseTimeInTimeZone(todayStr, h, min, userTimeZone);

      // Only trigger if scheduled time has arrived and is within 10 minutes (not long-passed!)
      if (now >= scheduledMs && now - scheduledMs < 10 * 60 * 1000) {
        const dedupeKey = `meal_${m.key}_${todayStr}`;
        const storageKey = `pregnutri_alert_ts_${dedupeKey}`;
        const alreadyFired = localStorage.getItem(storageKey);

        if (!alreadyFired) {
          notificationService.sendNotification(
            dedupeKey,
            `🍽️ Maternal ${m.label} Reminder`,
            {
              body: `It is time for your scheduled ${m.label.toLowerCase()}. Track your meal to ensure optimal pregnancy nutrition.`,
              cooldownSeconds: 3600
            }
          );

          if (waterReminderSettings.soundEnabled) {
            waterSoundService.playWaterReminderSound().catch(() => {});
          }

          setActiveReminderAlert({
            type: 'meal',
            mealKey: m.key,
            title: `Maternal ${m.label} Reminder`,
            message: `Time for your scheduled ${m.label.toLowerCase()} to nourish your baby and maintain maternal vitality.`,
            subtext: `Scheduled for ${timeStr} • ${m.label}`,
            timestamp: now
          });
        }
      }
    }

    // 3. Prenatal Doctor Visit Reminder Check
    if (userProfile.nextDoctorVisit?.date && userProfile.nextDoctorVisit.reminderEnabled !== false) {
      const visitDate = userProfile.nextDoctorVisit.date;
      const visitTime = userProfile.nextDoctorVisit.time || '10:00';
      const [dh, dmin] = visitTime.split(':').map((v: string) => parseInt(v, 10) || 0);
      const apptMs = parseTimeInTimeZone(visitDate, dh, dmin, userTimeZone);

      if (apptMs > now) {
        const advance24h = apptMs - 24 * 60 * 60 * 1000;
        if (now >= advance24h && now - advance24h < 2 * 60 * 60 * 1000) {
          const dedupeKey = `doctor_24h_${visitDate}_${visitTime}`;
          const storageKey = `pregnutri_alert_ts_${dedupeKey}`;
          if (!localStorage.getItem(storageKey)) {
            notificationService.sendNotification(
              dedupeKey,
              '📅 Prenatal Doctor Visit Tomorrow',
              {
                body: `Reminder: Prenatal checkup scheduled tomorrow at ${visitTime} with ${userProfile.nextDoctorVisit.doctorName || 'Doctor'}.`,
                cooldownSeconds: 86400
              }
            );

            setActiveReminderAlert({
              type: 'doctor',
              title: 'Doctor Visit Tomorrow',
              message: `You have an upcoming prenatal checkup tomorrow at ${visitTime} with ${userProfile.nextDoctorVisit.doctorName || 'your doctor'}.`,
              subtext: userProfile.nextDoctorVisit.hospitalName ? `Hospital: ${userProfile.nextDoctorVisit.hospitalName}` : undefined,
              timestamp: now
            });
          }
        }
      }
    }
  }, [
    pregnancyStage.isPregnancyEnded,
    currentLiveTimestamp,
    userTimeZone,
    waterReminderSettings.enabled,
    waterReminderSettings.intervalMinutes,
    waterReminderSettings.soundEnabled,
    userProfile.mealReminderSettings,
    userProfile.nextDoctorVisit
  ]);

  // Recalculate upcoming reminders dynamically from actual current time and saved schedules
  const nextUpcomingReminder = useMemo<UpcomingReminderInfo>(() => {
    if (pregnancyStage.isPregnancyEnded) {
      return {
        type: 'none',
        label: 'Pregnancy tracking paused',
        timeStr: '',
        targetMs: 0,
        minutesRemaining: 0
      };
    }
    const lastTs = Number(localStorage.getItem(STORAGE_KEY_WATER_REMINDER_TIME) || 0);
    return calculateNextUpcomingReminder(
      waterReminderSettings,
      userProfile.mealReminderSettings,
      userProfile.nextDoctorVisit,
      lastTs,
      userTimeZone
    );
  }, [
    pregnancyStage.isPregnancyEnded,
    currentLiveTimestamp,
    waterReminderSettings,
    userProfile.mealReminderSettings,
    userProfile.nextDoctorVisit,
    userTimeZone
  ]);

  // Auth Action Handlers
  const handleAuthSuccess = async (user: AuthUser, needsProfileSetup: boolean) => {
    setCurrentUser(user);

    // CRITICAL SECURITY CHECK: Block entry to dashboard if phone is not verified
    if (!user.phoneVerified || user.onboardingStatus === 'phone_verification_pending') {
      console.warn('[handleAuthSuccess] Access to dashboard blocked: phone verification pending for user:', user.id);
      setIsAuthModalOpen(true);
      setIsProfileSetupModalOpen(false);
      return;
    }

    setIsAuthModalOpen(false);
    // Always clear previous account's in-memory records when switching accounts or onboarding a new user
    const resetAccountState = () => {
      setMeals([]);
      setLoggedMeals([]);
      setDailyWaterLogs({});
      setDailyMealCheckIns({});
      setWeightRecords([]);
      setClinicalReports([]);
      try {
        localStorage.removeItem(STORAGE_KEY_PROFILE);
        localStorage.removeItem(STORAGE_KEY_MEALS);
        localStorage.removeItem(STORAGE_KEY_LOGGED_MEALS);
        localStorage.removeItem(STORAGE_KEY_DAILY_CHECKINS);
        localStorage.removeItem(STORAGE_KEY_DAILY_WATER_LOGS);
        localStorage.removeItem(STORAGE_KEY_WATER);
        localStorage.removeItem(STORAGE_KEY_WEIGHT);
        localStorage.removeItem(STORAGE_KEY_REPORTS);
        localStorage.removeItem('pregnutri_read_notifs_v1');
      } catch {}
    };

    if (needsProfileSetup) {
      resetAccountState();
      const clearedLoc = GlobalLocationService.getInstance().clearLocation();
      setGlobalLocation(clearedLoc);
      const initialProfileForUser: UserProfile = {
        ...INITIAL_USER_PROFILE,
        name: user.name,
        phoneVerified: true,
        onboardingStatus: 'active',
        email: user.emailOrPhone.includes('@') ? user.emailOrPhone : undefined,
        mobileNumber: user.phoneNumber || (!user.emailOrPhone.includes('@') ? user.emailOrPhone : undefined)
      };
      setUserProfile(initialProfileForUser);
      try {
        localStorage.setItem(`profile_${user.id}`, JSON.stringify(initialProfileForUser));
      } catch (e) {}
      setIsProfileSetupModalOpen(true);
    } else {
      resetAccountState();
      // Hydrate only this user's UID-scoped records
      try {
        const uw = localStorage.getItem(`daily_water_${user.id}`);
        if (uw) setDailyWaterLogs(JSON.parse(uw));
        const uc = localStorage.getItem(`${STORAGE_KEY_DAILY_CHECKINS}_${user.id}`);
        if (uc) setDailyMealCheckIns(JSON.parse(uc));
        const uwt = localStorage.getItem(`${STORAGE_KEY_WEIGHT}_${user.id}`);
        if (uwt) {
          const pw = JSON.parse(uwt);
          if (Array.isArray(pw)) setWeightRecords(pw);
        }
        const ur = localStorage.getItem(`${STORAGE_KEY_REPORTS}_${user.id}`);
        if (ur) {
          const pr = JSON.parse(ur);
          if (Array.isArray(pr)) setClinicalReports(pr);
        }
      } catch {}
      setIsProfileSetupModalOpen(false);
      let loadedProfile: UserProfile | null = null;
      let loadedLocation: GlobalLocationState | null = null;

      // 1. Check user-specific localStorage cache
      try {
        const cached = localStorage.getItem(`profile_${user.id}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed && parsed.name) {
            loadedProfile = sanitizeUserProfile(parsed);
          }
        }
      } catch (e) {}

      // 2. Check Firestore
      if (!loadedProfile) {
        try {
          const snap = await firestoreService.getDoc('users', user.id);
          if (snap.exists()) {
            const data = snap.data();
            if (data && data.name) {
              loadedProfile = sanitizeUserProfile({
                ...INITIAL_USER_PROFILE,
                ...data
              });
            }
          }
        } catch (e) {}
      }

      // 3. Check authService account
      const activeAccount = authService.getActiveUser();
      if (!loadedProfile && activeAccount?.profile) {
        loadedProfile = sanitizeUserProfile(activeAccount.profile);
      }
      if (activeAccount?.location) {
        loadedLocation = activeAccount.location;
      }

      if (loadedProfile) {
        const recalculated = calculatePregnancyStage(loadedProfile, todayDateStr);
        const normalizedProfile: UserProfile = recalculated.hasStageData
          ? {
              ...loadedProfile,
              weeksPregnant: recalculated.week || 0,
              pregnancyMonth: recalculated.pregnancyMonth || loadedProfile.pregnancyMonth,
              lmpDate: recalculated.effectiveLmpDate || loadedProfile.lmpDate,
              dueDate: recalculated.effectiveDueDate || loadedProfile.dueDate
            }
          : {
              ...loadedProfile,
              weeksPregnant: 0,
              pregnancyMonth: undefined
            };
        setUserProfile(normalizedProfile);
        try {
          localStorage.removeItem(STORAGE_KEY_LEGACY_TRIMESTER);
          localStorage.setItem(`profile_${user.id}`, JSON.stringify(normalizedProfile));
        } catch (e) {}
      } else {
        const fallbackProf: UserProfile = {
          ...INITIAL_USER_PROFILE,
          name: user.name,
          email: user.emailOrPhone.includes('@') ? user.emailOrPhone : undefined,
          mobileNumber: !user.emailOrPhone.includes('@') ? user.emailOrPhone : undefined
        };
        setUserProfile(fallbackProf);
      }

      if (loadedLocation) {
        updateLocation(loadedLocation);
      }
      if (activeAccount?.waterIntakeMl !== undefined) {
        updateWaterIntake(activeAccount.waterIntakeMl);
      }
      if (activeAccount?.waterReminderSettings) {
        setWaterReminderSettings({
          enabled: activeAccount.waterReminderSettings.enabled ?? true,
          intervalMinutes: activeAccount.waterReminderSettings.intervalMinutes ?? 60,
          scheduleType: activeAccount.waterReminderSettings.scheduleType ?? '1hour',
          customMinutes: activeAccount.waterReminderSettings.customMinutes ?? 45,
          soundEnabled: activeAccount.waterReminderSettings.soundEnabled ?? true
        });
      }

      // Load user-specific meals (only if trimester matches; otherwise trimester effect regenerates upcoming meals)
      try {
        const effectiveProfile = loadedProfile || INITIAL_USER_PROFILE;
        const userStage = calculatePregnancyStage(effectiveProfile, todayDateStr);
        const storedPlanTrim = localStorage.getItem(`pregnutri_meal_plan_trimester_${user.id}`);
        const userMealsStr = localStorage.getItem(`meals_${user.id}`);
        if (
          userMealsStr &&
          (!userStage.trimester || !storedPlanTrim || storedPlanTrim === userStage.trimester)
        ) {
          const parsedMeals = JSON.parse(userMealsStr);
          if (Array.isArray(parsedMeals) && parsedMeals.length > 0) {
            setMeals(parsedMeals);
          }
        }
        const userLogsStr = localStorage.getItem(`logged_meals_${user.id}`);
        if (userLogsStr) {
          const parsedLogs = JSON.parse(userLogsStr);
          if (Array.isArray(parsedLogs)) {
            setLoggedMeals(parsedLogs);
          }
        }
      } catch (e) {}
    }
  };

  const saveInitialProfileSetup = async (profile: UserProfile, location: GlobalLocationState) => {
    const recalculated = calculatePregnancyStage(profile, todayDateStr);
    const syncedProfile: UserProfile = {
      ...profile,
      lmpDate: recalculated.effectiveLmpDate || profile.lmpDate || '',
      dueDate: recalculated.effectiveDueDate || profile.dueDate || '',
      revisedDueDate: profile.revisedDueDate || '',
      pregnancyStatus: profile.pregnancyStatus || 'active',
      weeksPregnant: recalculated.week || 0,
      pregnancyMonth: recalculated.pregnancyMonth || undefined,
      lastAcknowledgedTrimester: recalculated.trimester || profile.lastAcknowledgedTrimester
    };

    if (currentUser) {
      authService.saveCompleteUserProfile(currentUser.id, syncedProfile, location);
      setCurrentUser({ ...currentUser, hasCompletedProfile: true, name: syncedProfile.name });
      try {
        localStorage.removeItem(STORAGE_KEY_LEGACY_TRIMESTER);
        localStorage.setItem(`profile_${currentUser.id}`, JSON.stringify(syncedProfile));
        await firestoreService.setDoc('users', currentUser.id, {
          uid: currentUser.id,
          name: syncedProfile.name,
          email: syncedProfile.email || (currentUser.emailOrPhone.includes('@') ? currentUser.emailOrPhone : ''),
          phone: syncedProfile.mobileNumber || (!currentUser.emailOrPhone.includes('@') ? currentUser.emailOrPhone : ''),
          age: syncedProfile.age,
          weeksPregnant: syncedProfile.weeksPregnant,
          pregnancyMonth: syncedProfile.pregnancyMonth ?? null,
          lmpDate: syncedProfile.lmpDate || '',
          dueDate: syncedProfile.dueDate || '',
          revisedDueDate: syncedProfile.revisedDueDate || '',
          pregnancyStatus: syncedProfile.pregnancyStatus || 'active',
          heightCm: syncedProfile.heightCm,
          currentWeightKg: syncedProfile.currentWeightKg,
          prePregnancyWeightKg: syncedProfile.prePregnancyWeightKg,
          dietPreference: syncedProfile.dietPreference,
          state: syncedProfile.state,
          district: syncedProfile.district,
          taluk: syncedProfile.taluk,
          village: syncedProfile.village,
          pincode: syncedProfile.pincode,
          allergies: syncedProfile.allergies,
          updatedAt: new Date().toISOString()
        });
      } catch (err) {
        console.warn('Firestore sync failed', err);
      }
    }
    setUserProfile(syncedProfile);
    updateLocation(location);
    setIsProfileSetupModalOpen(false);
  };

  const logout = async () => {
    try {
      await auth.signOut();
    } catch (e) {
      console.warn('Error during Firebase signOut', e);
    }
    authService.logout();
    setCurrentUser(null);
    setUserProfile({ ...INITIAL_USER_PROFILE });
    setMeals([]);
    setLoggedMeals([]);
    setDailyWaterLogs({});
    setDailyMealCheckIns({});
    setWeightRecords([]);
    setClinicalReports([]);
    setMedications([]);
    setGlobalLocation(GlobalLocationService.getInstance().clearLocation());
    try {
      localStorage.removeItem(STORAGE_KEY_PROFILE);
      localStorage.removeItem(STORAGE_KEY_MEALS);
      localStorage.removeItem(STORAGE_KEY_WATER);
      localStorage.removeItem(STORAGE_KEY_DAILY_WATER_LOGS);
      localStorage.removeItem(STORAGE_KEY_DAILY_CHECKINS);
      localStorage.removeItem(STORAGE_KEY_LOGGED_MEALS);
      localStorage.removeItem(STORAGE_KEY_WEIGHT);
      localStorage.removeItem(STORAGE_KEY_REPORTS);
      localStorage.removeItem(STORAGE_KEY_MEDS);
      localStorage.removeItem('pregnutri_ai_chat_history_v2');
      localStorage.removeItem('pregnutri_read_notifs_v1');
      localStorage.removeItem('pregnutri_global_location_v3');
    } catch (e) {}
    setIsAuthModalOpen(true);
  };

  // Next Doctor Visit Updater
  const updateDoctorVisit = (visit: NonNullable<UserProfile['nextDoctorVisit']>) => {
    updateUserProfile((prev) => ({
      ...prev,
      nextDoctorVisit: visit,
      doctorDetails: {
        ...prev.doctorDetails,
        name: visit.doctorName || prev.doctorDetails.name,
        hospital: visit.hospitalName || prev.doctorDetails.hospital,
        nextAppointmentDate: visit.date,
        nextAppointmentTime: visit.time
      }
    }));
  };

  // Health Checklist
  const DEFAULT_HEALTH_CHECKLIST = [
    { id: 'chk-1', text: 'Daily Prenatal Folic Acid & Iron tablet taken', completed: true },
    { id: 'chk-2', text: 'Drank at least 2.5 Litres of safe water', completed: false },
    { id: 'chk-3', text: '30-minute gentle maternal walk or doctor-approved yoga', completed: false },
    { id: 'chk-4', text: 'Consumed calcium & protein snack (Curd / Ragi / Paneer / Egg)', completed: false },
    { id: 'chk-5', text: 'Blood Pressure / Pulse normal & had 8 hours sleep', completed: true }
  ];

  const [healthChecklist, setHealthChecklist] = useState<{ id: string; text: string; completed: boolean }[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CHECKLIST);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return DEFAULT_HEALTH_CHECKLIST;
  });

  const toggleHealthChecklistItem = (id: string) => {
    setHealthChecklist((prev) => {
      const updated = prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      );
      try {
        localStorage.setItem(STORAGE_KEY_CHECKLIST, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
  };

  // 14. Scanned & User-Confirmed Logged Meals (with non-destructive migration)
  const [migrationReport, setMigrationReport] = useState<MigrationReport | null>(null);
  const [loggedMeals, setLoggedMeals] = useState<LoggedMealRecord[]>(() => {
    try {
      const active = authService.getActiveUser();
      if (!active?.id) return [];
      const userKey = `logged_meals_${active.id}`;
      const saved = localStorage.getItem(userKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const { migrated, report } = migrateMealLogs(
            parsed as MigratedMealRecord[],
            active.id,
            DEFAULT_TIMEZONE
          );
          if (report.flaggedCount > 0) {
            try {
              localStorage.setItem(userKey, JSON.stringify(migrated));
            } catch {}
          }
          return migrated as LoggedMealRecord[];
        }
      }
    } catch {}
    return [];
  });

  // Record migration report once on mount / user switch so UI can inform the user honestly
  useEffect(() => {
    try {
      if (!currentUser?.id) {
        setMigrationReport(null);
        return;
      }
      const activeId = currentUser.id;
      const userKey = `logged_meals_${activeId}`;
      const saved = localStorage.getItem(userKey);
      if (!saved) {
        setMigrationReport(null);
        return;
      }
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return;
      const alreadyHidden = parsed.filter(
        (m: any) => m?.hiddenFromHistory || String(m?.source || '').toLowerCase() === 'system_generated'
      ).length;
      const { migrated, report } = migrateMealLogs(
        parsed as MigratedMealRecord[],
        activeId,
        DEFAULT_TIMEZONE
      );
      if (report.flaggedCount > alreadyHidden) {
        try {
          if (currentUser?.id) {
            localStorage.setItem(`logged_meals_${currentUser.id}`, JSON.stringify(migrated));
          }
        } catch {}
        setLoggedMeals(migrated as LoggedMealRecord[]);
      }
      if (report.flaggedCount > 0) {
        setMigrationReport(report);
      }
    } catch {}
  }, [currentUser?.id]);

  const persistLoggedMeals = (updated: LoggedMealRecord[]) => {
    try {
      if (currentUser?.id) {
        localStorage.setItem(`logged_meals_${currentUser.id}`, JSON.stringify(updated));
      }
    } catch {}
  };

  const addLoggedMeal = (meal: LoggedMealRecord) => {
    const tz = getUserTimeZone(userProfile?.state || globalLocation?.state || 'Karnataka') || DEFAULT_TIMEZONE;
    const eatenAt = meal.timestamp ? new Date(meal.timestamp) : new Date();
    const canonical = buildMealTimestampFields(
      Number.isNaN(eatenAt.getTime()) ? new Date() : eatenAt,
      tz
    );
    const normalized: LoggedMealRecord = {
      ...meal,
      timestamp: meal.timestamp || canonical.timestamp,
      local_date: meal.local_date || getLocalDateStr(eatenAt, tz),
      date: meal.local_date || meal.date || canonical.local_date,
      timezone: meal.timezone || tz,
      time: meal.time || canonical.time,
      createdAt: meal.createdAt || new Date().toISOString()
    };
    setLoggedMeals((prev) => {
      const updated = [normalized, ...prev];
      persistLoggedMeals(updated);
      return updated;
    });
  };

  const updateLoggedMeal = (mealId: string, patch: Partial<LoggedMealRecord>) => {
    const tz = getUserTimeZone(userProfile?.state || globalLocation?.state || 'Karnataka') || DEFAULT_TIMEZONE;
    setLoggedMeals((prev) => {
      const updated = prev.map((m) => {
        if (m.id !== mealId) return m;
        const merged: LoggedMealRecord = {
          ...m,
          ...patch,
          editedAt: new Date().toISOString()
        };
        if (patch.timestamp) {
          merged.local_date = getLocalDateStr(patch.timestamp, merged.timezone || tz);
          merged.date = merged.local_date;
        }
        return merged;
      });
      persistLoggedMeals(updated);
      return updated;
    });
  };

  const deleteLoggedMeal = (mealId: string) => {
    setLoggedMeals((prev) => {
      const updated = prev.filter((m) => m.id !== mealId);
      persistLoggedMeals(updated);
      return updated;
    });
  };

  const restoreDeletedMeal = (meal: LoggedMealRecord) => {
    setLoggedMeals((prev) => {
      if (prev.some((m) => m.id === meal.id)) return prev;
      const updated = [meal, ...prev].sort((a, b) => {
        const ta = new Date(a.timestamp || a.date).getTime();
        const tb = new Date(b.timestamp || b.date).getTime();
        return tb - ta;
      });
      persistLoggedMeals(updated);
      return updated;
    });
  };

  // 15. Clinical Weight Records (Real user entries only, strictly per-user keyed)
  const [weightRecords, setWeightRecords] = useState<WeightRecord[]>(() => {
    try {
      const active = authService.getActiveUser();
      if (!active?.id) return [];
      const saved = localStorage.getItem(`${STORAGE_KEY_WEIGHT}_${active.id}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch {}
    return [];
  });

  const addWeightRecord = (record: WeightRecord) => {
    const nowIso = new Date().toISOString();
    setWeightRecords((prev) => {
      const existing = prev.find((r) => r.date === record.date || r.week === record.week);
      const entry: WeightRecord = {
        ...record,
        createdAt: existing?.createdAt || record.createdAt || nowIso,
        editedAt: existing ? nowIso : undefined
      };
      const updated = [
        ...prev.filter((r) => r.date !== record.date && r.week !== record.week),
        entry
      ].sort((a, b) => a.date.localeCompare(b.date));
      try {
        if (currentUser?.id) {
          localStorage.setItem(`${STORAGE_KEY_WEIGHT}_${currentUser.id}`, JSON.stringify(updated));
        } else {
          localStorage.setItem(STORAGE_KEY_WEIGHT, JSON.stringify(updated));
        }
      } catch {}
      return updated;
    });
    updateUserProfile({
      currentWeightKg: record.weightKg
    });
  };

  // 16. Clinical Reports (Real user entries only, strictly per-user keyed)
  const [clinicalReports, setClinicalReports] = useState<ClinicalReport[]>(() => {
    try {
      const active = authService.getActiveUser();
      if (!active?.id) return [];
      const saved = localStorage.getItem(`${STORAGE_KEY_REPORTS}_${active.id}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch {}
    return [];
  });

  const addClinicalReport = (report: ClinicalReport) => {
    setClinicalReports((prev) => {
      const updated = [report, ...prev];
      try {
        if (currentUser?.id) {
          localStorage.setItem(`${STORAGE_KEY_REPORTS}_${currentUser.id}`, JSON.stringify(updated));
        } else {
          localStorage.setItem(STORAGE_KEY_REPORTS, JSON.stringify(updated));
        }
      } catch {}
      return updated;
    });
  };

  // 17. Medications & Supplements (Real user entries only — zero seeded mock data)
  const [medications, setMedications] = useState<MedicationItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_MEDS);
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch {}
    return [];
  });

  const toggleMedicationTaken = (id: string) => {
    setMedications((prev) => {
      const updated = prev.map((med) =>
        med.id === id ? { ...med, isTakenToday: !med.isTakenToday } : med
      );
      try {
        localStorage.setItem(STORAGE_KEY_MEDS, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
  };

  const addMedication = (med: Omit<MedicationItem, 'id'>) => {
    setMedications((prev) => {
      const updated = [...prev, { ...med, id: `med-${Date.now()}` }];
      try {
        localStorage.setItem(STORAGE_KEY_MEDS, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
  };

  // 18. Global Add to Plan Modal state
  const [isAddToPlanModalOpen, setIsAddToPlanModalOpen] = useState<boolean>(false);
  const [modalTargetFood, setModalTargetFood] = useState<any | null>(null);
  const [modalPreselectedDay, setModalPreselectedDay] = useState<DayOfWeek | undefined>(undefined);
  const [modalPreselectedCategory, setModalPreselectedCategory] = useState<MealCategory | undefined>(undefined);

  const openAddToPlanModal = (food: any, day?: DayOfWeek, category?: MealCategory) => {
    setModalTargetFood(food);
    setModalPreselectedDay(day || selectedDay);
    setModalPreselectedCategory(category || 'Breakfast');
    setIsAddToPlanModalOpen(true);
  };

  const closeAddToPlanModal = () => {
    setIsAddToPlanModalOpen(false);
    setModalTargetFood(null);
    setModalPreselectedDay(undefined);
    setModalPreselectedCategory(undefined);
  };

  // 19. Profile Modal State
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isSmartReminderModalOpen, setIsSmartReminderModalOpen] = useState(false);
  const [isSosModalOpen, setIsSosModalOpen] = useState(false);

  // 20. Trimester ICMR-NIN 2020 Authoritative RDA Targets (Single Source Config)
  const trimesterRdaTargets = useMemo<TrimesterRdaTargets>(() => {
    const activeTrimester = pregnancyStage.trimester || selectedTrimester;
    const authTargets = getAuthoritativeRdaTargets(activeTrimester, userProfile);
    return {
      trimester: authTargets.trimester,
      calories: authTargets.calories,
      protein: authTargets.protein,
      iron: authTargets.iron,
      calcium: authTargets.calcium,
      folate: authTargets.folate,
      carbs: authTargets.carbs,
      fat: authTargets.fat,
      fiber: authTargets.fiber,
      waterMl: authTargets.waterMl,
      keyNutrients: authTargets.nutrientHighlights
    };
  }, [
    pregnancyStage.trimester,
    selectedTrimester,
    userProfile.prePregnancyWeightKg,
    userProfile.currentWeightKg,
    userProfile.heightCm,
    userProfile.pregnancyType,
    userProfile.medicalConditions,
    userProfile.waterIntakeGoalMl
  ]);

  // 21. Centralized Nutrition Calculation for ANY day (single source of truth: no fabricated macros, per-date check-ins)
  const getDayNutrition = (day: DayOfWeek): DayNutritionSummary => {
    const tz = getUserTimeZone(userProfile?.state || globalLocation?.state || 'Karnataka') || DEFAULT_USER_TIMEZONE;
    const dateStr = getDateForDayOfWeekInCurrentWeek(day, undefined, tz);
    const rawDayMeals = meals.filter((m) => m.day === day);

    // Hydrate `isCompleted` strictly from date-keyed dailyMealCheckIns (never stale template boolean)
    const dayMeals = rawDayMeals.map((m) => ({
      ...m,
      isCompleted: isMealCompletedForDate(m.id, dateStr, dailyMealCheckIns)
    }));

    const { planned, consumed } = computeDayPlannedVsConsumed(dayMeals, dateStr, dailyMealCheckIns);

    const mealsByCategory: Record<MealCategory, PlannedMeal[]> = {
      Breakfast: [],
      'Mid-Morning Snack': [],
      Lunch: [],
      'Evening Snack': [],
      Dinner: []
    };

    dayMeals.forEach((m) => {
      if (mealsByCategory[m.category]) {
        mealsByCategory[m.category].push(m);
      } else {
        mealsByCategory.Lunch.push(m);
      }
    });

    return {
      day,
      calories: consumed.calories,
      protein: consumed.protein,
      iron: consumed.iron,
      calcium: consumed.calcium,
      folate: consumed.folate,
      consumedCalories: consumed.calories,
      consumedProtein: consumed.protein,
      consumedIron: consumed.iron,
      consumedCalcium: consumed.calcium,
      consumedFolate: consumed.folate,
      plannedCalories: planned.calories,
      plannedProtein: planned.protein,
      plannedIron: planned.iron,
      plannedCalcium: planned.calcium,
      plannedFolate: planned.folate,
      carbs: consumed.carbs,
      fat: consumed.fat,
      fiber: consumed.fiber,
      vitC: consumed.vitC,
      vitA: consumed.vitA,
      vitB12: consumed.vitB12,
      totalMealCount: dayMeals.length,
      completedMealCount: consumed.mealCount,
      mealsByCategory
    };
  };

  const getSelectedDayNutrition = (): DayNutritionSummary => {
    return getDayNutrition(selectedDay);
  };

  // 22. Centralized Weekly Nutrition Calculation
  const getWeeklyNutrition = (): WeeklyNutritionSummary => {
    const daysSummary: Record<DayOfWeek, DayNutritionSummary> = {} as any;
    let totalCal = 0;
    let totalProt = 0;
    let totalIr = 0;
    let totalCalc = 0;
    let totalFol = 0;
    let totalMeals = 0;
    let totalCompleted = 0;

    DAYS_OF_WEEK.forEach((d) => {
      const summary = getDayNutrition(d);
      daysSummary[d] = summary;
      totalCal += summary.calories;
      totalProt += summary.protein;
      totalIr += summary.iron;
      totalCalc += summary.calcium;
      totalFol += summary.folate;
      totalMeals += summary.totalMealCount;
      totalCompleted += summary.completedMealCount;
    });

    return {
      days: daysSummary,
      weeklyTotalCalories: Math.round(totalCal),
      weeklyAvgCalories: Math.round(totalCal / 7),
      weeklyAvgProtein: Number((totalProt / 7).toFixed(1)),
      weeklyAvgIron: Number((totalIr / 7).toFixed(1)),
      weeklyAvgCalcium: Math.round(totalCalc / 7),
      weeklyAvgFolate: Math.round(totalFol / 7),
      totalPlannedMeals: totalMeals,
      totalCompletedMeals: totalCompleted
    };
  };

  const resetAllData = () => {
    localStorage.clear();
    setUserProfile(INITIAL_USER_PROFILE);
    setMeals([]);
    updateWaterIntake(0);
    setWaterReminderSettings({
      enabled: true,
      intervalMinutes: 60,
      scheduleType: '1hour',
      customMinutes: 45,
      soundEnabled: true
    });
    setLoggedMeals([]);
    setMigrationReport(null);
    setWeightRecords([]);
    setClinicalReports([]);
    setMedications([]);
    setTrimesterTransitionNotice(null);
    const defaultStage = calculatePregnancyStage(INITIAL_USER_PROFILE, todayDateStr);
    setSelectedTrimester(defaultStage.trimester || '1st Trimester');
    setSelectedDay('Monday');
    setActiveTab('dashboard');
  };

  return (
    <AppContext.Provider
      value={{
        activeTab,
        setActiveTab,
        userProfile,
        setUserProfile,
        updateUserProfile,
        globalLocation,
        setGlobalLocation: updateLocation,
        updateLocation,
        todayDateStr,
        pregnancyStage,
        trimesterTransitionNotice,
        dismissTrimesterTransitionNotice,
        recordDeliveryOrEndTracking,
        resumePregnancyTracking,
        selectedTrimester,
        setSelectedTrimester,
        selectedDay,
        setSelectedDay,
        meals,
        dailyMealCheckIns,
        getMealCheckInForDate,
        addFoodToPlan,
        removeMeal,
        updateMealServings,
        toggleMealCompleted,
        clearDayMeals,
        regenerateLocationMealPlan,
        getDayNutrition,
        getSelectedDayNutrition,
        getWeeklyNutrition,
        trimesterRdaTargets,
        waterIntakeMl,
        dailyWaterLogs,
        updateWaterIntake,
        logWaterForDate,
        waterReminderSettings,
        updateWaterReminder,
        activeWaterAlert,
        dismissWaterAlert,
        triggerTestWaterReminder,
        activeReminderAlert,
        dismissReminderAlert,
        nextUpcomingReminder,
        userTimeZone,
        loggedMeals,
        migrationReport,
        addLoggedMeal,
        updateLoggedMeal,
        deleteLoggedMeal,
        restoreDeletedMeal,
        weightRecords,
        addWeightRecord,
        clinicalReports,
        addClinicalReport,
        medications,
        toggleMedicationTaken,
        addMedication,
        isAddToPlanModalOpen,
        modalTargetFood,
        modalPreselectedDay,
        modalPreselectedCategory,
        openAddToPlanModal,
        closeAddToPlanModal,
        isProfileModalOpen,
        setIsProfileModalOpen,
        isSmartReminderModalOpen,
        setIsSmartReminderModalOpen,
        isSosModalOpen,
        setIsSosModalOpen,
        currentUser,
        isAuthenticated,
        isAuthChecking,
        isAuthModalOpen,
        setIsAuthModalOpen,
        isProfileSetupModalOpen,
        setIsProfileSetupModalOpen,
        logout,
        handleAuthSuccess,
        saveInitialProfileSetup,
        updateDoctorVisit,
        healthChecklist,
        toggleHealthChecklistItem,
        resetAllData
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = (): AppContextType => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
