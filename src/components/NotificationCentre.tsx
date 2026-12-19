import React, { useState, useMemo } from 'react';
import {
  Bell,
  X,
  Scale,
  Droplets,
  Utensils,
  Pill,
  Calendar,
  Heart,
  FileBarChart2,
  CheckCheck,
  Moon,
  Info,
  Settings2
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useLanguage } from '../services/language_service';
import { usePregnancyStage } from '../hooks/usePregnancyStage';
import {
  notificationService,
  getEffectiveNotificationPreferences,
  generateSmartNotifications,
  isWithinQuietHours,
  NotificationPreferences,
  SmartNotificationItem
} from '../services/notification_service';
import { NavTabId } from './MainNavigation';

interface NotificationCentreProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateTab?: (tab: NavTabId) => void;
  readIds: string[];
  onMarkAllRead: (ids: string[]) => void;
}

export const NotificationCentre: React.FC<NotificationCentreProps> = ({
  isOpen,
  onClose,
  onNavigateTab,
  readIds,
  onMarkAllRead
}) => {
  const {
    userProfile,
    updateUserProfile,
    waterIntakeMl,
    trimesterRdaTargets,
    getSelectedDayNutrition,
    dailyMealCheckIns
  } = useAppContext();
  const { t } = useLanguage();
  const stage = usePregnancyStage();
  const [activeTab, setActiveTab] = useState<'alerts' | 'settings'>('alerts');
  const [permission, setPermission] = useState<NotificationPermission>(() =>
    notificationService.getPermission()
  );

  const prefs = useMemo(
    () => getEffectiveNotificationPreferences(userProfile),
    [userProfile]
  );

  const todayMeals = useMemo(() => {
    const summary = getSelectedDayNutrition();
    const list: { id: string; category: string; name: string }[] = [];
    Object.entries(summary.mealsByCategory || {}).forEach(([cat, meals]) => {
      (meals || []).forEach((m: any) => {
        list.push({ id: m.id, category: cat, name: m.name });
      });
    });
    return list;
  }, [getSelectedDayNutrition]);

  const notifications = useMemo(
    () =>
      generateSmartNotifications({
        profile: userProfile,
        stage,
        waterIntakeMl,
        targetWaterMl: trimesterRdaTargets.waterMl || 2500,
        todayMeals,
        dailyMealCheckIns,
        t
      }),
    [userProfile, stage, waterIntakeMl, trimesterRdaTargets.waterMl, todayMeals, dailyMealCheckIns, t]
  );

  const quietNow =
    prefs.quietHoursEnabled &&
    isWithinQuietHours(new Date(), prefs.quietHoursStart, prefs.quietHoursEnd);

  if (!isOpen) return null;

  const updatePrefs = (patch: Partial<NotificationPreferences>) => {
    updateUserProfile({
      ...userProfile,
      notificationPreferences: {
        ...prefs,
        ...patch
      }
    });
  };

  const handleRequestPermission = async () => {
    const res = await notificationService.requestPermission();
    setPermission(res);
  };

  const renderIcon = (category: SmartNotificationItem['category']) => {
    switch (category) {
      case 'weigh_in':
        return <Scale className="w-4 h-4 text-[#523D35]" />;
      case 'meal':
        return <Utensils className="w-4 h-4 text-[#523D35]" />;
      case 'water':
        return <Droplets className="w-4 h-4 text-teal-700" />;
      case 'supplement':
        return <Pill className="w-4 h-4 text-[#523D35]" />;
      case 'appointment':
        return <Calendar className="w-4 h-4 text-[#523D35]" />;
      case 'due_date':
        return <Heart className="w-4 h-4 text-rose-700" />;
      default:
        return <FileBarChart2 className="w-4 h-4 text-[#523D35]" />;
    }
  };

  const toggleRows: { key: keyof NotificationPreferences; label: string; desc: string }[] = [
    { key: 'weeklyWeighIn', label: 'Weekly weigh-in', desc: 'Default Sunday 8:00 AM IST' },
    { key: 'monthlySummary', label: 'Monthly summary', desc: 'Nutrition & weight trend recap' },
    { key: 'mealReminders', label: 'Meal window reminders', desc: 'When each meal slot opens' },
    { key: 'waterReminders', label: 'Water reminders', desc: 'Gentle hydration nudges' },
    { key: 'ironFolicAcidReminder', label: 'Iron & Folic Acid reminder', desc: 'Separate from calcium' },
    { key: 'calciumReminder', label: 'Calcium reminder', desc: '2+ hours apart from iron' },
    { key: 'appointmentReminder', label: 'Doctor visit & scan alerts', desc: 'Uses your saved visit date' },
    { key: 'dueDateCountdown', label: 'Due-date countdown', desc: 'Full-term & post-due reminders' }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-[#223030]/65 backdrop-blur-xs flex items-start justify-end p-0 sm:p-4">
      <div
        role="dialog"
        aria-label="Notification Centre"
        className="w-full sm:w-[420px] h-full sm:h-auto sm:max-h-[88vh] bg-[#EFEFE9] border border-[#959D90]/40 sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden text-[#223030]"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#223030] text-[#EFEFE9] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#523D35] border border-[#BBA58F]/40 flex items-center justify-center">
              <Bell className="w-4 h-4 text-[#BBA58F]" />
            </div>
            <div>
              <h2 className="text-sm font-black">{t('notif.title', 'Notification Centre')}</h2>
              <p className="text-[11px] text-[#E8D9CD]">
                {quietNow
                  ? t('notif.quietActive', 'Quiet hours active (non-urgent paused)')
                  : `${notifications.length} ${t('notif.remindersActive', 'reminders')}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-[#523D35]/60 hover:bg-[#523D35] text-[#EFEFE9] cursor-pointer"
            aria-label="Close Notification Centre"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-2 p-2.5 bg-white/80 border-b border-[#959D90]/30">
          <button
            type="button"
            onClick={() => setActiveTab('alerts')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
              activeTab === 'alerts'
                ? 'bg-[#223030] text-[#EFEFE9]'
                : 'text-[#523D35] hover:bg-[#E8D9CD]/60'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>{t('notif.tabAlerts', 'Reminders')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
              activeTab === 'settings'
                ? 'bg-[#223030] text-[#EFEFE9]'
                : 'text-[#523D35] hover:bg-[#E8D9CD]/60'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span>{t('notif.tabSettings', 'Preferences')}</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {activeTab === 'alerts' ? (
            <>
              {stage.isPregnancyEnded ? (
                <div className="p-4 rounded-2xl bg-white border border-[#959D90]/30 text-xs text-[#523D35]">
                  {t('stage.reminders_stopped', 'Pregnancy tracking is ended. Pregnancy reminders are stopped.')}
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-6 rounded-2xl bg-white border border-[#959D90]/30 text-center text-xs text-[#523D35]">
                  {t('notif.empty', 'You are all caught up for now.')}
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#523D35]">
                      {t('notif.activeList', "Today's Reminders")}
                    </span>
                    <button
                      type="button"
                      onClick={() => onMarkAllRead(notifications.map((n) => n.id))}
                      className="text-[11px] font-bold text-[#523D35] hover:text-[#223030] flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>{t('notif.markAllRead', 'Mark all read')}</span>
                    </button>
                  </div>

                  {notifications.map((item) => {
                    const isRead = readIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          if (item.navigateTab && onNavigateTab) {
                            onNavigateTab(item.navigateTab as NavTabId);
                            onClose();
                          }
                        }}
                        className={`p-3.5 rounded-2xl border transition ${
                          item.priority === 'urgent'
                            ? 'bg-rose-50 border-rose-300'
                            : item.priority === 'action'
                            ? 'bg-white border-[#BBA58F]'
                            : 'bg-white/85 border-[#959D90]/30'
                        } ${item.navigateTab ? 'cursor-pointer hover:border-[#223030]' : ''} ${
                          isRead ? 'opacity-75' : ''
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-[#E8D9CD] flex items-center justify-center shrink-0 mt-0.5">
                            {renderIcon(item.category)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-[#223030] truncate">
                                {item.title}
                              </span>
                              <span className="text-[10px] font-semibold text-[#523D35] shrink-0">
                                {item.timeLabel}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#523D35] mt-0.5 leading-relaxed">
                              {item.body}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
            </>
          ) : (
            <div className="space-y-3">
              {/* Browser permission */}
              <div className="p-3.5 rounded-2xl bg-white border border-[#959D90]/35 flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-extrabold text-[#223030] block">
                    {t('notif.browserAlerts', 'Browser notifications')}
                  </span>
                  <span className="text-[11px] text-[#523D35]">
                    Status: <strong className="capitalize">{permission}</strong>
                  </span>
                </div>
                {notificationService.isSupported() && permission !== 'granted' && (
                  <button
                    type="button"
                    onClick={handleRequestPermission}
                    className="px-3 py-1.5 rounded-xl bg-[#223030] hover:bg-[#523D35] text-[#EFEFE9] text-xs font-bold cursor-pointer"
                  >
                    {t('notif.enable', 'Enable')}
                  </button>
                )}
              </div>

              {/* Quiet hours */}
              <div className="p-3.5 rounded-2xl bg-white border border-[#959D90]/35 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Moon className="w-4 h-4 text-[#523D35]" />
                    <span className="text-xs font-extrabold text-[#223030]">
                      {t('notif.quietHours', 'Quiet hours (IST)')}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.quietHoursEnabled}
                    onChange={(e) => updatePrefs({ quietHoursEnabled: e.target.checked })}
                    className="w-4 h-4 accent-[#223030]"
                    aria-label="Toggle quiet hours"
                  />
                </div>
                {prefs.quietHoursEnabled && (
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <label className="text-[#523D35] font-semibold">
                      Start
                      <input
                        type="time"
                        value={prefs.quietHoursStart}
                        onChange={(e) => updatePrefs({ quietHoursStart: e.target.value })}
                        className="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-[#EFEFE9] border border-[#959D90]/40 text-[#223030] font-bold"
                      />
                    </label>
                    <label className="text-[#523D35] font-semibold">
                      End
                      <input
                        type="time"
                        value={prefs.quietHoursEnd}
                        onChange={(e) => updatePrefs({ quietHoursEnd: e.target.value })}
                        className="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-[#EFEFE9] border border-[#959D90]/40 text-[#223030] font-bold"
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* Per-type toggles */}
              <div className="bg-white rounded-2xl border border-[#959D90]/35 divide-y divide-[#959D90]/20">
                {toggleRows.map((row) => (
                  <label
                    key={row.key}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer"
                  >
                    <div>
                      <span className="text-xs font-bold text-[#223030] block">{row.label}</span>
                      <span className="text-[10px] text-[#523D35]">{row.desc}</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(prefs[row.key])}
                      onChange={(e) => updatePrefs({ [row.key]: e.target.checked } as Partial<NotificationPreferences>)}
                      className="w-4 h-4 accent-[#223030] shrink-0"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Honest Web Push Disclosure */}
          <div className="p-3 rounded-2xl bg-[#E8D9CD]/65 border border-[#BBA58F]/40 flex items-start gap-2 text-[10px] text-[#523D35] leading-relaxed">
            <Info className="w-3.5 h-3.5 text-[#523D35] shrink-0 mt-0.5" />
            <span>
              {t(
                'notif.disclosure',
                'Alerts work while this app is open in your browser. Background alerts when the app is completely closed require a push notification server and service worker, which are not enabled on this web preview.'
              )}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
