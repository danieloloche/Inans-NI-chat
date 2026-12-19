import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import type { CognitiveMode, ToolInvocation, ToolType } from '../types';

interface InansThinkingIndicatorProps {
  avatarSrc: string;
  cognitiveMode?: CognitiveMode;
  activeTool?: ToolInvocation;
  isGeneratingImage?: boolean;
  hasStartedStreaming?: boolean;
}

const MODE_PHASES: Record<CognitiveMode, string[]> = {
  companion: [
    'Listening closely to your heart',
    'Gathering thoughtful perspectives',
    'Shaping a warm, grounded reply',
  ],
  reasoning: [
    'Tracing logic from first principles',
    'Cross-checking evidence & nuance',
    'Structuring a clear synthesis',
  ],
  coder: [
    'Inspecting architecture & edge cases',
    'Verifying clean implementation paths',
    'Composing reliable code & explanation',
  ],
  creative: [
    'Exploring expressive imagery & form',
    'Blending original ideas & tone',
    'Polishing every creative detail',
  ],
  planner: [
    'Breaking down priorities & timing',
    'Sequencing clear next steps',
    'Organizing an actionable path',
  ],
};

const TOOL_STATUS_LABELS: Partial<Record<ToolType, string>> = {
  web_search: 'Searching live sources across the web',
  web_browser: 'Reading full webpage context',
  social_search: 'Exploring community & social insights',
  academic_search: 'Checking scholarly & peer-reviewed sources',
  scholarly_docs: 'Reviewing technical & academic literature',
  wikipedia: 'Verifying reference knowledge',
  code_data: 'Running data & computational checks',
  python_interpreter: 'Executing Python analysis',
  data_transformer: 'Transforming structured data',
  calculator: 'Computing exact calculations',
  image_gen: 'Composing your raster visual',
  photo_search: 'Searching photographic references',
  gmail_workspace: 'Reading connected Gmail context',
  google_calendar: 'Checking Google Calendar schedule',
  google_contacts: 'Looking up Google Contacts',
  weather: 'Checking live weather conditions',
  finance: 'Reviewing financial market data',
  world_clock: 'Checking world time & dates',
  file_search: 'Searching your workspace files',
  file_reader: 'Reading file contents',
  code_grep: 'Searching code across files',
  file_editor: 'Updating workspace file',
  file_writer: 'Saving file to workspace',
  link_verifier: 'Verifying live source links',
  personal_context: 'Recalling personal memory context',
  decision_matrix: 'Weighing options & trade-offs',
  action_planner: 'Mapping concrete action steps',
  pure_reasoning: 'Reasoning deeply across domains',
  dialectical_analysis: 'Evaluating multiple perspectives',
  interactive_artifact: 'Building interactive view',
  automation: 'Managing workflow automation',
  plugin_integration: 'Connecting to integration',
  computer_use: 'Running requested action',
  function_calling: 'Inspecting available tools',
  knowledge_domain: 'Synthesizing knowledge across domains',
  memory_recall: 'Recalling memory, summaries & past conversations',
};

const HARMONIC_BARS = [
  { baseScale: 0.45, peakScale: 1.0, duration: 1.15, delay: 0 },
  { baseScale: 0.35, peakScale: 0.88, duration: 0.95, delay: 0.14 },
  { baseScale: 0.52, peakScale: 1.0, duration: 1.25, delay: 0.28 },
  { baseScale: 0.32, peakScale: 0.84, duration: 1.05, delay: 0.42 },
  { baseScale: 0.42, peakScale: 0.96, duration: 1.2, delay: 0.18 },
];

const THINKING_LETTERS = ['t', 'h', 'i', 'n', 'k', 'i', 'n', 'g'];

