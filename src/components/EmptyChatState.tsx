import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Brain,
  Code2,
  Compass,
  Heart,
  Mic,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { InansLogo3D } from './InansLogo3D';
import {
  getDynamicWelcomingMessage,
  rotateWelcomingMessage,
} from '../utils/dynamicGreetings';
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
  detail: string;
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
  { id: 'planner', label: 'Planner', icon: Compass },
];

const MODE_STARTERS: Record<CognitiveMode, StarterPrompt[]> = {
  companion: [
    {
      title: 'Talk something through',
      detail: 'Sort out what is weighing on you today',
      prompt: 'Help me sort out my thoughts on something that has been weighing on my mind today.',
    },
    {
      title: 'Find steady perspective',
      detail: 'Calm clarity when things feel rushed',
      prompt: 'Give me a calm, honest perspective when everything feels like it is moving too fast.',
    },
    {
      title: 'Plan a lighter day',
      detail: 'Match tasks to your real energy',
      prompt: 'Help me organize today around energy and focus so I finish what matters without burning out.',
    },
    {
      title: 'Reflect on progress',
      detail: 'Notice a small win worth keeping',
      prompt: 'I want to reflect on a small step forward I took recently and keep the momentum going.',
    },
  ],
  reasoning: [
    {
      title: 'Weigh a tough decision',
      detail: 'Compare options and honest trade-offs',
      prompt: 'Help me compare two options clearly with real trade-offs, blind spots, and what matters most.',
    },
    {
      title: 'First-principles breakdown',
      detail: 'Explain a hard idea from the ground up',
      prompt: 'Break down a complex topic from first principles in plain, clear language with examples.',
    },
    {
      title: 'Spot hidden flaws',
      detail: 'Stress-test an idea or assumption',
      prompt: 'Critique an idea I am working on—point out weak assumptions and stronger alternatives.',
    },
    {
      title: 'Research a live topic',
      detail: 'Gather sources and highlight uncertainty',
      prompt: 'Help me research a current topic using reliable primary sources and highlight what is still uncertain.',
    },
  ],
  creative: [
    {
      title: 'Write an opening scene',
      detail: 'Atmospheric fiction with strong voice',
      prompt: 'Write an atmospheric short opening scene set during a quiet rainstorm that pulls the reader in.',
    },
    {
      title: 'Sharpen a rough draft',
      detail: 'Tighter phrasing that sounds natural',
      prompt: 'Help me rewrite a rough draft so it sounds sharper, warmer, and more unmistakably human.',
    },
    {
      title: 'Pitch fresh directions',
      detail: 'Three distinct brand or project angles',
      prompt: 'Brainstorm three distinctive, memorable creative directions for a new brand or project.',
    },
    {
      title: 'Frame a visual scene',
      detail: 'Lighting, composition, and grounded mood',
      prompt: 'Help me design a grounded visual concept with strong composition, lighting, and mood.',
    },
  ],
  coder: [
    {
      title: 'Trace a tricky bug',
      detail: 'Isolate root cause before patching',
      prompt: 'Help me trace the root cause of a bug methodically and fix it cleanly without side effects.',
    },
    {
      title: 'Architect a feature',
      detail: 'Clean boundaries before writing code',
      prompt: 'Walk me through a clean, maintainable architecture for a full-stack feature before we write code.',
    },
    {
      title: 'Review my code',
      detail: 'Edge cases, security, and clarity',
      prompt: 'Review my code for edge cases, security risks, readability, and simpler patterns.',
    },
    {
      title: 'Build a component',
      detail: 'Complete React & TypeScript output',
      prompt: 'Build a complete, responsive React and TypeScript component with clean state handling.',
    },
  ],
  planner: [
    {
      title: 'Map out the week',
      detail: 'Turn scattered goals into clear priorities',
      prompt: 'Turn my scattered goals into a calm, realistic plan for the week with clear priorities.',
    },
    {
      title: 'Break down a project',
      detail: 'Concrete milestones you can start today',
      prompt: 'Break a big goal into small, concrete milestones I can start making progress on today.',
    },
    {
      title: 'Design a steady habit',
      detail: 'A routine that holds on busy days',
      prompt: 'Help me design a realistic daily routine I can actually stick with on busy days.',
    },
    {
      title: 'Clear a bottleneck',
      detail: 'Find what slows work down and simplify',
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
  const initialGreeting = useMemo(() => getDynamicWelcomingMessage(userName), [userName]);
  const [rotatedSubtitle, setRotatedSubtitle] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const headline = initialGreeting.headline;
  const subtitle = rotatedSubtitle ?? initialGreeting.subtitle;
  const starters = MODE_STARTERS[selectedMode] || MODE_STARTERS.companion;
  const modeSubline = MODE_SUBLINE[selectedMode] || MODE_SUBLINE.companion;

  const handleRefreshGreeting = () => {
    const next = rotateWelcomingMessage(userName, subtitle);
    setRotatedSubtitle(next.subtitle);
    setRefreshTick((t) => t + 1);
  };

  if (isTyping) {
    return null;
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Welcome"
      className="w-full max-w-3xl mx-auto min-h-[54vh] flex flex-col items-center justify-center px-4 sm:px-6 pt-6 pb-8 sm:py-12 select-none"
    >
      {/* Calm Greeting Focal Anchor */}
      <div className="flex flex-col items-center text-center w-full max-w-xl mb-7 sm:mb-9">
        <button
          type="button"
          onClick={onOpenSplash}
          aria-label="Open inans welcome view"
          className="mb-5 rounded-[20px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F5] transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97]"
        >
          <InansLogo3D
            size="sm"
            interactive={true}
            showAura={false}
            showSparkles={false}
            showSheen={true}
          />
        </button>

        <h1 className="font-serif font-semibold text-stone-900 tracking-tight text-balance text-[clamp(2rem,5vw,3.15rem)] leading-[1.1] mb-3">
          {headline}
        </h1>

        <div className="flex items-center justify-center gap-1.5 max-w-lg">
          <motion.p
            key={subtitle}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="font-sans text-[15px] sm:text-[17px] text-stone-600 leading-relaxed text-balance"
          >
            {subtitle}
          </motion.p>
          <button
            type="button"
            onClick={handleRefreshGreeting}
            aria-label="Refresh greeting prompt"
            title="New prompt"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-stone-500 hover:text-stone-800 hover:bg-stone-200/50 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60"
          >
            <motion.span
              key={refreshTick}
              initial={refreshTick > 0 ? { rotate: -140 } : false}
              animate={{ rotate: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            </motion.span>
          </button>
        </div>

        <p className="text-xs text-stone-500 mt-2">
          {modeSubline}
        </p>
      </div>

      {/* Airy Single-Line Mindset Switcher with Sliding Active Indicator */}
      {onSelectMode && (
        <div
          role="radiogroup"
          aria-label="Conversation mindset"
          className="w-full max-w-xl flex items-center justify-start sm:justify-center gap-1 overflow-x-auto pb-1 mb-5 border-b border-stone-200/80"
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
                className={`relative flex items-center gap-1.5 min-h-[44px] px-3.5 text-[13px] whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60 rounded-t-lg ${
                  isSelected
                    ? 'text-stone-950 font-semibold'
                    : 'text-stone-500 hover:text-stone-900 font-medium'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isSelected ? 'text-orange-600' : 'text-stone-400'
                  }`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
                {isSelected && (
                  <motion.span
                    layoutId="welcome-active-mode-line"
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    aria-hidden="true"
                    className="absolute inset-x-2 -bottom-px h-[2px] bg-stone-900 rounded-full"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Clean Single-Elevation Starter Grid */}
      {onQuickPrompt && (
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 mb-6">
          {starters.map((item) => (
            <button
              key={`${selectedMode}-${item.title}`}
              type="button"
              onClick={() => onQuickPrompt(item.prompt)}
              className="group w-full min-h-[68px] text-left px-4 py-3.5 rounded-2xl bg-white/90 hover:bg-white border border-stone-200/80 hover:border-stone-300 transition-all duration-150 cursor-pointer flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60"
            >
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-stone-900 leading-snug truncate">
                  {item.title}
                </p>
                <p className="text-[13px] text-stone-500 leading-snug truncate mt-0.5">
                  {item.detail}
                </p>
              </div>
              <ArrowUpRight
                className="w-4 h-4 text-stone-400 group-hover:text-orange-600 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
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
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl text-[13px] font-medium text-stone-600 hover:text-stone-950 hover:bg-stone-200/55 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60"
        >
          <Mic className="w-4 h-4 text-orange-600 shrink-0" aria-hidden="true" />
          <span>Start voice conversation</span>
        </button>
      )}
    </motion.section>
  );
}
