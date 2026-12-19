import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Hourglass,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Loader2,
  Lightbulb,
  Wind,
  ArrowRight
} from 'lucide-react';

interface Flashcard {
  id: string;
  question: string;
  answer: string;
  hint?: string;
}

interface FocusStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAskInChat?: (promptText: string) => void;
  onOpenBreathing?: () => void;
}

const PRESET_DURATIONS = [
  { label: 'Deep Focus (25m)', minutes: 25 },
  { label: 'Quick Sprint (15m)', minutes: 15 },
  { label: 'Ultradian Flow (45m)', minutes: 45 },
  { label: 'Restorative Break (5m)', minutes: 5 },
];

export const FocusStudioModal: React.FC<FocusStudioModalProps> = ({
  isOpen,
  onClose,
  onAskInChat,
  onOpenBreathing,
}) => {
  const [activeTab, setActiveTab] = useState<'timer' | 'flashcards'>('timer');

  // Timer state
  const [selectedMinutes, setSelectedMinutes] = useState<number>(25);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [intention, setIntention] = useState<string>('');
  const [completedSprints, setCompletedSprints] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('inans_focus_completed_sprints');
      return saved ? Math.max(0, parseInt(saved, 10) || 0) : 0;
    } catch {
      return 0;
    }
  });
  const [sessionDoneMessage, setSessionDoneMessage] = useState<string | null>(null);

  // Flashcard state
  const [flashcardTopic, setFlashcardTopic] = useState<string>('');
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [masteredIds, setMasteredIds] = useState<string[]>([]);
  const [isGeneratingCards, setIsGeneratingCards] = useState<boolean>(false);
  const [flashcardError, setFlashcardError] = useState<string | null>(null);

  const intervalRef = useRef<number | null>(null);

  const playGentleChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [432, 540, 648];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.18);
        gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + i * 0.18 + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 1.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.18);
        osc.stop(ctx.currentTime + i * 0.18 + 1.25);
      });
    } catch {
      // Ignore if AudioContext is blocked
    }
  };

  useEffect(() => {
    if (!isRunning) {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    intervalRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          playGentleChime();
          setCompletedSprints((c) => {
            const next = c + 1;
            try {
              localStorage.setItem('inans_focus_completed_sprints', String(next));
            } catch {}
            return next;
          });
          setSessionDoneMessage(
            intention.trim()
              ? `Focus sprint complete: "${intention.trim()}". Take a breath before your next step.`
              : 'Focus sprint complete. Step back, exhale slowly, and claim a moment of clarity.'
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isRunning, intention]);

  const handleSelectDuration = (mins: number) => {
    setIsRunning(false);
    setSessionDoneMessage(null);
    setSelectedMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    setSessionDoneMessage(null);
    setSecondsLeft(selectedMinutes * 60);
  };

  const handleGenerateFlashcards = async (e?: React.FormEvent, overrideTopic?: string) => {
    e?.preventDefault();
    const topic = (overrideTopic ?? flashcardTopic).trim();
    if (!topic || isGeneratingCards) return;

    if (overrideTopic) setFlashcardTopic(overrideTopic);
    setIsGeneratingCards(true);
    setFlashcardError(null);
    setIsFlipped(false);
    setShowHint(false);

    try {
      const resp = await fetch('/api/generate-flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, count: 6 }),
      });
      const data = await resp.json();
      if (!resp.ok || !Array.isArray(data.cards)) {
        throw new Error(data?.error || 'Could not generate flashcards');
      }
      setCards(data.cards);
      setCurrentIdx(0);
      setMasteredIds([]);
    } catch (err: any) {
      setFlashcardError(err?.message || 'Unable to generate flashcards right now.');
    } finally {
      setIsGeneratingCards(false);
    }
  };

  if (!isOpen) return null;

  const minsDisplay = Math.floor(secondsLeft / 60).toString().padStart(2, '0');
  const secsDisplay = (secondsLeft % 60).toString().padStart(2, '0');
  const totalSeconds = Math.max(1, selectedMinutes * 60);
  const progressPct = Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100);
  const currentCard = cards[currentIdx];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-stone-900/60 backdrop-blur-md overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] font-sans text-stone-800 dark:text-stone-100"
        >
          {/* Header */}
          <div className="p-5 border-b border-stone-100 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-900 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white shadow-sm">
                <Hourglass className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-white leading-tight">
                  Deep Focus & Study Studio
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Focus Sprints & Active-Recall Mastery
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              aria-label="Close Focus Studio"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Tabs */}
          <div className="px-5 pt-3 pb-2 border-b border-stone-100 dark:border-stone-800 flex items-center gap-2 bg-stone-50/40 dark:bg-stone-900/60">
            <button
              type="button"
              onClick={() => setActiveTab('timer')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'timer'
                  ? 'bg-stone-900 text-white dark:bg-violet-600 shadow-xs'
                  : 'text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800'
              }`}
            >
              <Hourglass className="w-3.5 h-3.5" />
              <span>Focus Timer</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('flashcards')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'flashcards'
                  ? 'bg-stone-900 text-white dark:bg-violet-600 shadow-xs'
                  : 'text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Active-Recall Flashcards</span>
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
            {activeTab === 'timer' && (
              <div className="space-y-5">
                {/* Intention input */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
                    Single Session Intention
                  </label>
                  <input
                    type="text"
                    value={intention}
                    onChange={(e) => setIntention(e.target.value)}
                    placeholder="What will feel great to finish in this sprint?"
                    className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-800/70 px-3.5 py-2.5 text-sm text-stone-800 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:border-violet-400"
                  />
                </div>

                {/* Preset intervals */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PRESET_DURATIONS.map((preset) => {
                    const active = selectedMinutes === preset.minutes;
                    return (
                      <button
                        key={preset.minutes}
                        type="button"
                        onClick={() => handleSelectDuration(preset.minutes)}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-violet-50 border-violet-300 text-violet-950 dark:bg-violet-950/40 dark:border-violet-700 dark:text-violet-100 font-bold'
                            : 'bg-white dark:bg-stone-800/60 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-50'
                        }`}
                      >
                        <div className="text-xs font-semibold">{preset.label}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Clock face */}
                <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60 p-6 text-center space-y-4">
                  <div className="text-5xl sm:text-6xl font-mono font-bold tracking-tight text-stone-900 dark:text-white tabular-nums">
                    {minsDisplay}:{secsDisplay}
                  </div>
                  <div className="w-full h-1.5 bg-stone-200 dark:bg-stone-800 rounded-full overflow-hidden max-w-sm mx-auto">
                    <div
                      className="h-full bg-gradient-to-r from-violet-500 to-orange-500 transition-all duration-500"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSessionDoneMessage(null);
                        setIsRunning((r) => !r);
                      }}
                      className="px-5 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-sm"
                    >
                      {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      <span>{isRunning ? 'Pause Sprint' : secondsLeft === 0 ? 'Restart Sprint' : 'Start Focus'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResetTimer}
                      className="px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 hover:bg-stone-100 text-stone-700 dark:text-stone-200 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset</span>
                    </button>
                  </div>

                  {sessionDoneMessage && (
                    <div className="mt-3 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                      <span>{sessionDoneMessage}</span>
                    </div>
                  )}
                </div>

                {/* Footer summary & gentle breathing link */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <span>Completed Focus Sprints: <strong className="text-stone-800 dark:text-stone-200">{completedSprints}</strong></span>
                  {onOpenBreathing && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenBreathing();
                      }}
                      className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 hover:underline font-medium cursor-pointer"
                    >
                      <Wind className="w-3.5 h-3.5" />
                      <span>Take a 60s breath reset first</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'flashcards' && (
              <div className="space-y-4">
                <form onSubmit={(e) => handleGenerateFlashcards(e)} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={flashcardTopic}
                    onChange={(e) => setFlashcardTopic(e.target.value)}
                    placeholder="Enter any subject (e.g. Neuroscience of Memory, Python Asyncio, Macroeconomics)..."
                    className="flex-1 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/70 px-3.5 py-2 text-xs sm:text-sm text-stone-800 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:border-violet-400"
                  />
                  <button
                    type="submit"
                    disabled={isGeneratingCards || !flashcardTopic.trim()}
                    className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                  >
                    {isGeneratingCards ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Building Deck...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Generate Deck</span>
                      </>
                    )}
                  </button>
                </form>

                {cards.length === 0 && !isGeneratingCards && (
                  <div className="rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/60 p-5 space-y-3">
                    <p className="text-xs font-semibold text-stone-700 dark:text-stone-200">
                      Quick Starter Study Decks
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {['System Design & Caching', 'Cognitive Neuroscience', 'Calculus Derivatives', 'Spanish Conversation'].map((sample) => (
                        <button
                          key={sample}
                          type="button"
                          onClick={() => handleGenerateFlashcards(undefined, sample)}
                          className="px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 hover:border-violet-400 text-xs font-medium text-stone-700 dark:text-stone-200 cursor-pointer transition-colors"
                        >
                          {sample}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {flashcardError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200">
                    {flashcardError}
                  </div>
                )}

                {currentCard && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                      <span>
                        Card <strong>{currentIdx + 1}</strong> of {cards.length}
                      </span>
                      <span>
                        Mastered: <strong className="text-emerald-600 dark:text-emerald-400">{masteredIds.length}/{cards.length}</strong>
                      </span>
                    </div>

                    {/* Interactive Flip Card */}
                    <div
                      onClick={() => setIsFlipped((f) => !f)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setIsFlipped((f) => !f);
                        }
                      }}
                      className="min-h-[200px] rounded-2xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-950/70 p-6 flex flex-col justify-between cursor-pointer hover:border-violet-400 transition-all select-none"
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider">
                        <span className={isFlipped ? 'text-emerald-600 dark:text-emerald-400' : 'text-violet-600 dark:text-violet-400'}>
                          {isFlipped ? 'Answer' : 'Recall Question'}
                        </span>
                        <span className="text-stone-400 font-normal">Tap card to flip</span>
                      </div>

                      <div className="my-4 text-center">
                        <p className="text-sm sm:text-base font-medium text-stone-900 dark:text-stone-100 leading-relaxed">
                          {isFlipped ? currentCard.answer : currentCard.question}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 min-h-[24px]">
                        {!isFlipped && currentCard.hint ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowHint((h) => !h);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
                          >
                            <Lightbulb className="w-3.5 h-3.5" />
                            <span>{showHint ? currentCard.hint : 'Show hint'}</span>
                          </button>
                        ) : (
                          <span />
                        )}

                        {masteredIds.includes(currentCard.id) && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Mastered
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Card Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setIsFlipped(false);
                            setShowHint(false);
                            setCurrentIdx((i) => (i - 1 + cards.length) % cards.length);
                          }}
                          className="p-2 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                          aria-label="Previous card"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsFlipped(false);
                            setShowHint(false);
                            setCurrentIdx((i) => (i + 1) % cards.length);
                          }}
                          className="p-2 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                          aria-label="Next card"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!masteredIds.includes(currentCard.id)) {
                              setMasteredIds((m) => [...m, currentCard.id]);
                            }
                            setIsFlipped(false);
                            setShowHint(false);
                            setCurrentIdx((i) => (i + 1) % cards.length);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Got It</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        {onAskInChat && (
                          <button
                            type="button"
                            onClick={() => {
                              onAskInChat(`Teach me deeply and intuitively about this concept: "${currentCard.question}"`);
                              onClose();
                            }}
                            className="px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-medium flex items-center gap-1 cursor-pointer"
                          >
                            <span>Explain in Chat</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleGenerateFlashcards(undefined, flashcardTopic)}
                          disabled={isGeneratingCards}
                          className="p-2 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                          title="Regenerate new cards"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingCards ? 'animate-spin' : ''}`} />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
