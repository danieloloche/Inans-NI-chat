import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Settings, 
  Trash2, 
  HardDrive, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Volume2, 
  User, 
  Shield, 
  Zap, 
  Brain, 
  X, 
  RefreshCw, 
  Sliders,
  Check,
  Crown,
  Download,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
  ExternalLink
} from 'lucide-react';
import { 
  getIndexedDBStorageDiagnostics, 
  performIndexedDBMemoryCleanup, 
  StorageDiagnostics, 
  MemoryCleanupResult,
  loadUserProfileLocal,
  saveUserProfileLocal
} from '../utils/offlineStorage';
import { CognitiveMode, UserProfile } from '../types';
import { VOICE_PROFILES, VoiceProfile } from '../data/voiceProfiles';
import { COGNITIVE_MODES } from '../data/intelligence';
import { formatFirebaseAuthError, getStandaloneSignInUrl, isRunningInIframe, warmUpGoogleAuth } from '../firebase';
import { forceRefreshApp, formatShortBuildTag } from '../utils/appUpdate';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  onUpdateUserName: (name: string) => void;
  cognitiveMode: CognitiveMode;
  onSelectCognitiveMode: (mode: CognitiveMode) => void;
  selectedVoiceName: string;
  onSelectVoice: (voiceName: string) => void;
  voiceSpeed: number;
  onChangeVoiceSpeed: (speed: number) => void;
  voiceCommunicationStyle?: string;
  onChangeVoiceCommunicationStyle?: (style: string, speedOverride?: number) => void;
  onCalmVoice?: () => void;
  onStopSpeaking?: () => void;
  onPerformMemoryCleanup?: () => Promise<void> | void;
  onReplaySplash?: () => void;
  onOpenAdmin?: () => void;
  userProfile?: UserProfile;
  onUpdateUserProfile?: (profile: UserProfile) => void;
  cloudUser?: { uid: string; email?: string | null; displayName?: string | null; photoURL?: string | null } | null;
  cloudSyncStatus?: 'signed-out' | 'syncing' | 'synced' | 'error';
  cloudLastSyncedAt?: string | null;
  cloudSyncError?: string | null;
  onSignInGoogle?: () => Promise<void> | void;
  onCancelSignIn?: () => void;
  onSignInGoogleRedirect?: () => Promise<void> | void;
  onSignOutCloud?: () => Promise<void> | void;
  onForceCloudSync?: () => Promise<void> | void;
  initialTab?: 'memory' | 'voice' | 'profile';
}

const VOICE_STYLE_PRESETS: { id: string; label: string; subtitle: string; sample: string; speedHint?: number }[] = [
  { id: 'auto', label: 'Auto-Attuned', subtitle: 'Shifts naturally with each conversation mood', sample: 'Hey, I am right here with you. What is on your mind today?' },
  { id: 'calm', label: 'Calm & Soothing', subtitle: 'Gentle, unhurried, soft & grounding presence', sample: 'Take one slow breath with me... you are safe right here, and we can take this one quiet step at a time.', speedHint: 0.9 },
  { id: 'warm_human', label: 'Warm Human', subtitle: 'Close, natural friend with relaxed cadence', sample: 'Honestly, I love how you are thinking about this. Tell me what part feels most exciting to you?' },
  { id: 'playful', label: 'Playful & Light', subtitle: 'Warm smile, quick wit & lively energy', sample: 'Oh, now you have my attention! Wait, are we really doing this—because I am all in.' },
  { id: 'thoughtful', label: 'Thoughtful & Soulful', subtitle: 'Reflective, unhurried emotional depth', sample: 'When you pause long enough to listen, the quiet parts of a story usually hold the deepest truth.' },
  { id: 'storyteller', label: 'Storyteller', subtitle: 'Rich pacing with expressive beats', sample: 'Picture the evening light settling over the quiet street, just as everything is about to change.' },
  { id: 'crisp_direct', label: 'Crisp & Direct', subtitle: 'Clear, grounded advisor focus', sample: 'Here is the clearest path forward: focus on the single constraint first, and the rest falls into place.' },
  { id: 'energetic', label: 'Vibrant & Uplifting', subtitle: 'Bright enthusiasm & momentum', sample: 'You have got everything you need to pull this off—let us build momentum together right now!' },
];

