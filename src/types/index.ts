export type PregnancyTrimester = '1st Trimester' | '2nd Trimester' | '3rd Trimester';

export type IndianRegion = 'South India' | 'North India' | 'West India' | 'East India' | 'Central India' | 'North-East India' | 'National';

export interface GlobalLocationState {
  country: string; // 'India'
  state: string; // e.g. 'Karnataka', 'Tamil Nadu', 'Kerala', 'Maharashtra', 'Telangana', etc.
  district: string; // e.g. 'Mysuru', 'Coimbatore', 'Bengaluru Urban', etc.
  taluk?: string; // e.g. 'Nanjangud', 'Pollachi', 'Aluva', etc. (Tehsil / Sub-district / Mandal)
  village?: string; // e.g. 'Hullahalli', 'Kadakola', 'Debur', etc.
  townOrVillage?: string; // Village / Town / Gram Panchayat
  city: string; // City / Town / Primary locality identifier
  pincode?: string; // 6-digit postal code e.g. '571301', '641001'
  locality?: string; // Specific neighborhood / Gram Panchayat / Ward
  formattedAddress?: string; // e.g. 'Hullahalli Village, Nanjangud Taluk, Mysuru, Karnataka - 571301'
  latitude: number;
  longitude: number;
  region: IndianRegion;
  cuisineRegion?: string;
  isGpsDetected?: boolean;
  locationType?: 'village' | 'gram_panchayat' | 'town' | 'city' | 'taluk' | 'district';
}

export type OnboardingStatus = 'active' | 'phone_verification_pending' | 'profile_pending';

export interface AuthUser {
  id: string;
  name: string;
  emailOrPhone: string;
  hasCompletedProfile: boolean;
  createdAt: string;
  onboardingStatus?: OnboardingStatus;
  phoneVerified?: boolean;
  phoneNumber?: string;
  email?: string;
  photoURL?: string;
}

export interface UserProfile {
  name: string;
  age: number;
  weeksPregnant: number;
  pregnancyMonth?: number; // 1 to 9
  photoURL?: string;
  lmpDate?: string; // ISO YYYY-MM-DD (Last Menstrual Period)
  dueDate: string; // ISO YYYY-MM-DD
  revisedDueDate?: string; // ISO YYYY-MM-DD (Doctor-revised EDD takes highest precedence)
  scanConfirmedDueDate?: string; // ISO YYYY-MM-DD date when ultrasound confirmed EDD
  pregnancyStatus?: 'active' | 'delivered' | 'ended';
  deliveryDate?: string; // ISO YYYY-MM-DD
  endedAt?: string; // ISO timestamp
  lastAcknowledgedTrimester?: PregnancyTrimester;
  prePregnancyWeightKg: number; // in kg
  currentWeightKg: number; // in kg
  heightCm: number; // in cm
  bloodGroup: string;
  dietPreference: 'Vegetarian' | 'Non-Vegetarian' | 'vegetarian' | 'non-vegetarian' | 'Eggetarian' | 'Vegan';
  state: string;
  city: string;
  district?: string;
  taluk?: string;
  village?: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
  region?: IndianRegion;
  email?: string;
  mobileNumber?: string;
  phoneVerified?: boolean;
  onboardingStatus?: OnboardingStatus;
  mcpCardNumber?: string;
  rchId?: string;
  allergies: string[];
  medicalConditions: string[];
  otherMedicalConditionsDescription?: string;

  // Pregnancy History
  isFirstPregnancy?: boolean;
  gravida?: number;
  para?: number;
  miscarriages?: number;
  livingChildren?: number;
  previousPregnanciesCount?: number;
  previousDeliveriesCount?: number;
  isFirstBaby?: boolean;
  previousDeliveryMethod?: 'Normal / Vaginal delivery' | 'Cesarean / C-section' | 'Caesarean / C-section' | 'Assisted delivery' | 'Other' | 'None';
  previousComplications?: string[];
  previousDeliveryDetails?: string;
  pregnancyType?: 'singleton' | 'twins' | 'multiple' | 'Single pregnancy' | 'Twins' | 'Triplets or more';

  // Fertility & Treatment (Optional & Sensitive)
  ivfTreatmentStatus?: string;
  fertilityTreatmentDetails?: string;
  prescribedSupplements?: string[];

  // Additional Dietary Guidance
  regionalCuisinePreference?: string;
  doctorAdvisedFoodsToAvoid?: string[];
  consentToHealthDataStorage?: boolean;
  consentAcceptedAt?: string;
  consentVersion?: string;

