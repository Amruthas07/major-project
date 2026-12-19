import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  Trash2,
  Eye,
  Plus,
  Camera,
  Edit3,
  X,
  CheckCircle2,
  RotateCcw,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { LoggedMealRecord } from '../nutrition_engine';
import { useAppContext } from '../context/AppContext';
import { useLanguage, DualFoodName } from '../services/language_service';
import {
  DEFAULT_TIMEZONE,
  getLocalDateStr,
  getYesterdayLocalDateStr,
  getWeekStartLocalDateStr,
  getMonthStartLocalDateStr,
  formatTimeInTimeZone,
  formatLocalizedLocalDate
} from '../utils/timezone_date';
import { isVisibleUserMealLog } from '../utils/food_log_migration';
import { compressMealPhotoToWebP } from '../utils/photo_compressor';

interface FoodHistoryViewProps {
  loggedMeals: LoggedMealRecord[];
  onDeleteMeal: (mealId: string) => void;
  onOpenScanner: () => void;
  onUpdateMeal?: (mealId: string, patch: Partial<LoggedMealRecord>) => void;
  onRestoreMeal?: (meal: LoggedMealRecord) => void;
  language?: string;
}

const SLOTS: {
  id: 'Breakfast' | 'Mid-Morning Snack' | 'Lunch' | 'Evening Snack' | 'Dinner';
  labelKey: string;
  defaultLabel: string;
  matches: (mealType: string) => boolean;
}[] = [
  {
    id: 'Breakfast',
    labelKey: 'meal.breakfast',
    defaultLabel: 'Breakfast',
    matches: (t) => t === 'Breakfast'
  },
  {
    id: 'Mid-Morning Snack',
    labelKey: 'meal.midMorning',
    defaultLabel: 'Mid-morning',
    matches: (t) => t === 'Mid-Morning Snack' || t === 'Morning Snack'
  },
  {
    id: 'Lunch',
    labelKey: 'meal.lunch',
    defaultLabel: 'Lunch',
    matches: (t) => t === 'Lunch'
  },
  {
    id: 'Evening Snack',
    labelKey: 'meal.eveningSnack',
    defaultLabel: 'Evening snack',
    matches: (t) => t === 'Evening Snack' || t === 'Snack' || t === 'Late Snack'
  },
  {
    id: 'Dinner',
    labelKey: 'meal.dinner',
    defaultLabel: 'Dinner',
    matches: (t) => t === 'Dinner'
  }
];

