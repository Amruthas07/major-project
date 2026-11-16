import React, { useState } from 'react';
import { Clock, X, Save, Check, Bell } from 'lucide-react';
import { UserMealSchedule, MealSlotType } from '../../types';
import { useLanguage } from '../../services/language_service';
import { MEAL_LABEL_KEYS } from '../../services/notificationService';

interface MealScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSchedule: UserMealSchedule['schedule'];
  onSaveSchedule: (schedule: UserMealSchedule['schedule']) => void;
}

export const MealScheduleModal: React.FC<MealScheduleModalProps> = ({
  isOpen,
  onClose,
  currentSchedule,
  onSaveSchedule
}) => {
  const { t } = useLanguage();
  const [formSchedule, setFormSchedule] = useState<UserMealSchedule['schedule']>(currentSchedule);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleTimeChange = (slot: keyof UserMealSchedule['schedule'], timeVal: string) => {
    setFormSchedule((prev) => ({
      ...prev,
      [slot]: {
        ...prev[slot],
        time: timeVal
      }
    }));
  };

  const handleToggleSlot = (slot: keyof UserMealSchedule['schedule']) => {
    setFormSchedule((prev) => ({
      ...prev,
      [slot]: {
        ...prev[slot],
        enabled: !prev[slot].enabled
      }
    }));
  };

  const handleSave = () => {
    onSaveSchedule(formSchedule);
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 700);
  };

  const slots: (keyof UserMealSchedule['schedule'])[] = [
    'breakfast',
    'midMorningSnack',
    'lunch',
    'eveningSnack',
    'dinner'
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-[#FFFFFF] border border-[#BBA58F]/50 rounded-3xl max-w-md w-full shadow-2xl overflow-hidden text-[#223030]">
        <div className="bg-[#223030] text-[#EFEFE9] px-5 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Clock className="w-5 h-5 text-[#BBA58F]" />
            <div>
              <h3 className="font-bold text-sm sm:text-base">Custom Meal Reminder Schedule</h3>
              <p className="text-[11px] text-[#BBA58F]">Set your preferred meal times for automatic smart alerts</p>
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

        <div className="p-5 space-y-3.5">
          <p className="text-xs text-[#523D35] leading-relaxed">
            PregNutri AI will remind you 15 minutes past your scheduled meal time if you haven't uploaded your meal photo or marked it as eaten.
          </p>

          <div className="space-y-2.5">
            {slots.map((slot) => {
              const info = MEAL_LABEL_KEYS[slot as MealSlotType] || { fallback: slot, icon: '🍽️' };
              const item = formSchedule[slot];

              return (
                <div
                  key={slot}
                  className="p-3 rounded-2xl bg-[#FAF8F5] border border-[#BBA58F]/30 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">{info.icon}</span>
                    <div>
                      <span className="font-bold text-xs text-[#223030] block">{info.fallback}</span>
                      <span className="text-[10px] text-[#959D90]">
                        {item.enabled ? 'Reminders Active' : 'Reminders Disabled'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={item.time}
                      disabled={!item.enabled}
                      onChange={(e) => handleTimeChange(slot, e.target.value)}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-black ${
                        item.enabled
                          ? 'border-[#959D90]/50 bg-white text-[#223030] focus:border-[#223030]'
                          : 'border-transparent bg-gray-100 text-gray-400 cursor-not-allowed'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => handleToggleSlot(slot)}
                      className={`w-8 h-8 rounded-xl flex items-center justify-center transition cursor-pointer ${
                        item.enabled
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-gray-100 text-gray-400 border border-gray-200'
                      }`}
                      title={item.enabled ? 'Disable reminders for this meal' : 'Enable reminders'}
                    >
                      <Bell className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#BBA58F]/30">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-[#523D35] hover:bg-[#EFEFE9] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2.5 rounded-xl bg-[#223030] hover:bg-[#523D35] text-white text-xs font-black shadow-md transition flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              {saveSuccess ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Saved!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 text-[#BBA58F]" />
                  <span>Save Schedule</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
