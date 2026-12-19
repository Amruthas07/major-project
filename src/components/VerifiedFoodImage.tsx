import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ImageOff, Loader2, ExternalLink, ShieldCheck } from 'lucide-react';
import { getVerifiedDishPhoto, FoodImageMetadata } from '../data/food_image_registry';
import { useLanguage } from '../services/language_service';

interface VerifiedFoodImageProps {
  src?: string | null;
  alt: string;
  dishName?: string;
  isVegetarian?: boolean;
  fallbackUrls?: string[];
  className?: string;
  containerClassName?: string;
  aspectRatio?: 'video' | 'square' | 'wide' | 'auto';
  showAttribution?: boolean;
  sourceLabel?: string;
  licenseLabel?: string;
  sourceUrl?: string;
  onLoadSuccess?: () => void;
}

const IMAGE_CACHE_STORAGE_KEY = 'pregnutri_image_status_cache_v1';
const IMAGE_LOAD_TIMEOUT_MS = 8000;

// In-memory cache backed by localStorage so repeated renders avoid hanging spinners
const imageStatusCache = new Map<string, 'ok' | 'fail'>();
let cacheHydrated = false;

function hydrateImageCache() {
  if (cacheHydrated || typeof window === 'undefined') return;
  cacheHydrated = true;
  try {
    const raw = window.localStorage.getItem(IMAGE_CACHE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, 'ok' | 'fail'>;
    Object.entries(parsed).forEach(([k, v]) => {
      if (v === 'ok' || v === 'fail') imageStatusCache.set(k, v);
    });
  } catch {
    // Ignore storage read issues
  }
}

function recordImageStatus(url: string, status: 'ok' | 'fail') {
  if (!url) return;
  imageStatusCache.set(url, status);
  if (typeof window === 'undefined') return;
  try {
    const entries = Array.from(imageStatusCache.entries()).slice(-300);
    window.localStorage.setItem(IMAGE_CACHE_STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore quota errors
  }
}

export const VerifiedFoodImage: React.FC<VerifiedFoodImageProps> = ({
  src,
  alt,
  dishName,
  isVegetarian,
  fallbackUrls = [],
  className = 'w-full h-full object-cover',
  containerClassName = '',
  aspectRatio = 'video',
  showAttribution = false,
  sourceLabel,
  licenseLabel,
  sourceUrl,
  onLoadSuccess
}) => {
  const { t, tFood } = useLanguage();
  hydrateImageCache();

  // Only exact matching verified dish metadata — never cross-dish substitution
  const verifiedMetadata: FoodImageMetadata | null = useMemo(() => {
    return getVerifiedDishPhoto(dishName || alt, isVegetarian);
  }, [dishName, alt, isVegetarian]);

  // Build candidate URLs strictly for THIS dish (no generic Unsplash or unrelated fallbacks)
  const candidateUrls = useMemo(() => {
    const list: string[] = [];

    const addUrl = (url?: string | null) => {
      if (url && typeof url === 'string') {
        const trimmed = url.trim();
        if (trimmed.length > 0 && !list.includes(trimmed)) {
          list.push(trimmed);
        }
      }
    };

    if (verifiedMetadata?.primaryUrl) {
      addUrl(verifiedMetadata.primaryUrl);
    }

    addUrl(src);

    if (verifiedMetadata?.fallbacks && verifiedMetadata.fallbacks.length > 0) {
      verifiedMetadata.fallbacks.forEach((fb) => addUrl(fb));
    }

    if (fallbackUrls && fallbackUrls.length > 0) {
      fallbackUrls.forEach((u) => addUrl(u));
    }

    // Generate proxy mirrors only for the exact same Wikimedia file URL
    const currentList = [...list];
    currentList.forEach((u) => {
      if (u.includes('upload.wikimedia.org')) {
        const pathPart = u.replace(/^https?:\/\/upload\.wikimedia\.org\//, '');
        addUrl(`https://wsrv.nl/?url=upload.wikimedia.org/${pathPart}&w=800&fit=cover&q=85`);
        addUrl(`https://images.weserv.nl/?url=upload.wikimedia.org/${pathPart}&w=800`);
      }
    });

    // Skip URLs already known to have failed
    return list.filter((u) => imageStatusCache.get(u) !== 'fail');
  }, [src, fallbackUrls, verifiedMetadata]);

  const candidateSignature = candidateUrls.join('|');
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(candidateUrls.length > 0);
  const [hasError, setHasError] = useState<boolean>(candidateUrls.length === 0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(() => {
    clearTimer();
    setCurrentIndex(0);
    if (candidateUrls.length === 0) {
      setIsLoading(false);
      setHasError(true);
    } else {
      const firstStatus = imageStatusCache.get(candidateUrls[0]);
      setIsLoading(firstStatus !== 'ok');
      setHasError(false);
    }
    return clearTimer;
  }, [candidateSignature]);

  const currentUrl = candidateUrls[currentIndex];

  // Enforce strict 8-second timeout per candidate image URL
  useEffect(() => {
    clearTimer();
    if (!currentUrl || hasError || !isLoading) return;

    timeoutRef.current = setTimeout(() => {
      recordImageStatus(currentUrl, 'fail');
      if (currentIndex + 1 < candidateUrls.length) {
        setCurrentIndex((prev) => prev + 1);
      } else {
        setIsLoading(false);
        setHasError(true);
      }
    }, IMAGE_LOAD_TIMEOUT_MS);

    return clearTimer;
  }, [currentUrl, currentIndex, candidateUrls.length, hasError, isLoading]);

  const handleImageLoad = () => {
    clearTimer();
    if (currentUrl) recordImageStatus(currentUrl, 'ok');
    setIsLoading(false);
    setHasError(false);
    if (onLoadSuccess) onLoadSuccess();
  };

  const handleImageError = () => {
    clearTimer();
    if (currentUrl) recordImageStatus(currentUrl, 'fail');
    if (currentIndex + 1 < candidateUrls.length) {
      setCurrentIndex((prev) => prev + 1);
      setIsLoading(true);
    } else {
      setIsLoading(false);
      setHasError(true);
    }
  };

  const aspectClass =
    aspectRatio === 'video'
      ? 'aspect-video'
      : aspectRatio === 'square'
      ? 'aspect-square'
      : aspectRatio === 'wide'
      ? 'aspect-21/9'
      : '';

  const displaySource = verifiedMetadata?.imageSource || sourceLabel;
  const displayLicense = verifiedMetadata?.imageLicense || licenseLabel;
  const displayArchive = verifiedMetadata?.archiveUrl || sourceUrl;
  const localizedDishName = tFood(dishName || alt || '').primary || dishName || alt;

  return (
    <div className={`relative w-full overflow-hidden bg-[#EFEFE9] select-none ${aspectClass} ${containerClassName}`}>
      {/* 1. LOADING INDICATOR (capped at 8000ms) */}
      {isLoading && !hasError && currentUrl && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#EFEFE9]/95 text-[#523D35] p-4 text-center space-y-2">
          <Loader2 className="w-6 h-6 text-[#523D35] animate-spin" />
          <span className="text-[11px] font-bold text-[#523D35] tracking-wide">
            {t('image.loadingDish', 'Loading verified dish photograph...')}
          </span>
        </div>
      )}

      {/* 2. CLEAN TEXT-ONLY FALLBACK (no broken-image box, no icon, never another dish's image) */}
      {(hasError || !currentUrl) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center bg-[#F4F1EA] text-[#223030] space-y-1 select-none border-b border-[#959D90]/20">
          <p className="text-sm font-bold text-[#223030] line-clamp-2 max-w-[220px] leading-snug">
            {localizedDishName}
          </p>
          <span className="text-[10px] font-medium text-[#523D35]/80">
            {t('image.noVerifiedPhoto', 'Photo not yet verified')}
          </span>
        </div>
      )}

      {/* 3. VERIFIED DISH PHOTOGRAPH */}
      {currentUrl && !hasError && (
        <img
          src={currentUrl}
          alt={localizedDishName}
          className={`${className} transition-opacity duration-300 ${isLoading ? 'opacity-0' : 'opacity-100'}`}
          onLoad={handleImageLoad}
          onError={handleImageError}
          referrerPolicy="no-referrer"
          loading="lazy"
        />
      )}

      {/* 4. VERIFIED ATTRIBUTION BAR */}
      {showAttribution && !hasError && !isLoading && (displaySource || displayLicense) && (
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/85 via-black/50 to-transparent p-3 pt-6 flex items-center justify-between text-[10px] text-white/95 z-10">
          <div className="flex items-center gap-1.5 truncate pr-2">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate font-semibold">{displaySource}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {displayLicense && (
              <span className="px-1.5 py-0.5 bg-white/20 backdrop-blur-xs rounded text-[9px] font-mono font-bold text-amber-300">
                {displayLicense}
              </span>
            )}
            {displayArchive && displayArchive.startsWith('http') && (
              <a
                href={displayArchive}
                target="_blank"
                rel="noreferrer noopener"
                className="text-white hover:text-amber-300 inline-flex items-center gap-0.5 font-bold underline cursor-pointer"
              >
                <span>{t('common.archive', 'Archive')}</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
