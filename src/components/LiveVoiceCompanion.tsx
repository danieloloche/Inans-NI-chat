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
} from 'lucide-react';
import { SVGWaveform } from './SVGWaveform';
import inansProfile from '../assets/images/inans_profile_1783881234753.jpg';

export interface LiveVoiceTranscriptItem {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export interface LiveVoiceCompanionProps {
  isVoiceActive: boolean;
  voiceStatus: string;
  voiceVolume: number;
  voiceFrequencies: number[];
  resonance: number;
  isMicMuted: boolean;
  isSpeaking: boolean;
  selectedVoice?: string;
  transcripts: LiveVoiceTranscriptItem[];
  onToggleMute: () => void;
  onStartVoice: (voiceName?: string) => void;
  onStopVoice: () => void;
  onSelectVoice?: (voiceName: string) => void;
  onSendTextInput?: (text: string) => void;
  onSendVideoFrame?: (base64Jpeg: string) => void;
  onBackToChat: () => void;
}

const LIVE_VOICES = [
  { id: 'Kore', name: 'Ursa / Kore', label: 'Calm & Mature', desc: 'Poised, warm senior-peer voice with grounded composure', icon: '🎙️' },
  { id: 'Zephyr', name: 'Zephyr', label: 'Warm & Bright', desc: 'Kind, gentle feminine cadence with calm ease', icon: '🍃' },
  { id: 'Charon', name: 'Charon', label: 'Deep & Mature', desc: 'Deep, calm, grounded masculine timbre', icon: '🌊' },
  { id: 'Fenrir', name: 'Fenrir', label: 'Steady & Grounded', desc: 'Confident, resonant masculine presence', icon: '🪵' },
  { id: 'Puck', name: 'Puck', label: 'Crisp & Expressive', desc: 'Crisp, attentive conversational tone', icon: '✨' },
];

export const LiveVoiceCompanion: React.FC<LiveVoiceCompanionProps> = ({
  isVoiceActive,
  voiceStatus,
  voiceVolume,
  voiceFrequencies,
  resonance,
  isMicMuted,
  isSpeaking,
  selectedVoice = 'Kore',
  transcripts,
  onToggleMute,
  onStartVoice,
  onStopVoice,
  onSelectVoice,
  onSendTextInput,
  onSendVideoFrame,
  onBackToChat,
}) => {
  const [showWhisperInput, setShowWhisperInput] = useState(false);
  const [quickInput, setQuickInput] = useState('');
  const [showVoiceMenu, setShowVoiceMenu] = useState(false);
  const [showAllTranscripts, setShowAllTranscripts] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const frameIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const transcriptBoxRef = useRef<HTMLDivElement | null>(null);
  const onSendVideoFrameRef = useRef(onSendVideoFrame);
  onSendVideoFrameRef.current = onSendVideoFrame;

  useEffect(() => {
    if (transcriptBoxRef.current) {
      transcriptBoxRef.current.scrollTop = transcriptBoxRef.current.scrollHeight;
    }
  }, [transcripts, showAllTranscripts]);

  const normalizedVoice = (selectedVoice === 'Ursa' || selectedVoice === 'Aoede' || selectedVoice === 'Ava') ? 'Kore' : selectedVoice;
  const activeVoiceObj = LIVE_VOICES.find((v) => v.id === normalizedVoice) || LIVE_VOICES[0];

  const stopCameraHardware = () => {
    if (frameIntervalRef.current) {
      clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      cameraStreamRef.current = null;
    }
    if (videoRef.current) {
      try {
        videoRef.current.srcObject = null;
      } catch {}
    }
  };

  useEffect(() => {
    if (!isVoiceActive && isCameraActive) {
      setIsCameraActive(false);
      stopCameraHardware();
    }
  }, [isVoiceActive, isCameraActive]);

  useEffect(() => {
    let cancelled = false;
    if (!isVoiceActive || !isCameraActive) {
      stopCameraHardware();
      return;
    }

    const startCamera = async () => {
      try {
        setCameraError(null);
        stopCameraHardware();
        const stream = await navigator.mediaDevices.getUserMedia({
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
        cameraStreamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        if (!canvasRef.current) {
          canvasRef.current = document.createElement('canvas');
        }

        // Stream 1 FPS JPEG frames max per Gemini Live API specification
        frameIntervalRef.current = setInterval(() => {
          const videoEl = videoRef.current;
          const canvasEl = canvasRef.current;
          if (!videoEl || !canvasEl || videoEl.readyState < 2 || !onSendVideoFrameRef.current) return;
          const vw = videoEl.videoWidth || 640;
          const vh = videoEl.videoHeight || 480;
          const maxDim = 640;
          const scale = Math.min(1, maxDim / Math.max(vw, vh));
          canvasEl.width = Math.max(1, Math.round(vw * scale));
          canvasEl.height = Math.max(1, Math.round(vh * scale));
          const ctx = canvasEl.getContext('2d');
          if (!ctx) return;
          ctx.drawImage(videoEl, 0, 0, canvasEl.width, canvasEl.height);
          const dataUrl = canvasEl.toDataURL('image/jpeg', 0.72);
          const base64 = dataUrl.split(',')[1];
          if (base64) {
            onSendVideoFrameRef.current(base64);
          }
        }, 1000);
      } catch (err: any) {
        if (!cancelled) {
          setCameraError(err?.message || 'Camera unavailable');
          setIsCameraActive(false);
          stopCameraHardware();
        }
      }
    };

    startCamera();
    return () => {
      cancelled = true;
      stopCameraHardware();
    };
  }, [isVoiceActive, isCameraActive, cameraFacing]);

  const handleSendPrompt = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!quickInput.trim()) return;
    if (onSendTextInput) {
      onSendTextInput(quickInput.trim());
      setQuickInput('');
      setShowWhisperInput(false);
    }
  };

  const latestTranscript = transcripts.length > 0 ? transcripts[transcripts.length - 1] : null;

  return (
    <div className="flex flex-col items-center justify-between min-h-[75vh] py-4 sm:py-8 max-w-xl mx-auto w-full px-4 relative">
      {/* Clean Gemini Live-style Top Bar (Back to Chat + Voice Persona only; zero visible language UI) */}
      <div className="w-full flex items-center justify-between gap-2 z-20 relative">
        <button
          type="button"
          onClick={() => {
            stopCameraHardware();
            setIsCameraActive(false);
            onBackToChat();
          }}
          className="flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-white/90 hover:bg-stone-100 backdrop-blur-md border border-stone-200/80 text-stone-700 text-xs font-sans font-medium transition-all shadow-2xs cursor-pointer active:scale-95 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Chat</span>
        </button>

        <div className="flex items-center gap-2">
          {isVoiceActive && (
            <div className="flex items-center gap-2 px-3 py-2 text-xs font-sans font-medium text-orange-700">
              <span className="w-2 h-2 rounded-full bg-orange-500 animate-ping" />
              <span>Live</span>
            </div>
          )}

          {/* Voice Persona Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowVoiceMenu((prev) => !prev)}
              className="flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-white/90 hover:bg-stone-50 backdrop-blur-md border border-stone-200/80 text-stone-700 text-xs font-sans font-medium transition-all shadow-2xs cursor-pointer active:scale-95 whitespace-nowrap"
            >
              <span>{activeVoiceObj.icon}</span>
              <span className="font-semibold text-stone-800">{activeVoiceObj.name}</span>
              <ChevronDown className={`w-3.5 h-3.5 text-stone-400 transition-transform ${showVoiceMenu ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
              {showVoiceMenu && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  className="absolute right-0 mt-2 w-64 p-1.5 rounded-2xl bg-white/95 backdrop-blur-lg border border-stone-200 shadow-xl z-50 space-y-1"
                >
                  <div className="px-2.5 py-1 text-[10px] font-sans font-bold uppercase tracking-wider text-stone-400">
                    Voice Persona
                  </div>
                  {LIVE_VOICES.map((v) => {
                    const isCurrent = v.id === normalizedVoice;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          onSelectVoice?.(v.id);
                          setShowVoiceMenu(false);
                        }}
                        className={`w-full flex items-start gap-2.5 px-2.5 py-2 rounded-xl text-left transition-all cursor-pointer ${
                          isCurrent
                            ? 'bg-orange-50 text-orange-900 border border-orange-200/80'
                            : 'hover:bg-stone-50 text-stone-700'
                        }`}
                      >
                        <span className="text-base mt-0.5">{v.icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold font-sans text-stone-800">{v.name}</span>
                            <span className="text-[10px] text-orange-600 font-medium">{v.label}</span>
                          </div>
                          <p className="text-[11px] text-stone-500 line-clamp-1">{v.desc}</p>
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

      {/* Live Vision Video Preview Pip (only when camera toggled on) */}
      <AnimatePresence>
        {isVoiceActive && isCameraActive && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            className="w-full max-w-xs mt-3 rounded-2xl overflow-hidden border border-stone-200 bg-stone-900 shadow-lg relative aspect-video z-10"
          >
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCameraFacing((prev) => (prev === 'environment' ? 'user' : 'environment'))}
                title="Switch camera"
                className="p-2 rounded-lg bg-black/60 hover:bg-black/80 text-white backdrop-blur-sm cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Resonant Centerpiece */}
      <div className="flex flex-col items-center justify-center my-auto w-full relative">
        <motion.div
          animate={{
            scale: 1 + resonance * 0.45 + (voiceVolume > 0.1 ? voiceVolume * 0.5 : 0),
            opacity: isVoiceActive ? 0.2 + resonance * 0.3 : 0.05,
          }}
          className="absolute inset-0 bg-gradient-to-r from-orange-300 to-amber-200 rounded-full blur-3xl -z-10"
        />

        <SVGWaveform
          volume={voiceVolume}
          resonance={resonance}
          active={isVoiceActive}
          isSpeaking={isSpeaking}
          frequencyData={voiceFrequencies}
          size={isCameraActive ? 230 : 300}
        >
          <div
            className={`relative rounded-full bg-white border-4 border-orange-200/90 flex items-center justify-center shadow-2xl overflow-hidden group transition-all ${
              isCameraActive ? 'w-32 h-32 sm:w-36 sm:h-36' : 'w-44 h-44 sm:w-52 sm:h-52'
            }`}
          >
            <motion.div
              animate={{
                height: `${Math.min(100, voiceVolume * 120)}%`,
              }}
              className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-orange-300/60 to-amber-100/40 pointer-events-none transition-all duration-75"
            />

            <motion.div
              animate={{
                scale: voiceVolume > 0.08 ? 1.07 : [1, 1.025, 1],
              }}
              transition={{
                duration: voiceVolume > 0.08 ? 0.08 : 1.6,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className={`relative z-10 rounded-full overflow-hidden border-2 border-orange-200/60 flex items-center justify-center shadow-inner ${
                isCameraActive ? 'w-24 h-24 sm:w-28 sm:h-28' : 'w-36 h-36 sm:w-40 sm:h-40'
              }`}
            >
              <img
                src={inansProfile}
                alt="inans live persona"
                className={`w-full h-full object-cover transition-all duration-300 ${
                  isVoiceActive || isSpeaking ? 'opacity-100 scale-105' : 'opacity-50'
                }`}
                onError={(e) => {
                  e.currentTarget.src = '/icon-192.jpg';
                }}
                referrerPolicy="no-referrer"
              />
            </motion.div>
          </div>
        </SVGWaveform>

        {/* Live Conversation Status Title */}
        <div className="mt-5 text-center space-y-1.5 max-w-md w-full px-2">
          <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-stone-800 tracking-tight font-serif break-words">
            {voiceStatus ||
              (isVoiceActive
                ? isSpeaking
                  ? 'inans is speaking...'
                  : isMicMuted
                  ? 'Microphone muted'
                  : 'Listening...'
                : 'Ready for conversation')}
          </h2>

          <p className="text-xs text-stone-500 font-sans">
            {activeVoiceObj.name} · Speak naturally anytime
          </p>

          {cameraError && (
            <p className="text-xs text-red-600 font-sans">{cameraError}</p>
          )}

          {/* Full-Text Auto-Scrolling Live Transcript Banner */}
          {isVoiceActive && latestTranscript && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white/95 backdrop-blur-md px-3.5 py-2.5 rounded-2xl border border-stone-200/80 shadow-xs text-xs sm:text-sm font-sans text-stone-700 max-w-md w-full mx-auto text-left"
            >
              <div className="flex items-center justify-between gap-2 mb-1 pb-1 border-b border-stone-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                  {showAllTranscripts ? `Call Transcript (${transcripts.length})` : 'Live Subtitles'}
                </span>
                {transcripts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setShowAllTranscripts((prev) => !prev)}
                    className="text-[10px] font-semibold text-orange-600 hover:text-orange-700 cursor-pointer"
                  >
                    {showAllTranscripts ? 'Latest only' : `Show all (${transcripts.length})`}
                  </button>
                )}
              </div>
              <div
                ref={transcriptBoxRef}
                className="max-h-36 overflow-y-auto space-y-1.5 pr-1 break-words [overflow-wrap:anywhere] leading-relaxed"
              >
                {(showAllTranscripts ? transcripts : [latestTranscript]).map((item) => (
                  <div key={item.id}>
                    <strong className={item.role === 'user' ? 'text-stone-600 font-semibold' : 'text-orange-600 font-semibold'}>
                      {item.role === 'user' ? 'You: ' : 'inans: '}
                    </strong>
                    <span>{item.text}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Whisper Input Bar */}
      <AnimatePresence>
        {isVoiceActive && showWhisperInput && onSendTextInput && (
          <motion.form
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            onSubmit={handleSendPrompt}
            className="w-full max-w-md flex items-center gap-2 mb-4 z-10"
          >
            <input
              type="text"
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              placeholder="Send a quiet note during your call..."
              className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-stone-200 text-xs font-sans text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-400 shadow-sm"
              autoFocus
            />
            <button
              type="submit"
              disabled={!quickInput.trim()}
              className="p-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-40 text-white transition-all shadow-xs cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowWhisperInput(false)}
              className="p-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 text-xs font-sans font-bold cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Main Gemini Live-style Controls */}
      <div className="w-full max-w-sm flex items-center justify-center gap-3 z-10">
        {isVoiceActive ? (
          <div className="flex items-center justify-center gap-3 w-full">
            {/* Live Camera Toggle */}
            {onSendVideoFrame && (
              <button
                type="button"
                onClick={() => setIsCameraActive((prev) => !prev)}
                title={isCameraActive ? 'Turn off camera' : 'Share camera with inans'}
                className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center transition-all shadow-md cursor-pointer active:scale-95 ${
                  isCameraActive
                    ? 'bg-orange-100 text-orange-700 border border-orange-300'
                    : 'bg-white hover:bg-stone-50 text-stone-700 border border-stone-200'
                }`}
              >
                {isCameraActive ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
                <span className="text-[8px] font-sans font-bold mt-1 uppercase tracking-wider">
                  {isCameraActive ? 'Cam On' : 'Camera'}
                </span>
              </button>
            )}

            {/* Mute Microphone */}
            <button
              type="button"
              onClick={onToggleMute}
              title={isMicMuted ? 'Unmute microphone' : 'Mute microphone'}
              className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center transition-all shadow-md cursor-pointer active:scale-95 ${
                isMicMuted
                  ? 'bg-amber-100 text-amber-800 border-2 border-amber-300'
                  : 'bg-white text-stone-700 hover:bg-stone-50 border border-stone-200'
              }`}
            >
              {isMicMuted ? <MicOff className="w-5 h-5 text-amber-700" /> : <Mic className="w-5 h-5 text-stone-700" />}
              <span className="text-[8px] font-sans font-bold mt-1 uppercase tracking-wider">
                {isMicMuted ? 'Muted' : 'Mute'}
              </span>
            </button>

            {/* Whisper Note Toggle */}
            <button
              type="button"
              onClick={() => setShowWhisperInput((prev) => !prev)}
              title="Send text note inside call"
              className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center transition-all shadow-md cursor-pointer active:scale-95 ${
                showWhisperInput
                  ? 'bg-orange-100 text-orange-700 border border-orange-300'
                  : 'bg-white hover:bg-stone-50 text-stone-700 border border-stone-200'
              }`}
            >
              <MessageSquare className="w-5 h-5" />
              <span className="text-[8px] font-sans font-bold mt-1 uppercase tracking-wider">Note</span>
            </button>

            {/* End Call Button */}
            <button
              type="button"
              onClick={() => {
                stopCameraHardware();
                setIsCameraActive(false);
                onStopVoice();
              }}
              title="End voice call"
              className="w-16 h-16 rounded-2xl bg-gradient-to-br from-red-500 to-rose-600 text-white flex flex-col items-center justify-center hover:from-red-600 hover:to-rose-700 transition-all shadow-lg hover:shadow-red-200/50 cursor-pointer active:scale-95"
            >
              <PhoneOff className="w-5 h-5" />
              <span className="text-[8px] font-sans font-bold mt-1 uppercase tracking-wider">End</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 w-full">
            <button
              type="button"
              onClick={() => onStartVoice(normalizedVoice)}
              className="w-full py-4 px-8 rounded-2xl bg-gradient-to-r from-orange-500 via-orange-600 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-sans font-bold text-base flex items-center justify-center gap-2.5 shadow-xl hover:shadow-orange-200 transition-all active:scale-98 cursor-pointer"
            >
              <Mic className="w-5 h-5 animate-pulse" />
              <span>Start Live Voice</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
export default LiveVoiceCompanion;
