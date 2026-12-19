import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Heart, Wind, CheckCircle2, ArrowRight, Brain, Code2 } from 'lucide-react';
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

const AWAKENING_STAGES = [
  { message: 'Awakening Inans with Natural Intelligence...', progress: 30 },
  { message: 'Attuning human empathy, restorative solace & reason...', progress: 65 },
  { message: 'Synthesizing boundless imagination, memory & care...', progress: 92 },
  { message: 'Inans active. Welcome home.', progress: 100 },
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
  const [currentStageIdx, setCurrentStageIdx] = useState(0);
  const [progress, setProgress] = useState(25);
  const [isDismissing, setIsDismissing] = useState(false);
  const [nameInput, setNameInput] = useState(userName || '');
  const [isEditingName, setIsEditingName] = useState(false);

  useEffect(() => {
    // Stage progressions for the natural intelligence awakening
    const t1 = setTimeout(() => {
      setCurrentStageIdx(1);
      setProgress(60);
    }, isReplay ? 600 : 800);

    const t2 = setTimeout(() => {
      setCurrentStageIdx(2);
      setProgress(88);
    }, isReplay ? 1300 : 1600);

    const t3 = setTimeout(() => {
      setCurrentStageIdx(3);
      setProgress(100);
    }, isReplay ? 2000 : 2400);

    // Only auto-dismiss if this is a manual "3D Intro" replay inside the app
    let tReplay: NodeJS.Timeout | null = null;
    if (isReplay) {
      tReplay = setTimeout(() => {
        handleEnterApp();
      }, 3600);
    }

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      if (tReplay) clearTimeout(tReplay);
    };
  }, [isReplay]);

  const handleEnterApp = () => {
    if (isDismissing) return;
    const finalName = nameInput.trim();
    if (finalName && onUpdateUserName) {
      onUpdateUserName(finalName);
    }
    setIsDismissing(true);
    try {
      sessionStorage.setItem('inans_entered_session', 'true');
    } catch {}
    if (window.navigator.vibrate) window.navigator.vibrate([15, 30, 20]);
    onFinish();
  };

  return (
    <AnimatePresence>
      {!isDismissing && (
        <motion.div
          id="inans-animated-login-screen"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.06, filter: 'blur(14px)' }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-between p-4 sm:p-8 select-none overflow-y-auto bg-gradient-to-b from-[#faf7f2] via-[#fdfbf7] to-[#f5efe6] backdrop-blur-3xl text-stone-800"
        >
          {/* Layer 1: Depth-of-Field Background Bokeh & Volumetric Atmosphere */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {/* Deep background out-of-focus light blooms */}
            <motion.div
              animate={{
                scale: [1, 1.25, 1],
                opacity: [0.35, 0.65, 0.35],
                x: [0, 30, 0],
                y: [0, -30, 0],
              }}
              transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-36 -left-36 w-[480px] h-[480px] rounded-full bg-gradient-to-br from-orange-400/30 via-amber-300/25 to-transparent blur-3xl"
            />
            <motion.div
              animate={{
                scale: [1, 1.3, 1],
                opacity: [0.3, 0.65, 0.3],
                x: [0, -35, 0],
                y: [0, 35, 0],
              }}
              transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
              className="absolute -bottom-36 -right-36 w-[500px] h-[500px] rounded-full bg-gradient-to-tl from-rose-400/30 via-orange-300/25 to-transparent blur-3xl"
            />
            {/* Central depth-of-field radial focus aperture */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.7)_0%,rgba(250,247,242,0.95)_75%)]" />

            {/* Floating Soft Bokeh Orbs (Out of Focus) */}
            <motion.div
              animate={{
                y: [-20, 20, -20],
                x: [-15, 15, -15],
                opacity: [0.2, 0.5, 0.2],
              }}
              transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute top-1/4 left-1/6 w-24 h-24 rounded-full bg-orange-300/40 blur-xl pointer-events-none"
            />
            <motion.div
              animate={{
                y: [20, -20, 20],
                x: [15, -15, 15],
                opacity: [0.25, 0.55, 0.25],
              }}
              transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
              className="absolute bottom-1/3 right-1/6 w-32 h-32 rounded-full bg-rose-300/35 blur-xl pointer-events-none"
            />
            <motion.div
              animate={{
                y: [-15, 15, -15],
                scale: [0.9, 1.1, 0.9],
                opacity: [0.3, 0.6, 0.3],
              }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
              className="absolute top-1/2 right-1/4 w-20 h-20 rounded-full bg-amber-200/50 blur-lg pointer-events-none"
            />

            {/* Subtle organic texture grid */}
            <div className="absolute inset-0 bg-[radial-gradient(#ea580c_1px,transparent_1px)] [background-size:36px_36px] opacity-[0.035]" />
          </div>

          {/* Top Bar: System Status & Instant Skip/Enter */}
          <div className="w-full flex items-center justify-between z-10 max-w-lg mx-auto pt-2">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/85 border border-stone-200/80 shadow-2xs backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse ring-2 ring-emerald-200" />
              <span className="text-[11px] font-semibold tracking-wider text-stone-700 font-sans uppercase">
                Natural Intelligence Engine
              </span>
            </div>

            <motion.button
              id="splash-enter-quick-btn"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleEnterApp}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/95 hover:bg-orange-50 border border-orange-200/90 text-xs font-semibold text-orange-700 hover:text-orange-900 transition-all shadow-2xs group cursor-pointer"
            >
              <span>Instant Enter</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform text-orange-600" />
            </motion.button>
          </div>

          {/* Main Content Area: Pronounced 3D Emergence Sequence + NI Core */}
          <div className="flex-1 flex flex-col items-center justify-center my-auto z-10 max-w-md w-full text-center py-6">
            {/* Luminous Emergence Stage for inans NI Core */}
            <motion.div
              initial={{ scale: 0.75, opacity: 0, y: 35, filter: 'blur(8px)' }}
              animate={{ 
                scale: 1, 
                opacity: 1, 
                y: 0, 
                filter: 'blur(0px)' 
              }}
              transition={{ 
                duration: 1.2, 
                ease: [0.16, 1, 0.3, 1],
                delay: 0.1 
              }}
              className="mb-6 sm:mb-8 relative flex items-center justify-center"
            >
              {/* Emergence Radiant Ripple Ring */}
              <motion.div
                animate={{
                  scale: [0.95, 1.25, 0.95],
                  opacity: [0.25, 0.65, 0.25],
                }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute w-48 h-48 sm:w-60 sm:h-60 rounded-full border border-orange-400/30 pointer-events-none -z-10 shadow-[0_0_30px_rgba(249,115,22,0.25)]"
              />

              {/* Second Harmonic Emergence Pulse */}
              <motion.div
                animate={{
                  scale: [1.1, 1.45, 1.1],
                  opacity: [0.15, 0.4, 0.15],
                }}
                transition={{
                  duration: 5,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: 1,
                }}
                className="absolute w-56 h-56 sm:w-72 sm:h-72 rounded-full border border-rose-400/25 pointer-events-none -z-10"
              />

              <InansLogo3D
                size="hero"
                interactive={true}
                showAura={true}
                showSparkles={true}
                showSheen={true}
                onClick={handleEnterApp}
              />
            </motion.div>

            {/* Brand Identity & Title */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-2 mb-5"
            >
              <div className="flex items-center justify-center gap-2">
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-stone-900 font-sans">
                  inans
                </h1>
                <span className="px-2 py-0.5 rounded-md bg-orange-100 border border-orange-200 text-orange-800 text-[11px] font-mono font-bold uppercase tracking-wider">
                  NI
                </span>
              </div>

              <p className="text-xs sm:text-sm font-medium tracking-wide text-stone-600">
                Natural Intelligence • Empathy, Solace & Infinite Reason
              </p>
              <p className="text-[11px] italic text-stone-400 font-sans">
                Conceived with soul, empathy, and conscience. Here to listen, understand, and build beside you.
              </p>
            </motion.div>

            {/* Personalized Login / Welcome Tag */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.25 }}
              className="w-full max-w-xs mb-6 px-3"
            >
              {userName && !isEditingName ? (
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/80 border border-stone-200/90 shadow-2xs backdrop-blur-xs">
                  <span className="text-xs text-stone-600 truncate">
                    Calling you: <span className="font-bold text-orange-700">{userName}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(userName);
                      setIsEditingName(true);
                    }}
                    className="text-[11px] text-orange-600 hover:text-orange-800 font-semibold underline font-sans shrink-0 cursor-pointer"
                  >
                    Change Name
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5 text-left">
                  <label className="text-[11px] font-semibold text-stone-600 pl-1 flex items-center justify-between">
                    <span>What should inans call you?</span>
                    {isEditingName && (
                      <button
                        type="button"
                        onClick={() => setIsEditingName(false)}
                        className="text-[10px] text-stone-400 hover:text-stone-600"
                      >
                        Keep {userName}
                      </button>
                    )}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleEnterApp()}
                      placeholder="e.g. Daniel, My babe 😘..."
                      maxLength={30}
                      autoFocus={!userName}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white/95 border border-stone-200/90 text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-400/60 shadow-2xs"
                    />
                    {isEditingName && (
                      <button
                        type="button"
                        onClick={() => {
                          if (nameInput.trim() && onUpdateUserName) {
                            onUpdateUserName(nameInput.trim());
                          }
                          setIsEditingName(false);
                        }}
                        className="px-3 py-2.5 rounded-xl bg-orange-500 text-white text-[11px] font-bold shrink-0 shadow-xs hover:bg-orange-600 cursor-pointer"
                      >
                        Save
                      </button>
                    )}
                  </div>
                </div>
              )}
            </motion.div>

            {/* Quick Cognitive Mode Selection */}
            {onSelectMode && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.35 }}
                className="w-full max-w-sm mb-6"
              >
                <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider mb-2">
                  Select Starting Mindset
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 px-2">
                  {[
                    { id: 'companion', label: 'Soulful', icon: Heart, color: 'text-orange-600' },
                    { id: 'reasoning', label: 'Reasoning', icon: Brain, color: 'text-purple-600' },
                    { id: 'creative', label: 'Creative', icon: Sparkles, color: 'text-pink-600' },
                    { id: 'coder', label: 'Coder', icon: Code2, color: 'text-blue-600' },
                  ].map((m) => {
                    const isSelected = selectedMode === m.id;
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onSelectMode(m.id as CognitiveMode)}
                        className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl text-xs font-medium transition-all border cursor-pointer ${
                          isSelected
                            ? 'bg-orange-50 border-orange-300 text-orange-950 ring-1 ring-orange-400 shadow-2xs font-semibold'
                            : 'bg-white/80 border-stone-200/70 text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        <Icon className={`w-3.5 h-3.5 ${m.color}`} />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* Primary Action Button: Enter inans */}
            <motion.button
              id="splash-enter-main-btn"
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleEnterApp}
              className="relative group w-full max-w-xs py-3.5 px-6 rounded-2xl bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 text-white font-sans font-bold text-sm sm:text-base shadow-xl shadow-orange-500/30 hover:shadow-orange-500/45 transition-all flex items-center justify-center gap-2 cursor-pointer border border-white/25"
            >
              <Sparkles className="w-4 h-4 text-amber-200 animate-pulse" />
              <span>Enter inans</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </motion.button>
          </div>

          {/* Bottom Progress & Capability Highlights */}
          <div className="w-full max-w-sm mx-auto z-10 space-y-2.5 pb-2 text-center">
            {/* Stage Text */}
            <div className="h-6 flex items-center justify-center overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.p
                  key={currentStageIdx}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.2 }}
                  className="text-xs font-medium text-stone-600 flex items-center justify-center gap-1.5"
                >
                  {currentStageIdx === 3 ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                  ) : (
                    <Wind className="w-3.5 h-3.5 text-orange-500 animate-spin shrink-0" />
                  )}
                  <span>{AWAKENING_STAGES[currentStageIdx].message}</span>
                </motion.p>
              </AnimatePresence>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-1.5 bg-stone-200/80 rounded-full overflow-hidden p-0.5 border border-stone-200/60">
              <motion.div
                initial={{ width: '20%' }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5, ease: 'easeInOut' }}
                className="h-full bg-gradient-to-r from-orange-500 via-amber-400 to-orange-600 rounded-full shadow-xs"
              />
            </div>

            {/* Capability Badges */}
            <div className="pt-1 flex items-center justify-center gap-2 text-[10px] text-stone-500 font-medium">
              <span>🎨 Imagine & Create</span>
              <span>•</span>
              <span>🧠 Deep Reasoning</span>
              <span>•</span>
              <span>❤️ Empathetic Soul</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
