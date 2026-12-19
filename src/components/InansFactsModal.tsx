import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, X, Heart, Brain, RefreshCw, Zap, Award, Lightbulb, ChevronRight, Check, Search, Volume2, VolumeX } from 'lucide-react';
import { INANS_FACTS, InansFact, getRandomInansFact } from '../data/inansFacts';
import inansProfile from '../assets/images/inans_profile_1783881234753.jpg';

interface InansFactsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAskAboutFact?: (prompt: string) => void;
  initialCategory?: string;
}

export const InansFactsModal: React.FC<InansFactsModalProps> = ({
  isOpen,
  onClose,
  onAskAboutFact,
  initialCategory = 'all'
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [randomFact, setRandomFact] = useState<InansFact>(getRandomInansFact());
  const [copiedFactId, setCopiedFactId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [speakingFactId, setSpeakingFactId] = useState<string | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis;
    }
    return () => {
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, []);

  const handleSpeakFact = (fact: InansFact) => {
    if (!synthRef.current) return;

    if (speakingFactId === fact.id) {
      synthRef.current.cancel();
      setSpeakingFactId(null);
      return;
    }

    synthRef.current.cancel();
    const utterance = new SpeechSynthesisUtterance(`${fact.title}. ${fact.fact}`);
    utterance.rate = 1.0;
    utterance.pitch = 1.05;
    
    // Attempt to pick a gentle English voice
    const voices = synthRef.current.getVoices();
    const naturalVoice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha')));
    if (naturalVoice) utterance.voice = naturalVoice;

    utterance.onend = () => setSpeakingFactId(null);
    utterance.onerror = () => setSpeakingFactId(null);

    setSpeakingFactId(fact.id);
    synthRef.current.speak(utterance);
  };

  useEffect(() => {
    if (isOpen) {
      setSelectedCategory(initialCategory);
    }
  }, [isOpen, initialCategory]);

  const categories = [
    { id: 'all', label: 'All Facts', icon: Sparkles },
    { id: 'implanted', label: 'Implanted Soul & Mind', icon: Heart },
    { id: 'creator', label: 'Creator & Origin', icon: Award },
    { id: 'philosophy', label: 'NI Philosophy', icon: Sparkles },
    { id: 'architecture', label: 'Architecture', icon: Brain },
    { id: 'capabilities', label: 'Capabilities', icon: Zap },
  ];

  const filteredFacts = INANS_FACTS.filter(f => {
    const matchesCat = selectedCategory === 'all' || f.category === selectedCategory;
    if (!matchesCat) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return f.title.toLowerCase().includes(q) || f.fact.toLowerCase().includes(q) || f.highlight.toLowerCase().includes(q);
  });

  const handleSurpriseFact = () => {
    let next = getRandomInansFact();
    if (next.id === randomFact.id && INANS_FACTS.length > 1) {
      next = INANS_FACTS[(INANS_FACTS.findIndex(f => f.id === next.id) + 1) % INANS_FACTS.length];
    }
    setRandomFact(next);
  };

  const handleCopyFact = async (fact: InansFact) => {
    try {
      const text = `💡 inans Fact: ${fact.title}\n${fact.fact}\n\nChat with inans at ${window.location.origin}`;
      await navigator.clipboard.writeText(text);
      setCopiedFactId(fact.id);
      setTimeout(() => setCopiedFactId(null), 2000);
    } catch (e) {
      // ignore
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-900/60 backdrop-blur-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white dark:bg-stone-900 w-full max-w-2xl rounded-3xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col max-h-[90vh]"
          >
          {/* Modal Header */}
          <div className="p-4 sm:p-6 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between bg-gradient-to-r from-orange-50/50 via-amber-50/30 to-stone-50/50 dark:from-orange-950/20 dark:to-stone-900">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl overflow-hidden ring-2 ring-orange-400/40 shadow-sm shrink-0">
                <img 
                  src={inansProfile} 
                  alt="inans avatar" 
                  className="w-full h-full object-cover"
                  onError={(e) => { e.currentTarget.src = '/icon-192.jpg'; }}
                  referrerPolicy="no-referrer"
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-serif font-bold text-stone-900 dark:text-stone-100">
                    inans AI Facts & Origin
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-bold bg-orange-100 dark:bg-orange-900/60 text-orange-600 dark:text-orange-300">
                    Natural Intelligence
                  </span>
                </div>
                <p className="text-xs text-stone-500 dark:text-stone-400 font-sans mt-0.5">
                  Conceived & Engineered by <span className="font-semibold text-stone-700 dark:text-stone-200">Inans Daniel</span>
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Highlight Box: Spotlight Fact */}
          <div className="p-4 sm:p-5 bg-gradient-to-br from-orange-500 to-amber-500 text-white relative overflow-hidden shrink-0">
            <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] uppercase tracking-wider font-sans font-bold text-orange-100 flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5" />
                Spotlight inans Fact
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleSpeakFact(randomFact)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-sans font-medium transition-all active:scale-95 cursor-pointer ${
                    speakingFactId === randomFact.id
                      ? 'bg-white text-orange-600 shadow-xs'
                      : 'bg-white/20 hover:bg-white/30 text-white'
                  }`}
                  title={speakingFactId === randomFact.id ? "Stop voice" : "Listen to Inans voice"}
                >
                  {speakingFactId === randomFact.id ? (
                    <>
                      <VolumeX className="w-3 h-3 animate-pulse" />
                      <span>Speaking</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3 h-3" />
                      <span>Listen</span>
                    </>
                  )}
                </button>
                <button
                  onClick={handleSurpriseFact}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-sans font-medium transition-all active:scale-95 cursor-pointer"
                  title="Roll random fact"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Next Fact</span>
                </button>
              </div>
            </div>
            <div className="flex items-start gap-3 mt-1">
              <span className="text-2xl">{randomFact.icon}</span>
              <div>
                <h4 className="font-serif font-bold text-sm sm:text-base text-white">
                  {randomFact.title}
                </h4>
                <p className="text-xs text-orange-50/95 font-sans leading-relaxed mt-1">
                  {randomFact.fact}
                </p>
              </div>
            </div>
          </div>

          {/* Search Bar & Categories */}
          <div className="p-3 sm:px-6 sm:pt-3 sm:pb-2 border-b border-stone-100 dark:border-stone-800 space-y-2 bg-stone-50/50 dark:bg-stone-900/50 shrink-0">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search across inans facts, philosophy, and origins..."
                className="w-full pl-9 pr-8 py-1.5 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl text-xs sm:text-sm text-stone-800 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-300 transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {categories.map((cat) => {
                const Icon = cat.icon;
                const isSelected = selectedCategory === cat.id;
                const count = cat.id === 'all' 
                  ? INANS_FACTS.length 
                  : INANS_FACTS.filter(f => f.category === cat.id).length;

                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-sans font-medium whitespace-nowrap transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-stone-900 text-white dark:bg-white dark:text-stone-900 shadow-sm'
                        : 'bg-white dark:bg-stone-800 text-stone-600 dark:text-stone-300 border border-stone-200/60 dark:border-stone-700/60 hover:bg-stone-100'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{cat.label}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      isSelected 
                        ? 'bg-stone-700 text-stone-200 dark:bg-stone-200 dark:text-stone-800' 
                        : 'bg-stone-100 dark:bg-stone-700 text-stone-500'
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Facts List */}
          <div className="p-4 sm:p-6 overflow-y-auto space-y-3 sm:space-y-4 flex-1">
            {filteredFacts.length === 0 ? (
              <div className="py-12 text-center text-stone-400 space-y-2">
                <Search className="w-8 h-8 mx-auto text-stone-300" />
                <p className="text-sm font-medium text-stone-600 dark:text-stone-300">
                  No facts match "{searchQuery}"
                </p>
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-xs text-orange-600 hover:underline font-semibold"
                >
                  Clear search query
                </button>
              </div>
            ) : (
              filteredFacts.map((fact) => {
                const isSpeaking = speakingFactId === fact.id;
                return (
                  <motion.div
                    key={fact.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`p-3.5 sm:p-4 rounded-2xl border transition-all group ${
                      isSpeaking
                        ? 'bg-orange-50/70 dark:bg-orange-950/40 border-orange-300 dark:border-orange-800 shadow-sm'
                        : 'bg-stone-50 dark:bg-stone-800/60 border-stone-200/60 dark:border-stone-700/60 hover:border-orange-200 dark:hover:border-orange-800/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="text-xl p-2 rounded-xl bg-white dark:bg-stone-700 shadow-xs shrink-0">
                          {fact.icon}
                        </span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-serif font-bold text-stone-900 dark:text-stone-100 text-sm">
                              {fact.title}
                            </h3>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-sans font-bold bg-orange-100/60 dark:bg-orange-950 text-orange-700 dark:text-orange-300">
                              {fact.highlight}
                            </span>
                            {isSpeaking && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white animate-pulse">
                                Speaking...
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-stone-600 dark:text-stone-300 font-sans leading-relaxed mt-1.5">
                            {fact.fact}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1 shrink-0">
                        {/* Audio Speak */}
                        <button
                          type="button"
                          onClick={() => handleSpeakFact(fact)}
                          className={`p-1.5 rounded-lg transition-colors text-xs flex items-center justify-center cursor-pointer ${
                            isSpeaking
                              ? 'bg-orange-600 text-white'
                              : 'text-stone-400 hover:text-orange-600 hover:bg-orange-50 dark:hover:bg-stone-700'
                          }`}
                          title={isSpeaking ? "Stop speaking" : "Listen to Inans read this fact"}
                        >
                          {isSpeaking ? (
                            <VolumeX className="w-3.5 h-3.5" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                        </button>

                        {/* Copy */}
                        <button
                          onClick={() => handleCopyFact(fact)}
                          className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 dark:hover:bg-stone-700 dark:hover:text-stone-200 transition-colors text-xs flex items-center justify-center cursor-pointer"
                          title="Copy fact"
                        >
                          {copiedFactId === fact.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <span className="text-[10px] font-sans font-bold text-stone-400 group-hover:text-stone-600 dark:group-hover:text-stone-300">Copy</span>
                          )}
                        </button>

                        {/* Ask in Chat */}
                        {onAskAboutFact && (
                          <button
                            onClick={() => {
                              onAskAboutFact(`Tell me more about this inans fact: ${fact.title}`);
                              onClose();
                            }}
                            className="p-1.5 rounded-lg text-orange-500 hover:text-orange-700 hover:bg-orange-50 dark:hover:bg-orange-950/40 transition-colors text-xs flex items-center justify-center gap-0.5 font-sans font-bold cursor-pointer"
                            title="Chat about this with inans"
                          >
                            <span className="text-[10px]">Ask</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-stone-100 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/90 flex items-center justify-between text-xs font-sans text-stone-500">
            <span>inans Natural Intelligence • Created with ❤️ by Inans Daniel</span>
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-full bg-stone-900 text-white dark:bg-white dark:text-stone-900 text-xs font-bold hover:bg-stone-800 transition-colors"
            >
              Close
            </button>
          </div>
        </motion.div>
      </div>
      )}
    </AnimatePresence>
  );
};
