import React from 'react';
import { Droplets, Plus, Sparkles, Check } from 'lucide-react';
import { useLanguage } from '../../services/language_service';

interface HydrationProgressRingProps {
  currentMl: number;
  targetMl?: number;
  onAddGlass?: () => void;
  className?: string;
}

export const HydrationProgressRing: React.FC<HydrationProgressRingProps> = ({
  currentMl = 1250,
  targetMl = 2500,
  onAddGlass,
  className = ''
}) => {
  const { t } = useLanguage();

  const safeTarget = Math.max(1000, targetMl);
  const percentage = Math.min(100, Math.round((currentMl / safeTarget) * 100));
  const glasses = Math.round(currentMl / 250);
  const targetGlasses = Math.round(safeTarget / 250);

  // SVG Geometry
  const size = 160;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className={`p-5 bg-white/90 backdrop-blur-sm rounded-3xl border border-[#BBA58F]/30 shadow-sm transition hover:shadow-md ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-[#BBA58F]/20">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-cyan-50 border border-cyan-200 flex items-center justify-center text-cyan-700 shadow-xs">
            <Droplets className="w-5 h-5 text-cyan-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#223030]">
              {t('charts.hydrationProgress', 'Hydration Progress')}
            </h3>
            <p className="text-[11px] font-semibold text-[#523D35]/80">
              {glasses} / {targetGlasses} {t('dashboard.glasses', 'glasses')} (250ml)
            </p>
          </div>
        </div>
        <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-cyan-50 text-cyan-800 border border-cyan-200">
          {percentage}% {t('common.target', 'Target')}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-around gap-6">
        {/* Radial SVG Ring */}
        <div className="relative flex items-center justify-center shrink-0">
          <svg width={size} height={size} className="transform -rotate-90">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="#E0F2FE"
              strokeWidth={strokeWidth}
              fill="transparent"
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="url(#waterGrad)"
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
              className="transition-all duration-700 ease-out"
            />
            <defs>
              <linearGradient id="waterGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0284C7" />
                <stop offset="50%" stopColor="#0EA5E9" />
                <stop offset="100%" stopColor="#38BDF8" />
              </linearGradient>
            </defs>
          </svg>

          {/* Center Info */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none pointer-events-none">
            <div className="flex items-baseline gap-0.5">
              <span className="text-2xl font-black text-[#223030] tracking-tight">{currentMl}</span>
              <span className="text-xs font-bold text-[#523D35]/70">ml</span>
            </div>
            <span className="text-[10px] font-semibold text-[#523D35]/80">
              / {safeTarget} ml
            </span>
            {percentage >= 100 && (
              <span className="text-[10px] font-extrabold text-emerald-600 mt-0.5 flex items-center gap-0.5">
                <Check className="w-3 h-3" /> {t('common.goalMet', 'Goal Met')}
              </span>
            )}
          </div>
        </div>

        {/* Action & Stats Column */}
        <div className="flex-1 w-full space-y-3 max-w-xs">
          <div className="p-3 rounded-2xl bg-cyan-50/50 border border-cyan-100 flex items-center justify-between">
            <div className="text-xs">
              <span className="font-bold text-[#223030] block">{t('common.remaining', 'Remaining')}</span>
              <span className="text-[11px] text-[#523D35]/70 font-medium">
                {Math.max(0, safeTarget - currentMl)} ml ({Math.max(0, targetGlasses - glasses)} {t('dashboard.glasses', 'glasses')})
              </span>
            </div>
            <div className="w-8 h-8 rounded-xl bg-white border border-cyan-200 flex items-center justify-center text-cyan-600">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>

          {onAddGlass && (
            <button
              onClick={onAddGlass}
              type="button"
              className="w-full py-2.5 px-4 rounded-2xl bg-cyan-600 hover:bg-cyan-700 active:scale-[0.98] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>{t('dashboard.addWater', '+1 Glass (250ml)')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
