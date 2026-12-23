import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Mic,
  MicOff,
  PhoneOff,
  Send,
  MessageSquare,
  ArrowLeft,
  X,
  ChevronDown,
  Video,
  VideoOff,
  RefreshCw,
  Monitor,
  MonitorOff,
  Square,
  Copy,
  Check,
  ArrowUpRight,
  Waves,
  Sun,
  Moon,
  Compass,
  Sparkles,
  Brain,
  Code2,
  CheckSquare,
  Heart,
} from 'lucide-react';
import { SVGWaveform } from './SVGWaveform';
import type { CognitiveMode } from '../data/intelligence';
import inansProfile from '../assets/images/inans_profile_1783881234753.jpg';

export interface LiveVoiceTranscriptItem {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export interface LiveVoiceActivity {
  state: 'idle' | 'listening' | 'thinking' | 'tool_running' | 'speaking';
  label: string;
}

export interface LiveVoiceCompanionProps {
  isVoiceActive: boolean;
  voiceStatus: string;
  voiceActivity?: LiveVoiceActivity | null;
  voiceVolume: number;
  voiceFrequencies: number[];
  resonance: number;
  isMicMuted: boolean;
  isSpeaking: boolean;
  selectedVoice?: string;
  cognitiveMode?: CognitiveMode;
  transcripts: LiveVoiceTranscriptItem[];
  onToggleMute: () => void;
  onStartVoice: (voiceName?: string) => void;
  onStopVoice: () => void;
  onInterruptSpeaking?: () => void;
  onSelectVoice?: (voiceName: string) => void;
  onSelectMode?: (mode: CognitiveMode) => void;
  onSendTextInput?: (text: string) => void;
  onSendVideoFrame?: (base64Jpeg: string) => void;
  onSaveTranscriptToChat?: (items: LiveVoiceTranscriptItem[]) => void;
  onBackToChat: () => void;
}

const LIVE_VOICES = [
  {
    id: 'Kore',
    name: 'Ursa / Kore',
    label: 'Calm & Mature',
    desc: 'Poised, warm senior-peer voice with steady composure',
    Icon: Waves,
  },
  {
    id: 'Zephyr',
    name: 'Zephyr',
    label: 'Warm & Bright',
    desc: 'Gentle, attentive cadence with natural ease',
    Icon: Sun,
  },
  {
    id: 'Charon',
    name: 'Charon',
    label: 'Deep & Steady',
    desc: 'Deep, grounded, unhurried masculine timbre',
    Icon: Moon,
  },
  {
    id: 'Fenrir',
    name: 'Fenrir',
    label: 'Clear & Grounded',
    desc: 'Confident, resonant masculine presence',
    Icon: Compass,
  },
  {
    id: 'Puck',
    name: 'Puck',
    label: 'Crisp & Lively',
    desc: 'Sharp, expressive conversational energy',
    Icon: Sparkles,
  },
];

const VOICE_FOCUS_MODES: Array<{
  id: CognitiveMode;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'companion', label: 'Soulful', Icon: Heart },
  { id: 'reasoning', label: 'Thinker', Icon: Brain },
  { id: 'coder', label: 'Code', Icon: Code2 },
  { id: 'creative', label: 'Creative', Icon: Sparkles },
  { id: 'planner', label: 'Planner', Icon: CheckSquare },
];

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const LiveVoiceCompanion: React.FC<LiveVoiceCompanionProps> = ({
  isVoiceActive,
  voiceStatus,
  voiceActivity,
  voiceVolume,
  voiceFrequencies,
  resonance,
  isMicMuted,
  isSpeaking,
  selectedVoice = 'Kore',
  cognitiveMode = 'companion',
  transcripts,
  onToggleMute,
  onStartVoice,
  onStopVoice,
  onInterruptSpeaking,
  onSelectVoice,
  onSelectMode,
  onSendTextInput,
  onSendVideoFrame,
  onSaveTranscriptToChat,
  onBackToChat,
}) => {
  const [showWhisperInput, setShowWhisperInput] = useState(false);
  const [quickInput, setQuickInput] = useState('');
  const [showVoiceMenu, setShowVoiceMenu] = useState(false);
  const [showAllTranscripts, setShowAllTranscripts] = useState(false);
  const [copiedTranscript, setCopiedTranscript] = useState(false);
  const [savedToChat, setSavedToChat] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);

  const [mediaMode, setMediaMode] = useState<'none' | 'camera' | 'screen'>('none');
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [canShareScreen, setCanShareScreen] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const frameIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const transcriptBoxRef = useRef<HTMLDivElement | null>(null);
  const voiceMenuRef = useRef<HTMLDivElement | null>(null);
  const onSendVideoFrameRef = useRef(onSendVideoFrame);
  onSendVideoFrameRef.current = onSendVideoFrame;

  const isCameraActive = mediaMode === 'camera';
  const isScreenActive = mediaMode === 'screen';
  const isVideoActive = mediaMode !== 'none';

  useEffect(() => {
    setCanShareScreen(
      typeof navigator !== 'undefined' &&
        Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function')
    );
  }, []);

  useEffect(() => {
    if (!isVoiceActive) {
      setCallSeconds(0);
      setSavedToChat(false);
      return;
    }
    const timer = setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isVoiceActive]);

  useEffect(() => {
    if (transcriptBoxRef.current) {
      transcriptBoxRef.current.scrollTop = transcriptBoxRef.current.scrollHeight;
    }
  }, [transcripts, showAllTranscripts]);

  useEffect(() => {
    if (!showVoiceMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (voiceMenuRef.current && !voiceMenuRef.current.contains(e.target as Node)) {
        setShowVoiceMenu(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowVoiceMenu(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [showVoiceMenu]);

  const normalizedVoice =
    selectedVoice === 'Ursa' || selectedVoice === 'Aoede' || selectedVoice === 'Ava'
      ? 'Kore'
      : selectedVoice;
  const activeVoiceObj = LIVE_VOICES.find((v) => v.id === normalizedVoice) || LIVE_VOICES[0];
  const ActiveVoiceIcon = activeVoiceObj.Icon;

  const stopMediaHardware = () => {
    if (frameIntervalRef.current) {
      clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      try {
        videoRef.current.srcObject = null;
      } catch {}
    }
  };

  useEffect(() => {
    if (!isVoiceActive && mediaMode !== 'none') {
      setMediaMode('none');
      stopMediaHardware();
    }
  }, [isVoiceActive, mediaMode]);

  useEffect(() => {
    let cancelled = false;
    if (!isVoiceActive || mediaMode === 'none') {
      stopMediaHardware();
      return;
    }

    const startVideoStream = async () => {
      try {
        setMediaError(null);
        stopMediaHardware();

        const stream =
          mediaMode === 'screen'
            ? await navigator.mediaDevices.getDisplayMedia({
                video: { frameRate: { ideal: 2, max: 5 } },
                audio: false,
              })
            : await navigator.mediaDevices.getUserMedia({
                video: {
                  facingMode: { ideal: cameraFacing },
                  width: { ideal: 640 },
                  height: { ideal: 480 },
                },
                audio: false,
              });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const primaryTrack = stream.getVideoTracks()[0];
        if (primaryTrack) {
          primaryTrack.addEventListener('ended', () => {
            if (!cancelled) {
              setMediaMode('none');
              stopMediaHardware();
            }
          });
        }

        mediaStreamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        if (!canvasRef.current) {
          canvasRef.current = document.createElement('canvas');
        }

        // Stream 1 FPS JPEG frames max per Live API spec
        const maxDim = mediaMode === 'screen' ? 960 : 640;
        const quality = mediaMode === 'screen' ? 0.78 : 0.72;
        frameIntervalRef.current = setInterval(() => {
          const videoEl = videoRef.current;
          const canvasEl = canvasRef.current;
          if (!videoEl || !canvasEl || videoEl.readyState < 2 || !onSendVideoFrameRef.current) return;
          const vw = videoEl.videoWidth || 640;
          const vh = videoEl.videoHeight || 480;
          const scale = Math.min(1, maxDim / Math.max(vw, vh));
          canvasEl.width = Math.max(1, Math.round(vw * scale));
          canvasEl.height = Math.max(1, Math.round(vh * scale));
          const ctx = canvasEl.getContext('2d');
          if (!ctx) return;
          ctx.drawImage(videoEl, 0, 0, canvasEl.width, canvasEl.height);
          const dataUrl = canvasEl.toDataURL('image/jpeg', quality);
          const base64 = dataUrl.split(',')[1];
          if (base64) {
            onSendVideoFrameRef.current(base64);
          }
        }, 1000);
      } catch (err: any) {
        if (!cancelled) {
          const isCancel = err?.name === 'NotAllowedError' && mediaMode === 'screen';
          if (!isCancel) {
            setMediaError(
              mediaMode === 'screen'
                ? 'Screen sharing could not start on this device.'
                : err?.message || 'Camera unavailable.'
            );
          }
          setMediaMode('none');
          stopMediaHardware();
        }
      }
    };

    startVideoStream();
    return () => {
      cancelled = true;
      stopMediaHardware();
    };
  }, [isVoiceActive, mediaMode, cameraFacing]);

  const handleSendPrompt = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!quickInput.trim()) return;
    if (onSendTextInput) {
      onSendTextInput(quickInput.trim());
      setQuickInput('');
      setShowWhisperInput(false);
    }
  };

  const handleCopyTranscript = async () => {
    if (transcripts.length === 0) return;
    const text = transcripts
      .map((item) => `${item.role === 'user' ? 'You' : 'Inans'}: ${item.text}`)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTranscript(true);
      setTimeout(() => setCopiedTranscript(false), 1800);
    } catch {}
  };

  const handleSaveToChat = () => {
    if (!onSaveTranscriptToChat || transcripts.length === 0) return;
    onSaveTranscriptToChat(transcripts);
    setSavedToChat(true);
  };

  const latestTranscript = transcripts.length > 0 ? transcripts[transcripts.length - 1] : null;

  // Derive calm, accurate headline from real call & tool activity
  const displayHeadline = (() => {
    if (!isVoiceActive) {
      return voiceStatus || 'Ready when you are';
    }
    if (isSpeaking) return 'Speaking';
    if (isMicMuted) return 'Microphone muted';
    if (voiceActivity?.state === 'tool_running' && voiceActivity.label) {
      return voiceActivity.label.replace(/\.+$/, '');
    }
    if (voiceActivity?.state === 'thinking') return 'Thinking';
    if (voiceStatus && !/^(listening|speaking)/i.test(voiceStatus)) {
      return voiceStatus.replace(/\.+$/, '');
    }
    return 'Listening';
  })();

  const displaySubline = (() => {
    if (!isVoiceActive) {
      return `${activeVoiceObj.name} · Natural voice, live lookups, camera and screen share`;
    }
    if (voiceActivity?.state === 'tool_running') {
      return 'Checking live details quietly while we talk';
    }
    if (isScreenActive) {
      return 'Sharing your screen · Speak anytime to ask about what is visible';
    }
    if (isCameraActive) {
      return 'Camera active · Point at anything and ask naturally';
    }
    if (isSpeaking) {
      return `${activeVoiceObj.name} · Speak or tap Stop to chime in`;
    }
    if (isMicMuted) {
      return 'Tap Unmute when you want to speak again';
    }
    return `${activeVoiceObj.name} · Speak naturally anytime`;
  })();

  return (
    <div className="flex flex-col items-center justify-between min-h-[78vh] py-4 sm:py-7 max-w-2xl mx-auto w-full px-4 relative">
      {/* Calm Editorial Top Bar (No visible language UI switcher; keeps invisible language switch intact) */}
      <div className="w-full flex items-center justify-between gap-3 z-20 relative">
        <button
          type="button"
          onClick={() => {
            stopMediaHardware();
            setMediaMode('none');
            onBackToChat();
          }}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-white/90 hover:bg-stone-100/90 border border-stone-200/80 text-stone-700 text-xs font-sans font-medium transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Chat</span>
        </button>

        <div className="flex items-center gap-2.5">
          {isVoiceActive && (
            <div className="inline-flex items-center gap-2 min-h-[44px] px-2.5 text-xs font-sans text-stone-600 tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
              <span className="font-medium text-stone-800">{formatDuration(callSeconds)}</span>
            </div>
          )}

          {/* Voice Persona Selector */}
          <div className="relative" ref={voiceMenuRef}>
            <button
              type="button"
              onClick={() => setShowVoiceMenu((prev) => !prev)}
              aria-expanded={showVoiceMenu}
              aria-haspopup="listbox"
              className="inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-xl bg-white/90 hover:bg-stone-50 border border-stone-200/80 text-stone-700 text-xs font-sans font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <ActiveVoiceIcon className="w-3.5 h-3.5 text-orange-600" />
              <span className="font-semibold text-stone-800">{activeVoiceObj.name}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-stone-400 transition-transform ${
                  showVoiceMenu ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {showVoiceMenu && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  role="listbox"
                  className="absolute right-0 mt-2 w-72 p-1.5 rounded-2xl bg-white border border-stone-200/90 shadow-lg z-50 space-y-0.5"
                >
                  <div className="px-2.5 py-1.5 text-[11px] font-sans font-medium text-stone-500">
                    Speaker voice
                  </div>
                  {LIVE_VOICES.map((v) => {
                    const isCurrent = v.id === normalizedVoice;
                    const Icon = v.Icon;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        role="option"
                        aria-selected={isCurrent}
                        onClick={() => {
                          onSelectVoice?.(v.id);
                          setShowVoiceMenu(false);
                        }}
                        className={`w-full flex items-start gap-2.5 min-h-[44px] px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-orange-50/90 text-stone-900 border border-orange-200/80'
                            : 'hover:bg-stone-50 text-stone-700 border border-transparent'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            isCurrent ? 'text-orange-600' : 'text-stone-400'
                          }`}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold font-sans text-stone-900">
                              {v.name}
                            </span>
                            <span
                              className={`text-[11px] font-medium ${
                                isCurrent ? 'text-orange-700' : 'text-stone-500'
                              }`}
                            >
                              {v.label}
                            </span>
                          </div>
                          <p className="text-[11px] text-stone-500 leading-snug mt-0.5">
                            {v.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Live Camera / Screen Preview Pip */}
      <AnimatePresence>
        {isVoiceActive && isVideoActive && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="w-full max-w-sm mt-3 rounded-2xl overflow-hidden border border-stone-200/90 bg-stone-950 shadow-sm relative aspect-video z-10"
          >
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-sans font-medium text-white bg-black/55 backdrop-blur-sm px-2.5 py-1 rounded-lg">
                {isScreenActive ? 'Screen live' : 'Camera live'}
              </span>
              <div className="flex items-center gap-1.5">
                {isCameraActive && (
                  <button
                    type="button"
                    onClick={() =>
                      setCameraFacing((prev) => (prev === 'environment' ? 'user' : 'environment'))
                    }
                    aria-label="Switch camera"
                    className="w-9 h-9 rounded-lg bg-black/55 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-sm cursor-pointer transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    stopMediaHardware();
                    setMediaMode('none');
                  }}
                  aria-label={isScreenActive ? 'Stop screen share' : 'Turn off camera'}
                  className="w-9 h-9 rounded-lg bg-black/55 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-sm cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Resonant Centerpiece */}
      <div className="flex flex-col items-center justify-center my-auto w-full relative py-3">
        <motion.div
          animate={{
            scale: 1 + resonance * 0.35 + (voiceVolume > 0.08 ? voiceVolume * 0.35 : 0),
            opacity: isVoiceActive ? 0.16 + resonance * 0.22 : 0.05,
          }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="absolute inset-x-12 inset-y-8 bg-gradient-to-tr from-orange-300/60 via-amber-200/50 to-orange-100/40 rounded-full blur-3xl -z-10 pointer-events-none"
        />

        <SVGWaveform
          volume={voiceVolume}
          resonance={resonance}
          active={isVoiceActive}
          isSpeaking={isSpeaking}
          frequencyData={voiceFrequencies}
          size={isVideoActive ? 216 : 276}
        >
          <div
            className={`relative rounded-full bg-white border border-stone-200/90 flex items-center justify-center shadow-sm overflow-hidden transition-transform duration-200 ${
              isVideoActive ? 'w-28 h-28 sm:w-32 sm:h-32' : 'w-40 h-40 sm:w-44 sm:h-44'
            }`}
          >
            <motion.div
              animate={{
                scale: isVoiceActive && voiceVolume > 0.05 ? 1.04 : 1,
              }}
              transition={{ duration: 0.12, ease: 'easeOut' }}
              className={`relative z-10 rounded-full overflow-hidden border border-stone-200/60 flex items-center justify-center ${
                isVideoActive ? 'w-24 h-24 sm:w-28 sm:h-28' : 'w-32 h-32 sm:w-36 sm:h-36'
              }`}
            >
              <img
                src={inansProfile}
                alt="Inans"
                className={`w-full h-full object-cover transition-opacity duration-300 ${
                  isVoiceActive || isSpeaking ? 'opacity-100' : 'opacity-80'
                }`}
                onError={(e) => {
                  e.currentTarget.src = '/icon-192.jpg';
                }}
                referrerPolicy="no-referrer"
              />
            </motion.div>
          </div>
        </SVGWaveform>

        {/* Live Status & Calm Subtitle Block */}
        <div className="mt-4 text-center space-y-1.5 max-w-lg w-full px-1">
          <h2 className="text-2xl sm:text-[1.75rem] font-normal text-stone-900 tracking-tight font-serif break-words">
            {displayHeadline}
          </h2>
          <p className="text-xs sm:text-[13px] text-stone-500 font-sans leading-relaxed">
            {displaySubline}
          </p>

          {mediaError && (
            <p className="text-xs text-red-700 font-sans pt-1">{mediaError}</p>
          )}
        </div>

        {/* Mid-Call Focus Mode Strip (adapts live via sendContextUpdate without reconnecting) */}
        {onSelectMode && (
          <div
            className="mt-5 flex items-center justify-center flex-wrap gap-1.5 max-w-lg"
            role="group"
            aria-label="Conversation focus"
          >
            {VOICE_FOCUS_MODES.map(({ id, label, Icon }) => {
              const active = cognitiveMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectMode(id)}
                  className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl text-xs font-sans font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-stone-900 text-stone-50'
                      : 'bg-white/85 hover:bg-stone-100 text-stone-600 border border-stone-200/80'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Clean Live Subtitles / Expandable Transcript */}
        {isVoiceActive && latestTranscript && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="mt-5 bg-white/95 px-4 py-3 rounded-2xl border border-stone-200/80 text-xs sm:text-sm font-sans text-stone-700 max-w-lg w-full mx-auto text-left"
          >
            <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-stone-100">
              <span className="text-[11px] font-medium text-stone-500">
                {showAllTranscripts ? `Transcript · ${transcripts.length} turns` : 'Live captions'}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleCopyTranscript}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600 hover:text-stone-900 cursor-pointer transition-colors"
                >
                  {copiedTranscript ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                {onSaveTranscriptToChat && (
                  <button
                    type="button"
                    onClick={handleSaveToChat}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600 hover:text-stone-900 cursor-pointer transition-colors"
                  >
                    <ArrowUpRight className="w-3 h-3" />
                    <span>{savedToChat ? 'Saved' : 'Save to chat'}</span>
                  </button>
                )}
                {transcripts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setShowAllTranscripts((prev) => !prev)}
                    className="text-[11px] font-semibold text-orange-700 hover:text-orange-800 cursor-pointer transition-colors"
                  >
                    {showAllTranscripts ? 'Latest' : 'Full call'}
                  </button>
                )}
              </div>
            </div>

            <div
              ref={transcriptBoxRef}
              className={`overflow-y-auto space-y-2 pr-1 break-words [overflow-wrap:anywhere] leading-relaxed ${
                showAllTranscripts ? 'max-h-48' : 'max-h-24'
              }`}
            >
              {(showAllTranscripts ? transcripts : [latestTranscript]).map((item) => (
                <div key={item.id} className="text-[13px] leading-relaxed">
                  <span
                    className={`font-semibold mr-1.5 ${
                      item.role === 'user' ? 'text-stone-600' : 'text-orange-700'
                    }`}
                  >
                    {item.role === 'user' ? 'You' : 'Inans'}
                  </span>
                  <span className="text-stone-800">{item.text}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Post-call save option if transcripts exist after ending */}
        {!isVoiceActive && transcripts.length > 0 && onSaveTranscriptToChat && (
          <div className="mt-5 flex items-center gap-3 text-xs font-sans">
            <button
              type="button"
              onClick={handleSaveToChat}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-white hover:bg-stone-50 border border-stone-200/90 text-stone-700 font-medium transition-colors cursor-pointer"
            >
              {savedToChat ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
              <span>{savedToChat ? 'Saved to chat' : `Save recap (${transcripts.length} turns)`}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyTranscript}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-white hover:bg-stone-50 border border-stone-200/90 text-stone-700 font-medium transition-colors cursor-pointer"
            >
              {copiedTranscript ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedTranscript ? 'Copied' : 'Copy transcript'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Quiet Note Input Bar */}
      <AnimatePresence>
        {isVoiceActive && showWhisperInput && onSendTextInput && (
          <motion.form
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            onSubmit={handleSendPrompt}
            className="w-full max-w-lg flex items-center gap-2 mb-4 z-10"
          >
            <input
              type="text"
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              placeholder="Send a quiet note, link, or question..."
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-white border border-stone-200 text-sm font-sans text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-400/70"
              autoFocus
            />
            <button
              type="submit"
              disabled={!quickInput.trim()}
              aria-label="Send note"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-40 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowWhisperInput(false)}
              aria-label="Close note input"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-white hover:bg-stone-100 border border-stone-200 text-stone-600 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Primary Bottom Control Dock */}
      <div className="w-full max-w-lg flex items-center justify-center z-10 pt-2">
        {isVoiceActive ? (
          <div className="flex items-center justify-center flex-wrap gap-2.5 sm:gap-3 w-full">
            {/* Camera Toggle */}
            {onSendVideoFrame && (
              <button
                type="button"
                onClick={() => setMediaMode((prev) => (prev === 'camera' ? 'none' : 'camera'))}
                aria-pressed={isCameraActive}
                title={isCameraActive ? 'Turn off camera' : 'Share camera'}
                className={`min-w-[60px] min-h-[60px] px-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  isCameraActive
                    ? 'bg-orange-50 text-orange-800 border border-orange-300'
                    : 'bg-white hover:bg-stone-50 text-stone-700 border border-stone-200/90'
                }`}
              >
                {isCameraActive ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
                <span className="text-[11px] font-sans font-medium leading-none">
                  {isCameraActive ? 'Cam on' : 'Camera'}
                </span>
              </button>
            )}

            {/* Screen Share Toggle (shown when supported) */}
            {onSendVideoFrame && canShareScreen && (
              <button
                type="button"
                onClick={() => setMediaMode((prev) => (prev === 'screen' ? 'none' : 'screen'))}
                aria-pressed={isScreenActive}
                title={isScreenActive ? 'Stop sharing screen' : 'Share screen'}
                className={`min-w-[60px] min-h-[60px] px-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  isScreenActive
                    ? 'bg-orange-50 text-orange-800 border border-orange-300'
                    : 'bg-white hover:bg-stone-50 text-stone-700 border border-stone-200/90'
                }`}
              >
                {isScreenActive ? (
                  <Monitor className="w-5 h-5" />
                ) : (
                  <MonitorOff className="w-5 h-5" />
                )}
                <span className="text-[11px] font-sans font-medium leading-none">
                  {isScreenActive ? 'Sharing' : 'Screen'}
                </span>
              </button>
            )}

            {/* Mute Microphone */}
            <button
              type="button"
              onClick={onToggleMute}
              aria-pressed={isMicMuted}
              title={isMicMuted ? 'Unmute microphone' : 'Mute microphone'}
              className={`min-w-[60px] min-h-[60px] px-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                isMicMuted
                  ? 'bg-amber-50 text-amber-900 border border-amber-300'
                  : 'bg-white hover:bg-stone-50 text-stone-700 border border-stone-200/90'
              }`}
            >
              {isMicMuted ? (
                <MicOff className="w-5 h-5 text-amber-800" />
              ) : (
                <Mic className="w-5 h-5" />
              )}
              <span className="text-[11px] font-sans font-medium leading-none">
                {isMicMuted ? 'Muted' : 'Mute'}
              </span>
            </button>

            {/* Interrupt / Stop Speaking (shown while Inans is talking) */}
            {isSpeaking && onInterruptSpeaking && (
              <button
                type="button"
                onClick={onInterruptSpeaking}
                title="Stop speaking and listen"
                className="min-w-[60px] min-h-[60px] px-2 rounded-2xl bg-stone-900 hover:bg-stone-800 text-white flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                <Square className="w-4 h-4 fill-current" />
                <span className="text-[11px] font-sans font-medium leading-none">Stop</span>
              </button>
            )}

            {/* Quiet Note Toggle */}
            <button
              type="button"
              onClick={() => setShowWhisperInput((prev) => !prev)}
              aria-pressed={showWhisperInput}
              title="Type a quiet note during the call"
              className={`min-w-[60px] min-h-[60px] px-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                showWhisperInput
                  ? 'bg-orange-50 text-orange-800 border border-orange-300'
                  : 'bg-white hover:bg-stone-50 text-stone-700 border border-stone-200/90'
              }`}
            >
              <MessageSquare className="w-5 h-5" />
              <span className="text-[11px] font-sans font-medium leading-none">Note</span>
            </button>

            {/* End Call */}
            <button
              type="button"
              onClick={() => {
                stopMediaHardware();
                setMediaMode('none');
                onStopVoice();
              }}
              title="End voice call"
              className="min-w-[64px] min-h-[60px] px-2 rounded-2xl bg-red-600 hover:bg-red-700 text-white flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <PhoneOff className="w-5 h-5" />
              <span className="text-[11px] font-sans font-medium leading-none">End</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2.5 w-full max-w-sm">
            <button
              type="button"
              onClick={() => onStartVoice(normalizedVoice)}
              className="w-full min-h-[54px] px-7 rounded-2xl bg-stone-900 hover:bg-stone-800 text-stone-50 font-sans font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              <Mic className="w-4 h-4 text-orange-400" />
              <span>Start Live Voice</span>
            </button>
            <p className="text-[11px] text-stone-500 font-sans text-center">
              Switch focus, share your screen or camera, or interrupt anytime.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LiveVoiceCompanion;
