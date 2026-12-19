import React, { useState, useRef, useMemo, useEffect } from 'react';
import { 
  Palette, 
  Code2, 
  Download, 
  Copy, 
  Check, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Maximize2, 
  Minimize2, 
  Sun, 
  Moon, 
  Grid, 
  FileImage, 
  Sparkles 
} from 'lucide-react';

interface VisualDrawingCardProps {
  svgContent: string;
  title?: string;
  originalLanguage?: string;
}

export function VisualDrawingCard({ svgContent, title, originalLanguage }: VisualDrawingCardProps) {
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview');
  const [canvasTheme, setCanvasTheme] = useState<'white' | 'grid' | 'dark' | 'cream'>('white');
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [copied, setCopied] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const svgWrapperRef = useRef<HTMLDivElement>(null);

  // Strictly sanitize the SVG string using DOMParser so untrusted markup cannot run scripts or fetch external resources
  const processedSvg = useMemo(() => {
    let clean = String(svgContent || '').trim();
    const svgMatch = clean.match(/<svg[\s\S]*?<\/svg>/i);
    if (svgMatch) {
      clean = svgMatch[0];
    }
    if (!/^<svg[\s>]/i.test(clean) || typeof DOMParser === 'undefined') {
      return '';
    }

    if (!/\bxmlns\s*=\s*["']http:\/\/www\.w3\.org\/2000\/svg["']/i.test(clean)) {
      clean = clean.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(clean, 'image/svg+xml');
    if (doc.querySelector('parsererror')) {
      return '';
    }
    const root = doc.documentElement;
    if (!root || root.tagName.toLowerCase() !== 'svg') {
      return '';
    }

    const BLOCKED_TAGS = new Set([
      'script',
      'foreignobject',
      'iframe',
      'object',
      'embed',
      'link',
      'meta',
      'style',
      'base',
      'form',
      'input',
      'button',
      'textarea',
      'select',
      'audio',
      'video',
      'source',
      'animate',
      'animatemotion',
      'animatetransform',
      'set',
      'handler',
      'listener',
    ]);

    const nodes = Array.from(root.querySelectorAll('*'));
    for (const el of nodes) {
      if (BLOCKED_TAGS.has(el.tagName.toLowerCase())) {
        el.remove();
      }
    }

    const sanitizeElementAttrs = (el: Element) => {
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        const rawVal = attr.value || '';
        const compactVal = rawVal.replace(/[\u0000-\u0020]+/g, '');

        if (name.startsWith('on') || name === 'srcdoc' || name === 'formaction') {
          el.removeAttribute(attr.name);
          continue;
        }

        if (name === 'href' || name === 'xlink:href' || name === 'src') {
          const isLocalRef = /^#[a-zA-Z0-9_-]+$/.test(compactVal);
          const isSafeRasterData =
            el.tagName.toLowerCase() === 'image' &&
            /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(compactVal);
          if (!isLocalRef && !isSafeRasterData) {
            el.removeAttribute(attr.name);
          }
          continue;
        }

        if (name === 'style') {
          if (/url\s*\(|expression\s*\(|@import|javascript:|vbscript:|behavior:|-moz-binding/i.test(rawVal)) {
            el.removeAttribute(attr.name);
          }
          continue;
        }

        if (/javascript:|vbscript:|expression\s*\(/i.test(compactVal)) {
          el.removeAttribute(attr.name);
          continue;
        }

        if (/url\s*\(/i.test(rawVal) && !/^url\(\s*['"]?#[a-zA-Z0-9_-]+['"]?\s*\)$/i.test(rawVal.trim())) {
          el.removeAttribute(attr.name);
        }
      }
    };

    sanitizeElementAttrs(root);
    for (const el of Array.from(root.querySelectorAll('*'))) {
      sanitizeElementAttrs(el);
    }

    root.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    if (!root.getAttribute('viewBox') && !root.getAttribute('viewbox')) {
      const wMatch = (root.getAttribute('width') || '').match(/(\d+(?:\.\d+)?)/);
      const hMatch = (root.getAttribute('height') || '').match(/(\d+(?:\.\d+)?)/);
      if (wMatch && hMatch) {
        root.setAttribute('viewBox', `0 0 ${wMatch[1]} ${hMatch[1]}`);
      } else {
        root.setAttribute('viewBox', '0 0 600 400');
      }
    }
    root.removeAttribute('style');

    return new XMLSerializer().serializeToString(root);
  }, [svgContent]);

  // Render sanitized SVG via an isolated Blob URL inside <img> so browsers never execute scripts in SVG
  const [svgPreviewUrl, setSvgPreviewUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!processedSvg) {
      setSvgPreviewUrl(null);
      return;
    }
    const blob = new Blob([processedSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    setSvgPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [processedSvg]);

  // Copy SVG Code
  const handleCopySvg = async () => {
    if (!processedSvg) return;
    try {
      await navigator.clipboard.writeText(processedSvg);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy SVG', err);
    }
  };

  // Download SVG File
  const handleDownloadSvg = () => {
    if (!processedSvg) return;
    try {
      const blob = new Blob([processedSvg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `inans-drawing-${Date.now()}.svg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setDownloadSuccess('SVG saved!');
      setTimeout(() => setDownloadSuccess(null), 2500);
    } catch (err) {
      console.error('Failed to download SVG', err);
    }
  };

  // Export high-res PNG
  const handleDownloadPng = () => {
    if (!processedSvg) return;
    try {
      const svgBlob = new Blob([processedSvg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();

      img.onerror = () => {
        URL.revokeObjectURL(url);
      };

      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const scale = 2;
          const vbMatch = processedSvg.match(/viewBox=["'][\d.\-]+\s+[\d.\-]+\s+([\d.]+)\s+([\d.]+)["']/i);
          const baseW = img.naturalWidth || (vbMatch ? Number(vbMatch[1]) : 800) || 800;
          const baseH = img.naturalHeight || (vbMatch ? Number(vbMatch[2]) : 600) || 600;
          const width = Math.min(4096, Math.max(1, Math.round(baseW * scale)));
          const height = Math.min(4096, Math.max(1, Math.round(baseH * scale)));
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (ctx) {
            if (canvasTheme === 'dark') {
              ctx.fillStyle = '#1c1917';
              ctx.fillRect(0, 0, width, height);
            } else if (canvasTheme === 'cream') {
              ctx.fillStyle = '#faf8f5';
              ctx.fillRect(0, 0, width, height);
            } else if (canvasTheme === 'white') {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, width, height);
            }

            ctx.drawImage(img, 0, 0, width, height);
            const pngUrl = canvas.toDataURL('image/png');
            const downloadLink = document.createElement('a');
            downloadLink.href = pngUrl;
            downloadLink.download = `inans-drawing-${Date.now()}.png`;
            document.body.appendChild(downloadLink);
            downloadLink.click();
            document.body.removeChild(downloadLink);
            setDownloadSuccess('PNG exported!');
            setTimeout(() => setDownloadSuccess(null), 2500);
          }
        } catch (err) {
          console.error('Failed to export PNG', err);
        } finally {
          URL.revokeObjectURL(url);
        }
      };

      img.src = url;
    } catch (err) {
      console.error('Failed to export PNG', err);
    }
  };

  // Zoom helpers
  const zoomIn = () => setZoomLevel(prev => Math.min(prev + 0.25, 2.5));
  const zoomOut = () => setZoomLevel(prev => Math.max(prev - 0.25, 0.5));
  const resetZoom = () => setZoomLevel(1);

  // Background CSS
  const getCanvasBgClass = () => {
    switch (canvasTheme) {
      case 'dark':
        return 'bg-stone-900 border-stone-800 text-stone-100';
      case 'grid':
        return 'bg-[#fcfbf9] border-stone-200 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px]';
      case 'cream':
        return 'bg-[#faf7f2] border-amber-200/60';
      case 'white':
      default:
        return 'bg-white border-stone-200';
    }
  };

  return (
    <div 
      ref={containerRef}
      className={`my-4 overflow-hidden rounded-2xl border border-stone-300/80 bg-stone-50 shadow-md transition-all duration-300 ${
        isFullscreen ? 'fixed inset-4 z-50 flex flex-col bg-stone-900/95 p-4 backdrop-blur-md' : 'w-full'
      }`}
    >
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-100/90 px-3.5 py-2.5 text-xs">
        {/* Title & Badge */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg bg-orange-100/90 px-2.5 py-1 font-semibold text-orange-900 shadow-xs">
            <Palette className="h-3.5 w-3.5 text-orange-600" />
            <span>{title || 'Visual Drawing & Illustration'}</span>
          </div>

          {/* Tab Switcher */}
          <div className="flex items-center rounded-lg bg-stone-200/80 p-0.5 font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 transition-all cursor-pointer ${
                activeTab === 'preview'
                  ? 'bg-white text-stone-900 shadow-xs font-semibold'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Sparkles className="h-3 w-3 text-orange-500" />
              <span>Drawing</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('code')}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 transition-all cursor-pointer ${
                activeTab === 'code'
                  ? 'bg-white text-stone-900 shadow-xs font-semibold'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Code2 className="h-3 w-3 text-stone-500" />
              <span>SVG Code</span>
            </button>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {activeTab === 'preview' && (
            <>
              {/* Canvas Theme Selector */}
              <div className="hidden sm:flex items-center rounded-lg bg-stone-200/80 p-0.5">
                <button
                  type="button"
                  onClick={() => setCanvasTheme('white')}
                  title="White Canvas"
                  className={`rounded-md p-1 transition-colors cursor-pointer ${canvasTheme === 'white' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-900'}`}
                >
                  <Sun className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setCanvasTheme('grid')}
                  title="Blueprint Grid Canvas"
                  className={`rounded-md p-1 transition-colors cursor-pointer ${canvasTheme === 'grid' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-900'}`}
                >
                  <Grid className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setCanvasTheme('cream')}
                  title="Warm Canvas"
                  className={`rounded-md p-1 transition-colors cursor-pointer ${canvasTheme === 'cream' ? 'bg-white text-amber-900 shadow-xs' : 'text-stone-500 hover:text-stone-900'}`}
                >
                  <span className="text-[10px] font-bold px-0.5">☀️</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCanvasTheme('dark')}
                  title="Dark Canvas"
                  className={`rounded-md p-1 transition-colors cursor-pointer ${canvasTheme === 'dark' ? 'bg-stone-800 text-stone-100 shadow-xs' : 'text-stone-500 hover:text-stone-900'}`}
                >
                  <Moon className="h-3 w-3" />
                </button>
              </div>

              {/* Zoom Controls */}
              <div className="flex items-center rounded-lg bg-stone-200/80 p-0.5">
                <button
                  type="button"
                  onClick={zoomOut}
                  title="Zoom Out"
                  disabled={zoomLevel <= 0.5}
                  className="rounded-md p-1 text-stone-600 hover:text-stone-900 disabled:opacity-40 cursor-pointer"
                >
                  <ZoomOut className="h-3 w-3" />
                </button>
                <span className="px-1 font-mono text-[10px] text-stone-700 font-semibold">
                  {Math.round(zoomLevel * 100)}%
                </span>
                <button
                  type="button"
                  onClick={zoomIn}
                  title="Zoom In"
                  disabled={zoomLevel >= 2.5}
                  className="rounded-md p-1 text-stone-600 hover:text-stone-900 disabled:opacity-40 cursor-pointer"
                >
                  <ZoomIn className="h-3 w-3" />
                </button>
                {zoomLevel !== 1 && (
                  <button
                    type="button"
                    onClick={resetZoom}
                    title="Reset Zoom"
                    className="rounded-md p-1 text-orange-600 hover:text-orange-800 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                )}
              </div>
            </>
          )}

          {/* Export PNG */}
          <button
            type="button"
            onClick={handleDownloadPng}
            className="flex items-center gap-1 rounded-lg bg-stone-200/90 px-2 py-1 text-stone-700 hover:bg-stone-300 hover:text-stone-900 font-medium transition-colors cursor-pointer active:scale-95"
            title="Download high-resolution PNG image"
          >
            <FileImage className="h-3 w-3 text-orange-600" />
            <span className="hidden sm:inline">PNG</span>
          </button>

          {/* Download SVG */}
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="flex items-center gap-1 rounded-lg bg-stone-200/90 px-2 py-1 text-stone-700 hover:bg-stone-300 hover:text-stone-900 font-medium transition-colors cursor-pointer active:scale-95"
            title="Download vector SVG file"
          >
            <Download className="h-3 w-3 text-blue-600" />
            <span className="hidden sm:inline">SVG</span>
          </button>

          {/* Copy Code */}
          <button
            type="button"
            onClick={handleCopySvg}
            className="flex items-center gap-1 rounded-lg bg-stone-200/90 px-2 py-1 text-stone-700 hover:bg-stone-300 hover:text-stone-900 font-medium transition-colors cursor-pointer active:scale-95"
            title="Copy SVG markup"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-600" />
                <span className="text-emerald-700 font-semibold">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span className="hidden sm:inline">Copy</span>
              </>
            )}
          </button>

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="rounded-lg bg-stone-200/90 p-1 text-stone-700 hover:bg-stone-300 hover:text-stone-900 transition-colors cursor-pointer"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen View"}
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Success Notification Banner */}
      {downloadSuccess && (
        <div className="bg-emerald-500 text-white text-center py-1 text-xs font-semibold tracking-wide animate-fade-in flex items-center justify-center gap-1.5 shadow-inner">
          <Check className="h-3.5 w-3.5" />
          <span>{downloadSuccess}</span>
        </div>
      )}

      {/* Main Content Area */}
      {activeTab === 'preview' ? (
        <div 
          className={`relative flex items-center justify-center overflow-auto p-4 sm:p-6 transition-colors duration-200 ${getCanvasBgClass()} ${
            isFullscreen ? 'flex-1 min-h-[400px]' : 'min-h-[260px] max-h-[550px]'
          }`}
        >
          <div 
            ref={svgWrapperRef}
            style={{ 
              transform: `scale(${zoomLevel})`,
              transformOrigin: 'center center',
              transition: 'transform 0.15s ease-out'
            }}
            className="flex items-center justify-center w-full max-w-full drop-shadow-sm select-none"
          >
            {svgPreviewUrl ? (
              <img
                src={svgPreviewUrl}
                alt={title || 'Vector drawing'}
                draggable={false}
                className="max-w-full h-auto block mx-auto select-none"
              />
            ) : (
              <span className="text-xs text-stone-400">Unable to render this vector drawing safely.</span>
            )}
          </div>
        </div>
      ) : (
        <div className="relative overflow-x-auto bg-stone-900 p-4 font-mono text-xs sm:text-sm text-stone-100 max-h-[420px] select-text">
          <pre className="m-0 leading-relaxed whitespace-pre-wrap break-all text-amber-200/90">
            {processedSvg}
          </pre>
        </div>
      )}

      {/* Footer Info */}
      <div className="flex items-center justify-between border-t border-stone-200/80 bg-stone-50 px-3.5 py-1.5 text-[11px] text-stone-500 font-sans">
        <span className="flex items-center gap-1">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>Vector Illustration Rendered</span>
        </span>
        <span>Crisp scalable vector graphic</span>
      </div>
    </div>
  );
}
export default VisualDrawingCard;
