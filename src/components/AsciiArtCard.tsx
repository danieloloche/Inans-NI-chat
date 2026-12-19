import { useState, useRef, useMemo } from 'react';
import { 
  Terminal, 
  Copy, 
  Check, 
  Download, 
  Image as ImageIcon, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  Minimize2, 
  Sparkles, 
  Layers, 
  WrapText
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type AsciiTheme = 'dark' | 'amber' | 'matrix' | 'blueprint' | 'light' | 'sunset';

interface AsciiArtCardProps {
  content: string;
  language?: string;
  title?: string;
}

export function AsciiArtCard({ content, language = 'ascii', title }: AsciiArtCardProps) {
  const [copied, setCopied] = useState(false);
  const [theme, setTheme] = useState<AsciiTheme>('dark');
  const [fontSizeIndex, setFontSizeIndex] = useState<number>(1); // 0: 10px, 1: 12px, 2: 14px, 3: 16px, 4: 18px
  const [wrapLines, setWrapLines] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const preRef = useRef<HTMLPreElement>(null);

  const fontSizes = ['text-[10px]', 'text-xs', 'text-sm', 'text-base', 'text-lg'];
  const fontSizesPx = [10, 12, 14, 16, 18];

  // Clean the ASCII text content
  const cleanContent = useMemo(() => {
    return content.replace(/^\n+|\n+$/g, '');
  }, [content]);

  // Calculate statistics (lines, max width)
  const stats = useMemo(() => {
    const lines = cleanContent.split('\n');
    const lineCount = lines.length;
    const maxCols = Math.max(...lines.map(l => l.length), 0);
    return { lineCount, maxCols };
  }, [cleanContent]);

  // Theme styling definitions
  const themeStyles: Record<AsciiTheme, {
    bg: string;
    text: string;
    border: string;
    headerBg: string;
    accent: string;
    canvasBgColor: string; // for PNG export
    canvasTextColor: string;
  }> = {
    dark: {
      bg: 'bg-stone-900',
      text: 'text-stone-200',
      border: 'border-stone-800',
      headerBg: 'bg-stone-950/90',
      accent: 'text-orange-400',
      canvasBgColor: '#1c1917',
      canvasTextColor: '#e7e5e4'
    },
    amber: {
      bg: 'bg-amber-950/95',
      text: 'text-amber-300 drop-shadow-[0_0_2px_rgba(251,191,36,0.4)]',
      border: 'border-amber-900/60',
      headerBg: 'bg-amber-950',
      accent: 'text-amber-400',
      canvasBgColor: '#2b1a09',
      canvasTextColor: '#fcd34d'
    },
    matrix: {
      bg: 'bg-black',
      text: 'text-emerald-400 drop-shadow-[0_0_2px_rgba(52,211,153,0.4)]',
      border: 'border-emerald-950',
      headerBg: 'bg-stone-950',
      accent: 'text-emerald-400',
      canvasBgColor: '#050a06',
      canvasTextColor: '#34d399'
    },
    blueprint: {
      bg: 'bg-slate-950',
      text: 'text-cyan-300 drop-shadow-[0_0_1px_rgba(103,232,249,0.3)]',
      border: 'border-cyan-900/60',
      headerBg: 'bg-slate-900',
      accent: 'text-cyan-400',
      canvasBgColor: '#091526',
      canvasTextColor: '#67e8f9'
    },
    light: {
      bg: 'bg-stone-50',
      text: 'text-stone-800',
      border: 'border-stone-300/80',
      headerBg: 'bg-stone-200/80',
      accent: 'text-orange-600',
      canvasBgColor: '#fafaf9',
      canvasTextColor: '#292524'
    },
    sunset: {
      bg: 'bg-stone-950',
      text: 'text-rose-300',
      border: 'border-rose-950',
      headerBg: 'bg-stone-900',
      accent: 'text-rose-400',
      canvasBgColor: '#190a10',
      canvasTextColor: '#fda4af'
    }
  };

  const currentTheme = themeStyles[theme];

  // Handle Copy
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cleanContent);
      setCopied(true);
      setStatusMessage('ASCII copied to clipboard!');
      setTimeout(() => {
        setCopied(false);
        setStatusMessage(null);
      }, 2000);
    } catch (err) {
      console.error('Failed to copy ASCII', err);
    }
  };

  // Download as text file
  const handleDownloadTxt = () => {
    try {
      const blob = new Blob([cleanContent], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `inans-ascii-art-${Date.now()}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setStatusMessage('Saved as .txt file');
      setTimeout(() => setStatusMessage(null), 2500);
    } catch (err) {
      console.error('Failed to download TXT', err);
    }
  };

  // Export as High-Resolution PNG Image
  const handleExportPng = () => {
    try {
      const lines = cleanContent.split('\n');
      const lineHeightPx = 20;
      const charWidthPx = 10;
      const padding = 32;

      const maxCols = Math.max(...lines.map(l => l.length), 20);
      const width = Math.max(maxCols * charWidthPx + padding * 2, 400);
      const height = lines.length * lineHeightPx + padding * 2 + 40; // extra space for header/footer

      const canvas = document.createElement('canvas');
      const scale = 2; // high-res retina scale
      canvas.width = width * scale;
      canvas.height = height * scale;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.scale(scale, scale);

      // Background fill
      ctx.fillStyle = currentTheme.canvasBgColor;
      ctx.fillRect(0, 0, width, height);

      // Subtle decorative border
      ctx.strokeStyle = theme === 'light' ? '#e7e5e4' : '#292524';
      ctx.lineWidth = 1;
      ctx.strokeRect(12, 12, width - 24, height - 24);

      // Top title bar in image
      ctx.fillStyle = theme === 'light' ? '#78716c' : '#a8a29e';
      ctx.font = 'bold 11px "Courier New", Courier, monospace';
      ctx.fillText(`inans • ASCII Visual Art (${stats.lineCount} lines × ${stats.maxCols} cols)`, padding, 26);

      // Monospace character rendering
      ctx.fillStyle = currentTheme.canvasTextColor;
      ctx.font = '13px "Courier New", Courier, "Lucida Console", Consolas, monospace';
      ctx.textBaseline = 'top';

      lines.forEach((line, index) => {
        ctx.fillText(line, padding, padding + 20 + index * lineHeightPx);
      });

      // Bottom footer in image
      ctx.fillStyle = theme === 'light' ? '#a8a29e' : '#57534e';
      ctx.font = '9px "Courier New", Courier, monospace';
      ctx.fillText('Generated by inans (Natural Intelligence)', padding, height - 16);

      const pngUrl = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.href = pngUrl;
      downloadLink.download = `inans-ascii-diagram-${Date.now()}.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);

      setStatusMessage('Exported as PNG image!');
      setTimeout(() => setStatusMessage(null), 2500);
    } catch (err) {
      console.error('Failed to export PNG', err);
    }
  };

  const increaseFontSize = () => {
    setFontSizeIndex(prev => Math.min(prev + 1, fontSizes.length - 1));
  };

  const decreaseFontSize = () => {
    setFontSizeIndex(prev => Math.max(prev - 1, 0));
  };

  const resetFontSize = () => {
    setFontSizeIndex(1);
  };

  return (
    <div 
      ref={containerRef}
      className={cn(
        "my-3 w-full rounded-2xl border shadow-md transition-all duration-200 overflow-hidden flex flex-col max-w-full",
        currentTheme.bg,
        currentTheme.border,
        isFullscreen && "fixed inset-2 sm:inset-6 z-50 shadow-2xl flex flex-col"
      )}
    >
      {/* Top Header Controls */}
      <div className={cn(
        "flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 border-b text-xs select-none",
        currentTheme.headerBg,
        currentTheme.border
      )}>
        {/* Title & Stats */}
        <div className="flex items-center gap-2 min-w-0">
          <div className={cn("p-1 rounded-md bg-stone-800/60 shrink-0", currentTheme.accent)}>
            <Layers className="h-3.5 w-3.5" />
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            <span className={cn("font-bold uppercase tracking-wider text-[11px] sm:text-xs truncate", theme === 'light' ? 'text-stone-800' : 'text-stone-200')}>
              {title || 'ASCII Visual Art'}
            </span>
            <span className={cn("hidden sm:inline-block px-1.5 py-0.5 rounded text-[10px] font-mono", theme === 'light' ? 'bg-stone-300 text-stone-700' : 'bg-stone-800 text-stone-400')}>
              {stats.lineCount}L × {stats.maxCols}C
            </span>
          </div>
        </div>

        {/* Toolbar Action Buttons */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 ml-auto">
          {/* Theme Selector Pills */}
          <div className="hidden xs:flex items-center gap-0.5 p-0.5 rounded-lg bg-stone-850 border border-stone-800/80">
            {(['dark', 'amber', 'matrix', 'blueprint', 'light', 'sunset'] as AsciiTheme[]).map((t) => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className={cn(
                  "px-1.5 py-0.5 text-[10px] rounded font-mono uppercase transition-colors cursor-pointer",
                  theme === t 
                    ? "bg-orange-500 text-white font-bold" 
                    : "text-stone-400 hover:text-stone-200 hover:bg-stone-800"
                )}
                title={`${t} theme`}
              >
                {t[0]}
              </button>
            ))}
          </div>

          {/* Zoom In / Out */}
          <div className="flex items-center rounded-lg border border-stone-800 bg-stone-900/80 p-0.5">
            <button
              onClick={decreaseFontSize}
              disabled={fontSizeIndex === 0}
              className="p-1 text-stone-400 hover:text-stone-200 disabled:opacity-30 transition-colors cursor-pointer"
              title="Decrease font size"
            >
              <ZoomOut className="h-3 w-3" />
            </button>
            <span className="px-1 text-[10px] font-mono text-stone-400">
              {fontSizesPx[fontSizeIndex]}px
            </span>
            <button
              onClick={increaseFontSize}
              disabled={fontSizeIndex === fontSizes.length - 1}
              className="p-1 text-stone-400 hover:text-stone-200 disabled:opacity-30 transition-colors cursor-pointer"
              title="Increase font size"
            >
              <ZoomIn className="h-3 w-3" />
            </button>
          </div>

          {/* Wrap Toggle */}
          <button
            onClick={() => setWrapLines(!wrapLines)}
            className={cn(
              "flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer",
              wrapLines 
                ? "bg-orange-500/20 text-orange-400 border border-orange-500/30" 
                : "text-stone-400 hover:text-stone-200 hover:bg-stone-800"
            )}
            title={wrapLines ? "Disable word wrap (strict grid)" : "Enable soft word wrap"}
          >
            <WrapText className="h-3 w-3" />
            <span className="hidden sm:inline text-[10px]">Wrap</span>
          </button>

          {/* Copy Button */}
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-stone-300 hover:text-white bg-stone-800/80 hover:bg-stone-700 transition-colors cursor-pointer"
            title="Copy raw ASCII"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            <span className="text-[10px]">{copied ? 'Copied' : 'Copy'}</span>
          </button>

          {/* Export PNG */}
          <button
            onClick={handleExportPng}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-stone-300 hover:text-white bg-stone-800/80 hover:bg-stone-700 transition-colors cursor-pointer"
            title="Export as Image (PNG)"
          >
            <ImageIcon className="h-3 w-3 text-orange-400" />
            <span className="hidden sm:inline text-[10px]">PNG</span>
          </button>

          {/* Download TXT */}
          <button
            onClick={handleDownloadTxt}
            className="p-1 rounded-md text-stone-400 hover:text-stone-200 hover:bg-stone-800 transition-colors cursor-pointer"
            title="Save as .txt file"
          >
            <Download className="h-3.5 w-3.5" />
          </button>

          {/* Fullscreen Toggle */}
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1 rounded-md text-stone-400 hover:text-stone-200 hover:bg-stone-800 transition-colors cursor-pointer"
            title={isFullscreen ? "Exit fullscreen" : "Fullscreen view"}
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Status Toast Banner */}
      {statusMessage && (
        <div className="bg-orange-500/20 border-b border-orange-500/30 px-3 py-1 text-[11px] text-orange-300 font-medium text-center flex items-center justify-center gap-1.5 animate-fadeIn">
          <Sparkles className="h-3 w-3 text-orange-400" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Monospace ASCII Canvas */}
      <div 
        className={cn(
          "relative flex-1 p-3 sm:p-5 overflow-auto custom-scrollbar select-text",
          isFullscreen ? "max-h-[calc(100vh-140px)]" : "max-h-[550px]"
        )}
      >
        <pre
          ref={preRef}
          className={cn(
            "m-0 p-0 font-mono leading-[1.2] tracking-tight selection:bg-orange-500 selection:text-white transition-all duration-150",
            currentTheme.text,
            fontSizes[fontSizeIndex],
            wrapLines ? "whitespace-pre-wrap break-words" : "whitespace-pre overflow-x-auto"
          )}
          style={{
            fontFamily: "'Courier New', Courier, 'Lucida Console', Consolas, 'Fira Code', monospace",
            fontVariantLigatures: 'none'
          }}
        >
          {cleanContent}
        </pre>
      </div>

      {/* Footer Info & Mobile Actions */}
      <div className={cn(
        "flex items-center justify-between px-3 sm:px-4 py-1.5 border-t text-[10px] font-mono select-none",
        currentTheme.headerBg,
        currentTheme.border,
        theme === 'light' ? 'text-stone-600' : 'text-stone-400'
      )}>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1">
            <Terminal className="h-3 w-3 opacity-70" />
            <span>Format: {language.toUpperCase()} Art</span>
          </span>
          <span className="opacity-40">•</span>
          <span>Grid Monospace</span>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={resetFontSize}
            className="hover:underline opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
            title="Reset font size"
          >
            Reset view
          </button>
        </div>
      </div>
    </div>
  );
}