  emergencyContact: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  savedHealthcareFacility?: {
    id?: string;
    name: string;
    address: string;
    phone?: string;
    distanceKm?: number;
    category?: string;
  };
  doctorDetails: {
    name: string;
    hospital: string;
    phone: string;
    nextAppointmentDate: string;
    nextAppointmentTime: string;
  };
  nextDoctorVisit?: {
    date: string;
    time: string;
    doctorName?: string;
    hospitalName?: string;
    phone?: string;
    notes?: string;
    reminderEnabled?: boolean;
  };
  waterIntakeGoalMl?: number;
  waterReminderSettings?: {
    enabled: boolean;
    intervalMinutes: number;
    scheduleType?: '1hour' | '2hours' | '3hours' | 'custom';
    customMinutes?: number;
    soundEnabled?: boolean;
  };
  mealReminderSettings?: {
    enabled: boolean;
    breakfast: { enabled: boolean; time: string };
    morningSnack: { enabled: boolean; time: string };
    lunch: { enabled: boolean; time: string };
    eveningSnack: { enabled: boolean; time: string };
    dinner: { enabled: boolean; time: string };
  };
  doctorReminderSettings?: {
    enabled: boolean;
    advanceNotice: '2hours' | '24hours' | '48hours' | '1week';
  };
  notificationPreferences?: {
    weeklyWeighIn: boolean;
    weeklyWeighInDay: number; // 0 = Sunday
    weeklyWeighInTime: string; // e.g. '08:00'
    monthlySummary: boolean;
    mealReminders: boolean;
    waterReminders: boolean;
    ironFolicAcidReminder: boolean;
    calciumReminder: boolean;
    appointmentReminder: boolean;
    dueDateCountdown: boolean;
    quietHoursEnabled: boolean;
    quietHoursStart: string; // '22:00'
    quietHoursEnd: string;   // '06:00'
  };
  healthChecklist?: {
    id: string;
    text: string;
    completed: boolean;
  }[];
  preferredLanguage?: string;
}

export interface MealReminderSettings {
  enabled: boolean;
  breakfast: { enabled: boolean; time: string };
  morningSnack: { enabled: boolean; time: string };
  lunch: { enabled: boolean; time: string };
  eveningSnack: { enabled: boolean; time: string };
  dinner: { enabled: boolean; time: string };
}

export interface DoctorReminderSettings {
  enabled: boolean;
  advanceNotice: '2hours' | '24hours' | '48hours' | '1week';
}

export interface KaggleFoodItem {
  id: string;
  name: string;
  regionalName: string;
  category: 'Millets & Grains' | 'Pulses & Legumes' | 'Vegetables & Greens' | 'Fruits' | 'Dairy' | 'Nuts & Seeds' | 'Traditional Dishes' | 'Eggs & Poultry' | 'Snacks & Soups';
  cuisine: string; // 'Karnataka', 'Tamil Nadu', 'Kerala', 'Telugu', 'Maharashtrian', 'Gujarati', 'Bengali', 'Punjabi', 'North Indian', 'South Indian', 'Pan-Indian'
  country: string; // 'India'
  state: string; // Primary state of origin/staple
  region: IndianRegion;
  ingredients: string[];
  calories: number; // kcal per 100g or standard serving
  protein: number; // in g
  carbohydrates: number; // in g
  fat: number; // in g
  fiber: number; // in g
  iron: number; // in mg
  calcium: number; // in mg
  folate: number; // in mcg
  vitaminA?: number; // in mcg
  vitaminC?: number; // in mg
  vitaminD?: number; // in mcg
  vitaminB6?: number; // in mg
  vitaminB12?: number; // in mcg
  zinc?: number; // in mg
  magnesium?: number; // in mg
  potassium?: number; // in mg
  sodium?: number; // in mg
  glycemicIndex?: 'Low' | 'Medium' | 'High';
  servingSize: string;
  estimatedPrice?: string;
  safetyLevel: 'Safe' | 'Safe in Moderation' | 'Avoid';
  safetyExplanation: string;
  isVegetarian: boolean;
  dietType?: 'vegetarian' | 'non-vegetarian';
  trimesterRecommended: '1st Trimester' | '2nd Trimester' | '3rd Trimester' | 'All Trimesters' | string;
  trimesterSuitability?: '1st Trimester' | '2nd Trimester' | '3rd Trimester' | 'All Trimesters' | string;
  tags: string[];
  maternalBenefits: string;
  maternalTip: string;
  dataSource: string; // 'ICMR-NIN 2020 / IFCT 2017 / INDB / Open Food Facts'
  datasetLicense?: string;
  missingNutrientFields?: string[];
  image?: string;
  imageUrl?: string;
  imageSource?: 'Project Food Dataset' | 'PregNutri AI Food Dataset' | 'User Uploaded Food Photo' | 'Verified Food Photography' | 'AI Generated Food Image' | string;
  imageSourceType?: 'project-dataset' | 'user-uploaded' | 'verified-web-source' | 'food-composition-source' | 'verified-photography' | 'ai-generated' | 'unavailable' | string;
  imageSourceName?: string;
  imageAttribution?: string;
  imageLicense?: string;
  recipe?: {
    ingredients: string[];
    instructions: string[];
    prepTimeMinutes?: number;
    cookTimeMinutes?: number;
    storageAdvice?: string;
    pregnancySafetyTips?: string;
  };
  // Computed ranking & transparency explanation
  recommendationPriority?: 1 | 2 | 3 | 4; // 1: Exact State, 2: Region, 3: Country, 4: General
  whyRecommended?: string;
}

