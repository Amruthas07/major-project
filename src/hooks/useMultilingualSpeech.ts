import { useState, useCallback, useEffect } from 'react';
import { voiceService } from '../services/voice_service';

export interface SpeakOptions {
  text: string;
  langCode: string; // e.g., 'kn-IN', 'hi-IN', 'en-IN', 'ta-IN', 'te-IN', 'ml-IN', etc.
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (errMessage: string) => void;
  speakerId?: string;
}

/**
 * Maps short language codes (e.g. 'kn', 'hi', 'ta', 'te', 'ml', 'en') to BCP 47 locales
 */
export const getLocale = (lang: string = 'en'): string => {
  const clean = (lang || 'en').toLowerCase().trim();
  const map: Record<string, string> = {
    kn: 'kn-IN',
    hi: 'hi-IN',
    ta: 'ta-IN',
    te: 'te-IN',
    ml: 'ml-IN',
    mr: 'mr-IN',
    bn: 'bn-IN',
    gu: 'gu-IN',
    pa: 'pa-IN',
    or: 'or-IN',
    ur: 'ur-IN',
    as: 'as-IN',
    en: 'en-IN'
  };
  return map[clean] || (clean.includes('-') ? clean : `${clean}-IN`);
};

/**
 * Returns human-readable label for locale
 */
export const getLanguageFriendlyName = (localeOrCode: string): string => {
  const code = (localeOrCode || 'en').split('-')[0].toLowerCase();
  const names: Record<string, string> = {
    kn: 'Kannada (ಕನ್ನಡ)',
    hi: 'Hindi (हिन्दी)',
    ta: 'Tamil (தமிழ்)',
    te: 'Telugu (తెలుగు)',
    ml: 'Malayalam (മലയാളം)',
    mr: 'Marathi (मराठी)',
    bn: 'Bengali (বাংলা)',
    gu: 'Gujarati (ગુજરાતી)',
    pa: 'Punjabi (ਪੰਜਾਬੀ)',
    or: 'Odia (ଓଡ଼ିଆ)',
    ur: 'Urdu (اردو)',
    as: 'Assamese (অসমীয়া)',
    en: 'English'
  };
  return names[code] || localeOrCode;
};

/**
 * Strips markdown symbols, asterisks, hashtags, and formatting characters
 * so that Text-to-Speech sounds clean, natural, and pleasant.
 */
