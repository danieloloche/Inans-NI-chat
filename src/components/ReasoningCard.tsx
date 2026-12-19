import React, { useState } from 'react';
import { ChevronRight, Copy, Check, Loader2, Sparkles } from 'lucide-react';

interface ReasoningCardProps {
  thoughtContent: string;
  isStreaming?: boolean;
}

function renderThoughtParagraphs(text: string): React.ReactNode {
  const blocks = text
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block, bIdx) => {
    const headingMatch = block.match(/^\*\*([^*]+)\*\*\s*(.*)$/s);
    if (headingMatch) {
      const heading = headingMatch[1].trim();
      const rest = headingMatch[2].trim();
      return (
        <div key={bIdx} className="space-y-1">
          <p className="text-[11.5px] font-semibold text-stone-700 dark:text-stone-200 tracking-tight">
            {heading}
          </p>
          {rest && (
            <p className="text-[12px] leading-relaxed text-stone-600 dark:text-stone-400 whitespace-pre-wrap">
              {rest}
            </p>
          )}
        </div>
      );
    }
    return (
      <p
        key={bIdx}
        className="text-[12px] leading-relaxed text-stone-600 dark:text-stone-400 whitespace-pre-wrap"
      >
        {block}
      </p>
    );
  });
}

export function ReasoningCard({ thoughtContent, isStreaming = false }: ReasoningCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const trimmed = (thoughtContent || '').trim();
  if (!trimmed && !isStreaming) return null;

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!trimmed) return;
    try {
      await navigator.clipboard.writeText(trimmed);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard access unavailable
    }
  };

  return (
    <div className="mb-2.5 font-sans">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          className="inline-flex items-center gap-1.5 py-0.5 text-left text-[12px] font-medium text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200 transition-colors cursor-pointer select-none"
        >
          {isStreaming ? (
            <Loader2 className="h-3.5 w-3.5 text-orange-500 animate-spin shrink-0" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 text-stone-400 dark:text-stone-500 shrink-0" />
          )}
          <span className={isStreaming ? 'text-stone-700 dark:text-stone-200' : undefined}>
            {isStreaming ? 'Thinking' : 'Thought process'}
          </span>
          <ChevronRight
            className={`h-3.5 w-3.5 text-stone-400 transition-transform duration-200 shrink-0 ${
              isExpanded ? 'rotate-90' : ''
            }`}
          />
        </button>

        {isExpanded && trimmed && (
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition-colors cursor-pointer"
            title="Copy thoughts"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-600" />
                <span className="text-emerald-600">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        )}
      </div>

      {isExpanded && (
        <div className="mt-1.5 ml-1.5 pl-3 border-l-2 border-stone-200/90 dark:border-stone-700/80 space-y-2 break-words [overflow-wrap:anywhere]">
          {trimmed ? (
            renderThoughtParagraphs(trimmed)
          ) : (
            <p className="text-[12px] text-stone-400 italic">Working through the problem...</p>
          )}
        </div>
      )}
    </div>
  );
}