export interface FoodSearchFilters {
  searchQuery: string;
  category: string;
  cuisine: string;
  region: string;
  state: string;
  safetyLevel: string;
  trimester: string;
  dietPreference: string;
  minProtein: number;
  minIron: number;
  minCalcium: number;
  minFolate: number;
  minFiber: number;
  maxCalories: number;
  onlyLocationRelevant: boolean;
}

export interface FoodItemData {
  id: string;
  name: string;
  regionalName?: string;
  category: 'Dairy' | 'Eggs & Poultry' | 'Fruits' | 'Vegetables' | 'Millets & Grains' | 'Legumes & Dals' | 'Nuts & Seeds' | 'Traditional Soups' | 'Snacks';
  image: string;
  description: string;
  maternalTip: string;
  calories: number;
  protein: number; // in g
  iron: number; // in mg
  calcium: number; // in mg
  folate: number; // in mcg
  vitaminC?: number; // in mg
  fiber?: number; // in g
  estimatedPrice: string;
  safetyLevel: 'Safe' | 'Safe in Moderation' | 'Avoid';
  safetyExplanation?: string;
  isVegetarian: boolean;
  trimesterRecommended?: string;
  keyBenefits?: string[];
  tags: ('Protein Rich' | 'Iron Rich' | 'Calcium Rich' | 'Folate Rich' | 'Vitamin Rich' | 'Foods to Avoid')[];
}

export interface PlannedMeal {
  id: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
  category: 'Breakfast' | 'Mid-Morning Snack' | 'Lunch' | 'Evening Snack' | 'Dinner';
  name: string;
  regionalName?: string;
  portion: string;
  calories: number;
  protein: number;
  iron: number;
  calcium: number;
  folate: number;
  isCompleted?: boolean;
  foodId?: string;
  image?: string;
  imageSource?: string;
  servings?: number;
  unitCalories?: number;
  unitProtein?: number;
  unitIron?: number;
  unitCalcium?: number;
  unitFolate?: number;
  userId?: string;
  consumedDate?: string;
  consumedTime?: string;
  consumedAt?: string;
}

export type { LoggedMealRecord, ConfirmedMealItem } from '../nutrition_engine';

export interface WelfareScheme {
  id: string;
  scheme_id?: string;
  title: string;
  scheme_or_food_name?: string;
  shortName: string;
  description: string;
  objective?: string;
  eligibility: string;
  eligibility_summary?: string;
  eligibilitySummary?: string;
  benefits: string;
  mainBenefit?: string;
  main_benefit?: string;
  benefit_summary?: string;
  benefit_tag?: string;
  cashAmountHighlight?: string;
  cashAssistance?: string;
  documentsNeeded: string[];
  requiredDocuments?: string[];
  required_documents?: string[];
  portalUrl: string;
  officialPortalUrl?: string;
  official_portal_url?: string;
  category: 'Financial Assistance' | 'Nutritional Meal' | 'Maternity Healthcare' | 'Central Government' | 'State Government' | 'Nutrition Program' | string;
  image_category?: 'food' | 'money' | 'cash_benefit' | 'maternity_care' | string;
  badge_icon?: string;
  state?: string;
  badgeColor?: string;
  badgeText?: string;
  badge_label?: string;
  imageUrl?: string;
  image_url?: string;
  thumbnail_url?: string;
  small_thumbnail_url?: string;
  diet_type?: 'Veg' | 'Non-Veg';
}

export type FacilityTypeCategory =
  | 'Government General Hospital'
  | 'District Hospital'
  | 'Primary Health Centre (PHC)'
  | 'Community Health Centre (CHC)'
  | 'Maternity Hospital'
  | 'Medical College Hospital'
  | 'Private Hospital'
  | 'Anganwadi Centre'
  | 'Hospitals'
  | 'Government Health Centres'
  | 'Primary Health Centres'
  | 'Anganwadis'
  | 'Gynecologists'
  | 'Emergency Facilities';

