import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Brain, Code2, Heart, Sparkles } from 'lucide-react';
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
  icon: typeof Heart;
}> = [
  { id: 'companion', label: 'Soulful', icon: Heart },
  { id: 'reasoning', label: 'Reasoning', icon: Brain },
  { id: 'creative', label: 'Creative', icon: Sparkles },
  { id: 'coder', label: 'Coder', icon: Code2 },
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
    if (!isReplay) return;
    const tReplay = window.setTimeout(() => {
      handleEnterApp();
    }, 3200);
    return () => window.clearTimeout(tReplay);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReplay]);

  const handleSaveName = () => {
    const cleaned = nameInput.trim();
    if (cleaned && onUpdateUserName) {
      onUpdateUserName(cleaned);
    }
    setIsEditingName(false);
  };

  return (
    <AnimatePresence>
      {!isDismissing && (
        <motion.div
          id="inans-animated-login-screen"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex flex-col bg-[#F7F6F3] text-stone-900 select-none overflow-y-auto"
        >
          {/* Quiet ambient radial backdrop — no clutter or overlapping rings */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_24%,rgba(234,88,12,0.09),transparent_52%)]"
          />

          {/* Compact single-row top bar — never wraps or overlaps */}
          <header className="relative z-10 w-full max-w-2xl mx-auto px-5 pt-4 pb-2 flex items-center justify-between gap-4 shrink-0">
            <span className="text-sm font-semibold tracking-tight text-stone-800 whitespace-nowrap shrink-0">
              inans
            </span>
            <button
              id="splash-enter-quick-btn"
              type="button"
              onClick={handleEnterApp}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 text-sm font-medium text-stone-700 hover:text-stone-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60 rounded-lg"
            >
              <span>Skip</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </header>

          {/* Main centered welcome stage — fits cleanly above the fold on mobile & desktop */}
          <main className="relative z-10 flex-1 flex flex-col items-center justify-center w-full max-w-md mx-auto px-5 py-3 sm:py-6 text-center">
            {/* Clean 3D Emblem Focal Anchor (no competing orbital rings or floating dots) */}
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="mb-4 sm:mb-6 flex items-center justify-center"
            >
              <InansLogo3D
                size="md"
                interactive={true}
                showAura={false}
                showSparkles={false}
                showSheen={true}
                onClick={handleEnterApp}
              />
            </motion.div>

            {/* Editorial Title & Balanced Subtitle */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-2 mb-5 sm:mb-6 max-w-sm"
            >
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900">
                inans
              </h1>
              <p className="text-sm sm:text-[15px] font-medium text-stone-700 text-balance leading-snug">
                Natural Intelligence for clear thinking, warm conversation, and building beside you.
              </p>
              <p className="text-xs text-stone-500">
                Empathy · Reasoning · Creation
              </p>
            </motion.div>

            {/* Greeting Name Row */}
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-sm mb-4 sm:mb-5"
            >
              {userName && !isEditingName ? (
                <div className="flex items-center justify-between gap-3 px-4 min-h-[46px] rounded-xl bg-white border border-stone-200/90 shadow-2xs">
                  <span className="text-sm text-stone-600 truncate">
                    Calling you <span className="font-semibold text-stone-900">{userName}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(userName);
                      setIsEditingName(true);
                    }}
                    className="text-xs font-semibold text-orange-700 hover:text-orange-800 whitespace-nowrap shrink-0 min-h-[36px] px-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60 rounded"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5 text-left">
                  <div className="flex items-center justify-between px-0.5">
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
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-stone-200 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-400 shadow-2xs"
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
            </motion.div>

            {/* Starting Mindset Segmented Selector */}
            {onSelectMode && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-sm mb-5 sm:mb-6"
              >
                <p className="text-xs font-medium text-stone-500 mb-2">
                  Starting mindset
                </p>
                <div
                  role="radiogroup"
                  aria-label="Starting mindset"
                  className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-stone-200/60 rounded-xl"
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
                        className={`flex items-center justify-center gap-1.5 min-h-[44px] px-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60 ${
                          isSelected
                            ? 'bg-white text-stone-900 shadow-xs font-semibold'
                            : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
                        }`}
                      >
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isSelected ? 'text-orange-600' : 'text-stone-500'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* Primary CTA — Always clearly visible above the fold */}
            <motion.button
              id="splash-enter-main-btn"
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={handleEnterApp}
              disabled={!isReady}
              className="w-full max-w-sm min-h-[48px] px-6 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-white font-semibold text-sm shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60 focus-visible:ring-offset-2"
            >
              <span>{isReady ? 'Enter inans' : 'Preparing inans…'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </motion.button>
          </main>

          {/* Quiet Minimal Footer */}
          <footer className="relative z-10 w-full max-w-md mx-auto px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center shrink-0">
            <p className="text-[11px] text-stone-500">
              Conceived by Inans Daniel
            </p>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
