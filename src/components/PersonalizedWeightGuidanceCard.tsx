import React, { useState, useMemo } from 'react';
import {
  Scale,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Sparkles,
  Plus,
  ShieldCheck,
  Calendar,
  X,
  Info
} from 'lucide-react';
import { UserProfile, WeightRecord } from '../types';
import {
  calculateMaternalWeightGuidance,
  MaternalWeightGuidanceResult
} from '../utils/maternal_weight_guidance';
import { useLanguage } from '../services/language_service';
import { usePregnancyStage } from '../hooks/usePregnancyStage';
import { getLocalDateStr } from '../utils/timezone_date';

interface PersonalizedWeightGuidanceCardProps {
  userProfile: Partial<UserProfile>;
  weightRecords?: WeightRecord[];
  onAddWeightRecord?: (record: WeightRecord) => void;
  onOpenProfileSetup?: () => void;
  className?: string;
}

export const PersonalizedWeightGuidanceCard: React.FC<PersonalizedWeightGuidanceCardProps> = ({
  userProfile,
  weightRecords = [],
  onAddWeightRecord,
  onOpenProfileSetup,
  className = ''
}) => {
  const { t, currentLanguageCode } = useLanguage();
  const stage = usePregnancyStage(userProfile);
  const resolvedWeek = stage.week;

  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [logWeightInput, setLogWeightInput] = useState<string>(
    String(userProfile.currentWeightKg || userProfile.prePregnancyWeightKg || 60)
  );
  const [logWeekInput, setLogWeekInput] = useState<number>(resolvedWeek || 1);
  const [hoveredPoint, setHoveredPoint] = useState<{
    week: number;
    weight: number;
    minRec: number;
    maxRec: number;
  } | null>(null);

  // Compute clinical weight guidance
  const guidance: MaternalWeightGuidanceResult = useMemo(() => {
    return calculateMaternalWeightGuidance({
      heightCm: userProfile.heightCm,
      prePregnancyWeightKg: userProfile.prePregnancyWeightKg,
      currentWeightKg: userProfile.currentWeightKg,
      weeksPregnant: resolvedWeek ?? undefined,
      lmpDate: userProfile.lmpDate,
      dueDate: userProfile.dueDate,
      revisedDueDate: userProfile.revisedDueDate,
      pregnancyStatus: userProfile.pregnancyStatus,
      pregnancyType: userProfile.pregnancyType || 'singleton'
    });
  }, [
    userProfile.heightCm,
    userProfile.prePregnancyWeightKg,
    userProfile.currentWeightKg,
    resolvedWeek,
    userProfile.lmpDate,
    userProfile.dueDate,
    userProfile.revisedDueDate,
    userProfile.pregnancyStatus,
    userProfile.pregnancyType
  ]);

  // Merge weight records with pre-pregnancy baseline and sort by gestational week
  const sortedHistory = useMemo(() => {
    const list: Array<{ week: number; weightKg: number; date?: string }> = [];
    if (userProfile.prePregnancyWeightKg && userProfile.prePregnancyWeightKg > 0) {
      list.push({ week: 0, weightKg: userProfile.prePregnancyWeightKg, date: 'Pre-Pregnancy' });
    }
    weightRecords.forEach((r) => {
      if (r.week !== 0) {
        list.push({ week: r.week, weightKg: r.weightKg, date: r.date });
      }
    });
    // Add current weight if not recorded
    if (
      userProfile.currentWeightKg &&
      resolvedWeek &&
      !list.some((r) => r.week === resolvedWeek)
    ) {
      list.push({
        week: resolvedWeek,
        weightKg: userProfile.currentWeightKg,
        date: 'Current'
      });
    }
    return list.sort((a, b) => a.week - b.week);
  }, [userProfile.prePregnancyWeightKg, userProfile.currentWeightKg, resolvedWeek, weightRecords]);

  // Handle Quick Weight Logging
  const handleSaveWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(logWeightInput);
    if (!isNaN(w) && w > 30 && w < 200 && onAddWeightRecord) {
      const todayStr = getLocalDateStr(new Date());
      const heightM = (userProfile.heightCm || 162) / 100;
      const bmi = Number((w / (heightM * heightM)).toFixed(1));
      onAddWeightRecord({
        week: Number(logWeekInput),
        weightKg: w,
        date: todayStr,
        bmi,
        notes: `Recorded at week ${logWeekInput}`
      });
      setIsLogModalOpen(false);
    }
  };

  // SVG Chart Dimensions
  const svgWidth = 600;
  const svgHeight = 220;
  const paddingLeft = 45;
  const paddingRight = 25;
  const paddingTop = 25;
  const paddingBottom = 30;
  const chartW = svgWidth - paddingLeft - paddingRight;
  const chartH = svgHeight - paddingTop - paddingBottom;

  // Chart Y-Axis Scale
  const baseW = userProfile.prePregnancyWeightKg || userProfile.currentWeightKg || 55;
  const minY = Math.floor(baseW - 2);
  const maxY = Math.ceil(baseW + (guidance.totalRecommendedGainMaxKg || 16) + 4);
  const rangeY = Math.max(15, maxY - minY);

  const getX = (week: number) => paddingLeft + (week / 40) * chartW;
  const getY = (weightKg: number) => paddingTop + chartH - ((weightKg - minY) / rangeY) * chartH;

  // Construct SVG Path for the Recommended Shaded Envelope
  const curvePoints = guidance.referenceCurve;
  const upperPathD = curvePoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(p.week).toFixed(1)} ${getY(p.maxTotalWeightKg).toFixed(1)}`)
    .join(' ');

  const lowerPathReversedD = [...curvePoints]
    .reverse()
    .map((p) => `L ${getX(p.week).toFixed(1)} ${getY(p.minTotalWeightKg).toFixed(1)}`)
    .join(' ');

  const envelopePathD = upperPathD && lowerPathReversedD ? `${upperPathD} ${lowerPathReversedD} Z` : '';

  // User History Polyline
  const userPathD = sortedHistory
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(p.week).toFixed(1)} ${getY(p.weightKg).toFixed(1)}`)
    .join(' ');

  // Baseline Missing State
  if (!guidance.canCalculate) {
    return (
      <div className={`p-6 rounded-3xl bg-[#E8D9CD] border border-[#959D90] shadow-xs ${className}`}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#523D35] text-[#E8D9CD] flex items-center justify-center shrink-0 shadow-xs border border-[#BBA58F]/30">
              <Scale className="w-6 h-6 text-[#BBA58F]" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#523D35]/20 text-[#523D35] text-[10px] font-black uppercase tracking-wider">
                <ShieldCheck className="w-3 h-3 text-[#523D35]" />
                <span>ICMR-NIN &amp; FOGSI Clinical Reference</span>
              </div>
              <h3 className="text-lg font-black text-[#223030] mt-1">
                Personalized Pregnancy Weight Recommendations
              </h3>
              <p className="text-xs text-[#523D35] leading-relaxed max-w-xl mt-0.5">
                {guidance.missingDataReason}
              </p>
            </div>
          </div>
          {onOpenProfileSetup && (
            <button
              type="button"
              onClick={onOpenProfileSetup}
              className="px-4 py-2.5 rounded-2xl bg-[#523D35] hover:bg-[#223030] text-[#EFEFE9] text-xs font-black transition cursor-pointer shadow-xs shrink-0"
            >
              Update Height &amp; Pre-Pregnancy Weight
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`p-5 sm:p-7 rounded-3xl bg-[#E8D9CD] border border-[#959D90] shadow-xs space-y-6 ${className}`}>
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#959D90]/30">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#523D35] text-[#E8D9CD] text-[11px] font-black uppercase tracking-wider border border-[#BBA58F]/30 shadow-2xs">
              <Scale className="w-3.5 h-3.5 text-[#BBA58F]" />
              <span>Week {guidance.currentWeek} • Pre-Pregnancy BMI: {guidance.prePregnancyBmi}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-black border ${
                guidance.status === 'within'
                  ? 'bg-emerald-950 text-emerald-200 border-emerald-700/60'
                  : 'bg-amber-950 text-amber-200 border-amber-700/60'
              }`}
            >
              {guidance.status === 'within' ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-amber-300" />
              )}
              <span>{guidance.statusLabel}</span>
            </span>

            {guidance.pregnancyType !== 'singleton' && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#223030] text-[#E8D9CD] text-[10px] font-black uppercase">
                Twin / Multiple Pregnancy
              </span>
            )}
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-[#223030] tracking-tight">
            Personalized Pregnancy Weight Recommendations
          </h2>
          <p className="text-xs text-[#523D35] font-medium mt-0.5">
            {guidance.bmiCategoryDescription}
          </p>
        </div>

        {/* Quick Log Weight Trigger */}
        <button
          type="button"
          onClick={() => {
            setLogWeightInput(String(userProfile.currentWeightKg || 60));
            setLogWeekInput(resolvedWeek || 1);
            setIsLogModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#523D35] hover:bg-[#223030] text-[#E8D9CD] text-xs font-black transition cursor-pointer shadow-xs self-start md:self-auto shrink-0"
        >
          <Plus className="w-4 h-4 text-[#BBA58F]" />
          <span>Log Weight Measurement</span>
        </button>
      </div>

      {/* 4-Card Clinical Metric Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Metric 1: Pre-Pregnancy Baseline */}
        <div className="p-4 rounded-2xl bg-[#EFEFE9] border border-[#959D90]/40 space-y-1">
          <span className="text-[10px] font-bold text-[#523D35] uppercase block">
            Baseline (Pre-Pregnancy)
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-[#223030]">{guidance.prePregnancyWeightKg}</span>
            <span className="text-xs font-bold text-[#523D35]">kg</span>
          </div>
          <p className="text-[11px] font-semibold text-[#523D35]">
            {guidance.bmiCategoryLabel}
          </p>
        </div>

        {/* Metric 2: Current Recorded Weight & Change */}
        <div className="p-4 rounded-2xl bg-[#EFEFE9] border border-[#959D90]/40 space-y-1">
          <span className="text-[10px] font-bold text-[#523D35] uppercase block">
            Current Recorded Weight
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-[#223030]">{guidance.currentWeightKg}</span>
            <span className="text-xs font-bold text-[#523D35]">kg</span>
            <span
              className={`text-xs font-black px-1.5 py-0.5 rounded ml-auto ${
                guidance.totalWeightChangeKg >= 0
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              {guidance.totalWeightChangeKg >= 0 ? `+${guidance.totalWeightChangeKg}` : guidance.totalWeightChangeKg} kg
            </span>
          </div>
          <p className="text-[11px] text-[#523D35] font-medium">
            Total change from baseline
          </p>
        </div>

        {/* Metric 3: Recommended Range for Week */}
        <div className="p-4 rounded-2xl bg-[#EFEFE9] border border-[#959D90]/40 space-y-1">
          <span className="text-[10px] font-bold text-[#523D35] uppercase block">
            Week {guidance.currentWeek} Reference Range
          </span>
          <div className="flex items-baseline gap-1">
            <span className="text-lg sm:text-xl font-black text-[#223030]">
              {guidance.recommendedMinTotalWeightKg} – {guidance.recommendedMaxTotalWeightKg}
            </span>
            <span className="text-xs font-bold text-[#523D35]">kg</span>
          </div>
          <p className="text-[11px] text-[#523D35] font-medium">
            Expected gain: +{guidance.currentExpectedMinGainKg} to +{guidance.currentExpectedMaxGainKg} kg
          </p>
        </div>

        {/* Metric 4: Coming Month Trend */}
        <div className="p-4 rounded-2xl bg-[#EFEFE9] border border-[#959D90]/40 space-y-1">
          <span className="text-[10px] font-bold text-[#523D35] uppercase block">
            Coming Month Target Trend
          </span>
          <div className="flex items-baseline gap-1">
            <span className="text-lg sm:text-xl font-black text-[#223030]">
              +{guidance.suggestedMonthlyGainMinKg} to +{guidance.suggestedMonthlyGainMaxKg}
            </span>
            <span className="text-xs font-bold text-[#523D35]">kg</span>
          </div>
          <p className="text-[11px] text-[#523D35] font-medium">
            Next 4 weeks healthy rate
          </p>
        </div>
      </div>

      {/* Clinical Assessment & Advice Banner */}
      <div
        className={`p-4 rounded-2xl border text-xs leading-relaxed flex items-start gap-3 ${
          guidance.status === 'within'
            ? 'bg-[#EFEFE9] border-emerald-700/30 text-[#223030]'
            : 'bg-amber-50/90 border-amber-300 text-amber-950'
        }`}
      >
        <Sparkles className="w-4 h-4 shrink-0 text-[#523D35] mt-0.5" />
        <div>
          <span className="font-extrabold text-[11px] uppercase tracking-wider block text-[#523D35]">
            Clinical Trajectory Assessment:
          </span>
          <p className="mt-0.5 text-[#223030] font-medium">{guidance.statusAdvice}</p>
        </div>
      </div>

      {/* Visual Weight Progress Chart */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#EFEFE9] border border-[#959D90]/40 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#223030] flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-[#523D35]" />
              <span>Gestational Weight Progression Chart (Weeks 0 – 40)</span>
            </h4>
            <span className="text-[11px] text-[#523D35]">
              Shaded band represents the ICMR-NIN recommended gain envelope for your pre-pregnancy BMI ({guidance.totalRecommendedGainText})
            </span>
          </div>

          {/* Chart Legend */}
          <div className="flex items-center gap-3 text-[11px] font-bold text-[#523D35]">
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-2.5 rounded bg-[#959D90]/50 border border-[#523D35]/30 inline-block" />
              <span>Recommended Range</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-1 bg-[#523D35] inline-block" />
              <span className="w-2 h-2 rounded-full bg-[#523D35] inline-block -ml-2" />
              <span>Recorded Weight</span>
            </div>
          </div>
        </div>

        {/* Responsive SVG Chart */}
        <div className="w-full overflow-x-auto">
          <div className="min-w-[500px]">
            <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto overflow-visible select-none">
              <defs>
                <linearGradient id="recEnvelopeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#959D90" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#BBA58F" stopOpacity="0.25" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines */}
              {[minY, Math.round(minY + rangeY * 0.25), Math.round(minY + rangeY * 0.5), Math.round(minY + rangeY * 0.75), maxY].map(
                (val, idx) => (
                  <g key={idx}>
                    <line
                      x1={paddingLeft}
                      y1={getY(val)}
                      x2={svgWidth - paddingRight}
                      y2={getY(val)}
                      stroke="#959D90"
                      strokeWidth="0.7"
                      strokeDasharray="4 4"
                      strokeOpacity="0.4"
                    />
                    <text
                      x={paddingLeft - 8}
                      y={getY(val) + 3}
                      textAnchor="end"
                      fontSize="9"
                      fontWeight="bold"
                      fill="#523D35"
                    >
                      {val}kg
                    </text>
                  </g>
                )
              )}

              {/* Vertical Trimester Dividers (Week 13 & Week 27) */}
              {[13, 27].map((trimWeek) => (
                <g key={trimWeek}>
                  <line
                    x1={getX(trimWeek)}
                    y1={paddingTop}
                    x2={getX(trimWeek)}
                    y2={paddingTop + chartH}
                    stroke="#523D35"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                    strokeOpacity="0.35"
                  />
                  <text
                    x={getX(trimWeek)}
                    y={paddingTop - 6}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="bold"
                    fill="#523D35"
                  >
                    {trimWeek === 13 ? 'End T1' : 'End T2'}
                  </text>
                </g>
              ))}

              {/* Recommended Range Shaded Envelope */}
              {envelopePathD && (
                <path d={envelopePathD} fill="url(#recEnvelopeGrad)" stroke="#523D35" strokeWidth="0.8" strokeOpacity="0.5" />
              )}

              {/* Current Gestational Week Marker */}
              <line
                x1={getX(guidance.currentWeek)}
                y1={paddingTop}
                x2={getX(guidance.currentWeek)}
                y2={paddingTop + chartH}
                stroke="#BA1A1A"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <circle
                cx={getX(guidance.currentWeek)}
                cy={getY(guidance.currentWeightKg)}
                r="4.5"
                fill="#BA1A1A"
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
              <text
                x={getX(guidance.currentWeek)}
                y={paddingTop + chartH + 20}
                textAnchor="middle"
                fontSize="9"
                fontWeight="black"
                fill="#BA1A1A"
              >
                Week {guidance.currentWeek}
              </text>

              {/* User Weight Recorded Polyline & Points */}
              {userPathD && (
                <path d={userPathD} fill="none" stroke="#223030" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              )}

              {sortedHistory.map((pt, idx) => (
                <g key={idx} className="cursor-pointer">
                  <circle
                    cx={getX(pt.week)}
                    cy={getY(pt.weightKg)}
                    r="4"
                    fill="#223030"
                    stroke="#EFEFE9"
                    strokeWidth="1.5"
                    onMouseEnter={() => {
                      const exp = guidance.referenceCurve.find((c) => c.week >= pt.week) || guidance.referenceCurve[0];
                      setHoveredPoint({
                        week: pt.week,
                        weight: pt.weightKg,
                        minRec: exp.minTotalWeightKg,
                        maxRec: exp.maxTotalWeightKg
                      });
                    }}
                    onMouseLeave={() => setHoveredPoint(null)}
                  />
                </g>
              ))}

              {/* Week Axis Ticks */}
              {[0, 8, 16, 24, 32, 40].map((w) => (
                <text
                  key={w}
                  x={getX(w)}
                  y={paddingTop + chartH + 13}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="bold"
                  fill="#523D35"
                >
                  W{w}
                </text>
              ))}
            </svg>
          </div>
        </div>

        {/* Tooltip Bar */}
        {hoveredPoint && (
          <div className="p-2.5 rounded-xl bg-[#223030] text-[#EFEFE9] text-xs flex items-center justify-between animate-fadeIn">
            <span className="font-bold">Week {hoveredPoint.week}: {hoveredPoint.weight} kg</span>
            <span className="text-[#BBA58F]">
              Recommended range for week: {hoveredPoint.minRec} – {hoveredPoint.maxRec} kg
            </span>
          </div>
        )}
      </div>

      {/* Clinical Disclaimer & Medical Guidance Note */}
      <div className="pt-2 border-t border-[#959D90]/30 text-[11px] text-[#523D35] flex items-start gap-2 leading-relaxed">
        <Info className="w-3.5 h-3.5 text-[#523D35] shrink-0 mt-0.5" />
        <p>
          <strong className="text-[#223030]">Clinical Notice:</strong> {guidance.disclaimer} Reference: {guidance.clinicalSource}.
        </p>
      </div>

      {/* Quick Weight Entry Modal */}
      {isLogModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-[#EFEFE9] border border-[#959D90] rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#959D90]/30">
              <h4 className="text-base font-black text-[#223030] flex items-center gap-2">
                <Scale className="w-5 h-5 text-[#523D35]" />
                <span>Log Weight Measurement</span>
              </h4>
              <button
                type="button"
                onClick={() => setIsLogModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#E8D9CD] text-[#223030] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveWeight} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#523D35] mb-1">
                  Current Weight (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="30"
                  max="180"
                  required
                  value={logWeightInput}
                  onChange={(e) => setLogWeightInput(e.target.value)}
                  className="w-full bg-[#E8D9CD] border border-[#959D90]/50 rounded-xl px-3.5 py-2.5 text-sm font-black text-[#223030] focus:outline-none focus:ring-2 focus:ring-[#523D35]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#523D35] mb-1">
                  Gestational Week
                </label>
                <input
                  type="number"
                  min="1"
                  max="42"
                  required
                  value={logWeekInput}
                  onChange={(e) => setLogWeekInput(parseInt(e.target.value) || 1)}
                  className="w-full bg-[#E8D9CD] border border-[#959D90]/50 rounded-xl px-3.5 py-2.5 text-sm font-black text-[#223030] focus:outline-none focus:ring-2 focus:ring-[#523D35]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsLogModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-[#523D35] hover:bg-[#E8D9CD] rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-black bg-[#523D35] hover:bg-[#223030] text-[#EFEFE9] rounded-xl shadow-xs cursor-pointer"
                >
                  Save Measurement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
