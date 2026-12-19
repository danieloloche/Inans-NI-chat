import React, { useState, useRef, useId } from 'react';
import {
  Crosshair,
  Send,
  Trash2,
  Undo2,
  X,
  Check,
  Pencil,
  Contrast,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Clock
} from 'lucide-react';
import {
  VisualFeedbackPayload,
  VisualFeedbackRegion,
  VisualFeedbackStatusState
} from '../types';

export interface VisualFeedbackImageOption {
  url: string;
  title?: string;
  origin?: 'generated' | 'retrieved';
}

interface VisualFeedbackPanelProps {
  images: VisualFeedbackImageOption[];
  initialImageUrl?: string;
  originalSubject?: string;
  isSubmitting?: boolean;
  correctionStatus?: VisualFeedbackStatusState | null;
  onClose: () => void;
  onSubmitFeedback: (correctivePrompt: string, payload: VisualFeedbackPayload) => void;
}

type SelectionToolMode = 'tap' | 'draw';

const QUICK_ISSUES = [
  'Wrong object',
  'Wrong color',
  'Distorted detail',
  'Remove element',
  'Wrong pose or position',
  'Blurry texture'
] as const;

const HIGHLIGHT_SIZES = [
  { label: 'Tight', pct: 11 },
  { label: 'Medium', pct: 17 },
  { label: 'Wide', pct: 24 }
] as const;

function computeSpatialZone(xPct: number, yPct: number): string {
  const row = yPct < 33.3 ? 'top' : yPct > 66.7 ? 'bottom' : 'middle';
  const col = xPct < 33.3 ? 'left' : xPct > 66.7 ? 'right' : 'center';
  if (row === 'middle' && col === 'center') return 'center';
  return `${row}-${col}`;
}

function formatZoneLabel(zone: string): string {
  return zone
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('-');
}

function simplifyStrokePoints(
  points: Array<{ xPct: number; yPct: number }>,
  maxPoints = 50
): Array<{ xPct: number; yPct: number }> {
  if (points.length <= maxPoints) {
    return points.map((p) => ({
      xPct: Number(p.xPct.toFixed(1)),
      yPct: Number(p.yPct.toFixed(1))
    }));
  }
  const step = (points.length - 1) / (maxPoints - 1);
  const sampled: Array<{ xPct: number; yPct: number }> = [];
  for (let i = 0; i < maxPoints; i++) {
    const idx = Math.min(points.length - 1, Math.round(i * step));
    const pt = points[idx];
    sampled.push({
      xPct: Number(pt.xPct.toFixed(1)),
      yPct: Number(pt.yPct.toFixed(1))
    });
  }
  return sampled;
}