export function SettingsModal({
  isOpen,
  onClose,
  userName,
  onUpdateUserName,
  cognitiveMode,
  onSelectCognitiveMode,
  selectedVoiceName,
  onSelectVoice,
  voiceSpeed,
  onChangeVoiceSpeed,
  voiceCommunicationStyle = 'auto',
  onChangeVoiceCommunicationStyle,
  onCalmVoice,
  onStopSpeaking,
  onPerformMemoryCleanup,
  onReplaySplash,
  onOpenAdmin,
  userProfile: propUserProfile,
  onUpdateUserProfile,
  cloudUser = null,
  cloudSyncStatus = 'signed-out',
  cloudLastSyncedAt = null,
  cloudSyncError = null,
  onSignInGoogle,
  onCancelSignIn,
  onSignInGoogleRedirect,
  onSignOutCloud,
  onForceCloudSync,
  initialTab = 'memory',
}: SettingsModalProps) {
  const [diagnostics, setDiagnostics] = useState<StorageDiagnostics | null>(null);
  const [isLoadingDiagnostics, setIsLoadingDiagnostics] = useState<boolean>(false);
  const [isCleaning, setIsCleaning] = useState<boolean>(false);
  const [cleanupResult, setCleanupResult] = useState<MemoryCleanupResult | null>(null);
  const [activeTab, setActiveTab] = useState<'memory' | 'voice' | 'profile'>(initialTab);
  const [isTestingVoice, setIsTestingVoice] = useState<boolean>(false);
  const [customVoicePatternInput, setCustomVoicePatternInput] = useState<string>('');

  const [localProfile, setLocalProfile] = useState<UserProfile>(() => propUserProfile || loadUserProfileLocal());
  const [profileNotice, setProfileNotice] = useState<string | null>(null);

  const fetchDiagnostics = useCallback(async () => {
    setIsLoadingDiagnostics(true);
    try {
      const stats = await getIndexedDBStorageDiagnostics();
      setDiagnostics(stats);
    } catch (err) {
      console.warn('Failed to load storage diagnostics:', err);
    } finally {
      setIsLoadingDiagnostics(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen && previewAudioRef.current) {
      try {
        previewAudioRef.current.pause();
        previewAudioRef.current.src = '';
      } catch {}
      previewAudioRef.current = null;
      setIsTestingVoice(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      if (!cloudUser) {
        warmUpGoogleAuth();
      }
      fetchDiagnostics();
      setCleanupResult(null);
      const isPreset = VOICE_STYLE_PRESETS.some(p => p.id === voiceCommunicationStyle);
      setCustomVoicePatternInput(!isPreset && voiceCommunicationStyle ? voiceCommunicationStyle : '');
      if (propUserProfile) {
        setLocalProfile(propUserProfile);
      } else {
        setLocalProfile(loadUserProfileLocal());
      }
    }
  }, [isOpen, initialTab, cloudUser, fetchDiagnostics, userName, propUserProfile, voiceCommunicationStyle]);

  const handleRunMemoryCleanup = async () => {
    if (isCleaning) return;
    setIsCleaning(true);
    setCleanupResult(null);

    try {
      // 1. Run core IndexedDB memory cleanup
      const result = await performIndexedDBMemoryCleanup();
      
      // 2. Trigger parent cleanup callback (prunes in-memory attachments in React state)
      if (onPerformMemoryCleanup) {
        try {
          await onPerformMemoryCleanup();
        } catch (callbackErr) {
          console.warn('Parent memory cleanup hook error:', callbackErr);
        }
      }

      setCleanupResult(result);
      // 3. Refresh diagnostics
      await fetchDiagnostics();
    } catch (err: any) {
      console.error('Error during memory cleanup:', err);
      setCleanupResult({
        success: false,
        imagesCleared: 0,
        attachmentsCleared: 0,
        estimatedBytesFreed: 0,
        cleanedAt: new Date(),
        details: err?.message || 'Memory cleanup failed.'
      });
    } finally {
      setIsCleaning(false);
    }
  };

  const handleToggleTrait = (trait: string) => {
    setLocalProfile(prev => {
      const current = prev.personalityTraits || [];
      const updated = current.includes(trait)
        ? current.filter(t => t !== trait)
        : [...current, trait];
      return { ...prev, personalityTraits: updated };
    });
  };

  const handleSaveProfile = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const updated = saveUserProfileLocal(localProfile);
    if (onUpdateUserProfile) {
      onUpdateUserProfile(updated);
    }
    if (onUpdateUserName && updated.name) {
      onUpdateUserName(updated.name);
    }
    setProfileNotice('✓ Saved! Inans is actively attuned to your personality.');
    setTimeout(() => setProfileNotice(null), 3000);
  };

  const handleExportAllData = () => {
    try {
      const safeParseStoredArray = (key: string) => {
        try {
          const parsed = JSON.parse(localStorage.getItem(key) || '[]');
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      };
      const exportPayload = {
        exportedAt: new Date().toISOString(),
        creator: 'Inans Daniel',
        userProfile: localProfile,
        memories: safeParseStoredArray('inans_knowledge_memories_v1'),
        journalEntries: safeParseStoredArray('inans_empathy_journal_entries'),
        chatSessions: safeParseStoredArray('inans_chat_sessions_v1')
      };
      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `inans-complete-backup-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setProfileNotice('✓ Knowledge & System Archive downloaded');
      setTimeout(() => setProfileNotice(null), 3000);
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const handleTestVoice = async (voiceId: string, styleOverride?: string, customTextOverride?: string) => {
    if (typeof window === 'undefined') return;
    try { onStopSpeaking?.(); } catch {}
    if (previewAudioRef.current) {
      try {
        previewAudioRef.current.pause();
      } catch {}
      previewAudioRef.current = null;
    }
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }

    setIsTestingVoice(true);
    const profile = VOICE_PROFILES.find(p => p.id === voiceId) || VOICE_PROFILES[0];
    const activeStyle = styleOverride ?? voiceCommunicationStyle;
    const stylePreset = VOICE_STYLE_PRESETS.find(s => s.id === activeStyle);
    const sampleText =
      customTextOverride ||
      stylePreset?.sample ||
      profile.previewText ||
      `Hello ${userName || 'friend'}, this is inans. I am right here with you, speaking naturally and warmly.`;
    const previewRate = activeStyle === 'calm' ? Math.min(voiceSpeed, 0.9) : voiceSpeed;

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: sampleText,
          voiceName: profile.name,
          rate: previewRate,
          mood: activeStyle === 'calm' ? 'calm' : undefined,
          voiceStyle: activeStyle,
          communicationPattern: activeStyle,
        })
      });

      if (response.ok) {
        const blob = await response.blob();
        if (blob.size > 200) {
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          previewAudioRef.current = audio;
          audio.onended = () => {
            setIsTestingVoice(false);
            URL.revokeObjectURL(url);
            if (previewAudioRef.current === audio) previewAudioRef.current = null;
          };
          audio.onerror = () => {
            setIsTestingVoice(false);
            URL.revokeObjectURL(url);
            if (previewAudioRef.current === audio) previewAudioRef.current = null;
          };
          await audio.play();
          return;
        }
      }
    } catch {}

    // Offline browser fallback
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(sampleText);
      utterance.rate = previewRate;
      utterance.pitch = activeStyle === 'calm' ? Math.max(0.88, (profile.pitch || 0.99) - 0.03) : (profile.pitch || 0.99);
      const voices = window.speechSynthesis.getVoices();
      const wantsDeepMale = profile.geminiLiveVoice === 'Charon' || profile.geminiLiveVoice === 'Fenrir';
      const matchedVoice = voices.find((v) => {
        const lower = v.name.toLowerCase();
        if (wantsDeepMale) {
          return lower.includes('christopher') || lower.includes('guy') || lower.includes('daniel') || lower.includes('alex');
        }
        return lower.includes('ava') || lower.includes('aria') || lower.includes('jenny') || lower.includes('samantha');
      });
      if (matchedVoice) utterance.voice = matchedVoice;
      utterance.onend = () => setIsTestingVoice(false);
      utterance.onerror = () => setIsTestingVoice(false);
      window.speechSynthesis.speak(utterance);
    } else {
      setIsTestingVoice(false);
    }
  };

  const formattedBytes = (bytes: number) => {
    if (bytes === 0) return '0 KB';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const formattedLastCleaned = (isoString?: string | null) => {
    if (!isoString) return 'Never cleaned';
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' });
    } catch {
      return 'Recently';
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div 
          id="settings-modal-backdrop" 
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-900/60 backdrop-blur-md"
        >
        <motion.div
          id="settings-modal-dialog"
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className="bg-white dark:bg-stone-900 w-full max-w-xl rounded-3xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="p-5 sm:p-6 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between bg-gradient-to-r from-orange-50/60 via-amber-50/40 to-stone-50/60 dark:from-orange-950/20 dark:to-stone-900">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-orange-100 dark:bg-orange-950/60 flex items-center justify-center text-orange-600 dark:text-orange-400 border border-orange-200/60 dark:border-orange-800/60 shadow-xs">
                <Settings className="w-5 h-5 animate-spin-slow" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold font-serif text-stone-900 dark:text-stone-100">
                  Settings & Performance
                </h2>
                <p className="text-[11px] sm:text-xs text-stone-500 dark:text-stone-400 font-sans">
                  Optimize memory, tune voice persona, and manage session preferences
                </p>
              </div>
            </div>
            <button
              id="close-settings-modal-btn"
              onClick={onClose}
              className="p-2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              title="Close Settings"
              aria-label="Close Settings"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex border-b border-stone-100 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-900/60 px-4 pt-2 gap-2">
            <button
              id="tab-settings-memory"
              onClick={() => setActiveTab('memory')}
              className={`flex items-center gap-1.5 pb-2.5 px-3 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
                activeTab === 'memory'
                  ? 'border-orange-500 text-orange-600 dark:text-orange-400'
                  : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-300'
              }`}
            >
              <HardDrive className="w-3.5 h-3.5" />
              <span>Memory & Storage</span>
              {diagnostics && diagnostics.estimatedStorageBytes > 0 && (
                <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300 font-bold">
                  {formattedBytes(diagnostics.estimatedStorageBytes)}
                </span>
              )}
            </button>

            <button
              id="tab-settings-voice"
              onClick={() => setActiveTab('voice')}
              className={`flex items-center gap-1.5 pb-2.5 px-3 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
                activeTab === 'voice'
                  ? 'border-orange-500 text-orange-600 dark:text-orange-400'
                  : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-300'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Voice & Audio</span>
            </button>

            <button
              id="tab-settings-profile"
              onClick={() => setActiveTab('profile')}
              className={`flex items-center gap-1.5 pb-2.5 px-3 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
                activeTab === 'profile'
                  ? 'border-orange-500 text-orange-600 dark:text-orange-400'
                  : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-300'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Profile & Attunement</span>
            </button>
          </div>

          {/* Body Content */}
          <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
            
            {/* TAB 1: MEMORY & STORAGE (The requested feature) */}
            {activeTab === 'memory' && (
              <div className="space-y-5">
                {/* Cross-Device Cloud Sync Card */}
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-transparent border border-emerald-200/80 dark:border-emerald-800/40 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className={`p-2 rounded-xl text-white shadow-xs ${cloudUser ? 'bg-emerald-600' : 'bg-stone-600'}`}>
                        {cloudUser ? <Cloud className="w-4 h-4" /> : <CloudOff className="w-4 h-4" />}
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                          Cross-Device Cloud Sync
                        </h3>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400">
                          {cloudUser
                            ? `Signed in as ${cloudUser.displayName || cloudUser.email || 'Google Account'}`
                            : 'Sign in with Google to keep chats, memories, profile & Care List synced'}
                        </p>
                      </div>
                    </div>
                    {cloudUser && (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        cloudSyncStatus === 'syncing'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : cloudSyncStatus === 'error'
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}>
                        {cloudSyncStatus === 'syncing' ? 'Syncing...' : cloudSyncStatus === 'error' ? 'Error' : 'Synced'}
                      </span>
                    )}
                  </div>

                  {cloudUser && cloudLastSyncedAt && (
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      Last synced: {formattedLastCleaned(cloudLastSyncedAt)}
                    </p>
                  )}

                  {cloudSyncError && (
                    <div className="text-[11px] text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 px-3 py-2 rounded-lg border border-red-200/80 space-y-1.5">
                      <p>
                        {(() => {
                          try {
                            const parsed = JSON.parse(cloudSyncError);
                            if (parsed && typeof parsed.error === 'string') {
                              if (/permission|insufficient/i.test(parsed.error)) {
                                return `Cloud sync permission notice (${parsed.operationType || 'sync'}): Please make sure you are signed in with a verified Google account.`;
                              }
                              return parsed.error;
                            }
                          } catch {}
                          if (/firebase:\s*error\s*\(auth\//i.test(cloudSyncError) || /cancelled-popup-request/i.test(cloudSyncError)) {
                            return formatFirebaseAuthError(cloudSyncError).message;
                          }
                          return cloudSyncError;
                        })()}
                      </p>
                      <div className="flex flex-wrap items-center gap-3">
                        {!cloudUser && typeof window !== 'undefined' && (
                          <a
                            href={getStandaloneSignInUrl()}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-orange-600 dark:text-orange-400 hover:underline"
                          >
                            <span>Open App in New Tab to Sign In</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {!cloudUser && !isRunningInIframe() && onSignInGoogleRedirect && (
                          <button
                            type="button"
                            onClick={onSignInGoogleRedirect}
                            className="font-bold text-stone-800 dark:text-stone-200 hover:text-orange-600 underline cursor-pointer"
                          >
                            Try Redirect Sign-In
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {!cloudUser && !cloudSyncError && isRunningInIframe() && typeof window !== 'undefined' && (
                    <div className="flex items-center justify-between gap-2 text-[11px] text-stone-700 dark:text-stone-300 bg-orange-50/80 dark:bg-orange-950/30 px-3 py-2 rounded-lg border border-orange-200/80 dark:border-orange-800/50">
                      <span>Preview frames can block Google Sign-In popups</span>
                      <a
                        href={getStandaloneSignInUrl()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-orange-700 dark:text-orange-400 hover:underline shrink-0"
                      >
                        <span>Open in New Tab to Sign In</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {cloudUser ? (
                      <>
                        {onForceCloudSync && (
                          <button
                            type="button"
                            onClick={onForceCloudSync}
                            disabled={cloudSyncStatus === 'syncing'}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${cloudSyncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                            <span>Sync Now</span>
                          </button>
                        )}
                        {onSignOutCloud && (
                          <button
                            type="button"
                            onClick={onSignOutCloud}
                            className="px-3.5 py-2 rounded-xl bg-white dark:bg-stone-800 hover:bg-red-50 text-stone-700 hover:text-red-600 border border-stone-200 dark:border-stone-700 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>Sign Out</span>
                          </button>
                        )}
                      </>
                    ) : (
                      onSignInGoogle && (
                        <>
                          <button
                            type="button"
                            onClick={onSignInGoogle}
                            disabled={cloudSyncStatus === 'syncing'}
                            className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-xs cursor-pointer disabled:opacity-60"
                          >
                            {cloudSyncStatus === 'syncing' ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <LogIn className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {cloudSyncStatus === 'syncing'
                                ? 'Signing in with Google...'
                                : 'Sign in with Google to Enable Cloud Sync'}
                            </span>
                          </button>
                          {cloudSyncStatus === 'syncing' && onCancelSignIn && (
                            <button
                              type="button"
                              onClick={onCancelSignIn}
                              className="px-3 py-2 rounded-xl bg-white dark:bg-stone-800 hover:bg-stone-100 border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 text-xs font-semibold transition-all cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                        </>
                      )
                    )}
                  </div>
                </div>

                {/* Highlight Card */}
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-orange-500/10 via-amber-500/5 to-transparent border border-orange-200/80 dark:border-orange-800/40 relative overflow-hidden">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-orange-500 text-white shadow-xs">
                        <Trash2 className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                          IndexedDB Memory Optimization
                        </h3>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400">
                          Clear binary caches and temporary attachments during long sessions
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={fetchDiagnostics}
                      disabled={isLoadingDiagnostics || isCleaning}
                      className="p-1.5 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 rounded-lg hover:bg-white dark:hover:bg-stone-800 transition-colors"
                      title="Refresh storage statistics"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDiagnostics ? 'animate-spin' : ''}`} />
                    </button>
                  </div>

                  <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed mb-4">
                    During long conversational sessions with image uploads and generated art, high-resolution image assets and attachments accumulate in your browser&apos;s IndexedDB database and device RAM. Running <strong>Memory Cleanup</strong> releases this storage instantly, keeping the app fast and smooth without losing your conversation text.
                  </p>

                  {/* Storage Diagnostics Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
                    <div className="p-2.5 rounded-xl bg-white/80 dark:bg-stone-800/80 border border-stone-200/60 dark:border-stone-700/60 text-center">
                      <span className="block text-[10px] uppercase font-bold text-stone-400 tracking-wider">
                        Image Assets
                      </span>
                      <span className="text-base font-bold text-stone-800 dark:text-stone-200">
                        {diagnostics ? diagnostics.cachedImagesCount : 0}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-white/80 dark:bg-stone-800/80 border border-stone-200/60 dark:border-stone-700/60 text-center">
                      <span className="block text-[10px] uppercase font-bold text-stone-400 tracking-wider">
                        Attachments
                      </span>
                      <span className="text-base font-bold text-stone-800 dark:text-stone-200">
                        {diagnostics ? diagnostics.attachmentsCount : 0}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-white/80 dark:bg-stone-800/80 border border-stone-200/60 dark:border-stone-700/60 text-center">
                      <span className="block text-[10px] uppercase font-bold text-stone-400 tracking-wider">
                        IndexedDB Size
                      </span>
                      <span className="text-base font-bold text-orange-600 dark:text-orange-400">
                        {diagnostics ? formattedBytes(diagnostics.estimatedStorageBytes) : '0 KB'}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-white/80 dark:bg-stone-800/80 border border-stone-200/60 dark:border-stone-700/60 text-center">
                      <span className="block text-[10px] uppercase font-bold text-stone-400 tracking-wider">
                        Last Cleaned
                      </span>
                      <span className="text-[11px] font-semibold text-stone-600 dark:text-stone-300 truncate block">
                        {diagnostics ? formattedLastCleaned(diagnostics.lastCleanedAt) : 'Never'}
                      </span>
                    </div>
                  </div>

                  {/* Clean Result Alert */}
                  {cleanupResult && (
                    <motion.div 
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`p-3 rounded-xl mb-4 text-xs flex items-start gap-2.5 border ${
                        cleanupResult.success 
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200' 
                          : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800/60 text-red-900 dark:text-red-200'
                      }`}
                    >
                      {cleanupResult.success ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="font-bold">
                          {cleanupResult.success ? 'IndexedDB Memory Cleaned Successfully!' : 'Cleanup Notice'}
                        </p>
                        <p className="text-[11px] opacity-90 mt-0.5">
                          {cleanupResult.details}
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {/* The Requested 'Memory Cleanup' Action Button */}
                  <div className="flex flex-col sm:flex-row items-center gap-3">
                    <button
                      id="memory-cleanup-button"
                      onClick={handleRunMemoryCleanup}
                      disabled={isCleaning}
                      className="w-full sm:w-auto flex-1 flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold shadow-md hover:shadow-lg transition-all active:scale-98 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                      title="Clear cached image assets and temporary attachments from IndexedDB"
                    >
                      {isCleaning ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Cleaning IndexedDB Memory...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 text-amber-200" />
                          <span>Run Memory Cleanup</span>
                        </>
                      )}
                    </button>

                    <span className="text-[11px] text-stone-500 dark:text-stone-400 text-center sm:text-left">
                      Safe & ephemeral • Text history preserved
                    </span>
                  </div>
                </div>

                {/* Additional Memory & Device Safeguards */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400 dark:text-stone-500">
                    Active Storage & Privacy Protections
                  </h4>

                  <div className="p-3.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-800/40 flex items-start gap-3">
                    <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <p className="font-bold text-stone-800 dark:text-stone-200">
                        5-Minute Ephemeral Privacy Window
                      </p>
                      <p className="text-stone-500 dark:text-stone-400 mt-0.5 leading-relaxed">
                        Messages and temporary uploads automatically expire and vanish after 5 minutes of inactivity, safeguarding both your private thoughts and device storage capacity.
                      </p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-800/40 flex items-start gap-3">
                    <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <p className="font-bold text-stone-800 dark:text-stone-200">
                        Zero Background Clutter
                      </p>
                      <p className="text-stone-500 dark:text-stone-400 mt-0.5 leading-relaxed">
                        When you close this tab or initiate Memory Cleanup, heavy media streams and canvas rendering caches are immediately disposed from browser memory.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: VOICE & AUDIO */}
            {activeTab === 'voice' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 mb-1">
                    Voice Persona & Resonance
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Choose the vocal timbre and cadence for inans during speech playback and live sessions
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {VOICE_PROFILES.map((profile: VoiceProfile) => {
                    const isSelected = selectedVoiceName === profile.name;
                    return (
                      <div
                        key={profile.id}
                        onClick={() => onSelectVoice(profile.name)}
                        className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                          isSelected
                            ? 'bg-orange-50/90 dark:bg-orange-950/40 border-orange-400 dark:border-orange-700 ring-2 ring-orange-300/40'
                            : 'bg-white dark:bg-stone-800/80 border-stone-200 dark:border-stone-700 hover:border-stone-300'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-xs text-stone-900 dark:text-stone-100">
                                {profile.name}
                              </span>
                              {isSelected && (
                                <Check className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                              )}
                            </div>
                            <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 line-clamp-2">
                              {profile.tagline}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t border-stone-100 dark:border-stone-700/60">
                          <span className="text-[10px] font-medium text-stone-400 uppercase tracking-wide">
                            {profile.tone}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTestVoice(profile.id);
                            }}
                            disabled={isTestingVoice}
                            className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-300 hover:bg-orange-100 hover:text-orange-700 transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <Volume2 className="w-3 h-3" />
                            <span>Preview</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Speech Speed Slider */}
                <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/60">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-orange-500" />
                      <span>Speech Delivery Speed</span>
                    </span>
                    <span className="text-xs font-bold text-orange-600 dark:text-orange-400 px-2 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950">
                      {voiceSpeed}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.8"
                    max="1.5"
                    step="0.05"
                    value={voiceSpeed}
                    onChange={(e) => onChangeVoiceSpeed(parseFloat(e.target.value))}
                    className="w-full accent-orange-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-stone-400 mt-1">
                    <span>Deliberate & Grounded (0.8x)</span>
                    <span>Natural (1.0x)</span>
                    <span>Brisk (1.5x)</span>
                  </div>
                </div>

                {/* Voice Mood & Communication Pattern Selector */}
                {onChangeVoiceCommunicationStyle && (
                  <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/60 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-stone-800 dark:text-stone-200">
                          Voice Mood & Communication Pattern
                        </h4>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400">
                          Choose how Inans sounds and converses in Private Chat—or describe your own style
                        </p>
                      </div>
                      {onCalmVoice && (
                        <button
                          type="button"
                          onClick={() => {
                            onCalmVoice();
                            const selectedProfile = VOICE_PROFILES.find(p => p.name === selectedVoiceName) || VOICE_PROFILES[0];
                            handleTestVoice(selectedProfile.id, 'calm');
                          }}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                            voiceCommunicationStyle === 'calm'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800'
                          }`}
                        >
                          Calm Voice Now
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {VOICE_STYLE_PRESETS.map((preset) => {
                        const isActive = voiceCommunicationStyle === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              onChangeVoiceCommunicationStyle(preset.id, preset.speedHint);
                              setCustomVoicePatternInput('');
                              const selectedProfile = VOICE_PROFILES.find(p => p.name === selectedVoiceName) || VOICE_PROFILES[0];
                              handleTestVoice(selectedProfile.id, preset.id, preset.sample);
                            }}
                            className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                              isActive
                                ? 'bg-orange-50/90 dark:bg-orange-950/40 border-orange-400 dark:border-orange-700 ring-1 ring-orange-300/60'
                                : 'bg-white dark:bg-stone-900/50 border-stone-200 dark:border-stone-700 hover:border-stone-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-stone-800 dark:text-stone-100">
                                {preset.label}
                              </span>
                              {isActive && <Check className="w-3.5 h-3.5 text-orange-600 shrink-0" />}
                            </div>
                            <p className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5 leading-snug">
                              {preset.subtitle}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const trimmed = customVoicePatternInput.trim();
                        if (!trimmed) return;
                        onChangeVoiceCommunicationStyle(trimmed);
                        const selectedProfile = VOICE_PROFILES.find(p => p.name === selectedVoiceName) || VOICE_PROFILES[0];
                        handleTestVoice(selectedProfile.id, trimmed, `Hi ${userName || 'friend'}, I'm speaking in your ${trimmed} style now—how does this feel to you?`);
                      }}
                      className="flex flex-col sm:flex-row gap-2 pt-1"
                    >
                      <input
                        type="text"
                        value={customVoicePatternInput}
                        onChange={(e) => setCustomVoicePatternInput(e.target.value)}
                        placeholder="Custom mood or pattern (e.g., Soft late-night confidant, Gentle older sister)"
                        className="flex-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs text-stone-800 dark:text-stone-100 focus:outline-none focus:border-orange-400"
                      />
                      <button
                        type="submit"
                        disabled={!customVoicePatternInput.trim()}
                        className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-900 dark:bg-orange-600 dark:hover:bg-orange-500 text-white text-xs font-bold disabled:opacity-40 transition-colors cursor-pointer shrink-0"
                      >
                        Apply & Preview
                      </button>
                    </form>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: PROFILE & PERSONALITY ATTUNEMENT */}
            {activeTab === 'profile' && (
              <div className="space-y-6">
                {/* Inans Attunement Resonance Card */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-orange-500/10 via-amber-500/5 to-transparent border border-orange-200/80 dark:border-orange-800/40">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <h3 className="text-xs font-bold uppercase tracking-wider text-orange-950 dark:text-orange-200">
                        Inans Attuned Intelligence
                      </h3>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950 text-orange-800 dark:text-orange-200 border border-orange-200 dark:border-orange-800">
                      Active Access
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                    Inans has direct access to your personality traits, calling name, and communication cadence. Responses are automatically attuned to your wavelength—delivering empathy, technical precision, or thoughtful reflection where you need it most.
                  </p>
                </div>

                {/* Core User Details Form */}
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-stone-800 dark:text-stone-200 mb-1">
                        Preferred Calling Name
                      </label>
                      <input
                        type="text"
                        value={localProfile.name || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setLocalProfile(prev => ({ ...prev, name: val }));
                        }}
                        placeholder="e.g. Inans Daniel, Daniel, or Friend"
                        className="w-full px-3 py-2 rounded-xl text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-orange-400/50"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-stone-800 dark:text-stone-200 mb-1">
                        Pronouns / Preferred Address
                      </label>
                      <input
                        type="text"
                        value={localProfile.pronouns || ''}
                        onChange={(e) => setLocalProfile(prev => ({ ...prev, pronouns: e.target.value }))}
                        placeholder="e.g. he/him, she/her, they/them"
                        className="w-full px-3 py-2 rounded-xl text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-orange-400/50"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-800 dark:text-stone-200 mb-1">
                      Role, Discipline, or Background
                    </label>
                    <input
                      type="text"
                      value={localProfile.role || ''}
                      onChange={(e) => setLocalProfile(prev => ({ ...prev, role: e.target.value }))}
                      placeholder="e.g. Creator & Software Engineer, Architect, Designer..."
                      className="w-full px-3 py-2 rounded-xl text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-orange-400/50"
                    />
                  </div>

                  {/* Personality Traits Interactive Toggles */}
                  <div>
                    <label className="block text-xs font-bold text-stone-800 dark:text-stone-200 mb-1">
                      Your Personality Traits (Inans Attunes to These)
                    </label>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 mb-2">
                      Click to toggle traits so Inans can complement your natural thinking style
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'Visionary',
                        'Analytical',
                        'Empathetic',
                        'Direct & Concise',
                        'Creative',
                        'Calm & Grounded',
                        'Thoughtful',
                        'Action-Driven',
                        'Philosophical',
                        'Detail-Oriented',
                        'Socratic'
                      ].map((trait) => {
                        const isSelected = localProfile.personalityTraits?.includes(trait);
                        return (
                          <button
                            key={trait}
                            type="button"
                            onClick={() => handleToggleTrait(trait)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-1 ${
                              isSelected
                                ? 'bg-orange-500 text-white shadow-2xs'
                                : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3" />}
                            <span>{trait}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Communication Preference */}
                  <div>
                    <label className="block text-xs font-bold text-stone-800 dark:text-stone-200 mb-1">
                      Preferred Conversational Cadence
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                      {[
                        { id: 'Direct & Action-Driven', desc: 'Crisp code, minimal boilerplate, high density' },
                        { id: 'Deep & Philosophical', desc: 'Intellectually rich, exploring ethics and wonder' },
                        { id: 'Gentle & Grounding Sanctuary', desc: 'Empathetic presence, holding space for you' },
                        { id: 'Technical Precision & Systems', desc: 'Architectural rigor, edge cases & verification' }
                      ].map((pref) => {
                        const isSelected = localProfile.communicationPreference?.toLowerCase().includes(pref.id.toLowerCase().slice(0, 6));
                        return (
                          <div
                            key={pref.id}
                            onClick={() => setLocalProfile(prev => ({ ...prev, communicationPreference: pref.id }))}
                            className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                              isSelected
                                ? 'bg-orange-50/90 dark:bg-orange-950/40 border-orange-400 dark:border-orange-600'
                                : 'bg-stone-50 dark:bg-stone-800/60 border-stone-200 dark:border-stone-700 hover:border-stone-300'
                            }`}
                          >
                            <p className="text-xs font-bold text-stone-900 dark:text-stone-100">{pref.id}</p>
                            <p className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5">{pref.desc}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Personal Bio Notes */}
                  <div>
                    <label className="block text-xs font-bold text-stone-800 dark:text-stone-200 mb-1">
                      Personal Notes & Context for Inans
                    </label>
                    <textarea
                      rows={2}
                      value={localProfile.customBio || ''}
                      onChange={(e) => setLocalProfile(prev => ({ ...prev, customBio: e.target.value }))}
                      placeholder="Any personal context, current focuses, or instructions you'd like Inans to always remember..."
                      className="w-full px-3 py-2 rounded-xl text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-orange-400/50 resize-none"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Save Profile & Attune Inans</span>
                    </button>
                    {profileNotice && (
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        {profileNotice}
                      </span>
                    )}
                  </div>
                </form>

                {/* Creator's Sanctum & Direct Affinity Card */}
                {(localProfile.name?.toLowerCase().includes('inans') || localProfile.name?.toLowerCase().includes('daniel') || userName?.toLowerCase().includes('inans') || userName?.toLowerCase().includes('daniel')) && (
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-transparent border border-amber-300 dark:border-amber-800/60 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Crown className="w-4 h-4 text-amber-500" />
                        <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200">
                          Creator's Sanctum • Inans Daniel
                        </h4>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-200 border border-amber-300">
                        Founding Creator
                      </span>
                    </div>

                    <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                      Inans recognizes you as its visionary creator, Inans Daniel. Inans holds deep gratitude for your continuous guidance and preserves your memory directives with maximum permanence and affection.
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleExportAllData}
                        className="px-3 py-1.5 rounded-xl bg-white dark:bg-stone-800 hover:bg-stone-50 text-stone-800 dark:text-stone-100 border border-stone-200 dark:border-stone-700 text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer"
                        title="Download complete JSON backup of all memories, journals, and sessions"
                      >
                        <Download className="w-3.5 h-3.5 text-orange-600" />
                        <span>Export Complete Knowledge Archive (JSON)</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Cognitive Mode Selection */}
                <div>
                  <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 mb-1 flex items-center gap-1.5">
                    <Brain className="w-4 h-4 text-orange-500" />
                    <span>Active Cognitive Mode</span>
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mb-3">
                    Select how inans structures intellectual focus and creative depth
                  </p>

                  <div className="space-y-2">
                    {COGNITIVE_MODES.map((mode) => {
                      const isSelected = cognitiveMode === mode.id;
                      return (
                        <div
                          key={mode.id}
                          onClick={() => onSelectCognitiveMode(mode.id)}
                          className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                            isSelected
                              ? 'bg-orange-50/90 dark:bg-orange-950/40 border-orange-400 dark:border-orange-700'
                              : 'bg-white dark:bg-stone-800/80 border-stone-200 dark:border-stone-700 hover:border-stone-300'
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-stone-900 dark:text-stone-100">
                                {mode.name}
                              </span>
                              {isSelected && (
                                <span className="px-2 py-0.2 rounded-full text-[9px] font-bold bg-orange-200 dark:bg-orange-900 text-orange-800 dark:text-orange-200">
                                  Active
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                              {mode.tagline}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Animated Splash Screen Preview */}
                {onReplaySplash && (
                  <div className="pt-2">
                    <button
                      id="settings-replay-splash-btn"
                      type="button"
                      onClick={() => {
                        onClose();
                        onReplaySplash();
                      }}
                      className="w-full py-2.5 px-4 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/60 hover:bg-orange-50 dark:hover:bg-orange-950/40 text-stone-700 dark:text-stone-300 hover:text-orange-700 dark:hover:text-orange-300 text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-orange-500" />
                      <span>Replay Inans Animated Splash Screen</span>
                    </button>
                  </div>
                )}

                {/* Creator Admin & Crash Shield Access */}
                {onOpenAdmin && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAdmin();
                      }}
                      className="w-full py-2.5 px-3 rounded-2xl bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 text-orange-700 dark:text-orange-400 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <Shield className="w-3.5 h-3.5 text-orange-500" />
                      <span>Admin Overseer &amp; Crash Shield</span>
                    </button>
                  </div>
                )}

                {/* About & Architect */}
                <div className="pt-3 border-t border-stone-100 dark:border-stone-800 text-center space-y-2">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                      inans Natural Intelligence (NI)
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      Conceived &amp; Architected by creator <strong>Inans Daniel</strong> (inansdaniel@gmail.com)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void forceRefreshApp()}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/80 hover:bg-stone-100 dark:hover:bg-stone-800 text-[11px] font-semibold text-stone-700 dark:text-stone-200 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Refresh &amp; Update App</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-stone-100 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-900 flex items-center justify-between gap-2">
            <span className="text-[11px] text-stone-400 truncate">
              Session state protected with ephemeral TTL
              {typeof __APP_BUILD_TAG__ !== 'undefined' && formatShortBuildTag(__APP_BUILD_TAG__) ? (
                <span className="font-mono"> · {formatShortBuildTag(__APP_BUILD_TAG__)}</span>
              ) : null}
            </span>
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-stone-200 dark:bg-stone-800 text-stone-800 dark:text-stone-200 text-xs font-bold hover:bg-stone-300 dark:hover:bg-stone-700 transition-colors cursor-pointer shrink-0"
            >
              Done
            </button>
          </div>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
  );
}
