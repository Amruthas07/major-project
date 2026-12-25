import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import { getVerifiedPhotoByFoodId, VerifiedFoodPhotoEntry } from '../data/verified_food_photos_by_id';
import { useLanguage } from '../services/language_service';

interface VerifiedFoodImageProps {
  foodId?: string;
  src?: string | null;
  alt: string;
  dishName?: string;
  regionalName?: string;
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

const IMAGE_CACHE_STORAGE_KEY = 'pregnutri_image_status_cache_v3';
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
  foodId,
  src,
  alt,
  dishName,
  regionalName,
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

  // Strictly match verified photo metadata by exact food.id (never by name substring, index, or category)
  const verifiedEntry: VerifiedFoodPhotoEntry | null = useMemo(() => {
    return getVerifiedPhotoByFoodId(foodId);
  }, [foodId]);

  // Always check local public/images/foods/<food_id>.webp first, then verified local path or local src. Never use external URLs.
  const candidateUrls = useMemo(() => {
    const list: string[] = [];
    const addLocalUrl = (url?: string | null) => {
      if (url && typeof url === 'string') {
        const trimmed = url.trim();
        if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !list.includes(trimmed)) {
          list.push(trimmed);
        }
      }
    };

    if (foodId && foodId.trim().length > 0) {
      addLocalUrl(`/images/foods/${foodId.trim()}.webp`);
    }
    if (verifiedEntry?.imagePath) {
      addLocalUrl(verifiedEntry.imagePath);
    }
    if (src && typeof src === 'string') {
      addLocalUrl(src);
    }

    return list;
  }, [foodId, verifiedEntry, src]);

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

  const displaySource = verifiedEntry ? `${verifiedEntry.sourceName} — ${verifiedEntry.author}` : sourceLabel;
  const displayLicense = verifiedEntry?.license || licenseLabel;
  const displayArchive = verifiedEntry?.sourceUrl || sourceUrl;
  const localizedDishName = tFood(dishName || alt || '').primary || dishName || alt;
  const cleanRegional =
    regionalName &&
    regionalName.trim().length > 0 &&
    !/traditional recipe$/i.test(regionalName.trim()) &&
    regionalName.trim().toLowerCase() !== localizedDishName.trim().toLowerCase()
      ? regionalName.trim()
      : '';

  return (
    <div className={`relative w-full overflow-hidden bg-[#F4F1EA] select-none ${aspectClass} ${containerClassName}`}>
      {/* 1. CLEAN TEXT-ONLY CARD (always shown cleanly underneath; no grey box, no spinner, no broken-image icon) */}
      <div className="absolute inset-0 flex flex-col items-center justify-center px-5 py-6 text-center bg-gradient-to-br from-[#F7F3EB] to-[#EAE2D6] text-[#223030] space-y-1.5 select-none border-b border-[#959D90]/25">
        <p className="text-base font-extrabold text-[#1E2B26] line-clamp-2 max-w-[260px] leading-snug">
          {localizedDishName}
        </p>
        {cleanRegional && (
          <p className="text-sm font-semibold text-[#523D35] line-clamp-1 max-w-[260px]">
            {cleanRegional}
          </p>
        )}
      </div>

      {/* 2. LOCAL DISH PHOTOGRAPH (overlays cleanly once loaded) */}
      {currentUrl && !hasError && (
        <img
          src={currentUrl}
          alt={localizedDishName}
          className={`relative z-[1] ${className} transition-opacity duration-300 ${isLoading ? 'opacity-0' : 'opacity-100'}`}
          onLoad={handleImageLoad}
          onError={handleImageError}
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
