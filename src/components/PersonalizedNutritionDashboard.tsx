import React, { useMemo } from 'react';
import {
  Flame,
  Dumbbell,
  Wheat,
  Droplets,
  ShieldCheck,
  AlertTriangle,
  Leaf,
  Sparkles,
  Info,
  CheckCircle2,
  Heart
} from 'lucide-react';
import { UserProfile } from '../types';
import {
  calculatePersonalizedMaternalNutrition,
  PersonalizedMaternalNutritionPlan
} from '../utils/personalized_maternal_nutrition';
import { useLanguage } from '../services/language_service';
import { usePregnancyStage } from '../hooks/usePregnancyStage';

interface PersonalizedNutritionDashboardProps {
  userProfile: Partial<UserProfile>;
  className?: string;
}

export const PersonalizedNutritionDashboard: React.FC<PersonalizedNutritionDashboardProps> = ({
  userProfile,
  className = ''
}) => {
  const { t } = useLanguage();
  const stage = usePregnancyStage(userProfile);

  const plan: PersonalizedMaternalNutritionPlan = useMemo(() => {
    return calculatePersonalizedMaternalNutrition(userProfile);
  }, [userProfile]);

  return (
    <div className={`p-5 sm:p-7 rounded-3xl bg-[#E8D9CD] border border-[#959D90] shadow-xs space-y-6 ${className}`}>
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#959D90]/30">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#523D35] text-[#E8D9CD] text-[11px] font-black uppercase tracking-wider border border-[#BBA58F]/30 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-[#BBA58F]" />
              <span>
                {stage.isPregnancyEnded
                  ? t('stage.ended_badge', 'Tracking Ended')
                  : stage.hasStageData && stage.week !== null
                  ? `${t(plan.currentTrimester === '1st Trimester' ? 'trimester.1st' : plan.currentTrimester === '2nd Trimester' ? 'trimester.2nd' : 'trimester.3rd', plan.currentTrimester)} (${t('common.week', 'Week')} ${stage.week}${stage.gestationalAgeShort ? ` • ${stage.gestationalAgeShort}` : ''})`
                  : t('stage.notSet', 'Set Dates')} • {t(`state.${plan.userState}`, plan.userState)}
              </span>
            </span>

            <span className="px-3 py-1 rounded-full bg-[#223030] text-[#EFEFE9] text-[11px] font-bold">
              {plan.dietPreference?.toLowerCase().includes('non') ? t('diet.nonVegetarian', 'Non-Vegetarian') : t('diet.vegetarian', 'Vegetarian')}
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-[#223030] tracking-tight">
            Personalized Maternal Nutrition Dashboard
          </h2>
          <p className="text-xs text-[#523D35] font-medium mt-0.5">
            Individually tailored targets based on gestational trimester, pre-pregnancy BMI, health conditions, and regional dietary profile.
          </p>
        </div>

        <div className="text-right shrink-0">
          <span className="text-[10px] font-black uppercase tracking-wider text-[#523D35] block">
            Clinical Standard
          </span>
          <span className="text-xs font-bold text-[#223030] bg-[#EFEFE9] px-2.5 py-1 rounded-lg border border-[#959D90]/30 inline-block mt-0.5">
            ICMR-NIN 2020 RDA
          </span>
        </div>
      </div>

      {/* Primary Macronutrient Targets Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        {/* Daily Calories */}
        <div className="p-4 rounded-2xl bg-[#EFEFE9] border border-[#959D90]/40 space-y-1">
          <div className="flex items-center justify-between text-[#523D35]">
            <span className="text-[10px] font-bold uppercase">Daily Calories</span>
            <Flame className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-black text-[#223030]">{plan.dailyCalories}</span>
            <span className="text-xs font-bold text-[#523D35]">kcal</span>
          </div>
          <p className="text-[10px] text-[#523D35] leading-tight line-clamp-2">
            {plan.caloriesRationale}
          </p>
        </div>

        {/* Protein */}
        <div className="p-4 rounded-2xl bg-[#EFEFE9] border border-[#959D90]/40 space-y-1">
          <div className="flex items-center justify-between text-[#523D35]">
            <span className="text-[10px] font-bold uppercase">Protein Goal</span>
            <Dumbbell className="w-3.5 h-3.5 text-teal-700" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-black text-[#223030]">{plan.proteinGrams}</span>
            <span className="text-xs font-bold text-[#523D35]">g/day</span>
          </div>
          <p className="text-[10px] text-[#523D35] leading-tight line-clamp-2">
            {plan.proteinRationale}
          </p>
        </div>

        {/* Carbohydrates */}
        <div className="p-4 rounded-2xl bg-[#EFEFE9] border border-[#959D90]/40 space-y-1">
          <div className="flex items-center justify-between text-[#523D35]">
            <span className="text-[10px] font-bold uppercase">Carbohydrates</span>
            <Wheat className="w-3.5 h-3.5 text-amber-700" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-black text-[#223030]">{plan.carbsGrams}</span>
            <span className="text-xs font-bold text-[#523D35]">g ({plan.carbsPercentage}%)</span>
          </div>
          <p className="text-[10px] text-[#523D35] leading-tight line-clamp-2">
            {plan.carbsRationale}
          </p>
        </div>

        {/* Total Fat */}
        <div className="p-4 rounded-2xl bg-[#EFEFE9] border border-[#959D90]/40 space-y-1">
          <div className="flex items-center justify-between text-[#523D35]">
            <span className="text-[10px] font-bold uppercase">Healthy Fats</span>
            <Droplets className="w-3.5 h-3.5 text-sky-600" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-black text-[#223030]">{plan.fatGrams}</span>
            <span className="text-xs font-bold text-[#523D35]">g ({plan.fatPercentage}%)</span>
          </div>
          <p className="text-[10px] text-[#523D35] leading-tight line-clamp-2">
            {plan.fatRationale}
          </p>
        </div>

        {/* Dietary Fibre */}
        <div className="p-4 rounded-2xl bg-[#EFEFE9] border border-[#959D90]/40 space-y-1 col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-[#523D35]">
            <span className="text-[10px] font-bold uppercase">Dietary Fibre</span>
            <Leaf className="w-3.5 h-3.5 text-emerald-700" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-black text-[#223030]">{plan.fibreGrams}</span>
            <span className="text-xs font-bold text-[#523D35]">g/day</span>
          </div>
          <p className="text-[10px] text-[#523D35] leading-tight line-clamp-2">
            {plan.fibreRationale}
          </p>
        </div>
      </div>

      {/* Key Micronutrients Strip */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#EFEFE9] border border-[#959D90]/40 space-y-3">
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#223030] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#523D35]" />
          <span>Essential Maternal Micronutrients (ICMR-NIN 2020 RDA)</span>
        </h4>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          {/* Iron */}
          <div className="p-3 bg-[#E8D9CD] rounded-xl border border-[#959D90]/30 space-y-0.5">
            <span className="text-[10px] font-bold text-[#523D35] uppercase block">Elemental Iron</span>
            <span className="text-xl font-black text-[#223030]">{plan.ironMg} mg</span>
            <span className="text-[10px] text-[#523D35] block leading-tight">{plan.ironRationale}</span>
          </div>

          {/* Calcium */}
          <div className="p-3 bg-[#E8D9CD] rounded-xl border border-[#959D90]/30 space-y-0.5">
            <span className="text-[10px] font-bold text-[#523D35] uppercase block">Calcium</span>
            <span className="text-xl font-black text-[#223030]">{plan.calciumMg} mg</span>
            <span className="text-[10px] text-[#523D35] block leading-tight">{plan.calciumRationale}</span>
          </div>

          {/* Folate */}
          <div className="p-3 bg-[#E8D9CD] rounded-xl border border-[#959D90]/30 space-y-0.5">
            <span className="text-[10px] font-bold text-[#523D35] uppercase block">Folic Acid (B9)</span>
            <span className="text-xl font-black text-[#223030]">{plan.folateMcg} µg</span>
            <span className="text-[10px] text-[#523D35] block leading-tight">{plan.folateRationale}</span>
          </div>

          {/* Zinc & Vitamins */}
          <div className="p-3 bg-[#E8D9CD] rounded-xl border border-[#959D90]/30 space-y-0.5">
            <span className="text-[10px] font-bold text-[#523D35] uppercase block">Zinc &amp; Vit C</span>
            <span className="text-base font-black text-[#223030]">{plan.zincMg}mg • {plan.vitaminCMg}mg</span>
            <span className="text-[10px] text-[#523D35] block leading-tight">Tissue repair &amp; non-heme iron absorption cofactor.</span>
          </div>
        </div>
      </div>

      {/* Tailored Medical Condition Clinical Guidance */}
      {plan.conditionGuidances.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#223030] flex items-center gap-2">
            <Heart className="w-4 h-4 text-[#BA1A1A]" />
            <span>Personalized Guidance for Your Recorded Medical Conditions</span>
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {plan.conditionGuidances.map((guidance, idx) => (
              <div
                key={idx}
                className="p-4 sm:p-5 rounded-2xl bg-[#EFEFE9] border border-[#959D90]/50 space-y-2.5 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#523D35] text-[#E8D9CD] text-[10px] font-black uppercase tracking-wider">
                    {guidance.condition}
                  </span>
                  <span className="text-xs font-black text-[#223030]">{guidance.title}</span>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-emerald-800 uppercase block">
                    ✓ Recommended Focus Foods:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {guidance.foodRecommendations.map((food, fIdx) => (
                      <span
                        key={fIdx}
                        className="text-[11px] bg-[#E8D9CD] text-[#223030] font-semibold px-2 py-0.5 rounded-lg border border-[#959D90]/30"
                      >
                        {food}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-rose-800 uppercase block">
                    ⚠ Foods to Limit or Avoid:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {guidance.foodsToLimitOrAvoid.map((food, fIdx) => (
                      <span
                        key={fIdx}
                        className="text-[11px] bg-rose-50 text-rose-900 font-semibold px-2 py-0.5 rounded-lg border border-rose-200"
                      >
                        {food}
                      </span>
                    ))}
                  </div>
                </div>

                <p className="text-[11px] text-[#523D35] italic leading-tight pt-1 border-t border-[#959D90]/25">
                  <strong className="text-[#223030]">Clinical Advisory:</strong> {guidance.clinicalAdvisory}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Allergies & Doctor Dietary Restrictions Banner */}
      {(plan.activeAllergies.length > 0 || plan.doctorAdvisedFoodsToAvoid.length > 0) && (
        <div className="p-4 rounded-2xl bg-[#523D35] text-[#E8D9CD] border border-[#BBA58F]/40 space-y-2 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-300" />
            <h5 className="text-xs font-black uppercase tracking-wider text-white">
              Active Allergy &amp; Doctor Dietary Restrictions Enforced
            </h5>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {plan.activeAllergies.length > 0 && (
              <div>
                <span className="text-[10px] font-bold text-[#BBA58F] uppercase block">
                  Excluded Allergens:
                </span>
                <span className="text-white font-bold">{plan.activeAllergies.join(', ')}</span>
                <p className="text-[10px] text-[#E8D9CD]/80">
                  Foods and recipes containing these ingredients are strictly excluded from your recommendations.
                </p>
              </div>
            )}

            {plan.doctorAdvisedFoodsToAvoid.length > 0 && (
              <div>
                <span className="text-[10px] font-bold text-[#BBA58F] uppercase block">
                  Doctor-Advised Avoidances:
                </span>
                <span className="text-white font-bold">{plan.doctorAdvisedFoodsToAvoid.join(', ')}</span>
                <p className="text-[10px] text-[#E8D9CD]/80">
                  Custom restrictions entered by your healthcare provider are respected.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer Attribution & Disclaimer */}
      <div className="pt-2 border-t border-[#959D90]/30 text-[11px] text-[#523D35] flex items-start gap-2 leading-relaxed">
        <Info className="w-3.5 h-3.5 text-[#523D35] shrink-0 mt-0.5" />
        <p>
          <strong className="text-[#223030]">Reference Standard:</strong> {plan.clinicalStandardCitation}. Dietary targets are customized per woman and must be reviewed alongside routine antenatal clinical evaluations. Medications and supplements are not automatically prescribed.
        </p>
      </div>
    </div>
  );
};