export const cleanTextForSpeech = (rawText: string): string => {
  if (!rawText) return '';
  return rawText
    .replace(/[*_#`~>]/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/•|\u2022/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Event emitter for global speech toasts
 */
type SpeechToastListener = (msg: string | null) => void;
const speechToastListeners = new Set<SpeechToastListener>();

export const showSpeechToast = (message: string) => {
  speechToastListeners.forEach((fn) => fn(message));
};

export const subscribeSpeechToast = (listener: SpeechToastListener): (() => void) => {
  speechToastListeners.add(listener);
  return () => speechToastListeners.delete(listener);
};

/**
 * Centralized Multilingual Speech Hook
 * Strict language binding: never falls back to English when a regional language is selected.
 */
export const useMultilingualSpeech = () => {
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Synchronize with voiceService's active speaker status
  useEffect(() => {
    const unsub = voiceService.subscribeSpeaking((speaking, activeKey) => {
      if (!speaking) {
        setSpeakingId(null);
      } else if (activeKey) {
        setSpeakingId(activeKey);
      }
    });
    return () => unsub();
  }, []);

  // Ensure voices are loaded asynchronously (browser quirk)
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const loadVoices = () => {
        window.speechSynthesis.getVoices();
      };
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  const stopSpeech = useCallback(() => {
    voiceService.stopSpeaking();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  }, []);

  const speakText = useCallback(
    ({ text, langCode, onStart, onEnd, onError, speakerId }: SpeakOptions) => {
      const activeKey = speakerId || `speech-${Date.now()}`;

      if (typeof window === 'undefined') {
        onError?.('Text-to-speech is not supported.');
        return;
      }

      // Cancel any ongoing speech immediately to prevent overlap
      voiceService.stopSpeaking();
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }

      const cleaned = cleanTextForSpeech(text);
      if (!cleaned || cleaned.trim() === '') {
        const err = 'No text available to speak.';
        onError?.(err);
        return;
      }

      // If browser doesn't support SpeechSynthesis at all, stream through server TTS
      if (!('speechSynthesis' in window)) {
        setSpeakingId(activeKey);
        voiceService.speak(
          text,
          langCode,
          () => {
            setSpeakingId(null);
            onEnd?.();
          },
          () => {
            setSpeakingId(activeKey);
            onStart?.();
          },
          () => {
            setSpeakingId(null);
            onError?.('Voice synthesis encountered an error.');
          },
          activeKey
        );
        return;
      }

      // Ensure proper BCP 47 locale format
      const targetLocale = langCode.includes('-') ? langCode : getLocale(langCode);
      const primaryLang = targetLocale.split('-')[0].toLowerCase(); // e.g., 'kn' from 'kn-IN'

      // Format units naturally (kcal, mg, g, etc.) using voiceService
      const formatted = voiceService.formatSpokenUnits(cleaned, primaryLang);

      const utterance = new SpeechSynthesisUtterance(formatted);
      utterance.lang = targetLocale;
      utterance.rate = 0.92;
      utterance.pitch = 1.0;

      // Retrieve available voices and find the best match for the target locale
      const voices = window.speechSynthesis.getVoices();
      const cleanTarget = targetLocale.toLowerCase().replace('_', '-');

      // 1. Try exact match (e.g., 'kn-IN')
      // 2. Try prefix match (e.g., any voice starting with 'kn')
      let selectedVoice = voices.find(
        (v) =>
          v.lang.toLowerCase() === langCode.toLowerCase() ||
          v.lang.toLowerCase().replace('_', '-') === cleanTarget
      ) || voices.find(
        (v) =>
          v.lang.toLowerCase().startsWith(primaryLang) ||
          v.lang.toLowerCase().replace('_', '-').startsWith(primaryLang)
      );

      // 3. Fallback to voice name keywords (e.g., "Google ಕನ್ನಡ", "Microsoft Shruti - Kannada")
      if (!selectedVoice) {
        const nameKeywords: Record<string, string[]> = {
          kn: ['kannada', 'ಕನ್ನಡ', 'kn-in', 'kn_in'],
          hi: ['hindi', 'हिन्दी', 'हिंदी', 'hi-in', 'hi_in'],
          ta: ['tamil', 'தமிழ்', 'ta-in', 'ta_in'],
          te: ['telugu', 'తెలుగు', 'te-in', 'te_in'],
          ml: ['malayalam', 'മലയാളം', 'ml-in', 'ml_in'],
          mr: ['marathi', 'मराठी', 'mr-in', 'mr_in'],
          bn: ['bengali', 'বাংলা', 'bn-in', 'bn_in'],
          gu: ['gujarati', 'ગુજરાતી', 'gu-in', 'gu_in'],
          pa: ['punjabi', 'ਪੰਜਾਬੀ', 'pa-in', 'pa_in'],
          or: ['odia', 'oriya', 'ଓଡ଼ಿଆ', 'or-in', 'or_in'],
          ur: ['urdu', 'اردو', 'ur-in', 'ur_in'],
          as: ['assamese', 'অসমীয়া', 'as-in', 'as_in'],
          en: ['india', 'english', 'en-in', 'en_in']
        };
        const kws = nameKeywords[primaryLang] || [];
        selectedVoice = voices.find((v) =>
          kws.some(
            (kw) => v.name.toLowerCase().includes(kw) || v.lang.toLowerCase().includes(kw)
          )
        );
      }

      if (selectedVoice) {
        utterance.voice = selectedVoice;

        utterance.onstart = () => {
          setSpeakingId(activeKey);
          onStart?.();
        };

        utterance.onend = () => {
          setSpeakingId(null);
          onEnd?.();
        };

        utterance.onerror = (event) => {
          console.warn('SpeechSynthesis error event, falling back to server TTS:', event);
          // Fallback to server TTS seamlessly
          voiceService.speak(
            text,
            langCode,
            () => {
              setSpeakingId(null);
              onEnd?.();
            },
            () => {
              setSpeakingId(activeKey);
              onStart?.();
            },
            () => {
              setSpeakingId(null);
              onError?.('Voice synthesis encountered an error.');
            },
            activeKey
          );
        };

        try {
          window.speechSynthesis.speak(utterance);
        } catch (err) {
          console.warn('speechSynthesis.speak threw, falling back to server TTS:', err);
          voiceService.speak(
            text,
            langCode,
            () => {
              setSpeakingId(null);
              onEnd?.();
            },
            () => {
              setSpeakingId(activeKey);
              onStart?.();
            },
            () => {
              setSpeakingId(null);
              onError?.('Voice synthesis encountered an error.');
            },
            activeKey
          );
        }
      } else {
        // No local device voice found: Seamlessly stream via server-side multilingual TTS!
        setSpeakingId(activeKey);
        voiceService.speak(
          text,
          langCode,
          () => {
            setSpeakingId(null);
            onEnd?.();
          },
          () => {
            setSpeakingId(activeKey);
            onStart?.();
          },
          () => {
            setSpeakingId(null);
            onError?.('Voice synthesis encountered an error.');
          },
          activeKey
        );
      }
    },
    []
  );

  return { speakText, stopSpeech, speakingId, setSpeakingId };
};
