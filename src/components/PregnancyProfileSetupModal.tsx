import React, { useState, useEffect } from 'react';
import {
  Baby,
  Heart,
  Calendar,
  Scale,
  Ruler,
  MapPin,
  Compass,
  AlertTriangle,
  Plus,
  X,
  Check,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Building,
  Home,
  Utensils,
  Stethoscope,
  Pill,
  Lock,
  Info
} from 'lucide-react';
import { UserProfile, GlobalLocationState, PregnancyTrimester, IndianRegion } from '../types';
import { GlobalLocationService } from '../services/global_location_service';
import { StateData, DistrictData, TalukData, VillageTownData } from '../data/india_geographic_hierarchy';
import { useLanguage } from '../services/language_service';
import { normalizeDietPreference } from '../utils/diet_preference';
import {
  calculatePregnancyStage,
  calculateDueDateFromLmp,
  calculateLmpFromDueDate,
  estimateDatesFromWeek,
  getTodayLocalIsoDate
} from '../utils/pregnancy_stage';

interface PregnancyProfileSetupModalProps {
  isOpen: boolean;
  initialName?: string;
  initialEmailOrPhone?: string;
  initialProfile?: UserProfile;
  onSaveProfile: (profile: UserProfile, location: GlobalLocationState) => void;
  onClose?: () => void;
}

const COMMON_ALLERGIES = [
  'Nuts (Peanuts / Tree Nuts)',
  'Milk & Dairy (Lactose)',
  'Eggs',
  'Seafood & Shellfish',
  'Gluten & Wheat',
  'Soy & Soybeans',
  'Mustard Seeds',
  'Sesame (Til)'
];

const PREVIOUS_COMPLICATIONS_LIST = [
  'None / Healthy previous delivery',
  'Miscarriage / Pregnancy loss',
  'Pre-eclampsia / High Blood Pressure',
  'Gestational Diabetes',
  'Preterm Birth (before 37 weeks)',
  'Low Birth Weight (< 2.5 kg)',
  'Hyperemesis Gravidarum (Severe Nausea)',
  'Postpartum Hemorrhage'
];

const MEDICAL_CONDITIONS_LIST = [
  { id: 'Gestational Diabetes', label: 'Gestational Diabetes / Pre-existing Diabetes' },
  { id: 'Hypertension', label: 'High Blood Pressure / Hypertension' },
  { id: 'Thyroid', label: 'Thyroid Disorder (Hypo / Hyperthyroid)' },
  { id: 'Anemia', label: 'Maternal Anemia (Low Hemoglobin)' },
  { id: 'PCOS', label: 'PCOS / PCOD' },
  { id: 'Kidney Disease', label: 'Kidney Disease / Renal Condition' },
  { id: 'Asthma', label: 'Asthma / Respiratory Condition' }
];

const PRESCRIBED_SUPPLEMENTS_LIST = [
  'Folic Acid (B9)',
  'Iron (IFA) Tablets',
  'Calcium + Vitamin D3',
  'Progesterone / Hormone Support',
  'Low-Dose Aspirin',
  'Omega-3 / DHA'
];

