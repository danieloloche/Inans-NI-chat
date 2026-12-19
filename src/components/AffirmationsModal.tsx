import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Heart, Volume2, VolumeX, Copy, Check, RotateCcw, MessageSquare, Bookmark, Trash2, X, Compass, Sun, Share2 } from 'lucide-react';
import { Affirmation, getSavedAffirmations, saveAffirmationsList, refreshDailyAffirmation } from '../data/affirmations';

interface AffirmationsModalProps {
  isOpen?: boolean;
  currentAffirmation: Affirmation;
  onUpdateAffirmation: (affirmation: Affirmation) => void;
  onClose: () => void;
  onReflect: (affirmation: Affirmation) => void;
  onSpeak: (text: string) => void;
  isSpeaking: boolean;
  onStopSpeaking: () => void;
  onShare?: (text: string, id?: string) => void;
}

export const AffirmationsModal: React.FC<AffirmationsModalProps> = ({
  isOpen = true,
  currentAffirmation,
  onUpdateAffirmation,
  onClose,
  onReflect,
  onSpeak,
  isSpeaking,
  onStopSpeaking,
  onShare
}) => {
  const [activeTab, setActiveTab] = useState<'today' | 'saved'>('today');
  const [savedList, setSavedList] = useState<Affirmation[]>(() => getSavedAffirmations());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isCurrentSaved = savedList.some(item => item.id === currentAffirmation.id);

  const handleToggleFavorite = (aff: Affirmation) => {
    const exists = savedList.some(item => item.id === aff.id);
    let updated: Affirmation[];
    if (exists) {
      updated = savedList.filter(item => item.id !== aff.id);
    } else {
      updated = [aff, ...savedList];
    }
    setSavedList(updated);
    saveAffirmationsList(updated);
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(`"${text}" — inans`);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error("Clipboard copy failed", err);
    }
  };

  const handleShare = (text: string, id: string) => {
    if (onShare) {
      onShare(`"${text}" — Daily Affirmation from inans`, id);
    } else if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({
        title: 'inans Daily Affirmation',
        text: `"${text}" — inans`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      handleCopy(text, id);
    }
  };

  const handleRefresh = () => {
    const nextAffirmation = refreshDailyAffirmation(currentAffirmation.id);
    onUpdateAffirmation(nextAffirmation);
  };

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  }).format(new Date());

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="affirmations-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          id="affirmations-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-900/60 backdrop-blur-md overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key="affirmations-modal-dialog"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="w-full max-w-md bg-white border border-stone-100 rounded-[2rem] shadow-2xl p-5 sm:p-6 overflow-hidden max-h-[88vh] flex flex-col z-50 my-auto"
            id="inans-affirmations-panel"
            onClick={(e) => e.stopPropagation()}
          >
        {/* Header with Title and Copy + Close Controls */}
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-500 shadow-2xs">
              <Sun className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-stone-800 leading-tight">Daily Affirmation</h3>
              <span className="text-[10px] text-orange-500 font-sans font-bold uppercase tracking-wider">
                {formattedDate}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Header Copy Button */}
            <button
              onClick={() => handleCopy(currentAffirmation.text, 'header-copy')}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone-50 hover:bg-orange-50 text-stone-600 hover:text-orange-600 border border-stone-200/70 text-xs font-sans font-medium transition-colors cursor-pointer"
              title="Copy affirmation to clipboard"
              id="affirmations-header-copy-btn"
            >
              {copiedId === 'header-copy' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-600 text-[11px] font-semibold">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-stone-500" />
                  <span className="text-[11px]">Copy</span>
                </>
              )}
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-stone-50 hover:bg-stone-100 text-stone-400 hover:text-stone-600 flex items-center justify-center transition-colors cursor-pointer"
              title="Close"
              id="close-affirmations-btn"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 bg-stone-50 p-1 rounded-xl mb-4 border border-stone-100 text-xs font-sans font-medium shrink-0">
          <button
            onClick={() => setActiveTab('today')}
            className={`flex-1 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'today'
                ? 'bg-white text-stone-800 shadow-sm font-bold'
                : 'text-stone-400 hover:text-stone-600'
            }`}
            id="affirmations-today-tab"
          >
            <Sparkles className="w-3.5 h-3.5 text-orange-400" />
            Today's Spark
          </button>
          <button
            onClick={() => setActiveTab('saved')}
            className={`flex-1 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'saved'
                ? 'bg-white text-stone-800 shadow-sm font-bold'
                : 'text-stone-400 hover:text-stone-600'
            }`}
            id="affirmations-saved-tab"
          >
            <Bookmark className="w-3.5 h-3.5 text-amber-500" />
            Saved ({savedList.length})
          </button>
        </div>

        <div className="overflow-y-auto flex-1 pr-0.5">
          {activeTab === 'today' ? (
            <div>
              {/* Main Affirmation Card */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-50/70 via-orange-50/40 to-stone-50/70 border border-orange-100/60 p-5 mb-4 shadow-sm">
                {/* Soft decorative glow behind quote */}
                <div className="absolute -top-10 -right-10 w-28 h-28 bg-orange-200/30 rounded-full blur-2xl pointer-events-none" />
                
                <div className="flex items-center justify-between mb-3">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-sans font-bold uppercase tracking-wider bg-white/80 text-orange-600 border border-orange-100 shadow-2xs">
                    <Compass className="w-3 h-3 text-orange-500" />
                    {currentAffirmation.theme}
                  </span>

                  <span className="text-[10px] font-sans text-stone-400 font-medium">
                    Constant for your day
                  </span>
                </div>

                {/* Quote Content */}
                <blockquote className="relative my-3">
                  <span className="text-3xl text-orange-300 font-serif leading-none select-none block -mb-2">“</span>
                  <p className="text-stone-800 text-base font-serif italic leading-relaxed px-1">
                    {currentAffirmation.text}
                  </p>
                  <span className="text-3xl text-orange-300 font-serif leading-none select-none block text-right -mt-2">”</span>
                </blockquote>

                <div className="flex items-center justify-between pt-2 border-t border-orange-100/50 mt-3 text-xs">
                  <span className="text-stone-500 font-sans font-semibold text-[11px] flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
                    From inans with care
                  </span>

                  <div className="flex items-center gap-1">
                    {/* Audio voice playback */}
                    <button
                      onClick={() => {
                        if (isSpeaking) {
                          onStopSpeaking();
                        } else {
                          onSpeak(currentAffirmation.text);
                        }
                      }}
                      className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                        isSpeaking 
                          ? 'bg-orange-500 border-orange-500 text-white animate-pulse'
                          : 'bg-white/80 border-stone-200/80 text-stone-600 hover:text-orange-600 hover:bg-white'
                      }`}
                      title={isSpeaking ? "Pause speech" : "Listen in inans voice"}
                      id="affirmation-speak-btn"
                    >
                      {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    </button>

                    {/* Small Share button */}
                    <button
                      onClick={() => handleShare(currentAffirmation.text, currentAffirmation.id)}
                      className="p-1.5 rounded-lg bg-white/80 border border-stone-200/80 text-stone-600 hover:text-orange-600 hover:bg-white transition-all cursor-pointer"
                      title="Share this daily affirmation"
                      id="affirmation-share-btn"
                    >
                      <Share2 className="w-3.5 h-3.5 text-orange-600" />
                    </button>

                    {/* Copy button */}
                    <button
                      onClick={() => handleCopy(currentAffirmation.text, currentAffirmation.id)}
                      className="p-1.5 rounded-lg bg-white/80 border border-stone-200/80 text-stone-600 hover:text-orange-600 hover:bg-white transition-all cursor-pointer"
                      title="Copy to clipboard"
                      id="affirmation-copy-btn"
                    >
                      {copiedId === currentAffirmation.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {/* Save toggle */}
                    <button
                      onClick={() => handleToggleFavorite(currentAffirmation)}
                      className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                        isCurrentSaved
                          ? 'bg-red-50 border-red-100 text-red-500'
                          : 'bg-white/80 border-stone-200/80 text-stone-400 hover:text-red-500 hover:bg-white'
                      }`}
                      title={isCurrentSaved ? "Remove from saved" : "Save affirmation"}
                      id="affirmation-save-btn"
                    >
                      <Heart className={`w-3.5 h-3.5 ${isCurrentSaved ? 'fill-red-500' : ''}`} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Interactive Actions */}
              <div className="space-y-2">
                <button
                  onClick={() => {
                    onReflect(currentAffirmation);
                    onClose();
                  }}
                  className="w-full py-2.5 px-4 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-sans font-bold transition-all shadow-sm flex items-center justify-center gap-2 group cursor-pointer"
                  id="affirmation-reflect-btn"
                >
                  <MessageSquare className="w-3.5 h-3.5 transition-transform group-hover:scale-110" />
                  Reflect with inans on this
                </button>

                <button
                  onClick={handleRefresh}
                  className="w-full py-2 px-3 bg-stone-50 hover:bg-stone-100 text-stone-500 hover:text-stone-700 rounded-xl text-xs font-sans font-medium transition-all flex items-center justify-center gap-1.5 border border-stone-100 cursor-pointer"
                  title="Pick another uplifting message"
                  id="affirmation-refresh-btn"
                >
                  <RotateCcw className="w-3 h-3 text-stone-400" />
                  Draw another spark for today
                </button>
              </div>

              {/* Subtle info footer */}
              <p className="text-[11px] text-stone-400 text-center font-sans mt-4 leading-relaxed">
                Your affirmation stays saved in your browser throughout the day so you can return to its warmth anytime.
              </p>
            </div>
          ) : (
            /* Saved Affirmations List */
            <div className="space-y-3">
              {savedList.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <div className="w-10 h-10 mx-auto rounded-full bg-amber-50 text-amber-500 flex items-center justify-center">
                    <Bookmark className="w-4 h-4" />
                  </div>
                  <p className="text-xs text-stone-600 font-bold">No saved affirmations yet</p>
                  <p className="text-[11px] text-stone-400 max-w-[200px] mx-auto leading-normal">
                    Click the heart icon on any daily affirmation to keep it here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                  {savedList.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 bg-stone-50/80 hover:bg-stone-50 border border-stone-100 rounded-xl space-y-2 transition-all group"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-sans font-bold uppercase tracking-wider text-orange-500 bg-orange-50 px-2 py-0.5 rounded-md">
                          {item.theme}
                        </span>
                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
                          <button
                            onClick={() => handleShare(item.text, item.id)}
                            className="p-1 text-stone-400 hover:text-orange-600 rounded transition-colors cursor-pointer"
                            title="Share"
                          >
                            <Share2 className="w-3 h-3 text-orange-600" />
                          </button>
                          <button
                            onClick={() => handleCopy(item.text, item.id)}
                            className="p-1 text-stone-400 hover:text-stone-600 rounded cursor-pointer"
                            title="Copy"
                          >
                            {copiedId === item.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          </button>
                          <button
                            onClick={() => handleToggleFavorite(item)}
                            className="p-1 text-red-400 hover:text-red-600 rounded cursor-pointer"
                            title="Remove"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-stone-700 font-serif italic leading-relaxed">
                        "{item.text}"
                      </p>

                      <button
                        onClick={() => {
                          onReflect(item);
                          onClose();
                        }}
                        className="text-[10px] text-orange-600 font-sans font-bold hover:underline flex items-center gap-1 pt-1 cursor-pointer"
                      >
                        <MessageSquare className="w-2.5 h-2.5" />
                        Discuss with inans
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
      )}
    </AnimatePresence>
  );
};
