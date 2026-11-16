import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  Upload,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  X,
  RefreshCw,
  Info,
  Edit2,
  Clock,
  ShieldAlert,
  Flame,
  Wheat,
  Droplets,
  Scale,
  Check
} from 'lucide-react';
import { ScheduledMealEntry, UserProfile, GlobalLocationState } from '../../types';
import { useLanguage, DualText } from '../../services/language_service';
import { checkFoodAllergies } from '../../utils/allergy_checker';

interface MealPhotoModalProps {
  isOpen: boolean;
  onClose: () => void;
  meal: ScheduledMealEntry | null;
  userProfile: UserProfile;
  globalLocation?: GlobalLocationState;
  onConfirmMeal: (mealId: string, confirmedData: Partial<ScheduledMealEntry>) => void;
}

export const MealPhotoModal: React.FC<MealPhotoModalProps> = ({
  isOpen,
  onClose,
  meal,
  userProfile,
  globalLocation,
  onConfirmMeal
}) => {
  const { t, currentLanguageCode } = useLanguage();

  const [step, setStep] = useState<'upload' | 'analyzing' | 'confirm'>('upload');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form fields for meal confirmation
  const [foodName, setFoodName] = useState<string>('');
  const [portionText, setPortionText] = useState<string>('1 plate (~300g)');
  const [calories, setCalories] = useState<number>(350);
  const [protein, setProtein] = useState<number>(12);
  const [carbs, setCarbs] = useState<number>(55);
  const [fat, setFat] = useState<number>(9);
  const [fibre, setFibre] = useState<number>(6);
  const [confidenceScore, setConfidenceScore] = useState<number>(88);
  const [notes, setNotes] = useState<string>('');
  const [safetyNotes, setSafetyNotes] = useState<string[]>([]);
  const [nutritionalHighlights, setNutritionalHighlights] = useState<string[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (isOpen && meal) {
      setStep('upload');
      setPhotoPreview(meal.photoUrl || null);
      setFoodName(meal.foodName || '');
      if (meal.nutrition) {
        setCalories(meal.nutrition.calories || 350);
        setProtein(meal.nutrition.protein || 12);
        setCarbs(meal.nutrition.carbs || 55);
        setFat(meal.nutrition.fat || 9);
        setFibre(meal.nutrition.fibre || 6);
      }
      setConfidenceScore(meal.confidenceScore ? Math.round(meal.confidenceScore <= 1 ? meal.confidenceScore * 100 : meal.confidenceScore) : 88);
      setNotes(meal.notes || '');
      setErrorMessage(null);
    }
  }, [isOpen, meal]);

  // Clean up camera stream on close
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const startCamera = async () => {
    setErrorMessage(null);
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setIsCameraActive(true);
      } else {
        setErrorMessage('Camera access not supported on this browser. Please upload a photo file.');
      }
    } catch (err: any) {
      setErrorMessage('Camera permission was denied. Please select an image file instead.');
      setIsCameraActive(false);
    }
  };

  const capturePhotoFromCamera = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        stopCamera();
        setPhotoPreview(dataUrl);
        analyzeImage(dataUrl);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setErrorMessage('File size exceeds 10MB limit. Please upload a smaller image.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        setPhotoPreview(base64);
        analyzeImage(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeImage = async (base64Image: string) => {
    setStep('analyzing');
    setErrorMessage(null);

    try {
      const response = await fetch('/api/scan-food-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: base64Image,
          profile: userProfile,
          location: globalLocation,
          language: currentLanguageCode
        })
      });

      if (!response.ok) {
        throw new Error(`Analysis failed with HTTP ${response.status}`);
      }

      const data = await response.json();

      if (data.isRealFoodPhoto === false) {
        setErrorMessage(data.rejectionReason || 'Please capture a clear, real photograph of your meal plate.');
        setStep('upload');
        return;
      }

      // Extract Detected foods & macros
      const foodsList = data.detectedFoods || [];
      const primaryNames = foodsList.map((f: any) => f.name || f.regionalName).filter(Boolean);
      const combinedName = primaryNames.join(', ') || data.dishOverview || 'Maternal Nutritious Meal';

      const totalNutrients = data.totalEstimatedNutrition || {};
      const cal = Math.round(totalNutrients.calories || (foodsList.reduce((acc: number, f: any) => acc + (f.estimatedNutrients?.calories || 0), 0)) || 350);
      const prot = Math.round(totalNutrients.protein || (foodsList.reduce((acc: number, f: any) => acc + (f.estimatedNutrients?.protein || 0), 0)) || 12);
      const crb = Math.round(totalNutrients.carbohydrates || (foodsList.reduce((acc: number, f: any) => acc + (f.estimatedNutrients?.carbohydrates || 0), 0)) || 55);
      const ft = Math.round(totalNutrients.fat || (foodsList.reduce((acc: number, f: any) => acc + (f.estimatedNutrients?.fat || 0), 0)) || 9);
      const fib = Math.round(totalNutrients.fiber || (foodsList.reduce((acc: number, f: any) => acc + (f.estimatedNutrients?.fiber || 0), 0)) || 6);

      const confidence = data.detectionConfidence || (foodsList[0]?.confidence) || 82;

      setFoodName(combinedName);
      setPortionText(foodsList[0]?.portionDescription || '1 standard serving');
      setCalories(cal);
      setProtein(prot);
      setCarbs(crb);
      setFat(ft);
      setFibre(fib);
      setConfidenceScore(confidence);
      setSafetyNotes(data.safetyConcerns || []);
      setNutritionalHighlights(data.nutritionalHighlights || []);

      // Check user allergies against detected foods
      const allergies = userProfile.allergies || [];
      const triggeredAllergies: string[] = [];
      allergies.forEach((allergy) => {
        if (combinedName.toLowerCase().includes(allergy.toLowerCase())) {
          triggeredAllergies.push(allergy);
        }
      });
      if (triggeredAllergies.length > 0) {
        setSafetyNotes((prev) => [
          ...prev,
          `⚠️ Allergy Alert: This plate may contain ${triggeredAllergies.join(', ')} matching your profile!`
        ]);
      }

      setStep('confirm');
    } catch (err: any) {
      console.warn('AI Vision scan error, using default nutrition template:', err);
      // Graceful fallback to editable template so user is never blocked
      setFoodName(meal?.customLabel || 'Nutritious Maternal Meal');
      setCalories(350);
      setProtein(14);
      setCarbs(50);
      setFat(10);
      setFibre(5);
      setConfidenceScore(70);
      setStep('confirm');
    }
  };

  const handleSaveAndConfirm = () => {
    if (!meal) return;

    const actualLoggedTime = new Date().toISOString();

    onConfirmMeal(meal.id, {
      status: 'completed',
      actualTime: actualLoggedTime,
      foodName: foodName.trim() || meal.customLabel || 'Meal Plate',
      photoUrl: photoPreview || undefined,
      confidenceScore: confidenceScore / 100,
      nutrition: {
        calories,
        protein,
        carbs,
        fat,
        fibre
      },
      userConfirmed: true,
      notes: notes.trim()
    });

    onClose();
  };

  if (!isOpen || !meal) return null;

  const isLowConfidence = confidenceScore < 75;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-[#FFFFFF] border border-[#BBA58F]/50 rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden my-auto text-[#223030]">
        {/* Header */}
        <div className="bg-[#223030] text-[#EFEFE9] px-5 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Camera className="w-5 h-5 text-[#BBA58F]" />
            <div>
              <h3 className="font-bold text-sm sm:text-base flex items-center gap-1.5">
                <span>AI Meal Photo Analysis</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#523D35] text-[#E8D9CD] font-medium uppercase">
                  {meal.customLabel || meal.mealType}
                </span>
              </h3>
              <p className="text-[11px] text-[#BBA58F]">Scheduled at {meal.scheduledTime}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* STEP 1: UPLOAD / CAMERA */}
          {step === 'upload' && (
            <div className="space-y-4">
              {isCameraActive ? (
                <div className="relative rounded-2xl overflow-hidden bg-black aspect-video border border-[#959D90]/40 flex items-center justify-center">
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                  <div className="absolute bottom-3 left-0 right-0 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={capturePhotoFromCamera}
                      className="px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2 shadow-lg cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Capture Photo</span>
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="px-4 py-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-[#BBA58F] hover:border-[#223030] rounded-2xl p-6 text-center bg-[#FAF8F5] hover:bg-[#F2EDE6] transition cursor-pointer flex flex-col items-center justify-center space-y-2.5"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-[#E8D9CD] flex items-center justify-center text-[#523D35]">
                      <Upload className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#223030]">Click to upload meal photo</p>
                      <p className="text-xs text-[#523D35] mt-0.5">Supports JPG, PNG, WEBP (Max 10MB)</p>
                    </div>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={startCamera}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-[#223030] hover:bg-[#523D35] text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
                    >
                      <Camera className="w-4 h-4 text-[#BBA58F]" />
                      <span>Use Camera</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStep('confirm');
                        setFoodName(meal.customLabel || 'Nutritious Maternal Meal');
                      }}
                      className="py-2.5 px-4 rounded-xl bg-[#EFEFE9] hover:bg-[#E8D9CD] text-[#523D35] text-xs font-bold transition cursor-pointer"
                    >
                      Skip Photo & Enter Manually
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: ANALYZING SPINNER */}
          {step === 'analyzing' && (
            <div className="py-12 flex flex-col items-center justify-center space-y-4 text-center">
              <div className="relative">
                <div className="w-16 h-16 rounded-full border-4 border-[#BBA58F]/30 border-t-[#223030] animate-spin" />
                <Sparkles className="w-6 h-6 text-[#BBA58F] absolute inset-0 m-auto animate-pulse" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-[#223030]">AI Vision is Analyzing Your Plate...</h4>
                <p className="text-xs text-[#523D35] mt-1 max-w-xs">
                  Estimating dishes, portion weights, protein, iron, and trimester compliance.
                </p>
              </div>
            </div>
          )}

          {/* STEP 3: CONFIRMATION & EDITABLE MACROS */}
          {step === 'confirm' && (
            <div className="space-y-4">
              {/* Photo & Confidence Ribbon */}
              <div className="flex items-center gap-3 p-3 bg-[#FAF8F5] rounded-2xl border border-[#BBA58F]/30">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Meal Preview"
                    className="w-16 h-16 rounded-xl object-cover border border-[#959D90]/40 shrink-0 shadow-2xs"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-[#EFEFE9] flex items-center justify-center shrink-0 border border-[#959D90]/30 text-2xl">
                    🍽️
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 flex-wrap">
                    <span className="text-xs font-black text-[#223030] truncate">
                      {confidenceScore}% AI Confidence
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep('upload')}
                      className="text-[11px] text-[#523D35] hover:text-[#223030] font-bold underline cursor-pointer"
                    >
                      Retake / Upload Other
                    </button>
                  </div>

                  {/* Confidence warning badge */}
                  {isLowConfidence ? (
                    <div className="mt-1 px-2 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 text-amber-700 shrink-0" />
                      <span>Low AI Confidence — Please verify food items & portions</span>
                    </div>
                  ) : (
                    <div className="mt-1 px-2 py-0.5 rounded-md bg-emerald-100 border border-emerald-300 text-emerald-900 text-[10px] font-bold inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-700 shrink-0" />
                      <span>Food items recognized with high confidence</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Editable Fields */}
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-[#523D35] mb-1">Food / Dish Names</label>
                  <input
                    type="text"
                    value={foodName}
                    onChange={(e) => setFoodName(e.target.value)}
                    placeholder="e.g. Ragi Mudde, Sambar, Palak Saaru"
                    className="w-full px-3 py-2 rounded-xl border border-[#959D90]/50 focus:border-[#223030] bg-white font-semibold text-sm outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#523D35] mb-1">Portion Estimate</label>
                  <input
                    type="text"
                    value={portionText}
                    onChange={(e) => setPortionText(e.target.value)}
                    placeholder="e.g. 1 medium bowl (~250g)"
                    className="w-full px-3 py-2 rounded-xl border border-[#959D90]/50 focus:border-[#223030] bg-white font-medium outline-hidden"
                  />
                </div>

                {/* Macro Grid */}
                <div>
                  <label className="block font-bold text-[#523D35] mb-1.5">Estimated Nutritional Breakdown</label>
                  <div className="grid grid-cols-5 gap-2 text-center">
                    <div className="bg-[#EFEFE9] p-2 rounded-xl border border-[#959D90]/25">
                      <span className="text-[10px] text-[#523D35] font-bold block">Calories</span>
                      <input
                        type="number"
                        min="0"
                        value={calories}
                        onChange={(e) => setCalories(Number(e.target.value) || 0)}
                        className="w-full text-center font-black text-xs text-[#223030] bg-transparent outline-hidden"
                      />
                      <span className="text-[9px] text-[#959D90]">kcal</span>
                    </div>

                    <div className="bg-[#EFEFE9] p-2 rounded-xl border border-[#959D90]/25">
                      <span className="text-[10px] text-[#523D35] font-bold block">Protein</span>
                      <input
                        type="number"
                        min="0"
                        value={protein}
                        onChange={(e) => setProtein(Number(e.target.value) || 0)}
                        className="w-full text-center font-black text-xs text-[#223030] bg-transparent outline-hidden"
                      />
                      <span className="text-[9px] text-[#959D90]">g</span>
                    </div>

                    <div className="bg-[#EFEFE9] p-2 rounded-xl border border-[#959D90]/25">
                      <span className="text-[10px] text-[#523D35] font-bold block">Carbs</span>
                      <input
                        type="number"
                        min="0"
                        value={carbs}
                        onChange={(e) => setCarbs(Number(e.target.value) || 0)}
                        className="w-full text-center font-black text-xs text-[#223030] bg-transparent outline-hidden"
                      />
                      <span className="text-[9px] text-[#959D90]">g</span>
                    </div>

                    <div className="bg-[#EFEFE9] p-2 rounded-xl border border-[#959D90]/25">
                      <span className="text-[10px] text-[#523D35] font-bold block">Fat</span>
                      <input
                        type="number"
                        min="0"
                        value={fat}
                        onChange={(e) => setFat(Number(e.target.value) || 0)}
                        className="w-full text-center font-black text-xs text-[#223030] bg-transparent outline-hidden"
                      />
                      <span className="text-[9px] text-[#959D90]">g</span>
                    </div>

                    <div className="bg-[#EFEFE9] p-2 rounded-xl border border-[#959D90]/25">
                      <span className="text-[10px] text-[#523D35] font-bold block">Fibre</span>
                      <input
                        type="number"
                        min="0"
                        value={fibre}
                        onChange={(e) => setFibre(Number(e.target.value) || 0)}
                        className="w-full text-center font-black text-xs text-[#223030] bg-transparent outline-hidden"
                      />
                      <span className="text-[9px] text-[#959D90]">g</span>
                    </div>
                  </div>
                </div>

                {/* Safety & Highlights Notes */}
                {safetyNotes.length > 0 && (
                  <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-300 text-[11px] text-amber-900 space-y-1">
                    <span className="font-bold flex items-center gap-1 text-amber-950">
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
                      Maternal Safety & Allergen Guardrails
                    </span>
                    {safetyNotes.map((sn, idx) => (
                      <p key={idx} className="leading-relaxed">• {sn}</p>
                    ))}
                  </div>
                )}

                {nutritionalHighlights.length > 0 && (
                  <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-300 text-[11px] text-emerald-900">
                    <span className="font-bold block mb-0.5">🌟 Nutritional Highlights:</span>
                    <p>{nutritionalHighlights.join(' • ')}</p>
                  </div>
                )}

                <div>
                  <label className="block font-bold text-[#523D35] mb-1">Personal Notes (Optional)</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Eaten with warm water and ghee, felt good"
                    className="w-full px-3 py-2 rounded-xl border border-[#959D90]/50 focus:border-[#223030] bg-white font-normal outline-hidden"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#BBA58F]/30">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#523D35] hover:bg-[#EFEFE9] transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveAndConfirm}
                  className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black shadow-md transition flex items-center gap-2 cursor-pointer active:scale-95"
                >
                  <Check className="w-4 h-4" />
                  <span>Confirm & Log Meal</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