export const VisualFeedbackPanel: React.FC<VisualFeedbackPanelProps> = ({
  images,
  initialImageUrl,
  originalSubject,
  isSubmitting = false,
  correctionStatus = null,
  onClose,
  onSubmitFeedback
}) => {
  const reactId = useId().replace(/:/g, '');
  const clipPathId = `vf-contrast-clip-${reactId}`;

  const [selectedImageUrl, setSelectedImageUrl] = useState<string>(
    initialImageUrl || images[0]?.url || ''
  );
  const [regions, setRegions] = useState<VisualFeedbackRegion[]>([]);
  const [activeRegionId, setActiveRegionId] = useState<string | null>(null);
  const [overallCorrection, setOverallCorrection] = useState<string>('');
  const [toolMode, setToolMode] = useState<SelectionToolMode>('tap');
  const [contrastBoost, setContrastBoost] = useState<boolean>(false);
  const [imgAspect, setImgAspect] = useState<number>(1);
  const [draftStroke, setDraftStroke] = useState<Array<{ xPct: number; yPct: number }>>([]);
  const isDrawingRef = useRef<boolean>(false);
  const activePointerIdRef = useRef<number | null>(null);
  const imageWrapRef = useRef<HTMLDivElement>(null);

  const activeImageMeta =
    images.find((img) => img.url === selectedImageUrl) || images[0];

  const activeRegion =
    regions.find((r) => r.id === activeRegionId) ||
    regions[regions.length - 1] ||
    null;

  const contrastTargetRegions = activeRegion ? [activeRegion] : regions;

  const getRelativePercentCoords = (clientX: number, clientY: number) => {
    const el = imageWrapRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const rawX = ((clientX - rect.left) / rect.width) * 100;
    const rawY = ((clientY - rect.top) / rect.height) * 100;
    return {
      xPct: Math.max(1.5, Math.min(98.5, rawX)),
      yPct: Math.max(1.5, Math.min(98.5, rawY))
    };
  };

  const addPointRegion = (xRaw: number, yRaw: number) => {
    const xPct = Math.round(Math.max(2, Math.min(98, xRaw)));
    const yPct = Math.round(Math.max(2, Math.min(98, yRaw)));
    const zone = computeSpatialZone(xPct, yPct);

    const newRegion: VisualFeedbackRegion = {
      id: `vf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      xPct,
      yPct,
      zone,
      radiusPct: 17,
      selectionMode: 'point',
      issueType: '',
      note: ''
    };

    setRegions((prev) => [...prev, newRegion]);
    setActiveRegionId(newRegion.id);
    if (window.navigator.vibrate) window.navigator.vibrate(15);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (toolMode !== 'tap') return;
    const coords = getRelativePercentCoords(e.clientX, e.clientY);
    if (!coords) return;
    addPointRegion(coords.xPct, coords.yPct);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (toolMode !== 'draw') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const coords = getRelativePercentCoords(e.clientX, e.clientY);
    if (!coords) return;

    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
      activePointerIdRef.current = e.pointerId;
    } catch {
      activePointerIdRef.current = null;
    }

    isDrawingRef.current = true;
    setDraftStroke([coords]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (toolMode !== 'draw' || !isDrawingRef.current) return;
    const coords = getRelativePercentCoords(e.clientX, e.clientY);
    if (!coords) return;

    setDraftStroke((prev) => {
      if (prev.length === 0) return [coords];
      const last = prev[prev.length - 1];
      const dist = Math.hypot(coords.xPct - last.xPct, coords.yPct - last.yPct);
      if (dist < 1.3) return prev;
      return [...prev, coords];
    });
  };

  const finishDrawingStroke = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    if (activePointerIdRef.current !== null) {
      try {
        if (e.currentTarget.hasPointerCapture(activePointerIdRef.current)) {
          e.currentTarget.releasePointerCapture(activePointerIdRef.current);
        }
      } catch {}
      activePointerIdRef.current = null;
    }

    const stroke = draftStroke;
    setDraftStroke([]);
    if (stroke.length === 0) return;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const pt of stroke) {
      if (pt.xPct < minX) minX = pt.xPct;
      if (pt.yPct < minY) minY = pt.yPct;
      if (pt.xPct > maxX) maxX = pt.xPct;
      if (pt.yPct > maxY) maxY = pt.yPct;
    }

    const widthPct = maxX - minX;
    const heightPct = maxY - minY;

    // Quick tap fallback if user didn't drag enough to form an enclosed loop
    if (stroke.length < 4 || (widthPct < 3 && heightPct < 3)) {
      addPointRegion(stroke[0].xPct, stroke[0].yPct);
      return;
    }

    const centerX = Math.round((minX + maxX) / 2);
    const centerY = Math.round((minY + maxY) / 2);
    const zone = computeSpatialZone(centerX, centerY);
    const simplified = simplifyStrokePoints(stroke);

    const newRegion: VisualFeedbackRegion = {
      id: `vf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      xPct: centerX,
      yPct: centerY,
      zone,
      radiusPct: Math.round(Math.max(widthPct, heightPct)),
      selectionMode: 'freehand',
      strokePoints: simplified,
      boundsPct: {
        minX: Number(minX.toFixed(1)),
        minY: Number(minY.toFixed(1)),
        maxX: Number(maxX.toFixed(1)),
        maxY: Number(maxY.toFixed(1)),
        widthPct: Number(widthPct.toFixed(1)),
        heightPct: Number(heightPct.toFixed(1))
      },
      issueType: '',
      note: ''
    };

    setRegions((prev) => [...prev, newRegion]);
    setActiveRegionId(newRegion.id);
    if (window.navigator.vibrate) window.navigator.vibrate(20);
  };

  const updateRegion = (id: string, patch: Partial<VisualFeedbackRegion>) => {
    setRegions((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
  };

  const removeRegion = (id: string) => {
    setRegions((prev) => {
      const next = prev.filter((r) => r.id !== id);
      if (activeRegionId === id) {
        setActiveRegionId(next[next.length - 1]?.id || null);
      }
      return next;
    });
  };

  const handleUndo = () => {
    setRegions((prev) => {
      const next = prev.slice(0, -1);
      setActiveRegionId(next[next.length - 1]?.id || null);
      return next;
    });
  };

  const handleClear = () => {
    setRegions([]);
    setActiveRegionId(null);
  };

  const cleanSubject = (originalSubject || activeImageMeta?.title || '')
    .replace(/\[MOOD:\s*[^\]]+\]/gi, '')
    .replace(/\*Origin:[\s\S]*?\*/gi, '')
    .replace(/\*Tell me if you'd like[\s\S]*?\*/gi, '')
    .replace(/\*Both files are delivered[\s\S]*?\*/gi, '')
    .replace(/\*Remember:[\s\S]*?\*/gi, '')
    .replace(/^###\s*(?:Generated by Inans:|Retrieved Real Photograph:)?\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180);

  const buildCorrectivePrompt = (): string => {
    const regionLines = regions.map((r, idx) => {
      const issuePart = r.issueType ? `${r.issueType}` : 'Mismatch';
      const detailPart = r.note.trim() ? `: ${r.note.trim()}` : '';
      const shapeDesc =
        r.selectionMode === 'freehand' && r.boundsPct
          ? `circled area in ${r.zone} around ${r.xPct}%, ${r.yPct}% (${Math.round(r.boundsPct.widthPct)}%x${Math.round(r.boundsPct.heightPct)}%)`
          : `${r.zone} at ${r.xPct}%, ${r.yPct}%`;
      return `Region ${idx + 1} (${shapeDesc} — ${issuePart}${detailPart})`;
    });

    const parts: string[] = [];
    if (cleanSubject) {
      parts.push(`Fix and regenerate image based on "${cleanSubject}"`);
    } else {
      parts.push('Fix and regenerate this image');
    }

    if (regionLines.length > 0) {
      parts.push(`Highlighted areas to fix: ${regionLines.join('; ')}`);
    }
    if (overallCorrection.trim()) {
      parts.push(`Requested adjustment: ${overallCorrection.trim()}`);
    }
    return parts.join('. ');
  };

  const isInFlightStatus =
    correctionStatus?.phase === 'sending' ||
    correctionStatus?.phase === 'received' ||
    correctionStatus?.phase === 'processing';

  const canSubmit =
    !isSubmitting &&
    !isInFlightStatus &&
    (regions.length > 0 || overallCorrection.trim().length > 0);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!canSubmit) return;

    const correctivePrompt = buildCorrectivePrompt();
    const payload: VisualFeedbackPayload = {
      sourceImageUrl: activeImageMeta?.url || selectedImageUrl,
      regions,
      ...(activeImageMeta?.title ? { originalTitle: activeImageMeta.title } : {}),
      ...(cleanSubject ? { originalSubject: cleanSubject } : {}),
      ...(overallCorrection.trim() ? { overallCorrection: overallCorrection.trim() } : {})
    };
    onSubmitFeedback(correctivePrompt, payload);
  };

  const renderCorrectionStatusBanner = () => {
    const phase = correctionStatus?.phase || 'idle';
    const baseStyle =
      phase === 'completed'
        ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
        : phase === 'failed'
          ? 'bg-rose-50/90 border-rose-200 text-rose-950'
          : phase === 'processing'
            ? 'bg-amber-50/95 border-amber-300 text-amber-950'
            : phase === 'received' || phase === 'sending'
              ? 'bg-orange-50/90 border-orange-200 text-orange-950'
              : 'bg-stone-50 border-stone-200/80 text-stone-700';

    const label =
      phase === 'sending'
        ? 'Sending to Inans'
        : phase === 'received'
          ? 'Received by Inans'
          : phase === 'processing'
            ? 'Inans Processing Correction'
            : phase === 'completed'
              ? 'Correction Complete'
              : phase === 'failed'
                ? 'Correction Issue'
                : 'Ready to Mark & Correct';

    const detailText =
      correctionStatus?.statusText ||
      'Mark or circle any mismatched areas, then send your visual correction to Inans.';

    return (
      <div
        role="status"
        aria-live="polite"
        className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-xs transition-colors ${baseStyle}`}
      >
        <div className="mt-0.5 shrink-0">
          {phase === 'sending' || phase === 'received' || phase === 'processing' ? (
            <Loader2 className="h-4 w-4 animate-spin text-orange-600" />
          ) : phase === 'completed' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          ) : phase === 'failed' ? (
            <AlertCircle className="h-4 w-4 text-rose-600" />
          ) : (
            <Clock className="h-4 w-4 text-stone-500" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
            <span className="font-semibold tracking-tight">
              Correction Status: {label}
            </span>
            {correctionStatus?.updatedAt && (
              <span className="text-[10px] opacity-75 tabular-nums">
                {new Date(correctionStatus.updatedAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit'
                })}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[11px] leading-snug opacity-90">
            {detailText}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div
      className="mt-3 rounded-2xl border border-stone-200 bg-white/95 text-stone-900 shadow-sm overflow-hidden"
      role="region"
      aria-label="Visual Feedback region selector"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-stone-200/80 bg-stone-50/70">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-600/10 text-orange-700">
            <Crosshair className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-stone-900 truncate">
              Visual Feedback
            </h4>
            <p className="text-xs text-stone-500 truncate">
              Tap or circle regions to isolate details and guide Inans
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-200/60 hover:text-stone-900 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-orange-600"
          title="Close Visual Feedback"
          aria-label="Close Visual Feedback"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        {/* Real-time Correction Status Indicator */}
        {renderCorrectionStatusBanner()}

        {/* Image Switcher when multiple images exist in message */}
        {images.length > 1 && (
          <div className="flex items-center gap-1 p-1 rounded-lg bg-stone-100 w-fit">
            {images.map((img, idx) => {
              const isSelected = img.url === (activeImageMeta?.url || selectedImageUrl);
              return (
                <button
                  key={img.url + idx}
                  type="button"
                  onClick={() => {
                    setSelectedImageUrl(img.url);
                    setRegions([]);
                    setActiveRegionId(null);
                  }}
                  className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {img.origin === 'retrieved' ? `Photo ${idx + 1}` : `Image ${idx + 1}`}
                </button>
              );
            })}
          </div>
        )}

        {/* Interactive Image Overlay Workspace */}
        <div className="flex flex-col items-center justify-center rounded-xl bg-stone-950 p-2.5 sm:p-3">
          {/* Overlay Control Toolbar: Tool Switcher + Adjust Contrast */}
          <div className="mb-2.5 flex w-full flex-wrap items-center justify-between gap-2">
            <div
              className="inline-flex items-center gap-1 rounded-lg bg-stone-900 p-1 border border-stone-800"
              role="group"
              aria-label="Selection tool mode"
            >
              <button
                type="button"
                onClick={() => setToolMode('tap')}
                className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  toolMode === 'tap'
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'text-stone-300 hover:text-white hover:bg-stone-800'
                }`}
              >
                <Crosshair className="h-3.5 w-3.5" />
                <span>Tap Marker</span>
              </button>
              <button
                type="button"
                onClick={() => setToolMode('draw')}
                className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  toolMode === 'draw'
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'text-stone-300 hover:text-white hover:bg-stone-800'
                }`}
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Draw / Circle</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setContrastBoost((prev) => !prev)}
              aria-pressed={contrastBoost}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                contrastBoost
                  ? 'bg-amber-400 text-stone-950 border-amber-300 shadow-xs'
                  : 'bg-stone-900 text-stone-100 border-stone-700 hover:bg-stone-800 hover:border-stone-500'
              }`}
              title="Apply a high-contrast inspection filter to your selected region to isolate fine details"
            >
              <Contrast className="h-3.5 w-3.5" />
              <span>{contrastBoost ? 'Adjust Contrast: On' : 'Adjust Contrast'}</span>
            </button>
          </div>

          {/* Interactive Image + SVG Free-Hand + High-Contrast Clipped Overlay */}
          <div
            ref={imageWrapRef}
            onClick={handleCanvasClick}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrawingStroke}
            onPointerCancel={finishDrawingStroke}
            className={`relative inline-block max-w-full select-none overflow-hidden rounded-lg ${
              toolMode === 'draw' ? 'cursor-crosshair touch-none' : 'cursor-crosshair'
            }`}
            title={
              toolMode === 'draw'
                ? 'Drag to circle specific areas of the image you want modified'
                : 'Click anywhere on the image to highlight an area to fix'
            }
          >
            {/* Dynamic SVG ClipPath Definition for High-Contrast Region Filter */}
            {contrastBoost && contrastTargetRegions.length > 0 && (
              <svg
                width="0"
                height="0"
                className="absolute pointer-events-none"
                aria-hidden="true"
              >
                <defs>
                  <clipPath id={clipPathId} clipPathUnits="objectBoundingBox">
                    {contrastTargetRegions.map((r) => {
                      if (
                        r.selectionMode === 'freehand' &&
                        r.strokePoints &&
                        r.strokePoints.length >= 3
                      ) {
                        const polyPts = r.strokePoints
                          .map((p) => `${p.xPct / 100},${p.yPct / 100}`)
                          .join(' ');
                        return <polygon key={`clip-${r.id}`} points={polyPts} />;
                      }
                      const rx = (r.radiusPct || 17) / 100 / 2;
                      const ry = rx * imgAspect;
                      return (
                        <ellipse
                          key={`clip-${r.id}`}
                          cx={r.xPct / 100}
                          cy={r.yPct / 100}
                          rx={rx}
                          ry={ry}
                        />
                      );
                    })}
                  </clipPath>
                </defs>
              </svg>
            )}

            {/* Base Image */}
            <img
              src={activeImageMeta?.url || selectedImageUrl}
              alt={activeImageMeta?.title || 'Image for visual feedback'}
              referrerPolicy="no-referrer"
              draggable={false}
              onLoad={(e) => {
                const { naturalWidth, naturalHeight } = e.currentTarget;
                if (naturalWidth > 0 && naturalHeight > 0) {
                  setImgAspect(naturalWidth / naturalHeight);
                }
              }}
              className={`block max-h-[380px] w-auto max-w-full object-contain pointer-events-none transition-opacity duration-200 ${
                contrastBoost && contrastTargetRegions.length > 0 ? 'opacity-70' : 'opacity-100'
              }`}
            />

            {/* Synchronized High-Contrast Region Filter Layer */}
            {contrastBoost && contrastTargetRegions.length > 0 && (
              <img
                src={activeImageMeta?.url || selectedImageUrl}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                draggable={false}
                style={{
                  clipPath: `url(#${clipPathId})`,
                  WebkitClipPath: `url(#${clipPathId})`,
                  filter: 'contrast(2.35) brightness(1.08) saturate(1.18)'
                }}
                className="absolute inset-0 h-full w-full object-contain pointer-events-none"
              />
            )}

            {/* SVG Free-Hand Regions + Live Drawing Stroke */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full pointer-events-none"
              aria-hidden="true"
            >
              {regions.map((region) => {
                if (
                  region.selectionMode !== 'freehand' ||
                  !region.strokePoints ||
                  region.strokePoints.length < 3
                ) {
                  return null;
                }
                const isActive = region.id === activeRegionId;
                const polyPoints = region.strokePoints
                  .map((p) => `${p.xPct},${p.yPct}`)
                  .join(' ');
                return (
                  <polygon
                    key={`svg-${region.id}`}
                    points={polyPoints}
                    fill={
                      contrastBoost && isActive
                        ? 'rgba(251, 191, 36, 0.06)'
                        : isActive
                          ? 'rgba(249, 115, 22, 0.18)'
                          : 'rgba(251, 191, 36, 0.12)'
                    }
                    stroke={isActive ? '#fb923c' : '#fcd34d'}
                    strokeWidth={isActive ? 0.9 : 0.7}
                    strokeDasharray={isActive ? undefined : '1.8 1.2'}
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}

              {draftStroke.length > 1 && (
                <polyline
                  points={draftStroke.map((p) => `${p.xPct},${p.yPct}`).join(' ')}
                  fill="rgba(249, 115, 22, 0.15)"
                  stroke="#fb923c"
                  strokeWidth={1.1}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              )}
            </svg>

            {/* Interactive Marker Overlays (Point Circles & Freehand Select Badges) */}
            {regions.map((region, idx) => {
              const isActive = region.id === activeRegionId;

              if (region.selectionMode === 'freehand') {
                const badgeX = Math.max(
                  6,
                  Math.min(94, region.boundsPct?.maxX ?? region.xPct)
                );
                const badgeY = Math.max(
                  6,
                  Math.min(94, region.boundsPct?.minY ?? region.yPct)
                );
                return (
                  <button
                    key={region.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveRegionId(region.id);
                    }}
                    style={{
                      left: `${badgeX}%`,
                      top: `${badgeY}%`,
                      transform: 'translate(-50%, -50%)'
                    }}
                    className={`absolute flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold tabular-nums shadow-md transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                      toolMode === 'draw' ? 'pointer-events-none' : 'pointer-events-auto'
                    } ${
                      isActive
                        ? 'bg-orange-600 text-white ring-2 ring-white scale-110'
                        : 'bg-stone-900 text-amber-200 ring-1 ring-amber-300'
                    }`}
                    aria-label={`Select circled region ${idx + 1} at ${region.zone}`}
                  >
                    {idx + 1}
                  </button>
                );
              }

              const sizePct = region.radiusPct || 17;
              return (
                <button
                  key={region.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveRegionId(region.id);
                  }}
                  style={{
                    left: `${region.xPct}%`,
                    top: `${region.yPct}%`,
                    width: `${sizePct}%`,
                    aspectRatio: '1 / 1',
                    transform: 'translate(-50%, -50%)'
                  }}
                  className={`absolute rounded-full transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                    toolMode === 'draw' ? 'pointer-events-none' : 'pointer-events-auto'
                  } ${
                    isActive
                      ? contrastBoost
                        ? 'border-2 border-amber-300 bg-transparent shadow-lg scale-105'
                        : 'border-2 border-orange-400 bg-orange-500/20 shadow-lg scale-105'
                      : 'border-2 border-dashed border-amber-300/90 bg-amber-400/15 hover:bg-orange-500/20'
                  }`}
                  aria-label={`Highlighted region ${idx + 1} at ${region.zone}`}
                >
                  <span
                    className={`absolute -top-2.5 -right-2.5 flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold tabular-nums shadow-md ${
                      isActive
                        ? 'bg-orange-600 text-white ring-2 ring-white'
                        : 'bg-stone-900 text-amber-200 ring-1 ring-amber-300'
                    }`}
                  >
                    {idx + 1}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Canvas Footer Meta & Undo/Clear */}
          <div className="mt-2.5 flex w-full flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-stone-300">
            <span className="tabular-nums">
              {regions.length === 0
                ? contrastBoost
                  ? 'High-contrast filter ready — tap or circle a region to isolate details'
                  : toolMode === 'draw'
                    ? 'Drag on the image to circle mismatched areas'
                    : 'Tap image to mark mismatched areas'
                : contrastBoost
                  ? `${regions.length} ${regions.length === 1 ? 'region' : 'regions'} marked · High-contrast active on Region ${regions.findIndex((r) => r.id === activeRegion?.id) + 1}`
                  : `${regions.length} ${regions.length === 1 ? 'region' : 'regions'} highlighted`}
            </span>
            {regions.length > 0 && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleUndo}
                  className="inline-flex min-h-[32px] items-center gap-1 text-stone-300 hover:text-white transition-colors cursor-pointer"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span>Undo</span>
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex min-h-[32px] items-center gap-1 text-rose-300 hover:text-rose-200 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Highlighted Region Details */}
        {regions.length > 0 && (
          <div className="divide-y divide-stone-200/80 border-t border-stone-200/80">
            {regions.map((region, idx) => {
              const isActive = region.id === activeRegionId;
              const isFreehand = region.selectionMode === 'freehand';
              return (
                <div
                  key={region.id}
                  onClick={() => setActiveRegionId(region.id)}
                  className={`py-3 space-y-2.5 transition-colors ${
                    isActive ? 'bg-orange-50/40 -mx-4 px-4' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-stone-700 min-w-0">
                      <span className="font-semibold text-orange-700 tabular-nums">
                        {isFreehand ? `Circled ${idx + 1}` : `Marker ${idx + 1}`}
                      </span>
                      <span aria-hidden="true" className="text-stone-400">·</span>
                      <span className="font-medium text-stone-800">
                        {formatZoneLabel(region.zone)}
                      </span>
                      <span aria-hidden="true" className="text-stone-400">·</span>
                      <span className="font-mono text-[11px] text-stone-500 tabular-nums">
                        {isFreehand && region.boundsPct
                          ? `${Math.round(region.boundsPct.widthPct)}%×${Math.round(region.boundsPct.heightPct)}%`
                          : `${region.xPct}%, ${region.yPct}%`}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!isFreehand && (
                        <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-stone-100">
                          {HIGHLIGHT_SIZES.map((sz) => (
                            <button
                              key={sz.label}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateRegion(region.id, { radiusPct: sz.pct });
                              }}
                              className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                                (region.radiusPct || 17) === sz.pct
                                  ? 'bg-white text-stone-900 shadow-2xs'
                                  : 'text-stone-500 hover:text-stone-800'
                              }`}
                            >
                              {sz.label}
                            </button>
                          ))}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeRegion(region.id);
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-stone-400 hover:bg-stone-200/70 hover:text-stone-800 transition-colors cursor-pointer"
                        title={`Remove region ${idx + 1}`}
                        aria-label={`Remove region ${idx + 1}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Quick Issue Chips */}
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_ISSUES.map((issue) => {
                      const activeIssue = region.issueType === issue;
                      return (
                        <button
                          key={issue}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateRegion(region.id, {
                              issueType: activeIssue ? '' : issue
                            });
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                            activeIssue
                              ? 'bg-orange-600 text-white border-orange-600'
                              : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-stone-300 hover:bg-stone-100'
                          }`}
                        >
                          {activeIssue && <Check className="h-3 w-3" />}
                          <span>{issue}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Specific Note Input for this Region */}
                  <input
                    type="text"
                    value={region.note}
                    onChange={(e) =>
                      updateRegion(region.id, { note: e.target.value })
                    }
                    placeholder={`What should change in ${isFreehand ? 'Circled' : 'Marker'} ${idx + 1} (${region.zone})?`}
                    className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* Overall Correction Instruction */}
        <div className="space-y-1.5 pt-1 border-t border-stone-200/80">
          <label
            htmlFor={`visual-feedback-overall-${reactId}`}
            className="block text-xs font-medium text-stone-700"
          >
            Overall fix note {regions.length > 0 ? '(optional)' : '(or mark/circle a region above)'}
          </label>
          <input
            id={`visual-feedback-overall-${reactId}`}
            type="text"
            value={overallCorrection}
            onChange={(e) => setOverallCorrection(e.target.value)}
            placeholder="Describe what the exact subject or scene should look like..."
            className="w-full rounded-lg border border-stone-200 bg-stone-50/70 px-3 py-2.5 text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
          />
        </div>

        {/* Auto-Send Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 py-2 rounded-lg text-xs font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900 transition-colors cursor-pointer"
          >
            {correctionStatus?.phase === 'completed' ? 'Done' : 'Close'}
          </button>

          <button
            type="submit"
            disabled={!canSubmit}
            className={`min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              canSubmit
                ? 'bg-orange-600 text-white hover:bg-orange-500 cursor-pointer shadow-xs'
                : 'bg-stone-200 text-stone-500 cursor-not-allowed'
            }`}
          >
            {isInFlightStatus ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>
                  {correctionStatus?.phase === 'processing'
                    ? 'Processing Correction...'
                    : 'Sending Correction...'}
                </span>
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                <span>Send Correction to Inans</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
