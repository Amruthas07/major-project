import React, { useMemo, useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import { Scale, AlertTriangle, CheckCircle2, Info, Plus } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { usePregnancyStage } from '../hooks/usePregnancyStage';
import { useLanguage } from '../services/language_service';
import {
  assessPregnancyWeight,
  buildMonthlyWeightChartSeries,
  WeeklyWeightEntry
} from '../utils/weight_tracker_engine';
import { RED_FLAG_SYMPTOMS, RedFlagSymptomId } from '../data/weight_gain_guidelines';
import {
  getLocalDateStr,
  formatLocalizedLocalDate,
  describeDaysAgo
} from '../utils/timezone_date';

const STORAGE_KEY_PREFIX = 'pregnutri_weight_entries_v1_';

export interface WeightValidationResult {
  valid: boolean;
  error?: string;
  needsConfirmation?: boolean;
  confirmationMessage?: string;
}

/**
 * Pure validator reused by automated tests:
 * - Requires 30–200 kg
 * - Blocks future dates and impossible dates before 2020-01-01
 * - Flags > 3 kg change from the previous entry for explicit confirmation
 */
export function validateWeightInput(params: {
  weightKg: number;
  dateStr: string;
  todayStr: string;
  previousWeightKg?: number | null;
}): WeightValidationResult {
  const { weightKg, dateStr, todayStr, previousWeightKg } = params;
  if (!Number.isFinite(weightKg) || weightKg < 30 || weightKg > 200) {
    return { valid: false, error: 'Please enter a valid weight between 30 and 200 kg.' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { valid: false, error: 'Please select a valid date.' };
  }
  if (dateStr > todayStr) {
    return { valid: false, error: 'Future dates are not allowed. Please pick today or an earlier date.' };
  }
  if (dateStr < '2020-01-01') {
    return { valid: false, error: 'Please enter a realistic measurement date.' };
  }
  if (
    previousWeightKg !== undefined &&
    previousWeightKg !== null &&
    Number.isFinite(previousWeightKg) &&
    Math.abs(weightKg - previousWeightKg) > 3
  ) {
    const diff = (weightKg - previousWeightKg).toFixed(1);
    const sign = weightKg > previousWeightKg ? '+' : '';
    return {
      valid: true,
      needsConfirmation: true,
      confirmationMessage: `This is ${sign}${diff} kg compared to your last entry (${previousWeightKg.toFixed(1)} kg). Is this correct?`
    };
  }
  return { valid: true };
}

interface AuditedWeightEntry extends WeeklyWeightEntry {
  createdAt?: string;
  editedAt?: string;
}

export const WeightTrackerCard: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { userProfile, updateUserProfile, currentUser } = useAppContext();
  const stage = usePregnancyStage();
  const { t, currentLanguageCode } = useLanguage();
  const storageKey = `${STORAGE_KEY_PREFIX}${currentUser?.id || 'guest'}`;

  const [entries, setEntries] = useState<AuditedWeightEntry[]>(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage issues
    }
    return [];
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(entries));
    } catch {
      // ignore quota errors
    }
  }, [entries, storageKey]);

  const todayStr = getLocalDateStr(new Date());
  const currentWeek = stage.week ?? (userProfile.weeksPregnant || 0);
  const preWeight = Number(userProfile.prePregnancyWeightKg) || 0;
  const heightCm = Number(userProfile.heightCm) || 0;

  const latestEntry = useMemo(() => {
    if (entries.length === 0) return null;
    return [...entries].sort((a, b) => b.date.localeCompare(a.date) || b.week - a.week)[0];
  }, [entries]);

  const latestAgeInfo = latestEntry
    ? describeDaysAgo(latestEntry.date, new Date(), currentLanguageCode)
    : null;
  const isStale = Boolean(latestAgeInfo && latestAgeInfo.daysAgo > 7);

  const [weightInput, setWeightInput] = useState<string>(latestEntry ? String(latestEntry.weightKg) : '');
  const [dateInput, setDateInput] = useState<string>(todayStr);
  const [selectedSymptoms, setSelectedSymptoms] = useState<RedFlagSymptomId[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [pendingConfirmMsg, setPendingConfirmMsg] = useState<string | null>(null);
  const [showCheckInForm, setShowCheckInForm] = useState<boolean>(!compact);

  useEffect(() => {
    if (latestEntry) {
      setWeightInput(String(latestEntry.weightKg));
    }
  }, [latestEntry?.weightKg]);

  const hasBaseline = preWeight > 0 && heightCm > 0;
  const activeWeightForCalc = latestEntry?.weightKg ?? (preWeight > 0 ? preWeight : 55);

  const assessment = useMemo(
    () =>
      assessPregnancyWeight({
        heightCm: heightCm || 160,
        prePregnancyWeightKg: preWeight || 55,
        currentWeightKg: activeWeightForCalc,
        currentWeek,
        pregnancyType: userProfile.pregnancyType,
        entries,
        activeSymptoms: selectedSymptoms
      }),
    [heightCm, preWeight, activeWeightForCalc, currentWeek, userProfile.pregnancyType, entries, selectedSymptoms]
  );

  const chartSeries = useMemo(
    () =>
      buildMonthlyWeightChartSeries({
        prePregnancyWeightKg: preWeight || 55,
        guideline: assessment.guideline,
        entries
      }),
    [preWeight, assessment.guideline, entries]
  );

  const monthlySummary = useMemo(() => {
    if (entries.length < 2) return null;
    const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date) || a.week - b.week);
    const latest = sorted[sorted.length - 1];
    const cutoffMs = Date.parse(`${latest.date}T00:00:00Z`) - 31 * 86400000;
    const inMonth = sorted.filter((e) => Date.parse(`${e.date}T00:00:00Z`) >= cutoffMs);
    if (inMonth.length < 2) return null;
    const first = inMonth[0];
    const deltaKg = Number((latest.weightKg - first.weightKg).toFixed(1));
    const recMin = Number((assessment.guideline.weeklyGainMinKg * 4).toFixed(1));
    const recMax = Number((assessment.guideline.weeklyGainMaxKg * 4).toFixed(1));
    return {
      deltaKg,
      recMin,
      recMax,
      fromDate: first.date,
      toDate: latest.date
    };
  }, [entries, assessment.guideline.weeklyGainMinKg, assessment.guideline.weeklyGainMaxKg]);

  const toggleSymptom = (id: RedFlagSymptomId) => {
    setSelectedSymptoms((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const commitWeight = (numeric: number, dateStr: string) => {
    const nowIso = new Date().toISOString();
    const existing = entries.find((item) => item.date === dateStr);
    const newEntry: AuditedWeightEntry = {
      id: existing?.id || `wt-${dateStr}-w${currentWeek}`,
      date: dateStr,
      week: currentWeek,
      weightKg: Number(numeric.toFixed(1)),
      symptoms: selectedSymptoms,
      createdAt: existing?.createdAt || nowIso,
      editedAt: existing ? nowIso : undefined
    };

    setEntries((prev) => {
      const filtered = prev.filter((item) => item.date !== dateStr);
      return [...filtered, newEntry].sort((a, b) => a.date.localeCompare(b.date) || a.week - b.week);
    });

    updateUserProfile({
      ...userProfile,
      currentWeightKg: Number(numeric.toFixed(1))
    });

    setPendingConfirmMsg(null);
    setErrorMsg(null);
    setSaveNotice(
      `${t('weight.saved', 'Saved')} ${numeric.toFixed(1)} kg (${formatLocalizedLocalDate(dateStr, currentLanguageCode)}).`
    );
    if (compact) setShowCheckInForm(false);
  };

  const handleSaveWeight = (e: React.FormEvent, skipConfirm = false) => {
    e.preventDefault();
    setSaveNotice(null);
    const numeric = Number(weightInput);
    const check = validateWeightInput({
      weightKg: numeric,
      dateStr: dateInput,
      todayStr,
      previousWeightKg: latestEntry?.weightKg ?? null
    });

    if (!check.valid) {
      setErrorMsg(check.error || 'Invalid entry.');
      setPendingConfirmMsg(null);
      return;
    }

    if (check.needsConfirmation && !skipConfirm) {
      setErrorMsg(null);
      setPendingConfirmMsg(check.confirmationMessage || 'Large change detected. Is this correct?');
      return;
    }

    commitWeight(numeric, dateInput);
  };

  const statusBadgeClass =
    !latestEntry
      ? 'bg-[#F5F5F0] text-[#523D35] border-[#959D90]/40'
      : assessment.status === 'on_track'
      ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
      : assessment.status === 'needs_doctor_attention'
      ? 'bg-rose-50 text-rose-900 border-rose-300'
      : 'bg-[#FBF6EE] text-[#523D35] border-[#BBA58F]';

  return (
    <section
      id="weight-tracker-card"
      className="bg-[#EFEFE9] border border-[#959D90]/40 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#959D90]/30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#223030] text-[#BBA58F] flex items-center justify-center shrink-0">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-[#223030]">
              {t('weight.title', "This Week's Weight Check")}
            </h2>
            <p className="text-xs text-[#523D35]">
              {hasBaseline
                ? assessment.guideline.askYourDoctor
                  ? `Pre-pregnancy BMI ${assessment.bmi} (${assessment.guideline.bmiLabel}) • ${t('weight.askYourDoctor', 'Ask your doctor')}`
                  : `Pre-pregnancy BMI ${assessment.bmi} (${assessment.guideline.bmiLabel}) • Recommended total gain: ${assessment.guideline.totalGainMinKg}–${assessment.guideline.totalGainMaxKg} kg`
                : t('weight.addBaselineHint', 'Add your pre-pregnancy weight and height in Profile for personalized gain bands.')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className={`px-3 py-1 rounded-full text-xs font-extrabold border ${statusBadgeClass}`}>
            {!latestEntry ? t('weight.noDataBadge', 'No entries yet') : assessment.statusLabel}
          </span>
          {compact && (
            <button
              type="button"
              onClick={() => setShowCheckInForm((prev) => !prev)}
              className="px-3 py-1.5 rounded-xl bg-[#223030] hover:bg-[#523D35] text-[#EFEFE9] text-xs font-bold flex items-center gap-1 cursor-pointer transition"
            >
              <Plus className="w-3.5 h-3.5 text-[#BBA58F]" />
              <span>{showCheckInForm ? t('common.hide', 'Hide') : t('weight.logWeight', 'Log weight')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Stale (>7 days) prompt */}
      {isStale && latestEntry && (
        <div className="p-3 rounded-2xl bg-[#FBF6EE] border border-[#BBA58F] text-xs font-bold text-[#523D35] flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0" />
          <span>
            {t('weight.stalePrompt', "Please add this week's weight.")} ({t('weight.lastEntered', 'Last entered')}{' '}
            {formatLocalizedLocalDate(latestEntry.date, currentLanguageCode)}, {latestAgeInfo?.label})
          </span>
        </div>
      )}

      {/* Urgent Red-Flag Alert Banner */}
      {assessment.hasRedFlags && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-950 space-y-1.5">
          <div className="flex items-center gap-2 font-black text-xs sm:text-sm text-rose-900">
            <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" />
            <span>{t('emergency.contactDoctor', 'Please contact your doctor or hospital today')}</span>
          </div>
          <ul className="list-disc pl-5 text-xs space-y-1 text-rose-900">
            {assessment.redFlags.map((flag, i) => (
              <li key={i}>{flag}</li>
            ))}
          </ul>
          {userProfile.doctorDetails?.phone && (
            <a
              href={`tel:${userProfile.doctorDetails.phone}`}
              className="inline-block mt-1 px-3 py-1.5 rounded-xl bg-rose-700 text-white text-xs font-bold"
            >
              Call {userProfile.doctorDetails.name || 'your doctor'}
            </a>
          )}
        </div>
      )}

      {/* Real Entries Only: Honest Empty State or Real Metrics */}
      {!latestEntry ? (
        <div className="bg-white rounded-2xl p-4 border border-[#959D90]/30 text-xs text-[#523D35] font-semibold">
          {t('weight.emptyState', "No weight entered yet. Add today's weight.")}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl p-3.5 border border-[#959D90]/30">
            <span className="text-[10px] font-bold uppercase text-[#523D35] block">
              {t('weight.lastRecorded', 'Last recorded')}
            </span>
            <span className="text-xl font-black text-[#223030]">{latestEntry.weightKg.toFixed(1)} kg</span>
            <span className="text-[10px] text-[#523D35] block mt-0.5">
              {formatLocalizedLocalDate(latestEntry.date, currentLanguageCode)} ({latestAgeInfo?.label})
            </span>
          </div>
          <div className="bg-white rounded-2xl p-3.5 border border-[#959D90]/30">
            <span className="text-[10px] font-bold uppercase text-[#523D35] block">
              {t('weight.totalChange', 'Total change')}
            </span>
            <span className="text-xl font-black text-[#223030]">
              {hasBaseline ? `${assessment.totalGainKg >= 0 ? '+' : ''}${assessment.totalGainKg} kg` : '—'}
            </span>
          </div>
          <div className="bg-white rounded-2xl p-3.5 border border-[#959D90]/30">
            <span className="text-[10px] font-bold uppercase text-[#523D35] block">
              {t('weight.expectedWeek', 'Expected')} (W{currentWeek})
            </span>
            <span className="text-lg font-black text-[#223030]">
              {hasBaseline
                ? assessment.guideline.askYourDoctor
                  ? t('weight.askYourDoctor', 'Ask your doctor')
                  : `${assessment.expectedForWeek.expectedMinKg}–${assessment.expectedForWeek.expectedMaxKg} kg`
                : '—'}
            </span>
          </div>
          <div className="bg-white rounded-2xl p-3.5 border border-[#959D90]/30">
            <span className="text-[10px] font-bold uppercase text-[#523D35] block">
              {t('weight.weeklyTarget', 'Weekly target')}
            </span>
            <span className="text-lg font-black text-[#223030]">
              {hasBaseline
                ? assessment.guideline.askYourDoctor
                  ? t('weight.askYourDoctor', 'Ask your doctor')
                  : `${assessment.guideline.weeklyGainMinKg}–${assessment.guideline.weeklyGainMaxKg} kg`
                : '—'}
            </span>
          </div>
        </div>
      )}

      {/* Monthly Summary from real logged entries only */}
      {monthlySummary && (
        <div className="p-3 rounded-2xl bg-[#FBF6EE] border border-[#BBA58F]/50 text-xs font-semibold text-[#223030]">
          {assessment.guideline.askYourDoctor
            ? `${t('weight.monthlyGainPrefix', 'This month you changed by')} ${monthlySummary.deltaKg >= 0 ? '+' : ''}${monthlySummary.deltaKg} kg. ${t('weight.recommendedPrefix', 'Recommended:')} ${t('weight.askYourDoctor', 'Ask your doctor')}.`
            : `${t('weight.monthlyGainPrefix', 'This month you gained')} ${monthlySummary.deltaKg >= 0 ? '+' : ''}${monthlySummary.deltaKg} kg. ${t('weight.recommendedPrefix', 'Recommended:')} ${monthlySummary.recMin}–${monthlySummary.recMax} kg.`}
        </div>
      )}

      {/* Calm Guidance (only when real weight recorded) */}
      {latestEntry && (
        <div className="p-3.5 rounded-2xl bg-white border border-[#959D90]/30 flex items-start gap-2.5 text-xs">
          {assessment.status === 'on_track' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-[#523D35] shrink-0 mt-0.5" />
          )}
          <div>
            <span className="font-extrabold text-[#223030] block">{assessment.guidanceTitle}</span>
            <p className="text-[#523D35] mt-0.5 leading-relaxed">{assessment.guidanceBody}</p>
          </div>
        </div>
      )}

      {/* Weigh-in Form */}
      {showCheckInForm && (
        <form onSubmit={(e) => handleSaveWeight(e, false)} className="bg-white p-4 rounded-2xl border border-[#959D90]/40 space-y-3">
          <p className="text-xs font-bold text-[#223030]">
            {latestEntry
              ? `${t('weight.lastEntered', 'Last entered')} ${latestEntry.weightKg.toFixed(1)} kg (${formatLocalizedLocalDate(latestEntry.date, currentLanguageCode)}, ${latestAgeInfo?.label}).`
              : t('weight.enterFirst', "No weight entered yet. Add today's weight:")}
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="number"
              step="0.1"
              min="30"
              max="200"
              placeholder="e.g. 60.5"
              value={weightInput}
              onChange={(e) => {
                setWeightInput(e.target.value);
                setPendingConfirmMsg(null);
              }}
              className="w-28 px-3 py-2 rounded-xl bg-[#EFEFE9] border border-[#959D90]/50 text-sm font-black text-[#223030] outline-none"
              aria-label="Weight in kilograms"
            />
            <span className="text-xs font-bold text-[#523D35]">kg</span>
            <input
              type="date"
              max={todayStr}
              min="2020-01-01"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#EFEFE9] border border-[#959D90]/50 text-xs font-bold text-[#223030]"
              aria-label="Measurement date"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#223030] hover:bg-[#523D35] text-[#EFEFE9] text-xs font-bold cursor-pointer transition"
            >
              {t('weight.saveWeight', 'Save Weight')}
            </button>
          </div>

          {errorMsg && <p className="text-xs font-bold text-rose-700">{errorMsg}</p>}
          {saveNotice && <p className="text-xs font-semibold text-emerald-800">{saveNotice}</p>}

          {pendingConfirmMsg && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 space-y-2">
              <p className="font-bold">{pendingConfirmMsg}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={(e) => handleSaveWeight(e as any, true)}
                  className="px-3 py-1 rounded-lg bg-[#223030] text-[#EFEFE9] text-xs font-bold cursor-pointer"
                >
                  {t('common.yesSave', 'Yes, save')}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingConfirmMsg(null)}
                  className="px-3 py-1 rounded-lg border border-[#959D90]/50 text-[#523D35] text-xs font-bold cursor-pointer"
                >
                  {t('common.cancel', 'Cancel')}
                </button>
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-[#959D90]/25 space-y-1.5">
            <span className="text-[11px] font-bold text-[#523D35] block">
              {t('weight.redFlagsPrompt', 'Tick if you have any of these warning signs today:')}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {RED_FLAG_SYMPTOMS.map((sym) => {
                if (sym.id === 'reduced_fetal_movement' && currentWeek < 28) return null;
                const checked = selectedSymptoms.includes(sym.id);
                return (
                  <label
                    key={sym.id}
                    className={`flex items-start gap-2 p-2 rounded-xl border text-[11px] cursor-pointer transition ${
                      checked
                        ? 'bg-rose-50 border-rose-300 text-rose-950 font-bold'
                        : 'bg-[#EFEFE9]/60 border-[#959D90]/30 text-[#523D35]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSymptom(sym.id)}
                      className="mt-0.5 accent-rose-700"
                    />
                    <span>{sym.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </form>
      )}

      {/* Monthly Weight Chart — shows real user points only */}
      {entries.length > 0 && hasBaseline && (
        <div className="bg-white rounded-2xl p-4 border border-[#959D90]/30">
          <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
            <h3 className="text-xs font-extrabold text-[#223030] uppercase tracking-wider">
              {t('weight.chartTitle', 'Monthly Weight Trend vs Recommended Range')}
            </h3>
            <span className="text-[10px] font-semibold text-[#523D35]">
              IOM 2009 band • {entries.length} {t('weight.entriesLogged', 'logged entries')}
            </span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <ComposedChart data={chartSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8D9CD" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#523D35' }} />
                <YAxis domain={['dataMin - 2', 'dataMax + 2']} tick={{ fontSize: 11, fill: '#523D35' }} unit="kg" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#BBA58F',
                    borderRadius: '12px',
                    fontSize: '12px'
                  }}
                />
                {!assessment.guideline.askYourDoctor && (
                  <Area
                    type="monotone"
                    dataKey="recommendedBandRange"
                    fill="#0D9488"
                    fillOpacity={0.14}
                    stroke="#0D9488"
                    strokeOpacity={0.45}
                    strokeWidth={1}
                    name="Recommended range (kg)"
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="actualWeightKg"
                  stroke="#223030"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#523D35' }}
                  connectNulls
                  name="Your weight (kg)"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <p className="text-[10px] text-[#523D35]">
        Source: <a href={assessment.guideline.sourceUrl} target="_blank" rel="noreferrer noopener" className="underline font-semibold">{assessment.guideline.sourceName}</a>. Your doctor&apos;s advice always overrides app estimates.
      </p>
    </section>
  );
};
