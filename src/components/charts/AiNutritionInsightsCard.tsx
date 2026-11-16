import React, { useMemo } from 'react';
import { Award, AlertTriangle, CheckCircle, ShieldAlert, Sparkles, TrendingUp } from 'lucide-react';
import { useLanguage } from '../../services/language_service';
import { DayNutritionSummary } from '../../context/AppContext';

interface AiNutritionInsightsCardProps {
  dayNutrition?: DayNutritionSummary;
  trimesterRdaTargets?: {
    calories: number;
    protein: number;
    carbs: number;
    fiber: number;
    iron: number;
    calcium: number;
  };
  className?: string;
}

export const AiNutritionInsightsCard: React.FC<AiNutritionInsightsCardProps> = ({
  dayNutrition,
  trimesterRdaTargets = {
    calories: 2250,
    protein: 68,
    carbs: 280,
    fiber: 35,
    iron: 27,
    calcium: 1200
  },
  className = ''
}) => {
  const { t } = useLanguage();

  const calories = dayNutrition?.calories || 0;
  const protein = dayNutrition?.protein || 0;
  const carbs = dayNutrition?.carbs || 0;
  const fiber = dayNutrition?.fiber || 0;
  const iron = dayNutrition?.iron || 0;
  const calcium = dayNutrition?.calcium || 0;

  // Calculate Maternal Nutrition Score out of 100 based on 4 key indicators
  const { score, gaps } = useMemo(() => {
    const cRatio = Math.min(1, calories / Math.max(1, trimesterRdaTargets.calories));
    const pRatio = Math.min(1, protein / Math.max(1, trimesterRdaTargets.protein));
    const fRatio = Math.min(1, fiber / Math.max(1, trimesterRdaTargets.fiber));
    const ironRatio = Math.min(1, iron / Math.max(1, trimesterRdaTargets.iron));

    // Weightings: Calories 30%, Protein 30%, Fiber 20%, Iron/Micronutrients 20%
    const calculatedScore = Math.round((cRatio * 30) + (pRatio * 30) + (fRatio * 20) + (ironRatio * 20));

    const identifiedGaps: Array<{ label: string; status: 'ok' | 'low'; current: number; target: number; unit: string }> = [
      {
        label: t('macro.protein', 'Protein'),
        status: protein >= trimesterRdaTargets.protein * 0.8 ? 'ok' : 'low',
        current: Math.round(protein),
        target: trimesterRdaTargets.protein,
        unit: 'g'
      },
      {
        label: t('macro.fiber', 'Dietary Fibre'),
        status: fiber >= trimesterRdaTargets.fiber * 0.75 ? 'ok' : 'low',
        current: Math.round(fiber),
        target: trimesterRdaTargets.fiber,
        unit: 'g'
      },
      {
        label: t('macro.iron', 'Iron'),
        status: iron >= trimesterRdaTargets.iron * 0.75 ? 'ok' : 'low',
        current: Math.round(iron),
        target: trimesterRdaTargets.iron,
        unit: 'mg'
      },
      {
        label: t('macro.calcium', 'Calcium'),
        status: calcium >= trimesterRdaTargets.calcium * 0.75 ? 'ok' : 'low',
        current: Math.round(calcium),
        target: trimesterRdaTargets.calcium,
        unit: 'mg'
      }
    ];

    return { score: calculatedScore, gaps: identifiedGaps };
  }, [calories, protein, carbs, fiber, iron, calcium, trimesterRdaTargets, t]);

  return (
    <div className={`p-5 bg-white/95 backdrop-blur-sm rounded-3xl border border-[#BBA58F]/30 shadow-sm space-y-4 ${className}`}>
      {/* Header with Score */}
      <div className="flex items-center justify-between pb-3 border-b border-[#BBA58F]/20">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 shadow-xs">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#223030]">
              {t('charts.nutritionScore', 'Maternal Nutrition Score')}
            </h3>
            <p className="text-[11px] font-semibold text-[#523D35]/80">
              ICMR-NIN RDA Compliance
            </p>
          </div>
        </div>

        {/* Circular / Badge Score */}
        <div className="flex items-center gap-2">
          <div className="text-right">
            <div className="text-2xl font-black text-teal-800 leading-none">{score}</div>
            <div className="text-[10px] font-bold text-[#523D35]/70">/ 100</div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold border ${
              score >= 75
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : score >= 50
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {score >= 75
              ? t('charts.optimal', 'Optimal')
              : score >= 50
              ? t('common.moderate', 'Moderate')
              : t('charts.needsAttention', 'Needs Attention')}
          </span>
        </div>
      </div>

      {/* Gap Analysis Grid */}
      <div>
        <h4 className="text-xs font-bold text-[#223030] mb-2 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-teal-600" />
          <span>{t('charts.nutritionGaps', 'Nutrient Gap Analysis')}</span>
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {gaps.map((g) => (
            <div
              key={g.label}
              className={`p-2.5 rounded-2xl border ${
                g.status === 'ok'
                  ? 'bg-emerald-50/50 border-emerald-200 text-emerald-950'
                  : 'bg-amber-50/50 border-amber-200 text-amber-950'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                <span>{g.label}</span>
                {g.status === 'ok' ? (
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                )}
              </div>
              <div className="text-xs font-black text-[#223030]">
                {g.current} <span className="text-[10px] text-[#523D35]/70 font-semibold">/ {g.target}{g.unit}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Clinical Disclaimer */}
      <div className="p-3 rounded-2xl bg-[#FBF8F5] border border-[#BBA58F]/25 flex items-start gap-2 text-[11px] text-[#523D35]/80 leading-relaxed">
        <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <p>{t('charts.disclaimer', 'Clinical Guidance Only: Estimates are based on ICMR-NIN 2024 maternal guidelines and do not replace personalized medical advice.')}</p>
      </div>
    </div>
  );
};
