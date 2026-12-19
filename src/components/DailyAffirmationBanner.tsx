import React, { useState } from 'react';
import { Sun, Volume2, VolumeX, ArrowRight, X } from 'lucide-react';
import { Affirmation } from '../data/affirmations';

interface DailyAffirmationBannerProps {
  affirmation: Affirmation;
  onOpenModal: () => void;
  onSpeak: (text: string) => void;
  isSpeaking: boolean;
  onStopSpeaking: () => void;
}

export const DailyAffirmationBanner: React.FC<DailyAffirmationBannerProps> = ({
  affirmation,
  onOpenModal,
  onSpeak,
  isSpeaking,
  onStopSpeaking
}) => {
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    try {
      const today = new Date().toISOString().split('T')[0];
      return sessionStorage.getItem(`inans_banner_dismissed_${today}`) === 'true';
    } catch {
      return false;
    }
  });

  if (isDismissed) return null;

  const handleDismiss = () => {
    setIsDismissed(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      sessionStorage.setItem(`inans_banner_dismissed_${today}`, 'true');
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="mb-6 rounded-2xl bg-gradient-to-r from-orange-50/90 via-amber-50/80 to-stone-50/90 border border-orange-100/70 p-4 shadow-xs relative overflow-hidden group transition-all"
      id="daily-affirmation-banner"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="w-8 h-8 rounded-full bg-white border border-orange-100 flex items-center justify-center text-orange-500 shrink-0 shadow-2xs mt-0.5">
            <Sun className="w-4 h-4 text-amber-500" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-sans font-bold uppercase tracking-wider text-orange-600 bg-white/70 px-2 py-0.5 rounded-full border border-orange-100/60">
                Today's Affirmation
              </span>
              <span className="text-[10px] font-sans text-stone-400 font-medium">
                • {affirmation.theme}
              </span>
            </div>
            <p className="text-sm font-serif italic text-stone-800 line-clamp-2 leading-relaxed">
              "{affirmation.text}"
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => {
              if (isSpeaking) {
                onStopSpeaking();
              } else {
                onSpeak(affirmation.text);
              }
            }}
            className="p-1.5 rounded-lg bg-white/80 border border-stone-200/70 text-stone-600 hover:text-orange-600 hover:bg-white text-xs transition-colors"
            title="Listen to affirmation"
          >
            {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={onOpenModal}
            className="px-2.5 py-1.5 rounded-lg bg-white/80 hover:bg-white border border-stone-200/70 text-stone-700 hover:text-orange-600 text-xs font-sans font-medium flex items-center gap-1 transition-colors"
          >
            <span className="hidden sm:inline">Reflect</span>
            <ArrowRight className="w-3 h-3 text-orange-500" />
          </button>

          <button
            onClick={handleDismiss}
            className="p-1.5 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-100/50 transition-colors"
            title="Dismiss for this session"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
