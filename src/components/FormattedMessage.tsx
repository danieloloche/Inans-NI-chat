import React, { useState } from 'react';
import Markdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Copy, Check, CheckCircle2, Sparkles, ExternalLink, Terminal, Download, FileText, Image as ImageIcon, Maximize2, X, Table, Volume2, RefreshCw, AlertCircle, Loader2, Crosshair } from 'lucide-react';
import { ToolCitation, FileAttachment, InansDecisionData, ToolInvocation, VisualFeedbackPayload, VisualFeedbackStatusState } from '../types';
import { VisualDrawingCard } from './VisualDrawingCard';
import { AsciiArtCard } from './AsciiArtCard';
import { CodeBlock } from './CodeBlock';
import { BlurRevealImage } from './BlurRevealImage';
import { DecisionCard } from './DecisionCard';
import { ReasoningCard } from './ReasoningCard';
import { VisualFeedbackPanel } from './VisualFeedbackPanel';

interface FormattedMessageProps {
  content: string;
  role?: 'user' | 'model' | 'assistant' | 'other' | string;
  citations?: ToolCitation[];
  toolsUsed?: ToolInvocation[];
  attachments?: FileAttachment[];
  generatedImages?: string[];
  isGeneratingImage?: boolean;
  imagePrompt?: string;
  isSpeakingMessage?: boolean;
  activeSentenceText?: string;
  voiceSpeed?: number;
  hasUploadError?: boolean;
  isRetrying?: boolean;
  onRetryAttachment?: (attachmentId: string, attachment: FileAttachment) => void;
  onRetryMessage?: () => void;
  isErrorMessage?: boolean;
  canRetry?: boolean;
  onChangeVoiceSpeed?: (newSpeed: number) => void;
  onStopSpeaking?: () => void;
  voiceCommunicationStyle?: string;
  onCalmVoice?: () => void;
  onChangeVoiceCommunicationStyle?: (style: string, speedOverride?: number) => void;
  onRemixImage?: (imgUrl: string, prompt?: string) => void;
  isRemembered?: boolean;
  visualFeedback?: VisualFeedbackPayload;
  visualFeedbackStatusByUrl?: Record<string, VisualFeedbackStatusState>;
  onSubmitVisualFeedback?: (correctivePrompt: string, payload: VisualFeedbackPayload) => void;
  canSubmitVisualFeedback?: boolean;
  isStreaming?: boolean;
  nativeThoughts?: string;
}

const MOOD_BADGES: Record<string, { label: string; icon: string; bg: string; text: string; border: string }> = {
  soulful: { label: 'Soulful & Deep', icon: '🕊️', bg: 'bg-amber-50/90 dark:bg-amber-950/40', text: 'text-amber-800 dark:text-amber-300', border: 'border-amber-200/80 dark:border-amber-800/60' },
  calm: { label: 'Grounded & Calm', icon: '🌿', bg: 'bg-emerald-50/90 dark:bg-emerald-950/40', text: 'text-emerald-800 dark:text-emerald-300', border: 'border-emerald-200/80 dark:border-emerald-800/60' },
  energetic: { label: 'High Energy & Vibrant', icon: '⚡', bg: 'bg-orange-50/90 dark:bg-orange-950/40', text: 'text-orange-800 dark:text-orange-300', border: 'border-orange-200/80 dark:border-orange-800/60' },
  thoughtful: { label: 'Deep Contemplation', icon: '✨', bg: 'bg-purple-50/90 dark:bg-purple-950/40', text: 'text-purple-800 dark:text-purple-300', border: 'border-purple-200/80 dark:border-purple-800/60' },
  playful: { label: 'Playful Banter', icon: '💫', bg: 'bg-pink-50/90 dark:bg-pink-950/40', text: 'text-pink-800 dark:text-pink-300', border: 'border-pink-200/80 dark:border-pink-800/60' },
  comforting: { label: 'Heartfelt Comfort', icon: '💛', bg: 'bg-yellow-50/90 dark:bg-yellow-950/40', text: 'text-yellow-800 dark:text-yellow-300', border: 'border-yellow-200/80 dark:border-yellow-800/60' },
  inspiring: { label: 'Creative Spark', icon: '🎨', bg: 'bg-rose-50/90 dark:bg-rose-950/40', text: 'text-rose-800 dark:text-rose-300', border: 'border-rose-200/80 dark:border-rose-800/60' },
  focused: { label: 'Sharp & Focused', icon: '🎯', bg: 'bg-blue-50/90 dark:bg-blue-950/40', text: 'text-blue-800 dark:text-blue-300', border: 'border-blue-200/80 dark:border-blue-800/60' },
  happy: { label: 'Warm Joy', icon: '😊', bg: 'bg-amber-50/90 dark:bg-amber-950/40', text: 'text-amber-800 dark:text-amber-300', border: 'border-amber-200/80 dark:border-amber-800/60' },
  sad: { label: 'Holding Space', icon: '🕊️', bg: 'bg-stone-100/90 dark:bg-stone-800/50', text: 'text-stone-700 dark:text-stone-300', border: 'border-stone-200/80 dark:border-stone-700/60' },
  anxious: { label: 'Reassuring Peace', icon: '🍃', bg: 'bg-teal-50/90 dark:bg-teal-950/40', text: 'text-teal-800 dark:text-teal-300', border: 'border-teal-200/80 dark:border-teal-800/60' },
};

