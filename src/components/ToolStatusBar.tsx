import { Globe, Share2, Terminal, Sparkles } from 'lucide-react';
import { ActiveToolsConfig } from '../types';

interface ToolStatusBarProps {
  activeTools: ActiveToolsConfig;
  onToggleTool: (tool: keyof ActiveToolsConfig) => void;
  onQuickToolPrompt?: (promptText: string) => void;
}

export function ToolStatusBar({ activeTools, onToggleTool, onQuickToolPrompt }: ToolStatusBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-stone-100/80 dark:bg-stone-900/80 border-b border-stone-200/60 dark:border-stone-800/60 text-xs select-none">
      <div className="flex items-center gap-1.5">
        <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400 mr-1 flex items-center gap-1">
          <Sparkles className="h-3 w-3 text-amber-500" />
          Tools:
        </span>

        {/* Web Search Toggle */}
        <button
          type="button"
          onClick={() => onToggleTool('webSearch')}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
            activeTools.webSearch
              ? 'bg-sky-100 text-sky-800 border border-sky-300 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800 shadow-2xs'
              : 'bg-stone-200/60 text-stone-500 hover:text-stone-700 dark:bg-stone-800/60 dark:text-stone-400'
          }`}
          title="Toggle Web Search grounding & real-time citations"
        >
          <Globe className="h-3 w-3" />
          <span>Web Search</span>
          {activeTools.webSearch && <span className="h-1.5 w-1.5 rounded-full bg-sky-500 animate-pulse"></span>}
        </button>

        {/* Social Search Toggle */}
        <button
          type="button"
          onClick={() => onToggleTool('socialSearch')}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
            activeTools.socialSearch
              ? 'bg-violet-100 text-violet-800 border border-violet-300 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800 shadow-2xs'
              : 'bg-stone-200/60 text-stone-500 hover:text-stone-700 dark:bg-stone-800/60 dark:text-stone-400'
          }`}
          title="Toggle Social Search across Reddit, X, YouTube, LinkedIn"
        >
          <Share2 className="h-3 w-3" />
          <span>Social Search</span>
          {activeTools.socialSearch && <span className="h-1.5 w-1.5 rounded-full bg-violet-500 animate-pulse"></span>}
        </button>

        {/* Code + Data Toggle */}
        <button
          type="button"
          onClick={() => onToggleTool('codeData')}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
            activeTools.codeData
              ? 'bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800 shadow-2xs'
              : 'bg-stone-200/60 text-stone-500 hover:text-stone-700 dark:bg-stone-800/60 dark:text-stone-400'
          }`}
          title="Toggle Sandboxed Code & Math/Data Interpreter"
        >
          <Terminal className="h-3 w-3" />
          <span>Code + Data</span>
          {activeTools.codeData && <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse"></span>}
        </button>
      </div>

      {/* Quick Tool Prompts Shortcuts */}
      {onQuickToolPrompt && (
        <div className="hidden sm:flex items-center gap-1.5 text-[10px] text-stone-500 dark:text-stone-400">
          <span className="opacity-80">Try:</span>
          <button
            type="button"
            onClick={() => onQuickToolPrompt('Search the latest tech news today and summarize citations')}
            className="hover:underline text-sky-600 dark:text-sky-400 cursor-pointer"
          >
            "Latest news"
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => onQuickToolPrompt('What are people on Reddit and Twitter saying about AI coding tools?')}
            className="hover:underline text-violet-600 dark:text-violet-400 cursor-pointer"
          >
            "Social sentiment"
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => onQuickToolPrompt('Calculate compound interest on $10,000 at 7% for 15 years with monthly compounding')}
            className="hover:underline text-amber-600 dark:text-amber-400 cursor-pointer"
          >
            "Run calculation"
          </button>
        </div>
      )}
    </div>
  );
}
