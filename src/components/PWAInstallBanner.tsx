import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, X, Sparkles } from 'lucide-react';
import inansProfile from '../assets/images/inans_profile_1783881234753.jpg';

interface PWAInstallBannerProps {
  isVisible: boolean;
  onOpenModal: () => void;
  onDismiss: () => void;
  deferredPrompt?: any;
  onInstalled?: () => void;
  onPromptConsumed?: () => void;
}

export const PWAInstallBanner: React.FC<PWAInstallBannerProps> = ({
  isVisible,
  onOpenModal,
  onDismiss,
  deferredPrompt,
  onInstalled,
  onPromptConsumed
}) => {
  const [isPrompting, setIsPrompting] = React.useState(false);

  const handleDirectInstall = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isPrompting) return;
    const prompt = deferredPrompt || (typeof window !== 'undefined' ? (window as any).__inans_install_prompt : null);
    if (prompt && typeof prompt.prompt === 'function') {
      setIsPrompting(true);
      try {
        await prompt.prompt();
        const choice = await prompt.userChoice;
        if (choice?.outcome === 'accepted') {
          onInstalled?.();
          return;
        }
      } catch (err) {
        console.error('Direct install prompt error:', err);
      } finally {
        if (typeof window !== 'undefined' && (window as any).__inans_install_prompt === prompt) {
          (window as any).__inans_install_prompt = null;
        }
        onPromptConsumed?.();
        setIsPrompting(false);
      }
    }
    onOpenModal();
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="fixed bottom-24 left-4 right-4 md:left-auto md:right-6 md:w-96 z-30 bg-white/95 backdrop-blur-md rounded-2xl p-3 shadow-xl border border-orange-200/90 flex items-center justify-between gap-2.5 text-stone-800"
        >
          <div 
            onClick={onOpenModal}
            className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-orange-100 border border-orange-200/80 overflow-hidden shadow-xs shrink-0 group-hover:scale-105 transition-transform">
              <img 
                src={inansProfile} 
                alt="inans icon" 
                className="w-full h-full object-cover" 
                onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/icon-192.png'; }}
                referrerPolicy="no-referrer" 
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <p className="text-xs font-bold text-stone-900 truncate group-hover:text-orange-600 transition-colors">Install inans App</p>
                <Sparkles className="w-2.5 h-2.5 text-orange-500 shrink-0" />
              </div>
              <p className="text-[11px] text-stone-500 font-sans truncate">Add to device for full screen & 1-tap launch</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={isPrompting}
              onClick={handleDirectInstall}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-sans font-bold shadow-xs flex items-center gap-1 transition-all cursor-pointer active:scale-95 disabled:opacity-70"
            >
              <Download className="w-3 h-3" />
              <span>{isPrompting ? 'Opening...' : 'Install'}</span>
            </button>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss banner"
              className="p-1.5 text-stone-400 hover:text-stone-600 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
export default PWAInstallBanner;
