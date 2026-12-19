import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sliders,
  Image as ImageIcon,
  ShieldCheck,
  Zap,
  X,
  Gauge,
  Layers,
  ArrowRight,
  RefreshCw
} from 'lucide-react';
import { ImageOptimizationOptions } from '../utils/imageOptimizer';

export interface PreCompressionTarget {
  file: File;
  name: string;
  originalSize: number;
  previewUrl?: string;
  width?: number;
  height?: number;
}

interface PreCompressionModalProps {
  isOpen: boolean;
  targets: PreCompressionTarget[];
  onConfirm: (options: ImageOptimizationOptions) => void;
  onCancel: () => void;
  onAutoCompress: () => void;
}

export function PreCompressionModal({
  isOpen,
  targets,
  onConfirm,
  onCancel,
  onAutoCompress
}: PreCompressionModalProps) {
  // Quality slider (0.30 to 0.95)
  const [quality, setQuality] = useState<number>(0.75);
  // Max resolution dimension (720, 1080, 1280, 1600, 1920)
  const [maxDimension, setMaxDimension] = useState<number>(1280);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // Active selected target for preview (if multiple large files)
  const [activeTargetIndex, setActiveTargetIndex] = useState<number>(0);
  const currentTarget = targets[activeTargetIndex] || targets[0];

  // Thumbnail preview URL with cleanup
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!currentTarget?.file) {
      setPreviewSrc(null);
      return;
    }

    let url = '';
    try {
      url = URL.createObjectURL(currentTarget.file);
      setPreviewSrc(url);
    } catch {
      setPreviewSrc(null);
    }

    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [currentTarget]);

  // Estimate compressed size based on quality & resolution factor
  const estimatedOutput = useMemo(() => {
    if (!currentTarget) return { size: 0, formatted: '0 KB', reductionPercent: 0 };
    const origBytes = currentTarget.originalSize;
    
    // Empirical estimation factor for photos:
    // Base downscale area ratio approx: (maxDimension^2) / (4000^2 typical 12-48MP)
    const dimRatio = Math.min(1, (maxDimension * maxDimension) / (3800 * 2800));
    // Quality factor exponential curve for JPEG
    const qualityFactor = Math.pow(quality, 1.8) * 0.8 + 0.15;
    
    let estBytes = Math.round(origBytes * dimRatio * qualityFactor * 0.12);
    // Bounds check
    if (estBytes < 45 * 1024) estBytes = Math.round(45 * 1024 + quality * 80 * 1024);
    if (estBytes > origBytes * 0.35) estBytes = Math.round(origBytes * 0.35);

    const formatted = estBytes < 1024 * 1024
      ? `${(estBytes / 1024).toFixed(0)} KB`
      : `${(estBytes / (1024 * 1024)).toFixed(1)} MB`;

    const reductionPercent = Math.max(1, Math.min(99, Math.round(((origBytes - estBytes) / origBytes) * 100)));

    return {
      size: estBytes,
      formatted,
      reductionPercent
    };
  }, [currentTarget, quality, maxDimension]);

  const formatSize = (bytes: number): string => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleApply = () => {
    setIsProcessing(true);
    onConfirm({
      maxDimension,
      quality,
      outputFormat: 'image/jpeg'
    });
  };

  if (!isOpen || targets.length === 0) return null;

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-950/70 backdrop-blur-xs animate-in fade-in"
        id="pre-compression-modal-overlay"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
          id="pre-compression-dialog"
        >
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between bg-stone-50/80 dark:bg-stone-900/80">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-base">
                    Pre-Compression Stage
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                    &gt; 10MB Detected
                  </span>
                </div>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  Protect device memory from low-RAM exhaustion before upload
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onCancel}
              className="p-1.5 rounded-full text-stone-400 hover:text-stone-600 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              title="Cancel upload"
              id="pre-compression-close-btn"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs sm:text-sm">
            {/* Multiple files selector if more than 1 large file */}
            {targets.length > 1 && (
              <div className="flex items-center gap-2 pb-2 overflow-x-auto">
                {targets.map((t, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveTargetIndex(idx)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium shrink-0 transition-all ${
                      activeTargetIndex === idx
                        ? 'bg-orange-600 text-white shadow-xs'
                        : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200'
                    }`}
                  >
                    {t.name} ({formatSize(t.originalSize)})
                  </button>
                ))}
              </div>
            )}

            {/* Target File Card with preview */}
            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/60">
              {previewSrc ? (
                <img
                  src={previewSrc}
                  alt={currentTarget.name}
                  className="w-16 h-16 rounded-xl object-cover border border-stone-200 dark:border-stone-700 shrink-0 bg-stone-200 dark:bg-stone-900"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-stone-200 dark:bg-stone-800 flex items-center justify-center shrink-0 text-stone-400">
                  <ImageIcon className="w-6 h-6" />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="font-semibold text-stone-900 dark:text-stone-100 truncate text-xs sm:text-sm">
                  {currentTarget.name}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-red-600 dark:text-red-400 font-bold text-xs">
                    Original: {formatSize(currentTarget.originalSize)}
                  </span>
                  <ArrowRight className="w-3 h-3 text-stone-400" />
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                    Est: ~{estimatedOutput.formatted}
                  </span>
                </div>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                  Est. RAM reduction: <strong className="text-emerald-600 dark:text-emerald-400">{estimatedOutput.reductionPercent}%</strong>
                </p>
              </div>
            </div>

            {/* Quality Slider Control */}
            <div className="space-y-2 p-3.5 rounded-2xl bg-orange-50/50 dark:bg-orange-950/20 border border-orange-200/60 dark:border-orange-900/40">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-medium text-stone-800 dark:text-stone-200 text-xs">
                  <Gauge className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                  <span>Reduce Quality Slider</span>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-orange-600 text-white font-bold text-xs">
                  {Math.round(quality * 100)}%
                </span>
              </div>

              <input
                type="range"
                min="0.30"
                max="0.92"
                step="0.02"
                value={quality}
                onChange={(e) => setQuality(parseFloat(e.target.value))}
                className="w-full h-2 bg-stone-200 dark:bg-stone-700 rounded-lg appearance-none cursor-pointer accent-orange-600"
                id="pre-compression-quality-slider"
              />

              <div className="flex items-center justify-between text-[10px] text-stone-500 dark:text-stone-400">
                <span>Maximum Memory Savings (30%)</span>
                <span>Balanced (75%)</span>
                <span>High Detail (92%)</span>
              </div>
            </div>

            {/* Max Resolution Dimensions Presets */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-stone-700 dark:text-stone-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-stone-500" />
                <span>Max Target Resolution</span>
              </label>

              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: '720p', dim: 720, desc: 'Ultra Light' },
                  { label: '1080p', dim: 1080, desc: 'Mobile Safe' },
                  { label: '1280p', dim: 1280, desc: 'Optimal' },
                  { label: '1600p', dim: 1600, desc: 'High Res' }
                ].map((item) => (
                  <button
                    key={item.dim}
                    type="button"
                    onClick={() => setMaxDimension(item.dim)}
                    className={`p-2 rounded-xl text-center border transition-all ${
                      maxDimension === item.dim
                        ? 'bg-orange-50 dark:bg-orange-950/40 border-orange-500 text-orange-700 dark:text-orange-300 font-semibold ring-1 ring-orange-500'
                        : 'bg-white dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-stone-300'
                    }`}
                  >
                    <div className="text-xs">{item.label}</div>
                    <div className="text-[9px] text-stone-400 mt-0.5">{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Memory Safety Guarantee Notice */}
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/50 text-emerald-900 dark:text-emerald-200 text-xs">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[11px] leading-tight">Memory Protection Active</p>
                <p className="text-[10px] text-emerald-700 dark:text-emerald-300 mt-0.5 leading-normal">
                  Decodes via streaming bitmaps to prevent mobile Safari/Chrome OOM crashes while maintaining crystal-clear text and visual features.
                </p>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-4 sm:p-5 border-t border-stone-100 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-900/80 flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={onAutoCompress}
              className="w-full sm:w-auto px-3.5 py-2 rounded-xl text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
              title="Use standard 1280px / 82% compression"
            >
              Use Default Auto
            </button>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl text-xs font-medium text-stone-500 hover:text-stone-700 dark:hover:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleApply}
                disabled={isProcessing}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-orange-600/20 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                id="pre-compression-apply-btn"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Compressing...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5" />
                    <span>Apply &amp; Attach</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
