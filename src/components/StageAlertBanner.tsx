import React, { useState } from 'react';
import { AlertTriangle, Calendar, Baby, Sparkles, CheckCircle2, X, ArrowRight } from 'lucide-react';
import { usePregnancyStage } from '../hooks/usePregnancyStage';
import { useAppContext } from '../context/AppContext';
import { useLanguage } from '../services/language_service';
import { getTodayLocalIsoDate } from '../utils/pregnancy_stage';

interface StageAlertBannerProps {
  compact?: boolean;
  onOpenProfileModal?: () => void;
}

export const StageAlertBanner: React.FC<StageAlertBannerProps> = ({
  compact = false,
  onOpenProfileModal
}) => {
  const stage = usePregnancyStage();
  const { setIsProfileModalOpen } = useAppContext();
  const { t } = useLanguage();

  const [showEndModal, setShowEndModal] = useState(false);
  const [endMode, setEndMode] = useState<'delivered' | 'ended'>('delivered');
  const [deliveryDateInput, setDeliveryDateInput] = useState<string>(getTodayLocalIsoDate());

  const openProfile = () => {
    if (onOpenProfileModal) {
      onOpenProfileModal();
    } else {
      setIsProfileModalOpen(true);
    }
  };

  const handleConfirmEndTracking = (e: React.FormEvent) => {
    e.preventDefault();
    stage.recordDeliveryOrEndTracking({
      status: endMode,
      deliveryDate: endMode === 'delivered' ? deliveryDateInput : undefined
    });
    setShowEndModal(false);
  };

  // 1. Delivered / Ended State
  if (stage.isPregnancyEnded) {
    return (
      <div className="bg-[#EFEFE9] border border-[#BBA58F]/50 rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#223030]/10 text-[#223030] flex items-center justify-center shrink-0">
              <Baby className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#8C705F]">
                {stage.pregnancyStatus === 'delivered'
                  ? t('stage.delivered_badge') || 'Delivery Recorded'
                  : t('stage.ended_badge') || 'Pregnancy Tracking Ended'}
              </p>
              <h3 className="text-sm sm:text-base font-bold text-[#223030] mt-0.5">
                {stage.pregnancyStatus === 'delivered'
                  ? (stage.deliveryDate
                      ? `${t('stage.delivered_on') || 'Baby delivered on'} ${stage.deliveryDate}.`
                      : t('stage.delivered_summary') || 'Congratulations! Delivery has been recorded.')
                  : t('stage.ended_summary') || 'Pregnancy tracking is currently paused.'}
              </h3>
              <p className="text-xs text-[#523D35] mt-1">
                {t('stage.reminders_stopped') ||
                  'All pregnancy-specific water, meal, and prenatal appointment reminders are now stopped.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openProfile}
            className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#223030] text-white text-xs font-bold hover:bg-[#1a2626] transition-colors cursor-pointer"
          >
            {t('stage.update_profile_btn') || 'Update Tracking Status'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  // 2. Missing Date State (no LMP or due date — never assume a default week)
  if (stage.needsDateInput) {
    return (
      <div className="bg-[#FFF9F2] border border-[#BBA58F]/60 rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#957054]/15 text-[#957054] flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#957054]">
                {t('stage.missing_badge') || 'Pregnancy Stage Needed'}
              </p>
              <h3 className="text-sm sm:text-base font-bold text-[#223030] mt-0.5">
                {t('stage.missing_title') ||
                  'Add your Last Menstrual Period (LMP) or Due Date to calculate your pregnancy week'}
              </h3>
              {!compact && (
                <p className="text-xs text-[#523D35] mt-1">
                  {t('stage.missing_desc') ||
                    'PregNutri AI never guesses your pregnancy week. Enter your LMP, original due date, or doctor-revised due date to unlock exact trimester nutrition targets and meal plans.'}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={openProfile}
            className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#223030] text-white text-xs font-bold hover:bg-[#1a2626] transition-colors cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" />
            {t('stage.enter_dates_btn') || 'Enter LMP / Due Date'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* 3. Past-Due (40w 1d–40w 6d calm) & Urgent Post-Term (>= 41w 0d) */}
      {(stage.isPastDue || stage.isUrgentPostTerm) && (
        <div
          className={`rounded-2xl p-4 sm:p-5 shadow-xs border ${
            stage.isUrgentPostTerm
              ? 'bg-rose-50 border-rose-300'
              : 'bg-[#FBF6EE] border-[#BBA58F]/70'
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  stage.isUrgentPostTerm
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-[#E8D9CD] text-[#523D35]'
                }`}
              >
                {stage.isUrgentPostTerm ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <Calendar className="w-5 h-5" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-xs font-extrabold uppercase tracking-wider ${
                      stage.isUrgentPostTerm ? 'text-rose-900' : 'text-[#523D35]'
                    }`}
                  >
                    {stage.isUrgentPostTerm
                      ? t('stage.post_term_urgent_badge', 'Please contact your doctor/hospital today')
                      : t('stage.past_due_calm_badge', 'Past Due Date')}
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      stage.isUrgentPostTerm ? 'text-rose-800' : 'text-[#523D35]/80'
                    }`}
                  >
                    • {stage.gestationalAgeShort} ({stage.overdueDays}{' '}
                    {stage.overdueDays === 1 ? t('common.daySingular', 'day') : t('common.dayPlural', 'days')} {t('stage.past_due', 'past due date')})
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-[#223030] mt-1">
                  {stage.isUrgentPostTerm
                    ? t('stage.post_term_urgent_title', 'Please contact your doctor/hospital today for a check-up.')
                    : `${stage.overdueDays} ${stage.overdueDays === 1 ? t('common.daySingular', 'day') : t('common.dayPlural', 'days')} ${t('stage.past_due', 'past due date')} – ${t('stage.pastDueStayInTouch', 'stay in touch with your doctor.')}`}
                </h3>
                <p className="text-xs text-[#523D35] mt-1">
                  {stage.isUrgentPostTerm
                    ? t('stage.post_term_urgent_desc', 'From 41 weeks onward, doctors routinely check baby movements and fluid levels. If your baby has arrived, record your delivery below.')
                    : t('stage.past_due_calm_desc', 'Many healthy babies arrive a few days after their estimated due date. Keep watching baby movements and check in with your doctor, or record your delivery if baby has arrived.')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setEndMode('delivered');
                  setShowEndModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#223030] text-white text-xs font-bold hover:bg-[#1a2626] transition-colors cursor-pointer"
              >
                <Baby className="w-3.5 h-3.5" />
                {t('stage.record_delivery_btn', 'Record Delivery')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEndMode('ended');
                  setShowEndModal(true);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border text-xs font-bold transition-colors cursor-pointer ${
                  stage.isUrgentPostTerm
                    ? 'border-rose-300 text-rose-900 hover:bg-rose-100/60'
                    : 'border-[#BBA58F] text-[#523D35] hover:bg-[#E8D9CD]/60'
                }`}
              >
                {t('stage.end_tracking_btn', 'End Tracking')}
              </button>
            </div>
          </div>

          {showEndModal && (
            <form
              onSubmit={handleConfirmEndTracking}
              className="mt-4 pt-4 border-t border-amber-200 flex flex-col sm:flex-row sm:items-end justify-between gap-3"
            >
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900 mb-1">
                    {t('stage.tracking_action') || 'Tracking Update'}
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEndMode('delivered')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                        endMode === 'delivered'
                          ? 'bg-[#223030] text-white border-[#223030]'
                          : 'bg-white text-[#223030] border-[#BBA58F]/50'
                      }`}
                    >
                      {t('stage.baby_delivered') || 'Baby Delivered'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEndMode('ended')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                        endMode === 'ended'
                          ? 'bg-[#223030] text-white border-[#223030]'
                          : 'bg-white text-[#223030] border-[#BBA58F]/50'
                      }`}
                    >
                      {t('stage.stop_pregnancy_tracking') || 'End Pregnancy Tracking'}
                    </button>
                  </div>
                </div>

                {endMode === 'delivered' && (
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900 mb-1">
                      {t('stage.delivery_date') || 'Delivery Date'}
                    </label>
                    <input
                      type="date"
                      value={deliveryDateInput}
                      max={getTodayLocalIsoDate()}
                      onChange={(e) => setDeliveryDateInput(e.target.value)}
                      required
                      className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs font-semibold text-[#223030]"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#223030] text-white text-xs font-bold hover:bg-[#1a2626] cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {t('stage.confirm_stop_reminders') || 'Confirm & Stop Reminders'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowEndModal(false)}
                  className="px-3 py-2 rounded-lg text-xs font-bold text-[#523D35] hover:bg-amber-100 cursor-pointer"
                >
                  {t('common.cancel') || 'Cancel'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* 4. New Trimester Transition Notice */}
      {stage.trimesterTransitionNotice && (
        <div className="bg-[#EFEFE9] border border-[#223030]/20 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#223030] text-[#EFEFE9] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C705F]">
                  {t('stage.trimester_updated') || 'New Trimester Nutrition Update'}
                </p>
                <h4 className="text-sm sm:text-base font-bold text-[#223030] mt-0.5">
                  {t('stage.welcome_to') || 'Welcome to'} {stage.trimesterTransitionNotice.toTrimester} (
                  {t('hero.week') || 'Week'} {stage.week})
                </h4>
                <p className="text-xs text-[#523D35] mt-1">
                  {t('stage.targets_adjusted_desc') ||
                    'Your upcoming meal plan and ICMR-NIN 2020 daily nutrition targets have automatically updated (your past logged meals remain unchanged):'}
                </p>
                <ul className="mt-2 space-y-1 text-xs text-[#223030]">
                  {stage.trimesterTransitionNotice.changes.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#957054] font-bold">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <button
              type="button"
              onClick={stage.dismissTrimesterNotice}
              aria-label="Dismiss trimester update notice"
              className="p-1.5 rounded-lg text-[#523D35] hover:bg-[#E8D9CD] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