export const PregnancyProfileSetupModal: React.FC<PregnancyProfileSetupModalProps> = ({
  isOpen,
  initialName = '',
  initialEmailOrPhone = '',
  initialProfile,
  onSaveProfile,
  onClose
}) => {
  const { t } = useLanguage();

  // 5-Step Wizard indicator
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // STEP 1: Basic Information & Physical Vitals
  const [fullName, setFullName] = useState(initialName || initialProfile?.name || '');
  const [age, setAge] = useState<number>(initialProfile?.age || 26);
  const [mobileOrEmail, setMobileOrEmail] = useState(initialProfile?.mobileNumber || initialProfile?.email || initialEmailOrPhone || '');
  const [heightCm, setHeightCm] = useState<number>(initialProfile?.heightCm || 160);
  const [currentWeightKg, setCurrentWeightKg] = useState<number>(initialProfile?.currentWeightKg || 58.0);
  const [prePregnancyWeightKg, setPrePregnancyWeightKg] = useState<number>(initialProfile?.prePregnancyWeightKg || 52.0);
  const [lmpDate, setLmpDate] = useState<string>(initialProfile?.lmpDate || '');
  const [dueDate, setDueDate] = useState<string>(initialProfile?.dueDate || '');
  const [revisedDueDate, setRevisedDueDate] = useState<string>(initialProfile?.revisedDueDate || '');
  const [scanConfirmedDueDate, setScanConfirmedDueDate] = useState<string>(initialProfile?.scanConfirmedDueDate || '');
  const [useWeekEstimateHelper, setUseWeekEstimateHelper] = useState<boolean>(false);
  const [estimatedWeekInput, setEstimatedWeekInput] = useState<number>(
    initialProfile?.weeksPregnant && initialProfile.weeksPregnant > 0 ? initialProfile.weeksPregnant : 0
  );
  const [stagePromptNotice, setStagePromptNotice] = useState<string | null>(null);

  // STEP 1 LOCATION (Cascading)
  const allStates: StateData[] = GlobalLocationService.getInstance().getAllStates();
  const [selectedState, setSelectedState] = useState<string>(initialProfile?.state || 'Karnataka');
  const [districtsList, setDistrictsList] = useState<DistrictData[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState<string>(initialProfile?.district || 'Mysuru');
  const [taluksList, setTaluksList] = useState<TalukData[]>([]);
  const [selectedTaluk, setSelectedTaluk] = useState<string>(initialProfile?.taluk || 'Nanjangud');
  const [villagesList, setVillagesList] = useState<VillageTownData[]>([]);
  const [selectedVillageOrTown, setSelectedVillageOrTown] = useState<string>(initialProfile?.village || 'Hullahalli');
  const [customVillageInput, setCustomVillageInput] = useState<string>('');
  const [isUsingCustomVillage, setIsUsingCustomVillage] = useState<boolean>(false);
  const [pincode, setPincode] = useState<string>(initialProfile?.pincode || '571301');
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [gpsSuccessNotice, setGpsSuccessNotice] = useState<string | null>(null);

  // STEP 2: Pregnancy Information & History
  const [isFirstPregnancy, setIsFirstPregnancy] = useState<boolean>(
    initialProfile?.isFirstPregnancy ?? true
  );
  const [gravida, setGravida] = useState<number>(initialProfile?.gravida || 1);
  const [para, setPara] = useState<number>(initialProfile?.para || 0);
  const [miscarriages, setMiscarriages] = useState<number>(initialProfile?.miscarriages || 0);
  const [livingChildren, setLivingChildren] = useState<number>(initialProfile?.livingChildren || 0);
  const [previousPregnanciesCount, setPreviousPregnanciesCount] = useState<number>(
    initialProfile?.previousPregnanciesCount || 0
  );
  const [previousDeliveriesCount, setPreviousDeliveriesCount] = useState<number>(
    initialProfile?.previousDeliveriesCount || 0
  );
  const [isFirstBaby, setIsFirstBaby] = useState<boolean>(
    initialProfile?.isFirstBaby ?? true
  );
  const [previousDeliveryMethod, setPreviousDeliveryMethod] = useState<'Normal / Vaginal delivery' | 'Caesarean / C-section' | 'Assisted delivery' | 'None'>(
    (initialProfile?.previousDeliveryMethod === 'Normal / Vaginal delivery' ||
    initialProfile?.previousDeliveryMethod === 'Caesarean / C-section' ||
    initialProfile?.previousDeliveryMethod === 'Assisted delivery'
      ? initialProfile.previousDeliveryMethod
      : 'None')
  );
  const [previousComplications, setPreviousComplications] = useState<string[]>(
    Array.isArray(initialProfile?.previousComplications) ? initialProfile.previousComplications : []
  );
  const [pregnancyType, setPregnancyType] = useState<'Single pregnancy' | 'Twins' | 'Triplets or more'>(
    initialProfile?.pregnancyType === 'Twins' || initialProfile?.pregnancyType === 'twins'
      ? 'Twins'
      : initialProfile?.pregnancyType === 'Triplets or more' || initialProfile?.pregnancyType === 'multiple'
      ? 'Triplets or more'
      : 'Single pregnancy'
  );

  // STEP 3: Medical and Health Information
  const [selectedMedicalConditions, setSelectedMedicalConditions] = useState<string[]>(
    initialProfile?.medicalConditions || []
  );
  const [otherMedicalConditionsDescription, setOtherMedicalConditionsDescription] = useState<string>(
    initialProfile?.otherMedicalConditionsDescription || ''
  );
  const [hasNoKnownConditions, setHasNoKnownConditions] = useState<boolean>(
    (initialProfile?.medicalConditions || []).length === 0
  );

  // STEP 4: Fertility and Special Treatments (Sensitive & Optional)
  const [ivfTreatmentStatus, setIvfTreatmentStatus] = useState<
    'Natural conception' | 'IVF (In Vitro Fertilization)' | 'IUI (Intrauterine Insemination)' | 'Ovulation induction / fertility medications' | 'Other assisted reproductive technology' | 'Prefer not to say'
  >(initialProfile?.ivfTreatmentStatus || 'Natural conception');
  const [fertilityTreatmentDetails, setFertilityTreatmentDetails] = useState<string>(
    initialProfile?.fertilityTreatmentDetails || ''
  );
  const [prescribedSupplements, setPrescribedSupplements] = useState<string[]>(
    initialProfile?.prescribedSupplements || ['Folic Acid (B9)', 'Iron (IFA) Tablets', 'Calcium + Vitamin D3']
  );

  // STEP 5: Dietary Preferences, Allergies & Privacy Consent
  const [dietPreference, setDietPreference] = useState<'Vegetarian' | 'Eggetarian' | 'Non-Vegetarian'>(() => {
    if (initialProfile?.dietPreference === 'Eggetarian') return 'Eggetarian';
    if (initialProfile?.dietPreference) {
      return normalizeDietPreference(initialProfile.dietPreference) === 'non-vegetarian' ? 'Non-Vegetarian' : 'Vegetarian';
    }
    return 'Vegetarian';
  });
  const [regionalCuisinePreference, setRegionalCuisinePreference] = useState<string>(
    initialProfile?.regionalCuisinePreference || initialProfile?.state || 'Karnataka'
  );
  const [selectedAllergies, setSelectedAllergies] = useState<string[]>(
    initialProfile?.allergies || []
  );
  const [customAllergyInput, setCustomAllergyInput] = useState<string>('');
  const [doctorAvoidInput, setDoctorAvoidInput] = useState<string>('');
  const [doctorAdvisedFoodsToAvoid, setDoctorAdvisedFoodsToAvoid] = useState<string[]>(
    initialProfile?.doctorAdvisedFoodsToAvoid || []
  );
  const [consentToHealthDataStorage, setConsentToHealthDataStorage] = useState<boolean>(
    initialProfile?.consentToHealthDataStorage ?? false
  );

  // Synchronize initial data
  useEffect(() => {
    if (isOpen && initialProfile) {
      if (initialProfile.name) setFullName(initialProfile.name);
      if (initialProfile.age) setAge(initialProfile.age);
      if (initialProfile.heightCm) setHeightCm(initialProfile.heightCm);
      if (initialProfile.currentWeightKg) setCurrentWeightKg(initialProfile.currentWeightKg);
      if (initialProfile.prePregnancyWeightKg) setPrePregnancyWeightKg(initialProfile.prePregnancyWeightKg);
      if (initialProfile.lmpDate !== undefined) setLmpDate(initialProfile.lmpDate || '');
      if (initialProfile.dueDate !== undefined) setDueDate(initialProfile.dueDate || '');
      if (initialProfile.revisedDueDate !== undefined) setRevisedDueDate(initialProfile.revisedDueDate || '');
      if (initialProfile.weeksPregnant && initialProfile.weeksPregnant > 0) {
        setEstimatedWeekInput(initialProfile.weeksPregnant);
      }
      if (initialProfile.state) setSelectedState(initialProfile.state);
      if (initialProfile.district) setSelectedDistrict(initialProfile.district);
      if (initialProfile.taluk) setSelectedTaluk(initialProfile.taluk);
      if (initialProfile.village) setSelectedVillageOrTown(initialProfile.village);
      if (initialProfile.pincode) setPincode(initialProfile.pincode);
      if (initialProfile.isFirstPregnancy !== undefined) setIsFirstPregnancy(initialProfile.isFirstPregnancy);
      if (initialProfile.previousPregnanciesCount) setPreviousPregnanciesCount(initialProfile.previousPregnanciesCount);
      if (initialProfile.previousDeliveriesCount) setPreviousDeliveriesCount(initialProfile.previousDeliveriesCount);
      if (initialProfile.isFirstBaby !== undefined) setIsFirstBaby(initialProfile.isFirstBaby);
      if (initialProfile.previousDeliveryMethod &&
        (initialProfile.previousDeliveryMethod === 'Normal / Vaginal delivery' ||
          initialProfile.previousDeliveryMethod === 'Caesarean / C-section' ||
          initialProfile.previousDeliveryMethod === 'Assisted delivery' ||
          initialProfile.previousDeliveryMethod === 'None')) {
        setPreviousDeliveryMethod(initialProfile.previousDeliveryMethod);
      }
      if (Array.isArray(initialProfile.previousComplications)) setPreviousComplications(initialProfile.previousComplications);
      if (initialProfile.pregnancyType) {
        setPregnancyType(
          initialProfile.pregnancyType === 'Twins' || initialProfile.pregnancyType === 'twins'
            ? 'Twins'
            : initialProfile.pregnancyType === 'Triplets or more' || initialProfile.pregnancyType === 'multiple'
            ? 'Triplets or more'
            : 'Single pregnancy'
        );
      }
      if (initialProfile.medicalConditions) {
        setSelectedMedicalConditions(initialProfile.medicalConditions);
        setHasNoKnownConditions(initialProfile.medicalConditions.length === 0);
      }
      if (initialProfile.otherMedicalConditionsDescription) setOtherMedicalConditionsDescription(initialProfile.otherMedicalConditionsDescription);
      if (initialProfile.ivfTreatmentStatus) setIvfTreatmentStatus(initialProfile.ivfTreatmentStatus);
      if (initialProfile.fertilityTreatmentDetails) setFertilityTreatmentDetails(initialProfile.fertilityTreatmentDetails);
      if (initialProfile.prescribedSupplements) setPrescribedSupplements(initialProfile.prescribedSupplements);
      if (initialProfile.allergies) setSelectedAllergies(initialProfile.allergies);
      if (initialProfile.doctorAdvisedFoodsToAvoid) setDoctorAdvisedFoodsToAvoid(initialProfile.doctorAdvisedFoodsToAvoid);
      if (initialProfile.regionalCuisinePreference) setRegionalCuisinePreference(initialProfile.regionalCuisinePreference);
      if (initialProfile.consentToHealthDataStorage !== undefined) setConsentToHealthDataStorage(initialProfile.consentToHealthDataStorage);
    }
  }, [isOpen, initialProfile]);

  // Update cascading districts
  useEffect(() => {
    const dists = GlobalLocationService.getInstance().getDistrictsForState(selectedState);
    setDistrictsList(dists);
    if (dists.length > 0) {
      const match = dists.find((d) => d.name.toLowerCase() === selectedDistrict.toLowerCase());
      setSelectedDistrict(match ? match.name : dists[0].name);
    }
  }, [selectedState]);

  // Update cascading taluks
  useEffect(() => {
    if (selectedState && selectedDistrict) {
      const taluks = GlobalLocationService.getInstance().getTaluksForDistrict(selectedState, selectedDistrict);
      setTaluksList(taluks);
      if (taluks.length > 0) {
        setSelectedTaluk(taluks[0].name);
      } else {
        setSelectedTaluk('');
      }
    }
  }, [selectedState, selectedDistrict]);

  // Update cascading villages
  useEffect(() => {
    if (selectedState && selectedDistrict && selectedTaluk) {
      const vills = GlobalLocationService.getInstance().getVillagesForTaluk(selectedState, selectedDistrict, selectedTaluk);
      setVillagesList(vills);
      if (vills.length > 0) {
        setSelectedVillageOrTown(vills[0].name);
        if (vills[0].pincode) setPincode(vills[0].pincode);
      }
    }
  }, [selectedState, selectedDistrict, selectedTaluk]);

  const liveStage = calculatePregnancyStage({
    lmpDate,
    dueDate,
    revisedDueDate,
    pregnancyStatus: initialProfile?.pregnancyStatus || 'active',
    deliveryDate: initialProfile?.deliveryDate,
    endedAt: initialProfile?.endedAt
  });

  const handleLmpDateChange = (newLmp: string) => {
    setLmpDate(newLmp);
    setStagePromptNotice(null);
    setRevisedDueDate('');
    if (newLmp) {
      const edd = calculateDueDateFromLmp(newLmp);
      setDueDate(edd || '');
    } else {
      setDueDate('');
    }
  };

  const handleDueDateChange = (newDue: string) => {
    setDueDate(newDue);
    setStagePromptNotice(null);
    setRevisedDueDate('');
    if (newDue) {
      const lmp = calculateLmpFromDueDate(newDue);
      setLmpDate(lmp || '');
    } else {
      setLmpDate('');
    }
  };

  const handleApplyEstimatedWeek = (w: number) => {
    const safeW = Math.min(40, Math.max(1, w));
    setEstimatedWeekInput(safeW);
    const est = estimateDatesFromWeek(safeW);
    setLmpDate(est.lmpDate);
    setDueDate(est.dueDate);
    setRevisedDueDate('');
    setStagePromptNotice(null);
  };

  // GPS Resolution
  const handleDetectGps = async () => {
    setIsDetectingGps(true);
    setGpsSuccessNotice(null);
    try {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            try {
              const detected = await GlobalLocationService.getInstance().resolveGpsCoordinates(
                pos.coords.latitude,
                pos.coords.longitude
              );
              if (detected) {
                setSelectedState(detected.state || 'Karnataka');
                setSelectedDistrict(detected.district || 'Mysuru');
                if (detected.taluk) setSelectedTaluk(detected.taluk);
                if (detected.village) {
                  setSelectedVillageOrTown(detected.village);
                  setIsUsingCustomVillage(false);
                }
                if (detected.pincode) setPincode(detected.pincode);
                setGpsSuccessNotice(`Detected: ${detected.village || detected.city}, ${detected.district}, ${detected.state}`);
              }
            } catch (e) {
              console.warn('Error resolving coordinates', e);
            } finally {
              setIsDetectingGps(false);
            }
          },
          (err) => {
            console.warn('GPS denied', err);
            setIsDetectingGps(false);
          },
          { timeout: 8000, maximumAge: 60000 }
        );
      } else {
        setIsDetectingGps(false);
      }
    } catch {
      setIsDetectingGps(false);
    }
  };

  // Complications toggle
  const toggleComplication = (item: string) => {
    if (item === 'None / Healthy previous delivery') {
      setPreviousComplications(['None / Healthy previous delivery']);
      return;
    }
    const filtered = previousComplications.filter(c => c !== 'None / Healthy previous delivery');
    if (filtered.includes(item)) {
      setPreviousComplications(filtered.filter(c => c !== item));
    } else {
      setPreviousComplications([...filtered, item]);
    }
  };

  // Medical conditions toggle
  const toggleMedicalCondition = (cond: string) => {
    setHasNoKnownConditions(false);
    if (selectedMedicalConditions.includes(cond)) {
      const next = selectedMedicalConditions.filter(c => c !== cond);
      setSelectedMedicalConditions(next);
      if (next.length === 0) setHasNoKnownConditions(true);
    } else {
      setSelectedMedicalConditions([...selectedMedicalConditions, cond]);
    }
  };

  const handleSelectNoConditions = () => {
    setHasNoKnownConditions(true);
    setSelectedMedicalConditions([]);
    setOtherMedicalConditionsDescription('');
  };

  // Supplements toggle
  const toggleSupplement = (supp: string) => {
    if (prescribedSupplements.includes(supp)) {
      setPrescribedSupplements(prescribedSupplements.filter(s => s !== supp));
    } else {
      setPrescribedSupplements([...prescribedSupplements, supp]);
    }
  };

  // Allergy toggle
  const toggleAllergy = (allergy: string) => {
    if (selectedAllergies.includes(allergy)) {
      setSelectedAllergies(selectedAllergies.filter(a => a !== allergy));
    } else {
      setSelectedAllergies([...selectedAllergies, allergy]);
    }
  };

  const addCustomAllergy = () => {
    const trimmed = customAllergyInput.trim();
    if (trimmed && !selectedAllergies.includes(trimmed)) {
      setSelectedAllergies([...selectedAllergies, trimmed]);
      setCustomAllergyInput('');
    }
  };

  const addDoctorAvoidFood = () => {
    const trimmed = doctorAvoidInput.trim();
    if (trimmed && !doctorAdvisedFoodsToAvoid.includes(trimmed)) {
      setDoctorAdvisedFoodsToAvoid([...doctorAdvisedFoodsToAvoid, trimmed]);
      setDoctorAvoidInput('');
    }
  };

  // Final Form Submission
  const handleSaveComplete = (e: React.FormEvent) => {
    e.preventDefault();

    const activeVillage = isUsingCustomVillage
      ? customVillageInput.trim() || selectedVillageOrTown
      : selectedVillageOrTown;

    const locationState: GlobalLocationState = {
      country: 'India',
      state: selectedState,
      district: selectedDistrict,
      taluk: selectedTaluk,
      village: activeVillage,
      city: selectedDistrict || activeVillage,
      pincode: pincode,
      latitude: 12.0167,
      longitude: 76.6833,
      region: (['Karnataka', 'Tamil Nadu', 'Kerala', 'Andhra Pradesh', 'Telangana', 'Puducherry'].includes(selectedState))
        ? 'South India'
        : 'National',
      cuisineRegion: regionalCuisinePreference || selectedState,
      locationType: 'village',
      formattedAddress: `${activeVillage}, ${selectedTaluk ? `${selectedTaluk} Taluk, ` : ''}${selectedDistrict}, ${selectedState} - ${pincode}`
    };

    const computed = calculatePregnancyStage({
      lmpDate,
      dueDate,
      revisedDueDate,
      pregnancyStatus: initialProfile?.pregnancyStatus || 'active',
      deliveryDate: initialProfile?.deliveryDate,
      endedAt: initialProfile?.endedAt
    });

    const finalProfile: UserProfile = {
      ...initialProfile,
      name: fullName.trim() || initialName || 'Mother',
      age: Number(age) || 26,
      lmpDate: computed.effectiveLmpDate || lmpDate || '',
      dueDate: computed.effectiveDueDate || dueDate || '',
      revisedDueDate: revisedDueDate || '',
      scanConfirmedDueDate: scanConfirmedDueDate || '',
      pregnancyStatus: initialProfile?.pregnancyStatus || 'active',
      weeksPregnant: computed.week ?? 0,
      pregnancyMonth: computed.pregnancyMonth ?? undefined,
      heightCm: Number(heightCm) || 160,
      currentWeightKg: Number(currentWeightKg) || 58.0,
      prePregnancyWeightKg: Number(prePregnancyWeightKg) || 52.0,
      bloodGroup: initialProfile?.bloodGroup || 'B Positive (B+)',
      dietPreference,
      state: selectedState,
      city: selectedDistrict || activeVillage,
      district: selectedDistrict,
      taluk: selectedTaluk,
      village: activeVillage,
      pincode,
      email: mobileOrEmail.includes('@') ? mobileOrEmail : initialProfile?.email,
      mobileNumber: !mobileOrEmail.includes('@') ? mobileOrEmail : initialProfile?.mobileNumber,
      allergies: selectedAllergies,
      medicalConditions: hasNoKnownConditions ? [] : selectedMedicalConditions,
      otherMedicalConditionsDescription: hasNoKnownConditions ? '' : otherMedicalConditionsDescription.trim(),
      isFirstPregnancy,
      gravida: isFirstPregnancy ? 1 : Math.max(1, Number(gravida) || 1),
      para: isFirstPregnancy ? 0 : Math.max(0, Number(para) || 0),
      miscarriages: isFirstPregnancy ? 0 : Math.max(0, Number(miscarriages) || 0),
      livingChildren: isFirstPregnancy ? 0 : Math.max(0, Number(livingChildren) || 0),
      previousPregnanciesCount: isFirstPregnancy ? 0 : Number(previousPregnanciesCount) || 0,
      previousDeliveriesCount: isFirstPregnancy ? 0 : Number(previousDeliveriesCount) || 0,
      isFirstBaby,
      previousDeliveryMethod: isFirstPregnancy ? 'None' : previousDeliveryMethod,
      previousComplications: isFirstPregnancy ? [] : previousComplications,
      pregnancyType,
      ivfTreatmentStatus,
      fertilityTreatmentDetails: fertilityTreatmentDetails.trim(),
      prescribedSupplements,
      regionalCuisinePreference,
      doctorAdvisedFoodsToAvoid,
      consentToHealthDataStorage,
      consentAcceptedAt: consentToHealthDataStorage ? new Date().toISOString() : undefined,
      consentVersion: consentToHealthDataStorage ? '2026-12-v1' : undefined,
      waterIntakeGoalMl: initialProfile?.waterIntakeGoalMl || 2500,
      waterReminderSettings: initialProfile?.waterReminderSettings || {
        enabled: true,
        intervalMinutes: 60,
        scheduleType: '1hour',
        customMinutes: 45,
        soundEnabled: true
      },
      healthChecklist: initialProfile?.healthChecklist || [
        { id: 'chk-1', text: 'Daily Prenatal Folic Acid & Iron supplement', completed: true },
        { id: 'chk-2', text: 'Drink 2.5 Liters of pure water', completed: false },
        { id: 'chk-3', text: '30-minute gentle maternal walk', completed: false },
        { id: 'chk-4', text: 'Calcium rich snack (Curd / Ragi / Paneer)', completed: false }
      ]
    };

    onSaveProfile(finalProfile, locationState);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#223030]/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-[#EFEFE9] rounded-3xl max-w-2xl w-full shadow-2xl border border-[#523D35]/40 overflow-hidden text-[#223030] my-6 animate-in fade-in zoom-in-95 flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="bg-[#223030] text-[#EFEFE9] p-5 sm:p-6 relative border-b border-[#523D35] shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-[#523D35] border border-[#BBA58F]/40 flex items-center justify-center font-bold text-xl text-[#BBA58F]">
                <Baby className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-black tracking-tight text-[#EFEFE9]">
                  Personalized Maternal Health Profile
                </h2>
                <p className="text-xs text-[#E8D9CD]">
                  ICMR-NIN &amp; FOGSI Clinical Standards • Step {currentStep} of 5
                </p>
              </div>
            </div>

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-[#523D35]/70 hover:bg-[#523D35] text-[#E8D9CD] flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* 5-Step Progress Indicators */}
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2 mt-4 pt-3 border-t border-[#523D35]/60 text-center">
            {[
              { num: 1, title: 'Basic Info' },
              { num: 2, title: 'Pregnancy' },
              { num: 3, title: 'Medical' },
              { num: 4, title: 'Treatments' },
              { num: 5, title: 'Diet & Privacy' }
            ].map((step) => {
              const isPassed = currentStep > step.num;
              const isCurrent = currentStep === step.num;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setCurrentStep(step.num as any)}
                  className={`py-1.5 px-1 rounded-xl text-[10px] font-black transition flex flex-col items-center gap-0.5 cursor-pointer ${
                    isCurrent
                      ? 'bg-[#BBA58F] text-[#223030] shadow-xs'
                      : isPassed
                      ? 'bg-[#523D35] text-[#E8D9CD]'
                      : 'bg-[#223030]/60 text-[#959D90] border border-[#523D35]/50'
                  }`}
                >
                  <span className="leading-none">Step {step.num}</span>
                  <span className="hidden sm:inline truncate max-w-[80px]">{step.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSaveComplete} className="p-5 sm:p-7 overflow-y-auto overscroll-contain flex-1 space-y-6">

          {/* STEP 1: Basic Information & Physical Vitals */}
          {currentStep === 1 && (
            <div className="space-y-5 animate-in fade-in">
              <div className="bg-[#E8D9CD] p-3.5 rounded-2xl border border-[#959D90]/50 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#523D35] shrink-0 mt-0.5" />
                <p className="text-xs text-[#523D35] leading-relaxed">
                  Basic physical metrics determine your individualized pre-pregnancy BMI, gestational calorie targets, and recommended weight progression envelope under ICMR-NIN &amp; FOGSI clinical guidelines.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-[#523D35] block mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter mother's full name"
                    className="w-full px-3.5 py-2.5 bg-white border border-[#959D90]/50 rounded-xl text-xs font-semibold text-[#223030] outline-none focus:ring-2 focus:ring-[#523D35]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#523D35] block mb-1">Mother's Age (Years)</label>
                  <input
                    type="number"
                    min="16"
                    max="55"
                    required
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#959D90]/50 rounded-xl text-xs font-semibold text-[#223030] outline-none focus:ring-2 focus:ring-[#523D35]"
                  />
                </div>
              </div>

              {/* Physical Vitals (Height & Weight) */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#523D35] block mb-1">Height (cm)</label>
                  <input
                    type="number"
                    min="120"
                    max="210"
                    required
                    value={heightCm}
                    onChange={(e) => setHeightCm(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-[#959D90]/50 rounded-xl text-xs font-bold text-[#223030] outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#523D35] block mb-1">Current Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="30"
                    max="180"
                    required
                    value={currentWeightKg}
                    onChange={(e) => setCurrentWeightKg(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-[#959D90]/50 rounded-xl text-xs font-bold text-[#223030] outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#523D35] block mb-1">Pre-Pregnancy (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="30"
                    max="180"
                    required
                    value={prePregnancyWeightKg}
                    onChange={(e) => setPrePregnancyWeightKg(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-[#959D90]/50 rounded-xl text-xs font-bold text-[#223030] outline-none"
                  />
                </div>
              </div>

              {/* Live Pre-Pregnancy BMI Preview */}
              {(() => {
                const hM = (Number(heightCm) || 0) / 100;
                const bmiVal = hM > 0 && prePregnancyWeightKg > 0 ? Number((prePregnancyWeightKg / (hM * hM)).toFixed(1)) : null;
                if (!bmiVal) return null;
                const cat = bmiVal < 18.5 ? 'Underweight' : bmiVal < 25 ? 'Normal weight' : bmiVal < 30 ? 'Overweight' : 'Obese';
                return (
                  <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-white border border-[#959D90]/40 text-xs">
                    <span className="font-semibold text-[#523D35]">Pre-pregnancy BMI</span>
                    <span className="font-black text-[#223030]">
                      {bmiVal} <span className="text-[#523D35] font-semibold">({cat})</span>
                    </span>
                  </div>
                );
              })()}

              {/* Pregnancy Dates: LMP, Expected Due Date & Revised EDD (No Default Assumed) */}
              <div className="bg-[#E8D9CD]/60 p-4 rounded-2xl border border-[#959D90]/50 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-extrabold text-[#223030] uppercase tracking-wider flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#523D35]" />
                    <span>Pregnancy Dates (Exact Stage Calculation)</span>
                  </span>
                  {liveStage.hasStageData && liveStage.week !== null ? (
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                      liveStage.isOverdue
                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                        : 'bg-[#223030] text-[#EFEFE9]'
                    }`}>
                      {t('common.week', 'Week')} {liveStage.week} ({liveStage.gestationalAgeShort}) • {liveStage.trimester}
                      {liveStage.isOverdue ? ' (Overdue — Contact Doctor)' : ` (${liveStage.weeksToDelivery}w left)`}
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                      LMP or Due Date Required
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-[#523D35] block mb-1">
                      Last Menstrual Period (LMP)
                    </label>
                    <input
                      type="date"
                      max={getTodayLocalIsoDate()}
                      value={lmpDate}
                      onChange={(e) => handleLmpDateChange(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#959D90]/50 rounded-xl text-xs font-semibold text-[#223030] outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-[#523D35] block mb-1">
                      Expected Due Date (EDD)
                    </label>
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => handleDueDateChange(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#959D90]/50 rounded-xl text-xs font-semibold text-[#223030] outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-[#523D35] block mb-1">
                      Doctor&apos;s Revised EDD (Optional)
                    </label>
                    <input
                      type="date"
                      value={revisedDueDate}
                      onChange={(e) => {
                        setRevisedDueDate(e.target.value);
                        setStagePromptNotice(null);
                      }}
                      className="w-full px-3 py-2 bg-white border border-[#959D90]/50 rounded-xl text-xs font-semibold text-[#223030] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#523D35] block mb-1">
                    Ultrasound / Scan Confirmation Date (Optional)
                  </label>
                  <input
                    type="date"
                    max={getTodayLocalIsoDate()}
                    value={scanConfirmedDueDate}
                    onChange={(e) => setScanConfirmedDueDate(e.target.value)}
                    className="w-full sm:w-1/2 px-3 py-2 bg-white border border-[#959D90]/50 rounded-xl text-xs font-semibold text-[#223030] outline-none"
                  />
                </div>

                <div className="flex items-center justify-between flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setUseWeekEstimateHelper((prev) => !prev)}
                    className="text-[11px] font-bold text-[#523D35] underline hover:text-[#223030] cursor-pointer"
                  >
                    {useWeekEstimateHelper
                      ? 'Hide approximate week helper'
                      : "Don't know your exact LMP/Due Date? Estimate from current week"}
                  </button>
                  {stagePromptNotice && (
                    <span className="text-[11px] font-bold text-amber-800">{stagePromptNotice}</span>
                  )}
                </div>

                {useWeekEstimateHelper && (
                  <div className="p-3 rounded-xl bg-white border border-[#959D90]/40 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#523D35]">Select Approximate Current Week (1–40)</label>
                      <span className="text-xs font-black text-[#223030] bg-[#E8D9CD] px-2 py-0.5 rounded-md">
                        {estimatedWeekInput > 0 ? `Week ${estimatedWeekInput}` : 'Not selected'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="40"
                      value={estimatedWeekInput > 0 ? estimatedWeekInput : 1}
                      onChange={(e) => handleApplyEstimatedWeek(Number(e.target.value))}
                      className="w-full accent-[#523D35] cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-[#959D90] font-bold">
                      <span>Week 1 (T1)</span>
                      <span>Week 14 (T2)</span>
                      <span>Week 28 (T3)</span>
                      <span>Week 40</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Geographic Cascading Location */}
              <div className="space-y-3 pt-2 border-t border-[#959D90]/30">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-[#523D35] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#523D35]" />
                    <span>State &amp; Local Location</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleDetectGps}
                    disabled={isDetectingGps}
                    className="text-[11px] font-bold text-[#223030] bg-[#E8D9CD] hover:bg-[#BBA58F]/40 px-2.5 py-1 rounded-lg border border-[#959D90]/40 flex items-center gap-1 cursor-pointer"
                  >
                    <Compass className="w-3 h-3 text-[#523D35]" />
                    <span>{isDetectingGps ? 'Locating...' : 'Auto-detect GPS'}</span>
                  </button>
                </div>

                {gpsSuccessNotice && (
                  <div className="p-2.5 rounded-xl bg-[#223030] text-[#EFEFE9] text-xs font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#BBA58F]" />
                    <span>{gpsSuccessNotice}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="text-[10px] font-bold text-[#523D35] block mb-1">State</label>
                    <select
                      value={selectedState}
                      onChange={(e) => setSelectedState(e.target.value)}
                      className="w-full p-2 bg-white border border-[#959D90]/50 rounded-xl text-xs font-semibold text-[#223030]"
                    >
                      {allStates.map((st) => (
                        <option key={st.state} value={st.state}>{st.state}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-[#523D35] block mb-1">District</label>
                    <select
                      value={selectedDistrict}
                      onChange={(e) => setSelectedDistrict(e.target.value)}
                      className="w-full p-2 bg-white border border-[#959D90]/50 rounded-xl text-xs font-semibold text-[#223030]"
                    >
                      {districtsList.map((d) => (
                        <option key={d.name} value={d.name}>{d.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-[#523D35] block mb-1">Taluk</label>
                    <select
                      value={selectedTaluk}
                      onChange={(e) => setSelectedTaluk(e.target.value)}
                      className="w-full p-2 bg-white border border-[#959D90]/50 rounded-xl text-xs font-semibold text-[#223030]"
                    >
                      {taluksList.map((t) => (
                        <option key={t.name} value={t.name}>{t.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-[#523D35] block mb-1">Village / Town</label>
                    <input
                      type="text"
                      value={isUsingCustomVillage ? customVillageInput : selectedVillageOrTown}
                      onChange={(e) => {
                        setIsUsingCustomVillage(true);
                        setCustomVillageInput(e.target.value);
                      }}
                      className="w-full p-2 bg-white border border-[#959D90]/50 rounded-xl text-xs font-semibold text-[#223030]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Pregnancy Information & History */}
          {currentStep === 2 && (
            <div className="space-y-5 animate-in fade-in">
              {/* First Pregnancy Question */}
              <div className="bg-[#E8D9CD] p-4 rounded-2xl border border-[#959D90]/50 space-y-2.5">
                <label className="text-xs font-extrabold text-[#223030] block">
                  Is this your first pregnancy? (Primi-gravida)
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setIsFirstPregnancy(true);
                      setIsFirstBaby(true);
                      setPreviousPregnanciesCount(0);
                      setPreviousDeliveriesCount(0);
                      setPreviousDeliveryMethod('None');
                      setPreviousComplications(['None / Healthy previous delivery']);
                    }}
                    className={`p-3 rounded-xl text-xs font-bold border transition text-center cursor-pointer ${
                      isFirstPregnancy
                        ? 'bg-[#223030] text-[#EFEFE9] border-[#223030] shadow-xs'
                        : 'bg-[#EFEFE9] text-[#523D35] border-[#959D90]/40'
                    }`}
                  >
                    ✓ Yes, this is my first pregnancy
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsFirstPregnancy(false)}
                    className={`p-3 rounded-xl text-xs font-bold border transition text-center cursor-pointer ${
                      !isFirstPregnancy
                        ? 'bg-[#223030] text-[#EFEFE9] border-[#223030] shadow-xs'
                        : 'bg-[#EFEFE9] text-[#523D35] border-[#959D90]/40'
                    }`}
                  >
                    No, I have been pregnant before
                  </button>
                </div>
              </div>

              {/* Previous History (if not first pregnancy) */}
              {!isFirstPregnancy && (
                <div className="p-4 rounded-2xl bg-white border border-[#959D90]/40 space-y-4 animate-in fade-in">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-[#523D35] block mb-1">Gravida (total pregnancies)</label>
                      <input
                        type="number"
                        min="1"
                        max="15"
                        value={gravida}
                        onChange={(e) => {
                          const g = Number(e.target.value);
                          setGravida(g);
                          setPreviousPregnanciesCount(Math.max(0, g - 1));
                        }}
                        className="w-full p-2 bg-[#EFEFE9] border border-[#959D90]/50 rounded-xl text-xs font-bold text-[#223030]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-[#523D35] block mb-1">Para (births)</label>
                      <input
                        type="number"
                        min="0"
                        max="15"
                        value={para}
                        onChange={(e) => {
                          const p = Number(e.target.value);
                          setPara(p);
                          setPreviousDeliveriesCount(p);
                          setIsFirstBaby(p === 0);
                        }}
                        className="w-full p-2 bg-[#EFEFE9] border border-[#959D90]/50 rounded-xl text-xs font-bold text-[#223030]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-[#523D35] block mb-1">Miscarriages</label>
                      <input
                        type="number"
                        min="0"
                        max="15"
                        value={miscarriages}
                        onChange={(e) => setMiscarriages(Number(e.target.value))}
                        className="w-full p-2 bg-[#EFEFE9] border border-[#959D90]/50 rounded-xl text-xs font-bold text-[#223030]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-[#523D35] block mb-1">Living children</label>
                      <input
                        type="number"
                        min="0"
                        max="15"
                        value={livingChildren}
                        onChange={(e) => setLivingChildren(Number(e.target.value))}
                        className="w-full p-2 bg-[#EFEFE9] border border-[#959D90]/50 rounded-xl text-xs font-bold text-[#223030]"
                      />
                    </div>
                  </div>

                  {/* Previous Delivery Method */}
                  <div>
                    <label className="text-xs font-bold text-[#523D35] block mb-1.5">
                      If you had a previous delivery, what was the delivery method?
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {[
                        'Normal / Vaginal delivery',
                        'Caesarean / C-section',
                        'Assisted delivery'
                      ].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPreviousDeliveryMethod(m as any)}
                          className={`p-2.5 rounded-xl text-xs font-semibold border transition text-left cursor-pointer ${
                            previousDeliveryMethod === m
                              ? 'bg-[#523D35] text-[#EFEFE9] border-[#523D35] font-bold'
                              : 'bg-[#EFEFE9] text-[#523D35] border-[#959D90]/40'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Previous Complications */}
                  <div>
                    <label className="text-xs font-bold text-[#523D35] block mb-1.5">
                      Any complications experienced in earlier pregnancies? (Select all that apply)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {PREVIOUS_COMPLICATIONS_LIST.map((comp) => {
                        const isChecked = previousComplications.includes(comp);
                        return (
                          <button
                            key={comp}
                            type="button"
                            onClick={() => toggleComplication(comp)}
                            className={`p-2.5 rounded-xl text-xs font-medium border text-left flex items-center justify-between cursor-pointer transition ${
                              isChecked
                                ? 'bg-[#223030] text-[#EFEFE9] border-[#223030]'
                                : 'bg-[#EFEFE9] text-[#523D35] border-[#959D90]/40 hover:bg-[#E8D9CD]'
                            }`}
                          >
                            <span>{comp}</span>
                            {isChecked && <Check className="w-3.5 h-3.5 text-[#BBA58F]" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Current Pregnancy Type: Single vs Twins */}
              <div className="bg-[#E8D9CD] p-4 rounded-2xl border border-[#959D90]/50 space-y-2">
                <label className="text-xs font-extrabold text-[#223030] block">
                  Current Pregnancy Type
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { id: 'Single pregnancy', label: 'Single Baby' },
                    { id: 'Twins', label: 'Twins (Twin Gestation)' },
                    { id: 'Triplets or more', label: 'Triplets or More' }
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPregnancyType(t.id as any)}
                      className={`p-3 rounded-xl text-xs font-bold border transition text-center cursor-pointer ${
                        pregnancyType === t.id
                          ? 'bg-[#223030] text-[#EFEFE9] border-[#223030] shadow-xs'
                          : 'bg-[#EFEFE9] text-[#523D35] border-[#959D90]/40'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Medical and Health Information */}
          {currentStep === 3 && (
            <div className="space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between">
                <label className="text-xs font-extrabold text-[#223030] uppercase tracking-wider">
                  Existing or Pregnancy-Related Medical Conditions
                </label>
                <button
                  type="button"
                  onClick={handleSelectNoConditions}
                  className={`px-3 py-1 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    hasNoKnownConditions
                      ? 'bg-[#0E5838] text-white border-[#0E5838]'
                      : 'bg-[#E8D9CD] text-[#523D35] border-[#959D90]/40'
                  }`}
                >
                  ✓ No Known Medical Conditions
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MEDICAL_CONDITIONS_LIST.map((item) => {
                  const isChecked = selectedMedicalConditions.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleMedicalCondition(item.id)}
                      className={`p-3 rounded-xl text-xs font-semibold border text-left flex items-center justify-between transition cursor-pointer ${
                        isChecked
                          ? 'bg-[#223030] text-[#EFEFE9] border-[#223030] shadow-xs'
                          : 'bg-white text-[#523D35] border-[#959D90]/40 hover:bg-[#E8D9CD]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {isChecked ? (
                        <Check className="w-4 h-4 text-[#BBA58F]" />
                      ) : (
                        <div className="w-4 h-4 rounded-md border border-[#959D90]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Other medical conditions free text */}
              <div className="pt-2">
                <label className="text-xs font-bold text-[#523D35] block mb-1">
                  Other medical conditions, notes, or doctor instructions (Optional)
                </label>
                <textarea
                  rows={2}
                  value={otherMedicalConditionsDescription}
                  onChange={(e) => {
                    setHasNoKnownConditions(false);
                    setOtherMedicalConditionsDescription(e.target.value);
                  }}
                  placeholder="e.g. Mild cardiac murmur, mild asthma during winter, lactose intolerance..."
                  className="w-full p-3 bg-white border border-[#959D90]/50 rounded-xl text-xs font-medium text-[#223030] outline-none"
                />
              </div>
            </div>
          )}

          {/* STEP 4: Fertility & Treatments (Sensitive / Optional) */}
          {currentStep === 4 && (
            <div className="space-y-5 animate-in fade-in">
              <div className="bg-[#E8D9CD] p-4 rounded-2xl border border-[#959D90]/50 space-y-2">
                <div className="flex items-center gap-2 text-xs font-black text-[#223030]">
                  <Lock className="w-4 h-4 text-[#523D35]" />
                  <span>Confidential Maternal Reproductive Care (Optional)</span>
                </div>
                <p className="text-xs text-[#523D35] leading-relaxed">
                  Sharing fertility history helps our nutrition engine recommend progesterone-friendly nutrients, gentle digestive foods, and accurate trimester timing. All health records remain private and encrypted.
                </p>
              </div>

              {/* Conception & Assisted Technology */}
              <div className="space-y-2">
                <label className="text-xs font-extrabold text-[#223030] block">
                  Did this pregnancy involve fertility treatments or IVF?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    'Natural conception',
                    'IVF (In Vitro Fertilization)',
                    'IUI (Intrauterine Insemination)',
                    'Ovulation induction / fertility medications',
                    'Other assisted reproductive technology',
                    'Prefer not to say'
                  ].map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setIvfTreatmentStatus(status as any)}
                      className={`p-3 rounded-xl text-xs font-semibold border text-left transition cursor-pointer ${
                        ivfTreatmentStatus === status
                          ? 'bg-[#223030] text-[#EFEFE9] border-[#223030] font-bold shadow-xs'
                          : 'bg-white text-[#523D35] border-[#959D90]/40 hover:bg-[#E8D9CD]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {/* Doctor Recommended Supplements & Hormone Support */}
              <div className="space-y-2 pt-2 border-t border-[#959D90]/30">
                <label className="text-xs font-extrabold text-[#223030] block">
                  Are you currently taking any prescribed prenatal supplements or hormone support?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PRESCRIBED_SUPPLEMENTS_LIST.map((supp) => {
                    const isChecked = prescribedSupplements.includes(supp);
                    return (
                      <button
                        key={supp}
                        type="button"
                        onClick={() => toggleSupplement(supp)}
                        className={`p-2.5 rounded-xl text-xs font-semibold border text-left flex items-center justify-between transition cursor-pointer ${
                          isChecked
                            ? 'bg-[#523D35] text-[#EFEFE9] border-[#523D35] font-bold'
                            : 'bg-white text-[#523D35] border-[#959D90]/40'
                        }`}
                      >
                        <span className="truncate">{supp}</span>
                        {isChecked && <Check className="w-3.5 h-3.5 text-[#BBA58F]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: Dietary Preferences, Allergies & Privacy Consent */}
          {currentStep === 5 && (
            <div className="space-y-5 animate-in fade-in">
              {/* Diet Preference */}
              <div>
                <label className="text-xs font-extrabold text-[#223030] uppercase tracking-wider block mb-2">
                  Dietary Preference
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDietPreference('Vegetarian')}
                    className={`p-3 rounded-xl text-xs font-black border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      dietPreference === 'Vegetarian'
                        ? 'bg-[#0E5838] text-white border-[#0E5838] shadow-xs'
                        : 'bg-white text-[#523D35] border-[#959D90]/40'
                    }`}
                  >
                    <Utensils className="w-3.5 h-3.5" />
                    <span>Vegetarian</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDietPreference('Eggetarian')}
                    className={`p-3 rounded-xl text-xs font-black border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      dietPreference === 'Eggetarian'
                        ? 'bg-[#523D35] text-white border-[#523D35] shadow-xs'
                        : 'bg-white text-[#523D35] border-[#959D90]/40'
                    }`}
                  >
                    <Utensils className="w-3.5 h-3.5" />
                    <span>Eggetarian</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDietPreference('Non-Vegetarian')}
                    className={`p-3 rounded-xl text-xs font-black border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      dietPreference === 'Non-Vegetarian'
                        ? 'bg-[#8B1D1D] text-white border-[#8B1D1D] shadow-xs'
                        : 'bg-white text-[#523D35] border-[#959D90]/40'
                    }`}
                  >
                    <Utensils className="w-3.5 h-3.5" />
                    <span>Non-Veg</span>
                  </button>
                </div>
              </div>

              {/* Regional Cuisine Preference */}
              <div>
                <label className="text-xs font-extrabold text-[#223030] uppercase tracking-wider block mb-1.5">
                  Regional Cuisine Heritage Preference
                </label>
                <select
                  value={regionalCuisinePreference}
                  onChange={(e) => setRegionalCuisinePreference(e.target.value)}
                  className="w-full p-2.5 bg-white border border-[#959D90]/50 rounded-xl text-xs font-bold text-[#223030]"
                >
                  <option value="Karnataka">Karnataka (ಕರ್ನಾಟಕ) Cuisine</option>
                  <option value="Tamil Nadu">Tamil Nadu (தமிழ்நாடு) Cuisine</option>
                  <option value="Kerala">Kerala (കേരളം) Cuisine</option>
                  <option value="Andhra Pradesh">Andhra Pradesh (ఆంధ్రప్రదేశ్) Cuisine</option>
                  <option value="Telangana">Telangana (తెలంగాణ) Cuisine</option>
                  <option value="Puducherry">Puducherry (புதுச்சேரி) Cuisine</option>
                </select>
              </div>

              {/* Food Allergies */}
              <div className="space-y-2 pt-2 border-t border-[#959D90]/30">
                <label className="text-xs font-extrabold text-[#223030] uppercase tracking-wider block">
                  Food Allergies &amp; Intolerances
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {COMMON_ALLERGIES.map((allergy) => {
                    const isSelected = selectedAllergies.includes(allergy);
                    return (
                      <button
                        key={allergy}
                        type="button"
                        onClick={() => toggleAllergy(allergy)}
                        className={`p-2 rounded-xl text-xs font-semibold border text-left flex items-center justify-between transition cursor-pointer ${
                          isSelected
                            ? 'bg-[#523D35] text-[#EFEFE9] border-[#523D35]'
                            : 'bg-white text-[#523D35] border-[#959D90]/40'
                        }`}
                      >
                        <span className="truncate">{allergy}</span>
                        {isSelected && <Check className="w-3 h-3 text-[#BBA58F]" />}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={customAllergyInput}
                    onChange={(e) => setCustomAllergyInput(e.target.value)}
                    placeholder="Add other allergen (e.g. Brinjal, Pineapple)..."
                    className="flex-1 px-3 py-2 bg-white border border-[#959D90]/50 rounded-xl text-xs font-medium text-[#223030] outline-none"
                  />
                  <button
                    type="button"
                    onClick={addCustomAllergy}
                    className="px-3.5 py-2 bg-[#E8D9CD] hover:bg-[#BBA58F]/40 text-[#223030] rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
              </div>

              {/* Doctor Advised Foods To Avoid */}
              <div className="space-y-2 pt-2 border-t border-[#959D90]/30">
                <label className="text-xs font-extrabold text-[#223030] uppercase tracking-wider block">
                  Foods Your Doctor Asked You to Avoid Specifically
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={doctorAvoidInput}
                    onChange={(e) => setDoctorAvoidInput(e.target.value)}
                    placeholder="e.g. Papaya, Raw fenugreek, High sodium pickles..."
                    className="flex-1 px-3 py-2 bg-white border border-[#959D90]/50 rounded-xl text-xs font-medium text-[#223030] outline-none"
                  />
                  <button
                    type="button"
                    onClick={addDoctorAvoidFood}
                    className="px-3.5 py-2 bg-[#523D35] text-[#EFEFE9] rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    + Avoid
                  </button>
                </div>
                {doctorAdvisedFoodsToAvoid.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {doctorAdvisedFoodsToAvoid.map((food) => (
                      <span
                        key={food}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#523D35] text-[#EFEFE9] rounded-lg text-xs font-bold"
                      >
                        <span>{food}</span>
                        <button
                          type="button"
                          onClick={() => setDoctorAdvisedFoodsToAvoid(doctorAdvisedFoodsToAvoid.filter(f => f !== food))}
                          className="hover:opacity-75 cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Privacy and Health Data Storage Consent Checkbox */}
              <div className="bg-[#E8D9CD] p-4 rounded-2xl border border-[#959D90]/50 space-y-2 pt-3">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentToHealthDataStorage}
                    onChange={(e) => setConsentToHealthDataStorage(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-[#523D35] rounded"
                  />
                  <div className="space-y-1 text-xs text-[#523D35] leading-relaxed">
                    <span className="font-extrabold text-[#223030] block">
                      Consent to Secure Maternal Health Data Storage
                    </span>
                    <p>
                      I consent to PregNutri AI securely storing my gestational health metrics, BMI progression, and dietary requirements in accordance with digital privacy standards. My data is used exclusively to generate personalized clinical nutrition guidance and will not be shared externally.
                    </p>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* Wizard Footer Controls */}
          <div className="pt-4 border-t border-[#959D90]/30 flex items-center justify-between gap-3 shrink-0">
            {currentStep > 1 ? (
              <button
                type="button"
                onClick={() => setCurrentStep((currentStep - 1) as any)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#523D35] bg-[#E8D9CD] hover:bg-[#BBA58F]/30 border border-[#959D90]/40 flex items-center gap-1.5 transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous Step</span>
              </button>
            ) : (
              <div />
            )}

            {currentStep < 5 ? (
              <button
                type="button"
                onClick={() => setCurrentStep((currentStep + 1) as any)}
                className="px-5 py-2.5 rounded-xl text-xs font-black bg-[#223030] hover:bg-[#523D35] text-[#EFEFE9] flex items-center gap-1.5 shadow-md transition cursor-pointer"
              >
                <span>Next Step</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#BBA58F]" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!consentToHealthDataStorage}
                className="px-6 py-2.5 rounded-xl text-xs font-black bg-[#0E5838] hover:bg-[#0B462C] text-white flex items-center gap-1.5 shadow-md transition cursor-pointer disabled:opacity-50"
              >
                <Check className="w-4 h-4 text-emerald-200" />
                <span>Save Maternal Profile &amp; Generate Plan</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