function isAsciiArtOrDiagram(lang: string, code: string): boolean {
  const explicitLanguages = ['ascii', 'asciiart', 'ascii-art', 'textart', 'text-art', 'diagram', 'boxart', 'ditaa', 'flowchart', 'draw'];
  if (explicitLanguages.includes(lang)) {
    return true;
  }

  const lines = code.trim().split('\n');
  if (lines.length < 3) return false;

  // Check for unicode box drawing characters
  const hasBoxUnicode = /[┌┐└┘├┤┬┴┼─│═║╔╗╚╝╠╣╦╩╬╭╮╯╰▲▼◀▶╱╲╳░▒▓█]/.test(code);
  if (hasBoxUnicode) return true;

  // Check for standard ASCII box / diagram connectors
  const hasAsciiBoxBorders = /\+[-=]{3,}\+|\+[-=]+\+|\|[-=]+\|/.test(code);
  const hasAsciiArrows = /(-->|<--|==>|<==|->|<-|\^|\| v \|)/.test(code);
  const hasAsciiDrawingPipes = (code.match(/\|\s+[^\n]+\s+\|/g) || []).length >= 2;
  const hasAsciiArtSymbols = (code.match(/[\/\\*#@~^%_]{4,}/g) || []).length >= 2;

  if (hasAsciiBoxBorders && (hasAsciiArrows || hasAsciiDrawingPipes)) {
    return true;
  }

  if (hasAsciiArtSymbols && lines.length >= 4) {
    return true;
  }

  return false;
}

export function FormattedMessage({ 
  content, 
  role, 
  citations, 
  toolsUsed,
  attachments, 
  generatedImages,
  isGeneratingImage = false,
  imagePrompt,
  isSpeakingMessage = false,
  activeSentenceText,
  voiceSpeed = 0.85,
  hasUploadError = false,
  isRetrying = false,
  onRetryAttachment,
  onRetryMessage,
  isErrorMessage = false,
  canRetry = true,
  onChangeVoiceSpeed,
  onStopSpeaking,
  voiceCommunicationStyle,
  onCalmVoice,
  onChangeVoiceCommunicationStyle,
  onRemixImage,
  isRemembered = false,
  visualFeedback,
  visualFeedbackStatusByUrl,
  onSubmitVisualFeedback,
  canSubmitVisualFeedback = true,
  isStreaming = false,
  nativeThoughts
}: FormattedMessageProps) {
  const resolveImageProvenance = (imgUrl: string) => {
    const matchedTool = toolsUsed?.find((t) => t.imageResult?.imageUrl === imgUrl);
    const origin: 'generated' | 'retrieved' =
      matchedTool?.imageResult?.origin ||
      (matchedTool?.tool === 'photo_search' || imgUrl.includes('/api/image-proxy') ? 'retrieved' : 'generated');
    const sourceName = matchedTool?.imageResult?.sourceName;
    const sourceUrl = matchedTool?.imageResult?.sourceUrl;
    const attribution = matchedTool?.imageResult?.attribution;
    const title = matchedTool?.imageResult?.title;
    const caption =
      origin === 'retrieved'
        ? sourceName
          ? `Retrieved Photo (${sourceName}) • Raster PNG/JPG`
          : 'Retrieved Photograph • Raster PNG/JPG'
        : 'Generated by Inans • Raster PNG/JPG';
    const filePrefix = origin === 'retrieved' ? 'inans-retrieved-photo' : 'inans-generated';
    return { origin, sourceName, sourceUrl, attribution, title, caption, filePrefix };
  };
  const [activeZoomImage, setActiveZoomImage] = useState<string | null>(null);
  const [visualFeedbackTargetUrl, setVisualFeedbackTargetUrl] = useState<string | null>(null);
  const [copiedAttachmentText, setCopiedAttachmentText] = useState(false);
  const [activePreviewAttachment, setActivePreviewAttachment] = useState<{
    url: string;
    name?: string;
    type?: string;
    extractedText?: string;
    size?: number;
  } | null>(null);

  const openPreview = (url: string, name?: string, type?: string, extractedText?: string, size?: number) => {
    setActivePreviewAttachment({ url, name, type, extractedText, size });
  };

  // Keyboard shortcut listener for ESC to close modals
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveZoomImage(null);
        setActivePreviewAttachment(null);
      }
    };
    if (activeZoomImage || activePreviewAttachment) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeZoomImage, activePreviewAttachment]);

  const downloadImage = async (url: string, filename = 'inans-creation.png', format?: 'png' | 'jpg') => {
    const inferExt = format || (filename.toLowerCase().endsWith('.jpg') || filename.toLowerCase().endsWith('.jpeg') ? 'jpg' : 'png');
    const targetMime = inferExt === 'jpg' ? 'image/jpeg' : 'image/png';
    const outName = filename.replace(/\.(png|jpe?g|webp)$/i, '') + `.${inferExt}`;

    const triggerDownload = (href: string, name: string) => {
      const a = document.createElement('a');
      a.href = href;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Fetch failed');
      const srcBlob = await response.blob();
      const srcObjectUrl = URL.createObjectURL(srcBlob);

      // Re-encode via canvas when converting to requested PNG or JPG format (or from WebP)
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.crossOrigin = 'anonymous';
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = srcObjectUrl;
        });

        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width || 512;
        canvas.height = img.naturalHeight || img.height || 512;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (targetMime === 'image/jpeg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const convertedBlob = await new Promise<Blob | null>((res) =>
            canvas.toBlob(res, targetMime, targetMime === 'image/jpeg' ? 0.95 : undefined)
          );
          if (convertedBlob) {
            const convertedUrl = URL.createObjectURL(convertedBlob);
            triggerDownload(convertedUrl, outName);
            setTimeout(() => {
              URL.revokeObjectURL(convertedUrl);
              URL.revokeObjectURL(srcObjectUrl);
            }, 1000);
            return;
          }
        }
      } catch {
        // Fall through to raw blob download if canvas conversion isn't supported
      }

      triggerDownload(srcObjectUrl, outName);
      setTimeout(() => URL.revokeObjectURL(srcObjectUrl), 1000);
    } catch {
      triggerDownload(url, outName);
    }
  };

  // Extract <thought>...</thought>, <think>...</think>, or <reasoning>...</reasoning>
  const thoughtMatch = content.match(/<(?:thought|think|reasoning)>([\s\S]*?)<\/(?:thought|think|reasoning)>/i);
  const thoughtContent = thoughtMatch ? thoughtMatch[1].trim() : null;
  const hasUnclosedThought = /<(?:thought|think|reasoning)>/i.test(content) && !/<\/(?:thought|think|reasoning)>/i.test(content);
  const unclosedThoughtPreview = hasUnclosedThought
    ? (content.match(/<(?:thought|think|reasoning)>([\s\S]*)$/i)?.[1]?.trim() || '')
    : '';
  
  // Extract <decision>...</decision> if present
  let decisionData: InansDecisionData | null = null;
  const decisionMatch = content.match(/<decision>([\s\S]*?)<\/decision>/i);
  if (decisionMatch) {
    try {
      const raw = decisionMatch[1].trim();
      decisionData = JSON.parse(raw);
    } catch {
      const text = decisionMatch[1].trim();
      const firstLine = text.split('\n')[0].replace(/^[-*#\s:]+/, '').trim();
      decisionData = {
        decision: firstLine || "Recommended Course of Action",
        confidence: "High Certainty",
        rationale: text,
      };
    }
  }

  // Clean thinking tags, decision tags, and normalize LaTeX delimiters for rehype-katex
  let cleanedContent = content
    .replace(/<(?:thought|think|reasoning)>[\s\S]*?<\/(?:thought|think|reasoning)>/gi, '')
    .replace(/<decision>[\s\S]*?<\/decision>/gi, '')
    .trim();
  
  // Strip unclosed <thought>/<decision> tail ONLY while actively streaming; once complete, preserve prose cleanly
  if (hasUnclosedThought) {
    if (isStreaming) {
      cleanedContent = cleanedContent.replace(/<(?:thought|think|reasoning)>[\s\S]*$/i, '').trim();
    } else {
      cleanedContent = cleanedContent.replace(/<\/?(?:thought|think|reasoning)>/gi, '').trim();
    }
  }
  if (/<decision>/i.test(cleanedContent) && !/<\/decision>/i.test(cleanedContent)) {
    if (isStreaming) {
      cleanedContent = cleanedContent.replace(/<decision>[\s\S]*$/i, '').trim();
    } else {
      cleanedContent = cleanedContent.replace(/<\/?decision>/gi, '').trim();
    }
  }

  // Normalize LaTeX math expressions: \[ ... \] to $$ ... $$ and \( ... \) to $ ... $
  cleanedContent = cleanedContent
    .replace(/\\\[([\s\S]*?)\\\]/g, '$$$$ $1 $$$$')
    .replace(/\\\(([\s\S]*?)\\\)/g, '$$ $1 $$');

  // Strip out internal pipeline diagrams and technical implementation flowcharts
  // (e.g. YOUR MESSAGE -> UNDERSTAND INTENT -> ... -> YOU .)
  cleanedContent = cleanedContent
    .replace(/```(?:code|ascii|text)?\s*(?:[0-9]+\s+)?YOUR MESSAGE[\s\S]*?IMAGE GENERATION MODEL[\s\S]*?YOU\s*\.?\s*```/gi, '')
    .replace(/(?:[0-9]+\s+)?YOUR MESSAGE\s*[\r\n]+\s*[↓|vV\s]+[\r\n]+\s*UNDERSTAND INTENT[\s\S]*?(?:[0-9]+\s+)?YOU\s*\.?/gi, '')
    .replace(/```(?:code|ascii|text)?\s*Inans NI[\s\S]*?Task \/ Tool Router[\s\S]*?Generated Image\s*```/gi, '')
    .replace(/Inans NI\s*[\r\n]+\s*[↓|vV\s]+[\r\n]+\s*AI Brain\s*[\r\n]+\s*[↓|vV\s]+[\r\n]+\s*Task \/ Tool Router[\s\S]*?Generated Image/gi, '')
    .trim();

  // Extract explicit [MOOD: ...] tag if present, then strip it from visible markdown
  const moodMatch = cleanedContent.match(/\[MOOD:\s*([^\]]+)\]/i);
  const detectedMoodKey = moodMatch ? moodMatch[1].trim().toLowerCase() : null;
  if (moodMatch) {
    cleanedContent = cleanedContent.replace(/\[MOOD:\s*([^\]]+)\]/gi, '').trim();
  }

  // Check if content contains raw standalone SVG blocks that aren't wrapped in code blocks
  const segments = React.useMemo(() => {
    const rawSvgRegex = /```[\s\S]*?```|(<svg[\s\S]*?<\/svg>)/gi;
    const parts: { type: 'markdown' | 'raw_svg'; text: string }[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = rawSvgRegex.exec(cleanedContent)) !== null) {
      if (match[1]) {
        if (match.index > lastIndex) {
          parts.push({ type: 'markdown', text: cleanedContent.substring(lastIndex, match.index) });
        }
        parts.push({ type: 'raw_svg', text: match[1] });
        lastIndex = match.index + match[0].length;
      }
    }

    if (lastIndex < cleanedContent.length) {
      parts.push({ type: 'markdown', text: cleanedContent.substring(lastIndex) });
    }

    return parts.length > 0 ? parts : [{ type: 'markdown' as const, text: cleanedContent }];
  }, [cleanedContent]);

  return (
    <div className={`space-y-2.5 max-w-full min-w-0 break-words [overflow-wrap:anywhere] transition-all duration-300 ${
      isSpeakingMessage ? 'ring-2 ring-orange-400/40 rounded-xl p-1 bg-orange-50/20' : ''
    }`}>
      {/* Real-time Voice Reading Active Indicator Banner */}
      {isSpeakingMessage && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-gradient-to-r from-orange-500/15 via-amber-500/10 to-orange-500/15 border border-orange-300/60 rounded-xl text-xs text-orange-950 shadow-2xs">
          <div className="flex items-center gap-2 min-w-0">
            <Volume2 className="w-4 h-4 text-orange-600 animate-pulse shrink-0" />
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 font-semibold text-[11px] text-orange-900 tracking-wide">
                <span>Reading with Natural Voice</span>
                <div className="flex items-center gap-0.5">
                  <span className="w-1 h-2.5 bg-orange-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1 h-3.5 bg-orange-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1 h-2 bg-amber-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  <span className="w-1 h-3 bg-orange-500 rounded-full animate-bounce" style={{ animationDelay: '450ms' }} />
                </div>
              </div>
              {activeSentenceText && (
                <p className="text-[10px] text-stone-600 italic truncate max-w-[200px] sm:max-w-xs md:max-w-md">
                  "{activeSentenceText}"
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {onCalmVoice && (
              <button
                type="button"
                onClick={() => {
                  if (voiceCommunicationStyle === 'calm' && onChangeVoiceCommunicationStyle) {
                    onChangeVoiceCommunicationStyle('auto', 1.0);
                  } else {
                    onCalmVoice();
                  }
                }}
                className={`px-2 py-1 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer shrink-0 ${
                  voiceCommunicationStyle === 'calm'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                    : 'bg-white/80 hover:bg-emerald-50 text-emerald-800 border-emerald-200/80'
                }`}
                title={voiceCommunicationStyle === 'calm' ? 'Calm voice active — click to return to Auto-Attuned' : 'Calm and soften Inans voice immediately'}
              >
                {voiceCommunicationStyle === 'calm' ? 'Calm On' : 'Calm Voice'}
              </button>
            )}
            {onChangeVoiceSpeed && (
              <div className="flex items-center gap-1 bg-white/70 backdrop-blur-xs border border-orange-200/80 rounded-lg p-0.5 shadow-2xs">
                {[
                  { speed: 0.75, label: '0.75x Slow' },
                  { speed: 0.85, label: '0.85x Calm' },
                  { speed: 1.0, label: '1.0x Normal' }
                ].map(item => (
                  <button
                    key={item.speed}
                    type="button"
                    onClick={() => onChangeVoiceSpeed(item.speed)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium transition-colors cursor-pointer ${
                      Math.abs(voiceSpeed - item.speed) < 0.04
                        ? 'bg-orange-500 text-white font-bold shadow-2xs'
                        : 'text-stone-600 hover:text-orange-900 hover:bg-orange-100/60'
                    }`}
                    title={`Set voice speed to ${item.label}`}
                  >
                    {item.label.split(' ')[0]}
                  </button>
                ))}
              </div>
            )}
            {onStopSpeaking && (
              <button
                type="button"
                onClick={onStopSpeaking}
                className="px-2 py-1 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-[10px] font-medium transition-colors shadow-2xs cursor-pointer shrink-0"
                title="Stop voice reader"
              >
                Stop
              </button>
            )}
          </div>
        </div>
      )}
      {/* Uploaded User Attachments */}
      {attachments && attachments.length > 0 && (
        <div className="space-y-2 mb-2">
          <div className="flex flex-wrap gap-2">
            {attachments.map((file) => {
              const isImg = file.type?.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name || '');
              const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
              const isCsv = file.type?.includes('csv') || file.name.toLowerCase().endsWith('.csv');
              const isCode = !isImg && !isPdf && !isCsv && (file.type?.includes('json') || file.type?.includes('xml') || file.name.includes('.'));
              const isFailed = file.status === 'error' || hasUploadError;
              const isProcessing = file.status === 'uploading' || isRetrying;
              const resolvedDataUrl = file.dataUrl || (file.base64Data ? `data:${file.type || (isImg ? 'image/jpeg' : isPdf ? 'application/pdf' : 'application/octet-stream')};base64,${file.base64Data}` : '');
              const isPruned = file.status === 'pruned' || (!resolvedDataUrl && !file.extractedText);

              if (isImg) {
                if (isPruned) {
                  return (
                    <div 
                      key={file.id} 
                      className="flex items-center gap-2 px-3 py-2 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/90 dark:bg-stone-900/60 text-stone-600 dark:text-stone-300 text-xs shadow-2xs"
                      title="Attachment asset cleared during Memory Cleanup to optimize device performance"
                    >
                      <ImageIcon className="w-4 h-4 text-stone-400 shrink-0" />
                      <span className="truncate max-w-[130px] font-medium">{file.name}</span>
                      <span className="text-[10px] font-semibold text-orange-700 dark:text-orange-300 bg-orange-100 dark:bg-orange-950/60 px-2 py-0.5 rounded-full border border-orange-200 dark:border-orange-800/60 shrink-0">
                        Memory Cleaned
                      </span>
                    </div>
                  );
                }

                return (
                  <div 
                    key={file.id} 
                    className={`group relative rounded-2xl overflow-hidden border bg-stone-100 dark:bg-stone-900 shadow-xs max-w-[200px] transition-all cursor-pointer hover:border-orange-400 ${
                      isFailed 
                        ? 'border-red-400 dark:border-red-800 ring-2 ring-red-300/60' 
                        : 'border-stone-300 dark:border-stone-700'
                    }`}
                    onClick={() => !isFailed && resolvedDataUrl && openPreview(resolvedDataUrl, file.name, file.type || 'image/jpeg', file.extractedText, file.size)}
                  >
                    <img
                      src={resolvedDataUrl}
                      alt={file.name}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        const parent = e.currentTarget.parentElement;
                        if (parent && !parent.querySelector('.img-error-fallback')) {
                          const fallback = document.createElement('div');
                          fallback.className = 'img-error-fallback h-24 sm:h-28 w-full flex flex-col items-center justify-center p-2 bg-stone-100 text-stone-500 text-center gap-1';
                          const svgNS = 'http://www.w3.org/2000/svg';
                          const svg = document.createElementNS(svgNS, 'svg');
                          svg.setAttribute('class', 'w-6 h-6 text-stone-400');
                          svg.setAttribute('fill', 'none');
                          svg.setAttribute('stroke', 'currentColor');
                          svg.setAttribute('viewBox', '0 0 24 24');
                          const pathEl = document.createElementNS(svgNS, 'path');
                          pathEl.setAttribute('stroke-linecap', 'round');
                          pathEl.setAttribute('stroke-linejoin', 'round');
                          pathEl.setAttribute('stroke-width', '2');
                          pathEl.setAttribute('d', 'M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z');
                          svg.appendChild(pathEl);
                          const label = document.createElement('span');
                          label.className = 'text-[10px] font-medium truncate max-w-full px-1 text-stone-600';
                          label.textContent = String(file.name || 'Attachment');
                          fallback.append(svg, label);
                          parent.prepend(fallback);
                        }
                      }}
                      className={`h-24 sm:h-28 w-full object-cover hover:opacity-90 transition-opacity ${
                        isFailed ? 'opacity-60 grayscale-20' : ''
                      }`}
                    />
                    
                    {/* Error / Retry Overlay */}
                    {isFailed && (
                      <div className="absolute inset-0 bg-stone-950/75 backdrop-blur-xs flex flex-col items-center justify-center p-2 text-center gap-1.5 z-10 animate-in fade-in">
                        <div className="flex items-center gap-1 text-red-400 text-[10px] font-bold">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>Upload Failed</span>
                        </div>
                        {onRetryAttachment && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRetryAttachment(file.id, file);
                            }}
                            className="px-2.5 py-1 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-[10px] font-bold flex items-center gap-1 shadow-md transition-all cursor-pointer active:scale-95"
                            title="Retry uploading this image"
                          >
                            <RefreshCw className={`w-3 h-3 ${isProcessing ? 'animate-spin' : ''}`} />
                            <span>Retry</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Active Uploading / Retrying Overlay */}
                    {isProcessing && !isFailed && (
                      <div className="absolute inset-0 bg-stone-950/60 backdrop-blur-2xs flex flex-col items-center justify-center gap-1 text-white z-10">
                        <Loader2 className="w-5 h-5 animate-spin text-orange-400" />
                        <span className="text-[9px] font-medium">Uploading...</span>
                      </div>
                    )}

                    <div className="absolute bottom-0 inset-x-0 bg-stone-950/70 backdrop-blur-xs px-2 py-0.5 text-[9px] text-white truncate flex items-center justify-between">
                      <span className="truncate">{file.name}</span>
                      <Maximize2 className="w-2.5 h-2.5 opacity-70 shrink-0 ml-1" />
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={file.id}
                  onClick={() => !isFailed && file.dataUrl && openPreview(file.dataUrl, file.name, file.type, file.extractedText, file.size)}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-2xl border shadow-xs text-xs transition-all ${
                    isFailed
                      ? 'bg-red-50/90 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-900 dark:text-red-200'
                      : 'bg-white/90 dark:bg-stone-900 border-stone-200 dark:border-stone-800 hover:border-orange-400 dark:hover:border-orange-500 cursor-pointer hover:shadow-2xs'
                  }`}
                  title="Click to view document"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {isPdf ? (
                      <FileText className="h-4 w-4 text-red-500 shrink-0" />
                    ) : isCsv ? (
                      <Table className="h-4 w-4 text-emerald-500 shrink-0" />
                    ) : isCode ? (
                      <Terminal className="h-4 w-4 text-blue-500 shrink-0" />
                    ) : (
                      <FileText className="h-4 w-4 text-orange-500 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="font-medium truncate max-w-[120px] sm:max-w-[150px] text-[11px] leading-tight text-stone-800 dark:text-stone-200">
                        {file.name}
                      </p>
                      <p className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5 flex items-center gap-1">
                        <span>{(file.size / 1024).toFixed(1)} KB</span>
                        <span className="text-orange-500 font-semibold">• Tap to view</span>
                        {isPruned && <span className="text-orange-600 dark:text-orange-400 font-semibold">• Memory cleaned</span>}
                        {isFailed && <span className="text-red-600 dark:text-red-400 font-bold">• Network error</span>}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!isFailed && file.dataUrl && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openPreview(file.dataUrl, file.name, file.type, file.extractedText, file.size);
                        }}
                        className="p-1 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-400 hover:text-orange-600 transition-colors cursor-pointer"
                        title="View document"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Single File Retry Button */}
                    {isFailed && onRetryAttachment && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRetryAttachment(file.id, file);
                        }}
                        disabled={isProcessing}
                        className="px-2 py-1 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-[10px] font-bold flex items-center gap-1 shrink-0 transition-all cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
                        title="Retry upload for this file"
                      >
                        <RefreshCw className={`w-3 h-3 ${isProcessing ? 'animate-spin' : ''}`} />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Whole Message Upload Failure Banner & Retry All */}
          {hasUploadError && (
            <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-red-100/90 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-red-900 dark:text-red-200 text-xs">
              <div className="flex items-center gap-1.5 min-w-0">
                <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                <span className="text-[11px] font-medium">Attachment upload interrupted due to network connection.</span>
              </div>
              {onRetryMessage && (
                <button
                  type="button"
                  onClick={onRetryMessage}
                  disabled={isRetrying || !canRetry}
                  className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold flex items-center gap-1 transition-all shrink-0 cursor-pointer shadow-xs disabled:opacity-50"
                  title="Try sending this message and attachments again"
                >
                  <RefreshCw className={`w-3 h-3 ${isRetrying ? 'animate-spin' : ''}`} />
                  <span>Try Again</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Collapsible Reasoning & Deliberation */}
      {(() => {
        const trimmedNative = (nativeThoughts || '').trim();
        const combinedThoughts =
          trimmedNative ||
          thoughtContent ||
          (hasUnclosedThought && isStreaming ? unclosedThoughtPreview : '');
        const isThinkingActive = Boolean(
          isStreaming &&
            !cleanedContent.trim() &&
            (trimmedNative.length > 0 || hasUnclosedThought)
        );
        if (!combinedThoughts && !isThinkingActive) return null;
        return (
          <ReasoningCard
            thoughtContent={combinedThoughts}
            isStreaming={isThinkingActive}
          />
        );
      })()}

      {/* Inans Autonomous Decision & Action Plan */}
      {decisionData && (
        <DecisionCard decision={decisionData} />
      )}

      {/* Active Visual Synthesis / Retrieval Indicator (Displays BEFORE textual answer) */}
      {isGeneratingImage && (!generatedImages || generatedImages.length === 0) && (
        <div className="my-2.5 p-3.5 sm:p-4 rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-950/40 via-stone-900 to-stone-950 text-white shadow-lg relative overflow-hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-amber-400 animate-spin" style={{ animationDuration: '3s' }} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold text-amber-300 tracking-wide uppercase">
                  {/retriev/i.test(imagePrompt || '')
                    ? 'Retrieving Real Photograph (PNG / JPG)'
                    : 'Generating Visual Raster (PNG / JPG)'}
                </p>
                <span className="inline-block w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              </div>
              <p className="text-[13px] text-stone-200 mt-0.5 truncate font-sans">
                {imagePrompt || "Inans is preparing your JPG/PNG raster visual..."}
              </p>
            </div>
          </div>
          <div className="mt-3 w-full bg-white/10 rounded-full h-1 overflow-hidden">
            <div className="bg-gradient-to-r from-amber-400 via-rose-400 to-orange-400 h-full w-2/3 animate-pulse" />
          </div>
        </div>
      )}

      {/* Images Gallery (Generated Artwork & Retrieved Photographs — both JPG/PNG raster format) */}
      {generatedImages && generatedImages.length > 0 && (
        <div className="my-2.5 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {generatedImages.map((imgUrl, idx) => {
              const prov = resolveImageProvenance(imgUrl);
              return (
                <BlurRevealImage
                  key={idx}
                  src={imgUrl}
                  origin={prov.origin}
                  alt={prov.title || prov.caption}
                  caption={prov.caption}
                  onOpenZoom={(url) => setActiveZoomImage(url)}
                  onDownload={(url, fname, fmt) => downloadImage(url, fname || `${prov.filePrefix}-${idx + 1}.${fmt || 'png'}`, fmt)}
                  onRemix={(url) => onRemixImage?.(url, content)}
                  onOpenVisualFeedback={
                    onSubmitVisualFeedback
                      ? (url) => setVisualFeedbackTargetUrl((prev) => (prev === url ? null : url))
                      : undefined
                  }
                  isVisualFeedbackOpen={visualFeedbackTargetUrl === imgUrl}
                  aspectRatioClass="h-64 sm:h-72"
                />
              );
            })}
          </div>

          {onSubmitVisualFeedback && (role === 'model' || role === 'assistant') && (() => {
            const firstMatchedStatus = generatedImages
              .map((u) => visualFeedbackStatusByUrl?.[u])
              .find(Boolean);
            return (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() =>
                    setVisualFeedbackTargetUrl((prev) =>
                      prev ? null : generatedImages[0]
                    )
                  }
                  disabled={!canSubmitVisualFeedback && !visualFeedbackTargetUrl}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-sans font-semibold border transition-colors cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${
                    visualFeedbackTargetUrl
                      ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                      : 'bg-white/90 hover:bg-orange-50 text-stone-700 border-stone-200/90 hover:border-orange-300'
                  }`}
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>
                    {visualFeedbackTargetUrl
                      ? 'Close Visual Feedback'
                      : 'Visual Feedback · Mark or circle region to fix'}
                  </span>
                </button>

                {!visualFeedbackTargetUrl && firstMatchedStatus && firstMatchedStatus.phase !== 'idle' && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-sans font-medium text-stone-600">
                    {firstMatchedStatus.phase === 'completed' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    ) : firstMatchedStatus.phase === 'failed' ? (
                      <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                    ) : (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-600" />
                    )}
                    <span>{firstMatchedStatus.statusText}</span>
                  </span>
                )}
              </div>
            );
          })()}

          {visualFeedbackTargetUrl && onSubmitVisualFeedback && (
            <VisualFeedbackPanel
              images={generatedImages.map((imgUrl) => {
                const prov = resolveImageProvenance(imgUrl);
                return {
                  url: imgUrl,
                  title: prov.title || prov.caption,
                  origin: prov.origin,
                };
              })}
              initialImageUrl={visualFeedbackTargetUrl}
              originalSubject={(() => {
                const activeTool = toolsUsed?.find((t) => t.imageResult?.imageUrl === visualFeedbackTargetUrl) || toolsUsed?.find((t) => t.imageResult?.title);
                if (activeTool?.queryOrInput) return activeTool.queryOrInput;
                if (activeTool?.imageResult?.title) return activeTool.imageResult.title;
                const headingMatch = content.match(/###\s*(?:Generated by Inans:|Retrieved Real Photograph:)\s*([^\n]+)/i);
                if (headingMatch?.[1]) return headingMatch[1].trim();
                return imagePrompt || '';
              })()}
              isSubmitting={!canSubmitVisualFeedback}
              correctionStatus={visualFeedbackStatusByUrl?.[visualFeedbackTargetUrl] || null}
              onClose={() => setVisualFeedbackTargetUrl(null)}
              onSubmitFeedback={(correctivePrompt, payload) => {
                onSubmitVisualFeedback(correctivePrompt, payload);
              }}
            />
          )}
        </div>
      )}

      {role === 'user' && visualFeedback && visualFeedback.regions.length > 0 && (
        <div className="mb-2 pb-2 border-b border-stone-200/70 text-[11px] font-sans text-stone-500 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="inline-flex items-center gap-1 font-semibold text-orange-700">
            <Crosshair className="w-3 h-3" />
            <span>Visual feedback</span>
          </span>
          <span>·</span>
          <span className="tabular-nums">
            {visualFeedback.regions.length} marked region{visualFeedback.regions.length === 1 ? '' : 's'}
          </span>
          {visualFeedback.regions.map((r, i) => (
            <span key={r.id} className="text-stone-600 tabular-nums">
              · {r.selectionMode === 'freehand' ? `Circled #${i + 1}` : `#${i + 1}`} {r.zone} ({r.xPct}%, {r.yPct}%)
              {r.issueType ? `: ${r.issueType}` : ''}
            </span>
          ))}
        </div>
      )}

      {segments.map((seg, sIdx) => {
        if (seg.type === 'raw_svg') {
          return (
            <VisualDrawingCard
              key={`raw-svg-${sIdx}`}
              svgContent={seg.text}
              title="Interactive Visual Drawing"
            />
          );
        }

        return (
          <div 
            key={`md-${sIdx}`} 
            className="markdown-body max-w-full min-w-0 break-words [overflow-wrap:anywhere] text-stone-900 responsive-message-text"
          >
            <Markdown
              remarkPlugins={[remarkMath]}
              rehypePlugins={[rehypeKatex]}
              components={{
                pre({ children }) {
                  return <>{children}</>;
                },
                p({ node, children }) {
                  const BLOCK_HAST_TAGS = new Set(['img', 'div', 'p', 'pre', 'table', 'ul', 'ol', 'blockquote', 'hr', 'section', 'article', 'figure', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
                  const hasBlockHastNode = (n: any): boolean => {
                    if (!n || typeof n !== 'object') return false;
                    if (n.type === 'element') {
                      if (BLOCK_HAST_TAGS.has(String(n.tagName || '').toLowerCase())) return true;
                      const cls = Array.isArray(n.properties?.className)
                        ? n.properties.className.join(' ')
                        : String(n.properties?.className || '');
                      if (/\b(?:katex-display|math-display)\b/.test(cls)) return true;
                      if (n.tagName === 'code') {
                        const codeTxt = Array.isArray(n.children)
                          ? n.children.map((c: any) => c?.value || '').join('')
                          : '';
                        if (/\blanguage-/.test(cls) || codeTxt.includes('\n')) return true;
                      }
                    }
                    return Array.isArray(n.children) && n.children.some(hasBlockHastNode);
                  };

                  const BLOCK_REACT_TYPES = new Set<any>(['div', 'p', 'pre', 'table', 'ul', 'ol', 'blockquote', 'hr', 'section', 'article', 'figure', BlurRevealImage, VisualDrawingCard, AsciiArtCard, CodeBlock]);
                  const hasBlockReactChild = (nodes: React.ReactNode): boolean => {
                    return React.Children.toArray(nodes).some((child) => {
                      if (!React.isValidElement(child)) return false;
                      if (BLOCK_REACT_TYPES.has(child.type)) return true;
                      const childProps = child.props as { className?: string; children?: React.ReactNode } | null;
                      if (childProps?.className && /\b(?:katex-display|math-display)\b/.test(childProps.className)) return true;
                      return childProps?.children ? hasBlockReactChild(childProps.children) : false;
                    });
                  };

                  if ((Array.isArray(node?.children) && node.children.some(hasBlockHastNode)) || hasBlockReactChild(children)) {
                    return (
                      <div className="mb-2.5 text-stone-900 leading-relaxed font-normal break-words [overflow-wrap:anywhere]">
                        {children}
                      </div>
                    );
                  }

                  return (
                    <p className="mb-2.5 text-stone-900 leading-relaxed font-normal break-words [overflow-wrap:anywhere]">
                      {children}
                    </p>
                  );
                },
                h1({ children }) {
                  return (
                    <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-stone-950 mt-3.5 mb-2 break-words [overflow-wrap:anywhere]">
                      {children}
                    </h1>
                  );
                },
                h2({ children }) {
                  return (
                    <h2 className="text-base sm:text-lg md:text-xl font-bold text-stone-950 mt-3 mb-1.5 break-words [overflow-wrap:anywhere]">
                      {children}
                    </h2>
                  );
                },
                h3({ children }) {
                  return (
                    <h3 className="text-sm sm:text-base md:text-lg font-bold text-stone-900 mt-2 mb-1 break-words [overflow-wrap:anywhere]">
                      {children}
                    </h3>
                  );
                },
                strong({ children }) {
                  return <strong className="font-bold text-stone-950 break-words [overflow-wrap:anywhere]">{children}</strong>;
                },
                code({ node, className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || '');
                  const lang = (match ? match[1] : '').toLowerCase();
                  const codeString = String(children).replace(/\n$/, '');
                  const isInline = !match && !codeString.includes('\n');

                  if (isInline) {
                    return (
                      <code
                        className="rounded-md bg-stone-200/90 px-1.5 py-0.5 font-mono text-[11px] sm:text-xs text-orange-950 font-semibold border border-stone-300/60 shadow-2xs break-words [overflow-wrap:anywhere] inline"
                        {...props}
                      >
                        {children}
                      </code>
                    );
                  }

                  // Detect SVG / Drawing illustration code
                  const containsSvg = codeString.includes('<svg') && codeString.includes('</svg>');
                  const isSvg = lang === 'svg' || ((lang === 'xml' || lang === 'html' || !lang) && containsSvg);

                  if (isSvg || containsSvg) {
                    return (
                      <VisualDrawingCard
                        svgContent={codeString}
                        originalLanguage={lang || 'svg'}
                        title="Interactive Visual Drawing"
                      />
                    );
                  }

                  // Detect ASCII Art & Visual Drawings
                  if (isAsciiArtOrDiagram(lang, codeString)) {
                    return (
                      <AsciiArtCard
                        content={codeString}
                        language={lang || 'ascii'}
                        title="ASCII Visual Art"
                      />
                    );
                  }

                  return (
                    <CodeBlock
                      language={lang || 'code'}
                      code={codeString}
                    />
                  );
                },
                blockquote({ children }) {
                  return (
                    <blockquote className="border-l-3 sm:border-l-4 border-orange-500 bg-orange-50/70 px-3 py-1.5 my-2 rounded-r-lg italic text-stone-800 text-xs sm:text-sm break-words [overflow-wrap:anywhere]">
                      {children}
                    </blockquote>
                  );
                },
                a({ href, children, ...props }) {
                  const raw = typeof href === 'string' ? href.trim() : '';
                  const safeHref =
                    raw &&
                    (/^(?:https?:|mailto:)/i.test(raw) ||
                      raw.startsWith('#') ||
                      (raw.startsWith('/') && !raw.startsWith('//')))
                      ? raw
                      : undefined;
                  if (!safeHref) {
                    return <span className="text-stone-700 break-all [overflow-wrap:anywhere]">{children}</span>;
                  }
                  return (
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-orange-600 hover:text-orange-700 underline underline-offset-2 break-all [overflow-wrap:anywhere] font-medium transition-colors"
                      {...props}
                    >
                      {children}
                    </a>
                  );
                },
                hr() {
                  return <hr className="my-3.5 border-stone-200/80" />;
                },
                ul({ children }) {
                  return <ul className="my-2 list-disc list-outside pl-4 sm:pl-5 space-y-1 text-stone-900 break-words [overflow-wrap:anywhere]">{children}</ul>;
                },
                ol({ children }) {
                  return <ol className="my-2 list-decimal list-outside pl-4 sm:pl-5 space-y-1 text-stone-900 break-words [overflow-wrap:anywhere]">{children}</ol>;
                },
                li({ children }) {
                  return <li className="text-stone-900 leading-relaxed break-words [overflow-wrap:anywhere]">{children}</li>;
                },
                table({ children }) {
                  return (
                    <div className="my-2.5 max-w-full overflow-x-auto rounded-xl border border-stone-200/90 bg-white/80 shadow-2xs">
                      <table className="min-w-full divide-y divide-stone-200 text-xs sm:text-sm">
                        {children}
                      </table>
                    </div>
                  );
                },
                th({ children }) {
                  return (
                    <th className="bg-stone-100/90 px-3 py-2 text-left font-semibold text-stone-900 text-xs sm:text-sm whitespace-nowrap">
                      {children}
                    </th>
                  );
                },
                td({ children }) {
                  return (
                    <td className="px-3 py-2 border-t border-stone-200/80 text-stone-900 text-xs sm:text-sm break-words [overflow-wrap:anywhere]">
                      {children}
                    </td>
                  );
                },
                img({ src, alt }) {
                  const rawSrc = typeof src === 'string' ? src.trim() : '';
                  const isSafeSrc =
                    rawSrc &&
                    (/^https?:\/\//i.test(rawSrc) ||
                      (rawSrc.startsWith('/') && !rawSrc.startsWith('//')) ||
                      rawSrc.startsWith('blob:') ||
                      /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,/i.test(rawSrc));
                  if (!isSafeSrc) return null;
                  return (
                    <BlurRevealImage
                      src={rawSrc}
                      alt={alt || 'Visual creation'}
                      caption={alt || 'Visual Artwork'}
                      onOpenZoom={(url) => setActiveZoomImage(url)}
                      onDownload={(url, filename, fmt) => downloadImage(url, filename, fmt)}
                      onRemix={onRemixImage ? (url) => onRemixImage(url, alt || content) : undefined}
                      className="my-3"
                      aspectRatioClass="min-h-[16rem] max-h-[30rem]"
                    />
                  );
                }
              }}
            >
              {seg.text}
            </Markdown>
          </div>
        );
      })}

      {/* Active Streaming Indicator while writing a response */}
      {isStreaming && role !== 'user' && (
        <div className="flex items-center gap-1.5 pt-1 text-[11px] font-sans font-medium text-orange-600/90">
          <span className="inline-block w-1.5 h-3.5 rounded-xs bg-orange-500 animate-pulse" />
          <span>Writing complete response...</span>
        </div>
      )}

      {/* Dynamic Soul / Mood Energy Indicator if detected */}
      {detectedMoodKey && MOOD_BADGES[detectedMoodKey] && role !== 'user' && (
        <div className="mt-2.5 flex items-center gap-1.5">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-sans font-medium border shadow-2xs ${MOOD_BADGES[detectedMoodKey].bg} ${MOOD_BADGES[detectedMoodKey].text} ${MOOD_BADGES[detectedMoodKey].border}`}>
            <span>{MOOD_BADGES[detectedMoodKey].icon}</span>
            <span>{MOOD_BADGES[detectedMoodKey].label}</span>
          </span>
        </div>
      )}

      {/* Implanted in Inans Memory indicator badge */}
      {isRemembered && (
        <div className="mt-2.5 flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-sans font-semibold border shadow-2xs bg-amber-50/90 text-amber-800 border-amber-200/80">
            <Sparkles className="w-3 h-3 text-amber-500 fill-amber-400" />
            <span>Implanted in Inans Memory</span>
          </span>
        </div>
      )}

      {/* Subtle discreet source links if citations were gathered */}
      {citations && citations.length > 0 && (
        <div className="mt-2.5 pt-2 border-t border-stone-200/60 flex flex-wrap items-center gap-1.5 text-[10px] sm:text-[11px] text-stone-500">
          <span className="font-medium text-stone-600">Sources:</span>
          {citations
            .filter((c) => {
              const raw = typeof c?.url === 'string' ? c.url.trim() : '';
              return /^https?:\/\//i.test(raw);
            })
            .slice(0, 4)
            .map((c, i) => (
            <a
              key={i}
              href={c.url.trim()}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 hover:text-stone-900 transition-colors max-w-[130px] sm:max-w-[180px]"
            >
              <span className="truncate">{c.title || c.domain}</span>
              <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-60" />
            </a>
          ))}
        </div>
      )}

      {/* Prominent Try Again Callout on Failed / Error Replies */}
      {isErrorMessage && onRetryMessage && (
        <div className="mt-3 pt-2.5 border-t border-rose-200/70 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-stone-600 font-sans">
            Didn&apos;t go through? Give this message another shot.
          </span>
          <button
            type="button"
            onClick={onRetryMessage}
            disabled={isRetrying || !canRetry}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-sans font-semibold shadow-xs transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Try generating this response again"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? 'animate-spin' : ''}`} />
            <span>{isRetrying ? 'Trying Again...' : 'Try Again'}</span>
          </button>
        </div>
      )}

      {/* Mobile-Friendly Fullscreen Lightbox Modal */}
      {activeZoomImage && (
        <div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/95 p-3 sm:p-6 backdrop-blur-md animate-in fade-in duration-200 select-none"
          onClick={() => setActiveZoomImage(null)}
          role="dialog"
          aria-modal="true"
        >
          {/* Top floating bar with prominent accessible close button */}
          <div className="fixed top-4 right-4 z-[110] flex items-center gap-2">
            <button
              onClick={() => setActiveZoomImage(null)}
              className="p-2.5 rounded-full bg-stone-900/95 text-white hover:bg-stone-800 transition-colors border border-white/20 shadow-2xl cursor-pointer active:scale-95"
              title="Close image view"
              type="button"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {(() => {
            const zoomProv = resolveImageProvenance(activeZoomImage);
            return (
              <div 
                className="relative max-w-5xl w-full max-h-[92vh] flex flex-col items-center justify-center"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="relative max-h-[80vh] flex items-center justify-center overflow-hidden rounded-2xl bg-stone-950 p-1 border border-white/10 shadow-2xl">
                  <img
                    src={activeZoomImage}
                    alt={zoomProv.title || 'Full preview'}
                    className="max-h-[75vh] sm:max-h-[80vh] w-auto max-w-full rounded-xl object-contain"
                    style={{
                      imageRendering: '-webkit-optimize-contrast',
                      filter: 'contrast(1.03) saturate(1.02) brightness(1.01)',
                    }}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-stone-300">
                  <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 font-medium">
                    {zoomProv.caption}
                  </span>
                  {zoomProv.attribution && (
                    <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10">
                      {zoomProv.attribution}
                    </span>
                  )}
                  {zoomProv.sourceUrl && (
                    <a
                      href={zoomProv.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-200 hover:bg-sky-500/30 border border-sky-400/30 transition-colors"
                    >
                      Source Page
                    </a>
                  )}
                </div>
                
                <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={() => downloadImage(activeZoomImage, `${zoomProv.filePrefix}-${Date.now()}.png`, 'png')}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-stone-800 text-white text-xs sm:text-sm font-semibold hover:bg-stone-700 border border-white/20 transition-colors shadow-lg cursor-pointer active:scale-95 min-h-[44px]"
                    type="button"
                  >
                    <Download className="h-4 w-4" />
                    <span>Save PNG</span>
                  </button>
                  <button
                    onClick={() => downloadImage(activeZoomImage, `${zoomProv.filePrefix}-${Date.now()}.jpg`, 'jpg')}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 text-white text-xs sm:text-sm font-semibold hover:bg-orange-500 transition-colors shadow-lg cursor-pointer active:scale-95 min-h-[44px]"
                    type="button"
                  >
                    <Download className="h-4 w-4" />
                    <span>Save JPG</span>
                  </button>
                  {onSubmitVisualFeedback && (role === 'model' || role === 'assistant') && (
                    <button
                      onClick={() => {
                        const target = activeZoomImage;
                        setActiveZoomImage(null);
                        setVisualFeedbackTargetUrl(target);
                      }}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 text-stone-950 text-xs sm:text-sm font-semibold hover:bg-amber-400 transition-colors shadow-lg cursor-pointer active:scale-95 min-h-[44px]"
                      type="button"
                    >
                      <Crosshair className="h-4 w-4" />
                      <span>Visual Feedback</span>
                    </button>
                  )}
                  <a
                    href={activeZoomImage}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/15 text-white text-xs sm:text-sm font-medium hover:bg-white/25 transition-colors backdrop-blur-md border border-white/20 cursor-pointer active:scale-95 min-h-[44px]"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>Open in Full Quality Tab</span>
                  </a>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Fullscreen Interactive Document & Attachment Preview Modal */}
      {activePreviewAttachment && (
        <div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/90 p-3 sm:p-6 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setActivePreviewAttachment(null)}
          role="dialog"
          aria-modal="true"
        >
          {/* Top floating bar with prominent accessible close button */}
          <div className="fixed top-4 right-4 z-[110] flex items-center gap-2">
            <button
              onClick={() => setActivePreviewAttachment(null)}
              className="p-2.5 rounded-full bg-stone-900/95 text-white hover:bg-stone-800 transition-colors border border-white/20 shadow-2xl cursor-pointer active:scale-95"
              title="Close viewer"
              type="button"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div
            className="relative max-w-4xl w-full max-h-[92vh] flex flex-col bg-stone-900 border border-stone-700/80 rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-stone-800 bg-stone-950/90 text-white">
              <div className="flex items-center gap-2.5 min-w-0">
                {activePreviewAttachment.type?.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg)$/i.test(activePreviewAttachment.name || '') ? (
                  <ImageIcon className="w-5 h-5 text-orange-400 shrink-0" />
                ) : activePreviewAttachment.type === 'application/pdf' || (activePreviewAttachment.name || '').toLowerCase().endsWith('.pdf') ? (
                  <FileText className="w-5 h-5 text-red-400 shrink-0" />
                ) : (
                  <Terminal className="w-5 h-5 text-blue-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm truncate max-w-[200px] sm:max-w-md">
                    {activePreviewAttachment.name || 'Uploaded File'}
                  </h3>
                  <p className="text-[11px] text-stone-400 flex items-center gap-2">
                    {activePreviewAttachment.size ? <span>{(activePreviewAttachment.size / 1024).toFixed(1)} KB</span> : null}
                    <span className="font-mono text-[10px] text-orange-400 uppercase tracking-wide">
                      {activePreviewAttachment.type || 'Document'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 pr-8">
                {activePreviewAttachment.extractedText && (
                  <button
                    type="button"
                    onClick={() => {
                      if (activePreviewAttachment.extractedText) {
                        navigator.clipboard.writeText(activePreviewAttachment.extractedText);
                        setCopiedAttachmentText(true);
                        setTimeout(() => setCopiedAttachmentText(false), 2000);
                      }
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium border border-stone-700 transition-colors cursor-pointer"
                    title="Copy document text"
                  >
                    {copiedAttachmentText ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedAttachmentText ? 'Copied' : 'Copy Text'}</span>
                  </button>
                )}

                {activePreviewAttachment.url && (
                  <button
                    type="button"
                    onClick={() => downloadImage(activePreviewAttachment.url, activePreviewAttachment.name || 'document')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold shadow-md transition-colors cursor-pointer active:scale-95"
                    title="Download file"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Save</span>
                  </button>
                )}
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-auto max-h-[72vh] p-3 sm:p-5 bg-stone-950 flex flex-col items-center justify-center">
              {activePreviewAttachment.type?.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg)$/i.test(activePreviewAttachment.name || '') ? (
                <div className="relative max-h-full flex items-center justify-center">
                  {activePreviewAttachment.url ? (
                    <img
                      src={activePreviewAttachment.url}
                      alt={activePreviewAttachment.name || 'Uploaded preview'}
                      className="max-h-[68vh] w-auto max-w-full rounded-xl object-contain shadow-xl"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        const parent = e.currentTarget.parentElement;
                        if (parent && !parent.querySelector('.preview-error-fallback')) {
                          const fb = document.createElement('div');
                          fb.className = 'preview-error-fallback flex flex-col items-center justify-center p-6 text-stone-300 text-center gap-2';
                          const span = document.createElement('span');
                          span.className = 'text-xs text-stone-400';
                          span.textContent = 'Image preview unavailable for direct rendering';
                          fb.appendChild(span);
                          parent.appendChild(fb);
                        }
                      }}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-6 text-stone-300 text-center gap-2">
                      <ImageIcon className="w-12 h-12 text-stone-600" />
                      <p className="text-xs text-stone-400">Image context is loaded and active in conversation</p>
                    </div>
                  )}
                </div>
              ) : activePreviewAttachment.type === 'application/pdf' || (activePreviewAttachment.name || '').toLowerCase().endsWith('.pdf') ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-stone-900/90 rounded-2xl border border-stone-800 text-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
                    <FileText className="w-8 h-8" />
                  </div>
                  <div className="max-w-md">
                    <h4 className="text-base font-semibold text-stone-100 truncate">
                      {activePreviewAttachment.name || 'PDF Document'}
                    </h4>
                    <p className="text-xs text-stone-400 mt-1">
                      {activePreviewAttachment.size ? `${(activePreviewAttachment.size / 1024).toFixed(1)} KB • ` : ''}
                      Portable Document Format (PDF)
                    </p>
                    <p className="text-xs text-stone-500 mt-2">
                      Inans has access to read and analyze this document. You can open the full high-resolution PDF directly in your browser or download it.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
                    {activePreviewAttachment.url && (
                      <button
                        type="button"
                        onClick={() => {
                          const openViaLink = (targetHref: string) => {
                            const a = document.createElement('a');
                            a.href = targetHref;
                            a.target = '_blank';
                            a.rel = 'noopener noreferrer';
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                          };
                          try {
                            const url = activePreviewAttachment.url;
                            if (url.startsWith('data:')) {
                              const b64 = url.split(',')[1];
                              const byteChars = atob(b64);
                              const byteNums = new Array(byteChars.length);
                              for (let i = 0; i < byteChars.length; i++) byteNums[i] = byteChars.charCodeAt(i);
                              const blob = new Blob([new Uint8Array(byteNums)], { type: 'application/pdf' });
                              const blobUrl = URL.createObjectURL(blob);
                              openViaLink(blobUrl);
                              setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
                              return;
                            }
                            openViaLink(url);
                          } catch {
                            openViaLink(activePreviewAttachment.url);
                          }
                        }}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold shadow-lg transition-colors cursor-pointer active:scale-95 min-h-[42px]"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Open PDF in Full Viewer</span>
                      </button>
                    )}

                    {activePreviewAttachment.url && (
                      <button
                        type="button"
                        onClick={() => downloadImage(activePreviewAttachment.url, activePreviewAttachment.name || 'document.pdf')}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium border border-stone-700 transition-colors cursor-pointer active:scale-95 min-h-[42px]"
                      >
                        <Download className="w-4 h-4" />
                        <span>Download PDF</span>
                      </button>
                    )}
                  </div>

                  {activePreviewAttachment.extractedText && (
                    <div className="w-full mt-4 text-left max-h-48 overflow-auto rounded-xl bg-stone-950 border border-stone-800/80 p-3 font-mono text-[11px] text-stone-300 whitespace-pre-wrap select-text">
                      <div className="text-[10px] uppercase font-bold text-stone-500 tracking-wider mb-1.5 pb-1 border-b border-stone-800">
                        Extracted Document Text Preview:
                      </div>
                      {activePreviewAttachment.extractedText}
                    </div>
                  )}
                </div>
              ) : activePreviewAttachment.extractedText ? (
                <div className="w-full max-h-[68vh] overflow-auto rounded-xl bg-stone-900 border border-stone-800 p-4 font-mono text-xs text-stone-200 whitespace-pre-wrap leading-relaxed select-text">
                  {activePreviewAttachment.extractedText}
                </div>
              ) : (
                <div className="py-12 flex flex-col items-center justify-center text-center gap-3">
                  <FileText className="w-12 h-12 text-stone-500" />
                  <p className="text-sm font-medium text-stone-300">
                    {activePreviewAttachment.name}
                  </p>
                  <p className="text-xs text-stone-500 max-w-sm">
                    This file is ready for analysis with Inans. You can download it directly to view in your system applications.
                  </p>
                  {activePreviewAttachment.url && (
                    <button
                      type="button"
                      onClick={() => downloadImage(activePreviewAttachment.url, activePreviewAttachment.name || 'download')}
                      className="mt-2 flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold cursor-pointer shadow-md"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download File</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
