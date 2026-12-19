import { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Brain,
  Code2,
  Heart,
  Mic,
  Sparkles,
} from 'lucide-react';
import { InansLogo3D } from './InansLogo3D';
import { getDynamicWelcomingMessage } from '../utils/dynamicGreetings';
import { CognitiveMode } from '../types';

interface EmptyChatStateProps {
  userName?: string;
  isTyping?: boolean;
  selectedMode?: CognitiveMode;
  onSelectMode?: (mode: CognitiveMode) => void;
  onQuickPrompt?: (prompt: string) => void;
  onStartVoice?: () => void;
  onOpenSplash?: () => void;
}

interface StarterPrompt {
  title: string;
  prompt: string;
}

const MODE_TABS: Array<{
  id: CognitiveMode;
  label: string;
  icon: typeof Heart;
}> = [
  { id: 'companion', label: 'Soulful', icon: Heart },
  { id: 'reasoning', label: 'Reasoning', icon: Brain },
  { id: 'creative', label: 'Creative', icon: Sparkles },
  { id: 'coder', label: 'Coder', icon: Code2 },
];

const MODE_STARTERS: Record<CognitiveMode, StarterPrompt[]> = {
  companion: [
    {
      title: 'Talk something through',
      prompt: 'Help me sort out my thoughts on something that has been weighing on my mind today.',
    },
    {
      title: 'Gentle perspective',
      prompt: 'Give me a calm, honest perspective when everything feels like it is moving too fast.',
    },
    {
      title: 'Plan a lighter day',
      prompt: 'Help me organize today around energy and focus so I finish what matters without burning out.',
    },
    {
      title: 'Celebrate a small win',
      prompt: 'I want to reflect on a small step forward I took recently and keep the momentum going.',
    },
  ],
  reasoning: [
    {
      title: 'Weigh a tough decision',
      prompt: 'Help me compare two options clearly with real trade-offs, blind spots, and what matters most.',
    },
    {
      title: 'First-principles breakdown',
      prompt: 'Break down a complex topic from first principles in plain, clear language with examples.',
    },
    {
      title: 'Spot hidden flaws',
      prompt: 'Critique an idea I am working on—point out weak assumptions and stronger alternatives.',
    },
    {
      title: 'Research & summarize',
      prompt: 'Help me research a current topic using reliable primary sources and highlight what is still uncertain.',
    },
  ],
  creative: [
    {
      title: 'Craft a vivid story',
      prompt: 'Write an atmospheric short opening scene set during a quiet rainstorm that pulls the reader in.',
    },
    {
      title: 'Sharpen my writing',
      prompt: 'Help me rewrite a rough draft so it sounds sharper, warmer, and more unmistakably human.',
    },
    {
      title: 'Original concept pitch',
      prompt: 'Brainstorm three distinctive, memorable creative directions for a new brand or project.',
    },
    {
      title: 'Design a visual scene',
      prompt: 'Help me design a grounded visual concept with strong composition, lighting, and mood.',
    },
  ],
  coder: [
    {
      title: 'Debug a tricky issue',
      prompt: 'Help me trace the root cause of a bug methodically and fix it cleanly without side effects.',
    },
    {
      title: 'Design clean architecture',
      prompt: 'Walk me through a clean, maintainable architecture for a full-stack feature before we write code.',
    },
    {
      title: 'Review & tighten code',
      prompt: 'Review my code for edge cases, security risks, readability, and simpler patterns.',
    },
    {
      title: 'Build from scratch',
      prompt: 'Build a complete, responsive React and TypeScript component with clean state handling.',
    },
  ],
  planner: [
    {
      title: 'Map out the week',
      prompt: 'Turn my scattered goals into a calm, realistic plan for the week with clear priorities.',
    },
    {
      title: 'Break down a project',
      prompt: 'Break a big goal into small, concrete milestones I can start making progress on today.',
    },
    {
      title: 'Build a steady habit',
      prompt: 'Help me design a realistic daily routine I can actually stick with on busy days.',
    },
    {
      title: 'Clear a bottleneck',
      prompt: 'Identify what is slowing down my current project and give me the simplest path forward.',
    },
  ],
};

