import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Volume2, 
  VolumeX, 
  Wind, 
  CloudRain, 
  Sparkles, 
  Flame, 
  Play, 
  Square, 
  X,
  Music
} from 'lucide-react';
import { 
  soundscapeEngine, 
  SOUNDSCAPE_PRESETS, 
  SoundscapeId 
} from '../utils/soundscapes';

interface AmbientAudioPlayerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AmbientAudioPlayer({ isOpen, onClose }: AmbientAudioPlayerProps) {
  const [activeTrack, setActiveTrack] = useState<SoundscapeId | null>(soundscapeEngine.getActiveTrack());
  const [volume, setVolume] = useState<number>(soundscapeEngine.getVolume());
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [prevVolume, setPrevVolume] = useState<number>(volume);

  useEffect(() => {
    const checkState = () => {
      setActiveTrack(soundscapeEngine.getActiveTrack());
    };
    const interval = setInterval(checkState, 300);
    return () => clearInterval(interval);
  }, []);

  const handleToggleTrack = (id: SoundscapeId) => {
    if (activeTrack === id) {
      soundscapeEngine.stop();
      setActiveTrack(null);
    } else {
      soundscapeEngine.play(id);
      setActiveTrack(id);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVol = parseFloat(e.target.value);
    setVolume(newVol);
    if (newVol > 0 && isMuted) setIsMuted(false);
    soundscapeEngine.setVolume(newVol);
  };

  const handleToggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      setVolume(prevVolume || 0.45);
      soundscapeEngine.setVolume(prevVolume || 0.45);
    } else {
      setPrevVolume(volume);
      setIsMuted(true);
      setVolume(0);
      soundscapeEngine.setVolume(0);
    }
  };

  const getPresetIcon = (id: SoundscapeId) => {
    switch (id) {
      case 'theta_432': return <Wind className="w-4 h-4" />;
      case 'forest_rain': return <CloudRain className="w-4 h-4" />;
      case 'cosmic_drone': return <Sparkles className="w-4 h-4" />;
      case 'hearth_embers': return <Flame className="w-4 h-4" />;
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -8 }}
        transition={{ duration: 0.2 }}
        className="fixed top-16 right-4 sm:right-6 z-50 w-80 max-w-[calc(100vw-2rem)] bg-white/95 dark:bg-stone-900/95 backdrop-blur-xl border border-stone-200/80 dark:border-stone-800 rounded-3xl shadow-2xl p-4 text-stone-800 dark:text-stone-100"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-orange-100 dark:bg-orange-950/60 flex items-center justify-center text-orange-600 dark:text-orange-400">
              <Music className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold font-sans">Audio Sanctuary</h3>
              <p className="text-[10px] text-stone-500 dark:text-stone-400">Generative Web Audio • Offline</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Preset Tracks */}
        <div className="mt-3 space-y-2">
          {SOUNDSCAPE_PRESETS.map((preset) => {
            const isPlaying = activeTrack === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleToggleTrack(preset.id)}
                className={`w-full flex items-center justify-between p-2.5 rounded-2xl border transition-all text-left cursor-pointer ${
                  isPlaying
                    ? 'bg-orange-50 dark:bg-orange-950/40 border-orange-200 dark:border-orange-800/80 text-orange-900 dark:text-orange-200 shadow-xs'
                    : 'bg-stone-50/80 dark:bg-stone-800/50 hover:bg-stone-100 dark:hover:bg-stone-800 border-stone-200/60 dark:border-stone-800 text-stone-700 dark:text-stone-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className={`p-1.5 rounded-xl ${isPlaying ? 'bg-orange-500 text-white' : 'bg-stone-200 dark:bg-stone-700 text-stone-600 dark:text-stone-300'}`}>
                    {getPresetIcon(preset.id)}
                  </div>
                  <div>
                    <div className="text-xs font-bold leading-tight flex items-center gap-1.5">
                      {preset.name}
                      {isPlaying && (
                        <span className="flex items-center gap-0.5 ml-1">
                          <span className="w-1 h-2.5 bg-orange-500 rounded-full animate-pulse" />
                          <span className="w-1 h-4 bg-orange-500 rounded-full animate-pulse delay-75" />
                          <span className="w-1 h-1.5 bg-orange-500 rounded-full animate-pulse delay-150" />
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-stone-500 dark:text-stone-400 leading-tight">
                      {preset.tagline}
                    </div>
                  </div>
                </div>

                <div className="p-1">
                  {isPlaying ? (
                    <Square className="w-4 h-4 fill-orange-600 text-orange-600" />
                  ) : (
                    <Play className="w-4 h-4 text-stone-400 group-hover:text-stone-600" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Volume & Master Controls */}
        <div className="mt-4 pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center gap-3">
          <button
            type="button"
            onClick={handleToggleMute}
            className="p-1.5 rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500 dark:text-stone-400 transition-all cursor-pointer"
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-orange-600" />}
          </button>

          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={volume}
            onChange={handleVolumeChange}
            className="w-full h-1.5 bg-stone-200 dark:bg-stone-700 rounded-lg appearance-none cursor-pointer accent-orange-500"
            aria-label="Soundscape Volume"
          />

          <span className="text-[10px] font-mono text-stone-400 dark:text-stone-500 w-8 text-right">
            {Math.round(volume * 100)}%
          </span>
        </div>

        {/* Stop All button if playing */}
        {activeTrack && (
          <button
            type="button"
            onClick={() => {
              soundscapeEngine.stop();
              setActiveTrack(null);
            }}
            className="mt-3 w-full py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300 text-[11px] font-semibold transition-all cursor-pointer text-center"
          >
            Stop Ambient Sound
          </button>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
