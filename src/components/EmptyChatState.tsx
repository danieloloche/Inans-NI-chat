import { useMemo } from 'react';
import { motion } from 'motion/react';
import { InansLogo3D } from './InansLogo3D';
import { getDynamicWelcomingMessage } from '../utils/dynamicGreetings';

interface EmptyChatStateProps {
  userName?: string;
  isTyping?: boolean;
  onOpenSplash?: () => void;
}

export function EmptyChatState({
  userName,
  isTyping = false,
  onOpenSplash,
}: EmptyChatStateProps) {
  // Dynamically generated welcoming message that changes when closing/re-entering app
  const welcoming = useMemo(() => {
    return getDynamicWelcomingMessage(userName);
  }, [userName]);

  // If user is actively typing in the input box, hide completely so the user has full, clear space
  if (isTyping) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-xl mx-auto min-h-[50vh] sm:min-h-[55vh] flex flex-col items-center justify-center text-center px-4 py-8 select-none"
    >
      {/* Gemini-Style Central Emblem / Logo */}
      <motion.div
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.96 }}
        onClick={onOpenSplash}
        className="cursor-pointer mb-5 relative group"
        title="inans • Natural Intelligence"
      >
        <InansLogo3D size="md" interactive={true} showAura={true} showSparkles={true} />
      </motion.div>

      {/* Dynamic Welcoming Message */}
      <div className="space-y-2 max-w-md">
        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-stone-900 tracking-tight">
          <span className="bg-gradient-to-r from-orange-600 via-amber-600 to-stone-900 bg-clip-text text-transparent">
            {welcoming.headline}
          </span>
        </h1>
        <p className="text-base sm:text-lg font-sans text-stone-500 font-normal leading-relaxed">
          {welcoming.subtitle}
        </p>
      </div>
    </motion.div>
  );
}
