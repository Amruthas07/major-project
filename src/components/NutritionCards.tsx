import React from 'react';
import { useLanguage } from '../services/language_service';
import { ShieldCheck } from 'lucide-react';

export interface NutritionData {
  calories: number;
  protein: number;
  carbs: number;
  fibre: number;
  iron: number;
  calcium: number;
}

export interface NutritionTargets {
  calories?: number;
  protein?: number;
  carbs?: number;
  fibre?: number;
  iron?: number;
  calcium?: number;
}

export interface NutritionCardsProps {
  nutritionData: NutritionData;
  targets?: NutritionTargets;
  lang?: string;
}

export default function NutritionCards({ nutritionData, targets }: NutritionCardsProps) {
  const { t } = useLanguage();

  const cards = [
    {
      key: 'calories',
      label: t('nutrient.calories', 'Calories'),
      clinicalTag: t('tag.energy', 'Energy & Metabolic Fuel'),
      current: nutritionData.calories,
      target: targets?.calories || 2050,
      unit: 'kcal',
      color: 'from-amber-500 via-orange-500 to-amber-600'
    },
    {
      key: 'protein',
      label: t('nutrient.protein', 'Protein'),
      clinicalTag: t('tag.protein', 'Tissue & Fetal Growth'),
      current: nutritionData.protein,
      target: targets?.protein || 80,
      unit: 'g',
      color: 'from-emerald-500 via-teal-500 to-emerald-600'
    },
    {
      key: 'carbs',
      label: t('nutrient.carbs', 'Carbs'),
      clinicalTag: t('tag.carbs', 'Whole Grains & Stamina'),
      current: nutritionData.carbs,
      target: targets?.carbs || 250,
      unit: 'g',
      color: 'from-blue-500 via-indigo-500 to-blue-600'
    },
    {
      key: 'fibre',
      label: t('nutrient.fibre', 'Fibre'),
      clinicalTag: t('tag.fibre', 'Smooth Digestion & Colon'),
      current: nutritionData.fibre,
      target: targets?.fibre || 30,
      unit: 'g',
      color: 'from-green-600 via-emerald-600 to-teal-700'
    },
    {
      key: 'iron',
      label: t('nutrient.iron', 'Iron'),
      clinicalTag: t('tag.iron', 'Hemoglobin & Oxygen Flow'),
      current: nutritionData.iron,
      target: targets?.iron || 27,
      unit: 'mg',
      color: 'from-rose-500 via-red-500 to-rose-600'
    },
    {
      key: 'calcium',
      label: t('nutrient.calcium', 'Calcium'),
      clinicalTag: t('tag.calcium', 'Fetal Skeletal Strength'),
      current: nutritionData.calcium,
      target: targets?.calcium || 1000,
      unit: 'mg',
      color: 'from-purple-500 via-violet-500 to-purple-600'
    },
  ];

  return (
    <div className="bg-gradient-to-br from-white via-[#EFEFE9]/60 to-[#E8D9CD]/30 rounded-3xl p-6 sm:p-7 shadow-lg border border-[#BBA58F]/50">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-3 border-b border-[#959D90]/30 pb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl sm:text-2xl font-black text-[#223030] tracking-tight">
              {t('todaysNutrition', "Today's Nutrition")}
            </h2>
            <span className="text-[10px] px-2.5 py-0.5 bg-[#523D35] text-[#EFEFE9] rounded-full font-bold uppercase tracking-wider shadow-2xs">
              {t('badge.3dDailyTarget', 'Daily Target')}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#523D35]">
          <ShieldCheck className="w-4 h-4 text-[#523D35]" />
          <span>{t('badge.icmrGuidelines', 'ICMR-NIN Guidelines')}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {cards.map((item) => {
          const percent = Math.min(Math.round((item.current / item.target) * 100), 100);
          const remaining = Math.max(Number((item.target - item.current).toFixed(1)), 0);

          return (
            <div
              key={item.key}
              className="relative overflow-hidden rounded-2xl p-5 bg-white border border-[#BBA58F]/40 shadow-xs hover:shadow-md hover:border-[#523D35] transition-all group"
            >
              <div>
                <span className="text-xs font-black uppercase tracking-wider text-[#523D35] block">
                  {item.label}
                </span>
                <span className="text-[10px] text-[#523D35] font-bold block truncate">
                  {item.clinicalTag}
                </span>
              </div>

              <div className="mt-3 flex items-baseline">
                <span className="text-2xl sm:text-3xl font-black text-[#223030]">
                  {item.current}
                </span>
                <span className="ml-1.5 text-xs sm:text-sm text-[#523D35] font-semibold">
                  / {item.target} {item.unit}
                </span>
              </div>

              {/* 3D-styled Progress Bar with soft glow */}
              <div className="mt-3 w-full bg-[#EFEFE9] h-3 rounded-full overflow-hidden shadow-inner border border-[#959D90]/20">
                <div
                  className={`h-full bg-gradient-to-r ${item.color} rounded-full transition-all duration-500 shadow-sm`}
                  style={{ width: `${percent}%` }}
                />
              </div>

              <div className="mt-2.5 flex justify-between items-center text-xs text-[#223030] font-bold">
                <span>{percent}%</span>
                <span className="truncate ml-2 text-[#523D35] text-[11px]">
                  {remaining} {item.unit} {t('remainingToday')}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
