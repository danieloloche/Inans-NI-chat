import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Brain, Code2, Compass, Heart, Sparkles } from 'lucide-react';
import { InansLogo3D } from './InansLogo3D';
import { CognitiveMode } from '../types';

interface SplashScreenProps {
  isReady?: boolean;
  onFinish: () => void;
  userName?: string;
  onUpdateUserName?: (name: string) => void;
  selectedMode?: CognitiveMode;
  onSelectMode?: (mode: CognitiveMode) => void;
  isReplay?: boolean;
}

const STARTING_MINDSETS: Array<{
  id: CognitiveMode;
  label: string;
  detail: string;
  icon: typeof Heart;
}> = [
  { id: 'companion', label: 'Soulful', detail: 'Warm, calm, everyday clarity', icon: Heart },
  { id: 'reasoning', label: 'Reasoning', detail: 'First principles & trade-offs', icon: Brain },
  { id: 'creative', label: 'Creative', detail: 'Writing, ideas & visual craft', icon: Sparkles },
  { id: 'coder', label: 'Coder', detail: 'Architecture, code & debugging', icon: Code2 },
  { id: 'planner', label: 'Planner', detail: 'Priorities, habits & steps', icon: Compass },
];

export function SplashScreen({
  isReady = true,
  onFinish,
  userName = '',
  onUpdateUserName,
  selectedMode = 'companion',
  onSelectMode,
  isReplay = false,
}: SplashScreenProps) {
  const [isDismissing, setIsDismissing] = useState(false);
  const [nameInput, setNameInput] = useState(userName || '');
  const [isEditingName, setIsEditingName] = useState(false);
  const nameRef = useRef(nameInput);
  const dismissedRef = useRef(false);

  useEffect(() => {
    nameRef.current = nameInput;
  }, [nameInput]);

  useEffect(() => {
    setNameInput(userName || '');
  }, [userName]);

  const handleEnterApp = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    const finalName = nameRef.current.trim();
    if (finalName && onUpdateUserName) {
      onUpdateUserName(finalName);
    }
    setIsDismissing(true);
    try {
      sessionStorage.setItem('inans_entered_session', 'true');
    } catch {}
    if (typeof window !== 'undefined' && window.navigator?.vibrate) {
      window.navigator.vibrate(15);
    }
    onFinish();
  };

  useEffect(() => {
    if (!isReplay || isEditingName) return;
    const tReplay = window.setTimeout(() => {
      handleEnterApp();
    }, 3600);
    return () => window.clearTimeout(tReplay);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReplay, isEditingName]);

  const handleSaveName = () => {
    const cleaned = nameInput.trim();
    if (cleaned && onUpdateUserName) {
      onUpdateUserName(cleaned);
    }
    setIsEditingName(false);
  };

  const activeMindset = STARTING_MINDSETS.find((m) => m.id === selectedMode) || STARTING_MINDSETS[0];

  return (
    <AnimatePresence>
      {!isDismissing && (
        <motion.div
          id="inans-animated-login-screen"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.015 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex flex-col bg-[#FAF8F5] text-stone-900 select-none overflow-y-auto"
        >
          {/* Quiet ambient radial wash */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_28%_35%,rgba(234,88,12,0.08),transparent_48%),radial-gradient(circle_at_78%_70%,rgba(120,113,108,0.06),transparent_45%)]"
          />

          {/* Clean single-row top bar */}
          <header className="relative z-10 w-full max-w-5xl mx-auto px-5 sm:px-8 pt-4 sm:pt-6 pb-2 flex items-center justify-between gap-8 shrink-0">
            <span className="font-serif text-lg font-semibold tracking-tight text-stone-900 whitespace-nowrap shrink-0">
              inans
            </span>
            <button
              id="splash-enter-quick-btn"
              type="button"
              onClick={handleEnterApp}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 text-sm font-medium text-stone-600 hover:text-stone-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60 rounded-lg"
            >
              <span>Skip</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </header>

          {/* Balanced full-viewport welcome stage: stacked on mobile, airy two-column on desktop */}
          <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-5 sm:px-8 py-6 sm:py-10 flex flex-col lg:grid lg:grid-cols-12 items-center justify-center gap-8 lg:gap-16">
            {/* Editorial Identity Zone */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left"
            >
              <div className="mb-6">
                <InansLogo3D
                  size="lg"
                  interactive={true}
                  showAura={false}
                  showSparkles={false}
                  showSheen={true}
                  onClick={handleEnterApp}
                />
              </div>

              <h1 className="font-serif font-semibold tracking-tight text-stone-900 text-balance text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.08] mb-3.5">
                Think clearly, speak openly, build beside you.
              </h1>

              <p className="text-[15px] sm:text-base text-stone-600 leading-relaxed max-w-md text-balance mb-4">
                A calm space for honest reasoning, creative work, live research, and everyday reflection.
              </p>

              <p className="text-xs text-stone-500">
                Empathy · Reasoning · Research · Creation
              </p>
            </motion.div>

            {/* Quiet Setup Surface (Single-Elevation, Zero Nested Boxes) */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 w-full max-w-md lg:max-w-none bg-white border border-stone-200/85 rounded-3xl p-6 sm:p-8 shadow-sm shadow-stone-900/[0.03] space-y-6"
            >
              {/* Name Row */}
              <div>
                {userName && !isEditingName ? (
                  <div className="flex items-center justify-between gap-3 pb-4 border-b border-stone-100">
                    <div className="min-w-0">
                      <p className="text-xs text-stone-500">Welcome back</p>
                      <p className="text-base font-semibold text-stone-900 truncate mt-0.5">
                        {userName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setNameInput(userName);
                        setIsEditingName(true);
                      }}
                      className="text-xs font-semibold text-stone-600 hover:text-stone-950 whitespace-nowrap shrink-0 min-h-[40px] px-3 rounded-lg hover:bg-stone-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60"
                    >
                      Edit name
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2 pb-4 border-b border-stone-100">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="splash-user-name-input"
                        className="text-xs font-medium text-stone-600"
                      >
                        What should inans call you?
                      </label>
                      {isEditingName && userName && (
                        <button
                          type="button"
                          onClick={() => setIsEditingName(false)}
                          className="text-xs text-stone-500 hover:text-stone-800 cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        id="splash-user-name-input"
                        type="text"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            if (isEditingName) handleSaveName();
                            else handleEnterApp();
                          }
                        }}
                        placeholder="Your name"
                        maxLength={30}
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50/70 border border-stone-200 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-orange-500/50 focus:border-orange-400"
                      />
                      {isEditingName && (
                        <button
                          type="button"
                          onClick={handleSaveName}
                          className="min-h-[44px] px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer"
                        >
                          Save
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Mindset Picker */}
              {onSelectMode && (
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-medium text-stone-600">
                      Choose how to begin
                    </p>
                    <p className="text-xs text-stone-500 truncate">
                      {activeMindset.detail}
                    </p>
                  </div>
                  <div
                    role="radiogroup"
                    aria-label="Starting mindset"
                    className="flex flex-wrap gap-1.5"
                  >
                    {STARTING_MINDSETS.map((m) => {
                      const isSelected = selectedMode === m.id;
                      const Icon = m.icon;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => onSelectMode(m.id)}
                          className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl text-[13px] whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60 ${
                            isSelected
                              ? 'bg-stone-900 text-white font-semibold'
                              : 'bg-stone-100/80 text-stone-700 hover:bg-stone-200/75 font-medium'
                          }`}
                        >
                          <Icon
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isSelected ? 'text-orange-400' : 'text-stone-500'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Primary CTA */}
              <motion.button
                id="splash-enter-main-btn"
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={handleEnterApp}
                disabled={!isReady}
                className="w-full min-h-[48px] px-6 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60 focus-visible:ring-offset-2"
              >
                <span>{isReady ? 'Start chatting' : 'Preparing inans…'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </motion.button>
            </motion.div>
          </main>

          {/* Quiet Minimal Footer */}
          <footer className="relative z-10 w-full max-w-5xl mx-auto px-5 sm:px-8 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center lg:text-left shrink-0">
            <p className="text-xs text-stone-500">
              Conceived by Inans Daniel
            </p>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
