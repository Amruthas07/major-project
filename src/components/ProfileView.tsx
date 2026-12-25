import React, { useState, useEffect } from 'react';
import { 
  User, 
  Heart, 
  Calendar, 
  Bell, 
  Settings, 
  ShieldCheck, 
  Check, 
  Sparkles,
  ChevronRight,
  Globe,
  Sliders,
  Scale,
  MapPin,
  Droplets
} from 'lucide-react';
import { useLanguage, ALL_INDIAN_LANGUAGES } from '../services/language_service';
import {
  calculatePregnancyStage,
  calculateDueDateFromLmp,
  calculateLmpFromDueDate,
  getTodayLocalIsoDate
} from '../utils/pregnancy_stage';
import { usePregnancyStage } from '../hooks/usePregnancyStage';

interface ProfileViewProps {
  userProfile: {
    name: string;
    age: number;
    pregnancyWeek?: number;
    trimester?: number;
    lmpDate?: string;
    dueDate?: string;
    revisedDueDate?: string;
    pregnancyStatus?: 'active' | 'delivered' | 'ended';
    deliveryDate?: string;
    weightKg?: number;
    heightCm?: number;
    state?: string;
    isVegetarian: boolean;
    dietPreference?: string;
    hasGestationalDiabetes: boolean;
    hasHypertension: boolean;
    targetWaterMl: number;
    language: string;
  };
  onUpdateProfile: (updated: any) => void;
}

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh',
  'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu & Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
];

