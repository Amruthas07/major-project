import React, { useState, useEffect } from 'react';
import { VolumeX, X } from 'lucide-react';
import { subscribeSpeechToast } from '../hooks/useMultilingualSpeech';
import { useLanguage } from '../services/language_service';

export const SpeechToastNotice: React.FC = () => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const { t } = useLanguage();

  useEffect(() => {
    const unsub = subscribeSpeechToast((msg) => {
      setToastMessage(msg);
      if (msg) {
        const timer = setTimeout(() => {
          setToastMessage(null);
        }, 5000);
        return () => clearTimeout(timer);
      }
    });
    return () => unsub();
  }, []);

  if (!toastMessage) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed bottom-6 right-6 z-50 max-w-sm sm:max-w-md bg-[#223030] text-[#EFEFE9] border-2 border-[#BBA58F] rounded-2xl p-4 shadow-2xl flex items-start gap-3 animate-in fade-in slide-in-from-bottom-4 duration-200"
    >
      <div className="w-8 h-8 rounded-xl bg-[#523D35] flex items-center justify-center shrink-0 text-[#BBA58F] shadow-xs">
        <VolumeX className="w-4 h-4 text-amber-300" />
      </div>
      <div className="flex-1 min-w-0 text-xs">
        <p className="font-extrabold text-white text-xs tracking-wide mb-0.5">
          {t('voice.noticeTitle', 'Voice Synthesis Notice')}
        </p>
        <p className="text-[#E8D9CD] leading-relaxed text-[11px]">
          {toastMessage}
        </p>
      </div>
      <button
        type="button"
        onClick={() => setToastMessage(null)}
        className="text-[#959D90] hover:text-white p-1 rounded-lg hover:bg-white/10 transition cursor-pointer shrink-0"
        title="Dismiss notice"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