const MODE_SUBLINE: Record<CognitiveMode, string> = {
  companion: 'Warm conversation · Quiet reflection · Everyday clarity',
  reasoning: 'First principles · Honest trade-offs · Deep analysis',
  creative: 'Original voice · Storycraft · Visual imagination',
  coder: 'Clean systems · Exact debugging · End-to-end builds',
  planner: 'Clear priorities · Steady rhythm · Practical steps',
};

export function EmptyChatState({
  userName,
  isTyping = false,
  selectedMode = 'companion',
  onSelectMode,
  onQuickPrompt,
  onStartVoice,
  onOpenSplash,
}: EmptyChatStateProps) {
  const welcoming = useMemo(() => {
    return getDynamicWelcomingMessage(userName);
  }, [userName]);

  const starters = MODE_STARTERS[selectedMode] || MODE_STARTERS.companion;
  const modeSubline = MODE_SUBLINE[selectedMode] || MODE_SUBLINE.companion;

  // Hide completely while user is typing so the canvas stays open and distraction-free
  if (isTyping) {
    return null;
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Welcome"
      className="w-full max-w-2xl mx-auto min-h-[52vh] flex flex-col items-center justify-center px-4 sm:px-6 pt-4 pb-8 sm:py-10 select-none"
    >
      {/* Calm Centered Emblem — no pulsing orbital rings or floating dots */}
      <button
        type="button"
        onClick={onOpenSplash}
        aria-label="Replay inans welcome screen"
        className="mb-5 rounded-[28px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F5] transition-transform duration-200 active:scale-[0.97]"
      >
        <InansLogo3D
          size="md"
          interactive={true}
          showAura={false}
          showSparkles={false}
          showSheen={true}
        />
      </button>

      {/* Editorial Serif Greeting & Balanced Subtitle */}
      <div className="text-center space-y-2.5 max-w-lg mb-6 sm:mb-7">
        <h1 className="font-serif font-semibold text-stone-900 tracking-tight text-balance text-[clamp(1.875rem,4.5vw,2.625rem)] leading-[1.15]">
          {welcoming.headline}
        </h1>
        <p className="font-sans text-[15px] sm:text-base text-stone-600 leading-relaxed text-balance">
          {welcoming.subtitle}
        </p>
        <p className="text-xs text-stone-500 tracking-normal pt-0.5">
          {modeSubline}
        </p>
      </div>

      {/* Unified Segmented Mindset Selector */}
      {onSelectMode && (
        <div
          role="radiogroup"
          aria-label="Conversation mindset"
          className="w-full max-w-md grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-xl bg-stone-200/65 mb-5"
        >
          {MODE_TABS.map((tab) => {
            const isSelected = selectedMode === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelectMode(tab.id)}
                className={`flex items-center justify-center gap-1.5 min-h-[44px] px-2.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60 ${
                  isSelected
                    ? 'bg-white text-stone-900 shadow-xs font-semibold'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-white/60'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isSelected ? 'text-orange-600' : 'text-stone-500'
                  }`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Clean Single-Elevation Starter Grid */}
      {onQuickPrompt && (
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5">
          {starters.map((item) => (
            <button
              key={`${selectedMode}-${item.title}`}
              type="button"
              onClick={() => onQuickPrompt(item.prompt)}
              className="group w-full min-h-[60px] text-left px-4 py-3.5 rounded-2xl bg-white border border-stone-200/85 hover:border-orange-300/90 hover:bg-orange-50/30 transition-colors cursor-pointer flex items-start justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="text-[13.5px] font-semibold text-stone-900 leading-snug">
                  {item.title}
                </p>
                <p className="text-xs text-stone-500 leading-relaxed line-clamp-2">
                  {item.prompt}
                </p>
              </div>
              <ArrowUpRight
                className="w-4 h-4 text-stone-400 group-hover:text-orange-600 shrink-0 mt-0.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      )}

      {/* Quiet Secondary Voice Entry */}
      {onStartVoice && (
        <button
          type="button"
          onClick={onStartVoice}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl text-xs font-semibold text-stone-700 hover:text-stone-950 hover:bg-stone-200/55 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60"
        >
          <Mic className="w-3.5 h-3.5 text-orange-600 shrink-0" aria-hidden="true" />
          <span>Speak with inans</span>
        </button>
      )}
    </motion.section>
  );
}