export interface HealthFacility {
  id: string;
  name: string;
  name_kn?: string;
  category: FacilityTypeCategory;
  facilityType?: string; // e.g. "Govt Tertiary Maternity Hospital", "Primary Health Centre (PHC)"
  address: string;
  address_kn?: string;
  city: string;
  district?: string;
  state?: string;
  distanceKm: number;
  phone: string;
  emergencyPhone?: string;
  doctorInCharge?: string;
  timing: string;
  bedCapacity?: number;
  hasMaternityWard: boolean;
  hasDeliveryRoom?: boolean;
  hasMaternalIcu?: boolean;
  hasNicu?: boolean;
  hasEmergencyServices?: boolean;
  hasCashlessSchemes?: boolean;
  specialties?: string[];
  maternalServices?: string[];
  rating: number;
  lat: number;
  lng: number;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  sources?: string[];
  safetyAlert?: boolean;
}

export interface OrderProduct {
  id: string;
  name: string;
  category: 'Grocery' | 'Fruits' | 'Protein' | 'Healthy Snacks' | 'Maternal Care' | 'Locally Sourced' | 'Apollo Pharmacy' | 'Maternal Supplements' | string;
  image: string;
  description: string;
  maternalTip: string;
  estimatedPrice?: string;
  rating?: number;
  reviewsCount?: number;
  inStock?: boolean;
  weightOrVolume?: string;
  externalLink?: string;
}

export interface WeightRecord {
  week: number;
  weightKg: number;
  date: string;
  bmi: number;
  notes?: string;
  createdAt?: string;
  editedAt?: string;
}

export type WeightLogEntry = WeightRecord;

export interface ClinicalReport {
  id: string;
  title: string;
  date: string;
  doctor: string;
  facility: string;
  status: 'Normal' | 'Borderline' | 'Attention Needed';
  summary: string;
  parameters: {
    name: string;
    value: string;
    normalRange: string;
    status: 'Normal' | 'Borderline' | 'Elevated' | 'Low';
  }[];
  doctorRemarks: string;
}

export type ClinicalReportItem = ClinicalReport;

export interface MedicationItem {
  id: string;
  name: string;
  dosage: string;
  timing: string;
  foodInteractionNote: string;
  isTakenToday: boolean;
  category?: string;
}

export interface DayMealItem {
  name: string;
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  fibre?: number;
  completed?: boolean;
  image?: string;
  photoUrl?: string;
  confidenceScore?: number;
  actualTime?: string;
  status?: 'upcoming' | 'pending' | 'completed' | 'skipped';
  notes?: string;
}

export type MealSlotType = 'breakfast' | 'midMorningSnack' | 'lunch' | 'eveningSnack' | 'dinner' | 'customSnack';
export type MealStatus = 'upcoming' | 'pending' | 'completed' | 'skipped';

export interface UserMealSchedule {
  userId: string;
  schedule: {
    breakfast: { time: string; enabled: boolean };
    midMorningSnack: { time: string; enabled: boolean };
    lunch: { time: string; enabled: boolean };
    eveningSnack: { time: string; enabled: boolean };
    dinner: { time: string; enabled: boolean };
  };
  timezone: string;
  updatedAt: string;
}

export interface ScheduledMealEntry {
  id: string;
  mealType: MealSlotType;
  customLabel?: string;
  scheduledTime: string;
  actualTime?: string;
  status: MealStatus;
  foodName?: string;
  photoUrl?: string;
  confidenceScore?: number; // 0.0 - 1.0 (or 0 - 100)
  nutrition?: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fibre: number;
  };
  userConfirmed: boolean;
  notes?: string;
}

export interface DailyMealLog {
  userId: string;
  date: string; // ISO "YYYY-MM-DD"
  meals: ScheduledMealEntry[];
  dailyTotals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fibre: number;
  };
  completionCount: number;
}

export interface DailyCalendarRecord {
  id?: string;
  userId: string;
  date: string; // YYYY-MM-DD
  weightKg?: number;
  weightDeltaKg?: number;
  waterIntakeMl?: number;
  meals?: {
    breakfast?: DayMealItem;
    morningSnack?: DayMealItem;
    lunch?: DayMealItem;
    eveningSnack?: DayMealItem;
    dinner?: DayMealItem;
  };
  activities?: {
    walkingMinutes?: number;
    prenatalYogaMinutes?: number;
    otherActivityName?: string;
    otherActivityMinutes?: number;
  };
  appointments?: {
    doctorName?: string;
    hospitalClinic?: string;
    time?: string;
    notes?: string;
  }[];
  personalNotes?: string;
  gestationalWeek?: number;
  trimester?: string;
  updatedAt?: string;
}