function stripMarketingWords(name: string): string {
  return (name || '')
    .replace(/\b(Authentic|Nutrient-Dense|Superfood|Traditional Heritage|Premium|Signature)\b\s*/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function getCanonicalLocalDate(meal: LoggedMealRecord, timeZone: string): string {
  if (meal.local_date) return meal.local_date;
  if (meal.timestamp) return getLocalDateStr(meal.timestamp, meal.timezone || timeZone);
  return meal.date || '';
}

function toLocalTimeInputValue(meal: LoggedMealRecord, timeZone: string): string {
  if (meal.timestamp) {
    const d = new Date(meal.timestamp);
    if (!Number.isNaN(d.getTime())) {
      try {
        const parts = new Intl.DateTimeFormat('en-GB', {
          timeZone,
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        }).formatToParts(d);
        const h = parts.find((p) => p.type === 'hour')?.value || '12';
        const m = parts.find((p) => p.type === 'minute')?.value || '00';
        return `${h === '24' ? '00' : h}:${m}`;
      } catch {
        // fallback below
      }
    }
  }
  return '12:00';
}

function buildIsoFromLocalDateAndTime(localDate: string, timeHHMM: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(localDate);
  const t = /^(\d{2}):(\d{2})$/.exec(timeHHMM);
  if (!m || !t) return new Date().toISOString();
  // Interpret wall-clock time in IST (UTC+05:30)
  const isoCandidate = `${localDate}T${timeHHMM}:00+05:30`;
  const parsed = new Date(isoCandidate);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

export const FoodHistoryView: React.FC<FoodHistoryViewProps> = ({
  loggedMeals = [],
  onDeleteMeal,
  onOpenScanner,
  onUpdateMeal,
  onRestoreMeal
}) => {
  const appCtx = useAppContext();
  const { t, currentLanguageCode } = useLanguage();
  const timeZone = appCtx.userTimeZone || DEFAULT_TIMEZONE;
  const migrationReport = appCtx.migrationReport;

  const updateMeal = onUpdateMeal || appCtx.updateLoggedMeal;
  const restoreMeal = onRestoreMeal || appCtx.restoreDeletedMeal;

  const [filterRange, setFilterRange] = useState<'today' | 'yesterday' | 'week' | 'month' | 'all'>('today');
  const [selectedMealForDetail, setSelectedMealForDetail] = useState<LoggedMealRecord | null>(null);
  const [activeNutrientTab, setActiveNutrientTab] = useState<'macros' | 'vitamins' | 'minerals'>('macros');

  // Edit modal state
  const [editingMeal, setEditingMeal] = useState<LoggedMealRecord | null>(null);
  const [editTime, setEditTime] = useState('12:00');
  const [editScale, setEditScale] = useState(1);
  const [editPhoto, setEditPhoto] = useState<string | undefined>(undefined);
  const [editPhotoProgress, setEditPhotoProgress] = useState<number | null>(null);
  const [editPhotoError, setEditPhotoError] = useState<string | null>(null);

  // Per-card quick "Add photo" upload state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photoTargetMealId, setPhotoTargetMealId] = useState<string | null>(null);
  const [cardUploadProgress, setCardUploadProgress] = useState<Record<string, number>>({});
  const [cardUploadError, setCardUploadError] = useState<Record<string, string>>({});

  // Delete confirmation + 10-second Undo banner
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [undoMeal, setUndoMeal] = useState<{ record: LoggedMealRecord; expiresAt: number } | null>(null);
  const [undoSecondsLeft, setUndoSecondsLeft] = useState(0);

  useEffect(() => {
    if (!undoMeal) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((undoMeal.expiresAt - Date.now()) / 1000));
      setUndoSecondsLeft(remaining);
      if (remaining <= 0) {
        setUndoMeal(null);
      }
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [undoMeal]);

  const now = new Date();
  const todayStr = getLocalDateStr(now, timeZone);
  const yesterdayStr = getYesterdayLocalDateStr(now, timeZone);
  const weekStartStr = getWeekStartLocalDateStr(now, timeZone);
  const monthStartStr = getMonthStartLocalDateStr(now, timeZone);

  const visibleMeals = useMemo(
    () => (loggedMeals || []).filter((m) => isVisibleUserMealLog(m as any)),
    [loggedMeals]
  );

  const todayMeals = useMemo(
    () => visibleMeals.filter((m) => getCanonicalLocalDate(m, timeZone) === todayStr),
    [visibleMeals, timeZone, todayStr]
  );

  const filteredMeals = useMemo(() => {
    return visibleMeals
      .filter((meal) => {
        const d = getCanonicalLocalDate(meal, timeZone);
        if (filterRange === 'today') return d === todayStr;
        if (filterRange === 'yesterday') return d === yesterdayStr;
        if (filterRange === 'week') return d >= weekStartStr && d <= todayStr;
        if (filterRange === 'month') return d >= monthStartStr && d <= todayStr;
        return true;
      })
      .sort((a, b) => new Date(b.timestamp || b.date).getTime() - new Date(a.timestamp || a.date).getTime());
  }, [visibleMeals, filterRange, timeZone, todayStr, yesterdayStr, weekStartStr, monthStartStr]);

  const handleRequestDelete = (meal: LoggedMealRecord) => {
    onDeleteMeal(meal.id);
    setConfirmDeleteId(null);
    setUndoMeal({ record: meal, expiresAt: Date.now() + 10_000 });
  };

  const handleUndoDelete = () => {
    if (!undoMeal) return;
    restoreMeal(undoMeal.record);
    setUndoMeal(null);
  };

  const openEditModal = (meal: LoggedMealRecord) => {
    setEditingMeal(meal);
    setEditTime(toLocalTimeInputValue(meal, timeZone));
    setEditScale(1);
    setEditPhoto(meal.foodImage);
    setEditPhotoProgress(null);
    setEditPhotoError(null);
  };

  const handleEditPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEditPhotoError(null);
    setEditPhotoProgress(10);
    try {
      const result = await compressMealPhotoToWebP(file, (p) => setEditPhotoProgress(p));
      setEditPhoto(result.dataUrl);
      setEditPhotoProgress(null);
    } catch (err: any) {
      setEditPhotoError(err?.message || t('photo.uploadFailed', 'Could not process photo.'));
      setEditPhotoProgress(null);
    }
    e.target.value = '';
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMeal) return;
    const localDate = getCanonicalLocalDate(editingMeal, timeZone) || todayStr;
    const newTimestamp = buildIsoFromLocalDateAndTime(localDate, editTime);
    const scaleFactor = Number.isFinite(editScale) && editScale > 0 ? editScale : 1;

    const scaledNutrients = { ...editingMeal.nutrients };
    if (scaleFactor !== 1) {
      (Object.keys(scaledNutrients) as (keyof typeof scaledNutrients)[]).forEach((k) => {
        const val = Number(scaledNutrients[k]);
        if (Number.isFinite(val)) {
          scaledNutrients[k] = Number((val * scaleFactor).toFixed(1));
        }
      });
    }

    const scaledItems = (editingMeal.items || []).map((item) => ({
      ...item,
      quantity: Math.round((item.quantity || 100) * scaleFactor)
    }));

    updateMeal(editingMeal.id, {
      timestamp: newTimestamp,
      local_date: localDate,
      date: localDate,
      timezone: timeZone,
      time: formatTimeInTimeZone(newTimestamp, timeZone, currentLanguageCode),
      foodImage: editPhoto,
      items: scaledItems,
      nutrients: scaledNutrients
    });
    setEditingMeal(null);
  };

  const handleQuickAddPhoto = (mealId: string) => {
    setPhotoTargetMealId(mealId);
    fileInputRef.current?.click();
  };

  const handleQuickPhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = photoTargetMealId;
    e.target.value = '';
    if (!file || !targetId) return;

    setCardUploadError((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    setCardUploadProgress((prev) => ({ ...prev, [targetId]: 10 }));
    try {
      const result = await compressMealPhotoToWebP(file, (p) =>
        setCardUploadProgress((prev) => ({ ...prev, [targetId]: p }))
      );
      updateMeal(targetId, { foodImage: result.dataUrl });
    } catch (err: any) {
      setCardUploadError((prev) => ({
        ...prev,
        [targetId]: err?.message || t('photo.uploadFailed', 'Could not process photo.')
      }));
    } finally {
      setCardUploadProgress((prev) => {
        const next = { ...prev };
        delete next[targetId];
        return next;
      });
      setPhotoTargetMealId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Hidden shared file input for quick per-card "Add photo" */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleQuickPhotoFileChange}
      />

      {/* 10-second Undo banner after deleting a meal */}
      {undoMeal && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-[#223030] text-[#EFEFE9] px-4 py-3 rounded-2xl shadow-xl border border-[#BBA58F]/50 flex items-center gap-3 max-w-[92vw]"
        >
          <span className="text-xs font-semibold">
            {t('foodLog.deletedMsg', 'Meal removed')} ({undoSecondsLeft}s)
          </span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="px-3 py-1 rounded-xl bg-[#BBA58F] text-[#223030] text-xs font-black flex items-center gap-1 cursor-pointer hover:bg-[#E8D9CD] transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t('common.undo', 'Undo')}</span>
          </button>
        </div>
      )}

      {/* HEADER BAR */}
      <div className="bg-white border border-[#959D90]/40 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-[#223030]">
            {t('foodLog.title', 'My Food Log')}
          </h2>
          <p className="text-xs text-[#523D35] mt-0.5">
            {t('foodLog.subtitle', 'Only meals you actually ate and confirmed. Times shown in IST (Asia/Kolkata).')}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenScanner}
          className="py-2.5 px-4 bg-[#223030] hover:bg-[#523D35] text-[#EFEFE9] text-xs font-bold rounded-2xl flex items-center gap-2 transition cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-[#BBA58F]" />
          <span>{t('foodLog.addMeal', 'Add / Scan Meal')}</span>
        </button>
      </div>

      {/* Honest migration notice (only when system-generated entries were backed up & hidden) */}
      {migrationReport && migrationReport.flaggedCount > 0 && (
        <div className="bg-[#FBF6EE] border border-[#BBA58F] rounded-2xl px-4 py-2.5 text-[11px] text-[#523D35] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-[#8C705F]" />
          <span>
            {migrationReport.flaggedCount}{' '}
            {t(
              'foodLog.migrationNotice',
              'earlier system-generated or bulk entries were backed up and hidden from your history so only meals you logged appear here.'
            )}
          </span>
        </div>
      )}

      {/* FILTER BUTTONS (defaults to Today using local_date) */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { id: 'today', label: t('filter.today', 'Today') },
          { id: 'yesterday', label: t('filter.yesterday', 'Yesterday') },
          { id: 'week', label: t('filter.thisWeek', 'This week') },
          { id: 'month', label: t('filter.thisMonth', 'This month') },
          { id: 'all', label: t('filter.all', 'All') }
        ].map((filter) => (
          <button
            key={filter.id}
            type="button"
            onClick={() => setFilterRange(filter.id as any)}
            className={`py-2 px-4 rounded-xl text-xs font-bold transition shrink-0 cursor-pointer ${
              filterRange === filter.id
                ? 'bg-[#223030] text-[#EFEFE9] shadow-xs'
                : 'bg-white text-[#523D35] border border-[#959D90]/40 hover:bg-[#EFEFE9]'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* 5-SLOT STATUS STRIP ON "TODAY" VIEW */}
      {filterRange === 'today' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {SLOTS.map((slot) => {
            const matched = todayMeals.filter((m) =>
              slot.matches(String(m.mealSlot || m.mealType || ''))
            );
            const isLogged = matched.length > 0;
            return (
              <div
                key={slot.id}
                className={`p-3 rounded-2xl border flex flex-col justify-between gap-2 ${
                  isLogged
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-white border-[#959D90]/35'
                }`}
              >
                <div>
                  <span className="text-xs font-black text-[#223030] block">
                    {t(slot.labelKey, slot.defaultLabel)}
                  </span>
                  <span
                    className={`text-[10px] font-semibold mt-0.5 flex items-center gap-1 ${
                      isLogged ? 'text-emerald-800' : 'text-[#523D35]'
                    }`}
                  >
                    {isLogged ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{t('foodLog.logged', 'Logged')} ({matched.length})</span>
                      </>
                    ) : (
                      <span>{t('foodLog.notLoggedYet', 'Not logged yet')}</span>
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenScanner}
                  className="text-[11px] font-bold text-[#523D35] hover:text-[#223030] inline-flex items-center gap-1 cursor-pointer w-fit"
                >
                  <Plus className="w-3 h-3" />
                  <span>{t('common.add', 'Add')}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* MEALS LIST OR HONEST EMPTY STATE */}
      {filteredMeals.length === 0 ? (
        <div className="bg-white border border-[#959D90]/40 rounded-3xl p-10 text-center space-y-4">
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-base font-black text-[#223030]">
              {filterRange === 'today'
                ? t('foodLog.emptyTodayTitle', "You haven't logged anything today.")
                : t('foodLog.emptyPeriodTitle', 'No logged meals in this period.')}
            </h3>
            <p className="text-xs text-[#523D35]">
              {filterRange === 'today'
                ? t('foodLog.emptyToday', "You haven't logged anything today. Tap + to add your first meal.")
                : t('foodLog.emptyPeriodDesc', 'Confirm a meal from your Meal Plan or scan a dish to record it here.')}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenScanner}
            className="py-2.5 px-5 bg-[#223030] hover:bg-[#523D35] text-[#EFEFE9] text-xs font-bold rounded-2xl inline-flex items-center gap-2 transition cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#BBA58F]" />
            <span>{t('foodLog.addFirstMeal', 'Add meal')}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMeals.map((meal, mIdx) => {
            const localDate = getCanonicalLocalDate(meal, timeZone);
            const displayDate = formatLocalizedLocalDate(localDate, currentLanguageCode);
            const displayTime = meal.timestamp
              ? formatTimeInTimeZone(meal.timestamp, timeZone, currentLanguageCode)
              : meal.time || '';
            const shortName = stripMarketingWords(meal.foodNames?.join(', ') || '');
            const totalGrams = (meal.items || []).reduce((s, it) => s + (Number(it.quantity) || 0), 0);
            const portionText = totalGrams > 0 ? `${totalGrams} g` : '1 serving';
            const uploadPct = cardUploadProgress[meal.id];
            const uploadErr = cardUploadError[meal.id];

            return (
              <div
                key={meal.id ? `${meal.id}_${mIdx}` : `meal_${mIdx}`}
                className="bg-white border border-[#959D90]/40 rounded-3xl p-5 shadow-xs space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {/* Render ONLY user's own photo if present. No placeholder image and no icon when absent. */}
                    {meal.foodImage && (
                      <img
                        src={meal.foodImage}
                        alt={shortName || meal.mealType}
                        className="w-16 h-16 rounded-2xl object-cover border border-[#959D90]/30 shrink-0"
                        loading="lazy"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#EFEFE9] text-[#223030] border border-[#959D90]/40">
                          {meal.mealSlot || meal.mealType}
                        </span>
                        {displayTime && (
                          <span className="text-[11px] text-[#523D35] font-semibold flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {displayTime}
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-black text-[#223030] mt-1 break-words">
                        <DualFoodName foodName={shortName} />
                      </h4>
                      <p className="text-[11px] text-[#523D35] flex items-center flex-wrap gap-2 mt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {displayDate}
                        </span>
                        <span>• {portionText}</span>
                      </p>
                    </div>
                  </div>

                  {/* Edit & Delete Controls */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(meal)}
                      className="p-2 text-[#523D35] hover:text-[#223030] hover:bg-[#EFEFE9] rounded-xl transition cursor-pointer"
                      title={t('common.edit', 'Edit')}
                      aria-label={t('common.edit', 'Edit')}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    {confirmDeleteId === meal.id ? (
                      <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-xl px-2 py-1">
                        <button
                          type="button"
                          onClick={() => handleRequestDelete(meal)}
                          className="text-[10px] font-black text-rose-700 cursor-pointer"
                        >
                          {t('common.confirmDelete', 'Delete?')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-[10px] font-bold text-[#523D35] cursor-pointer ml-1"
                        >
                          {t('common.cancel', 'No')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(meal.id)}
                        className="p-2 text-[#523D35] hover:text-rose-700 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                        title={t('common.delete', 'Delete')}
                        aria-label={t('common.delete', 'Delete')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Small "Add photo" button when user has not uploaded a photo */}
                {!meal.foodImage && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleQuickAddPhoto(meal.id)}
                      disabled={uploadPct !== undefined}
                      className="text-[11px] font-bold text-[#523D35] hover:text-[#223030] bg-[#EFEFE9] hover:bg-[#E8D9CD] border border-[#959D90]/40 px-2.5 py-1 rounded-xl inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                    >
                      {uploadPct !== undefined ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>{uploadPct}%</span>
                        </>
                      ) : (
                        <>
                          <Camera className="w-3 h-3" />
                          <span>{t('foodLog.addPhoto', 'Add photo')}</span>
                        </>
                      )}
                    </button>
                    {uploadErr && <span className="text-[10px] text-rose-700 font-semibold">{uploadErr}</span>}
                  </div>
                )}

                {/* Nutrition Summary for This Portion */}
                <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[#959D90]/25 text-center">
                  <div className="p-2 bg-[#FAF8F3] rounded-xl">
                    <p className="text-[10px] text-[#523D35] font-bold uppercase">{t('calories', 'Calories')}</p>
                    <p className="text-xs font-black text-[#223030]">{Math.round(meal.nutrients?.calories || 0)} kcal</p>
                  </div>
                  <div className="p-2 bg-[#FAF8F3] rounded-xl">
                    <p className="text-[10px] text-[#523D35] font-bold uppercase">{t('protein', 'Protein')}</p>
                    <p className="text-xs font-black text-[#223030]">{Number(meal.nutrients?.protein || 0).toFixed(1)} g</p>
                  </div>
                  <div className="p-2 bg-[#FAF8F3] rounded-xl">
                    <p className="text-[10px] text-[#523D35] font-bold uppercase">{t('iron', 'Iron')}</p>
                    <p className="text-xs font-black text-[#223030]">{Number(meal.nutrients?.iron || 0).toFixed(1)} mg</p>
                  </div>
                  <div className="p-2 bg-[#FAF8F3] rounded-xl">
                    <p className="text-[10px] text-[#523D35] font-bold uppercase">{t('calcium', 'Calcium')}</p>
                    <p className="text-xs font-black text-[#223030]">{Math.round(meal.nutrients?.calcium || 0)} mg</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-0.5 text-[10px] text-[#523D35]">
                  <span>
                    {meal.editedAt ? t('foodLog.edited', 'Edited') : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedMealForDetail(meal)}
                    className="text-xs font-bold text-[#223030] hover:text-[#523D35] flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{t('foodLog.viewDetails', 'View nutrients')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* EDIT MEAL MODAL (time, portion, photo) */}
      {editingMeal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 border border-[#959D90]/40 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-[#223030]">
                {t('foodLog.editMealTitle', 'Edit logged meal')}
              </h3>
              <button
                type="button"
                onClick={() => setEditingMeal(null)}
                className="p-1.5 rounded-full hover:bg-[#EFEFE9] cursor-pointer"
              >
                <X className="w-4 h-4 text-[#523D35]" />
              </button>
            </div>

            <p className="text-xs font-bold text-[#523D35]">
              {stripMarketingWords(editingMeal.foodNames?.join(', ') || '')}
            </p>

            <div className="space-y-3">
              <label className="block text-xs font-bold text-[#223030]">
                {t('foodLog.eatenTime', 'Time eaten (IST)')}
                <input
                  type="time"
                  value={editTime}
                  onChange={(e) => setEditTime(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#959D90]/50 px-3 py-2 text-sm text-[#223030]"
                  required
                />
              </label>

              <label className="block text-xs font-bold text-[#223030]">
                {t('foodLog.portionMultiplier', 'Portion size adjustment')}
                <select
                  value={editScale}
                  onChange={(e) => setEditScale(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#959D90]/50 px-3 py-2 text-sm text-[#223030]"
                >
                  <option value={0.5}>0.5× ({t('portion.half', 'Half')})</option>
                  <option value={0.75}>0.75×</option>
                  <option value={1}>1× ({t('portion.same', 'Same as logged')})</option>
                  <option value={1.5}>1.5×</option>
                  <option value={2}>2× ({t('portion.double', 'Double')})</option>
                </select>
              </label>

              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-[#223030]">
                  {t('foodLog.photoOptional', 'Your photo (optional, EXIF stripped & compressed)')}
                </span>
                {editPhoto && (
                  <div className="flex items-center gap-3">
                    <img
                      src={editPhoto}
                      alt="Meal"
                      className="w-16 h-16 rounded-xl object-cover border border-[#959D90]/40"
                    />
                    <button
                      type="button"
                      onClick={() => setEditPhoto(undefined)}
                      className="text-xs font-bold text-rose-700 hover:underline cursor-pointer"
                    >
                      {t('common.remove', 'Remove')}
                    </button>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleEditPhotoSelect}
                  className="block w-full text-xs text-[#523D35] file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-[#EFEFE9] file:text-[#223030] file:font-bold"
                />
                {editPhotoProgress !== null && (
                  <p className="text-[11px] text-[#523D35]">{t('photo.compressing', 'Compressing photo...')} {editPhotoProgress}%</p>
                )}
                {editPhotoError && <p className="text-[11px] text-rose-700 font-semibold">{editPhotoError}</p>}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingMeal(null)}
                className="px-4 py-2 rounded-xl border border-[#959D90]/50 text-xs font-bold text-[#523D35] cursor-pointer"
              >
                {t('common.cancel', 'Cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#223030] text-[#EFEFE9] text-xs font-bold cursor-pointer hover:bg-[#523D35]"
              >
                {t('common.save', 'Save changes')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* FULL NUTRIENT DETAIL MODAL */}
      {selectedMealForDetail && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-[#959D90]/40">
            <div className="px-6 py-4 border-b border-[#959D90]/30 flex items-center justify-between bg-[#FAF8F3]">
              <div>
                <h3 className="text-base font-black text-[#223030]">
                  {stripMarketingWords(selectedMealForDetail.foodNames?.join(', ') || selectedMealForDetail.mealType)}
                </h3>
                <p className="text-xs text-[#523D35]">
                  {formatLocalizedLocalDate(getCanonicalLocalDate(selectedMealForDetail, timeZone), currentLanguageCode)} •{' '}
                  {selectedMealForDetail.timestamp
                    ? formatTimeInTimeZone(selectedMealForDetail.timestamp, timeZone, currentLanguageCode)
                    : selectedMealForDetail.time}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMealForDetail(null)}
                className="p-2 hover:bg-[#EFEFE9] rounded-full text-[#523D35] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto">
              <div>
                <h4 className="text-[11px] font-black uppercase tracking-wider text-[#523D35] mb-2">
                  {t('foodLog.foodsInMeal', 'Foods in this meal')}
                </h4>
                <div className="space-y-1.5">
                  {selectedMealForDetail.items?.map((item, idx) => (
                    <div key={idx} className="p-2.5 bg-[#FAF8F3] rounded-xl flex items-center justify-between text-xs font-semibold text-[#223030]">
                      <span>{stripMarketingWords(item.name)}</span>
                      <span className="text-[#523D35] font-bold">{item.quantity} {item.unit}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 border-b border-[#959D90]/25 pb-2">
                {(['macros', 'vitamins', 'minerals'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveNutrientTab(tab)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      activeNutrientTab === tab
                        ? 'bg-[#223030] text-[#EFEFE9]'
                        : 'text-[#523D35] hover:bg-[#EFEFE9]'
                    }`}
                  >
                    {tab === 'macros' ? t('nutrients.macros', 'Macronutrients') : tab === 'vitamins' ? t('nutrients.vitamins', 'Vitamins') : t('nutrients.minerals', 'Minerals')}
                  </button>
                ))}
              </div>

              {activeNutrientTab === 'macros' && (
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 bg-[#FAF8F3] rounded-xl flex justify-between"><span>{t('calories', 'Calories')}</span><b>{selectedMealForDetail.nutrients.calories} kcal</b></div>
                  <div className="p-3 bg-[#FAF8F3] rounded-xl flex justify-between"><span>{t('protein', 'Protein')}</span><b>{selectedMealForDetail.nutrients.protein} g</b></div>
                  <div className="p-3 bg-[#FAF8F3] rounded-xl flex justify-between"><span>{t('carbs', 'Carbs')}</span><b>{selectedMealForDetail.nutrients.carbohydrates} g</b></div>
                  <div className="p-3 bg-[#FAF8F3] rounded-xl flex justify-between"><span>{t('fibre', 'Fiber')}</span><b>{selectedMealForDetail.nutrients.fiber} g</b></div>
                  <div className="p-3 bg-[#FAF8F3] rounded-xl flex justify-between"><span>{t('nutrient.fat', 'Fat')}</span><b>{selectedMealForDetail.nutrients.fat} g</b></div>
                  <div className="p-3 bg-[#FAF8F3] rounded-xl flex justify-between"><span>Choline</span><b>{selectedMealForDetail.nutrients.choline || 0} mg</b></div>
                </div>
              )}

              {activeNutrientTab === 'vitamins' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  {[
                    { name: 'Vitamin A', val: selectedMealForDetail.nutrients.vitaminA, unit: 'mcg' },
                    { name: 'B1', val: selectedMealForDetail.nutrients.vitaminB1, unit: 'mg' },
                    { name: 'B2', val: selectedMealForDetail.nutrients.vitaminB2, unit: 'mg' },
                    { name: 'B3', val: selectedMealForDetail.nutrients.vitaminB3, unit: 'mg' },
                    { name: 'B6', val: selectedMealForDetail.nutrients.vitaminB6, unit: 'mg' },
                    { name: 'Folate (B9)', val: selectedMealForDetail.nutrients.vitaminB9, unit: 'mcg' },
                    { name: 'B12', val: selectedMealForDetail.nutrients.vitaminB12, unit: 'mcg' },
                    { name: 'Vitamin C', val: selectedMealForDetail.nutrients.vitaminC, unit: 'mg' },
                    { name: 'Vitamin D', val: selectedMealForDetail.nutrients.vitaminD, unit: 'mcg' }
                  ].map((v) => (
                    <div key={v.name} className="p-2.5 bg-[#FAF8F3] rounded-xl flex justify-between">
                      <span className="text-[#523D35]">{v.name}</span>
                      <b>{v.val || 0} {v.unit}</b>
                    </div>
                  ))}
                </div>
              )}

              {activeNutrientTab === 'minerals' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  {[
                    { name: 'Calcium', val: selectedMealForDetail.nutrients.calcium, unit: 'mg' },
                    { name: 'Iron', val: selectedMealForDetail.nutrients.iron, unit: 'mg' },
                    { name: 'Magnesium', val: selectedMealForDetail.nutrients.magnesium, unit: 'mg' },
                    { name: 'Potassium', val: selectedMealForDetail.nutrients.potassium, unit: 'mg' },
                    { name: 'Zinc', val: selectedMealForDetail.nutrients.zinc, unit: 'mg' },
                    { name: 'Phosphorus', val: selectedMealForDetail.nutrients.phosphorus, unit: 'mg' }
                  ].map((m) => (
                    <div key={m.name} className="p-2.5 bg-[#FAF8F3] rounded-xl flex justify-between">
                      <span className="text-[#523D35]">{m.name}</span>
                      <b>{m.val || 0} {m.unit}</b>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
