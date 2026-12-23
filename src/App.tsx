/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Sparkles, Heart, User, Loader2, Users, MessageCircle, Volume2, VolumeX, Mic, PhoneOff, Square, Check, Plus, Trash2, ArrowDown, Music, Flame, Trophy, Code2, Megaphone, Share2, Copy, Paperclip, FileText, Table, X, Upload, Menu, AlertCircle, Camera, RefreshCw, Crown, Bookmark, Download, Pencil } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { io, Socket } from 'socket.io-client';

const SOCKET_CLIENT_OPTIONS = {
  path: '/socket.io/',
  withCredentials: true,
  transports: ['polling', 'websocket'] as ('polling' | 'websocket')[],
  reconnection: true,
  reconnectionAttempts: 8,
  reconnectionDelay: 800,
  reconnectionDelayMax: 4000,
  timeout: 15000,
};
import { Affirmation, getDailyAffirmation } from './data/affirmations';
import { AffirmationsModal } from './components/AffirmationsModal';
import { DailyAffirmationBanner } from './components/DailyAffirmationBanner';
import { PWAInstallModal } from './components/PWAInstallModal';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { FormattedMessage } from './components/FormattedMessage';
import { InansThinkingIndicator } from './components/InansThinkingIndicator';
import { CameraCaptureModal } from './components/CameraCaptureModal';
import { PreCompressionModal, PreCompressionTarget } from './components/PreCompressionModal';
import { CreatorOverseerModal } from './components/CreatorOverseerModal';
import { InansFactsModal } from './components/InansFactsModal';
import { SettingsModal } from './components/SettingsModal';
import { SplashScreen } from './components/SplashScreen';
import { InansLogo3D } from './components/InansLogo3D';
import { EmptyChatState } from './components/EmptyChatState';
import { ChatHistoryDrawer } from './components/ChatHistoryDrawer';
import { InansMemoryModal } from './components/InansMemoryModal';
import { KnowledgeEngine } from './components/KnowledgeEngine';
import { ThreeStudioModal } from './components/ThreeStudioModal';
import { AmbientAudioPlayer } from './components/AmbientAudioPlayer';
import { EmpathyJournalModal } from './components/EmpathyJournalModal';
import { FocusStudioModal } from './components/FocusStudioModal';
import { MainMenuDrawer } from './components/MainMenuDrawer';
import { ToolInvocationCard } from './components/ToolInvocationCard';
import { AgentActivityTrace, isPrimaryVisibleTool } from './components/AgentActivityTrace';
import { TaskStepsChecklist } from './components/TaskStepsChecklist';
import { WorkspaceConfirmModal } from './components/WorkspaceConfirmModal';
import { ModelPresetId } from './three/proceduralModels';
import { MessageReactions } from './components/MessageReactions';
import { LiveVoiceCompanion, LiveVoiceTranscriptItem, LiveVoiceActivity } from './components/LiveVoiceCompanion';
import { getTimeGreeting, resolveVoiceProfile } from './data/voiceProfiles';
import { COGNITIVE_MODES, CognitiveMode, getSystemInstruction, buildLiveVoiceUserContext } from './data/intelligence';
import { ToolInvocation, ActiveToolsConfig, Message, TaskStep, FileAttachment, ChatSession, ImplantedMemory, KnowledgeMemory, JobSourceId, UserProfile, PhoneActionPayload, InansAppActionPayload, VisualFeedbackPayload, VisualFeedbackStatusState, WorkspaceFileEntry, AutomationRule, PluginIntegration, WorkspacePendingConfirmation } from './types';
import {
  DEFAULT_ENABLED_TOOLBOX,
  loadWorkspaceFiles,
  upsertWorkspaceFile,
  loadAutomations,
  saveAutomations,
  loadPlugins,
  savePlugins,
  appendFunctionCallLog,
} from './utils/toolboxStorage';
import { prepareTextForSpeech } from './utils/speechCleaner';
import { voiceReader } from './utils/voiceReader';
import { soundscapeEngine, type SoundscapeId } from './utils/soundscapes';
import { scheduleDeviceReminder, loadStoredReminders, saveStoredReminders } from './utils/phoneActions';
import { optimizeImageFile, isExceptionallyLargeImage, ImageOptimizationOptions } from './utils/imageOptimizer';
import { 
  cacheConversationMessages, 
  cacheImageAsset, 
  cacheTemporaryAttachment,
  loadAllChatSessions,
  saveChatSession,
  loadAllChatSessionsDB,
  saveChatSessionDB,
  renameChatSessionDB,
  deleteChatSessionDB,
  clearAllChatSessionsDB,
  loadAllKnowledgeMemoriesDB,
  saveKnowledgeMemoryDB,
  getContinuityContextForPrompt,
  loadImplantedMemories,
  saveImplantedMemory,
  deleteImplantedMemory,
  clearAllImplantedMemories,
  toggleImplantedMemory,
  isMessageRemembered,
  getImplantedMemoriesPromptContext,
  loadUserProfileLocal,
  saveUserProfileLocal,
  DEFAULT_IMPLANTED_MEMORIES
} from './utils/offlineStorage';
import { searchRelevantMemories } from './services/semanticMemoryService';
import {
  buildCompactRecallDirectoryContext,
  buildConversationRecallSnapshot,
  persistConversationSummaryForSession,
} from './utils/conversationRecall';
import { generateSmartSessionTitle, fetchAiSessionTitle } from './utils/sessionSummarizer';
import { getOrRotateWelcomeGreeting } from './utils/dynamicGreetings';
import { downloadChatSessionAsTxt } from './utils/chatExport';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  auth,
  cancelGooglePopupAttempt,
  clearWorkspaceAccessToken,
  connectGoogleWorkspace,
  consumeGoogleRedirectResult,
  formatFirebaseAuthError,
  getWorkspaceAccessToken,
  isRunningInIframe,
  signInWithGooglePopup,
  signInWithGoogleRedirect,
  signOutCloudSync,
  subscribeWorkspaceAccessToken,
  warmUpGoogleAuth,
} from './firebase';
import {
  mergeLocalAndCloudOnSignIn,
  subscribeToUserCloudData,
  syncProfileToCloud,
  syncSessionToCloud,
  renameSessionInCloud,
  deleteSessionFromCloud,
  clearAllSessionsFromCloud,
  syncMemoryToCloud,
  deleteMemoryFromCloud,
  clearAllMemoriesFromCloud,
  syncTodoToCloud,
  deleteTodoFromCloud,
  type CloudUserProfilePayload,
} from './utils/cloudSync';
import inansProfile from './assets/images/inans_profile_1783881234753.jpg';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function formatMessageTime(ts: Date | string | number | undefined): string {
  if (!ts) return '';
  const d = ts instanceof Date ? ts : new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatSafeDate(ts: Date | string | number | undefined): string {
  if (!ts) return '';
  const d = ts instanceof Date ? ts : new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

// Ambient floating mood lighting generator
function FloatingMoodAura({ mood }: { mood: string }) {
  // Mapping of mood to soft background colors for the floating shapes
  const auraColors: Record<string, string[]> = {
    calm: ['bg-orange-200/40', 'bg-purple-200/30'],
    happy: ['bg-amber-200/40', 'bg-rose-200/30'],
    sad: ['bg-sky-200/40', 'bg-teal-100/30'],
    anxious: ['bg-emerald-100/30', 'bg-teal-200/30'],
    energetic: ['bg-amber-200/40', 'bg-orange-200/40'],
    thoughtful: ['bg-indigo-200/40', 'bg-purple-200/30']
  };

  const colors = auraColors[mood] || auraColors.calm;

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
      {/* Aura Shape 1 */}
      <motion.div
        animate={{
          x: [0, 40, -20, 0],
          y: [0, -50, 30, 0],
          scale: [1, 1.15, 0.9, 1],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className={cn(
          "absolute -top-20 -left-20 w-96 h-96 rounded-full blur-[120px] transition-colors duration-1000",
          colors[0]
        )}
      />
      {/* Aura Shape 2 */}
      <motion.div
        animate={{
          x: [0, -60, 30, 0],
          y: [0, 40, -50, 0],
          scale: [1, 0.85, 1.1, 1],
        }}
        transition={{
          duration: 25,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className={cn(
          "absolute top-1/3 -right-20 w-80 h-80 rounded-full blur-[100px] transition-colors duration-1000",
          colors[1]
        )}
      />
      {/* Aura Shape 3 */}
      <motion.div
        animate={{
          x: [0, 30, -30, 0],
          y: [0, 30, 20, 0],
          scale: [0.9, 1.1, 0.95, 0.9],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className={cn(
          "absolute bottom-0 left-1/3 w-80 h-80 rounded-full blur-[110px] transition-colors duration-1000",
          colors[0]
        )}
      />
    </div>
  );
}

interface Todo {
  id: string;
  text: string;
  completed: boolean;
  createdAt: Date;
}

const AMBIENT_SOUNDS: { id: SoundscapeId; name: string }[] = [
  { id: 'forest_rain', name: 'Rain' },
  { id: 'theta_432', name: '432 Hz Calm' },
  { id: 'cosmic_drone', name: 'Cosmic' },
  { id: 'hearth_embers', name: 'Embers' }
];

export default function App() {
  const [mode, setMode] = useState<'private' | 'live' | 'voice'>('private');
  const [cognitiveMode, setCognitiveMode] = useState<CognitiveMode>(() => {
    try {
      const saved = localStorage.getItem('inans_cognitive_mode') as CognitiveMode;
      return saved || 'companion';
    } catch {
      return 'companion';
    }
  });

  // Keep all core capabilities unconditionally active under the hood (like Gemini)
  const activeTools: ActiveToolsConfig = { webSearch: true, socialSearch: true, codeData: true };

  // Always operate in invisible automatic capability orchestration mode (like Gemini)
  const selectedJobSource: JobSourceId = 'auto';

  const [chatSessions, setChatSessions] = useState<ChatSession[]>(() => loadAllChatSessions());
  // Restore ?session= deep link when opened via a shared chat link, otherwise start a fresh session
  const [currentSessionId, setCurrentSessionId] = useState<string>(() => {
    try {
      if (typeof window !== 'undefined') {
        const requestedSession = new URLSearchParams(window.location.search).get('session')?.trim();
        if (requestedSession) return requestedSession;
      }
    } catch {}
    return `session-${Date.now()}`;
  });

  useEffect(() => {
    try {
      if (currentSessionId) {
        localStorage.setItem('inans_current_session_id', currentSessionId);
      }
    } catch (e) {
      console.warn('Could not save currentSessionId to localStorage', e);
    }
  }, [currentSessionId]);
  const [showMainMenu, setShowMainMenu] = useState<boolean>(false);
  const [isChatHistoryOpen, setIsChatHistoryOpen] = useState(false);
  const [isKnowledgeEngineOpen, setIsKnowledgeEngineOpen] = useState(false);
  const [implantedMemories, setImplantedMemories] = useState<ImplantedMemory[]>(() => loadImplantedMemories());
  const [isMemoryModalOpen, setIsMemoryModalOpen] = useState(false);

  // Hydrate chat sessions from IndexedDB (deferred to avoid main-thread mount contention)
  useEffect(() => {
    const timer = setTimeout(() => {
      loadAllChatSessionsDB().then(sessions => {
        if (sessions && sessions.length > 0) {
          setChatSessions(sessions);
          const matchedActive = sessions.find(s => s.id === currentSessionIdRef.current);
          if (
            matchedActive &&
            !isLoadingRef.current &&
            matchedActive.messages.length > messagesRef.current.length
          ) {
            messagesRef.current = matchedActive.messages;
            setMessages(matchedActive.messages);
            if (matchedActive.cognitiveMode) {
              setCognitiveMode(matchedActive.cognitiveMode);
            }
          }
        }
      }).catch(err => {
        console.warn('Initial IndexedDB chat sessions hydration:', err);
      });
    }, 150);
    return () => clearTimeout(timer);
  }, []);
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      if (typeof window !== 'undefined') {
        const requestedSession = new URLSearchParams(window.location.search).get('session')?.trim();
        if (requestedSession) {
          const localMatch = loadAllChatSessions().find(s => s.id === requestedSession);
          if (localMatch && Array.isArray(localMatch.messages)) {
            return localMatch.messages;
          }
        }
      }
    } catch {}
    return [];
  });

  // Refs for real-time lifecycle persistence & auto new-conversation trigger
  const messagesRef = useRef<Message[]>(messages);
  const currentSessionIdRef = useRef<string>(currentSessionId);
  const cognitiveModeRef = useRef<CognitiveMode>(cognitiveMode);
  const chatSessionsRef = useRef<ChatSession[]>(chatSessions);
  const hasMovedToHistoryOnLeaveRef = useRef<boolean>(false);
  const isFilePickerActiveRef = useRef<boolean>(false);
  const isAuthPopupActiveRef = useRef<boolean>(false);
  const activeRequestIdRef = useRef<string | null>(null);
  const cancelActiveStreamRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    currentSessionIdRef.current = currentSessionId;
  }, [currentSessionId]);

  useEffect(() => {
    cognitiveModeRef.current = cognitiveMode;
  }, [cognitiveMode]);

  useEffect(() => {
    chatSessionsRef.current = chatSessions;
  }, [chatSessions]);

  /**
   * Persists the active conversation directly into Chat History (both localStorage and IndexedDB)
   * Guarantees that anytime a user leaves the app, closes a tab, switches apps, or finishes a message,
   * the conversation and messages are immediately and permanently saved to chat history.
   */
  const persistCurrentSessionToHistory = useCallback((customMsgs?: Message[], customSessionId?: string): ChatSession | null => {
    const msgs = customMsgs || messagesRef.current;
    const sId = customSessionId || currentSessionIdRef.current;
    if (!msgs || !Array.isArray(msgs) || msgs.length === 0) return null;

    // Only save if there's at least one real user message or substantial interaction
    const hasUserMessages = msgs.some(m => m.role === 'user');
    if (!hasUserMessages) return null;

    const existingSession = chatSessionsRef.current.find(s => s.id === sId);
    // Automated heuristic summarization for instantaneous clean titling
    const sessionTitle = generateSmartSessionTitle(msgs, existingSession?.title);

    const sessionToSave: ChatSession = {
      id: sId,
      title: sessionTitle,
      createdAt: existingSession?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: msgs,
      cognitiveMode: cognitiveModeRef.current,
      isAiTitled: existingSession?.isAiTitled,
      isCustomRenamed: existingSession?.isCustomRenamed,
    };

    // 1. Synchronously save to localStorage (guaranteed to succeed even during sudden app close/pagehide)
    saveChatSession(sessionToSave);
    persistConversationSummaryForSession(sessionToSave);

    // 2. Also keep active messages cache in sync
    cacheConversationMessages(msgs).catch(() => {});

    // 3. Optimistically update local React chatSessions state & ref
    setChatSessions(prev => {
      const filtered = prev.filter(s => s.id !== sId);
      const next = [sessionToSave, ...filtered];
      chatSessionsRef.current = next;
      return next;
    });

    // 4. Asynchronously persist to IndexedDB
    saveChatSessionDB(sessionToSave).catch(err => {
      console.warn('Auto-save session to IndexedDB warning:', err);
    });

    // 5. Asynchronously trigger AI title summarization at most once per untitled session
    const isGenericTitle =
      !existingSession?.title ||
      existingSession.title === 'Conversation' ||
      existingSession.title === 'Mindful Dialogue' ||
      existingSession.title === 'New Conversation';
    const needsAiSummary =
      hasUserMessages &&
      !existingSession?.isAiTitled &&
      !existingSession?.isCustomRenamed &&
      isGenericTitle;

    if (needsAiSummary) {
      fetchAiSessionTitle(sId, msgs, sessionTitle).then(aiResult => {
        if (aiResult && aiResult.title) {
          renameChatSessionDB(sId, aiResult.title, { isAiTitled: true, isCustomRenamed: false }).catch(() => {});
          setChatSessions(prev =>
            prev.map(s => (s.id === sId ? { ...s, title: aiResult.title, isAiTitled: true, isCustomRenamed: false, updatedAt: new Date().toISOString() } : s))
          );
          if (cloudUserRef.current) {
            syncSessionToCloud(cloudUserRef.current.uid, {
              ...sessionToSave,
              title: aiResult.title,
              isAiTitled: true,
              isCustomRenamed: false,
            }).catch(() => {});
          }
        }
      }).catch(() => {});
    }

    // 6. Sync session to Firestore if signed in and content signature changed
    const lastMsg = msgs[msgs.length - 1];
    const sig = `${sId}|${sessionTitle}|${msgs.length}|${lastMsg?.id || ''}|${lastMsg?.text?.length || 0}`;
    if (cloudUserRef.current && syncedSessionSignatureRef.current.get(sId) !== sig) {
      syncedSessionSignatureRef.current.set(sId, sig);
      syncSessionToCloud(cloudUserRef.current.uid, sessionToSave)
        .then(() => {
          setCloudLastSyncedAt(new Date().toISOString());
          setCloudSyncStatus('synced');
          setCloudSyncError(null);
        })
        .catch((err) => {
          syncedSessionSignatureRef.current.delete(sId);
          setCloudSyncStatus('error');
          setCloudSyncError(err instanceof Error ? err.message : 'Failed to sync session');
        });
    }

    return sessionToSave;
  }, []);

  // Auto-save whenever user leaves the page/tab, and start a fresh conversation only on full tab return
  useEffect(() => {
    const handleLeaveApp = () => {
      if (isFilePickerActiveRef.current || isAuthPopupActiveRef.current) return;
      const saved = persistCurrentSessionToHistory();
      if (saved) {
        hasMovedToHistoryOnLeaveRef.current = true;
      }
    };

    const handleEnterAppBack = () => {
      if (isAuthPopupActiveRef.current) return;
      if (isFilePickerActiveRef.current) {
        setTimeout(() => {
          isFilePickerActiveRef.current = false;
        }, 350);
        return;
      }

      if (hasMovedToHistoryOnLeaveRef.current) {
        hasMovedToHistoryOnLeaveRef.current = false;

        // Automatically start fresh new conversation with Inans
        const newSessionId = `session-${Date.now()}`;
        setCurrentSessionId(newSessionId);
        currentSessionIdRef.current = newSessionId;
        try {
          localStorage.setItem('inans_current_session_id', newSessionId);
        } catch {}

        setMessages([]);
        messagesRef.current = [];
        setInput('');
        setPendingAttachments([]);
        setIsLoading(false);
        setShareToast('✨ Previous chat moved to History. New conversation started with Inans');
        setTimeout(() => setShareToast(null), 3000);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleLeaveApp();
      } else if (document.visibilityState === 'visible') {
        handleEnterAppBack();
      }
    };

    // Listen to tab/page lifecycle events (avoid window blur/focus so OAuth popups and links don't reset chat)
    window.addEventListener('beforeunload', handleLeaveApp);
    window.addEventListener('pagehide', handleLeaveApp);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', handleLeaveApp);
      window.removeEventListener('pagehide', handleLeaveApp);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [persistCurrentSessionToHistory]);


  const [liveMessages, setLiveMessages] = useState<Message[]>([]);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [showTodos, setShowTodos] = useState(false);
  const [showJourney, setShowJourney] = useState(false);
  const [showAffirmations, setShowAffirmations] = useState(false);
  const [dailyAffirmation, setDailyAffirmation] = useState<Affirmation>(() => getDailyAffirmation());
  const [todoInput, setTodoInput] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [activeSpokenSentence, setActiveSpokenSentence] = useState<string | null>(null);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>(() => {
    try {
      return resolveVoiceProfile(localStorage.getItem('inans_preferred_voice') || 'Ursa (Gemini Matured)').name;
    } catch {
      return 'Ursa (Gemini Matured)';
    }
  });
  const [voiceSpeed, setVoiceSpeed] = useState<number>(() => {
    try {
      const migrated = localStorage.getItem('inans_voice_speed_v2');
      const raw = localStorage.getItem('inans_voice_speed');
      if (!migrated) {
        localStorage.setItem('inans_voice_speed_v2', '1');
        if (!raw || raw === '1.03') {
          localStorage.setItem('inans_voice_speed', '0.98');
          return 0.98;
        }
      }
      const parsed = parseFloat(raw || '0.98');
      return Number.isFinite(parsed) ? parsed : 0.98;
    } catch {
      return 0.98;
    }
  });
  const [voiceCommunicationStyle, setVoiceCommunicationStyle] = useState<string>(() => {
    try {
      return localStorage.getItem('inans_voice_comm_style') || 'auto';
    } catch {
      return 'auto';
    }
  });

  // Initialize available natural speech synthesis voices (deferred)
  useEffect(() => {
    const loadVoices = () => {
      try {
        voiceReader.getAvailableVoices();
      } catch {}
    };
    const timer = setTimeout(loadVoices, 200);
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    return () => {
      clearTimeout(timer);
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  // Time & Context Awareness States
  const [timeGreeting, setTimeGreeting] = useState(() => getTimeGreeting());

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeGreeting(getTimeGreeting());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [visualFeedbackStatuses, setVisualFeedbackStatuses] = useState<Record<string, VisualFeedbackStatusState>>({});

  // Continuous auto-save debounce whenever messages change (only when not actively streaming)
  useEffect(() => {
    if (!messages || messages.length === 0 || isLoading) return;
    const hasUserMessages = messages.some(m => m.role === 'user');
    if (!hasUserMessages) return;

    const saveTimer = setTimeout(() => {
      persistCurrentSessionToHistory(messages, currentSessionId);
    }, 1200);

    return () => clearTimeout(saveTimer);
  }, [messages, currentSessionId, isLoading, persistCurrentSessionToHistory]);
  const isLoadingRef = useRef<boolean>(isLoading);
  useEffect(() => {
    isLoadingRef.current = isLoading;
  }, [isLoading]);
  const [showBreathing, setShowBreathing] = useState(false);
  const [userName, setUserName] = useState<string>('');
  const [userProfile, setUserProfile] = useState<UserProfile>(() => loadUserProfileLocal());

  const handleUpdateUserProfile = (newProfile: UserProfile) => {
    setUserProfile(newProfile);
    saveUserProfileLocal(newProfile);
    if (newProfile.name) {
      setUserName(newProfile.name);
    }
    if (cloudUserRef.current) {
      syncProfileToCloud(cloudUserRef.current.uid, {
        userProfile: newProfile,
        cognitiveMode: cognitiveModeRef.current,
        selectedVoiceName: selectedVoiceNameRef.current,
        voiceSpeed: voiceSpeedRef.current,
        moodHistory: moodHistoryRef.current,
        breathingStreak: breathingStreakRef.current,
        breathingTotalMinutes: breathingTotalMinutesRef.current,
      })
        .then(() => {
          setCloudLastSyncedAt(new Date().toISOString());
          setCloudSyncStatus('synced');
          setCloudSyncError(null);
        })
        .catch((err) => {
          setCloudSyncStatus('error');
          setCloudSyncError(err instanceof Error ? err.message : 'Failed to sync profile');
        });
    }
  };

  // Cross-Device Firebase Cloud Sync State & Refs
  const [cloudUser, setCloudUser] = useState<FirebaseUser | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'signed-out' | 'syncing' | 'synced' | 'error'>('signed-out');
  const [cloudLastSyncedAt, setCloudLastSyncedAt] = useState<string | null>(null);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const cloudUserRef = useRef<FirebaseUser | null>(null);
  const syncedSessionSignatureRef = useRef<Map<string, string>>(new Map());
  const userProfileRef = useRef<UserProfile>(userProfile);
  const selectedVoiceNameRef = useRef<string>(selectedVoiceName);
  const voiceSpeedRef = useRef<number>(voiceSpeed);
  const voiceCommunicationStyleRef = useRef<string>(voiceCommunicationStyle);
  const moodHistoryRef = useRef<{ timestamp: string; mood: string }[]>([]);
  const breathingStreakRef = useRef<number>(0);
  const breathingTotalMinutesRef = useRef<number>(0);
  const implantedMemoriesRef = useRef<ImplantedMemory[]>(implantedMemories);
  const todosRef = useRef<Todo[]>(todos);

  useEffect(() => {
    cloudUserRef.current = cloudUser;
  }, [cloudUser]);
  useEffect(() => {
    userProfileRef.current = userProfile;
  }, [userProfile]);
  useEffect(() => {
    selectedVoiceNameRef.current = selectedVoiceName;
  }, [selectedVoiceName]);
  useEffect(() => {
    voiceSpeedRef.current = voiceSpeed;
  }, [voiceSpeed]);
  useEffect(() => {
    voiceCommunicationStyleRef.current = voiceCommunicationStyle;
  }, [voiceCommunicationStyle]);
  useEffect(() => {
    implantedMemoriesRef.current = implantedMemories;
  }, [implantedMemories]);
  useEffect(() => {
    todosRef.current = todos;
  }, [todos]);

  // Built-in Capabilities State (Workspace OAuth Token in-memory, Files, Automations & Plugins — active silently under the hood)
  const [workspaceFiles, setWorkspaceFiles] = useState<WorkspaceFileEntry[]>(() => loadWorkspaceFiles());
  const [automations, setAutomations] = useState<AutomationRule[]>(() => loadAutomations());
  const [plugins, setPlugins] = useState<PluginIntegration[]>(() => loadPlugins());
  const [workspaceToken, setWorkspaceToken] = useState<string | null>(() => getWorkspaceAccessToken());
  const [pendingWorkspaceConfirm, setPendingWorkspaceConfirm] = useState<WorkspacePendingConfirmation | null>(null);

  const workspaceFilesRef = useRef<WorkspaceFileEntry[]>(workspaceFiles);
  const automationsRef = useRef<AutomationRule[]>(automations);
  const pluginsRef = useRef<PluginIntegration[]>(plugins);
  const knowledgeNotesRef = useRef<WorkspaceFileEntry[]>([]);
  const runSendPromptRef = useRef<((prompt: string) => void) | null>(null);

  useEffect(() => {
    workspaceFilesRef.current = workspaceFiles;
  }, [workspaceFiles]);
  useEffect(() => {
    automationsRef.current = automations;
  }, [automations]);
  useEffect(() => {
    pluginsRef.current = plugins;
  }, [plugins]);

  const refreshKnowledgeNotes = useCallback(async () => {
    try {
      const mems = await loadAllKnowledgeMemoriesDB();
      knowledgeNotesRef.current = mems.slice(0, 40).map((m) => ({
        id: `km-${m.id}`,
        name: `${m.title || 'Knowledge Note'}.md`,
        type: 'text/markdown',
        size: (m.content || '').length,
        source: 'knowledge' as const,
        content: `[${String(m.category || 'wisdom').toUpperCase()}] ${m.title}\n${m.content}`,
        updatedAt: m.updatedAt,
      }));
    } catch {}
  }, []);

  useEffect(() => {
    const unsub = subscribeWorkspaceAccessToken((tok) => setWorkspaceToken(tok));
    void refreshKnowledgeNotes();
    return unsub;
  }, [refreshKnowledgeNotes]);

  const executeAutomationRule = useCallback((rule: AutomationRule) => {
    const nowIso = new Date().toISOString();
    const updatedList = saveAutomations(
      automationsRef.current.map((r) =>
        r.id === rule.id ? { ...r, lastRunAt: nowIso, runCount: (r.runCount || 0) + 1 } : r
      )
    );
    automationsRef.current = updatedList;
    setAutomations(updatedList);

    if (rule.actionType === 'reminder') {
      setShareToast(`⏰ ${rule.name}: ${rule.actionPayload}`);
      setTimeout(() => setShareToast(null), 6000);
    } else if (rule.actionType === 'webhook') {
      fetch('/api/tools/plugin-invoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plugin: {
            id: rule.id,
            name: rule.name,
            description: 'Automation webhook',
            endpointUrl: rule.actionPayload,
            method: 'POST',
            enabled: true,
          },
        }),
      }).catch(() => {});
      setShareToast(`⚡ Automation "${rule.name}" webhook executed`);
      setTimeout(() => setShareToast(null), 4000);
    } else if (rule.actionType === 'chat_prompt') {
      if (!isLoadingRef.current && rule.actionPayload.trim()) {
        runSendPromptRef.current?.(rule.actionPayload.trim());
      } else {
        setShareToast(`🤖 Queued automation "${rule.name}"`);
        setTimeout(() => setShareToast(null), 4000);
      }
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const todayKey = now.toISOString().slice(0, 10);
      for (const rule of automationsRef.current) {
        if (!rule.enabled) continue;
        if (rule.triggerType === 'interval') {
          const mins = Math.max(1, rule.intervalMinutes || 60);
          const lastMs = rule.lastRunAt ? new Date(rule.lastRunAt).getTime() : new Date(rule.createdAt).getTime();
          if (!Number.isNaN(lastMs) && Date.now() - lastMs >= mins * 60_000) {
            executeAutomationRule(rule);
          }
        } else if (rule.triggerType === 'daily_time' && rule.timeOfDay === hhmm) {
          const lastDay = rule.lastRunAt ? rule.lastRunAt.slice(0, 10) : '';
          if (lastDay !== todayKey) {
            executeAutomationRule(rule);
          }
        }
      }
    }, 30_000);
    return () => clearInterval(timer);
  }, [executeAutomationRule]);

  const syncProfileStateToCloud = useCallback((overrides?: Partial<CloudUserProfilePayload>) => {
    const uid = cloudUserRef.current?.uid;
    if (!uid) return;
    syncProfileToCloud(uid, {
      userProfile: overrides?.userProfile ?? userProfileRef.current,
      cognitiveMode: overrides?.cognitiveMode ?? cognitiveModeRef.current,
      selectedVoiceName: overrides?.selectedVoiceName ?? selectedVoiceNameRef.current,
      voiceSpeed: overrides?.voiceSpeed ?? voiceSpeedRef.current,
      moodHistory: overrides?.moodHistory ?? moodHistoryRef.current,
      breathingStreak: overrides?.breathingStreak ?? breathingStreakRef.current,
      breathingTotalMinutes: overrides?.breathingTotalMinutes ?? breathingTotalMinutesRef.current,
    })
      .then(() => {
        setCloudLastSyncedAt(new Date().toISOString());
        setCloudSyncStatus('synced');
        setCloudSyncError(null);
      })
      .catch((err) => {
        setCloudSyncStatus('error');
        setCloudSyncError(err instanceof Error ? err.message : 'Cloud sync update failed');
      });
  }, []);

  // Dynamic Unhurried Waiting State Placeholders for Input
  const [placeholderCycleIdx, setPlaceholderCycleIdx] = useState(0);
  const [isInputFocused, setIsInputFocused] = useState(false);

  useEffect(() => {
    if (isInputFocused || input.length > 0) return;
    const timer = setInterval(() => {
      setPlaceholderCycleIdx((prev) => (prev + 1) % 4);
    }, 5500);
    return () => clearInterval(timer);
  }, [isInputFocused, input]);

  // Multimodal File & Image Attachments
  const [pendingAttachments, setPendingAttachments] = useState<FileAttachment[]>([]);
  const [isUploadingFiles, setIsUploadingFiles] = useState(false);
  const [attachmentWarning, setAttachmentWarning] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Pre-Compression Stage for exceptionally large image attachments (>10MB)
  const [showPreCompressionModal, setShowPreCompressionModal] = useState<boolean>(false);
  const [preCompressionTargets, setPreCompressionTargets] = useState<PreCompressionTarget[]>([]);
  const [pendingBatchRemainingFiles, setPendingBatchRemainingFiles] = useState<File[]>([]);

  // Top Interactive Toolbar Overflow Management
  const [isOverflowMenuOpen, setIsOverflowMenuOpen] = useState<boolean>(false);
  const overflowMenuRef = useRef<HTMLDivElement>(null);

  // Supported attachment formats & extensions
  const SUPPORTED_IMAGE_EXTS = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.bmp', '.avif', '.heic', '.heif', '.ico', '.tiff'];
  const SUPPORTED_DOC_EXTS = [
    '.pdf', '.txt', '.md', '.markdown', '.csv', '.tsv', '.json', '.xml', '.html', '.htm',
    '.css', '.scss', '.sass', '.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.c', '.cpp',
    '.h', '.hpp', '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.sql', '.yaml',
    '.yml', '.sh', '.bash', '.zsh', '.log', '.env', '.ini', '.conf', '.toml', '.dockerfile',
    '.prisma', '.graphql', '.rtf', '.doc', '.docx'
  ];
  const SUPPORTED_AUDIO_EXTS = ['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac', '.webm', '.weba'];
  const SUPPORTED_VIDEO_EXTS = ['.mp4', '.webm', '.mov', '.m4v'];

  const isSupportedAttachment = (file: File): boolean => {
    const name = file.name.toLowerCase();
    const type = (file.type || '').toLowerCase();

    if (
      type.startsWith('image/') ||
      type.startsWith('audio/') ||
      type.startsWith('video/') ||
      type === 'application/pdf' ||
      type.startsWith('text/') ||
      type.includes('json') ||
      type.includes('xml') ||
      type.includes('yaml') ||
      type.includes('csv') ||
      type.includes('javascript') ||
      type.includes('typescript')
    ) {
      return true;
    }

    const allExts = [
      ...SUPPORTED_IMAGE_EXTS,
      ...SUPPORTED_DOC_EXTS,
      ...SUPPORTED_AUDIO_EXTS,
      ...SUPPORTED_VIDEO_EXTS
    ];
    return allExts.some(ext => name.endsWith(ext));
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Auto-dismiss attachment warning
  useEffect(() => {
    if (!attachmentWarning) return;
    const timer = setTimeout(() => {
      setAttachmentWarning(null);
    }, 9000);
    return () => clearTimeout(timer);
  }, [attachmentWarning]);

  // Close overflow menu when tapping or clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (overflowMenuRef.current && !overflowMenuRef.current.contains(e.target as Node)) {
        setIsOverflowMenuOpen(false);
      }
    };
    if (isOverflowMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOverflowMenuOpen]);

  const processFiles = async (
    fileList: FileList | File[],
    customOptimizationOptions?: ImageOptimizationOptions
  ) => {
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);

    // Clear the input value immediately to release OS file handle and memory
    if (fileInputRef.current) fileInputRef.current.value = '';

    // Pre-Compression Detection: Check if any image is exceptionally large (>10MB)
    // and custom optimization hasn't been configured yet
    if (!customOptimizationOptions) {
      const largeImages: File[] = [];
      const standardFiles: File[] = [];

      for (const file of files) {
        if (isExceptionallyLargeImage(file)) {
          largeImages.push(file);
        } else {
          standardFiles.push(file);
        }
      }

      if (largeImages.length > 0) {
        const targets: PreCompressionTarget[] = largeImages.map((f) => ({
          file: f,
          name: f.name,
          originalSize: f.size,
        }));

        setPreCompressionTargets(targets);
        setPendingBatchRemainingFiles(standardFiles);
        setShowPreCompressionModal(true);
        return;
      }
    }

    setIsUploadingFiles(true);
    setAttachmentWarning(null);

    const newAttachments: FileAttachment[] = [];
    const validationErrors: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      // 1. File Size Validation (Max 25MB)
      if (file.size > 25 * 1024 * 1024) {
        validationErrors.push(`"${file.name}" (${formatFileSize(file.size)}) exceeds the 25MB upload limit.`);
        continue;
      }

      // 2. Explicit Supported File Type Validation
      if (!isSupportedAttachment(file)) {
        validationErrors.push(
          `"${file.name}" is an unsupported file type. inans supports photos & images (PNG, JPG, WebP, GIF), PDFs, text & code files (TXT, MD, CSV, JSON, PY, JS, etc.), and audio.`
        );
        continue;
      }

      try {
        const isImage = file.type.startsWith('image/') || SUPPORTED_IMAGE_EXTS.some(ext => file.name.toLowerCase().endsWith(ext));
        const isPdfDoc = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        let dataUrl = '';
        let base64Data = '';
        let extractedText = '';
        let finalSize = file.size;
        
        let finalMimeType = file.type;
        if (!finalMimeType || finalMimeType === 'application/octet-stream') {
          if (isPdfDoc) finalMimeType = 'application/pdf';
          else if (file.name.toLowerCase().endsWith('.png')) finalMimeType = 'image/png';
          else if (file.name.toLowerCase().endsWith('.jpg') || file.name.toLowerCase().endsWith('.jpeg')) finalMimeType = 'image/jpeg';
          else if (file.name.toLowerCase().endsWith('.webp')) finalMimeType = 'image/webp';
          else if (file.name.toLowerCase().endsWith('.gif')) finalMimeType = 'image/gif';
          else if (file.name.toLowerCase().endsWith('.txt')) finalMimeType = 'text/plain';
          else if (file.name.toLowerCase().endsWith('.md')) finalMimeType = 'text/markdown';
          else if (file.name.toLowerCase().endsWith('.csv')) finalMimeType = 'text/csv';
          else if (file.name.toLowerCase().endsWith('.json')) finalMimeType = 'application/json';
          else if (isImage) finalMimeType = 'image/jpeg';
          else finalMimeType = 'application/octet-stream';
        }

        if (isImage) {
          // Use hardware-accelerated memory-safe image optimizer
          // Downsamples high-res camera photos (12MP-48MP) to 1280px (or user chosen dimension) to prevent mobile low-memory errors
          const optOptions: ImageOptimizationOptions = customOptimizationOptions || {
            maxDimension: 1280,
            quality: 0.82,
          };

          const optimized = await optimizeImageFile(file, file.name, optOptions);
          dataUrl = optimized.dataUrl;
          base64Data = optimized.base64Data;
          finalSize = optimized.size;
          finalMimeType = optimized.mimeType;

          // Fail-safe guarantee: if optimized dataUrl is missing or corrupt, directly read with FileReader
          if (!dataUrl || dataUrl.length < 50 || dataUrl.endsWith('data:,')) {
            dataUrl = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onload = () => resolve((reader.result as string) || '');
              reader.onerror = () => resolve('');
              reader.readAsDataURL(file);
            });
            base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
            finalSize = file.size;
          }
        } else {
          // Read document/file dataUrl
          dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve((reader.result as string) || '');
            reader.onerror = () => reject(new Error('FileReader error'));
            reader.readAsDataURL(file);
          });
          base64Data = dataUrl.split(',')[1] || '';

          // If plain text, csv, markdown, code, or json, also extract text directly
          const isTextDoc = file.type.startsWith('text/') ||
            file.type.includes('json') ||
            file.type.includes('csv') ||
            SUPPORTED_DOC_EXTS.some(ext => file.name.toLowerCase().endsWith(ext) && ext !== '.pdf');

          if (isTextDoc) {
            try {
              extractedText = await new Promise<string>((resolve) => {
                const textReader = new FileReader();
                textReader.onload = () => resolve((textReader.result as string) || '');
                textReader.onerror = () => resolve('');
                textReader.readAsText(file);
              });
            } catch (e) {
              console.warn('Text extraction notice:', e);
            }
          }
        }

        newAttachments.push({
          id: `file-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
          name: file.name,
          type: finalMimeType,
          size: finalSize,
          dataUrl,
          base64Data,
          extractedText: extractedText ? extractedText.slice(0, 25000) : undefined,
          status: 'uploaded',
        });

        if (extractedText && extractedText.trim()) {
          const updatedWsFiles = upsertWorkspaceFile({
            id: `att-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            name: file.name,
            type: finalMimeType || 'text/plain',
            size: finalSize,
            source: 'attachment',
            content: extractedText.slice(0, 60000),
            updatedAt: new Date().toISOString(),
          });
          workspaceFilesRef.current = updatedWsFiles;
          setWorkspaceFiles(updatedWsFiles);
        }

        // Micro-yield between files to allow browser Garbage Collector to reclaim RAM
        if (files.length > 1) {
          await new Promise((resolve) => setTimeout(resolve, 25));
        }
      } catch (err: any) {
        console.error('Error processing attachment:', file.name, err);
        const isMemErr = err?.message?.toLowerCase().includes('memory') || err?.name === 'QuotaExceededError';
        if (isMemErr) {
          validationErrors.push(`"${file.name}" could not be processed due to device memory constraints. Try taking a single photo or selecting a lower-resolution image.`);
        } else {
          validationErrors.push(`Failed to process "${file.name}". Please ensure the file is not corrupted and try again.`);
        }
      }
    }

    if (newAttachments.length > 0) {
      setPendingAttachments(prev => [...prev, ...newAttachments]);
    }

    if (validationErrors.length > 0) {
      setAttachmentWarning(validationErrors.join(' '));
    }

    setIsUploadingFiles(false);
  };

  const handlePreCompressionConfirm = async (options: ImageOptimizationOptions) => {
    setShowPreCompressionModal(false);
    const largeFiles = preCompressionTargets.map(t => t.file);
    const remaining = [...pendingBatchRemainingFiles];
    setPreCompressionTargets([]);
    setPendingBatchRemainingFiles([]);

    await processFiles(largeFiles, options);
    if (remaining.length > 0) {
      await processFiles(remaining);
    }
    setShareToast("Pre-compressed image attached safely!");
    if (window.navigator.vibrate) window.navigator.vibrate(40);
  };

  const triggerHaptic = (pattern: number | number[] = 25) => {
    if (typeof window !== 'undefined' && window.navigator && window.navigator.vibrate) {
      try { window.navigator.vibrate(pattern); } catch (e) {}
    }
  };

  const handlePreCompressionAuto = async () => {
    setShowPreCompressionModal(false);
    const largeFiles = preCompressionTargets.map(t => t.file);
    const remaining = [...pendingBatchRemainingFiles];
    setPreCompressionTargets([]);
    setPendingBatchRemainingFiles([]);

    await processFiles(largeFiles, { maxDimension: 1280, quality: 0.82 });
    if (remaining.length > 0) {
      await processFiles(remaining);
    }
  };

  const handlePreCompressionCancel = async () => {
    setShowPreCompressionModal(false);
    const remaining = [...pendingBatchRemainingFiles];
    setPreCompressionTargets([]);
    setPendingBatchRemainingFiles([]);

    if (remaining.length > 0) {
      await processFiles(remaining);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await processFiles(e.target.files);
    }
  };

  const handleCameraCapture = (attachment: FileAttachment) => {
    setPendingAttachments(prev => [...prev, attachment]);
    setShareToast("Photo snapshot attached!");
    if (window.navigator.vibrate) window.navigator.vibrate(50);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (mode === 'private') {
      setIsDraggingOver(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    if (mode === 'private' && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await processFiles(e.dataTransfer.files);
    }
  };

  const handlePasteInput = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (e.clipboardData.files && e.clipboardData.files.length > 0) {
      e.preventDefault();
      await processFiles(e.clipboardData.files);
    }
  };

  const removePendingAttachment = (id: string) => {
    setPendingAttachments(prev => prev.filter(f => f.id !== id));
  };
  // Online / Offline Network Awareness
  const [isOffline, setIsOffline] = useState<boolean>(() => typeof navigator !== 'undefined' ? !navigator.onLine : false);
  const [isOfflineLoaded, setIsOfflineLoaded] = useState<boolean>(false);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Debounced offline conversation cache sync (never block the main thread per streamed chunk)
  useEffect(() => {
    if (messages.length === 0 || isLoading) return;
    const timer = setTimeout(() => {
      cacheConversationMessages(messages).catch(err => {
        console.warn('Failed to cache conversations for offline access:', err);
      });
    }, 1500);
    return () => clearTimeout(timer);
  }, [messages, isLoading]);

  // Client crash & unhandled exception telemetry stream for Admin Overseer
  useEffect(() => {
    const isBenignDevHmrError = (msg: string, stack?: string) => {
      const combined = `${msg} ${stack || ''}`;
      return /WebSocket closed without opened/i.test(combined) || /@vite\/client/i.test(combined);
    };

    const handleGlobalError = (event: ErrorEvent) => {
      try {
        const msg = event.message || 'Window Error';
        if (isBenignDevHmrError(msg, event.error?.stack)) return;
        fetch('/api/client-error', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: msg,
            stack: event.error?.stack,
            url: window.location.href,
            userAgent: navigator.userAgent
          })
        }).catch(() => {});
      } catch {}
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      try {
        const msg = String(event.reason?.message || event.reason || 'Promise Rejection');
        if (isBenignDevHmrError(msg, event.reason?.stack)) return;
        fetch('/api/client-error', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: msg,
            stack: event.reason?.stack,
            url: window.location.href,
            userAgent: navigator.userAgent
          })
        }).catch(() => {});
      } catch {}
    };

    window.addEventListener('error', handleGlobalError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => {
      window.removeEventListener('error', handleGlobalError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);
  const [isMuted, setIsMuted] = useState(true);
  const [currentSound, setCurrentSound] = useState(AMBIENT_SOUNDS[0]);
  const [currentMood, setCurrentMood] = useState<string>('calm');
  const [moodHistory, setMoodHistory] = useState<{ timestamp: string; mood: string }[]>(() => {
    try {
      const saved = localStorage.getItem('inans_mood_history');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [voiceVolume, setVoiceVolume] = useState(0);
  const [voiceFrequencies, setVoiceFrequencies] = useState<number[]>([]);
  const [voiceStatus, setVoiceStatus] = useState<string>('');
  const [resonance, setResonance] = useState(0);
  const [selectedGeminiVoice, setSelectedGeminiVoice] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('inans_gemini_voice');
      if (saved && ['Kore', 'Charon', 'Zephyr', 'Fenrir', 'Puck'].includes(saved)) {
        return saved;
      }
      const pref = localStorage.getItem('inans_preferred_voice');
      return resolveVoiceProfile(pref || 'Ursa (Gemini Matured)').geminiLiveVoice;
    } catch {
      return 'Kore';
    }
  });
  const selectedGeminiVoiceRef = useRef<string>(selectedGeminiVoice);
  useEffect(() => {
    selectedGeminiVoiceRef.current = selectedGeminiVoice;
  }, [selectedGeminiVoice]);
  const liveVoiceSwitchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isLiveSpeaking, setIsLiveSpeaking] = useState(false);
  const [voiceTranscripts, setVoiceTranscripts] = useState<LiveVoiceTranscriptItem[]>([]);
  const [voiceActivity, setVoiceActivity] = useState<LiveVoiceActivity | null>(null);
  const [voiceLanguage, setVoiceLanguage] = useState<string>('English');
  const voiceLanguageRef = useRef<string>('English');
  useEffect(() => {
    voiceLanguageRef.current = voiceLanguage;
  }, [voiceLanguage]);
  
  // Advanced Breathing States
  const [breathingTechnique, setBreathingTechnique] = useState<'box' | 'coherent' | '478'>('box');
  const [breathingPhase, setBreathingPhase] = useState<'Inhale' | 'Hold' | 'Exhale' | 'Rest'>('Inhale');
  const [breathingTimer, setBreathingTimer] = useState(4);
  const [soundVolume, setSoundVolume] = useState(0.5);

  // Upgrade & Custom Features States
  const [journeyInsight, setJourneyInsight] = useState<{ energy: string; analysis: string; recommendation: string } | null>(() => {
    try {
      const saved = localStorage.getItem('inans_last_insight');
      const parsed = saved ? JSON.parse(saved) : null;
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  });
  const [isGeneratingInsight, setIsGeneratingInsight] = useState(false);

  const [suggestedIntentions, setSuggestedIntentions] = useState<string[]>([]);
  const [isSuggestingIntentions, setIsSuggestingIntentions] = useState(false);

  const [breathingStreak, setBreathingStreak] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('inans_breath_streak');
      return saved ? parseInt(saved, 10) : 0;
    } catch {
      return 0;
    }
  });
  const [breathingTotalMinutes, setBreathingTotalMinutes] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('inans_breath_minutes');
      return saved ? parseInt(saved, 10) : 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    moodHistoryRef.current = moodHistory;
  }, [moodHistory]);
  useEffect(() => {
    breathingStreakRef.current = breathingStreak;
  }, [breathingStreak]);
  useEffect(() => {
    breathingTotalMinutesRef.current = breathingTotalMinutes;
  }, [breathingTotalMinutes]);

  const handleCancelSignIn = useCallback(() => {
    cancelGooglePopupAttempt();
    isAuthPopupActiveRef.current = false;
    if (!cloudUserRef.current) {
      setCloudSyncStatus('signed-out');
      setCloudSyncError(null);
    }
  }, []);

  const handleSignInGoogleRedirect = useCallback(async () => {
    if (isRunningInIframe()) {
      setShareToast('Open the app in a new tab to use Google Redirect Sign-In.');
      setTimeout(() => setShareToast(null), 4000);
      return;
    }
    try {
      setCloudSyncStatus('syncing');
      setCloudSyncError(null);
      setShareToast('Redirecting to Google Sign-In...');
      await signInWithGoogleRedirect();
    } catch (err: any) {
      const formatted = formatFirebaseAuthError(err, false);
      setCloudSyncStatus(cloudUserRef.current ? 'error' : 'signed-out');
      setCloudSyncError(formatted.message);
      setShareToast(formatted.message);
      setTimeout(() => setShareToast(null), 4500);
    }
  }, []);

  const handleSignInGoogle = useCallback(async () => {
    isAuthPopupActiveRef.current = true;
    let succeeded = false;
    try {
      setCloudSyncStatus('syncing');
      setCloudSyncError(null);
      const signedIn = await signInWithGooglePopup();
      succeeded = true;
      setShareToast(`☁️ Cloud sync connected for ${signedIn.displayName || signedIn.email || 'Google Account'}`);
      setTimeout(() => setShareToast(null), 3500);
    } catch (err: any) {
      const inIframe = isRunningInIframe();
      const formatted = formatFirebaseAuthError(err, inIframe);

      if (formatted.code === 'auth/ui-cancelled') {
        return;
      }

      const isQuietUserClose = !inIframe && formatted.code === 'auth/popup-closed-by-user';
      setCloudSyncStatus(cloudUserRef.current ? 'error' : 'signed-out');
      setCloudSyncError(isQuietUserClose ? null : formatted.message);
      setShareToast(formatted.message);
      setTimeout(() => setShareToast(null), 5000);
    } finally {
      if (succeeded) {
        setTimeout(() => {
          isAuthPopupActiveRef.current = false;
        }, 300);
      } else {
        isAuthPopupActiveRef.current = false;
      }
    }
  }, []);

  const handleSignOutCloud = useCallback(async () => {
    try {
      await signOutCloudSync();
      syncedSessionSignatureRef.current.clear();
      setCloudSyncStatus('signed-out');
      setCloudSyncError(null);
      setShareToast('Signed out of Cloud Sync (local device data preserved)');
      setTimeout(() => setShareToast(null), 3000);
    } catch (err: any) {
      setShareToast(err?.message || 'Could not sign out right now');
      setTimeout(() => setShareToast(null), 3000);
    }
  }, []);

  const handleForceCloudSync = useCallback(async () => {
    const activeUser = cloudUserRef.current;
    if (!activeUser) return;
    setCloudSyncStatus('syncing');
    setCloudSyncError(null);
    try {
      const mergeResult = await mergeLocalAndCloudOnSignIn(activeUser.uid, {
        profilePayload: {
          userProfile: userProfileRef.current,
          cognitiveMode: cognitiveModeRef.current,
          selectedVoiceName: selectedVoiceNameRef.current,
          voiceSpeed: voiceSpeedRef.current,
          moodHistory: moodHistoryRef.current,
          breathingStreak: breathingStreakRef.current,
          breathingTotalMinutes: breathingTotalMinutesRef.current,
        },
        sessions: chatSessionsRef.current,
        memories: implantedMemoriesRef.current,
        todos: todosRef.current,
      });
      setCloudLastSyncedAt(new Date().toISOString());
      if (mergeResult.warnings.length > 0) {
        setCloudSyncStatus('error');
        setCloudSyncError(mergeResult.warnings[0]);
      } else {
        setCloudSyncStatus('synced');
      }
      setShareToast('☁️ All data synced across devices');
      setTimeout(() => setShareToast(null), 2500);
    } catch (err: any) {
      setCloudSyncStatus('error');
      setCloudSyncError(err?.message || 'Manual sync failed');
    }
  }, []);

  useEffect(() => {
    let activeUnsubscribe: (() => void) | null = null;
    let isCancelled = false;
    let syncTimeoutTimer: ReturnType<typeof setTimeout> | null = null;

    // Pre-warm Firebase Auth popup iframe outside frames so tapping Google Sign-In opens immediately
    const warmTimer = setTimeout(() => {
      if (!isCancelled && !auth.currentUser) {
        warmUpGoogleAuth();
      }
    }, 350);

    consumeGoogleRedirectResult()
      .then((redirectUser) => {
        if (!isCancelled && redirectUser) {
          setShareToast(`☁️ Cloud sync connected for ${redirectUser.displayName || redirectUser.email || 'Google Account'}`);
          setTimeout(() => setShareToast(null), 3500);
        }
      })
      .catch((err: any) => {
        if (!isCancelled && err) {
          const formatted = formatFirebaseAuthError(err);
          if (!formatted.isCancelled) {
            setCloudSyncError(formatted.message);
          }
        }
      });

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (syncTimeoutTimer) {
        clearTimeout(syncTimeoutTimer);
        syncTimeoutTimer = null;
      }
      if (activeUnsubscribe) {
        activeUnsubscribe();
        activeUnsubscribe = null;
      }

      setCloudUser(fbUser);
      cloudUserRef.current = fbUser;

      if (!fbUser) {
        clearWorkspaceAccessToken();
        setCloudSyncStatus('signed-out');
        setCloudSyncError(null);
        return;
      }

      try {
        if (typeof BroadcastChannel !== 'undefined') {
          const bc = new BroadcastChannel('inans_cloud_auth');
          bc.postMessage({ type: 'inans_auth_signed_in', uid: fbUser.uid });
          bc.close();
        }
      } catch {}

      setCloudSyncStatus('syncing');
      setCloudSyncError(null);

      syncTimeoutTimer = setTimeout(() => {
        if (!isCancelled) {
          setCloudSyncStatus((prev) => (prev === 'syncing' ? 'error' : prev));
          setCloudSyncError((prev) =>
            prev || 'Cloud sync is taking longer than expected. Check your connection or tap Sync Now.'
          );
        }
      }, 30000);

      try {
        const mergeResult = await mergeLocalAndCloudOnSignIn(fbUser.uid, {
          profilePayload: {
            userProfile: userProfileRef.current,
            cognitiveMode: cognitiveModeRef.current,
            selectedVoiceName: selectedVoiceNameRef.current,
            voiceSpeed: voiceSpeedRef.current,
            moodHistory: moodHistoryRef.current,
            breathingStreak: breathingStreakRef.current,
            breathingTotalMinutes: breathingTotalMinutesRef.current,
          },
          sessions: chatSessionsRef.current,
          memories: implantedMemoriesRef.current,
          todos: todosRef.current,
        });

        if (isCancelled) return;

        if (syncTimeoutTimer) {
          clearTimeout(syncTimeoutTimer);
          syncTimeoutTimer = null;
        }

        if (mergeResult.warnings.length > 0) {
          setCloudSyncError(mergeResult.warnings[0]);
        }

        activeUnsubscribe = subscribeToUserCloudData(fbUser.uid, {
          onProfileSnapshot: (payload) => {
            if (isCancelled) return;
            setUserProfile(payload.userProfile);
            saveUserProfileLocal(payload.userProfile);
            if (payload.userProfile.name) {
              setUserName(payload.userProfile.name);
              try { localStorage.setItem('inans_user_name', payload.userProfile.name); } catch {}
            }
            setCognitiveMode(payload.cognitiveMode);
            try { localStorage.setItem('inans_cognitive_mode', payload.cognitiveMode); } catch {}
            if (payload.selectedVoiceName) {
              const resolved = resolveVoiceProfile(payload.selectedVoiceName);
              selectedVoiceNameRef.current = resolved.name;
              setSelectedVoiceName(resolved.name);
              selectedGeminiVoiceRef.current = resolved.geminiLiveVoice;
              setSelectedGeminiVoice(resolved.geminiLiveVoice);
              try {
                localStorage.setItem('inans_preferred_voice', resolved.name);
                localStorage.setItem('inans_gemini_voice', resolved.geminiLiveVoice);
              } catch {}
            }
            if (typeof payload.voiceSpeed === 'number') {
              setVoiceSpeed(payload.voiceSpeed);
              try { localStorage.setItem('inans_voice_speed', String(payload.voiceSpeed)); } catch {}
            }
            if (Array.isArray(payload.moodHistory)) {
              setMoodHistory(payload.moodHistory);
              try { localStorage.setItem('inans_mood_history', JSON.stringify(payload.moodHistory)); } catch {}
            }
            if (typeof payload.breathingStreak === 'number') {
              setBreathingStreak(payload.breathingStreak);
              try { localStorage.setItem('inans_breath_streak', String(payload.breathingStreak)); } catch {}
            }
            if (typeof payload.breathingTotalMinutes === 'number') {
              setBreathingTotalMinutes(payload.breathingTotalMinutes);
              try { localStorage.setItem('inans_breath_minutes', String(payload.breathingTotalMinutes)); } catch {}
            }
            setCloudLastSyncedAt(new Date().toISOString());
            setCloudSyncStatus('synced');
          },
          onSessionsSnapshot: (cloudSessions) => {
            if (isCancelled) return;
            const prevLocal = chatSessionsRef.current;
            const localById = new Map(prevLocal.map((s) => [s.id, s]));
            const sessionsToPersist: ChatSession[] = [];

            const mergedList = cloudSessions.map((cs) => {
              const localMatch = localById.get(cs.id);
              if (localMatch) {
                const localMsgById = new Map((localMatch.messages || []).map((m) => [m.id, m]));
                const hydratedMsgs = cs.messages.map((cm) => {
                  const lm = localMsgById.get(cm.id);
                  if (!lm) return cm;
                  return {
                    ...cm,
                    attachments: lm.attachments?.some((a) => a.dataUrl?.startsWith('data:'))
                      ? lm.attachments
                      : cm.attachments,
                    generatedImages: lm.generatedImages?.some((u) => u.startsWith('data:'))
                      ? lm.generatedImages
                      : cm.generatedImages,
                  };
                });
                const mergedSession: ChatSession = { ...cs, messages: hydratedMsgs };
                sessionsToPersist.push(mergedSession);
                return mergedSession;
              }
              sessionsToPersist.push(cs);
              return cs;
            });

            const cloudIds = new Set(cloudSessions.map((c) => c.id));
            for (const ls of prevLocal) {
              if (!cloudIds.has(ls.id)) {
                mergedList.push(ls);
              }
            }
            mergedList.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

            chatSessionsRef.current = mergedList;
            setChatSessions(mergedList);

            // If the active open session received newer messages from another device while idle, reflect them live
            const activeCloudMatch = mergedList.find((s) => s.id === currentSessionIdRef.current);
            if (
              activeCloudMatch &&
              !isLoadingRef.current &&
              activeCloudMatch.messages.length > messagesRef.current.length
            ) {
              messagesRef.current = activeCloudMatch.messages;
              setMessages(activeCloudMatch.messages);
            }

            for (const sessionToPersist of sessionsToPersist) {
              const sMsgs = sessionToPersist.messages || [];
              const lastM = sMsgs[sMsgs.length - 1];
              const sTitle = sessionToPersist.title || 'Conversation';
              const sSig = `${sessionToPersist.id}|${sTitle}|${sMsgs.length}|${lastM?.id || ''}|${lastM?.text?.length || 0}`;
              syncedSessionSignatureRef.current.set(sessionToPersist.id, sSig);
              saveChatSession(sessionToPersist, { preserveUpdatedAt: true });
              saveChatSessionDB(sessionToPersist, { preserveUpdatedAt: true }).catch(() => {});
            }

            setCloudLastSyncedAt(new Date().toISOString());
            setCloudSyncStatus('synced');
          },
          onMemoriesSnapshot: (cloudMemories) => {
            if (isCancelled) return;
            const byId = new Map<string, ImplantedMemory>();
            for (const def of DEFAULT_IMPLANTED_MEMORIES) {
              byId.set(def.id, def);
            }
            for (const cm of cloudMemories) {
              byId.set(cm.id, cm);
            }
            const merged = Array.from(byId.values()).sort(
              (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
            try {
              localStorage.setItem('inans_implanted_memories_v1', JSON.stringify(merged));
            } catch {}
            setImplantedMemories(merged);
            setCloudLastSyncedAt(new Date().toISOString());
            setCloudSyncStatus('synced');
          },
          onTodosSnapshot: (cloudTodos) => {
            if (isCancelled) return;
            setTodos(cloudTodos);
            try {
              localStorage.setItem('inans_todos', JSON.stringify(cloudTodos));
            } catch {}
            setCloudLastSyncedAt(new Date().toISOString());
            setCloudSyncStatus('synced');
          },
          onError: (err) => {
            if (isCancelled) return;
            setCloudSyncStatus('error');
            setCloudSyncError(err.message);
          },
        });

        setCloudLastSyncedAt(new Date().toISOString());
        if (mergeResult.warnings.length === 0) {
          setCloudSyncStatus('synced');
        }
      } catch (err: any) {
        if (syncTimeoutTimer) {
          clearTimeout(syncTimeoutTimer);
          syncTimeoutTimer = null;
        }
        if (!isCancelled) {
          setCloudSyncStatus('error');
          setCloudSyncError(err?.message || 'Cloud sync initialization failed');
        }
      }
    });

    const handleOnlineReconnect = () => {
      if (isCancelled || !cloudUserRef.current) return;
      setCloudSyncError((prev) => {
        if (prev && /offline|network|timed out|unavailable|taking longer/i.test(prev)) {
          void handleForceCloudSync();
          return null;
        }
        return prev;
      });
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('online', handleOnlineReconnect);
    }

    return () => {
      isCancelled = true;
      clearTimeout(warmTimer);
      if (syncTimeoutTimer) clearTimeout(syncTimeoutTimer);
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', handleOnlineReconnect);
      }
      unsubAuth();
      if (activeUnsubscribe) activeUnsubscribe();
    };
  }, [handleForceCloudSync]);

  // PWA Install States
  const [deferredPrompt, setDeferredPrompt] = useState<any>(() => {
    if (typeof window !== 'undefined') {
      return (window as any).__inans_install_prompt || null;
    }
    return null;
  });
  const [isStandalone, setIsStandalone] = useState<boolean>(() => {
    try {
      return (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || (typeof navigator !== 'undefined' && (navigator as any).standalone === true);
    } catch {
      return false;
    }
  });
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [showInstallBanner, setShowInstallBanner] = useState<boolean>(() => {
    try {
      const isDismissed = localStorage.getItem('inans_pwa_banner_dismissed') === 'true';
      const isStandaloneMode = (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || (typeof navigator !== 'undefined' && (navigator as any).standalone === true);
      return !isDismissed && !isStandaloneMode;
    } catch {
      return false;
    }
  });

  const isPromptingInstallRef = useRef(false);

  const handleHeaderInstallClick = async () => {
    if (isPromptingInstallRef.current) return;
    const prompt = deferredPrompt || (typeof window !== 'undefined' ? (window as any).__inans_install_prompt : null);
    if (prompt && typeof prompt.prompt === 'function') {
      isPromptingInstallRef.current = true;
      try {
        await prompt.prompt();
        const choice = await prompt.userChoice;
        if (choice?.outcome === 'accepted') {
          setIsStandalone(true);
          setShowInstallBanner(false);
          return;
        }
      } catch (err) {
        console.error('Header install prompt error:', err);
      } finally {
        if (typeof window !== 'undefined' && (window as any).__inans_install_prompt === prompt) {
          (window as any).__inans_install_prompt = null;
        }
        setDeferredPrompt(null);
        isPromptingInstallRef.current = false;
      }
    }
    setShowInstallModal(true);
  };

  // Creator Live Overseer / Traffic Monitor States
  const [showOverseer, setShowOverseer] = useState(false);
  const [confirmClearJourney, setConfirmClearJourney] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState<{ id?: string; text?: string; message?: string; sender?: string; timestamp: string } | null>(null);

  // Share conversation state & toast
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [headerShareCopied, setHeaderShareCopied] = useState<boolean>(false);

  // inans Facts & Origin Modal
  const [showFactsModal, setShowFactsModal] = useState(false);
  const [factsCategory, setFactsCategory] = useState<string>('all');
  const [isCloudSignInLaunch] = useState<boolean>(() => {
    try {
      if (typeof window === 'undefined') return false;
      const params = new URLSearchParams(window.location.search);
      return params.get('cloud_signin') === '1';
    } catch {
      return false;
    }
  });
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(() => isCloudSignInLaunch);
  const [settingsInitialTab, setSettingsInitialTab] = useState<'memory' | 'voice' | 'profile'>('profile');
  // 3D Studio PBR Viewer Modal State
  const [showThreeStudioModal, setShowThreeStudioModal] = useState<boolean>(false);
  const [threeStudioInitialModel, setThreeStudioInitialModel] = useState<ModelPresetId>('quantum_core');
  // Audio Sanctuary & Empathy Journal State
  const [showAudioSanctuary, setShowAudioSanctuary] = useState<boolean>(false);
  const [showJournalModal, setShowJournalModal] = useState<boolean>(false);
  // Focus & Study Studio
  const [showFocusStudioModal, setShowFocusStudioModal] = useState<boolean>(false);
  const [showSplashScreen, setShowSplashScreen] = useState<boolean>(() => {
    try {
      if (isCloudSignInLaunch) {
        sessionStorage.setItem('inans_entered_session', 'true');
        return false;
      }
      return sessionStorage.getItem('inans_entered_session') !== 'true';
    } catch {
      return !isCloudSignInLaunch;
    }
  });

  useEffect(() => {
    if (!isCloudSignInLaunch || typeof window === 'undefined') return;
    warmUpGoogleAuth();
    try {
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete('cloud_signin');
      window.history.replaceState({}, document.title, cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
    } catch {}
  }, [isCloudSignInLaunch]);
  const [isReplayingSplash, setIsReplayingSplash] = useState<boolean>(false);
  const [showCameraModal, setShowCameraModal] = useState(false);

  // Journal reflection persistence to Knowledge Engine
  const handleSaveJournalToKnowledgeEngine = async (memoryData: Omit<KnowledgeMemory, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const newMemory: KnowledgeMemory = {
        ...memoryData,
        id: `km-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      await saveKnowledgeMemoryDB(newMemory);
      await refreshKnowledgeNotes();
    } catch (err) {
      console.warn('Failed to save journal memory to knowledge engine:', err);
    }
  };

  // Manual Memory Cleanup handler: strips heavy binary dataUrls and buffers from React state to free browser RAM
  const handlePerformMemoryCleanup = async () => {
    setMessages((prev) =>
      prev.map((msg) => {
        let modified = false;
        let cleanedAttachments = msg.attachments;
        let cleanedGeneratedImages = msg.generatedImages;

        if (msg.attachments && msg.attachments.length > 0) {
          cleanedAttachments = msg.attachments.map((att) => ({
            ...att,
            dataUrl: '',
            base64Data: undefined,
            status: 'pruned' as const
          }));
          modified = true;
        }

        if (msg.generatedImages && msg.generatedImages.length > 0) {
          cleanedGeneratedImages = [];
          modified = true;
        }

        if (modified) {
          return {
            ...msg,
            attachments: cleanedAttachments,
            generatedImages: cleanedGeneratedImages
          };
        }
        return msg;
      })
    );
  };

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef<boolean>(true);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const chatInputRef = useRef<HTMLTextAreaElement>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingMessageText, setEditingMessageText] = useState('');
  const socketRef = useRef<Socket | null>(null);
  const breathingAudioActiveRef = useRef<boolean>(false);
  
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isMicMutedRef = useRef(false);
  const audioQueueRef = useRef<Int16Array[]>([]);
  const isPlayingRef = useRef(false);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const speechPlaybackTokenRef = useRef<number>(0);
  const ttsAbortControllerRef = useRef<AbortController | null>(null);
  const ttsStreamCtxRef = useRef<AudioContext | null>(null);
  const ttsStreamGainRef = useRef<GainNode | null>(null);
  const ttsActiveSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const ttsClipQueueRef = useRef<string[]>([]);
  const audioUnlockedRef = useRef<boolean>(false);
  
  // Audio Scheduling Refs to eliminate gap breaks and main-thread stalls
  const nextPlayTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const outputGainRef = useRef<GainNode | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const visualizerRafRef = useRef<number | null>(null);
  const isVoiceActiveRef = useRef<boolean>(false);
  const voiceAttemptIdRef = useRef<number>(0);

  // Upgrade & update functions for the NI bot (inans)
  const updateStreak = () => {
    const lastDateStr = localStorage.getItem('inans_last_breath_date');
    const todayStr = new Date().toDateString();

    if (lastDateStr === todayStr) {
      // Already practiced today, streak is active
      return;
    }

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toDateString();

    if (lastDateStr === yesterdayStr) {
      const updated = breathingStreakRef.current + 1;
      breathingStreakRef.current = updated;
      setBreathingStreak(updated);
      try { localStorage.setItem('inans_breath_streak', updated.toString()); } catch {}
      syncProfileStateToCloud({ breathingStreak: updated });
    } else {
      breathingStreakRef.current = 1;
      setBreathingStreak(1);
      try { localStorage.setItem('inans_breath_streak', '1'); } catch {}
      syncProfileStateToCloud({ breathingStreak: 1 });
    }

    try { localStorage.setItem('inans_last_breath_date', todayStr); } catch {}
  };

  const synthesizeJourney = async () => {
    if (moodHistory.length === 0 || isGeneratingInsight) return;
    setIsGeneratingInsight(true);
    setJourneyInsight(null);

    try {
      const response = await fetch("/api/synthesize-journey", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ moodHistory }),
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const data = await response.json();
      setJourneyInsight(data);
      localStorage.setItem('inans_last_insight', JSON.stringify(data));
    } catch {
      setJourneyInsight({
        energy: "Grounded Presence",
        analysis: "Your timeline shows a natural, brave movement through different human states. Every feeling is a valid wave on the ocean of your mind. I am right here with you, supporting your rise and fall.",
        recommendation: "Let's take three slow breaths together right now and reset."
      });
    } finally {
      setIsGeneratingInsight(false);
    }
  };

  const generateSuggestedIntentions = async () => {
    if (isSuggestingIntentions) return;
    setIsSuggestingIntentions(true);
    setSuggestedIntentions([]);

    try {
      const response = await fetch("/api/suggest-intentions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ currentMood }),
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const data = await response.json();
      setSuggestedIntentions(data.suggestions || []);
    } catch {
      const fallbacks: Record<string, string[]> = {
        calm: ["Enjoy the stillness of this moment", "Write down one thing I am grateful for", "Savor a warm beverage slowly"],
        happy: ["Share a kind word with someone", "Take a mental picture of my smile", "Put on a song that moves me"],
        sad: ["Wrap myself in a warm blanket", "Allow myself to rest without guilt", "Look out the window for five minutes"],
        anxious: ["Do a 4-7-8 breathing cycle", "Gently roll my shoulders back and down", "Splash cool water on my face"],
        energetic: ["Step outside for a walk", "Channel this energy into a creative task", "Reach out to a close friend"],
        thoughtful: ["Journal for five minutes", "Read one poem or meaningful page", "Observe my thoughts as passing clouds"]
      };
      setSuggestedIntentions(fallbacks[currentMood] || fallbacks.calm);
    } finally {
      setIsSuggestingIntentions(false);
    }
  };

  // Memory & Initialization
  useEffect(() => {
    const savedName = localStorage.getItem('inans_user_name');
    const lastMood = localStorage.getItem('inans_last_mood');
    const savedTodos = localStorage.getItem('inans_todos');
    
    if (savedTodos) {
      try {
        const parsedTodos = JSON.parse(savedTodos);
        if (Array.isArray(parsedTodos)) {
          setTodos(parsedTodos.map((t: any) => ({ ...t, createdAt: new Date(t?.createdAt || Date.now()) })));
        }
      } catch (parseErr) {
        console.warn('Ignored corrupted cached todos:', parseErr);
        try { localStorage.removeItem('inans_todos'); } catch {}
      }
    }

    let initialName = savedName;
    if (savedName) {
      // Clean up any legacy random names with numbers like "Heart 517"
      if (/^(Kind Soul|Healer|Seeker|Friend|Light|Heart)\s+\d+$/i.test(savedName)) {
        initialName = '';
        setUserName('');
        localStorage.removeItem('inans_user_name');
      } else {
        setUserName(savedName);
      }
    } else {
      initialName = '';
      setUserName('');
    }

    // When entering the app back, automatically start a fresh conversation with Inans.
    // Previous conversations are safely moved and preserved in Chat History (both localStorage & IndexedDB).
    setMessages([]);
    setIsOfflineLoaded(true);

    // Auto-check for 5-hour expiration: automatically updates the welcoming message if 5 hours have elapsed
    const checkFiveHourAutoRotation = () => {
      setMessages(prev => {
        const hasUserMessages = prev.some(m => m.role === 'user');
        // Only auto-update the welcoming text if the user hasn't sent custom messages yet
        if (!hasUserMessages && prev.length <= 1) {
          const activeName = localStorage.getItem('inans_user_name') || initialName || undefined;
          const greetingData = getOrRotateWelcomeGreeting(activeName);
          if (greetingData.isNewPeriod && prev[0] && prev[0].text !== greetingData.text) {
            return [{
              id: `welcome-${Date.now()}`,
              role: 'model',
              text: greetingData.text,
              timestamp: new Date(),
              isGreeting: true,
            }];
          }
        }
        return prev;
      });
    };

    const rotationInterval = setInterval(checkFiveHourAutoRotation, 60 * 1000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkFiveHourAutoRotation();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    if (lastMood) setCurrentMood(lastMood);
    localStorage.setItem('inans_last_visit', new Date().toISOString());

    // Check for admin/overseer trigger, PWA shortcuts, and Share Target params in URL
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const hash = window.location.hash.toLowerCase();
      if (
        urlParams.get('admin') === 'true' || 
        urlParams.get('admin') === '1' || 
        urlParams.get('overseer') === 'true' || 
        urlParams.get('overseer') === '1' ||
        hash === '#admin' || 
        hash === '#overseer'
      ) {
        setShowOverseer(true);
      }

      const shortcutMode = urlParams.get('mode');
      if (shortcutMode === 'voice') setMode('voice');
      else if (shortcutMode === 'private') setMode('private');
      else if (shortcutMode === 'live') setMode('live');

      if (urlParams.get('feature') === 'affirmations') {
        setShowAffirmations(true);
      }

      const sharedParts = [
        urlParams.get('shared_title'),
        urlParams.get('shared_text'),
        urlParams.get('shared_url')
      ].filter((v): v is string => Boolean(v && v.trim()));
      if (sharedParts.length > 0) {
        setInput(sharedParts.join('\n').trim());
        setMode('private');
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    } catch (e) {
      console.warn("URL parsing error:", e);
    }

    // Re-arm any pending local phone reminders persisted across reloads
    try {
      const now = Date.now();
      const pendingReminders = loadStoredReminders().filter(r => r.fireAt > now);
      saveStoredReminders(pendingReminders);
      pendingReminders.forEach(rem => {
        const remainingMinutes = Math.max(0.05, (rem.fireAt - now) / 60000);
        scheduleDeviceReminder(rem.title, remainingMinutes, undefined, (fired) => {
          setShareToast(`⏰ Reminder: ${fired.title}`);
          setTimeout(() => setShareToast(null), 5000);
        });
      });
    } catch {}

    return () => {
      clearInterval(rotationInterval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  useEffect(() => {
    if (userName) localStorage.setItem('inans_user_name', userName);
  }, [userName]);

  useEffect(() => {
    localStorage.setItem('inans_last_mood', currentMood);
  }, [currentMood]);

  useEffect(() => {
    localStorage.setItem('inans_todos', JSON.stringify(todos));
  }, [todos]);

  useEffect(() => {
    soundscapeEngine.setVolume(isMuted ? 0 : soundVolume);
    if (!isMuted && showBreathing) {
      breathingAudioActiveRef.current = true;
      soundscapeEngine.ensurePlaying(currentSound.id);
    } else if (breathingAudioActiveRef.current) {
      breathingAudioActiveRef.current = false;
      soundscapeEngine.stop();
    }
  }, [currentSound, isMuted, showBreathing, soundVolume]);

  useEffect(() => {
    return () => {
      if (breathingAudioActiveRef.current) {
        breathingAudioActiveRef.current = false;
        soundscapeEngine.stop();
      }
    };
  }, []);

  // Breathing Exercises Timer & State Machine
  useEffect(() => {
    if (!showBreathing) {
      return;
    }

    // Award daily streak when they open the breathing space
    updateStreak();

    let elapsedSec = 0;
    const interval = setInterval(() => {
      elapsedSec += 1;
      if (elapsedSec >= 60) {
        elapsedSec = 0;
        const updated = breathingTotalMinutesRef.current + 1;
        breathingTotalMinutesRef.current = updated;
        setBreathingTotalMinutes(updated);
        try { localStorage.setItem('inans_breath_minutes', updated.toString()); } catch {}
        syncProfileStateToCloud({ breathingTotalMinutes: updated });
        if (window.navigator.vibrate) {
          window.navigator.vibrate([100, 50, 100]);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [showBreathing]);

  useEffect(() => {
    if (!showBreathing) return;

    let timer: NodeJS.Timeout;
    const runTimer = () => {
      setBreathingTimer(prev => {
        if (prev <= 1) {
          setBreathingPhase(currentPhase => {
            if (breathingTechnique === 'box') {
              switch (currentPhase) {
                case 'Inhale': return 'Hold';
                case 'Hold': return 'Exhale';
                case 'Exhale': return 'Rest';
                case 'Rest': return 'Inhale';
                default: return 'Inhale';
              }
            } else if (breathingTechnique === 'coherent') {
              return currentPhase === 'Inhale' ? 'Exhale' : 'Inhale';
            } else { // 4-7-8
              switch (currentPhase) {
                case 'Inhale': return 'Hold';
                case 'Hold': return 'Exhale';
                case 'Exhale': return 'Inhale';
                default: return 'Inhale';
              }
            }
          });
          return 1; 
        }
        return prev - 1;
      });
    };

    timer = setInterval(runTimer, 1000);
    return () => clearInterval(timer);
  }, [showBreathing, breathingTechnique]);

  useEffect(() => {
    if (!showBreathing) return;
    
    if (breathingTechnique === 'box') {
      setBreathingTimer(4);
    } else if (breathingTechnique === 'coherent') {
      setBreathingTimer(5);
    } else { // 4-7-8
      if (breathingPhase === 'Inhale') setBreathingTimer(4);
      else if (breathingPhase === 'Hold') setBreathingTimer(7);
      else if (breathingPhase === 'Exhale') setBreathingTimer(8);
    }
  }, [breathingPhase, breathingTechnique, showBreathing]);

  useEffect(() => {
    // Initialize Socket.io
    socketRef.current = io(SOCKET_CLIENT_OPTIONS);
    
    socketRef.current.on('receive_message', (data: any) => {
      setLiveMessages((prev) => [...prev, {
        ...data,
        timestamp: new Date(data.timestamp),
        role: data.userId === socketRef.current?.id ? 'user' : 'other'
      }]);
    });

    // Listen for real-time broadcasts from Creator Overseer
    socketRef.current.on('inans_announcement', (ann: { id?: string; text?: string; message?: string; sender?: string; timestamp: string }) => {
      setLiveAnnouncement(ann);
      setTimeout(() => {
        setLiveAnnouncement(null);
      }, 12000);
    });

    // Clean up any legacy numbered names
    if (userName && /^(Kind Soul|Healer|Seeker|Friend|Light|Heart)\s+\d+$/i.test(userName)) {
      setUserName('');
      localStorage.removeItem('inans_user_name');
    }

    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  // Sync client telemetry to Overseer
  useEffect(() => {
    if (socketRef.current && userName) {
      socketRef.current.emit('user_telemetry_sync', {
        userName,
        mood: currentMood,
        cognitiveMode: COGNITIVE_MODES.find(m => m.id === cognitiveMode)?.name || 'Soulful'
      });
    }
  }, [userName, currentMood, cognitiveMode]);

  useEffect(() => {
    if (mode === 'live') {
      socketRef.current?.emit('join_room', 'healing_circle');
    }
  }, [mode]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollBottomGap = document.documentElement.scrollHeight - (window.scrollY + window.innerHeight);
      const nearBottom = scrollBottomGap < 260;
      isNearBottomRef.current = nearBottom;
      setShowScrollToBottom(!nearBottom && messagesRef.current.some((m) => m.role === 'user'));
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToBottom = (forceSmooth = false) => {
    messagesEndRef.current?.scrollIntoView({ behavior: forceSmooth ? 'smooth' : (isLoading ? 'auto' : 'smooth') });
  };

  useEffect(() => {
    if (isNearBottomRef.current) {
      scrollToBottom();
    }
  }, [messages, liveMessages, mode]);

  useEffect(() => {
    isMicMutedRef.current = isMicMuted;
  }, [isMicMuted]);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      (window as any).__inans_install_prompt = e;
      setShowInstallBanner(true);
    };

    const handlePromptReady = (e: any) => {
      if (e.detail) {
        setDeferredPrompt(e.detail);
        setShowInstallBanner(true);
      }
    };

    const handleAppInstalled = () => {
      setIsStandalone(true);
      setShowInstallBanner(false);
      setDeferredPrompt(null);
      (window as any).__inans_install_prompt = null;
    };

    const mq = typeof window.matchMedia === 'function'
      ? window.matchMedia('(display-mode: standalone)')
      : null;
    const handleDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setIsStandalone(true);
        setShowInstallBanner(false);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('inans-prompt-ready', handlePromptReady);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('inans-installed', handleAppInstalled);
    mq?.addEventListener?.('change', handleDisplayModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('inans-prompt-ready', handlePromptReady);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('inans-installed', handleAppInstalled);
      mq?.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, []);

  const downsampleTo16k = (inputData: Float32Array, inputSampleRate: number): Float32Array => {
    if (inputSampleRate === 16000) return inputData;
    const ratio = inputSampleRate / 16000;
    const newLength = Math.max(1, Math.floor(inputData.length / ratio));
    const result = new Float32Array(newLength);
    for (let i = 0; i < newLength; i++) {
      const srcPos = i * ratio;
      const idx = Math.floor(srcPos);
      const frac = srcPos - idx;
      const s0 = inputData[idx] ?? 0;
      const s1 = inputData[Math.min(idx + 1, inputData.length - 1)] ?? s0;
      result[i] = s0 + (s1 - s0) * frac;
    }
    return result;
  };

  const float32ToPcm16Base64 = (inputData: Float32Array): string => {
    const pcm16 = new Int16Array(inputData.length);
    for (let i = 0; i < inputData.length; i++) {
      const s = Math.max(-1, Math.min(1, inputData[i]));
      pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }
    const bytes = new Uint8Array(pcm16.buffer);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.byteLength; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  };

  const base64ToPcm16 = (base64Audio: string): Int16Array => {
    const binaryString = atob(base64Audio);
    const evenLength = binaryString.length & ~1;
    const bytes = new Uint8Array(evenLength);
    for (let i = 0; i < evenLength; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return new Int16Array(bytes.buffer, 0, evenLength / 2);
  };

  const cleanupVoiceAudioHardware = () => {
    if (visualizerRafRef.current !== null) {
      cancelAnimationFrame(visualizerRafRef.current);
      visualizerRafRef.current = null;
    }

    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;

    if (processorRef.current) {
      try { processorRef.current.onaudioprocess = null; } catch {}
      try { processorRef.current.disconnect(); } catch {}
      processorRef.current = null;
    }

    micAnalyserRef.current = null;

    activeSourcesRef.current.forEach(source => {
      try { source.onended = null; } catch {}
      try { source.stop(); } catch {}
      try { source.disconnect(); } catch {}
    });
    activeSourcesRef.current = [];
    audioQueueRef.current = [];
    isPlayingRef.current = false;
    setIsLiveSpeaking(false);
    nextPlayTimeRef.current = 0;
  };

  const startVisualizerLoop = () => {
    if (visualizerRafRef.current !== null) {
      cancelAnimationFrame(visualizerRafRef.current);
      visualizerRafRef.current = null;
    }

    let lastUiUpdate = 0;
    const freqBuffer = new Uint8Array(128);

    const tick = (nowMs: number) => {
      if (!isVoiceActiveRef.current) {
        visualizerRafRef.current = null;
        return;
      }

      if (nowMs - lastUiUpdate >= 45) {
        lastUiUpdate = nowMs;
        const activeAnalyser = isPlayingRef.current
          ? outputAnalyserRef.current
          : (!isMicMutedRef.current ? micAnalyserRef.current : null);

        if (activeAnalyser) {
          const binCount = Math.min(freqBuffer.length, activeAnalyser.frequencyBinCount);
          activeAnalyser.getByteFrequencyData(freqBuffer.subarray(0, binCount));
          let sum = 0;
          for (let i = 0; i < binCount; i++) sum += freqBuffer[i];
          const normalizedVolume = sum / (binCount * 128);
          setVoiceVolume(normalizedVolume);

          const bins: number[] = [];
          const step = Math.max(1, Math.floor(binCount / 16));
          for (let i = 0; i < 16; i++) {
            bins.push(freqBuffer[Math.min(binCount - 1, i * step)] / 255);
          }
          setVoiceFrequencies(bins);

          if (isPlayingRef.current) {
            setResonance(prev => Math.min(1, prev + normalizedVolume * 0.008));
          }
        } else {
          setVoiceVolume(0);
          setVoiceFrequencies([]);
        }
      }

      visualizerRafRef.current = requestAnimationFrame(tick);
    };

    visualizerRafRef.current = requestAnimationFrame(tick);
  };

  const startVoiceSession = async (customVoice?: string) => {
    const attemptId = ++voiceAttemptIdRef.current;
    try {
      const rawVoice = customVoice || selectedGeminiVoice;
      const activeVoice = (rawVoice === 'Ursa' || rawVoice === 'Aoede' || rawVoice === 'Ava') ? 'Kore' : rawVoice;
      if (activeVoice !== selectedGeminiVoice) {
        setSelectedGeminiVoice(activeVoice);
        try { localStorage.setItem('inans_gemini_voice', activeVoice); } catch {}
      }

      // Tear down any existing mic/audio pipeline before starting fresh (prevents dual-mic stuttering)
      cleanupVoiceAudioHardware();
      isVoiceActiveRef.current = false;

      setVoiceStatus(customVoice ? `Switching to ${activeVoice}...` : 'Connecting to inans...');
      if (!customVoice) {
        setVoiceTranscripts([]);
      }

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;

      // Separate Output context for 24kHz model output with persistent Gain -> Analyser -> Destination
      if (!outputAudioContextRef.current || outputAudioContextRef.current.state === 'closed') {
        try {
          outputAudioContextRef.current = new AudioCtx({ sampleRate: 24000 });
        } catch {
          outputAudioContextRef.current = new AudioCtx();
        }
        outputGainRef.current = null;
        outputAnalyserRef.current = null;
      }
      if (outputAudioContextRef.current.state === 'suspended') {
        await outputAudioContextRef.current.resume();
      }
      if (voiceAttemptIdRef.current !== attemptId) return;

      if (!outputGainRef.current || !outputAnalyserRef.current) {
        const gain = outputAudioContextRef.current.createGain();
        gain.gain.value = 1.0;
        const analyser = outputAudioContextRef.current.createAnalyser();
        analyser.fftSize = 256;
        gain.connect(analyser);
        analyser.connect(outputAudioContextRef.current.destination);
        outputGainRef.current = gain;
        outputAnalyserRef.current = analyser;
      }

      // Input context for microphone stream
      if (!inputAudioContextRef.current || inputAudioContextRef.current.state === 'closed') {
        try {
          inputAudioContextRef.current = new AudioCtx({ sampleRate: 16000 });
        } catch {
          inputAudioContextRef.current = new AudioCtx();
        }
      }
      if (inputAudioContextRef.current.state === 'suspended') {
        await inputAudioContextRef.current.resume();
      }
      if (voiceAttemptIdRef.current !== attemptId) return;

      if (!socketRef.current) {
        socketRef.current = io(SOCKET_CLIENT_OPTIONS);
      } else if (socketRef.current.disconnected) {
        socketRef.current.connect();
      }

      const socket = socketRef.current;
      socket.off('voice_connected');
      socket.off('voice_audio');
      socket.off('voice_interrupted');
      socket.off('voice_transcript');
      socket.off('voice_disconnected');
      socket.off('voice_error');
      socket.off('voice_language_updated');
      socket.off('voice_activity');
      socket.off('voice_mode_updated');
      socket.off('client_app_action');

      socket.on('client_app_action', handleClientAppAction);

      socket.on('voice_connected', (info?: { voiceName?: string; preferredLanguage?: string }) => {
        if (voiceAttemptIdRef.current !== attemptId) return;
        isVoiceActiveRef.current = true;
        setIsVoiceActive(true);
        if (info?.preferredLanguage) {
          voiceLanguageRef.current = info.preferredLanguage;
          setVoiceLanguage(info.preferredLanguage);
        }
        setVoiceStatus('Listening...');
        setVoiceActivity({ state: 'listening', label: 'Listening...' });
        startVisualizerLoop();
        startMicCapture(attemptId);
      });

      socket.on('voice_activity', (evt?: LiveVoiceActivity) => {
        if (voiceAttemptIdRef.current !== attemptId || !evt?.state) return;
        setVoiceActivity(evt);
        if (!isPlayingRef.current && !isMicMutedRef.current) {
          if (evt.state === 'tool_running' || evt.state === 'thinking') {
            setVoiceStatus(evt.label || 'Thinking...');
          } else if (evt.state === 'listening') {
            setVoiceStatus('Listening...');
          }
        }
      });

      socket.on('voice_mode_updated', (evt?: { cognitiveMode?: CognitiveMode }) => {
        if (voiceAttemptIdRef.current !== attemptId) return;
        if (evt?.cognitiveMode && COGNITIVE_MODES.some((m) => m.id === evt.cognitiveMode)) {
          setCognitiveMode(evt.cognitiveMode);
        }
      });

      socket.on('voice_language_updated', (evt?: { language?: string }) => {
        if (voiceAttemptIdRef.current !== attemptId) return;
        const nextLang = (evt?.language || 'English').trim() || 'English';
        voiceLanguageRef.current = nextLang;
        setVoiceLanguage(nextLang);
      });

      socket.on('voice_audio', (base64Audio: string) => {
        if (voiceAttemptIdRef.current !== attemptId) return;
        try {
          const bytes = base64ToPcm16(base64Audio);
          if (bytes.length > 0) {
            audioQueueRef.current.push(bytes);
            schedulePlayback();
          }
        } catch (err) {
          console.error("Error processing received voice audio:", err);
        }
      });

      socket.on('voice_transcript', (data: { role: 'user' | 'model', text: string }) => {
        if (voiceAttemptIdRef.current !== attemptId) return;
        if (!data?.text?.trim()) return;
        setVoiceTranscripts(prev => {
          const last = prev[prev.length - 1];
          if (last && last.role === data.role) {
            const endsWithSpace = last.text.endsWith(' ');
            const startsWithSpace = data.text.startsWith(' ');
            const separator = (endsWithSpace || startsWithSpace) ? '' : ' ';
            return [
              ...prev.slice(0, -1),
              { ...last, text: last.text + separator + data.text }
            ];
          }
          return [
            ...prev,
            {
              id: `${data.role}-${Date.now()}-${Math.random()}`,
              role: data.role,
              text: data.text,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }
          ];
        });
      });

      socket.on('voice_interrupted', () => {
        if (voiceAttemptIdRef.current !== attemptId) return;
        audioQueueRef.current = [];
        isPlayingRef.current = false;
        setIsLiveSpeaking(false);
        setVoiceVolume(0);
        activeSourcesRef.current.forEach(source => {
          try { source.onended = null; } catch {}
          try { source.stop(); } catch {}
          try { source.disconnect(); } catch {}
        });
        activeSourcesRef.current = [];
        nextPlayTimeRef.current = 0;
        setVoiceStatus('Listening...');
      });

      socket.on('voice_disconnected', () => {
        if (voiceAttemptIdRef.current !== attemptId) return;
        stopVoiceSession();
      });

      socket.on('voice_error', (err: string) => {
        if (voiceAttemptIdRef.current !== attemptId) return;
        console.error("Live Voice Proxy Error:", err);
        stopVoiceSession(err || 'Connection Error');
      });

      const recentMsgs = (messagesRef.current || [])
        .filter((m) => m && !m.isGreeting && !m.id?.startsWith('model-error-') && m.text?.trim())
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'User' : 'Inans'}: ${m.text.replace(/\[MOOD:[^\]]+\]/gi, '').trim().slice(0, 280)}`);

      const activeLanguage = customVoice
        ? (voiceLanguageRef.current || 'English').trim() || 'English'
        : 'English';
      if (!customVoice) {
        voiceLanguageRef.current = 'English';
        setVoiceLanguage('English');
      }

      const voiceRecallSnapshot = buildConversationRecallSnapshot(
        chatSessionsRef.current,
        currentSessionIdRef.current,
        messagesRef.current,
        10,
        16
      );
      const voiceRecallContext = buildCompactRecallDirectoryContext(
        voiceRecallSnapshot,
        recentMsgs.join(' ')
      );
      const voiceRecentTopics = voiceRecallSnapshot.savedSessions.slice(0, 8).map((s) => s.title);

      socket.emit("start_voice", {
        voiceName: activeVoice,
        preferredLanguage: activeLanguage,
        cognitiveMode: cognitiveModeRef.current,
        userName: userName || userProfile.name || 'friend',
        recentChatSummary: recentMsgs.join('\n'),
        conversationRecallSnapshot: voiceRecallSnapshot,
        personalContextSnapshot: {
          ...userProfileRef.current,
          userProfile: userProfileRef.current,
          memories: implantedMemoriesRef.current.slice(0, 40),
          recentMemories: implantedMemoriesRef.current.slice(0, 40),
          knowledgeNotes: knowledgeNotesRef.current.slice(0, 20).map((k) => ({ title: k.name, content: k.content })),
          recentTopics: voiceRecentTopics,
        },
        systemInstruction: buildLiveVoiceUserContext(
          userName,
          userProfile,
          getImplantedMemoriesPromptContext(voiceRecallContext || undefined, userProfile),
          recentMsgs.join('\n')
        )
      });
    } catch (err: any) {
      if (voiceAttemptIdRef.current !== attemptId) return;
      console.error("Failed to start voice session:", err);
      setVoiceStatus(err?.message || 'Failed to connect');
    }
  };

  const handleSendVoiceTextInput = (text: string) => {
    if (!text?.trim()) return;
    socketRef.current?.emit("voice_text_input", text.trim());
    setVoiceTranscripts(prev => [
      ...prev,
      {
        id: `user-${Date.now()}`,
        role: 'user',
        text: text.trim(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  const handleSendVoiceVideoFrame = (base64Jpeg: string) => {
    if (!base64Jpeg) return;
    socketRef.current?.emit("voice_video_input", base64Jpeg);
  };

  const handleInterruptVoiceSpeaking = () => {
    audioQueueRef.current = [];
    isPlayingRef.current = false;
    setIsLiveSpeaking(false);
    setVoiceVolume(0);
    activeSourcesRef.current.forEach((source) => {
      try { source.onended = null; } catch {}
      try { source.stop(); } catch {}
      try { source.disconnect(); } catch {}
    });
    activeSourcesRef.current = [];
    nextPlayTimeRef.current = 0;
    setVoiceActivity({ state: 'listening', label: 'Listening...' });
    setVoiceStatus('Listening...');
    socketRef.current?.emit('voice_interrupt');
  };

  const handleSelectVoiceMode = (nextMode: CognitiveMode) => {
    setCognitiveMode(nextMode);
    if (isVoiceActiveRef.current) {
      socketRef.current?.emit('set_voice_mode', { cognitiveMode: nextMode });
    }
  };

  const handleSaveVoiceTranscriptToChat = (items: LiveVoiceTranscriptItem[]) => {
    if (!items || items.length === 0) return;
    const formatted = items
      .map((item) => `**${item.role === 'user' ? 'You' : 'Inans'}:** ${item.text.trim()}`)
      .join('\n\n');
    const summaryMessage: Message = {
      id: `voice-recap-${Date.now()}`,
      role: 'model',
      text: `**Live Voice Recap**\n\n${formatted}`,
      timestamp: new Date(),
      mood: 'calm',
    };
    setMessages((prev) => [...prev, summaryMessage]);
    setMode('private');
  };

  const startMicCapture = async (attemptId: number) => {
    try {
      // Stop background soundscapes & any stale mic stream before opening fresh capture
      soundscapeEngine.stop();
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      if (processorRef.current) {
        try { processorRef.current.onaudioprocess = null; } catch {}
        try { processorRef.current.disconnect(); } catch {}
        processorRef.current = null;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      if (voiceAttemptIdRef.current !== attemptId || !inputAudioContextRef.current || inputAudioContextRef.current.state === 'closed' || !isVoiceActiveRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }

      if (inputAudioContextRef.current.state === 'suspended') {
        await inputAudioContextRef.current.resume();
      }
      if (voiceAttemptIdRef.current !== attemptId) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }

      streamRef.current = stream;

      const source = inputAudioContextRef.current.createMediaStreamSource(stream);
      const analyser = inputAudioContextRef.current.createAnalyser();
      analyser.fftSize = 256;
      micAnalyserRef.current = analyser;

      // 2048 frames (~42ms at 48kHz, ~128ms at 16kHz) lowers input latency and prevents choppy bursts
      const processor = inputAudioContextRef.current.createScriptProcessor(2048, 1, 1);
      processorRef.current = processor;

      // Silent monitor sink so ScriptProcessorNode fires without looping mic audio to speakers
      const muteGain = inputAudioContextRef.current.createGain();
      muteGain.gain.value = 0;

      processor.onaudioprocess = (e) => {
        if (!isVoiceActiveRef.current || isMicMutedRef.current) {
          return;
        }

        const inputData = e.inputBuffer.getChannelData(0);

        // Gently ignore ultra-low background static while model is speaking so ambient room hum does not spuriously cut Inans off
        if (isPlayingRef.current) {
          let sumSq = 0;
          for (let i = 0; i < inputData.length; i += 4) {
            sumSq += inputData[i] * inputData[i];
          }
          const rms = Math.sqrt(sumSq / Math.max(1, Math.ceil(inputData.length / 4)));
          if (rms < 0.006) {
            return;
          }
        }

        const currentRate = inputAudioContextRef.current?.sampleRate || 16000;
        const resampledData = downsampleTo16k(inputData, currentRate);
        const base64Data = float32ToPcm16Base64(resampledData);
        socketRef.current?.emit("voice_audio_input", base64Data);
      };

      source.connect(analyser);
      source.connect(processor);
      processor.connect(muteGain);
      muteGain.connect(inputAudioContextRef.current.destination);
    } catch (err: any) {
      console.error("Mic capture error:", err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError' || err.message?.toLowerCase().includes('permission denied')) {
        setVoiceStatus('Microphone Permission Denied');
      } else {
        setVoiceStatus('Microphone Error: ' + (err.message || 'Unable to access microphone'));
      }
    }
  };

  const schedulePlayback = () => {
    const ctx = outputAudioContextRef.current;
    if (!ctx || ctx.state === 'closed' || audioQueueRef.current.length === 0) {
      return;
    }

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    if (!outputGainRef.current || !outputAnalyserRef.current) {
      const gain = ctx.createGain();
      gain.gain.value = 1.0;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      gain.connect(analyser);
      analyser.connect(ctx.destination);
      outputGainRef.current = gain;
      outputAnalyserRef.current = analyser;
    }

    // Coalesce all queued PCM chunks into one continuous AudioBuffer to eliminate per-chunk boundary breaks
    const chunks = audioQueueRef.current.splice(0, audioQueueRef.current.length);
    let totalSamples = 0;
    for (let i = 0; i < chunks.length; i++) {
      totalSamples += chunks[i].length;
    }
    if (totalSamples === 0) return;

    const audioBuffer = ctx.createBuffer(1, totalSamples, 24000);
    const channelData = audioBuffer.getChannelData(0);
    let offset = 0;
    for (let c = 0; c < chunks.length; c++) {
      const pcm = chunks[c];
      for (let i = 0; i < pcm.length; i++) {
        channelData[offset++] = pcm[i] / 32768.0;
      }
    }

    const now = ctx.currentTime;
    const isFreshOrUnderrun = nextPlayTimeRef.current <= now;
    let startTime = nextPlayTimeRef.current;

    if (isFreshOrUnderrun) {
      // Smooth tiny 2ms fade-in when starting from silence or recovering from jitter so there is zero click/pop
      const fadeSamples = Math.min(48, totalSamples);
      for (let i = 0; i < fadeSamples; i++) {
        channelData[i] *= i / fadeSamples;
      }
      startTime = now + (activeSourcesRef.current.length === 0 ? 0.06 : 0.025);
    }

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(outputGainRef.current);
    source.start(startTime);

    nextPlayTimeRef.current = startTime + audioBuffer.duration;
    isPlayingRef.current = true;
    setIsLiveSpeaking(true);
    setVoiceStatus('Speaking...');

    activeSourcesRef.current.push(source);

    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter(s => s !== source);
      if (activeSourcesRef.current.length === 0 && audioQueueRef.current.length === 0) {
        isPlayingRef.current = false;
        setIsLiveSpeaking(false);
        setVoiceVolume(0);
        setVoiceFrequencies([]);
        if (isVoiceActiveRef.current) {
          setVoiceStatus('Listening...');
        }
      }
    };
  };

  const stopVoiceSession = (preserveErrorString?: string, shouldSwitchMode: boolean = false) => {
    voiceAttemptIdRef.current++;
    if (liveVoiceSwitchTimerRef.current) {
      clearTimeout(liveVoiceSwitchTimerRef.current);
      liveVoiceSwitchTimerRef.current = null;
    }
    isVoiceActiveRef.current = false;
    setIsVoiceActive(false);
    setVoiceVolume(0);
    setVoiceFrequencies([]);
    setResonance(0);
    setVoiceStatus(preserveErrorString || '');
    setVoiceActivity(null);

    socketRef.current?.emit("stop_voice");
    if (socketRef.current) {
      socketRef.current.off('voice_connected');
      socketRef.current.off('voice_audio');
      socketRef.current.off('voice_interrupted');
      socketRef.current.off('voice_transcript');
      socketRef.current.off('voice_activity');
      socketRef.current.off('voice_mode_updated');
      socketRef.current.off('voice_language_updated');
      socketRef.current.off('voice_disconnected');
      socketRef.current.off('voice_error');
    }

    cleanupVoiceAudioHardware();

    if (outputGainRef.current) {
      try { outputGainRef.current.disconnect(); } catch {}
      outputGainRef.current = null;
    }
    if (outputAnalyserRef.current) {
      try { outputAnalyserRef.current.disconnect(); } catch {}
      outputAnalyserRef.current = null;
    }

    if (inputAudioContextRef.current) {
      try { inputAudioContextRef.current.close(); } catch (e) {}
      inputAudioContextRef.current = null;
    }

    if (outputAudioContextRef.current) {
      try { outputAudioContextRef.current.close(); } catch (e) {}
      outputAudioContextRef.current = null;
    }

    if (shouldSwitchMode) {
      setMode('private');
    }
  };

  // Vocal acoustic spectrum simulation when inans speaks via TTS
  useEffect(() => {
    if (!isSpeaking) {
      if (!isVoiceActive && !isPlayingRef.current) {
        setVoiceVolume(0);
        setVoiceFrequencies([]);
      }
      return;
    }

    let animId: number;
    const start = Date.now();

    const simulateSpeechAudio = () => {
      const elapsed = (Date.now() - start) / 1000;
      // Synthesize realistic speech prosody (syllabic transients, vowel formants, phrase pauses)
      const syllableOsc = Math.sin(elapsed * 9.5) * 0.35 + Math.sin(elapsed * 16.5) * 0.25;
      const breathingOsc = Math.sin(elapsed * 3.8) * 0.25;
      const cadence = Math.max(0, (syllableOsc + breathingOsc + 0.85) * 0.55);
      const pauseGate = Math.sin(elapsed * 2.1) > -0.35 ? 1 : 0.12;
      const currentVol = Math.max(0.12, Math.min(0.95, cadence * pauseGate));

      setVoiceVolume(currentVol);

      // Acoustic frequency band simulation with vocal tract resonances
      const simulatedBins: number[] = [];
      for (let i = 0; i < 16; i++) {
        const formantPeak = Math.sin(elapsed * 11 + i * 0.72) * 0.3 + 0.7;
        const rollOff = Math.max(0.2, 1 - (i / 18));
        simulatedBins.push(Math.max(0, Math.min(1, currentVol * formantPeak * rollOff)));
      }
      setVoiceFrequencies(simulatedBins);

      animId = requestAnimationFrame(simulateSpeechAudio);
    };

    animId = requestAnimationFrame(simulateSpeechAudio);
    return () => cancelAnimationFrame(animId);
  }, [isSpeaking, isVoiceActive]);

  const handleRemixImage = (_imageUrl: string, prompt?: string) => {
    const cleanedSubject = (prompt || '')
      .replace(/\[MOOD:\s*[^\]]+\]/gi, '')
      .replace(/\*Tell me if you'd like[\s\S]*?\*/gi, '')
      .replace(/\*Origin:[\s\S]*?\*/gi, '')
      .replace(/\*Both files are delivered[\s\S]*?\*/gi, '')
      .replace(/\*Remember:[\s\S]*?\*/gi, '')
      .replace(/^###\s*(?:Generated by Inans:|Retrieved Real Photograph:)?\s*/gm, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 175);
    const refinePrompt = cleanedSubject
      ? `Generate an accurate image of: ${cleanedSubject}`
      : 'Generate an accurate image of: ';
    setInput(refinePrompt);
    chatInputRef.current?.focus();
  };

  const ensureTtsStreamAudioContext = (): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      if (!ttsStreamCtxRef.current || ttsStreamCtxRef.current.state === 'closed') {
        try {
          ttsStreamCtxRef.current = new AudioCtx({ sampleRate: 24000 });
        } catch {
          ttsStreamCtxRef.current = new AudioCtx();
        }
        ttsStreamGainRef.current = null;
      }
      const ctx = ttsStreamCtxRef.current;
      if (!ttsStreamGainRef.current) {
        const gain = ctx.createGain();
        gain.gain.value = 1.0;
        gain.connect(ctx.destination);
        ttsStreamGainRef.current = gain;
      }
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  };

  const unlockAudioPlayer = () => {
    if (typeof window === 'undefined') return;
    ensureTtsStreamAudioContext();
    if (audioUnlockedRef.current) return;
    try {
      const silentWav = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      const a = new Audio(silentWav);
      a.volume = 0;
      const p = a.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          audioUnlockedRef.current = true;
          try { a.pause(); } catch {}
        }).catch(() => {});
      }
    } catch {}
  };

  const handleClientAppAction = (evt: {
    kind:
      | 'phone_action'
      | 'inans_app'
      | 'workspace_pending_confirm'
      | 'personal_context'
      | 'automation'
      | 'plugin_integration'
      | 'workspace_file_write'
      | 'computer_use';
    payload: any;
  }) => {
    if (!evt || !evt.payload) return;
    if (evt.kind === 'workspace_pending_confirm') {
      setPendingWorkspaceConfirm(evt.payload as WorkspacePendingConfirmation);
      return;
    }
    if (evt.kind === 'personal_context') {
      const pc = evt.payload;
      const taughtText = String(pc.note || pc.memoryText || '').trim();
      if (pc.action === 'save_memory' && taughtText) {
        const rawCat = String(pc.category || '').toLowerCase().trim();
        const resolvedCategory: 'fact' | 'instruction' | 'wisdom' =
          rawCat === 'instruction' || rawCat === 'fact' || rawCat === 'wisdom'
            ? rawCat
            : /\b(always|never|rule|prefer|from now on|when i ask|format|style|respond|explain|verify|don't|do not)\b/i.test(taughtText)
              ? 'instruction'
              : 'fact';
        const nowIso = new Date().toISOString();
        const newMem: ImplantedMemory = {
          id: `mem-ctx-${Date.now()}`,
          text: taughtText,
          sourceRole: 'user',
          category: resolvedCategory,
          createdAt: nowIso,
          pinned: true,
        };
        saveImplantedMemory(newMem);
        setImplantedMemories(loadImplantedMemories());

        const knowledgeTitle = pc.title
          ? String(pc.title).trim()
          : resolvedCategory === 'instruction'
            ? `Trained Rule: ${taughtText.slice(0, 42)}${taughtText.length > 42 ? '...' : ''}`
            : resolvedCategory === 'wisdom'
              ? `Learned Principle: ${taughtText.slice(0, 42)}${taughtText.length > 42 ? '...' : ''}`
              : `Personal Fact: ${taughtText.slice(0, 42)}${taughtText.length > 42 ? '...' : ''}`;

        void saveKnowledgeMemoryDB({
          id: `km-chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: knowledgeTitle,
          content: taughtText,
          category: resolvedCategory,
          tags: ['taught-in-chat', resolvedCategory],
          pinned: true,
          createdAt: nowIso,
          updatedAt: nowIso,
          sessionId: currentSessionId,
        }).then(() => refreshKnowledgeNotes());

        if (cloudUserRef.current) {
          syncMemoryToCloud(cloudUserRef.current.uid, newMem).catch(() => {});
        }
        setShareToast(
          resolvedCategory === 'instruction'
            ? '🎓 Inans learned & pinned your rule'
            : '🧠 Saved to Inans memory'
        );
        setTimeout(() => setShareToast(null), 3500);
      } else if (pc.action === 'update_profile') {
        const updates =
          (pc.profileUpdates && typeof pc.profileUpdates === 'object')
            ? pc.profileUpdates
            : (pc.profileField && pc.profileValue !== undefined)
              ? { [String(pc.profileField).trim()]: String(pc.profileValue).trim() }
              : null;
        if (updates) {
          handleUpdateUserProfile({ ...userProfileRef.current, ...updates });
          setShareToast(`✨ Updated your profile context`);
          setTimeout(() => setShareToast(null), 3500);
        }
      }
      return;
    }
    if (evt.kind === 'automation') {
      const { operation, rule, id, enabled } = evt.payload;
      if (operation === 'create' && rule) {
        const next = saveAutomations([rule as AutomationRule, ...automationsRef.current]);
        automationsRef.current = next;
        setAutomations(next);
        setShareToast(`⚡ Automation created: ${rule.name}`);
        setTimeout(() => setShareToast(null), 3500);
      } else if (operation === 'toggle' && id) {
        const next = saveAutomations(
          automationsRef.current.map((r) =>
            r.id === id ? { ...r, enabled: typeof enabled === 'boolean' ? enabled : !r.enabled } : r
          )
        );
        automationsRef.current = next;
        setAutomations(next);
      } else if (operation === 'delete' && id) {
        const next = saveAutomations(automationsRef.current.filter((r) => r.id !== id));
        automationsRef.current = next;
        setAutomations(next);
      } else if (operation === 'run_now' && id) {
        const found = automationsRef.current.find((r) => r.id === id);
        if (found) executeAutomationRule(found);
      }
      return;
    }
    if (evt.kind === 'plugin_integration') {
      const { operation, plugin, pluginNameOrId } = evt.payload;
      if (operation === 'register' && plugin) {
        const next = savePlugins([plugin as PluginIntegration, ...pluginsRef.current]);
        pluginsRef.current = next;
        setPlugins(next);
        setShareToast(`🔌 Registered plugin: ${plugin.name}`);
        setTimeout(() => setShareToast(null), 3500);
      } else if (operation === 'toggle' && pluginNameOrId) {
        const q = String(pluginNameOrId).toLowerCase();
        const next = savePlugins(
          pluginsRef.current.map((p) =>
            p.id.toLowerCase() === q || p.name.toLowerCase().includes(q) ? { ...p, enabled: !p.enabled } : p
          )
        );
        pluginsRef.current = next;
        setPlugins(next);
      }
      return;
    }
    if (evt.kind === 'workspace_file_write' && evt.payload) {
      const fileEntry = evt.payload as WorkspaceFileEntry;
      const updatedWsFiles = upsertWorkspaceFile(fileEntry);
      workspaceFilesRef.current = updatedWsFiles;
      setWorkspaceFiles(updatedWsFiles);
      if (fileEntry.name) {
        setShareToast(`📄 Saved file: ${fileEntry.name}`);
        setTimeout(() => setShareToast(null), 3200);
      }
      return;
    }
    if (evt.kind === 'computer_use') {
      const cu = evt.payload;
      if (cu.actionType === 'navigate_app' && cu.appPanel) {
        const p = String(cu.appPanel).toLowerCase().trim();
        if (p === 'knowledge') setIsKnowledgeEngineOpen(true);
        else if (p === 'studio3d' || p === '3d') setShowThreeStudioModal(true);
        else if (p === 'focus' || p === 'flashcards') setShowFocusStudioModal(true);
        else if (p === 'settings' || p === 'profile') setShowSettingsModal(true);
        else if (p === 'journal') setShowJournalModal(true);
        else if (p === 'history') setIsChatHistoryOpen(true);
        else if (p === 'carelist' || p === 'todos') setShowTodos(true);
        else if (p === 'memories') setIsMemoryModalOpen(true);
      }
      return;
    }
    if (evt.kind === 'phone_action') {
      const act = evt.payload as PhoneActionPayload;
      if (act.actionType === 'reminder') {
        scheduleDeviceReminder(act.title || act.messageOrBody || 'Reminder', act.delayMinutes, act.startTimeIso, (fired) => {
          setShareToast(`⏰ Reminder: ${fired.title}`);
          setTimeout(() => setShareToast(null), 6000);
        });
        setShareToast(`⏰ Reminder set: ${act.title}`);
        setTimeout(() => setShareToast(null), 3500);
      } else if (act.actionType === 'copy' && act.messageOrBody && navigator.clipboard) {
        navigator.clipboard.writeText(act.messageOrBody).then(() => {
          setShareToast('📋 Copied to clipboard');
          setTimeout(() => setShareToast(null), 2500);
        }).catch(() => {});
      }
    } else if (evt.kind === 'inans_app') {
      const op = evt.payload as InansAppActionPayload;
      if (op.operation === 'add_todo' && op.value) {
        const newTodo: Todo = {
          id: `todo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          text: op.value.trim(),
          completed: false,
          createdAt: new Date()
        };
        setTodos(prev => [newTodo, ...prev]);
        if (cloudUserRef.current) {
          syncTodoToCloud(cloudUserRef.current.uid, newTodo).catch(() => {});
        }
        setShareToast(`✅ Added to To-Do list: ${op.value}`);
        setTimeout(() => setShareToast(null), 3500);
      } else if (op.operation === 'complete_todo' && op.value) {
        const q = op.value.toLowerCase();
        const changedTodos: Todo[] = [];
        const nextTodos = todosRef.current.map(t => {
          if (t.text.toLowerCase().includes(q)) {
            const updated = { ...t, completed: true };
            changedTodos.push(updated);
            return updated;
          }
          return t;
        });
        todosRef.current = nextTodos;
        setTodos(nextTodos);
        if (cloudUserRef.current) {
          for (const ct of changedTodos) {
            syncTodoToCloud(cloudUserRef.current.uid, ct).catch(() => {});
          }
        }
        setShareToast(`☑️ Marked task done`);
        setTimeout(() => setShareToast(null), 3000);
      } else if (op.operation === 'save_memory' && op.value) {
        const taughtVal = op.value.trim();
        const inferredCat: 'fact' | 'instruction' | 'wisdom' = /\b(always|never|rule|prefer|from now on|when i ask|format|style|respond|explain|verify|don't|do not)\b/i.test(taughtVal)
          ? 'instruction'
          : 'fact';
        const nowIso = new Date().toISOString();
        const newMem: ImplantedMemory = {
          id: `mem-phone-${Date.now()}`,
          text: taughtVal,
          sourceRole: 'user',
          category: inferredCat,
          createdAt: nowIso,
          pinned: true
        };
        saveImplantedMemory(newMem);
        setImplantedMemories(loadImplantedMemories());
        void saveKnowledgeMemoryDB({
          id: `km-voice-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: inferredCat === 'instruction' ? `Rule: ${taughtVal.slice(0, 40)}` : `Note: ${taughtVal.slice(0, 40)}`,
          content: taughtVal,
          category: inferredCat,
          tags: ['taught', inferredCat],
          pinned: true,
          createdAt: nowIso,
          updatedAt: nowIso,
          sessionId: currentSessionId,
        }).then(() => refreshKnowledgeNotes());
        if (cloudUserRef.current) {
          syncMemoryToCloud(cloudUserRef.current.uid, newMem).catch(() => {});
        }
        setShareToast(inferredCat === 'instruction' ? `🎓 Trained rule: ${taughtVal.slice(0, 40)}` : `🧠 Saved memory: ${taughtVal.slice(0, 40)}`);
        setTimeout(() => setShareToast(null), 3500);
      } else if (op.operation === 'switch_mode') {
        const candidate = op.value.toLowerCase().trim() as CognitiveMode;
        if (['companion', 'reasoning', 'coder', 'creative', 'planner'].includes(candidate)) {
          setCognitiveMode(candidate);
          try { localStorage.setItem('inans_cognitive_mode', candidate); } catch {}
          syncProfileStateToCloud({ cognitiveMode: candidate });
          setShareToast(`✨ Switched mode to ${candidate}`);
          setTimeout(() => setShareToast(null), 3000);
        }
      } else if (op.operation === 'list_todos') {
        setShowTodos(true);
      } else if (op.operation === 'open_panel') {
        const panel = op.value.toLowerCase().trim();
        if (panel === 'todos' || panel === 'todo') setShowTodos(true);
        else if (panel === 'breathing') setShowBreathing(true);
        else if (panel === 'ambient') setShowAudioSanctuary(true);
        else if (panel === 'memories') setIsMemoryModalOpen(true);
        else if (panel === 'knowledge') setIsKnowledgeEngineOpen(true);
        else if (panel === 'history') setIsChatHistoryOpen(true);
        else if (panel === 'profile' || panel === 'settings') setShowSettingsModal(true);
        else if (panel === 'voice') setMode('voice');
        else if (panel === '3d_studio') setShowThreeStudioModal(true);
        else if (panel === 'focus_studio' || panel === 'focus' || panel === 'flashcards') setShowFocusStudioModal(true);
      } else if (op.operation === 'set_voice' && op.value) {
        applyVoicePersonaChange(op.value, { restartLiveIfActive: true, delayLiveMs: 1400 });
      } else if (op.operation === 'set_voice_style' && op.value) {
        const nextStyle = op.value.trim();
        if (/\b(charon|fenrir|zephyr|puck|ursa|kore|deep\s*(?:male|masculine)|male\s*voice|female\s*voice)\b/i.test(nextStyle)) {
          applyVoicePersonaChange(nextStyle, { restartLiveIfActive: true, delayLiveMs: 1400 });
        } else {
          const isCalm = /\b(calm|sooth|soft|gentle|peace|quiet|relax)\b/i.test(nextStyle);
          handleChangeVoiceCommunicationStyle(nextStyle, isCalm ? Math.min(voiceSpeedRef.current, 0.9) : undefined);
        }
      }
    }
  };

  const handleSendMessage = async (
    e?: React.FormEvent, 
    customText?: string,
    options?: {
      isImageRequest?: boolean;
      aspectRatio?: string;
      visualFeedback?: VisualFeedbackPayload;
      visualFeedbackRequestId?: string;
    }
  ) => {
    e?.preventDefault();
    unlockAudioPlayer();
    const currentAttachments = [...pendingAttachments];
    const messageText = customText || input;
    if (!messageText.trim() && currentAttachments.length === 0) return;

    // Never block the user if a previous turn is still busy or stalled: cleanly cancel it before sending the new message
    if (isLoading || isLoadingRef.current) {
      cancelActiveStreamRef.current?.();
    }

    // Explicit 3D Studio Launch (exclude 2D image/cartoon/Pixar-style art prompts containing "3d")
    const lowerMsg = messageText.toLowerCase();
    const is2DImageStyleMention = /\b(pixar|cartoon|anime|image|picture|photo|photograph|poster|illustration|wallpaper|avatar|logo|painting|drawing)\b/i.test(lowerMsg);
    const is3DExplicit =
      !is2DImageStyleMention &&
      /\b(open 3d studio|launch 3d studio|3d studio|three\.?js|interactive 3d|exploded view|pbr viewer|tourbillon|quantum core|astrolabe|dna helix|nanobot)\b/i.test(lowerMsg);
    if (!options?.isImageRequest && !options?.visualFeedback && is3DExplicit) {
      if (lowerMsg.includes('tourbillon') || lowerMsg.includes('chronometer') || lowerMsg.includes('horology') || lowerMsg.includes('watch')) {
        setThreeStudioInitialModel('tourbillon');
      } else if (lowerMsg.includes('drone') || lowerMsg.includes('biomechanic') || lowerMsg.includes('cybernetic')) {
        setThreeStudioInitialModel('drone');
      } else if (lowerMsg.includes('pavilion') || lowerMsg.includes('architect')) {
        setThreeStudioInitialModel('pavilion');
      } else if (lowerMsg.includes('helios') || lowerMsg.includes('solar') || lowerMsg.includes('astrolabe')) {
        setThreeStudioInitialModel('helios');
      } else if (lowerMsg.includes('dna') || lowerMsg.includes('nanobot') || lowerMsg.includes('helix')) {
        setThreeStudioInitialModel('dna_helix');
      } else {
        setThreeStudioInitialModel('quantum_core');
      }
      setShowThreeStudioModal(true);
    }

    // Explicit UI modal triggers (require clear launch/open/show/play phrasing so normal chat topics never pop modals accidentally)
    if (/\b(open sound sanctuary|play rain sound|play ambient sound|start binaural|432hz sanctuary|open soundscape)\b/i.test(lowerMsg)) {
      setShowAudioSanctuary(true);
    }
    if (/\b(open journal|open empathy sanctuary|start daily reflection|open my journal)\b/i.test(lowerMsg)) {
      setShowJournalModal(true);
    }
    if (/\b(open focus studio|start focus timer|start pomodoro|open study studio|open flashcard studio)\b/i.test(lowerMsg)) {
      setShowFocusStudioModal(true);
    }
    if (/\b(3d intro|play intro|animated intro|replay entrance|open splash screen)\b/i.test(lowerMsg)) {
      setIsReplayingSplash(true);
      setShowSplashScreen(true);
    }
    if (/\b(start box breathing|breathe with me|open guided breathing|open breathing exercise)\b/i.test(lowerMsg)) {
      setShowBreathing(true);
    }
    if (/\b(open care list|show my todos|open my todos|open task list)\b/i.test(lowerMsg)) {
      setShowTodos(true);
    }
    if (/\b(open memory vault|open knowledge engine|show implanted memories|open memories)\b/i.test(lowerMsg)) {
      setIsMemoryModalOpen(true);
    }
    if (/\b(admin overseer|creator dashboard|open admin|show admin|open admin panel)\b/i.test(lowerMsg)) {
      setShowOverseer(true);
    }
    if (/\b(open daily affirmations|open affirmation modal|show daily affirmations)\b/i.test(lowerMsg)) {
      setShowAffirmations(true);
    }
    if (/\b(show my journey|open my journey|open growth milestones)\b/i.test(lowerMsg)) {
      setShowJourney(true);
    }

    const isImageReq = Boolean(options?.isImageRequest);

    if (mode === 'live') {
      socketRef.current?.emit('send_message', {
        room: 'healing_circle',
        text: messageText,
        userName: userName,
        userId: socketRef.current?.id
      });
      setInput('');
      return;
    }

    // If offline, provide an instant helpful offline response while keeping history intact
    if (!navigator.onLine || isOffline) {
      const userMessage: Message = {
        id: `user-${Date.now()}-${Math.random()}`,
        role: 'user',
        text: messageText || (currentAttachments.length > 0 ? `[Uploaded ${currentAttachments.length} attachment(s)]` : ''),
        attachments: currentAttachments.length > 0 ? currentAttachments : undefined,
        timestamp: new Date(),
      };
      if (window.navigator.vibrate) window.navigator.vibrate(50);
      setMessages((prev) => [...prev, userMessage]);
      if (!customText) setInput('');
      setPendingAttachments([]);

      setTimeout(() => {
        const offlineModelMessage: Message = {
          id: `model-offline-${Date.now()}-${Math.random()}`,
          role: 'model',
          text: "📡 **Offline Review Mode**\n\nYou are currently disconnected from the internet. You can still read, search, and review all your previous conversation messages.\n\nOnce you're back online, inans will be ready to continue our conversation seamlessly!",
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, offlineModelMessage]);
      }, 400);
      return;
    }

    const userMessageId = `user-${Date.now()}-${Math.random()}`;
    const initialAttachments: FileAttachment[] = currentAttachments.map(att => ({
      ...att,
      status: 'uploading' as const
    }));

    // Cache temporary attachments into IndexedDB storage
    if (initialAttachments.length > 0) {
      initialAttachments.forEach(att => {
        cacheTemporaryAttachment(att.id, att).catch(() => {});
      });
    }

    const userMessage: Message = {
      id: userMessageId,
      role: 'user',
      text: messageText || (initialAttachments.length > 0 ? `[Uploaded ${initialAttachments.length} attachment(s): ${initialAttachments.map(a => a.name).join(', ')}]` : ''),
      attachments: initialAttachments.length > 0 ? initialAttachments : undefined,
      ...(options?.visualFeedback ? { visualFeedback: options.visualFeedback } : {}),
      hasUploadError: false,
      timestamp: new Date(),
    };

    // Haptic feedback on send
    if (window.navigator.vibrate) window.navigator.vibrate(50);

    const baseMessages = messagesRef.current;
    const withUserMessage = [...baseMessages, userMessage];
    messagesRef.current = withUserMessage;
    setMessages(withUserMessage);
    persistCurrentSessionToHistory(withUserMessage, currentSessionIdRef.current);

    if (!customText) setInput('');
    setPendingAttachments([]);
    isLoadingRef.current = true;
    setIsLoading(true);
    isNearBottomRef.current = true;
    setShowScrollToBottom(false);

    const modelMessageId = `model-${Date.now()}-${Math.random()}`;
    const modelMessage: Message = {
      id: modelMessageId,
      role: 'model',
      text: '',
      timestamp: new Date(),
    };
    const withModelPlaceholder = [...withUserMessage, modelMessage];
    messagesRef.current = withModelPlaceholder;
    setMessages(withModelPlaceholder);

    const effectiveText = messageText.trim() || (currentAttachments.length > 0 ? `Analyze the attached file(s): ${currentAttachments.map(a => a.name).join(', ')}` : '');

    // Pre-apply obvious voice calming or style requests immediately before Private Chat streams
    const lowerEffective = effectiveText.toLowerCase();
    if (/\b(calm(?:\s+down)?\s+your\s+voice|speak\s+(?:calm(?:ly)?|soft(?:ly)?|gentl[ey]|slow(?:ly)?|soothingly)|soften\s+your\s+voice|lower\s+your\s+voice|talk\s+(?:calmly|softly|gently)|soothe\s+me|use\s+a\s+calm(?:ing|er)?\s+voice)\b/i.test(lowerEffective)) {
      voiceCommunicationStyleRef.current = 'calm';
      setVoiceCommunicationStyle('calm');
      try { localStorage.setItem('inans_voice_comm_style', 'calm'); } catch {}
      const calmSpeed = Math.min(voiceSpeedRef.current, 0.9);
      voiceSpeedRef.current = calmSpeed;
      setVoiceSpeed(calmSpeed);
      try { localStorage.setItem('inans_voice_speed', String(calmSpeed)); } catch {}
    } else if (/\b(reset\s+(?:your\s+)?voice(?:\s+style)?|speak\s+normally\s+again|auto\s+voice\s+mood)\b/i.test(lowerEffective)) {
      voiceCommunicationStyleRef.current = 'auto';
      setVoiceCommunicationStyle('auto');
      try { localStorage.setItem('inans_voice_comm_style', 'auto'); } catch {}
    }

    await streamPrivateReply({
      userMessageId,
      modelMessageId,
      effectiveText,
      historyMessages: baseMessages,
      attachmentsToSend: currentAttachments,
      isImageReq: isImageReq || undefined,
      aspectRatio: options?.aspectRatio,
      visualFeedback: options?.visualFeedback,
      visualFeedbackRequestId: options?.visualFeedbackRequestId,
    });
  };

  const streamPrivateReply = async ({
    userMessageId,
    modelMessageId,
    effectiveText,
    historyMessages,
    attachmentsToSend,
    isImageReq,
    aspectRatio,
    visualFeedback,
    visualFeedbackRequestId,
  }: {
    userMessageId: string;
    modelMessageId: string;
    effectiveText: string;
    historyMessages: Message[];
    attachmentsToSend: FileAttachment[];
    isImageReq?: boolean;
    aspectRatio?: string;
    visualFeedback?: VisualFeedbackPayload;
    visualFeedbackRequestId?: string;
  }) => {
    let cleanupAttachedStream: (() => void) | null = null;
    try {
      let fullText = '';
      const requestId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      activeRequestIdRef.current = requestId;

      if (!socketRef.current) {
        socketRef.current = io(SOCKET_CLIENT_OPTIONS);
      } else if (!socketRef.current.connected) {
        socketRef.current.connect();
      }

      if (socketRef.current) {
        const sock = socketRef.current;
        let settled = false;
        let fallbackStarted = false;
        let fallbackAbort: AbortController | null = null;
        let watchdogTimer: ReturnType<typeof setTimeout> | null = null;
        let firstResponseTimer: ReturnType<typeof setTimeout> | null = null;
        let connectErrorCount = 0;

        const clearFirstResponseTimer = () => {
          if (firstResponseTimer) {
            clearTimeout(firstResponseTimer);
            firstResponseTimer = null;
          }
        };

        const buildSlimHistory = () =>
          historyMessages
            .filter(m => !m.id.startsWith('model-error-'))
            .slice(-18)
            .map(m => ({
              role: m.role,
              text: (m.text || '').slice(0, 6000),
              ...(m.generatedImages && m.generatedImages.length > 0 ? { generatedImages: ['cached'] } : {})
            }));

        const detachStreamListeners = () => {
          clearFirstResponseTimer();
          if (watchdogTimer) {
            clearTimeout(watchdogTimer);
            watchdogTimer = null;
          }
          sock.off("private_message_chunk");
          sock.off("private_message_error");
          sock.off("tool_start");
          sock.off("tool_result");
          sock.off("visual_feedback_status");
          sock.off("connect_error", onConnectError);
          if (!isVoiceActiveRef.current) {
            sock.off("client_app_action");
          }
          if (activeRequestIdRef.current === requestId) {
            cancelActiveStreamRef.current = null;
          }
        };
        cleanupAttachedStream = detachStreamListeners;

        const cancelStreamCleanly = () => {
          if (settled) return;
          settled = true;
          isLoadingRef.current = false;
          setIsLoading(false);
          if (fallbackAbort) {
            try { fallbackAbort.abort(); } catch {}
            fallbackAbort = null;
          }
          detachStreamListeners();
          try {
            sock.emit("cancel_private_message", { requestId });
          } catch {}

          const nextList = messagesRef.current
            .map(msg => {
              if (msg.id === userMessageId) {
                return { ...msg, isRetrying: false };
              }
              if (msg.id === modelMessageId) {
                if (msg.text && msg.text.trim().length > 0) {
                  return { ...msg, isGeneratingImage: false };
                }
                return null;
              }
              return msg;
            })
            .filter(Boolean) as Message[];
          messagesRef.current = nextList;
          setMessages(nextList);
          persistCurrentSessionToHistory(nextList, currentSessionIdRef.current);
        };

        cancelActiveStreamRef.current = cancelStreamCleanly;

        const failStreamGracefully = (errMsg: string) => {
          if (settled) return;
          settled = true;
          isLoadingRef.current = false;
          setIsLoading(false);
          detachStreamListeners();

          if (visualFeedback?.sourceImageUrl) {
            const targetUrl = visualFeedback.sourceImageUrl;
            setVisualFeedbackStatuses((prev) => ({
              ...prev,
              [targetUrl]: {
                requestId: prev[targetUrl]?.requestId || visualFeedbackRequestId || '',
                sourceImageUrl: targetUrl,
                phase: 'failed',
                statusText: errMsg ? `Visual correction failed: ${errMsg.slice(0, 100)}` : 'Visual correction failed — please try again',
                updatedAt: Date.now(),
                promptSummary: prev[targetUrl]?.promptSummary,
              }
            }));
          }

          let displayMessage = "I hit a little bump in our connection. I'm still here with you. 🌿";
          if (errMsg && (errMsg.includes("Daily Free Tier Limit") || /per day|generaterequestsperday/i.test(errMsg))) {
            displayMessage = "⏳ **Free Tier Daily Quota Reached**\n\nThe daily free-tier request limit for this Gemini model has been exhausted. To continue with higher limits right away, open **Settings > Secrets** and select a billing-enabled API key.";
          } else if (errMsg && (errMsg.includes("RESOURCE_EXHAUSTED") || errMsg.includes("quota") || errMsg.includes("429"))) {
            displayMessage = "⏳ **Rate Limit / Quota Reached**\n\nThe Gemini API has reached its temporary rate limit. Rate limits usually reset within 30–60 seconds; you can wait a moment and try again, or open **Settings > Secrets** to select a billing-enabled API key for higher quota.";
          } else if (errMsg && (errMsg.includes("503") || errMsg.includes("UNAVAILABLE") || errMsg.includes("high demand") || errMsg.includes("overloaded"))) {
            displayMessage = "🌿 **Temporary Traffic Spike**\n\nThe AI servers are experiencing a brief moment of high demand. Please try sending your message again in a few seconds.";
          } else if (errMsg && (errMsg.includes("API_KEY_INVALID") || errMsg.includes("API key not valid"))) {
            displayMessage = "⚠️ **Gemini API Key Issue**\n\nThe API key is currently invalid or has expired. Please open **Settings > Secrets** to configure a valid **GEMINI_API_KEY**.";
          } else if (errMsg && errMsg.includes("GEMINI_API_KEY is not configured")) {
            displayMessage = "⚠️ **Missing API Key**\n\nNo Gemini API key was found on the server. Please open **Settings > Secrets** and configure a valid **GEMINI_API_KEY**.";
          } else if (errMsg && errMsg.includes("INVALID_ARGUMENT")) {
            displayMessage = "I needed to re-sync that turn cleanly. Please send your message once more and I'll jump right back in! 🌿";
          } else if (errMsg && /xhr poll error|websocket error|network error|failed to fetch|cross-origin socket|unable to reach/i.test(errMsg)) {
            displayMessage = "I couldn't reach the live server right now. Check your connection (or reload the page if the app was just updated) and try sending again.";
          } else if (errMsg) {
            displayMessage = `I encountered a momentary issue processing that request (${errMsg}). Please try again in just a moment! 🌿`;
          }

          const errorReplacement: Message = {
            id: `model-error-${Date.now()}-${Math.random()}`,
            role: 'model',
            text: displayMessage,
            timestamp: new Date(),
          };

          let replacedSlot = false;
          const nextList = messagesRef.current.map(msg => {
            if (msg.id === userMessageId) {
              if (msg.attachments && msg.attachments.length > 0) {
                return {
                  ...msg,
                  hasUploadError: true,
                  isRetrying: false,
                  attachments: msg.attachments.map(att => ({ ...att, status: 'error' as const, errorMessage: errMsg }))
                };
              }
              return { ...msg, isRetrying: false };
            }
            if (msg.id === modelMessageId) {
              replacedSlot = true;
              if (msg.text && msg.text.trim().length > 0) {
                return {
                  ...msg,
                  isGeneratingImage: false,
                  text: `${msg.text.trim()}\n\n*(Stream interrupted briefly — tap Try Again below if anything appears incomplete.)*`,
                };
              }
              return errorReplacement;
            }
            return msg;
          });

          const finalUpdated = replacedSlot ? nextList : [...nextList, errorReplacement];
          messagesRef.current = finalUpdated;
          setMessages(finalUpdated);
          persistCurrentSessionToHistory(finalUpdated, currentSessionIdRef.current);
        };

        const armWatchdog = (timeoutMs = 75000) => {
          if (watchdogTimer) clearTimeout(watchdogTimer);
          watchdogTimer = setTimeout(() => {
            failStreamGracefully("Response timed out before completion. Please tap Try Again.");
          }, timeoutMs);
        };

        const tryHttpChatFallback = async (reason: string) => {
          if (settled || fallbackStarted || fullText.trim().length > 0) return;
          fallbackStarted = true;
          detachStreamListeners();
          const controller = new AbortController();
          fallbackAbort = controller;
          cancelActiveStreamRef.current = cancelStreamCleanly;

          try {
            const resp = await fetch('/api/private-chat', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              signal: controller.signal,
              body: JSON.stringify({
                messageText: effectiveText,
                history: buildSlimHistory(),
                systemInstruction: getSystemInstruction(
                  cognitiveMode,
                  userName,
                  effectiveText,
                  getImplantedMemoriesPromptContext('', userProfile),
                  userProfile
                ),
              }),
            });

            if (settled) return;
            const rawText = await resp.text();
            let parsed: { text?: string; error?: string } | null = null;
            try {
              parsed = JSON.parse(rawText);
            } catch {}

            if (!resp.ok || !parsed?.text) {
              failStreamGracefully(parsed?.error || reason || 'Unable to reach the server right now.');
              return;
            }

            settled = true;
            isLoadingRef.current = false;
            setIsLoading(false);
            if (activeRequestIdRef.current === requestId) {
              cancelActiveStreamRef.current = null;
            }

            const finalRaw = parsed.text;
            const finalMoodMatch = finalRaw.match(/\[MOOD:\s*([^\]]+)\]/i);
            const detectedMood = finalMoodMatch ? finalMoodMatch[1].trim().toLowerCase() : undefined;
            const finalDisplayText = finalRaw.replace(/\[MOOD:\s*[^\]]+\]/gi, '').trim();

            if (detectedMood) {
              setCurrentMood(detectedMood);
            }

            const updatedMessages = messagesRef.current.map(msg => {
              if (msg.id === userMessageId) {
                return {
                  ...msg,
                  hasUploadError: false,
                  isRetrying: false,
                  attachments: msg.attachments?.map(att => ({ ...att, status: 'uploaded' as const }))
                };
              }
              if (msg.id === modelMessageId) {
                return {
                  ...msg,
                  text: finalDisplayText || msg.text,
                  ...(detectedMood ? { mood: detectedMood } : {}),
                  isGeneratingImage: false,
                };
              }
              return msg;
            });
            messagesRef.current = updatedMessages;
            setMessages(updatedMessages);
            persistCurrentSessionToHistory(updatedMessages, currentSessionIdRef.current);

            if (finalDisplayText) {
              void speakMessage(finalDisplayText, modelMessageId, { mood: detectedMood });
            }

            if (detectedMood) {
              const updatedMoods = [...moodHistoryRef.current, { timestamp: new Date().toISOString(), mood: detectedMood }].slice(-55);
              moodHistoryRef.current = updatedMoods;
              setMoodHistory(updatedMoods);
              try { localStorage.setItem('inans_mood_history', JSON.stringify(updatedMoods)); } catch {}
              syncProfileStateToCloud({ moodHistory: updatedMoods });
            }
          } catch (fbErr: any) {
            if (settled || fbErr?.name === 'AbortError') return;
            failStreamGracefully(fbErr?.message || reason || 'Unable to reach the server right now.');
          } finally {
            if (fallbackAbort === controller) fallbackAbort = null;
          }
        };

        const onConnectError = (connErr: any) => {
          if (sock.connected || settled || fallbackStarted) return;
          connectErrorCount += 1;
          if (connectErrorCount >= 2) {
            void tryHttpChatFallback(connErr?.message || "Unable to reach the server connection.");
          }
        };

        detachStreamListeners();
        cancelActiveStreamRef.current = cancelStreamCleanly;
        armWatchdog(75000);
        if (!isImageReq && attachmentsToSend.length === 0 && !visualFeedback) {
          firstResponseTimer = setTimeout(() => {
            void tryHttpChatFallback("Live stream stalled before responding.");
          }, 16000);
        }
        sock.on("connect_error", onConnectError);

        sock.on("visual_feedback_status", (statusEvt: VisualFeedbackStatusState) => {
          armWatchdog(75000);
          const targetUrl = statusEvt?.sourceImageUrl || visualFeedback?.sourceImageUrl;
          if (!targetUrl) return;
          setVisualFeedbackStatuses((prev) => ({
            ...prev,
            [targetUrl]: {
              requestId: statusEvt.requestId || visualFeedbackRequestId || prev[targetUrl]?.requestId || '',
              sourceImageUrl: targetUrl,
              phase: statusEvt.phase,
              statusText: statusEvt.statusText,
              updatedAt: statusEvt.updatedAt || Date.now(),
              promptSummary: prev[targetUrl]?.promptSummary,
              resultImageUrl: statusEvt.resultImageUrl || prev[targetUrl]?.resultImageUrl,
            }
          }));
        });

        sock.on("client_app_action", handleClientAppAction);

        sock.on("tool_start", (toolData: { id: string; tool: any; label: string; queryOrInput?: string; requestId?: string }) => {
          if (settled || (toolData?.requestId && toolData.requestId !== requestId)) return;
          clearFirstResponseTimer();
          armWatchdog(90000);
          setMessages(prev => prev.map(msg => {
            if (msg.id === modelMessageId) {
              const existingTools = msg.toolsUsed || [];
              const newTool: ToolInvocation = {
                id: toolData.id,
                tool: toolData.tool,
                queryOrInput: toolData.queryOrInput || '',
                status: 'running',
                startedAt: Date.now()
              };
              return { ...msg, toolsUsed: [...existingTools, newTool] };
            }
            return msg;
          }));
        });

        sock.on("tool_result", (toolResult: ToolInvocation & { requestId?: string }) => {
          if (settled || (toolResult?.requestId && toolResult.requestId !== requestId)) return;
          clearFirstResponseTimer();
          armWatchdog(75000);
          appendFunctionCallLog({
            id: toolResult.id || `log-${Date.now()}`,
            functionName: toolResult.tool,
            toolType: toolResult.tool,
            queryOrInput: toolResult.queryOrInput || '',
            status: toolResult.status,
            timestamp: new Date().toISOString(),
            durationMs:
              toolResult.completedAt && toolResult.startedAt
                ? Math.max(0, toolResult.completedAt - toolResult.startedAt)
                : undefined,
            summary: toolResult.summary,
          });
          setMessages(prev => prev.map(msg => {
            if (msg.id === modelMessageId) {
              const existingTools = msg.toolsUsed || [];
              const updatedTools = existingTools.map(t => t.id === toolResult.id ? toolResult : t);
              if (!existingTools.some(t => t.id === toolResult.id)) {
                updatedTools.push(toolResult);
              }
              return { ...msg, toolsUsed: updatedTools };
            }
            return msg;
          }));
        });

        let streamedThoughts = '';
        sock.on("private_message_chunk", (chunk: { requestId?: string; heartbeat?: boolean; text?: string; thoughtDelta?: string; thoughts?: string; thoughtReset?: boolean; taskSteps?: TaskStep[]; isDone?: boolean; done?: boolean; toolsUsed?: ToolInvocation[]; citations?: any[]; generatedImages?: string[]; isGeneratingImage?: boolean; imagePrompt?: string; }) => {
          if (settled) return;
          if (chunk?.requestId && chunk.requestId !== requestId) return;
          clearFirstResponseTimer();
          armWatchdog(75000);
          if (chunk?.heartbeat) return;

          if (chunk.thoughtReset || chunk.thoughtDelta || (typeof chunk.thoughts === 'string' && !chunk.isDone && !chunk.done)) {
            if (chunk.thoughtReset) {
              streamedThoughts = typeof chunk.thoughts === 'string' ? chunk.thoughts : '';
            }
            if (chunk.thoughtDelta) {
              streamedThoughts += chunk.thoughtDelta;
            } else if (!chunk.thoughtReset && typeof chunk.thoughts === 'string' && chunk.thoughts.length >= streamedThoughts.length) {
              streamedThoughts = chunk.thoughts;
            }
            const nextThoughts = streamedThoughts;
            setMessages((prev) => {
              const next = prev.map(msg =>
                msg.id === modelMessageId ? { ...msg, thoughts: nextThoughts } : msg
              );
              messagesRef.current = next;
              return next;
            });
          }

          if (Array.isArray(chunk.taskSteps) && !chunk.isDone && !chunk.done) {
            const nextSteps = chunk.taskSteps;
            setMessages((prev) => {
              const next = prev.map(msg =>
                msg.id === modelMessageId ? { ...msg, taskSteps: nextSteps } : msg
              );
              messagesRef.current = next;
              return next;
            });
          }

          if (chunk.isGeneratingImage !== undefined) {
            setMessages((prev) =>
              prev.map(msg =>
                msg.id === modelMessageId
                  ? { ...msg, isGeneratingImage: chunk.isGeneratingImage, imagePrompt: chunk.imagePrompt || msg.imagePrompt }
                  : msg
              )
            );
          }

          if (chunk.generatedImages && Array.isArray(chunk.generatedImages) && chunk.generatedImages.length > 0) {
            setMessages((prev) =>
              prev.map(msg =>
                msg.id === modelMessageId
                  ? { ...msg, generatedImages: chunk.generatedImages, isGeneratingImage: false }
                  : msg
              )
            );
          }

          if (chunk.text) {
            fullText += chunk.text;
            
            const moodMatch = fullText.match(/\[MOOD:\s*(\w+)\]/i);
            if (moodMatch) {
              setCurrentMood(moodMatch[1].toLowerCase());
              if (window.navigator.vibrate) window.navigator.vibrate([100, 30, 100]);
            }

            const displayText = fullText.replace(/\[MOOD:[^\]]*\]?/gi, '').trim();

            setMessages((prev) => {
              const next = prev.map(msg =>
                msg.id === modelMessageId ? { ...msg, text: displayText } : msg
              );
              messagesRef.current = next;
              return next;
            });
          }

          if (chunk.isDone || chunk.done) {
            settled = true;
            isLoadingRef.current = false;
            setIsLoading(false);
            detachStreamListeners();

            if (visualFeedback?.sourceImageUrl) {
              const targetUrl = visualFeedback.sourceImageUrl;
              const hasUpdatedImages = Boolean(chunk.generatedImages && chunk.generatedImages.length > 0);
              setVisualFeedbackStatuses((prev) => {
                const existing = prev[targetUrl];
                if (existing && (existing.phase === 'completed' || existing.phase === 'failed')) {
                  return prev;
                }
                return {
                  ...prev,
                  [targetUrl]: {
                    requestId: existing?.requestId || visualFeedbackRequestId || '',
                    sourceImageUrl: targetUrl,
                    phase: hasUpdatedImages ? 'completed' : 'failed',
                    statusText: hasUpdatedImages
                      ? 'Correction complete — updated image delivered below'
                      : 'Visual correction finished without a new image',
                    updatedAt: Date.now(),
                    promptSummary: existing?.promptSummary,
                    resultImageUrl: hasUpdatedImages ? chunk.generatedImages?.[0] : undefined,
                  }
                };
              });
            }
            
            const finalMoodMatch = fullText.match(/\[MOOD:\s*([^\]]+)\]/i);
            const detectedMood = finalMoodMatch ? finalMoodMatch[1].trim().toLowerCase() : undefined;
            const finalDisplayText = fullText.replace(/\[MOOD:\s*[^\]]+\]/gi, '').trim();

            const updatedMessages = messagesRef.current.map(msg => {
              if (msg.id === userMessageId) {
                return {
                  ...msg,
                  hasUploadError: false,
                  isRetrying: false,
                  attachments: msg.attachments?.map(att => ({ ...att, status: 'uploaded' as const }))
                };
              }
              if (msg.id === modelMessageId) {
                const finalThoughts =
                  typeof chunk.thoughts === 'string' && chunk.thoughts.trim()
                    ? chunk.thoughts.trim()
                    : streamedThoughts.trim() || msg.thoughts;
                const finalTaskSteps =
                  Array.isArray(chunk.taskSteps) && chunk.taskSteps.length > 0
                    ? chunk.taskSteps
                    : msg.taskSteps;
                return { 
                  ...msg,
                  text: finalDisplayText || msg.text,
                  ...(detectedMood ? { mood: detectedMood } : {}),
                  ...(finalThoughts ? { thoughts: finalThoughts } : {}),
                  ...(finalTaskSteps ? { taskSteps: finalTaskSteps } : {}),
                  toolsUsed: chunk.toolsUsed && Array.isArray(chunk.toolsUsed) && chunk.toolsUsed.length > 0 ? chunk.toolsUsed : msg.toolsUsed,
                  citations: chunk.citations && Array.isArray(chunk.citations) && chunk.citations.length > 0 ? chunk.citations : msg.citations,
                  generatedImages: chunk.generatedImages && Array.isArray(chunk.generatedImages) && chunk.generatedImages.length > 0 ? chunk.generatedImages : msg.generatedImages,
                  isGeneratingImage: false
                };
              }
              return msg;
            });
            messagesRef.current = updatedMessages;
            setMessages(updatedMessages);
            persistCurrentSessionToHistory(updatedMessages, currentSessionIdRef.current);

            if (chunk.generatedImages && Array.isArray(chunk.generatedImages)) {
              chunk.generatedImages.forEach((imgUrl) => {
                cacheImageAsset(imgUrl, imgUrl, { messageId: modelMessageId }).catch(() => {});
              });
            }

            if (finalDisplayText) {
              void speakMessage(finalDisplayText, modelMessageId, { mood: detectedMood });
            }

            if (detectedMood) {
              const updatedMoods = [...moodHistoryRef.current, { timestamp: new Date().toISOString(), mood: detectedMood }].slice(-55);
              moodHistoryRef.current = updatedMoods;
              setMoodHistory(updatedMoods);
              try { localStorage.setItem('inans_mood_history', JSON.stringify(updatedMoods)); } catch {}
              syncProfileStateToCloud({ moodHistory: updatedMoods });
            }
            return;
          }
        });

        sock.on("private_message_error", (errPayload: string | { message?: string; requestId?: string }) => {
          if (typeof errPayload === 'object' && errPayload?.requestId && errPayload.requestId !== requestId) {
            return;
          }
          const msg = typeof errPayload === 'string' ? errPayload : (errPayload?.message || 'Unable to complete response');
          failStreamGracefully(msg);
        });

        const activeSid = currentSessionIdRef.current || currentSessionId;
        const cachedSessions = chatSessionsRef.current;
        const recallSnapshot = buildConversationRecallSnapshot(
          cachedSessions,
          activeSid,
          historyMessages,
          18,
          24
        );
        const recallDirectoryContext = buildCompactRecallDirectoryContext(recallSnapshot, effectiveText);
        const recentSessionTopics = recallSnapshot.savedSessions.slice(0, 10).map((s) => s.title);

        let combinedPersonalHistory = '';
        try {
          const memoryLookup = Promise.all([
            searchRelevantMemories(effectiveText, activeSid, 8, cachedSessions),
            getContinuityContextForPrompt(effectiveText, activeSid, cachedSessions)
          ]);
          const fastTimeout = new Promise<[null, null]>((resolve) => setTimeout(() => resolve([null, null]), 750));
          const [semanticResult, continuity] = await Promise.race([memoryLookup, fastTimeout]);

          combinedPersonalHistory = [
            semanticResult?.personalHistoryContext || '',
            continuity?.contextText || '',
            recallDirectoryContext || ''
          ].filter(Boolean).join('\n\n');
        } catch (ctxErr) {
          console.warn('[Personal History] Semantic memory retrieval warning:', ctxErr);
          combinedPersonalHistory = recallDirectoryContext || '';
        }

        if (!sock.connected) {
          await new Promise<void>((resolve) => {
            const onReady = () => {
              clearTimeout(connectWaitTimer);
              sock.off("connect", onReady);
              resolve();
            };
            const connectWaitTimer = setTimeout(() => {
              sock.off("connect", onReady);
              resolve();
            }, 3500);
            sock.on("connect", onReady);
          });
        }

        if (settled || fallbackStarted) return;

        if (!sock.connected) {
          await tryHttpChatFallback("Unable to reach the live server right now.");
          return;
        }

        const slimHistory = buildSlimHistory();

        const combinedWorkspaceFiles: WorkspaceFileEntry[] = [
          ...workspaceFilesRef.current,
          ...knowledgeNotesRef.current,
          ...implantedMemoriesRef.current.slice(0, 20).map((m) => ({
            id: `imem-${m.id}`,
            name: `memory-${m.category || 'note'}-${m.id.slice(-4)}.txt`,
            type: 'text/plain',
            size: (m.text || '').length,
            source: 'memory' as const,
            content: m.text,
            updatedAt: m.createdAt,
          })),
        ].slice(0, 60);

        sock.emit("send_private_message", {
          requestId,
          messageText: effectiveText,
          history: slimHistory,
          systemInstruction: getSystemInstruction(
            cognitiveMode, 
            userName, 
            effectiveText, 
            getImplantedMemoriesPromptContext(combinedPersonalHistory, userProfile),
            userProfile
          ),
          activeTools,
          selectedJobSource,
          attachments: attachmentsToSend,
          isImageRequest: isImageReq || undefined,
          aspectRatio,
          visualFeedback,
          visualFeedbackRequestId,
          voiceCommunicationStyle: voiceCommunicationStyleRef.current,
          userName: userName || userProfile.name,
          workspaceAccessToken: getWorkspaceAccessToken() || undefined,
          enabledToolbox: DEFAULT_ENABLED_TOOLBOX,
          workspaceFiles: combinedWorkspaceFiles,
          automations: automationsRef.current,
          plugins: pluginsRef.current,
          personalContextSnapshot: {
            ...userProfileRef.current,
            userProfile: userProfileRef.current,
            memories: implantedMemoriesRef.current.slice(0, 40),
            recentMemories: implantedMemoriesRef.current.slice(0, 40),
            knowledgeNotes: knowledgeNotesRef.current.slice(0, 20).map((k) => ({ title: k.name, content: k.content })),
            recentTopics: recentSessionTopics,
          },
          conversationRecallSnapshot: recallSnapshot,
        });
      }
    } catch (error) {
      console.error("Chat Error:", error);
      cleanupAttachedStream?.();
      isLoadingRef.current = false;
      setIsLoading(false);
      if (visualFeedback?.sourceImageUrl) {
        const targetUrl = visualFeedback.sourceImageUrl;
        setVisualFeedbackStatuses((prev) => ({
          ...prev,
          [targetUrl]: {
            requestId: prev[targetUrl]?.requestId || visualFeedbackRequestId || '',
            sourceImageUrl: targetUrl,
            phase: 'failed',
            statusText: 'Connection interrupted before Inans received your correction',
            updatedAt: Date.now(),
            promptSummary: prev[targetUrl]?.promptSummary,
          }
        }));
      }
      setMessages((prev) => {
        const errorReplacement: Message = {
          id: `model-error-${Date.now()}-${Math.random()}`,
          role: 'model',
          text: "I hit a little bump in our connection. I'm still here with you. 🌿",
          timestamp: new Date(),
        };
        let replacedSlot = false;
        const nextList = prev.map(msg => {
          if (msg.id === userMessageId && msg.attachments && msg.attachments.length > 0) {
            return {
              ...msg,
              hasUploadError: true,
              isRetrying: false,
              attachments: msg.attachments.map(att => ({ ...att, status: 'error' as const }))
            };
          }
          if (msg.id === modelMessageId) {
            replacedSlot = true;
            if (msg.text && msg.text.trim().length > 0) {
              return { ...msg, isGeneratingImage: false };
            }
            return errorReplacement;
          }
          return msg;
        });
        const finalNext = replacedSlot ? nextList : [...nextList, errorReplacement];
        messagesRef.current = finalNext;
        return finalNext;
      });
    }
  };

  const handleRetryAttachment = async (messageId: string, attachmentId: string, attachment: FileAttachment) => {
    if (isLoading || isLoadingRef.current) return;
    if (!navigator.onLine || isOffline) {
      setShareToast('You are currently offline. Reconnect to try again.');
      setTimeout(() => setShareToast(null), 3000);
      return;
    }

    const targetIndex = messages.findIndex(m => m.id === messageId);
    if (targetIndex === -1) return;
    const targetMsg = messages[targetIndex];
    const retryAttachments = targetMsg.attachments || [attachment];
    const rawText = (targetMsg.text || '').trim();
    const retryText =
      !rawText || /^\[Uploaded \d+ attachment\(s\):/i.test(rawText)
        ? `Analyze the attached file(s): ${retryAttachments.map(a => a.name).join(', ')}`
        : rawText;

    const retryModelMessageId = `model-${Date.now()}-${Math.random()}`;
    const newModelMsg: Message = {
      id: retryModelMessageId,
      role: 'model',
      text: '',
      timestamp: new Date()
    };

    const nextMsg = messages[targetIndex + 1];
    const shouldReplaceNextModel = Boolean(nextMsg && nextMsg.role === 'model');

    isLoadingRef.current = true;
    setIsLoading(true);
    setMessages(prev => {
      const updated = prev.map((msg, idx) => {
        if (idx === targetIndex) {
          return {
            ...msg,
            isRetrying: true,
            hasUploadError: false,
            attachments: msg.attachments?.map(att =>
              att.id === attachmentId ? { ...att, status: 'uploading' as const } : att
            )
          };
        }
        if (shouldReplaceNextModel && idx === targetIndex + 1) {
          return newModelMsg;
        }
        return msg;
      });
      if (!shouldReplaceNextModel) {
        updated.splice(targetIndex + 1, 0, newModelMsg);
      }
      return updated;
    });

    await streamPrivateReply({
      userMessageId: targetMsg.id,
      modelMessageId: retryModelMessageId,
      effectiveText: retryText,
      historyMessages: messages.slice(0, targetIndex),
      attachmentsToSend: retryAttachments,
    });
  };

  runSendPromptRef.current = (promptText: string) => {
    void handleSendMessage(undefined, promptText);
  };

  const handleRetryMessage = async (messageId: string) => {
    if (isLoading || isLoadingRef.current) return;
    if (!navigator.onLine || isOffline) {
      setShareToast('You are currently offline. Reconnect to try again.');
      setTimeout(() => setShareToast(null), 3000);
      return;
    }

    const targetIndex = messages.findIndex(m => m.id === messageId);
    if (targetIndex === -1) return;
    const targetMsg = messages[targetIndex];

    let userIndex = -1;
    let replaceIndex = -1;

    if (targetMsg.role === 'model') {
      for (let i = targetIndex - 1; i >= 0; i--) {
        if (messages[i].role === 'user') {
          userIndex = i;
          break;
        }
      }
      if (userIndex === -1) return;
      replaceIndex = targetIndex;
    } else if (targetMsg.role === 'user') {
      userIndex = targetIndex;
      if (messages[targetIndex + 1]?.role === 'model') {
        replaceIndex = targetIndex + 1;
      }
    } else {
      return;
    }

    const userMsg = messages[userIndex];
    const retryAttachments = userMsg.attachments || [];
    const rawText = (userMsg.text || '').trim();
    const effectiveText =
      (!rawText || /^\[Uploaded \d+ attachment\(s\):/i.test(rawText)) && retryAttachments.length > 0
        ? `Analyze the attached file(s): ${retryAttachments.map(a => a.name).join(', ')}`
        : rawText;

    if (!effectiveText && retryAttachments.length === 0) return;

    unlockAudioPlayer();
    triggerHaptic(20);

    const retryModelMessageId = `model-${Date.now()}-${Math.random()}`;
    const newModelMsg: Message = {
      id: retryModelMessageId,
      role: 'model',
      text: '',
      timestamp: new Date(),
    };

    isLoadingRef.current = true;
    setIsLoading(true);
    setMessages(prev => {
      const updated = prev.map((msg, idx) => {
        if (idx === userIndex) {
          return {
            ...msg,
            hasUploadError: false,
            isRetrying: retryAttachments.length > 0,
            attachments: msg.attachments?.map(att => ({ ...att, status: 'uploading' as const })),
          };
        }
        if (replaceIndex >= 0 && idx === replaceIndex) {
          return newModelMsg;
        }
        return msg;
      });
      if (replaceIndex === -1) {
        updated.splice(userIndex + 1, 0, newModelMsg);
      }
      return updated;
    });

    await streamPrivateReply({
      userMessageId: userMsg.id,
      modelMessageId: retryModelMessageId,
      effectiveText,
      historyMessages: messages.slice(0, userIndex),
      attachmentsToSend: retryAttachments,
    });
  };

  useEffect(() => {
    const el = chatInputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 176)}px`;
  }, [input, mode]);

  const handleStartEditMessage = (msg: Message) => {
    if (mode !== 'private' || isLoading || isLoadingRef.current || msg.role !== 'user') return;
    setEditingMessageId(msg.id);
    setEditingMessageText(msg.text || '');
  };

  const handleCancelEditMessage = () => {
    setEditingMessageId(null);
    setEditingMessageText('');
  };

  const handleSaveEditedMessage = async (messageId: string) => {
    if (mode !== 'private' || isLoading || isLoadingRef.current) return;
    const trimmed = editingMessageText.trim();
    const targetIndex = messages.findIndex((m) => m.id === messageId && m.role === 'user');
    if (targetIndex === -1) {
      handleCancelEditMessage();
      return;
    }
    const originalMsg = messages[targetIndex];
    const editAttachments = originalMsg.attachments || [];
    if (!trimmed && editAttachments.length === 0) return;
    if (trimmed === (originalMsg.text || '').trim()) {
      handleCancelEditMessage();
      return;
    }
    if (!navigator.onLine || isOffline) {
      setShareToast('You are currently offline. Reconnect to resend your edited message.');
      setTimeout(() => setShareToast(null), 3000);
      return;
    }

    unlockAudioPlayer();
    triggerHaptic(20);
    setEditingMessageId(null);
    setEditingMessageText('');

    const updatedUserMsg: Message = {
      ...originalMsg,
      text: trimmed,
      hasUploadError: false,
      isRetrying: false,
      timestamp: new Date(),
    };
    const editedModelMessageId = `model-${Date.now()}-${Math.random()}`;
    const newModelMsg: Message = {
      id: editedModelMessageId,
      role: 'model',
      text: '',
      timestamp: new Date(),
    };

    const priorHistory = messages.slice(0, targetIndex);
    const nextMessages = [...priorHistory, updatedUserMsg, newModelMsg];
    isLoadingRef.current = true;
    setIsLoading(true);
    messagesRef.current = nextMessages;
    setMessages(nextMessages);

    await streamPrivateReply({
      userMessageId: updatedUserMsg.id,
      modelMessageId: editedModelMessageId,
      effectiveText: trimmed || `Analyze the attached file(s): ${editAttachments.map((a) => a.name).join(', ')}`,
      historyMessages: priorHistory,
      attachmentsToSend: editAttachments,
    });
  };

  const handleReflectAffirmation = (aff: Affirmation) => {
    setMode('private');
    const prompt = aff.promptSuggestion || `I'd love to reflect on today's affirmation: "${aff.text}". What gentle thoughts can you share with me on this?`;
    setInput(prompt);
    setShowAffirmations(false);
  };

  const addTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!todoInput.trim()) return;
    const newTodo: Todo = {
      id: `todo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      text: todoInput.trim(),
      completed: false,
      createdAt: new Date()
    };
    setTodos(prev => [newTodo, ...prev]);
    setTodoInput('');
    if (cloudUserRef.current) {
      syncTodoToCloud(cloudUserRef.current.uid, newTodo).catch(() => {});
    }
    if (window.navigator.vibrate) window.navigator.vibrate(10);
  };

  const toggleTodo = (id: string) => {
    let updatedTarget: Todo | null = null;
    const nextTodos = todosRef.current.map(t => {
      if (t.id === id) {
        updatedTarget = { ...t, completed: !t.completed };
        return updatedTarget;
      }
      return t;
    });
    todosRef.current = nextTodos;
    setTodos(nextTodos);
    if (updatedTarget && cloudUserRef.current) {
      syncTodoToCloud(cloudUserRef.current.uid, updatedTarget).catch(() => {});
    }
    if (window.navigator.vibrate) window.navigator.vibrate(20);
  };

  const removeTodo = (id: string) => {
    setTodos(prev => prev.filter(t => t.id !== id));
    if (cloudUserRef.current) {
      deleteTodoFromCloud(cloudUserRef.current.uid, id).catch(() => {});
    }
  };

  const stopSpeaking = () => {
    speechPlaybackTokenRef.current += 1;
    if (ttsAbortControllerRef.current) {
      try { ttsAbortControllerRef.current.abort(); } catch {}
      ttsAbortControllerRef.current = null;
    }
    if (ttsActiveSourcesRef.current.size > 0) {
      ttsActiveSourcesRef.current.forEach((src) => {
        try {
          src.onended = null;
          src.stop();
          src.disconnect();
        } catch {}
      });
      ttsActiveSourcesRef.current.clear();
    }
    if (ttsClipQueueRef.current.length > 0) {
      ttsClipQueueRef.current.forEach((u) => {
        try { URL.revokeObjectURL(u); } catch {}
      });
      ttsClipQueueRef.current = [];
    }
    voiceReader.stop();
    if (ttsAudioRef.current) {
      try {
        ttsAudioRef.current.onplay = null;
        ttsAudioRef.current.onended = null;
        ttsAudioRef.current.onerror = null;
        ttsAudioRef.current.pause();
        ttsAudioRef.current.src = '';
      } catch {}
      ttsAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        try {
          window.speechSynthesis.cancel();
        } catch {}
      }
    }
    setIsSpeaking(false);
    setSpeakingMessageId(null);
    setActiveSpokenSentence(null);
  };

  const speakMessage = async (
    text: string,
    messageId?: string,
    options?: { mood?: string; voiceStyle?: string; speedOverride?: number }
  ) => {
    // 1. Cancel any active speech synthesis, audio element, or pending TTS fetch
    stopSpeaking();
    const activeToken = speechPlaybackTokenRef.current;

    const msgId = messageId || `temp-${Date.now()}`;
    setSpeakingMessageId(msgId);
    setIsSpeaking(true);

    const inlineMoodMatch = typeof text === 'string' ? text.match(/\[MOOD:\s*([^\]]+)\]/i) : null;
    const savedMsgMood = messageId ? messagesRef.current.find(m => m.id === messageId)?.mood : undefined;
    const resolvedMood = options?.mood || inlineMoodMatch?.[1]?.trim().toLowerCase() || savedMsgMood;
    const activeCommStyle = options?.voiceStyle ?? voiceCommunicationStyleRef.current ?? 'auto';

    // Prepare human-friendly speech text cleanly without truncating or switching voices
    const cleanText = prepareTextForSpeech(text);
    if (!cleanText) {
      if (speechPlaybackTokenRef.current === activeToken) {
        setIsSpeaking(false);
        setSpeakingMessageId(null);
      }
      return;
    }

    const baseSpeed = options?.speedOverride ?? voiceSpeedRef.current ?? voiceSpeed;
    const isDistressedMood = /\b(calm|sad|anxious|comfort)\b/i.test(resolvedMood || '');
    const isCalmActive =
      activeCommStyle === 'calm' ||
      /\b(calm|sooth|soft|gentle|peace|quiet|relax)\b/i.test(activeCommStyle) ||
      (activeCommStyle === 'auto' && isDistressedMood);
    const calibratedSpeed = isCalmActive && options?.speedOverride === undefined
      ? Math.min(baseSpeed, 0.91)
      : baseSpeed;

    const finishSpeakingCleanly = () => {
      if (speechPlaybackTokenRef.current === activeToken) {
        setIsSpeaking(false);
        setSpeakingMessageId(null);
        setActiveSpokenSentence(null);
      }
    };

    const activeSelectedVoice = selectedVoiceNameRef.current || 'Ursa (Gemini Matured)';

    const fallbackToVoiceReader = async () => {
      if (speechPlaybackTokenRef.current !== activeToken) return;
      try {
        await voiceReader.readMessage(msgId, cleanText, {
          speed: calibratedSpeed,
          mood: resolvedMood,
          voiceStyle: activeCommStyle,
          selectedVoiceName: activeSelectedVoice,
          onSentenceStart: (_idx, item) => {
            if (speechPlaybackTokenRef.current === activeToken) {
              setActiveSpokenSentence(item.originalText);
            }
          },
          onEnd: finishSpeakingCleanly,
          onError: finishSpeakingCleanly
        });
      } catch (err) {
        console.warn("Voice reader playback error:", err);
        finishSpeakingCleanly();
      }
    };

    // 1. Progressive Streaming Expressive Human Voice (/api/tts-stream) — instant playback on first chunk
    const controller = new AbortController();
    ttsAbortControllerRef.current = controller;
    const warmCtx = ensureTtsStreamAudioContext();
    let startedAnyAudio = false;

    try {
      const response = await fetch("/api/tts-stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          text: cleanText,
          voiceName: activeSelectedVoice,
          rate: calibratedSpeed,
          mood: resolvedMood,
          voiceStyle: activeCommStyle,
          communicationPattern: activeCommStyle,
        })
      });

      if (speechPlaybackTokenRef.current !== activeToken) return;

      if (response.ok && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let lineBuffer = "";
        let streamFormat: "pcm24k" | "mp3_clips" | null = null;
        let streamEnded = false;
        let blockedByAutoplay = false;

        // PCM 24kHz progressive scheduler state
        const pendingPcm: Int16Array[] = [];
        let pendingSamples = 0;
        let nextPcmTime = 0;
        let scheduledAnyPcm = false;

        const decodeBase64ToBytes = (b64: string): Uint8Array => {
          const bin = atob(b64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) {
            bytes[i] = bin.charCodeAt(i);
          }
          return bytes;
        };

        const flushPcmBuffer = (force: boolean) => {
          if (speechPlaybackTokenRef.current !== activeToken || pendingSamples === 0) return;
          const minBatchSamples = scheduledAnyPcm ? 2400 : 960; // ~40ms on initial start, ~100ms thereafter
          if (!force && pendingSamples < minBatchSamples) return;

          const ctx = warmCtx || ensureTtsStreamAudioContext();
          const gainNode = ttsStreamGainRef.current;
          if (!ctx || !gainNode) return;

          if (ctx.state === 'suspended') {
            void ctx.resume().catch(() => {});
          }

          const audioBuffer = ctx.createBuffer(1, pendingSamples, 24000);
          const channelData = audioBuffer.getChannelData(0);
          let writeIdx = 0;
          for (let c = 0; c < pendingPcm.length; c++) {
            const arr = pendingPcm[c];
            for (let i = 0; i < arr.length; i++) {
              channelData[writeIdx++] = arr[i] / 32768.0;
            }
          }
          pendingPcm.length = 0;
          pendingSamples = 0;

          const now = ctx.currentTime;
          if (!scheduledAnyPcm || nextPcmTime <= now) {
            const fadeSamples = Math.min(48, channelData.length);
            for (let i = 0; i < fadeSamples; i++) {
              channelData[i] *= i / fadeSamples;
            }
            nextPcmTime = now + (ttsActiveSourcesRef.current.size === 0 ? 0.035 : 0.02);
          }

          const source = ctx.createBufferSource();
          source.buffer = audioBuffer;
          source.playbackRate.value = 1.0;
          source.connect(gainNode);

          const scheduledDuration = audioBuffer.duration;
          const startAt = nextPcmTime;
          nextPcmTime = startAt + scheduledDuration;
          scheduledAnyPcm = true;
          startedAnyAudio = true;

          ttsActiveSourcesRef.current.add(source);
          source.onended = () => {
            ttsActiveSourcesRef.current.delete(source);
            if (
              speechPlaybackTokenRef.current === activeToken &&
              streamEnded &&
              pendingSamples === 0 &&
              ttsActiveSourcesRef.current.size === 0
            ) {
              finishSpeakingCleanly();
            }
          };

          try {
            source.start(startAt);
          } catch {}
        };

        // MP3 progressive clip queue state
        const pumpMp3ClipQueue = () => {
          if (speechPlaybackTokenRef.current !== activeToken || blockedByAutoplay) return;
          if (ttsAudioRef.current) return;
          const nextUrl = ttsClipQueueRef.current.shift();
          if (!nextUrl) {
            if (streamEnded) {
              finishSpeakingCleanly();
            }
            return;
          }

          const audio = new Audio(nextUrl);
          ttsAudioRef.current = audio;
          audio.playbackRate = 1.0;

          audio.onplay = () => {
            if (speechPlaybackTokenRef.current !== activeToken) {
              try { audio.pause(); } catch {}
              return;
            }
            setIsSpeaking(true);
            setSpeakingMessageId(msgId);
          };

          const cleanupAndAdvance = () => {
            try { URL.revokeObjectURL(nextUrl); } catch {}
            if (ttsAudioRef.current === audio) {
              ttsAudioRef.current = null;
            }
            if (speechPlaybackTokenRef.current === activeToken) {
              pumpMp3ClipQueue();
            }
          };

          audio.onended = cleanupAndAdvance;
          audio.onerror = cleanupAndAdvance;

          audio.play().catch((playErr: any) => {
            try { URL.revokeObjectURL(nextUrl); } catch {}
            if (ttsAudioRef.current === audio) ttsAudioRef.current = null;
            if (playErr?.name === 'NotAllowedError') {
              blockedByAutoplay = true;
              finishSpeakingCleanly();
            } else {
              pumpMp3ClipQueue();
            }
          });
        };

        const processNdjsonLine = (rawLine: string) => {
          const line = rawLine.trim();
          if (!line) return;
          let evt: any;
          try {
            evt = JSON.parse(line);
          } catch {
            return;
          }

          if (evt.type === "meta") {
            streamFormat = evt.format === "pcm24k" ? "pcm24k" : "mp3_clips";
          } else if (evt.type === "chunk" && streamFormat === "pcm24k" && typeof evt.data === "string") {
            const bytes = decodeBase64ToBytes(evt.data);
            const sampleCount = Math.floor(bytes.byteLength / 2);
            if (sampleCount > 0) {
              const int16 = new Int16Array(bytes.buffer, bytes.byteOffset, sampleCount);
              pendingPcm.push(int16);
              pendingSamples += int16.length;
              flushPcmBuffer(false);
            }
          } else if (evt.type === "clip" && typeof evt.data === "string") {
            streamFormat = streamFormat || "mp3_clips";
            const bytes = decodeBase64ToBytes(evt.data);
            if (bytes.byteLength > 100) {
              const blob = new Blob([bytes], { type: "audio/mpeg" });
              const url = URL.createObjectURL(blob);
              ttsClipQueueRef.current.push(url);
              startedAnyAudio = true;
              pumpMp3ClipQueue();
            }
          } else if (evt.type === "done") {
            streamEnded = true;
            if (streamFormat === "pcm24k") {
              flushPcmBuffer(true);
              if (ttsActiveSourcesRef.current.size === 0) {
                finishSpeakingCleanly();
              }
            } else {
              pumpMp3ClipQueue();
            }
          } else if (evt.type === "error") {
            throw new Error(String(evt.error || "Streaming speech error"));
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (speechPlaybackTokenRef.current !== activeToken) {
            try { await reader.cancel(); } catch {}
            return;
          }
          if (done) break;
          lineBuffer += decoder.decode(value, { stream: true });
          const lines = lineBuffer.split("\n");
          lineBuffer = lines.pop() ?? "";
          for (const line of lines) {
            processNdjsonLine(line);
          }
        }

        if (lineBuffer.trim()) {
          processNdjsonLine(lineBuffer);
        }

        if (!streamEnded) {
          streamEnded = true;
          if (streamFormat === "pcm24k") {
            flushPcmBuffer(true);
            if (ttsActiveSourcesRef.current.size === 0 && startedAnyAudio) {
              finishSpeakingCleanly();
            }
          } else if (startedAnyAudio) {
            pumpMp3ClipQueue();
          }
        }

        if (startedAnyAudio) {
          return;
        }
      }
    } catch (ttsErr: any) {
      if (ttsErr?.name === 'AbortError' || speechPlaybackTokenRef.current !== activeToken) {
        return;
      }
      if (startedAnyAudio) {
        finishSpeakingCleanly();
        return;
      }
      console.warn("Real human streaming TTS notice, checking offline fallback:", ttsErr?.message || ttsErr);
    }

    // 2. Offline-only fallback using female-first priority voiceReader
    await fallbackToVoiceReader();
  };

  const handleVoiceSpeedChange = (newSpeed: number) => {
    voiceSpeedRef.current = newSpeed;
    setVoiceSpeed(newSpeed);
    try {
      localStorage.setItem('inans_voice_speed', newSpeed.toString());
    } catch {}

    // If currently speaking a message, dynamically restart speech with the new speed
    if (isSpeaking && speakingMessageId) {
      const activeMsg = messages.find(m => m.id === speakingMessageId) || liveMessages.find(m => m.id === speakingMessageId);
      if (activeMsg) {
        speakMessage(activeMsg.text, activeMsg.id, { mood: activeMsg.mood, speedOverride: newSpeed });
      }
    }
  };

  const handleChangeVoiceCommunicationStyle = (nextStyle: string, speedOverride?: number) => {
    const cleaned = (nextStyle || 'auto').trim() || 'auto';
    voiceCommunicationStyleRef.current = cleaned;
    setVoiceCommunicationStyle(cleaned);
    try {
      localStorage.setItem('inans_voice_comm_style', cleaned);
    } catch {}

    let effectiveSpeed = voiceSpeedRef.current;
    if (typeof speedOverride === 'number' && Number.isFinite(speedOverride)) {
      effectiveSpeed = speedOverride;
      voiceSpeedRef.current = effectiveSpeed;
      setVoiceSpeed(effectiveSpeed);
      try {
        localStorage.setItem('inans_voice_speed', String(effectiveSpeed));
      } catch {}
    }

    const labelMap: Record<string, string> = {
      auto: 'Auto-Attuned',
      calm: 'Calm & Soothing',
      warm_human: 'Warm Human',
      playful: 'Playful & Light',
      thoughtful: 'Thoughtful & Soulful',
      storyteller: 'Storyteller',
      crisp_direct: 'Crisp & Direct',
      energetic: 'Vibrant & Uplifting',
    };
    const friendly = labelMap[cleaned] || cleaned;
    setShareToast(`🎙️ Inans voice style: ${friendly}`);
    setTimeout(() => setShareToast(null), 3000);

    if (isSpeaking && speakingMessageId && !isLoadingRef.current) {
      const activeMsg = messagesRef.current.find(m => m.id === speakingMessageId) || liveMessages.find(m => m.id === speakingMessageId);
      if (activeMsg) {
        speakMessage(activeMsg.text, activeMsg.id, {
          mood: cleaned === 'calm' ? 'calm' : activeMsg.mood,
          voiceStyle: cleaned,
          speedOverride: effectiveSpeed,
        });
      }
    }
  };

  const applyVoicePersonaChange = (
    requestedVoice: string,
    opts?: { restartLiveIfActive?: boolean; delayLiveMs?: number; silentToast?: boolean }
  ) => {
    const profile = resolveVoiceProfile(requestedVoice);
    const prevGeminiVoice = selectedGeminiVoiceRef.current;
    const prevName = selectedVoiceNameRef.current;

    selectedVoiceNameRef.current = profile.name;
    setSelectedVoiceName(profile.name);
    selectedGeminiVoiceRef.current = profile.geminiLiveVoice;
    setSelectedGeminiVoice(profile.geminiLiveVoice);

    try {
      localStorage.setItem('inans_preferred_voice', profile.name);
      localStorage.setItem('inans_gemini_voice', profile.geminiLiveVoice);
    } catch {}

    syncProfileStateToCloud({ selectedVoiceName: profile.name });

    if (!opts?.silentToast) {
      setShareToast(`🎙️ Inans voice: ${profile.name}`);
      setTimeout(() => setShareToast(null), 3200);
    }

    if (
      opts?.restartLiveIfActive &&
      (isVoiceActiveRef.current || voiceStatus.startsWith('Connecting') || voiceStatus.startsWith('Switching')) &&
      profile.geminiLiveVoice !== prevGeminiVoice
    ) {
      if (liveVoiceSwitchTimerRef.current) {
        clearTimeout(liveVoiceSwitchTimerRef.current);
        liveVoiceSwitchTimerRef.current = null;
      }
      const delayMs = opts.delayLiveMs ?? 0;
      if (delayMs > 0) {
        liveVoiceSwitchTimerRef.current = setTimeout(() => {
          liveVoiceSwitchTimerRef.current = null;
          if (isVoiceActiveRef.current) {
            void startVoiceSession(profile.geminiLiveVoice);
          }
        }, delayMs);
      } else {
        void startVoiceSession(profile.geminiLiveVoice);
      }
      return;
    }

    // If Private Chat is actively reading a message and user switched voice manually, re-speak cleanly in the new voice
    if (!opts?.delayLiveMs && prevName !== profile.name && isSpeaking && speakingMessageId && !isLoadingRef.current) {
      const activeMsg = messagesRef.current.find(m => m.id === speakingMessageId) || liveMessages.find(m => m.id === speakingMessageId);
      if (activeMsg) {
        void speakMessage(activeMsg.text, activeMsg.id, { mood: activeMsg.mood });
      }
    }
  };

  const handleCalmVoice = () => {
    const calmSpeed = Math.min(voiceSpeedRef.current, 0.9);
    handleChangeVoiceCommunicationStyle('calm', calmSpeed);
  };

  const handleToggleReaction = (messageId: string, emoji: string) => {
    if (window.navigator.vibrate) window.navigator.vibrate(10);
    
    const updateMsgList = (prevList: Message[]) => {
      return prevList.map(msg => {
        if (msg.id !== messageId) return msg;
        const currentReactions = { ...(msg.reactions || {}) };
        const prevUserReaction = msg.userReaction;

        if (prevUserReaction === emoji) {
          // Remove reaction
          currentReactions[emoji] = Math.max(0, (currentReactions[emoji] || 1) - 1);
          if (currentReactions[emoji] === 0) delete currentReactions[emoji];
          return { ...msg, reactions: currentReactions, userReaction: undefined };
        } else {
          // Decrement previous if any
          if (prevUserReaction && currentReactions[prevUserReaction]) {
            currentReactions[prevUserReaction] = Math.max(0, currentReactions[prevUserReaction] - 1);
            if (currentReactions[prevUserReaction] === 0) delete currentReactions[prevUserReaction];
          }
          // Increment new
          currentReactions[emoji] = (currentReactions[emoji] || 0) + 1;
          return { ...msg, reactions: currentReactions, userReaction: emoji };
        }
      });
    };

    setMessages(prev => updateMsgList(prev));
    setLiveMessages(prev => updateMsgList(prev));
  };

  /**
   * Starts a fresh chat conversation with the current short welcoming greeting
   */
  const handleStartNewChat = async () => {
    if (window.navigator.vibrate) window.navigator.vibrate(20);

    // Save current session to IndexedDB if user had genuine messages to ensure ZERO data loss
    if (messages.some(m => m.role === 'user')) {
      const outgoingId = currentSessionId;
      const existingSession = chatSessions.find(s => s.id === outgoingId);
      const sessionTitle = generateSmartSessionTitle(messages, existingSession?.title);
      const savedSessionObj: ChatSession = {
        id: outgoingId,
        title: sessionTitle,
        createdAt: existingSession?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages,
        cognitiveMode,
        isAiTitled: existingSession?.isAiTitled,
        isCustomRenamed: existingSession?.isCustomRenamed,
      };
      await saveChatSessionDB(savedSessionObj);
      if (cloudUserRef.current) {
        syncSessionToCloud(cloudUserRef.current.uid, savedSessionObj).catch(() => {});
      }
      // Background AI summarization only if not yet AI-titled or custom-renamed
      const isGeneric =
        !existingSession?.title ||
        existingSession.title === 'Conversation' ||
        existingSession.title === 'Mindful Dialogue' ||
        existingSession.title === 'New Conversation';
      if (!existingSession?.isAiTitled && !existingSession?.isCustomRenamed && isGeneric) {
        fetchAiSessionTitle(outgoingId, messages, sessionTitle).then(aiResult => {
          if (aiResult && aiResult.title) {
            renameChatSessionDB(outgoingId, aiResult.title, { isAiTitled: true, isCustomRenamed: false }).catch(() => {});
            setChatSessions(prev =>
              prev.map(s => (s.id === outgoingId ? { ...s, title: aiResult.title, isAiTitled: true, isCustomRenamed: false, updatedAt: new Date().toISOString() } : s))
            );
            if (cloudUserRef.current) {
              syncSessionToCloud(cloudUserRef.current.uid, {
                ...savedSessionObj,
                title: aiResult.title,
                isAiTitled: true,
                isCustomRenamed: false,
              }).catch(() => {});
            }
          }
        }).catch(() => {});
      }
      const updated = await loadAllChatSessionsDB();
      setChatSessions(updated);
    }

    const newSessionId = `session-${Date.now()}`;
    setCurrentSessionId(newSessionId);
    try {
      const cleanUrl = new URL(window.location.href);
      if (cleanUrl.searchParams.has('session') || cleanUrl.searchParams.has('ref')) {
        cleanUrl.searchParams.delete('session');
        cleanUrl.searchParams.delete('ref');
        window.history.replaceState({}, document.title, cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
      }
    } catch {}

    setMessages([]);
    setInput('');
    setPendingAttachments([]);
    setShareToast('✨ Fresh conversation started');
    setTimeout(() => setShareToast(null), 2500);
  };

  /**
   * Select a saved session from Chat History (Guarantees zero data loss when switching)
   */
  const handleSelectSession = async (session: ChatSession) => {
    if (!session) return;

    // Flush and persist outgoing session before switching if it contains user messages
    if (currentSessionId && currentSessionId !== session.id && messages.some(m => m.role === 'user')) {
      const outgoingId = currentSessionId;
      const existingSession = chatSessions.find(s => s.id === outgoingId);
      const sessionTitle = generateSmartSessionTitle(messages, existingSession?.title);
      const outgoingObj: ChatSession = {
        id: outgoingId,
        title: sessionTitle,
        createdAt: existingSession?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages,
        cognitiveMode,
        isAiTitled: existingSession?.isAiTitled,
        isCustomRenamed: existingSession?.isCustomRenamed,
      };
      await saveChatSessionDB(outgoingObj);
      if (cloudUserRef.current) {
        syncSessionToCloud(cloudUserRef.current.uid, outgoingObj).catch(() => {});
      }
      const isGeneric =
        !existingSession?.title ||
        existingSession.title === 'Conversation' ||
        existingSession.title === 'Mindful Dialogue' ||
        existingSession.title === 'New Conversation';
      if (!existingSession?.isAiTitled && !existingSession?.isCustomRenamed && isGeneric) {
        fetchAiSessionTitle(outgoingId, messages, sessionTitle).then(aiResult => {
          if (aiResult && aiResult.title) {
            renameChatSessionDB(outgoingId, aiResult.title, { isAiTitled: true, isCustomRenamed: false }).catch(() => {});
            setChatSessions(prev =>
              prev.map(s => (s.id === outgoingId ? { ...s, title: aiResult.title, isAiTitled: true, isCustomRenamed: false, updatedAt: new Date().toISOString() } : s))
            );
            if (cloudUserRef.current) {
              syncSessionToCloud(cloudUserRef.current.uid, {
                ...outgoingObj,
                title: aiResult.title,
                isAiTitled: true,
                isCustomRenamed: false,
              }).catch(() => {});
            }
          }
        }).catch(() => {});
      }
    }

    setCurrentSessionId(session.id);
    setMessages((session.messages || []).map(m => ({
      ...m,
      timestamp: m.timestamp instanceof Date ? m.timestamp : new Date(m.timestamp),
      isRemembered: isMessageRemembered(m.id, m.text)
    })));

    if (session.cognitiveMode) {
      setCognitiveMode(session.cognitiveMode);
    }

    // Refresh sessions list from IndexedDB
    const updated = await loadAllChatSessionsDB();
    setChatSessions(updated);

    setShareToast(`Loaded "${session.title || 'Conversation'}"`);
    setTimeout(() => setShareToast(null), 2500);
  };

  /**
   * Delete a single individual session from Chat History in IndexedDB
   */
  const handleDeleteSession = async (sessionId: string) => {
    if (!sessionId) return;
    // Optimistically update immediate UI state
    setChatSessions((prev) => prev.filter((s) => s.id !== sessionId));
    // Atomic IndexedDB removal
    await deleteChatSessionDB(sessionId);
    if (cloudUserRef.current) {
      deleteSessionFromCloud(cloudUserRef.current.uid, sessionId).catch(() => {});
    }
    const updated = await loadAllChatSessionsDB();
    setChatSessions(updated);

    if (currentSessionId === sessionId) {
      if (updated.length > 0) {
        // Switch safely to the most recent remaining session without data loss
        handleSelectSession(updated[0]);
      } else {
        handleStartNewChat();
      }
    }
    setShareToast('Conversation deleted');
    setTimeout(() => setShareToast(null), 1800);
  };

  /**
   * Clear all sessions from Chat History in IndexedDB
   */
  const handleClearAllSessions = async () => {
    await clearAllChatSessionsDB();
    if (cloudUserRef.current) {
      clearAllSessionsFromCloud(cloudUserRef.current.uid).catch(() => {});
    }
    setChatSessions([]);
    handleStartNewChat();
    setShareToast('All chat history cleared');
    setTimeout(() => setShareToast(null), 2500);
  };

  /**
   * Rename a chat session title in IndexedDB
   */
  const handleRenameSession = async (sessionId: string, newTitle: string) => {
    const trimmed = newTitle.trim();
    if (!sessionId || !trimmed) return;
    // Optimistically update immediate UI state
    setChatSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, title: trimmed, updatedAt: new Date().toISOString() } : s))
    );
    // Atomic IndexedDB write
    await renameChatSessionDB(sessionId, trimmed);
    if (cloudUserRef.current) {
      renameSessionInCloud(cloudUserRef.current.uid, sessionId, trimmed, true).catch(() => {});
    }
    const updated = await loadAllChatSessionsDB();
    setChatSessions(updated);
    setShareToast(`Renamed to "${trimmed}"`);
    setTimeout(() => setShareToast(null), 1800);
  };

  /**
   * Automated AI Title Summarization on demand or review
   */
  const handleAutoSummarizeSessionTitle = useCallback(async (sessionId: string) => {
    const session = chatSessionsRef.current.find(s => s.id === sessionId);
    if (!session || !session.messages || session.messages.length === 0) return;

    setShareToast('✨ Generating meaningful title with AI...');
    try {
      const result = await fetchAiSessionTitle(sessionId, session.messages, session.title, { force: true });
      if (result && result.title) {
        await renameChatSessionDB(sessionId, result.title, { isAiTitled: true, isCustomRenamed: false });
        if (cloudUserRef.current) {
          syncSessionToCloud(cloudUserRef.current.uid, {
            ...session,
            title: result.title,
            isAiTitled: true,
            isCustomRenamed: false,
          }).catch(() => {});
        }
        setChatSessions((prev) =>
          prev.map((s) => (s.id === sessionId ? { ...s, title: result.title, isAiTitled: true, isCustomRenamed: false, updatedAt: new Date().toISOString() } : s))
        );
        setShareToast(`✨ Title updated: "${result.title}"`);
        setTimeout(() => setShareToast(null), 2500);
      } else {
        const smartTitle = generateSmartSessionTitle(session.messages);
        await renameChatSessionDB(sessionId, smartTitle, { isAiTitled: true, isCustomRenamed: false });
        if (cloudUserRef.current) {
          syncSessionToCloud(cloudUserRef.current.uid, {
            ...session,
            title: smartTitle,
            isAiTitled: true,
            isCustomRenamed: false,
          }).catch(() => {});
        }
        setChatSessions((prev) =>
          prev.map((s) => (s.id === sessionId ? { ...s, title: smartTitle, isAiTitled: true, isCustomRenamed: false, updatedAt: new Date().toISOString() } : s))
        );
        setShareToast(`✨ Title generated: "${smartTitle}"`);
        setTimeout(() => setShareToast(null), 2500);
      }
    } catch (err) {
      console.warn('Auto-summarize title failed:', err);
      setShareToast('Could not summarize title right now');
      setTimeout(() => setShareToast(null), 2000);
    }
  }, []);

  /**
   * Toggle remembrance of a message (implanting into Inans memory)
   */
  const handleToggleRememberMessage = (msg: Message) => {
    const role: 'user' | 'model' = msg.role === 'model' ? 'model' : 'user';
    const existingBefore = implantedMemoriesRef.current.find(
      m => m.messageId === msg.id || m.text.trim() === msg.text.trim()
    );
    const result = toggleImplantedMemory(msg.id, msg.text, role, msg.text.endsWith('?') ? 'question' : 'wisdom');
    const updatedMemories = loadImplantedMemories();
    setImplantedMemories(updatedMemories);

    if (cloudUserRef.current) {
      if (result.isRemembered && result.memory) {
        syncMemoryToCloud(cloudUserRef.current.uid, result.memory).catch(() => {});
      } else if (!result.isRemembered && existingBefore) {
        deleteMemoryFromCloud(cloudUserRef.current.uid, existingBefore.id).catch(() => {});
      }
    }

    // Update message state
    setMessages(prev => prev.map(m => {
      if (m.id === msg.id) {
        return { ...m, isRemembered: result.isRemembered };
      }
      return m;
    }));

    if (window.navigator.vibrate) window.navigator.vibrate(result.isRemembered ? [30, 50, 30] : 30);
    setShareToast(result.isRemembered 
      ? '✨ Implanted into Inans Permanent Memory' 
      : 'Removed from Inans Memory');
    setTimeout(() => setShareToast(null), 3000);
  };

  /**
   * Add a manual memory into Inans memory engine
   */
  const handleAddMemoryManual = (text: string, category: 'fact' | 'question' | 'instruction' | 'wisdom') => {
    const newMemory: ImplantedMemory = {
      id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text: text.trim(),
      sourceRole: 'user',
      createdAt: new Date().toISOString(),
      category
    };
    saveImplantedMemory(newMemory);
    setImplantedMemories(loadImplantedMemories());
    if (cloudUserRef.current) {
      syncMemoryToCloud(cloudUserRef.current.uid, newMemory).catch(() => {});
    }
    if (window.navigator.vibrate) window.navigator.vibrate([30, 40, 30]);
    setShareToast('🧠 Saved into Inans Permanent Memory');
    setTimeout(() => setShareToast(null), 3000);
  };

  /**
   * Update an existing memory in Inans memory engine
   */
  const handleUpdateMemory = (memoryId: string, updatedText: string, updatedCategory?: 'fact' | 'question' | 'instruction' | 'wisdom') => {
    const existing = implantedMemories.find(m => m.id === memoryId);
    if (!existing) return;
    const updated: ImplantedMemory = {
      ...existing,
      text: updatedText.trim(),
      category: updatedCategory || existing.category
    };
    saveImplantedMemory(updated);
    setImplantedMemories(loadImplantedMemories());
    if (cloudUserRef.current) {
      syncMemoryToCloud(cloudUserRef.current.uid, updated).catch(() => {});
    }
    setShareToast('✨ Inans Memory updated');
    setTimeout(() => setShareToast(null), 2000);
  };

  /**
   * Import memories into Inans memory vault
   */
  const handleImportMemories = (newMemories: ImplantedMemory[]) => {
    if (!Array.isArray(newMemories) || newMemories.length === 0) return;
    let count = 0;
    for (const mem of newMemories) {
      if (mem.text?.trim()) {
        const normalized: ImplantedMemory = {
          id: mem.id || `mem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          text: mem.text.trim(),
          sourceRole: mem.sourceRole || 'user',
          createdAt: mem.createdAt || new Date().toISOString(),
          category: mem.category || 'wisdom'
        };
        saveImplantedMemory(normalized);
        if (cloudUserRef.current) {
          syncMemoryToCloud(cloudUserRef.current.uid, normalized).catch(() => {});
        }
        count++;
      }
    }
    setImplantedMemories(loadImplantedMemories());
    setShareToast(`✨ Imported ${count} memories into Inans Vault`);
    setTimeout(() => setShareToast(null), 2500);
  };

  /**
   * Delete an implanted memory
   */
  const handleDeleteMemory = (memoryId: string) => {
    const memory = implantedMemories.find(m => m.id === memoryId);
    deleteImplantedMemory(memoryId);
    if (cloudUserRef.current) {
      deleteMemoryFromCloud(cloudUserRef.current.uid, memoryId).catch(() => {});
    }
    const updated = loadImplantedMemories();
    setImplantedMemories(updated);

    // Update any matching messages in active view
    if (memory) {
      setMessages(prev => prev.map(m => {
        if (m.id === memory.messageId || m.text.trim() === memory.text.trim()) {
          return { ...m, isRemembered: false };
        }
        return m;
      }));
    }
    setShareToast('Removed from Inans Memory');
    setTimeout(() => setShareToast(null), 2000);
  };

  /**
   * Clear all implanted memories
   */
  const handleClearAllMemories = () => {
    clearAllImplantedMemories();
    if (cloudUserRef.current) {
      clearAllMemoriesFromCloud(cloudUserRef.current.uid).catch(() => {});
    }
    setImplantedMemories([]);
    setMessages(prev => prev.map(m => ({ ...m, isRemembered: false })));
    setShareToast('All implanted memories cleared');
    setTimeout(() => setShareToast(null), 2500);
  };

  /**
   * Delete a single message from the current active chat
   */
  const handleDeleteCurrentMessage = (messageId: string) => {
    setMessages(prev => prev.filter(m => m.id !== messageId));
    setShareToast('Message deleted');
    setTimeout(() => setShareToast(null), 1500);
  };

  /**
   * Generates a direct shareable URL to the current chat session or message prompt
   */
  const generateShareUrl = (optionalPrompt?: string, sessionIdOverride?: string) => {
    const targetUrl = new URL(window.location.origin + window.location.pathname);
    const resolvedSessionId = sessionIdOverride ?? (mode === 'private' ? currentSessionIdRef.current : undefined);
    if (mode === 'live') {
      targetUrl.searchParams.set('mode', 'live');
    } else if (resolvedSessionId) {
      targetUrl.searchParams.set('session', resolvedSessionId);
    }
    if (optionalPrompt) {
      targetUrl.searchParams.set('q', optionalPrompt.substring(0, 120));
    }
    targetUrl.searchParams.set('ref', 'share');
    return targetUrl.toString();
  };

  /**
   * Copies direct link to current chat session or triggers browser share sheet
   */
  const handleShareCurrentSession = async () => {
    triggerHaptic(20);
    if (mode === 'private' && messagesRef.current.some((m) => m.role === 'user')) {
      persistCurrentSessionToHistory(messagesRef.current, currentSessionIdRef.current);
    }

    const activeSessionId = currentSessionIdRef.current;
    const existingSession = chatSessionsRef.current.find((s) => s.id === activeSessionId);
    const sessionTitle =
      mode === 'live'
        ? 'Inans Live Circle'
        : existingSession?.title ||
          (messagesRef.current.some((m) => m.role === 'user')
            ? generateSmartSessionTitle(messagesRef.current)
            : 'Inans Chat Session');

    const url = generateShareUrl(undefined, mode === 'live' ? undefined : activeSessionId);
    const title = `${sessionTitle} — inans`;
    const text =
      mode === 'live'
        ? 'Join our live conversation on inans!'
        : `Direct link to "${sessionTitle}" on inans`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        const shareData = { title, text, url };
        if (!navigator.canShare || navigator.canShare(shareData)) {
          await navigator.share(shareData);
          setHeaderShareCopied(true);
          setTimeout(() => setHeaderShareCopied(false), 2000);
          setShareToast('Chat session shared!');
          setTimeout(() => setShareToast(null), 3000);
          return;
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = url;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setHeaderShareCopied(true);
      setTimeout(() => setHeaderShareCopied(false), 2000);
      setShareToast('Direct chat link copied to clipboard!');
      setTimeout(() => setShareToast(null), 3500);
    } catch {
      setShareToast('Failed to copy link. Please copy the URL from the address bar.');
      setTimeout(() => setShareToast(null), 3500);
    }
  };

  /**
   * Copies shareable link to clipboard and triggers native Web Share if available
   */
  const handleShareConversation = async (specificMessage?: string, messageId?: string) => {
    const url = generateShareUrl(specificMessage);
    const title = 'inans — Natural Intelligence & Live Companion';
    const text = specificMessage 
      ? `Check out this wisdom from inans: "${specificMessage.substring(0, 90)}..."` 
      : 'Connect with inans — Your Natural Intelligence companion!';

    // Try Native Mobile Share Sheet if available
    if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare && navigator.canShare({ url, title, text })) {
      try {
        await navigator.share({ title, text, url });
        if (messageId) {
          setCopiedMessageId(messageId);
          setTimeout(() => setCopiedMessageId(null), 2500);
        }
        setShareToast("Shared successfully!");
        setTimeout(() => setShareToast(null), 3000);
        return;
      } catch (err: any) {
        if (err.name === 'AbortError') return; // User simply closed the system share sheet
      }
    }

    // Direct Clipboard Copy
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = url;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        textArea.style.top = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }

      if (messageId) {
        setCopiedMessageId(messageId);
        setTimeout(() => setCopiedMessageId(null), 2500);
      }

      setShareToast("Shareable inans link copied to clipboard!");
      setTimeout(() => setShareToast(null), 3500);
    } catch (err) {
      setShareToast("Failed to copy link. Please copy URL from browser address bar.");
      setTimeout(() => setShareToast(null), 3500);
    }
  };

  const handleCopyMessage = async (text: string, messageId: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        textArea.style.top = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
      setCopiedMessageId(messageId);
      setTimeout(() => setCopiedMessageId(null), 2000);
      setShareToast("Message copied to clipboard!");
      setTimeout(() => setShareToast(null), 3000);
    } catch (err) {
      setShareToast("Could not copy message.");
      setTimeout(() => setShareToast(null), 3000);
    }
  };

  const handleExportChatTxt = () => {
    const sourceMessages = mode === 'live' ? liveMessages : messages;
    const hasExportableContent = sourceMessages.some(
      (m) =>
        m.role === 'user' ||
        m.role === 'other' ||
        (m.text && m.text.trim().length > 0 && !m.isGreeting)
    );
    if (!hasExportableContent) {
      setShareToast('Send a message first to export this chat.');
      setTimeout(() => setShareToast(null), 2500);
      return;
    }

    const existingSession = chatSessions.find((s) => s.id === currentSessionId);
    const resolvedTitle =
      mode === 'live'
        ? 'Inans Live Circle'
        : existingSession?.title || generateSmartSessionTitle(sourceMessages);

    const result = downloadChatSessionAsTxt(sourceMessages, {
      sessionId: mode === 'live' ? 'healing_circle' : currentSessionId,
      sessionTitle: resolvedTitle,
      userName: userName || userProfile?.name,
      cognitiveMode,
      createdAt: existingSession?.createdAt || sourceMessages[0]?.timestamp,
      updatedAt: existingSession?.updatedAt || sourceMessages[sourceMessages.length - 1]?.timestamp,
      source: mode === 'live' ? 'Live Community Circle' : 'Private Chat',
    });
    triggerHaptic(20);
    setShareToast(`Exported "${result.filename}"`);
    setTimeout(() => setShareToast(null), 3000);
  };

  const currentMessages = mode === 'private' ? messages : liveMessages;

  const moodColors: Record<string, string> = {
    calm: 'bg-[#fdfcf8]',
    happy: 'bg-[#fffbeb]',
    sad: 'bg-[#f0f9ff]',
    anxious: 'bg-[#fef2f2]',
    energetic: 'bg-[#fff7ed]',
    thoughtful: 'bg-[#fafaf9]'
  };

  return (
    <div className={cn(
      "min-h-screen text-[#3c3c3c] font-serif selection:bg-orange-100 transition-colors duration-1000 relative overflow-x-hidden",
      moodColors[currentMood] || moodColors.calm
    )}>
      {/* Dynamic Ambient Mood Glow layer */}
      <FloatingMoodAura mood={currentMood} />

      {/* Header & Interactive Top Quick-Action Bar */}
      {/* Header — Serene, Minimal, Single-Row Bar with prominent Live Voice & Menu ("The Curtain") */}
      <header className="fixed top-0 inset-x-0 w-full bg-white/95 backdrop-blur-md border-b border-stone-200/80 z-30 shadow-2xs">
        <div className="px-3 sm:px-6 py-2 sm:py-2.5 flex items-center justify-between gap-2 max-w-5xl mx-auto">
          {/* Left: Menu ("behind the curtain") + Brand Logo */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Menu Button ("The Curtain") */}
            <button
              id="header-main-menu-btn"
              onClick={() => {
                triggerHaptic(20);
                setShowMainMenu(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-900 hover:bg-stone-800 text-white transition-all shadow-xs active:scale-95 cursor-pointer shrink-0"
              title="Open inans Menu (Chat History, All Senses & Capabilities)"
              aria-label="Open inans menu"
            >
              <Menu className="w-4 h-4 text-orange-400" />
              <span className="text-xs font-bold font-sans">Menu</span>
              {chatSessions.length > 0 && (
                <span className="text-[10px] px-1.5 py-0.2 rounded-full font-bold bg-orange-500 text-white">
                  {chatSessions.length}
                </span>
              )}
            </button>

            {/* Restored 3D Logo at the Header Place */}
            <motion.div 
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                triggerHaptic(25);
                setIsReplayingSplash(true);
                setShowSplashScreen(true);
              }}
              title="Click to view inans 3D Animated Entrance"
              className="shrink-0 cursor-pointer"
            >
              <InansLogo3D size="sm" interactive={true} showAura={false} showSparkles={false} showSheen={true} />
            </motion.div>
            
            <div className="flex items-center gap-1.5 sm:gap-2">
              <h1 className="text-base sm:text-xl font-bold tracking-tight text-stone-800 font-sans">
                inans
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-50/80 border border-orange-100 text-[10px] font-sans font-medium text-orange-800">
                <span>{timeGreeting.icon}</span>
                <span>{timeGreeting.greeting}</span>
              </span>
            </div>
          </div>
          
          {/* Right: Live Voice & Chat Switcher (Prominent & Always Visible) + New Chat Button */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Prominent Mode Switcher: Chat vs Live Voice */}
            <div className="flex items-center bg-stone-100/90 p-0.5 sm:p-1 rounded-full border border-stone-200 shadow-2xs shrink-0">
              <button 
                id="header-mode-chat-btn"
                onClick={() => {
                  triggerHaptic(20);
                  setMode('private');
                }}
                className={cn(
                  "px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs font-sans font-bold transition-all flex items-center gap-1 sm:gap-1.5 cursor-pointer active:scale-95",
                  mode === 'private' ? "bg-white text-stone-900 shadow-xs border border-stone-200/50" : "text-stone-500 hover:text-stone-700"
                )}
                title="Private Text Conversation"
              >
                <MessageCircle className="w-3.5 h-3.5 text-stone-600" />
                <span className="hidden xs:inline">Chat</span>
              </button>
              
              <button 
                id="header-mode-voice-btn"
                onClick={() => {
                  triggerHaptic(25);
                  setMode('voice');
                  startVoiceSession();
                }}
                className={cn(
                  "px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs font-sans font-bold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 relative",
                  mode === 'voice' 
                    ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-xs" 
                    : "bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200/60"
                )}
                title="Enter Real-time Live Voice Conversation"
              >
                <Mic className={cn("w-3.5 h-3.5", mode === 'voice' ? "text-white animate-pulse" : "text-orange-600")} />
                <span>Live Voice</span>
                <span className={cn(
                  "w-2 h-2 rounded-full",
                  mode === 'voice' ? "bg-white animate-ping" : "bg-emerald-500 animate-pulse"
                )} />
              </button>
            </div>

            {/* Export Current Chat (.txt) & Quick New Chat Buttons */}
            {mode === 'private' && currentMessages.some(m => m.role === 'user') && (
              <button
                id="header-export-chat-btn"
                type="button"
                onClick={handleExportChatTxt}
                className="flex items-center gap-1 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs font-sans font-bold bg-white hover:bg-orange-50 text-stone-700 hover:text-orange-800 border border-stone-200/90 hover:border-orange-200 transition-all shadow-2xs cursor-pointer active:scale-95 shrink-0"
                title="Export current chat as a formatted .txt file"
                aria-label="Export current chat as text file"
              >
                <Download className="w-3.5 h-3.5 text-orange-600" />
                <span className="hidden sm:inline">Export .txt</span>
              </button>
            )}

            {mode === 'private' && (
              <button 
                id="header-new-chat-btn"
                onClick={() => {
                  triggerHaptic(25);
                  handleStartNewChat();
                }}
                className="flex items-center gap-1 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs font-sans font-bold bg-white hover:bg-orange-50 text-orange-800 border border-orange-200/80 transition-all shadow-2xs cursor-pointer active:scale-95 shrink-0"
                title="Start a fresh chat"
              >
                <Plus className="w-3.5 h-3.5 text-orange-600" />
                <span className="hidden sm:inline">New</span>
              </button>
            )}

            {/* Quick Share Icon Button for Current Chat Session */}
            <button
              id="header-share-chat-btn"
              type="button"
              onClick={handleShareCurrentSession}
              className={cn(
                "flex items-center justify-center h-8 w-8 sm:h-9 sm:w-9 rounded-full border transition-all shadow-2xs cursor-pointer active:scale-95 shrink-0",
                headerShareCopied
                  ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                  : "bg-white hover:bg-orange-50 text-stone-700 hover:text-orange-700 border-stone-200/90 hover:border-orange-200"
              )}
              title="Share or copy direct link to current chat session"
              aria-label="Share current chat session"
            >
              {headerShareCopied ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Share2 className="w-4 h-4 text-orange-600" />
              )}
            </button>

            {/* Creator Crown Badge for Inans Daniel */}
            {(userName?.toLowerCase().includes('inans') || userProfile?.name?.toLowerCase().includes('inans') || userProfile?.name?.toLowerCase().includes('daniel')) && (
              <button
                onClick={() => {
                  triggerHaptic(30);
                  setSettingsInitialTab('profile');
                  setShowSettingsModal(true);
                }}
                className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-sans font-bold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 transition-all shadow-2xs cursor-pointer shrink-0"
                title="Creator's Sanctum: Direct affinity active for Inans Daniel"
              >
                <Crown className="w-3.5 h-3.5 text-amber-600" />
                <span className="hidden md:inline text-[11px]">Creator</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Chat Container */}
      <main 
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="max-w-3xl mx-auto pt-16 sm:pt-18 pb-44 sm:pb-40 px-2.5 sm:px-4 min-h-[100dvh] flex flex-col relative w-full overflow-x-hidden"
      >
        {/* Drag & Drop File Overlay */}
        {isDraggingOver && mode === 'private' && (
          <div className="fixed inset-0 z-50 pointer-events-none bg-orange-950/20 backdrop-blur-xs flex items-center justify-center p-6">
            <div className="bg-white/95 border-2 border-dashed border-orange-500 rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl flex flex-col items-center gap-3 animate-in fade-in zoom-in-95">
              <div className="w-14 h-14 rounded-2xl bg-orange-100 flex items-center justify-center text-orange-600">
                <Upload className="w-7 h-7 animate-bounce" />
              </div>
              <div>
                <h3 className="text-base font-serif font-bold text-stone-800">Drop files here</h3>
                <p className="text-xs text-stone-500 mt-1">Attach photos, documents, PDFs, code, or CSVs to inans</p>
              </div>
            </div>
          </div>
        )}
        {/* Offline Status & Cache Notice Banner */}
        <AnimatePresence>
          {isOffline && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-4 bg-amber-50/90 border border-amber-200/80 rounded-2xl p-3.5 flex items-center justify-between gap-3 text-amber-900 shadow-sm"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
                <div className="text-xs font-sans">
                  <span className="font-bold">Offline Review Mode</span> — You are currently offline. Your previous conversation history is cached and accessible.
                </div>
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-amber-200/60 font-bold shrink-0">
                Cached Offline
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        {/* Care List Sidebar/Overlay */}
        <AnimatePresence>
          {showTodos && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="fixed inset-x-4 bottom-28 lg:inset-auto lg:right-6 lg:top-24 lg:w-80 bg-white border border-stone-100 rounded-[2rem] shadow-2xl p-6 z-20 max-h-[70vh] lg:max-h-none overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-stone-800">Care List</h3>
                <span className="text-[10px] uppercase tracking-widest text-orange-400 font-sans font-bold">
                  {todos.filter(t => !t.completed).length} Pending
                </span>
              </div>

              <form onSubmit={addTodo} className="mb-4">
                <input
                  type="text"
                  value={todoInput}
                  onChange={(e) => setTodoInput(e.target.value)}
                  placeholder="Add a gentle intention..."
                  className="w-full bg-stone-50 border border-stone-100 rounded-xl py-2 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-orange-100 transition-all"
                />
              </form>

              {/* inans Care suggestions */}
              <div className="mb-5">
                {suggestedIntentions.length > 0 ? (
                  <div className="bg-orange-50/40 border border-orange-100/30 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase tracking-widest text-orange-600 font-sans font-bold flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-orange-500" />
                        inans Suggestions
                      </span>
                      <button
                        onClick={() => setSuggestedIntentions([])}
                        className="text-[10px] text-stone-400 hover:text-stone-600 transition-colors"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="space-y-2">
                      {suggestedIntentions.map((suggestion, idx) => (
                        <div
                          key={`sugg-${idx}`}
                          className="flex items-center justify-between bg-white/60 hover:bg-white border border-stone-100 p-2 rounded-xl transition-all gap-2"
                        >
                          <span className="text-xs text-stone-600 flex-1">{suggestion}</span>
                          <button
                            onClick={() => {
                              const newTodo: Todo = {
                                id: `todo-${Date.now()}-${idx}`,
                                text: suggestion,
                                completed: false,
                                createdAt: new Date()
                              };
                              const nextTodos = [newTodo, ...todosRef.current];
                              todosRef.current = nextTodos;
                              setTodos(nextTodos);
                              if (cloudUserRef.current) {
                                syncTodoToCloud(cloudUserRef.current.uid, newTodo).catch(() => {});
                              }
                              setSuggestedIntentions(prev => prev.filter((_, i) => i !== idx));
                            }}
                            className="w-5 h-5 bg-orange-100 hover:bg-orange-500 text-orange-600 hover:text-white rounded-full flex items-center justify-center transition-all"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={generateSuggestedIntentions}
                    disabled={isSuggestingIntentions}
                    className="w-full py-2.5 border border-dashed border-stone-200 hover:border-orange-200 text-stone-500 hover:text-orange-500 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 bg-stone-50/30 hover:bg-orange-50/10"
                  >
                    {isSuggestingIntentions ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-500" />
                        Creating gentle suggestions...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-orange-400" />
                        Ask inans for gentle suggestions
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="space-y-3 max-h-[250px] lg:max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
                {todos.length === 0 ? (
                  <p className="text-center text-stone-400 text-xs italic py-4">No intentions set yet. Take your time.</p>
                ) : (
                  todos.map(todo => (
                    <motion.div
                      key={todo.id}
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex items-center gap-3 group"
                    >
                      <button
                        onClick={() => toggleTodo(todo.id)}
                        className={cn(
                          "w-5 h-5 rounded-full border flex items-center justify-center transition-all",
                          todo.completed ? "bg-orange-500 border-orange-500 text-white" : "border-stone-200 hover:border-orange-300"
                        )}
                      >
                        {todo.completed && <Check className="w-3 h-3 text-white" />}
                      </button>
                      <span className={cn(
                        "flex-1 text-sm transition-all",
                        todo.completed ? "text-stone-300 line-through" : "text-stone-600"
                      )}>
                        {todo.text}
                      </span>
                      <button
                        onClick={() => removeTodo(todo.id)}
                        className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 text-stone-300 hover:text-red-400 transition-all"
                      >
                        <PhoneOff className="w-3 h-3" />
                      </button>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          )}
          {showJourney && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="fixed inset-x-4 bottom-28 lg:inset-auto lg:right-6 lg:top-24 lg:w-80 bg-white border border-stone-100 rounded-[2rem] shadow-2xl p-6 z-20 max-h-[70vh] lg:max-h-none overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-stone-800">My Journey</h3>
                <span className="text-[10px] uppercase tracking-widest text-orange-400 font-sans font-bold">
                  {moodHistory.length} Check-ins
                </span>
              </div>

              <p className="text-stone-400 text-xs mb-4">
                A reflection of your emotional path and natural rhythm over time.
              </p>

              {/* Stats Section */}
              {moodHistory.length > 0 && (
                <div className="mb-6 p-4 bg-stone-50 rounded-2xl space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400">Mood Summary</h4>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {['calm', 'happy', 'sad', 'anxious', 'energetic', 'thoughtful'].map(moodType => {
                      const count = moodHistory.filter(h => h.mood === moodType).length;
                      if (count === 0) return null;
                      return (
                        <div key={moodType} className="flex items-center justify-between text-xs font-sans">
                          <span className="capitalize text-stone-600 font-medium">{moodType}</span>
                          <span className="bg-orange-100/50 text-orange-600 px-1.5 py-0.5 rounded-full font-bold">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* inans Journey Synthesis */}
              {moodHistory.length > 0 && (
                <div className="mb-6 p-4 bg-gradient-to-tr from-amber-50/50 to-orange-50/50 rounded-2xl border border-orange-100/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-orange-600 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-orange-500" />
                      inans Path Synthesis
                    </h4>
                    {journeyInsight && (
                      <button
                        onClick={synthesizeJourney}
                        disabled={isGeneratingInsight}
                        className="text-[10px] text-orange-400 hover:text-orange-500 font-bold hover:underline transition-colors disabled:opacity-50"
                      >
                        Recalculate
                      </button>
                    )}
                  </div>

                  {isGeneratingInsight ? (
                    <div className="flex flex-col items-center py-4 space-y-2">
                      <Loader2 className="w-5 h-5 text-orange-500 animate-spin" />
                      <p className="text-[11px] text-stone-500 italic text-center animate-pulse">
                        Listening to your heart's timeline...
                      </p>
                    </div>
                  ) : journeyInsight ? (
                    <div className="space-y-2.5">
                      <div className="inline-flex items-center gap-1.5 bg-orange-100/50 text-orange-700 px-2.5 py-1 rounded-full text-[10px] font-sans font-bold uppercase tracking-wider">
                        <Heart className="w-3 h-3 text-orange-500 fill-orange-500" />
                        {journeyInsight.energy}
                      </div>
                      <p className="text-xs text-stone-600 leading-relaxed italic">
                        "{journeyInsight.analysis}"
                      </p>
                      <div className="text-[10px] bg-white/70 p-2.5 rounded-xl border border-stone-100 text-stone-500 leading-relaxed">
                        <span className="font-bold text-stone-700 block mb-0.5">Path Forward:</span>
                        {journeyInsight.recommendation}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-stone-500 text-xs leading-relaxed">
                        Allow inans to analyze your emotional timeline and synthesize a compassionate path forward.
                      </p>
                      <button
                        onClick={synthesizeJourney}
                        className="w-full py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl text-xs font-bold font-sans hover:from-orange-600 hover:to-amber-600 transition-all shadow-sm flex items-center justify-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Synthesize My Path
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Timeline feed */}
              <div className="space-y-3 max-h-[200px] lg:max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {moodHistory.length === 0 ? (
                  <p className="text-center text-stone-400 text-xs italic py-8 leading-relaxed">
                    No emotional markers left yet. Keep talking to inans to map your path.
                  </p>
                ) : (
                  moodHistory.slice().reverse().map((item, idx) => (
                    <div
                      key={`journey-${item.timestamp}-${item.mood}-${idx}`}
                      className="flex items-start gap-3 border-l border-stone-100 pl-3 pb-3 relative last:pb-0"
                    >
                      <div className={cn(
                        "w-2.5 h-2.5 rounded-full absolute -left-[5.5px] top-1",
                        item.mood === 'calm' ? "bg-orange-400" :
                        item.mood === 'happy' ? "bg-amber-400" :
                        item.mood === 'sad' ? "bg-sky-400" :
                        item.mood === 'anxious' ? "bg-emerald-400" :
                        item.mood === 'energetic' ? "bg-orange-500" : "bg-purple-400"
                      )} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold capitalize text-stone-700">{item.mood}</span>
                          <span className="text-[9px] text-stone-400 font-sans">
                            {formatMessageTime(item.timestamp)}
                          </span>
                        </div>
                        <p className="text-[10px] text-stone-400 mt-0.5">
                          {formatSafeDate(item.timestamp)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {moodHistory.length > 0 && (
                confirmClearJourney ? (
                  <div className="mt-6 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMoodHistory([]);
                        localStorage.removeItem('inans_mood_history');
                        syncProfileStateToCloud({ moodHistory: [] });
                        setConfirmClearJourney(false);
                      }}
                      className="flex-1 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl text-xs font-bold font-sans transition-all cursor-pointer"
                    >
                      Confirm Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearJourney(false)}
                      className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-600 rounded-xl text-xs font-semibold font-sans transition-all cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearJourney(true)}
                    className="w-full mt-6 py-2 bg-stone-50 hover:bg-red-50 text-stone-400 hover:text-red-500 rounded-xl text-xs font-bold font-sans transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear Journey History
                  </button>
                )
              )}
            </motion.div>
          )}

          {showBreathing && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="fixed inset-x-4 bottom-28 lg:inset-auto lg:right-6 lg:top-24 lg:w-80 bg-white border border-stone-100 rounded-[2rem] shadow-2xl p-6 z-20 max-h-[70vh] lg:max-h-none overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-stone-800">Breathing Space</h3>
                <span className="text-[10px] uppercase tracking-widest text-orange-400 font-sans font-bold">
                  Guided Mind
                </span>
              </div>

              <p className="text-stone-400 text-xs mb-4">
                Settle your mind and align with your natural rhythm through gentle breathing cycles.
              </p>

              {/* Mindfulness Stats Bar */}
              <div className="grid grid-cols-2 gap-3 mb-5 bg-orange-50/40 p-3 rounded-2xl border border-orange-100/30">
                <div className="flex items-center gap-2">
                  <Flame className="w-4.5 h-4.5 text-orange-500 fill-orange-100" />
                  <div className="flex flex-col">
                    <span className="text-[9px] text-stone-400 font-sans uppercase font-bold leading-none">Daily Streak</span>
                    <span className="text-xs font-bold text-stone-700">{breathingStreak} {breathingStreak === 1 ? 'day' : 'days'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 border-l border-orange-100/50 pl-3">
                  <Trophy className="w-4.5 h-4.5 text-amber-500 fill-amber-50" />
                  <div className="flex flex-col">
                    <span className="text-[9px] text-stone-400 font-sans uppercase font-bold leading-none">Mindful Time</span>
                    <span className="text-xs font-bold text-stone-700">{breathingTotalMinutes} {breathingTotalMinutes === 1 ? 'min' : 'mins'}</span>
                  </div>
                </div>
              </div>

              {/* Interactive Breathing Visualizer */}
              <div className="flex flex-col items-center justify-center py-6 bg-stone-50/50 rounded-3xl border border-stone-100 mb-6">
                <div className="relative w-36 h-36 flex items-center justify-center">
                  {/* Outer Pulsing Glow */}
                  <motion.div
                    animate={{
                      scale: (breathingPhase === 'Inhale' || breathingPhase === 'Hold') ? 1.5 : 1.0,
                    }}
                    transition={{
                      duration: breathingPhase === 'Inhale' 
                        ? (breathingTechnique === 'coherent' ? 5 : 4) 
                        : breathingPhase === 'Hold' 
                        ? (breathingTechnique === '478' ? 7 : 4) 
                        : breathingPhase === 'Exhale' 
                        ? (breathingTechnique === 'coherent' ? 5 : breathingTechnique === '478' ? 8 : 4) 
                        : 4,
                      ease: "easeInOut"
                    }}
                    className="absolute inset-0 bg-orange-100/40 rounded-full blur-xl animate-pulse"
                  />
                  {/* Concentric Guide Ring */}
                  <div className="absolute inset-2 border-2 border-stone-100 border-dashed rounded-full" />
                  
                  {/* Animated Core Circle */}
                  <motion.div
                    animate={{
                      scale: (breathingPhase === 'Inhale' || breathingPhase === 'Hold') ? 1.3 : 1.0,
                    }}
                    transition={{
                      duration: breathingPhase === 'Inhale' 
                        ? (breathingTechnique === 'coherent' ? 5 : 4) 
                        : breathingPhase === 'Hold' 
                        ? (breathingTechnique === '478' ? 7 : 4) 
                        : breathingPhase === 'Exhale' 
                        ? (breathingTechnique === 'coherent' ? 5 : breathingTechnique === '478' ? 8 : 4) 
                        : 4,
                      ease: "easeInOut"
                    }}
                    className="w-24 h-24 bg-gradient-to-tr from-orange-400 to-amber-300 rounded-full flex flex-col items-center justify-center shadow-lg text-white"
                  >
                    <span className="text-[10px] font-sans font-bold tracking-wider uppercase opacity-80">
                      {breathingPhase}
                    </span>
                    <span className="text-2xl font-sans font-bold">
                      {breathingTimer}s
                    </span>
                  </motion.div>
                </div>
                
                <p className="text-stone-500 font-sans font-medium text-xs mt-6 text-center h-4">
                  {breathingPhase === 'Inhale' ? 'Breathe in slowly...' :
                   breathingPhase === 'Hold' ? 'Hold the fullness...' :
                   breathingPhase === 'Exhale' ? 'Let it go gently...' : 'Rest and reset...'}
                </p>
              </div>

              {/* Technique Selector */}
              <div className="space-y-2 mb-6">
                <h4 className="text-[10px] uppercase tracking-widest text-stone-400 font-sans font-bold">Select Technique</h4>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['box', 'coherent', '478'] as const).map((tech) => (
                    <button
                      key={tech}
                      onClick={() => {
                        setBreathingTechnique(tech);
                        setBreathingPhase('Inhale');
                      }}
                      className={cn(
                        "py-1.5 px-2 rounded-xl text-[10px] font-sans font-bold uppercase tracking-wider transition-all border",
                        breathingTechnique === tech
                          ? "bg-orange-500 border-orange-500 text-white shadow-sm"
                          : "bg-white border-stone-100 text-stone-400 hover:border-stone-200 hover:text-stone-600"
                      )}
                    >
                      {tech === 'box' ? 'Box' : tech === 'coherent' ? 'Coherent' : '4-7-8'}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-stone-400 leading-relaxed italic pt-1">
                  {breathingTechnique === 'box' ? 'Equal parts inhale, hold, exhale, hold (Calms nervous system)' :
                   breathingTechnique === 'coherent' ? '5s Inhale, 5s Exhale (Balances heart rate & emotions)' :
                   '4s Inhale, 7s Hold, 8s Exhale (Excellent for anxiety or sleep preparation)'}
                </p>
              </div>

              {/* Soundscapes Control Panel */}
              <div className="space-y-3 pt-4 border-t border-stone-100">
                <div className="flex items-center justify-between">
                  <h4 className="text-[10px] uppercase tracking-widest text-stone-400 font-sans font-bold flex items-center gap-1.5">
                    <Music className="w-3 h-3 text-stone-400" />
                    Ambient Sounds
                  </h4>
                  <button
                    onClick={() => setIsMuted(!isMuted)}
                    className={cn(
                      "p-1 rounded-full hover:bg-stone-50 transition-colors",
                      isMuted ? "text-stone-400" : "text-orange-500"
                    )}
                  >
                    {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {AMBIENT_SOUNDS.map((sound) => (
                    <button
                      key={sound.id}
                      onClick={() => {
                        setCurrentSound(sound);
                        setIsMuted(false);
                      }}
                      className={cn(
                        "py-1.5 px-2.5 rounded-xl text-xs font-sans font-medium transition-all text-left flex items-center gap-1.5 border",
                        currentSound.id === sound.id && !isMuted
                          ? "bg-orange-50 border-orange-100 text-orange-600"
                          : "bg-white border-stone-100 text-stone-500 hover:bg-stone-50"
                      )}
                    >
                      <div className={cn(
                        "w-1.5 h-1.5 rounded-full",
                        currentSound.id === sound.id && !isMuted ? "bg-orange-500 animate-pulse" : "bg-stone-300"
                      )} />
                      {sound.name}
                    </button>
                  ))}
                </div>

                {/* Volume Slider */}
                {!isMuted && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between text-[9px] text-stone-400 font-sans">
                      <span>Volume</span>
                      <span>{Math.round(soundVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={soundVolume}
                      onChange={(e) => setSoundVolume(parseFloat(e.target.value))}
                      className="w-full accent-orange-500 h-1 bg-stone-100 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex-1 space-y-8">
          {mode === 'voice' && (
            <LiveVoiceCompanion
              isVoiceActive={isVoiceActive}
              voiceStatus={voiceStatus}
              voiceActivity={voiceActivity}
              voiceVolume={voiceVolume}
              voiceFrequencies={voiceFrequencies}
              resonance={resonance}
              isMicMuted={isMicMuted}
              isSpeaking={isSpeaking || isLiveSpeaking}
              selectedVoice={selectedGeminiVoice}
              cognitiveMode={cognitiveMode}
              transcripts={voiceTranscripts}
              onToggleMute={() => setIsMicMuted(!isMicMuted)}
              onStartVoice={(voiceName) => startVoiceSession(voiceName)}
              onStopVoice={() => stopVoiceSession('', false)}
              onInterruptSpeaking={handleInterruptVoiceSpeaking}
              onSelectVoice={(voiceName) => {
                applyVoicePersonaChange(voiceName, { restartLiveIfActive: true, delayLiveMs: 0 });
              }}
              onSelectMode={handleSelectVoiceMode}
              onSendTextInput={handleSendVoiceTextInput}
              onSendVideoFrame={handleSendVoiceVideoFrame}
              onSaveTranscriptToChat={handleSaveVoiceTranscriptToChat}
              onBackToChat={() => setMode('private')}
            />
          )}

          {mode !== 'voice' && (
            <>
              {currentMessages.some(m => m.role === 'user') && (
                <>
                  <DailyAffirmationBanner
                    affirmation={dailyAffirmation}
                    onOpenModal={() => {
                      setShowAffirmations(true);
                      setShowJourney(false);
                      setShowTodos(false);
                      setShowBreathing(false);
                    }}
                    onSpeak={speakMessage}
                    isSpeaking={isSpeaking}
                    onStopSpeaking={stopSpeaking}
                  />
                </>
              )}


              {/* Empty Chat State with 3D Animated Logo and Dynamic Gemini-Style Welcoming Message */}
              {(!currentMessages.some(m => m.role === 'user')) && (
                <EmptyChatState
                  userName={userName}
                  isTyping={input.trim().length > 0}
                  selectedMode={cognitiveMode}
                  onSelectMode={(m) => {
                    setCognitiveMode(m);
                    try { localStorage.setItem('inans_cognitive_mode', m); } catch {}
                    syncProfileStateToCloud({ cognitiveMode: m });
                  }}
                  onQuickPrompt={(prompt) => {
                    void handleSendMessage(undefined, prompt);
                  }}
                  onStartVoice={() => {
                    void startVoiceSession();
                  }}
                  onOpenSplash={() => {
                    setIsReplayingSplash(true);
                    setShowSplashScreen(true);
                  }}
                />
              )}

              <AnimatePresence initial={false}>
            {currentMessages.some(m => m.role === 'user') && (() => {
              const visibleMessages = currentMessages.filter(msg =>
                msg.text.trim().length > 0 ||
                Boolean(msg.thoughts && msg.thoughts.trim().length > 0) ||
                Boolean(msg.taskSteps && msg.taskSteps.length > 0) ||
                Boolean(msg.toolsUsed && msg.toolsUsed.some((t) => t.tool !== 'knowledge_domain' && t.tool !== 'inans_app')) ||
                (msg.attachments && msg.attachments.length > 0) ||
                (msg.generatedImages && msg.generatedImages.length > 0) ||
                msg.isGeneratingImage
              );
              return visibleMessages.map((msg, idx) => {
                const isMsgStreaming =
                  mode === 'private' &&
                  isLoading &&
                  msg.role === 'model' &&
                  idx === visibleMessages.length - 1;
                const isEditingThis =
                  mode === 'private' &&
                  msg.role === 'user' &&
                  editingMessageId === msg.id;
                return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}
                transition={{ 
                  duration: 0.38, 
                  ease: [0.16, 1, 0.3, 1] 
                }}
                className={cn(
                  "flex gap-2.5 sm:gap-4 group w-full min-w-0",
                  msg.role === 'user' ? "flex-row-reverse" : "flex-row"
                )}
              >
                <div className={cn(
                  "w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 sm:mt-1 transition-transform group-hover:scale-105 duration-300 overflow-hidden",
                  msg.role === 'user' ? "bg-stone-100 text-stone-500" : 
                  msg.role === 'model' ? "ring-2 ring-orange-100/50" : "bg-stone-50 text-stone-400"
                )}>
                  {msg.role === 'user' ? <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : 
                   msg.role === 'model' ? <img src={inansProfile} alt="inans avatar" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.src = '/icon-192.jpg'; }} referrerPolicy="no-referrer" /> : <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                </div>
                <div className={cn(
                  "space-y-1 min-w-0 flex-1",
                  msg.role === 'user'
                    ? (isEditingThis ? "w-full max-w-[92%] sm:max-w-[82%] text-right ml-auto" : "max-w-[85%] sm:max-w-[80%] text-right ml-auto")
                    : "w-full max-w-[96%] sm:max-w-[90%] text-left mr-auto"
                )}>
                  {msg.userName && (
                    <p className="text-[10px] text-stone-400 font-sans px-1 font-bold uppercase tracking-wider">
                      {msg.userName}
                    </p>
                  )}
                  <div className={cn(
                    "text-left min-w-0 rounded-2xl responsive-message-text leading-relaxed shadow-2xs border transition-all duration-300 group-hover:shadow-xs relative break-words [overflow-wrap:anywhere] [word-break:break-word]",
                    msg.role === 'user' 
                      ? (isEditingThis
                          ? "block w-full bg-white border-orange-200 text-stone-800 rounded-tr-xs p-3 sm:p-4"
                          : "inline-block w-fit bg-stone-50/70 border-stone-200/60 text-stone-700 rounded-tr-xs px-3.5 py-2.5 sm:px-5 sm:py-3.5")
                      : msg.role === 'model' && msg.id.startsWith('model-error-')
                      ? "block w-full bg-rose-50/60 border-rose-200/80 text-stone-800 rounded-tl-xs px-3 py-2.5 sm:px-5 sm:py-3.5"
                      : msg.role === 'model'
                      ? "block w-full bg-orange-50/50 border-orange-100/60 text-stone-800 rounded-tl-xs px-3 py-2.5 sm:px-5 sm:py-3.5"
                      : "block w-full bg-stone-50/40 border-stone-100/40 text-stone-600 rounded-tl-xs px-3 py-2.5 sm:px-5 sm:py-3.5"
                  )}>
                    {isEditingThis ? (
                      <div className="space-y-2.5 font-sans">
                        <textarea
                          value={editingMessageText}
                          onChange={(e) => setEditingMessageText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              e.preventDefault();
                              handleCancelEditMessage();
                            } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                              e.preventDefault();
                              void handleSaveEditedMessage(msg.id);
                            }
                          }}
                          rows={Math.min(Math.max(editingMessageText.split('\n').length, 2), 8)}
                          autoFocus
                          className="w-full rounded-xl border border-stone-200 bg-stone-50/60 px-3 py-2 text-sm sm:text-base text-stone-800 focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-300 resize-y"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={handleCancelEditMessage}
                            className="px-3 py-1 rounded-lg text-xs font-medium text-stone-500 hover:text-stone-800 hover:bg-stone-100 transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleSaveEditedMessage(msg.id)}
                            disabled={!editingMessageText.trim() && !(msg.attachments && msg.attachments.length > 0)}
                            className="px-3 py-1 rounded-lg text-xs font-semibold bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-40 transition-colors cursor-pointer"
                          >
                            Save & Send
                          </button>
                        </div>
                      </div>
                    ) : (
                    <>
                    {msg.role === 'model' && msg.taskSteps && msg.taskSteps.length > 0 && (
                      <TaskStepsChecklist steps={msg.taskSteps} isStreaming={isMsgStreaming} />
                    )}
                    {msg.role === 'model' && msg.toolsUsed && msg.toolsUsed.length > 0 && (
                      <AgentActivityTrace
                        tools={msg.toolsUsed}
                        onOpenWorkspaceAuth={() => {
                          connectGoogleWorkspace().catch(() => {});
                        }}
                        onConfirmWorkspaceAction={(conf) => setPendingWorkspaceConfirm(conf)}
                      />
                    )}
                    {(() => {
                      const visibleTools = (msg.role === 'model' && msg.toolsUsed ? msg.toolsUsed : []).filter(isPrimaryVisibleTool);
                      if (visibleTools.length === 0) return null;
                      return (
                        <div className="mb-2 space-y-1.5">
                          {visibleTools.map((toolItem, tIdx) => (
                            <ToolInvocationCard
                              key={toolItem.id || `${msg.id}-tool-${tIdx}`}
                              tool={toolItem}
                              onOpenWorkspaceAuth={() => {
                                connectGoogleWorkspace().catch(() => {});
                              }}
                              onConfirmWorkspaceAction={(conf) => setPendingWorkspaceConfirm(conf)}
                            />
                          ))}
                        </div>
                      );
                    })()}
                    <FormattedMessage 
                      content={msg.text} 
                      role={msg.role} 
                      citations={msg.citations} 
                      toolsUsed={msg.toolsUsed}
                      nativeThoughts={msg.thoughts}
                      attachments={msg.attachments} 
                      generatedImages={msg.generatedImages}
                      isGeneratingImage={msg.isGeneratingImage}
                      imagePrompt={msg.imagePrompt}
                      visualFeedback={msg.visualFeedback}
                      hasUploadError={msg.hasUploadError}
                      isRetrying={msg.isRetrying}
                      isErrorMessage={msg.role === 'model' && msg.id.startsWith('model-error-')}
                      canRetry={!isLoading}
                      isStreaming={isMsgStreaming}
                      isRemembered={msg.isRemembered || isMessageRemembered(msg.id, msg.text)}
                      onRetryAttachment={(attId, att) => handleRetryAttachment(msg.id, attId, att)}
                      onRetryMessage={() => handleRetryMessage(msg.id)}
                      isSpeakingMessage={speakingMessageId === msg.id && isSpeaking}
                      activeSentenceText={speakingMessageId === msg.id ? (activeSpokenSentence || undefined) : undefined}
                      voiceSpeed={voiceSpeed}
                      onChangeVoiceSpeed={handleVoiceSpeedChange}
                      onStopSpeaking={stopSpeaking}
                      voiceCommunicationStyle={voiceCommunicationStyle}
                      onCalmVoice={handleCalmVoice}
                      onChangeVoiceCommunicationStyle={handleChangeVoiceCommunicationStyle}
                      onRemixImage={handleRemixImage}
                      canSubmitVisualFeedback={!isLoading}
                      visualFeedbackStatusByUrl={visualFeedbackStatuses}
                      onSubmitVisualFeedback={(correctivePrompt, payload) => {
                        const requestId = `vf-req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
                        if (payload.sourceImageUrl) {
                          setVisualFeedbackStatuses((prev) => ({
                            ...prev,
                            [payload.sourceImageUrl]: {
                              requestId,
                              sourceMessageId: msg.id,
                              sourceImageUrl: payload.sourceImageUrl,
                              phase: 'sending',
                              statusText: 'Sending visual correction prompt to Inans...',
                              updatedAt: Date.now(),
                              promptSummary: correctivePrompt.slice(0, 140),
                            }
                          }));
                        }
                        handleSendMessage(undefined, correctivePrompt, {
                          isImageRequest: true,
                          visualFeedback: payload,
                          visualFeedbackRequestId: requestId,
                        });
                      }}
                    />
                    </>
                    )}
                  </div>
                  {msg.role === 'model' && (
                    <div className="flex flex-wrap items-center justify-between gap-1 px-1 pt-0.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <MessageReactions
                          messageId={msg.id}
                          reactions={msg.reactions}
                          userReaction={msg.userReaction}
                          onToggleReaction={handleToggleReaction}
                        />
                        <div className="flex items-center gap-0.5 border-l border-stone-200 pl-1.5 ml-0.5">
                          {speakingMessageId === msg.id && isSpeaking ? (
                            <button 
                              onClick={stopSpeaking}
                              className="p-1 rounded-full bg-orange-100 text-orange-600 hover:bg-orange-200 transition-colors shadow-2xs cursor-pointer animate-pulse"
                              title="Stop listening"
                            >
                              <Square className="w-3 h-3 fill-current" />
                            </button>
                          ) : (
                            <button 
                              onClick={() => speakMessage(msg.text, msg.id, { mood: msg.mood })}
                              className="p-1 rounded-full hover:bg-orange-100 text-stone-400 hover:text-orange-500 transition-colors cursor-pointer"
                              title="Listen to inans read like human"
                            >
                              <Volume2 className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            onClick={() => handleCopyMessage(msg.text, msg.id)}
                            className="p-1 rounded-full hover:bg-orange-100 text-stone-400 hover:text-orange-500 transition-colors cursor-pointer"
                            title="Copy response text"
                          >
                            {copiedMessageId === msg.id ? (
                              <Check className="w-3 h-3 text-emerald-500" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                          <button
                            onClick={() => handleShareConversation(msg.text, msg.id)}
                            className="p-1 rounded-full hover:bg-orange-100 text-stone-400 hover:text-orange-500 transition-colors cursor-pointer"
                            title="Share this inans link"
                          >
                            <Share2 className="w-3 h-3" />
                          </button>
                          {/* Implant into Inans Permanent Memory */}
                          <button
                            onClick={() => handleToggleRememberMessage(msg)}
                            className={cn(
                              "p-1 rounded-full transition-colors cursor-pointer",
                              (msg.isRemembered || isMessageRemembered(msg.id, msg.text))
                                ? "bg-amber-100 text-amber-600 hover:bg-amber-200"
                                : "hover:bg-amber-50 text-stone-400 hover:text-amber-600"
                            )}
                            title={(msg.isRemembered || isMessageRemembered(msg.id, msg.text)) ? "Held in Inans Memory — Click to remove" : "Implant message into Inans permanent memory"}
                          >
                            <Bookmark className={cn("w-3 h-3", (msg.isRemembered || isMessageRemembered(msg.id, msg.text)) && "fill-amber-500 text-amber-600")} />
                          </button>
                          {/* Try Again / Regenerate Response */}
                          {!msg.id.startsWith('model-error-') && (
                            <button
                              type="button"
                              onClick={() => handleRetryMessage(msg.id)}
                              disabled={isLoading}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full hover:bg-orange-100 text-stone-500 hover:text-orange-600 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-sans font-medium"
                              title="Try again — regenerate this response"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span className="hidden xs:inline">Try again</span>
                            </button>
                          )}
                          {/* Delete Message Button */}
                          <button
                            onClick={() => handleDeleteCurrentMessage(msg.id)}
                            className="p-1 rounded-full hover:bg-rose-50 text-stone-400 hover:text-rose-600 transition-colors cursor-pointer"
                            title="Delete this message"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <p className="text-[10px] text-stone-400 font-sans whitespace-nowrap">
                        {formatMessageTime(msg.timestamp)}
                      </p>
                    </div>
                  )}
                  {msg.role !== 'model' && (
                    <div className="flex items-center justify-end gap-1.5 px-1 pt-0.5">
                      {msg.role === 'user' && mode === 'private' && !isEditingThis && (
                        <button
                          type="button"
                          onClick={() => handleStartEditMessage(msg)}
                          disabled={isLoading}
                          className="p-1 rounded-full hover:bg-stone-100 text-stone-400 hover:text-stone-700 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          title="Edit and resend"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                      )}
                      {msg.role === 'user' && (
                        <button
                          type="button"
                          onClick={() => handleRetryMessage(msg.id)}
                          disabled={isLoading}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full hover:bg-orange-100/80 text-stone-500 hover:text-orange-600 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-sans font-medium"
                          title="Try sending this message again"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Try again</span>
                        </button>
                      )}
                      {/* Implant into Inans Permanent Memory */}
                      <button
                        onClick={() => handleToggleRememberMessage(msg)}
                        className={cn(
                          "p-1 rounded-full transition-colors cursor-pointer",
                          (msg.isRemembered || isMessageRemembered(msg.id, msg.text))
                            ? "bg-amber-100 text-amber-600 hover:bg-amber-200"
                            : "hover:bg-amber-50 text-stone-400 hover:text-amber-600"
                        )}
                        title={(msg.isRemembered || isMessageRemembered(msg.id, msg.text)) ? "Held in Inans Memory — Click to remove" : "Implant question into Inans permanent memory"}
                      >
                        <Bookmark className={cn("w-3 h-3", (msg.isRemembered || isMessageRemembered(msg.id, msg.text)) && "fill-amber-500 text-amber-600")} />
                      </button>
                      <button
                        onClick={() => handleCopyMessage(msg.text, msg.id)}
                        className="p-1 rounded-full hover:bg-stone-100 text-stone-400 hover:text-stone-600 transition-colors cursor-pointer"
                        title="Copy question text"
                      >
                        {copiedMessageId === msg.id ? (
                          <Check className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                      <button
                        onClick={() => handleDeleteCurrentMessage(msg.id)}
                        className="p-1 rounded-full hover:bg-rose-50 text-stone-400 hover:text-rose-600 transition-colors cursor-pointer"
                        title="Delete this question"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <p className="text-[10px] text-stone-400 font-sans px-1">
                        {formatMessageTime(msg.timestamp)}
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
                );
              });
            })()}
          </AnimatePresence>

          {/* inans is thinking / executing tool real-time indicator */}
          <AnimatePresence>
            {mode === 'private' && isLoading && (() => {
              const latestModelMsg = [...currentMessages].reverse().find((m) => m.role === 'model');
              const runningTool = latestModelMsg?.toolsUsed
                ?.slice()
                .reverse()
                .find((t) => t.status === 'running');
              const hasStartedStreaming = Boolean(
                latestModelMsg && (
                  latestModelMsg.text.trim().length > 0 ||
                  Boolean(latestModelMsg.thoughts && latestModelMsg.thoughts.trim().length > 0) ||
                  Boolean(latestModelMsg.taskSteps && latestModelMsg.taskSteps.length > 0)
                )
              );
              return (
                <InansThinkingIndicator
                  avatarSrc={inansProfile}
                  cognitiveMode={cognitiveMode}
                  activeTool={runningTool}
                  isGeneratingImage={Boolean(latestModelMsg?.isGeneratingImage)}
                  hasStartedStreaming={hasStartedStreaming}
                />
              );
            })()}
          </AnimatePresence>
          {/* Generous clearance spacer so tall fixed footer never obscures the end of any response */}
          <div className="h-32 sm:h-28 w-full shrink-0" aria-hidden="true" />
          <div ref={messagesEndRef} />
        </>
      )}
    </div>
  </main>

      {/* Input Area (Only in Private Chat mode) */}
      {mode === 'private' && showScrollToBottom && (
        <div className="fixed bottom-36 sm:bottom-32 right-4 sm:right-8 z-30">
          <button
            type="button"
            onClick={() => {
              isNearBottomRef.current = true;
              setShowScrollToBottom(false);
              scrollToBottom(true);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-stone-900/90 hover:bg-stone-800 text-white text-xs font-sans font-semibold shadow-lg border border-stone-700/70 backdrop-blur-md transition-all cursor-pointer active:scale-95"
            title="Jump to latest response"
          >
            <ArrowDown className="w-3.5 h-3.5 text-orange-400" />
            <span>Jump to latest</span>
          </button>
        </div>
      )}
      {mode === 'private' && (
        <footer className="fixed bottom-0 inset-x-0 w-full bg-gradient-to-t from-[#fdfcf8] via-[#fdfcf8]/95 via-75% to-transparent pt-3 pb-4 px-4 z-20 backdrop-blur-xs">
          <div className="max-w-3xl mx-auto relative space-y-2">
            {/* Attachment Validation Warning / Error Notification */}
          <AnimatePresence>
            {attachmentWarning && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                className="flex items-center justify-between gap-2.5 py-2 px-3.5 bg-amber-50/95 border border-amber-200/90 rounded-2xl text-xs text-amber-900 shadow-sm backdrop-blur-md"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="leading-snug text-[11px] sm:text-xs font-medium">{attachmentWarning}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachmentWarning(null)}
                  className="p-1 rounded-lg text-amber-600 hover:text-amber-900 hover:bg-amber-100/70 transition-colors shrink-0 cursor-pointer"
                  title="Dismiss warning"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Processing Indicator during File Reading & Compression */}
          {isUploadingFiles && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 py-1.5 px-3 bg-orange-50/95 border border-orange-200/80 rounded-2xl text-xs text-orange-800 shadow-2xs backdrop-blur-md"
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-600 shrink-0" />
              <span className="text-[11px] sm:text-xs font-medium">Validating and processing attachments...</span>
            </motion.div>
          )}

          {/* Pending Attachments Preview Strip */}
          {mode === 'private' && pendingAttachments.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 overflow-x-auto py-2 px-2.5 bg-white/95 border border-orange-200/70 rounded-2xl shadow-sm backdrop-blur-xs no-scrollbar"
            >
              {pendingAttachments.map((att) => {
                const isImg = att.type.startsWith('image/');
                const isPdf = att.type === 'application/pdf' || att.name.toLowerCase().endsWith('.pdf');
                const isCsv = att.type.includes('csv') || att.name.toLowerCase().endsWith('.csv');
                const isCode = !isImg && !isPdf && !isCsv && (att.type.includes('json') || att.type.includes('xml') || att.name.includes('.'));

                return (
                  <div
                    key={att.id}
                    className="relative flex items-center gap-2 px-2.5 py-1.5 bg-orange-50/80 border border-orange-200/80 hover:border-orange-300 rounded-xl text-xs shrink-0 group transition-all"
                  >
                    {isImg ? (
                      <img src={att.dataUrl} alt={att.name} className="w-6 h-6 rounded object-cover shadow-2xs" />
                    ) : isPdf ? (
                      <FileText className="w-4 h-4 text-red-500 shrink-0" />
                    ) : isCsv ? (
                      <Table className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : isCode ? (
                      <Code2 className="w-4 h-4 text-blue-500 shrink-0" />
                    ) : (
                      <FileText className="w-4 h-4 text-orange-500 shrink-0" />
                    )}
                    <div className="flex flex-col min-w-0 pr-1">
                      <span className="font-medium text-stone-800 truncate max-w-[110px] sm:max-w-[140px] text-[11px] leading-tight">
                        {att.name}
                      </span>
                      <span className="text-[9px] text-stone-400 font-mono leading-none mt-0.5">
                        {formatFileSize(att.size)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removePendingAttachment(att.id)}
                      className="p-0.5 rounded-full hover:bg-orange-200/70 text-stone-400 hover:text-stone-700 transition-colors ml-0.5 cursor-pointer"
                      title="Remove attachment"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </motion.div>
          )}

          <form 
            onSubmit={handleSendMessage}
            className="relative group w-full flex items-end"
          >
            {/* Hidden File Input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              multiple
              accept="image/*,application/pdf,audio/*,video/*,.pdf,.txt,.md,.markdown,.csv,.tsv,.json,.xml,.html,.css,.js,.jsx,.ts,.tsx,.py,.java,.c,.cpp,.h,.cs,.php,.rb,.go,.rs,.sql,.yaml,.yml,.sh,.log,.rtf,.doc,.docx"
              className="hidden"
            />

            {/* Attachment, Camera & Quick Live Voice Trigger Buttons Group */}
            <div className="absolute left-1.5 sm:left-2.5 bottom-2 sm:bottom-2.5 flex items-center gap-0.5 z-10">
              {/* Paperclip File Upload Trigger */}
              <button
                type="button"
                onClick={() => {
                  isFilePickerActiveRef.current = true;
                  fileInputRef.current?.click();
                }}
                disabled={mode === 'private' && (isLoading || isUploadingFiles)}
                className="p-1.5 sm:p-2 rounded-full text-stone-400 hover:text-orange-600 hover:bg-orange-50 transition-colors cursor-pointer disabled:opacity-40"
                title="Attach photos, PDFs, code, text docs, or CSVs"
                id="chat-attach-file-btn"
              >
                <Paperclip className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              {/* Camera Trigger */}
              <button
                type="button"
                onClick={() => {
                  isFilePickerActiveRef.current = true;
                  setShowCameraModal(true);
                }}
                disabled={mode === 'private' && (isLoading || isUploadingFiles)}
                className="p-1.5 sm:p-2 rounded-full text-stone-400 hover:text-orange-600 hover:bg-orange-50 transition-colors cursor-pointer disabled:opacity-40"
                title="Take photo with camera to attach"
                id="chat-camera-btn"
              >
                <Camera className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              {/* Quick Live Voice Trigger */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(25);
                  setMode('voice');
                  startVoiceSession();
                }}
                className="p-1.5 sm:p-2 rounded-full text-orange-600 hover:text-orange-700 hover:bg-orange-50 transition-colors cursor-pointer flex items-center justify-center relative"
                title="Start Real-time Live Voice Conversation"
                id="chat-bottom-live-voice-btn"
              >
                <Mic className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600" />
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </button>
            </div>

            <textarea
              ref={chatInputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  if ((input.trim() || pendingAttachments.length > 0) && !isUploadingFiles) {
                    e.currentTarget.form?.requestSubmit();
                  }
                }
              }}
              onFocus={() => setIsInputFocused(true)}
              onBlur={() => setIsInputFocused(false)}
              onPaste={handlePasteInput}
              placeholder={
                pendingAttachments.length > 0
                  ? "Add instructions or ask anything about attached files..."
                  : isInputFocused || input.length > 0
                  ? "Ask anything, create any image, code, or speak your heart..."
                  : [
                      "Ask anything, create any image, code, or speak your heart...",
                      "In quiet presence... Take your time or ask anything.",
                      "Generate any image in chat, explore ideas, or code together...",
                      "Inans is ready and attuned whenever you'd like to begin."
                    ][placeholderCycleIdx]
              }
              className="w-full block bg-white border border-stone-200 rounded-3xl py-3 sm:py-3.5 pl-24 sm:pl-32 pr-12 sm:pr-14 text-sm sm:text-base md:text-lg leading-normal focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-200 placeholder:text-stone-300 transition-colors shadow-md sm:shadow-lg shadow-stone-200/50 min-w-0 resize-none max-h-44 overflow-y-auto"
            />
            {mode === 'private' && isLoading && !input.trim() && pendingAttachments.length === 0 ? (
              <button
                type="button"
                onClick={() => cancelActiveStreamRef.current?.()}
                className="absolute right-1.5 sm:right-2 bottom-2 sm:bottom-2.5 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-stone-800 text-white flex items-center justify-center hover:bg-stone-900 transition-colors shadow-xs sm:shadow-md cursor-pointer"
                title="Stop generating response"
                aria-label="Stop generating response"
              >
                <Square className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={(!input.trim() && pendingAttachments.length === 0) || isUploadingFiles}
                className="absolute right-1.5 sm:right-2 bottom-2 sm:bottom-2.5 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-orange-500 text-white flex items-center justify-center hover:bg-orange-600 disabled:bg-stone-100 disabled:text-stone-300 transition-colors shadow-xs sm:shadow-md cursor-pointer"
              >
                <Send className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            )}
          </form>
          <p className="text-center mt-3 text-[10px] text-stone-400 uppercase tracking-widest font-sans font-semibold">
            inans — Natural Intelligence • All capabilities built inside
          </p>
        </div>
      </footer>
      )}

      {/* PWA Mobile App Installer Banner & Modal */}
      <PWAInstallBanner
        isVisible={showInstallBanner && !isStandalone}
        onOpenModal={() => setShowInstallModal(true)}
        deferredPrompt={deferredPrompt}
        onInstalled={() => {
          setIsStandalone(true);
          setShowInstallBanner(false);
          setDeferredPrompt(null);
        }}
        onPromptConsumed={() => setDeferredPrompt(null)}
        onDismiss={() => {
          setShowInstallBanner(false);
          localStorage.setItem('inans_pwa_banner_dismissed', 'true');
        }}
      />

      <PWAInstallModal
        isOpen={showInstallModal}
        onClose={() => setShowInstallModal(false)}
        deferredPrompt={deferredPrompt}
        isStandalone={isStandalone}
        onInstalled={() => {
          setIsStandalone(true);
          setShowInstallBanner(false);
          setDeferredPrompt(null);
        }}
        onPromptConsumed={() => setDeferredPrompt(null)}
      />

      {/* Creator Overseer & Real-Time Traffic Monitor */}
      <CreatorOverseerModal
        isOpen={showOverseer}
        onClose={() => setShowOverseer(false)}
        socket={socketRef.current}
        currentUserEmail="inansdaniel@gmail.com"
      />

      {/* Real-Time Live Push Announcement Banner */}
      <AnimatePresence>
        {liveAnnouncement && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -50, scale: 0.95 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-11/12 max-w-lg bg-stone-900 text-white p-4 rounded-2xl shadow-2xl border border-orange-500/40 flex items-start gap-3"
          >
            <div className="p-2 rounded-xl bg-orange-500/20 text-orange-400 shrink-0">
              <Megaphone className="w-5 h-5 animate-bounce" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold tracking-widest text-orange-400">
                  Broadcast from inans Creator
                </span>
                <button
                  onClick={() => setLiveAnnouncement(null)}
                  className="text-stone-400 hover:text-white text-xs font-bold"
                >
                  ✕
                </button>
              </div>
              <p className="text-xs text-stone-200 mt-1 font-medium leading-relaxed">
                {liveAnnouncement.text || liveAnnouncement.message}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* inans Facts & Origin Modal */}
      <InansFactsModal
        isOpen={showFactsModal}
        initialCategory={factsCategory}
        onClose={() => {
          setShowFactsModal(false);
          setFactsCategory('all');
        }}
        onAskAboutFact={(prompt) => {
          setInput(prompt);
          setMode('private');
          setShowFactsModal(false);
          setFactsCategory('all');
        }}
      />

      {/* Settings & Memory Optimization Modal */}
      <SettingsModal
        isOpen={showSettingsModal}
        initialTab={settingsInitialTab}
        onClose={() => setShowSettingsModal(false)}
        userName={userName}
        onUpdateUserName={(name) => {
          setUserName(name);
          handleUpdateUserProfile({ ...userProfile, name });
        }}
        cognitiveMode={cognitiveMode}
        onSelectCognitiveMode={(nextMode) => {
          setCognitiveMode(nextMode);
          try { localStorage.setItem('inans_cognitive_mode', nextMode); } catch {}
          syncProfileStateToCloud({ cognitiveMode: nextMode });
        }}
        selectedVoiceName={selectedVoiceName}
        onSelectVoice={(vName) => {
          applyVoicePersonaChange(vName, { restartLiveIfActive: true, delayLiveMs: 0, silentToast: true });
        }}
        voiceSpeed={voiceSpeed}
        onChangeVoiceSpeed={(nextSpeed) => {
          setVoiceSpeed(nextSpeed);
          try { localStorage.setItem('inans_voice_speed', String(nextSpeed)); } catch {}
          syncProfileStateToCloud({ voiceSpeed: nextSpeed });
        }}
        voiceCommunicationStyle={voiceCommunicationStyle}
        onChangeVoiceCommunicationStyle={handleChangeVoiceCommunicationStyle}
        onCalmVoice={handleCalmVoice}
        onStopSpeaking={stopSpeaking}
        onPerformMemoryCleanup={handlePerformMemoryCleanup}
        onReplaySplash={() => {
          setIsReplayingSplash(true);
          setShowSplashScreen(true);
        }}
        onOpenAdmin={() => setShowOverseer(true)}
        userProfile={userProfile}
        onUpdateUserProfile={handleUpdateUserProfile}
        cloudUser={cloudUser}
        cloudSyncStatus={cloudSyncStatus}
        cloudLastSyncedAt={cloudLastSyncedAt}
        cloudSyncError={cloudSyncError}
        onSignInGoogle={handleSignInGoogle}
        onCancelSignIn={handleCancelSignIn}
        onSignInGoogleRedirect={handleSignInGoogleRedirect}
        onSignOutCloud={handleSignOutCloud}
        onForceCloudSync={handleForceCloudSync}
      />

      {/* Daily Affirmations Modal */}
      <AffirmationsModal
        isOpen={showAffirmations}
        currentAffirmation={dailyAffirmation}
        onUpdateAffirmation={(aff) => setDailyAffirmation(aff)}
        onClose={() => setShowAffirmations(false)}
        onReflect={handleReflectAffirmation}
        onSpeak={speakMessage}
        isSpeaking={isSpeaking}
        onStopSpeaking={stopSpeaking}
        onShare={(text, id) => handleShareConversation(text, id)}
      />

      {/* Camera Capture Modal */}
      <CameraCaptureModal
        isOpen={showCameraModal}
        onClose={() => setShowCameraModal(false)}
        onCapture={handleCameraCapture}
      />

      {/* Pre-Compression Stage Modal for Large Images (>10MB) */}
      <PreCompressionModal
        isOpen={showPreCompressionModal}
        targets={preCompressionTargets}
        onConfirm={handlePreCompressionConfirm}
        onCancel={handlePreCompressionCancel}
        onAutoCompress={handlePreCompressionAuto}
      />

      {/* Persistent Chat History Drawer */}
      <ChatHistoryDrawer
        isOpen={isChatHistoryOpen}
        onClose={() => setIsChatHistoryOpen(false)}
        sessions={chatSessions}
        currentSessionId={currentSessionId}
        onSelectSession={handleSelectSession}
        onNewChat={handleStartNewChat}
        onDeleteSession={handleDeleteSession}
        onClearAllSessions={handleClearAllSessions}
        onRenameSession={handleRenameSession}
        onSummarizeSessionTitle={handleAutoSummarizeSessionTitle}
      />

      {/* Cross-Session Teach, Train & Knowledge Engine (IndexedDB) */}
      <KnowledgeEngine
        isOpen={isKnowledgeEngineOpen}
        onClose={() => setIsKnowledgeEngineOpen(false)}
        currentSessionId={currentSessionId}
        userProfile={userProfile}
        onUpdateUserProfile={handleUpdateUserProfile}
        onMemoriesChange={() => { void refreshKnowledgeNotes(); }}
      />

      {/* Inans Memory & Implanted Wisdom Modal */}
      <InansMemoryModal
        isOpen={isMemoryModalOpen}
        onClose={() => setIsMemoryModalOpen(false)}
        memories={implantedMemories}
        onAddMemory={handleAddMemoryManual}
        onUpdateMemory={handleUpdateMemory}
        onDeleteMemory={handleDeleteMemory}
        onClearAllMemories={handleClearAllMemories}
        onImportMemories={handleImportMemories}
        currentMessages={messages}
      />

      {/* Interactive 3D PBR Studio Viewer Modal */}
      <ThreeStudioModal
        isOpen={showThreeStudioModal}
        onClose={() => setShowThreeStudioModal(false)}
        initialModel={threeStudioInitialModel}
      />

      {/* Audio Sanctuary Generative Soundscapes */}
      <AmbientAudioPlayer
        isOpen={showAudioSanctuary}
        onClose={() => setShowAudioSanctuary(false)}
      />

      {/* Empathy & Reflection Sanctuary Modal */}
      <EmpathyJournalModal
        isOpen={showJournalModal}
        onClose={() => setShowJournalModal(false)}
        userName={userName}
        onSaveToKnowledgeEngine={handleSaveJournalToKnowledgeEngine}
      />

      {/* Deep Focus & Active-Recall Flashcard Studio */}
      <FocusStudioModal
        isOpen={showFocusStudioModal}
        onClose={() => setShowFocusStudioModal(false)}
        onAskInChat={(promptText) => {
          handleSendMessage(undefined, promptText);
        }}
        onOpenBreathing={() => setShowBreathing(true)}
      />

      {/* Explicit User Confirmation Modal for Gmail Send, Calendar Create/Delete & Contact Create */}
      <WorkspaceConfirmModal
        confirmation={pendingWorkspaceConfirm}
        workspaceToken={workspaceToken}
        onClose={() => setPendingWorkspaceConfirm(null)}
        onExecuted={(_confId, status, note) => {
          setShareToast(status === 'confirmed' ? `✅ ${note}` : `ℹ️ ${note}`);
          setTimeout(() => setShareToast(null), 5000);
        }}
      />

      {/* Comprehensive Main Menu Drawer (Chat / Cash History, All Senses & Native Capabilities) */}
      <MainMenuDrawer
        isOpen={showMainMenu}
        onClose={() => setShowMainMenu(false)}
        sessions={chatSessions}
        currentSessionId={currentSessionId}
        onSelectSession={(session) => {
          handleSelectSession(session);
          setShowMainMenu(false);
        }}
        onNewChat={() => {
          handleStartNewChat();
          setShowMainMenu(false);
        }}
        onOpenFullHistory={() => {
          setIsChatHistoryOpen(true);
          setShowMainMenu(false);
        }}
        onOpenAffirmations={() => {
          setShowAffirmations(true);
          setShowJourney(false);
          setShowTodos(false);
          setShowBreathing(false);
          setShowMainMenu(false);
        }}
        onOpenBreathing={() => {
          setShowBreathing(true);
          setShowAffirmations(false);
          setShowJourney(false);
          setShowTodos(false);
          setShowMainMenu(false);
        }}
        onOpenCareList={() => {
          setShowTodos(true);
          setShowAffirmations(false);
          setShowJourney(false);
          setShowBreathing(false);
          setShowMainMenu(false);
        }}
        onOpenJourney={() => {
          setShowJourney(true);
          setShowAffirmations(false);
          setShowTodos(false);
          setShowBreathing(false);
          setShowMainMenu(false);
        }}
        onOpenSettings={() => {
          setSettingsInitialTab('voice');
          setShowSettingsModal(true);
          setShowMainMenu(false);
        }}
        onOpenSettingsTab={(tab) => {
          setSettingsInitialTab(tab);
          setShowSettingsModal(true);
          setShowMainMenu(false);
        }}
        onOpenSplash={() => {
          setIsReplayingSplash(true);
          setShowSplashScreen(true);
          setShowMainMenu(false);
        }}
        onInstallApp={() => {
          handleHeaderInstallClick();
          setShowMainMenu(false);
        }}
        isAppInstalled={isStandalone}
        onExportChatTxt={handleExportChatTxt}
        canExportChat={currentMessages.some(
          m => m.role === 'user' || m.role === 'other' || (m.text && m.text.trim().length > 0 && !m.isGreeting)
        )}
        userProfile={userProfile}
        userName={userName}
        breathingStreak={breathingStreak}
        cloudUser={cloudUser}
        cloudSyncStatus={cloudSyncStatus}
        cloudSyncError={cloudSyncError}
        onSignInGoogle={handleSignInGoogle}
        onCancelSignIn={handleCancelSignIn}
        onSignInGoogleRedirect={handleSignInGoogleRedirect}
        onSignOutCloud={handleSignOutCloud}
        onForceCloudSync={handleForceCloudSync}
      />

      {/* Share Toast Notification */}
      <AnimatePresence>
        {shareToast && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[70] max-w-[92vw] px-4 py-2.5 rounded-full bg-stone-900 text-white text-xs font-sans font-medium flex items-center gap-2 shadow-2xl border border-stone-700/80"
          >
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{shareToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Animated Loading & Splash Screen featuring Inans Logo */}
      <AnimatePresence>
        {showSplashScreen && (
          <SplashScreen
            isReady={isOfflineLoaded}
            userName={userName}
            onUpdateUserName={(name) => {
              setUserName(name);
              handleUpdateUserProfile({ ...userProfile, name });
            }}
            selectedMode={cognitiveMode}
            onSelectMode={(m) => {
              setCognitiveMode(m);
              try { localStorage.setItem('inans_cognitive_mode', m); } catch {}
              syncProfileStateToCloud({ cognitiveMode: m });
            }}
            isReplay={isReplayingSplash}
            onFinish={() => {
              try {
                sessionStorage.setItem('inans_entered_session', 'true');
              } catch {}
              setShowSplashScreen(false);
              setIsReplayingSplash(false);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