export const ProfileView: React.FC<ProfileViewProps> = ({
  userProfile,
  onUpdateProfile
}) => {
  const { selectedLanguage, setLanguage, t } = useLanguage();
  const [profile, setProfile] = useState({
    ...userProfile,
    lmpDate: userProfile.lmpDate || '',
    dueDate: userProfile.dueDate || '',
    revisedDueDate: userProfile.revisedDueDate || '',
    pregnancyStatus: userProfile.pregnancyStatus || 'active',
    deliveryDate: userProfile.deliveryDate || '',
    weightKg: userProfile.weightKg || 58,
    heightCm: userProfile.heightCm || 162,
    state: userProfile.state || '',
    language: selectedLanguage || userProfile.language || 'en'
  });
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  const stage = usePregnancyStage(profile);

  useEffect(() => {
    setProfile({
      ...userProfile,
      lmpDate: userProfile.lmpDate || '',
      dueDate: userProfile.dueDate || '',
      revisedDueDate: userProfile.revisedDueDate || '',
      pregnancyStatus: userProfile.pregnancyStatus || 'active',
      deliveryDate: userProfile.deliveryDate || '',
      weightKg: userProfile.weightKg || 58,
      heightCm: userProfile.heightCm || 162,
      state: userProfile.state || '',
      language: selectedLanguage || userProfile.language || 'en'
    });
  }, [userProfile, selectedLanguage]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const computed = calculatePregnancyStage(profile);
    onUpdateProfile({
      ...profile,
      lmpDate: computed.effectiveLmpDate || profile.lmpDate || '',
      dueDate: computed.effectiveDueDate || profile.dueDate || '',
      pregnancyWeek: computed.week ?? 0,
      weeksPregnant: computed.week ?? 0,
      trimester: computed.trimesterNumber ?? 1
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleLanguageChange = (newLang: string) => {
    setLanguage(newLang);
    setProfile(prev => ({ ...prev, language: newLang }));
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-16">
      
      {/* 1. Profile Banner Header */}
      <section className="bg-[#E8D9CD] rounded-3xl p-6 sm:p-8 border border-[#959D90] shadow-xs flex items-center gap-5">
        <div className="w-16 h-16 rounded-2xl bg-[#523D35] text-[#E8D9CD] flex items-center justify-center text-2xl font-black shadow-xs border border-[#BBA58F]/30">
          {profile.name ? profile.name.charAt(0).toUpperCase() : 'M'}
        </div>
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#523D35] text-[#E8D9CD] text-[11px] font-black uppercase tracking-wider border border-[#BBA58F]/30">
            <Sparkles className="w-3 h-3 text-[#BBA58F]" />
            <span>
              {stage.isPregnancyEnded
                ? t('stage.ended_badge', 'Tracking Ended')
                : stage.hasStageData && stage.week !== null
                ? `${stage.trimester} • ${t('common.week', 'Week')} ${stage.week} (${stage.gestationalAgeShort})`
                : t('stage.missing_badge', 'Enter LMP or Due Date')}
            </span>
          </div>
          <h1 className="text-2xl font-black text-[#223030] mt-1">{profile.name || t('profile.title', 'Maternal Profile')}</h1>
          <p className="text-xs text-[#523D35] font-medium">{t('profile.modalSubtitle', 'Personalized clinical nutrition targets, region & pregnancy settings')}</p>
        </div>
      </section>

      {/* 2. Main Profile Form */}
      <form onSubmit={handleSave} className="space-y-6">
        
        {/* Section: Personal Details */}
        <div className="bg-[#E8D9CD] rounded-3xl p-6 sm:p-7 border border-[#959D90] shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#959D90]/30">
            <User className="w-4 h-4 text-[#523D35]" />
            <h2 className="text-base font-bold text-[#223030]">{t('profile.personalDetails', 'Personal Details & Demographics')}</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#523D35]">{t('profile.fullName', 'Full Name')}</label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#959D90] bg-[#EFEFE9] text-xs font-medium text-[#223030] focus:outline-none focus:ring-2 focus:ring-[#523D35]/20 focus:border-[#523D35] transition-colors"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#523D35]">{t('profile.age', 'Age')}</label>
              <input
                type="number"
                min="18"
                max="50"
                value={profile.age}
                onChange={(e) => setProfile({ ...profile, age: Number(e.target.value) })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#959D90] bg-[#EFEFE9] text-xs font-medium text-[#223030] focus:outline-none focus:ring-2 focus:ring-[#523D35]/20 focus:border-[#523D35] transition-colors"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#523D35]">{t('profile.homeState', 'Home State (for Regional Cuisine)')}</label>
              <select
                value={profile.state}
                onChange={(e) => setProfile({ ...profile, state: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#959D90] bg-[#EFEFE9] text-xs font-medium text-[#223030] focus:outline-none focus:ring-2 focus:ring-[#523D35]/20 focus:border-[#523D35] transition-colors"
              >
                {INDIAN_STATES.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#523D35]">{t('profile.preferredLanguage', 'Preferred Language')}</label>
              <select
                value={selectedLanguage}
                onChange={(e) => handleLanguageChange(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-[#959D90] bg-[#EFEFE9] text-xs font-medium text-[#223030] focus:outline-none focus:ring-2 focus:ring-[#523D35]/20 focus:border-[#523D35] transition-colors"
              >
                {ALL_INDIAN_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.native} ({lang.name})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Section: Pregnancy Dates & Biometrics */}
        <div className="bg-[#E8D9CD] rounded-3xl p-6 sm:p-7 border border-[#959D90] shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#959D90]/30">
            <Calendar className="w-4 h-4 text-[#523D35]" />
            <h2 className="text-base font-bold text-[#223030]">{t('profile.gestation', 'Pregnancy Dates & Stage Tracking')}</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#523D35]">{t('profile.lmpDate', 'Last Menstrual Period (LMP)')}</label>
              <input
                type="date"
                max={getTodayLocalIsoDate()}
                value={profile.lmpDate || ''}
                onChange={(e) => {
                  const lmp = e.target.value;
                  setProfile({
                    ...profile,
                    lmpDate: lmp,
                    dueDate: lmp ? calculateDueDateFromLmp(lmp) : '',
                    revisedDueDate: ''
                  });
                }}
                className="w-full px-4 py-2.5 rounded-xl border border-[#959D90] bg-[#EFEFE9] text-xs font-medium text-[#223030]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#523D35]">{t('profile.dueDate', 'Expected Due Date (EDD)')}</label>
              <input
                type="date"
                value={profile.dueDate || ''}
                onChange={(e) => {
                  const due = e.target.value;
                  setProfile({
                    ...profile,
                    dueDate: due,
                    lmpDate: due ? calculateLmpFromDueDate(due) : '',
                    revisedDueDate: ''
                  });
                }}
                className="w-full px-4 py-2.5 rounded-xl border border-[#959D90] bg-[#EFEFE9] text-xs font-medium text-[#223030]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#523D35]">{t('profile.revisedDueDate', "Doctor's Revised EDD")}</label>
              <input
                type="date"
                value={profile.revisedDueDate || ''}
                onChange={(e) => setProfile({ ...profile, revisedDueDate: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#959D90] bg-[#EFEFE9] text-xs font-medium text-[#223030]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#523D35]">{t('profile.prePregnancyWeight', 'Pre-Pregnancy Weight (kg)')}</label>
              <input
                type="number"
                step="0.5"
                min="35"
                max="150"
                value={profile.weightKg}
                onChange={(e) => setProfile({ ...profile, weightKg: Number(e.target.value) })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#959D90] bg-[#EFEFE9] text-xs font-medium text-[#223030] focus:outline-none focus:ring-2 focus:ring-[#523D35]/20 focus:border-[#523D35] transition-colors"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#523D35]">{t('profile.height', 'Height (cm)')}</label>
              <input
                type="number"
                min="130"
                max="200"
                value={profile.heightCm}
                onChange={(e) => setProfile({ ...profile, heightCm: Number(e.target.value) })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#959D90] bg-[#EFEFE9] text-xs font-medium text-[#223030] focus:outline-none focus:ring-2 focus:ring-[#523D35]/20 focus:border-[#523D35] transition-colors"
                required
              />
            </div>
          </div>
        </div>

        {/* Section: Clinical & Dietary Settings */}
        <div className="bg-[#E8D9CD] rounded-3xl p-6 sm:p-7 border border-[#959D90] shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#959D90]/30">
            <Heart className="w-4 h-4 text-[#523D35]" />
            <h2 className="text-base font-bold text-[#223030]">{t('profile.clinicalSettings', 'Clinical & Dietary Settings')}</h2>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-[#EFEFE9] border border-[#959D90]/40">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#223030] block">{t('diet.preference', 'Diet Preference')}</span>
                <span className="text-[11px] font-extrabold text-[#523D35]">
                  {(profile.dietPreference?.toLowerCase() === 'vegetarian' || profile.isVegetarian) ? `🥬 ${t('diet.vegetarian', 'Vegetarian')}` : `🍗 ${t('diet.nonVegetarian', 'Non-Vegetarian')}`}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setProfile({ ...profile, dietPreference: 'Vegetarian', isVegetarian: true })}
                  className={`p-2.5 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                    (profile.dietPreference?.toLowerCase() === 'vegetarian' || profile.isVegetarian)
                      ? 'bg-[#223030] text-white border-[#223030]'
                      : 'bg-white text-[#523D35] border-[#959D90]/40 hover:bg-[#E8D9CD]/30'
                  }`}
                >
                  <span>🥬</span>
                  <span>{t('diet.vegetarian', 'Vegetarian')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setProfile({ ...profile, dietPreference: 'Non-Vegetarian', isVegetarian: false })}
                  className={`p-2.5 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                    (!profile.isVegetarian && profile.dietPreference?.toLowerCase() !== 'vegetarian')
                      ? 'bg-[#223030] text-white border-[#223030]'
                      : 'bg-white text-[#523D35] border-[#959D90]/40 hover:bg-[#E8D9CD]/30'
                  }`}
                >
                  <span>🍗</span>
                  <span>{t('diet.nonVegetarian', 'Non-Vegetarian')}</span>
                </button>
              </div>
            </div>

            <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#EFEFE9] border border-[#959D90]/40 cursor-pointer">
              <div>
                <span className="text-xs font-bold text-[#223030] block">{t('profile.gdm', 'Gestational Diabetes Monitoring (GDM)')}</span>
                <span className="text-[11px] text-[#523D35]">{t('profile.gdmDesc', 'Strict low glycemic index and fiber-first meal recommendations')}</span>
              </div>
              <input
                type="checkbox"
                checked={profile.hasGestationalDiabetes}
                onChange={(e) => setProfile({ ...profile, hasGestationalDiabetes: e.target.checked })}
                className="w-5 h-5 rounded text-[#523D35] focus:ring-[#523D35] border-[#959D90] accent-[#523D35]"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#EFEFE9] border border-[#959D90]/40 cursor-pointer">
              <div>
                <span className="text-xs font-bold text-[#223030] block">{t('profile.hypertension', 'Maternal Hypertension / Pre-eclampsia Monitoring')}</span>
                <span className="text-[11px] text-[#523D35]">{t('profile.hypertensionDesc', 'Low-sodium (< 1.5g/day) and potassium-rich traditional options')}</span>
              </div>
              <input
                type="checkbox"
                checked={profile.hasHypertension}
                onChange={(e) => setProfile({ ...profile, hasHypertension: e.target.checked })}
                className="w-5 h-5 rounded text-[#523D35] focus:ring-[#523D35] border-[#959D90] accent-[#523D35]"
              />
            </label>
          </div>
        </div>

        {/* Save Actions */}
        <div className="flex items-center justify-between pt-2">
          {savedSuccess ? (
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#523D35]">
              <Check className="w-4 h-4 text-[#523D35]" />
              <span>{t('profile.savedSuccess', 'Profile updated successfully!')}</span>
            </div>
          ) : (
            <div />
          )}

          <button
            type="submit"
            className="px-6 py-3 bg-[#223030] hover:bg-[#523D35] text-[#EFEFE9] text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            {t('profile.saveSettings', 'Save Profile Settings')}
          </button>
        </div>

      </form>
    </div>
  );
};