export const InansThinkingIndicator: React.FC<InansThinkingIndicatorProps> = ({
  avatarSrc,
  cognitiveMode = 'companion',
  activeTool,
  isGeneratingImage = false,
  hasStartedStreaming = false,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [phaseIndex, setPhaseIndex] = useState(0);

  const phases = useMemo(
    () => MODE_PHASES[cognitiveMode] || MODE_PHASES.companion,
    [cognitiveMode]
  );

  useEffect(() => {
    setPhaseIndex(0);
    if (prefersReducedMotion) return;
    const interval = window.setInterval(() => {
      setPhaseIndex((prev) => (prev + 1) % phases.length);
    }, 2600);
    return () => window.clearInterval(interval);
  }, [phases, prefersReducedMotion]);

  const activeStatusLine = useMemo(() => {
    if (isGeneratingImage) {
      return 'Painting & refining high-resolution visual';
    }
    if (activeTool && activeTool.status === 'running') {
      return (
        TOOL_STATUS_LABELS[activeTool.tool] ||
        'Synthesizing insights across knowledge domains'
      );
    }
    if (hasStartedStreaming) {
      return 'Refining the rest of the response';
    }
    return phases[phaseIndex] || phases[0];
  }, [activeTool, hasStartedStreaming, isGeneratingImage, phaseIndex, phases]);

  return (
    <motion.div
      id="inans-thinking-indicator"
      role="status"
      aria-live="polite"
      aria-label="Inans is thinking"
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="flex items-center gap-3.5 py-1.5"
    >
      {/* Living Avatar Halo & Dual Counter-Orbiting Resonance */}
      <div className="relative w-10 h-10 rounded-full shrink-0 flex items-center justify-center">
        {/* Breathing ambient luminescence */}
        <motion.div
          animate={
            prefersReducedMotion
              ? { opacity: 0.45, scale: 1 }
              : {
                  scale: [1, 1.38, 1],
                  opacity: [0.28, 0.68, 0.28],
                }
          }
          transition={{
            duration: 2.4,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute inset-0.5 rounded-full bg-gradient-to-tr from-orange-400/80 via-amber-300/70 to-orange-500/80 blur-[5px]"
          aria-hidden="true"
        />

        {/* Rotating SVG arc ring */}
        <motion.svg
          viewBox="0 0 44 44"
          className="absolute inset-0 w-full h-full pointer-events-none"
          animate={prefersReducedMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 6.5, repeat: Infinity, ease: 'linear' }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="inans-thinking-arc" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f97316" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#fbbf24" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
            </linearGradient>
          </defs>
          <circle
            cx="22"
            cy="22"
            r="20"
            fill="none"
            stroke="url(#inans-thinking-arc)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="46 78"
          />
        </motion.svg>

        {/* Counter-orbiting gentle amber satellite */}
        {!prefersReducedMotion && (
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 4.8, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 pointer-events-none"
            aria-hidden="true"
          >
            <span className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)]" />
          </motion.div>
        )}

        {/* Breathing Avatar Portrait */}
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : { scale: [1, 1.045, 1] }
          }
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          className="relative w-8 h-8 rounded-full overflow-hidden ring-2 ring-orange-200/95 shadow-sm bg-orange-50 flex items-center justify-center"
        >
          <img
            src={avatarSrc}
            alt="inans avatar"
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.src = '/icon-192.jpg';
            }}
            referrerPolicy="no-referrer"
          />
        </motion.div>

        {/* Living Sparkle Node */}
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : { rotate: [0, 14, -14, 0], scale: [0.9, 1.14, 0.9] }
          }
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-gradient-to-tr from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-xs ring-1.5 ring-white"
          aria-hidden="true"
        >
          <Sparkles className="w-2 h-2 text-white" />
        </motion.div>
      </div>

      {/* Thought Surface with Fluid Shimmer Sweep & Kinetic Equalizer */}
      <div className="relative overflow-hidden px-4 py-2.5 rounded-2xl rounded-tl-none bg-gradient-to-r from-orange-50/95 via-amber-50/75 to-white/90 border border-orange-200/80 shadow-xs backdrop-blur-xs max-w-[calc(100vw-6.5rem)] sm:max-w-md">
        {/* Soft GPU shimmer glide */}
        {!prefersReducedMotion && (
          <motion.div
            animate={{ x: ['-120%', '220%'] }}
            transition={{
              duration: 2.6,
              repeat: Infinity,
              ease: 'easeInOut',
              repeatDelay: 0.4,
            }}
            className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/65 to-transparent -skew-x-12"
            aria-hidden="true"
          />
        )}

        <div className="relative flex flex-col gap-0.5">
          <div className="flex items-center gap-2.5 text-sm font-sans font-medium text-stone-800 tracking-wide">
            <span className="flex items-baseline gap-1">
              <span className="font-semibold text-orange-700">inans</span>
              <span className="text-stone-700">is</span>
              <span className="inline-flex items-baseline text-stone-800">
                {THINKING_LETTERS.map((char, idx) =>
                  prefersReducedMotion ? (
                    <span key={`${char}-${idx}`}>{char}</span>
                  ) : (
                    <motion.span
                      key={`${char}-${idx}`}
                      animate={{
                        y: [0, -2.2, 0],
                        opacity: [0.72, 1, 0.72],
                      }}
                      transition={{
                        duration: 1.55,
                        repeat: Infinity,
                        delay: idx * 0.065,
                        ease: 'easeInOut',
                      }}
                      className="inline-block"
                    >
                      {char}
                    </motion.span>
                  )
                )}
              </span>
            </span>

            {/* Harmonic Equalizer Wave (Pure GPU scaleY transform) */}
            <span
              className="inline-flex items-center gap-[3px] h-3.5 px-1"
              aria-hidden="true"
            >
              {HARMONIC_BARS.map((bar, idx) => (
                <motion.span
                  key={idx}
                  animate={
                    prefersReducedMotion
                      ? { scaleY: 0.65, opacity: 0.8 }
                      : {
                          scaleY: [bar.baseScale, bar.peakScale, bar.baseScale],
                          opacity: [0.55, 1, 0.55],
                        }
                  }
                  transition={{
                    duration: bar.duration,
                    repeat: Infinity,
                    delay: bar.delay,
                    ease: 'easeInOut',
                  }}
                  style={{ originY: 0.5 }}
                  className="w-[2.5px] h-3 rounded-full bg-gradient-to-t from-orange-500 to-amber-400 inline-block"
                />
              ))}
            </span>
          </div>

          {/* Live Thought Phase Crossfade */}
          <div className="min-h-[16px] flex items-center">
            <AnimatePresence mode="wait">
              <motion.span
                key={activeStatusLine}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -3 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className="text-[11px] font-sans text-stone-500 truncate max-w-[240px] sm:max-w-[320px]"
              >
                {activeStatusLine}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
