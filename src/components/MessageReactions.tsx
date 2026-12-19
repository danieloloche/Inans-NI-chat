import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SmilePlus } from 'lucide-react';
import { MESSAGE_REACTIONS } from '../data/voiceProfiles';

interface MessageReactionsProps {
  messageId: string;
  reactions?: Record<string, number>;
  userReaction?: string;
  onToggleReaction: (messageId: string, emoji: string) => void;
}

export const MessageReactions: React.FC<MessageReactionsProps> = ({
  messageId,
  reactions = {},
  userReaction,
  onToggleReaction,
}) => {
  const [showPicker, setShowPicker] = useState(false);

  const activeReactions = Object.entries(reactions).filter(([_, count]) => count > 0);

  return (
    <div className="relative inline-flex items-center gap-1.5 mt-1.5 flex-wrap">
      {/* Active Reactions Pills */}
      {activeReactions.map(([emoji, count]) => {
        const isUserReacted = userReaction === emoji;
        return (
          <motion.button
            key={emoji}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => onToggleReaction(messageId, emoji)}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-sans font-medium border transition-all ${
              isUserReacted
                ? 'bg-orange-100/90 border-orange-300 text-orange-800 shadow-2xs'
                : 'bg-white/80 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-50'
            }`}
          >
            <span>{emoji}</span>
            <span className="text-[10px] font-bold">{count}</span>
          </motion.button>
        );
      })}

      {/* Add Reaction Button */}
      <button
        onClick={() => setShowPicker(!showPicker)}
        className="inline-flex items-center justify-center p-1 rounded-full text-stone-400 hover:text-stone-600 dark:hover:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-all opacity-70 hover:opacity-100"
        title="Add emotional reaction"
      >
        <SmilePlus className="w-3.5 h-3.5" />
      </button>

      {/* Emoji Picker Popup */}
      <AnimatePresence>
        {showPicker && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 5 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 5 }}
            className="absolute left-0 bottom-full mb-1 z-30 flex items-center gap-1 p-1.5 rounded-full bg-white dark:bg-stone-800 shadow-xl border border-stone-200 dark:border-stone-700 backdrop-blur-md"
          >
            {MESSAGE_REACTIONS.map((item) => {
              const isSelected = userReaction === item.emoji;
              return (
                <button
                  key={item.emoji}
                  onClick={() => {
                    onToggleReaction(messageId, item.emoji);
                    setShowPicker(false);
                  }}
                  className={`p-1.5 rounded-full text-sm hover:scale-125 transition-transform flex items-center justify-center ${
                    isSelected ? 'bg-orange-100 ring-1 ring-orange-300' : 'hover:bg-stone-100 dark:hover:bg-stone-700'
                  }`}
                  title={item.label}
                >
                  {item.emoji}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
