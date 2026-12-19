import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Maximize2, Download, Eye, Palette, Wand2, Crosshair } from 'lucide-react';
import { getCachedImageAsset } from '../utils/offlineStorage';

interface BlurRevealImageProps {
  src: string;
  alt?: string;
  className?: string;
  aspectRatioClass?: string;
  caption?: string;
  origin?: 'generated' | 'retrieved';
  onOpenZoom: (src: string) => void;
  onDownload: (src: string, filename?: string, format?: 'png' | 'jpg') => void;
  onRemix?: (src: string) => void;
  onOpenVisualFeedback?: (src: string) => void;
  isVisualFeedbackOpen?: boolean;
}

export const BlurRevealImage: React.FC<BlurRevealImageProps> = ({
  src,
  alt = 'Visual asset',
  className = '',
  aspectRatioClass = 'min-h-[16rem] max-h-[30rem]',
  caption,
  origin,
  onOpenZoom,
  onDownload,
  onRemix,
  onOpenVisualFeedback,
  isVisualFeedbackOpen = false,
}) => {
  const isRetrieved = origin === 'retrieved' || src.includes('/api/image-proxy');
  const filePrefix = isRetrieved ? 'inans-retrieved-photo' : 'inans-generated';
  const [imageSrc, setImageSrc] = useState(src);
  const [attemptedProxy, setAttemptedProxy] = useState(false);
  const [attemptedOfflineCache, setAttemptedOfflineCache] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);
  const [isUltraHd, setIsUltraHd] = useState(true);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setImageSrc(src);
    setAttemptedProxy(false);
    setAttemptedOfflineCache(false);
    setIsLoaded(false);
    setHasError(false);
    setIsRevealed(false);
  }, [src]);

  const handleLoadError = () => {
    if (!attemptedProxy && imageSrc.startsWith('http') && !imageSrc.includes('/api/image-proxy')) {
      setAttemptedProxy(true);
      setImageSrc(`/api/image-proxy?url=${encodeURIComponent(imageSrc)}`);
      return;
    }
    if (!attemptedOfflineCache && src) {
      setAttemptedOfflineCache(true);
      getCachedImageAsset(src)
        .then((cached) => {
          if (cached) {
            setImageSrc(cached);
          } else {
            setHasError(true);
          }
        })
        .catch(() => setHasError(true));
      return;
    }
    setHasError(true);
  };

  useEffect(() => {
    let isCancelled = false;
    let revealTimer: ReturnType<typeof setTimeout> | null = null;

    // Reset states when source changes
    setIsLoaded(false);
    setHasError(false);
    setIsRevealed(false);

    // Check if image is already cached/complete in DOM
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setIsLoaded(true);
      revealTimer = setTimeout(() => {
        if (!isCancelled) setIsRevealed(true);
      }, 120);
      return () => {
        isCancelled = true;
        if (revealTimer) clearTimeout(revealTimer);
      };
    }

    // Preload image in background to ensure instant trigger
    const preloadImg = new Image();
    preloadImg.referrerPolicy = 'no-referrer';
    preloadImg.onload = () => {
      if (isCancelled) return;
      setIsLoaded(true);
      revealTimer = setTimeout(() => {
        if (!isCancelled) setIsRevealed(true);
      }, 120);
    };
    preloadImg.onerror = () => {
      if (!isCancelled) {
        handleLoadError();
      }
    };
    preloadImg.src = imageSrc;

    return () => {
      isCancelled = true;
      if (revealTimer) clearTimeout(revealTimer);
      preloadImg.onload = null;
      preloadImg.onerror = null;
    };
  }, [imageSrc]);

  const handleImageLoad = () => {
    setIsLoaded(true);
    setTimeout(() => {
      setIsRevealed(true);
    }, 100);
  };

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-950 shadow-md transition-all duration-300 hover:shadow-xl cursor-pointer active:scale-[0.99] select-none ${className}`}
      onClick={() => onOpenZoom(imageSrc)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenZoom(imageSrc);
        }
      }}
    >
      {/* Background ambient container: shows the "creating inside" blurred atmosphere */}
      <div className="relative w-full overflow-hidden bg-stone-950 flex items-center justify-center">
        {/* Animated swirling light & color blobs creating the visual inside */}
        <div
          className={`absolute inset-0 overflow-hidden pointer-events-none transition-opacity duration-1000 ${
            isRevealed ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div className="absolute -top-1/4 -left-1/4 w-3/4 h-3/4 rounded-full bg-gradient-to-br from-orange-500/50 via-amber-400/40 to-transparent blur-3xl animate-pulse" />
          <div
            className="absolute -bottom-1/4 -right-1/4 w-3/4 h-3/4 rounded-full bg-gradient-to-tl from-rose-500/40 via-purple-500/30 to-transparent blur-3xl animate-pulse"
            style={{ animationDelay: '1.2s' }}
          />
          <div
            className="absolute top-1/3 left-1/3 w-1/2 h-1/2 rounded-full bg-gradient-to-r from-amber-300/30 via-orange-400/30 to-rose-400/20 blur-2xl animate-pulse"
            style={{ animationDelay: '0.6s' }}
          />
        </div>

        {/* The actual image with smooth blur-to-sharp progressive revealing filter */}
        <img
          ref={imgRef}
          src={imageSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          onLoad={handleImageLoad}
          onError={handleLoadError}
          style={{
            filter: isRevealed
              ? isUltraHd
                ? 'blur(0px) contrast(1.04) saturate(1.03) brightness(1.01)'
                : 'blur(0px)'
              : 'blur(26px) saturate(0.8)',
            transform: isRevealed ? 'scale(1) translateZ(0)' : 'scale(1.08) translateZ(0)',
            opacity: isRevealed ? 1 : 0.45,
            transition: 'filter 0.95s cubic-bezier(0.16, 1, 0.3, 1), transform 0.95s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.7s ease-out',
            imageRendering: '-webkit-optimize-contrast',
            willChange: 'filter, transform, opacity',
          }}
          className={`w-full object-cover transform-gpu ${aspectRatioClass}`}
          loading="eager"
          decoding="async"
        />

        {/* While creating/loading inside: blurred frosted overlay with spinner */}
        {!isRevealed && !hasError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 bg-stone-950/40 backdrop-blur-md pointer-events-none transition-opacity duration-700">
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-stone-900/90 backdrop-blur-md border border-white/20 shadow-xl text-white">
              <Sparkles
                className="w-4 h-4 text-amber-400 animate-spin"
                style={{ animationDuration: '3s' }}
              />
              <span className="text-xs font-semibold tracking-wide">
                {isRetrieved
                  ? isLoaded
                    ? 'Revealing real photograph...'
                    : 'Loading retrieved photograph...'
                  : isLoaded
                    ? 'Revealing crystal artwork...'
                    : 'Creating artwork inside...'}
              </span>
            </div>
            <span className="block mt-2.5 text-[11px] text-white/80 font-sans tracking-wide">
              {isRetrieved ? 'Preparing JPG / PNG raster preview...' : 'Blending light & sharp colors into focus ✨'}
            </span>
          </div>
        )}

        {/* Error Fallback */}
        {hasError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 bg-stone-900 text-stone-300">
            <Palette className="w-8 h-8 text-stone-500 mb-2" />
            <span className="block text-xs">Artwork could not be loaded</span>
          </div>
        )}

        {/* Interactive Overlay when ready and revealed */}
        {isRevealed && (
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/25 pointer-events-none flex flex-col justify-between p-3 transition-opacity duration-500">
            {/* Top row badges */}
            <div className="flex items-center justify-between pointer-events-auto">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsUltraHd(prev => !prev);
                }}
                className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-full border backdrop-blur-md transition-all shadow-md active:scale-95 ${
                  isUltraHd
                    ? 'bg-amber-500/90 border-amber-300 text-stone-950 font-bold'
                    : 'bg-stone-900/80 border-white/20 text-white/80'
                }`}
                title="Toggle Ultra HD Clarity Filter"
                type="button"
              >
                <Sparkles className="h-2.5 w-2.5" />
                <span>{isUltraHd ? 'HD Clean' : 'Standard'}</span>
              </button>

              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white bg-stone-950/80 backdrop-blur-md px-3 py-1 rounded-full border border-white/15 shadow-md group-hover:border-orange-500/50 transition-colors">
                <Maximize2 className="h-3 w-3 text-orange-400" />
                <span>Tap to view</span>
              </span>
            </div>

            {/* Bottom row caption & action controls */}
            <div className="flex items-end justify-between pointer-events-auto gap-2">
              <div className="flex items-center gap-1.5 truncate max-w-[65%]">
                <span className="text-[11px] font-medium text-white/95 bg-stone-900/85 px-2.5 py-1 rounded-lg backdrop-blur-md border border-white/10 truncate shadow-sm">
                  {caption || (isRetrieved ? 'Retrieved Photo • Raster PNG/JPG' : 'Generated by Inans • Raster PNG/JPG')}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {onOpenVisualFeedback && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenVisualFeedback(imageSrc);
                    }}
                    className={`p-2 rounded-lg backdrop-blur-xs transition-colors cursor-pointer active:scale-95 shadow-sm ${
                      isVisualFeedbackOpen
                        ? 'bg-orange-500 text-white'
                        : 'bg-white/20 hover:bg-white/30 text-white'
                    }`}
                    title="Highlight regions for Visual Feedback"
                    type="button"
                  >
                    <Crosshair className="h-4 w-4" />
                  </button>
                )}
                {onRemix && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemix(imageSrc);
                    }}
                    className="p-2 rounded-lg bg-amber-500/80 hover:bg-amber-500 text-stone-950 backdrop-blur-xs transition-colors cursor-pointer active:scale-95 shadow-sm font-bold"
                    title="Remix or vary with Ni"
                    type="button"
                  >
                    <Wand2 className="h-4 w-4" />
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenZoom(imageSrc);
                  }}
                  className="p-2 rounded-lg bg-white/20 hover:bg-white/30 text-white backdrop-blur-xs transition-colors cursor-pointer active:scale-95 shadow-sm"
                  title="Zoom full image"
                  type="button"
                >
                  <Eye className="h-4 w-4" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDownload(imageSrc, `${filePrefix}-${Date.now()}.png`, 'png');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-stone-900/85 hover:bg-stone-800 text-white text-[10px] font-bold tracking-wider backdrop-blur-xs border border-white/20 transition-colors cursor-pointer shadow-md active:scale-95"
                  title="Download as lossless PNG raster file"
                  type="button"
                >
                  PNG
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDownload(imageSrc, `${filePrefix}-${Date.now()}.jpg`, 'jpg');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-[10px] font-bold tracking-wider backdrop-blur-xs transition-colors cursor-pointer shadow-md active:scale-95 flex items-center gap-1"
                  title="Download as JPG raster file"
                  type="button"
                >
                  <Download className="h-3 w-3" />
                  <span>JPG</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Component shown while the AI is actively generating an image before URL is returned
export const ImageGeneratingCard: React.FC<{ prompt?: string }> = ({ prompt }) => {
  return (
    <div className="relative my-3 w-full max-w-md overflow-hidden rounded-2xl border border-orange-500/40 bg-stone-950 p-4 shadow-xl select-none">
      {/* Blurred swirling inner canvas simulating creation */}
      <div className="relative h-56 sm:h-64 w-full overflow-hidden rounded-xl bg-stone-900 flex flex-col items-center justify-center">
        {/* Animated glowing orbs swirling underneath frosted glass */}
        <div className="absolute -top-10 -left-10 w-44 h-44 rounded-full bg-orange-500/50 blur-3xl animate-pulse" />
        <div
          className="absolute -bottom-10 -right-10 w-44 h-44 rounded-full bg-amber-400/45 blur-3xl animate-pulse"
          style={{ animationDelay: '1s' }}
        />
        <div
          className="absolute top-1/4 right-1/4 w-36 h-36 rounded-full bg-rose-500/40 blur-2xl animate-pulse"
          style={{ animationDelay: '0.5s' }}
        />
        <div
          className="absolute bottom-1/4 left-1/4 w-36 h-36 rounded-full bg-purple-500/30 blur-2xl animate-pulse"
          style={{ animationDelay: '1.5s' }}
        />

        {/* Frosted glass center card */}
        <div className="relative z-10 flex flex-col items-center text-center px-4 py-3 rounded-2xl bg-black/55 backdrop-blur-md border border-white/15 max-w-[85%] shadow-2xl">
          <div className="relative mb-2 flex items-center justify-center">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-orange-600 to-amber-400 flex items-center justify-center text-white shadow-lg animate-pulse">
              <Palette className="w-5 h-5 text-white" />
            </div>
            <Sparkles
              className="absolute -top-1 -right-1 w-4 h-4 text-amber-300 animate-spin"
              style={{ animationDuration: '4s' }}
            />
          </div>

          <h4 className="text-xs sm:text-sm font-semibold text-white tracking-wide">
            Creating image inside...
          </h4>
          <p className="mt-1 text-[11px] text-stone-300 line-clamp-2">
            {prompt ? `"${prompt}"` : 'Inans is shaping sharp colors, light, and texture...'}
          </p>

          <div className="mt-3 w-full bg-stone-800/80 rounded-full h-1.5 overflow-hidden border border-white/10">
            <div className="bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 h-full rounded-full animate-pulse w-3/4" />
          </div>
        </div>
      </div>
    </div>
  );
};
