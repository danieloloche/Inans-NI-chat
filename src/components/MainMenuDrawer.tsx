import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Plus, 
  Clock, 
  Sparkles, 
  Sun, 
  Wind, 
  List, 
  History, 
  Settings, 
  Smartphone, 
  Search, 
  ChevronRight, 
  FileDown,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
  RefreshCw,
  ExternalLink,
  Loader2
} from 'lucide-react';
import { ChatSession, UserProfile } from '../types';
import { formatFirebaseAuthError, getStandaloneSignInUrl, isRunningInIframe, warmUpGoogleAuth } from '../firebase';
import { forceRefreshApp, formatShortBuildTag } from '../utils/appUpdate';

interface MainMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: ChatSession[];
  currentSessionId?: string;
  onSelectSession: (session: ChatSession) => void;
  onNewChat: () => void;
  onOpenFullHistory: () => void;
  onOpenAffirmations: () => void;
  onOpenBreathing: () => void;
  onOpenCareList: () => void;
  onOpenJourney: () => void;
  onOpenSettings: () => void;
  onOpenSettingsTab?: (tab: 'memory' | 'voice' | 'profile') => void;
  onOpenSplash: () => void;
  onInstallApp: () => void;
  isAppInstalled?: boolean;
  onExportChatTxt?: () => void;
  canExportChat?: boolean;
  userProfile?: UserProfile;
  userName?: string;
  breathingStreak?: number;
  cloudUser?: { uid: string; email?: string | null; displayName?: string | null; photoURL?: string | null } | null;
  cloudSyncStatus?: 'signed-out' | 'syncing' | 'synced' | 'error';
  cloudSyncError?: string | null;
  onSignInGoogle?: () => void;
  onCancelSignIn?: () => void;
  onSignInGoogleRedirect?: () => void;
  onSignOutCloud?: () => void;
  onForceCloudSync?: () => void;
}

export const MainMenuDrawer: React.FC<MainMenuDrawerProps> = ({
  isOpen,
  onClose,
  sessions,
  currentSessionId,
  onSelectSession,
  onNewChat,
  onOpenFullHistory,
  onOpenAffirmations,
  onOpenBreathing,
  onOpenCareList,
  onOpenJourney,
  onOpenSettings,
  onOpenSettingsTab,
  onOpenSplash,
  onInstallApp,
  isAppInstalled = false,
  onExportChatTxt,
  canExportChat = false,
  userProfile,
  userName,
  breathingStreak = 0,
  cloudUser = null,
  cloudSyncStatus = 'signed-out',
  cloudSyncError = null,
  onSignInGoogle,
  onCancelSignIn,
  onSignInGoogleRedirect,
  onSignOutCloud,
  onForceCloudSync,
}) => {
  const [historySearch, setHistorySearch] = useState('');
  const [isRefreshingApp, setIsRefreshingApp] = useState(false);

  useEffect(() => {
    if (isOpen && !cloudUser) {
      warmUpGoogleAuth();
    }
  }, [isOpen, cloudUser]);

  if (!isOpen) return null;

  const recentSessions = sessions.slice(0, 5);
  const filteredSessions = historySearch.trim()
    ? sessions.filter(s => s.title?.toLowerCase().includes(historySearch.toLowerCase()))
    : recentSessions;

  const formatDate = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-stone-900/60 backdrop-blur-xs transition-opacity"
        />

        {/* Slide-over Drawer Panel */}
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          className="relative w-full max-w-md bg-white border-l border-stone-200/90 shadow-2xl z-10 flex flex-col h-full font-sans text-stone-800"
        >
          {/* Drawer Header */}
          <div className="p-4 sm:p-5 border-b border-stone-100 bg-stone-50/70 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center text-white shadow-xs">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-stone-900 leading-tight">inans Menu</h3>
                <p className="text-[11px] text-stone-400">Natural Intelligence & Capabilities</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* User Attunement Card */}
          <div className="px-4 py-3 bg-gradient-to-r from-orange-50/70 via-amber-50/50 to-stone-50 border-b border-stone-100 flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <div className="truncate text-xs">
                <span className="text-stone-400">Attuned to </span>
                <span className="font-bold text-stone-800">{userProfile?.name || userName || 'Friend'}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (onOpenSettingsTab) onOpenSettingsTab('profile');
                else onOpenSettings();
                onClose();
              }}
              className="text-[11px] font-semibold text-orange-600 hover:text-orange-700 underline shrink-0 cursor-pointer"
            >
              Profile & Details
            </button>
          </div>

          {/* Cross-Device Cloud Sync Bar */}
          <div className="px-4 py-2.5 bg-stone-50/80 border-b border-stone-100 space-y-2">
            <div className="flex items-center justify-between gap-2">
              {cloudUser ? (
                <>
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <Cloud className={`w-3.5 h-3.5 ${cloudSyncStatus === 'syncing' ? 'animate-pulse' : ''}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-stone-800 truncate">
                        {cloudUser.displayName || cloudUser.email || 'Cloud Sync Active'}
                      </p>
                      <p className="text-[10px] text-stone-500 truncate">
                        {cloudSyncStatus === 'syncing'
                          ? 'Syncing across devices...'
                          : cloudSyncStatus === 'error'
                          ? 'Sync attention needed'
                          : 'Cross-device cloud sync on'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onForceCloudSync && (
                      <button
                        type="button"
                        onClick={onForceCloudSync}
                        disabled={cloudSyncStatus === 'syncing'}
                        className="p-1.5 rounded-lg bg-white hover:bg-stone-100 border border-stone-200 text-stone-600 transition-colors cursor-pointer disabled:opacity-50"
                        title="Sync across devices now"
                      >
                        <RefreshCw className={`w-3 h-3 ${cloudSyncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                      </button>
                    )}
                    {onSignOutCloud && (
                      <button
                        type="button"
                        onClick={onSignOutCloud}
                        className="p-1.5 rounded-lg bg-white hover:bg-red-50 border border-stone-200 text-stone-500 hover:text-red-600 transition-colors cursor-pointer"
                        title="Sign out of Cloud Sync"
                      >
                        <LogOut className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-6 h-6 rounded-full bg-stone-200/70 text-stone-500 flex items-center justify-center shrink-0">
                      <CloudOff className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-stone-700 truncate">Cloud Sync</p>
                      <p className="text-[10px] text-stone-400 truncate">
                        {cloudSyncStatus === 'syncing' ? 'Opening Google Sign-In...' : 'Sign in to sync across devices'}
                      </p>
                    </div>
                  </div>
                  {onSignInGoogle && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={onSignInGoogle}
                        disabled={cloudSyncStatus === 'syncing'}
                        className="px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-60"
                      >
                        {cloudSyncStatus === 'syncing' ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <LogIn className="w-3 h-3" />
                        )}
                        <span>{cloudSyncStatus === 'syncing' ? 'Signing in...' : 'Google Sign-In'}</span>
                      </button>
                      {cloudSyncStatus === 'syncing' && onCancelSignIn && (
                        <button
                          type="button"
                          onClick={onCancelSignIn}
                          className="px-2 py-1.5 rounded-lg bg-white hover:bg-stone-100 border border-stone-200 text-stone-600 text-[10px] font-semibold transition-colors cursor-pointer"
                          title="Reset sign-in state"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {!cloudUser && !cloudSyncError && isRunningInIframe() && typeof window !== 'undefined' && (
              <div className="flex items-center justify-between gap-2 text-[10px] text-stone-600 bg-orange-50/70 px-2.5 py-1.5 rounded-lg border border-orange-200/80">
                <span>Preview frame can block Google popups</span>
                <a
                  href={getStandaloneSignInUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-orange-700 hover:text-orange-800 underline shrink-0"
                >
                  <span>Open in New Tab to Sign In</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            )}

            {cloudSyncError && (
              <div className="text-[10px] text-red-700 bg-red-50 px-2.5 py-1.5 rounded-lg border border-red-200/80 space-y-1.5">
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
                  {typeof window !== 'undefined' && (
                    <a
                      href={getStandaloneSignInUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-orange-700 hover:text-orange-800 underline"
                    >
                      <span>Open App in New Tab to Sign In</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                  {!cloudUser && !isRunningInIframe() && onSignInGoogleRedirect && (
                    <button
                      type="button"
                      onClick={onSignInGoogleRedirect}
                      className="font-bold text-stone-800 hover:text-orange-700 underline cursor-pointer"
                    >
                      Try Redirect Sign-In
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Drawer Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            
            {/* 1. CHAT HISTORY SECTION ("Cash History") */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-orange-600" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-700 font-sans">
                    Chat History ({sessions.length})
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onNewChat();
                    onClose();
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-500 hover:bg-orange-600 text-white transition-all shadow-xs cursor-pointer active:scale-95"
                >
                  <Plus className="w-3 h-3" />
                  <span>New Chat</span>
                </button>
              </div>

              {/* Quick Search */}
              {sessions.length > 3 && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Search past conversations..."
                    className="w-full bg-stone-50 border border-stone-200/80 rounded-xl pl-8 pr-3 py-1.5 text-xs text-stone-700 placeholder-stone-400 focus:outline-none focus:border-orange-400"
                  />
                </div>
              )}

              {/* Sessions List */}
              <div className="space-y-1.5">
                {filteredSessions.length > 0 ? (
                  filteredSessions.map((session) => {
                    const isCurrent = session.id === currentSessionId;
                    return (
                      <div
                        key={session.id}
                        onClick={() => {
                          onSelectSession(session);
                          onClose();
                        }}
                        className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 text-left group ${
                          isCurrent
                            ? 'bg-orange-50/90 border-orange-200 text-orange-950 font-semibold'
                            : 'bg-stone-50/60 hover:bg-stone-100/80 border-stone-100 text-stone-700'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs truncate group-hover:text-orange-900 transition-colors">
                            {session.title || 'Conversation'}
                          </p>
                          <span className="text-[10px] text-stone-400 font-sans">
                            {formatDate(session.updatedAt || session.createdAt)} • {session.messages?.length || 0} messages
                          </span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-orange-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-stone-400 italic py-2 text-center">
                    {historySearch ? 'No matching conversations' : 'No saved conversations yet'}
                  </p>
                )}
              </div>

              {/* View All History & Export Current Chat Actions */}
              <div className="space-y-2">
                {onExportChatTxt && (
                  <button
                    type="button"
                    disabled={!canExportChat}
                    onClick={() => {
                      onExportChatTxt();
                      onClose();
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200/80 text-orange-800 text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    title={canExportChat ? 'Download current chat session as a formatted .txt file' : 'Send a message first to export this chat'}
                  >
                    <FileDown className="w-3.5 h-3.5 text-orange-600" />
                    <span>Export Current Chat (.txt)</span>
                  </button>
                )}

                {sessions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenFullHistory();
                      onClose();
                    }}
                    className="w-full py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>View &amp; Manage All History ({sessions.length})</span>
                    <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
                  </button>
                )}
              </div>
            </div>

            {/* 2. MINDFULNESS & DAILY CARE */}
            <div className="space-y-2.5 pt-2 border-t border-stone-100">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-stone-400 font-sans">
                Mindfulness &amp; Daily Care
              </h4>

              <div className="grid grid-cols-2 gap-2 text-xs">
                {/* Affirmations */}
                <button
                  type="button"
                  onClick={() => {
                    onOpenAffirmations();
                    onClose();
                  }}
                  className="p-2.5 rounded-xl bg-amber-50/60 hover:bg-amber-100/70 border border-amber-200/60 text-left transition-all cursor-pointer flex items-center gap-2"
                >
                  <Sun className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="font-semibold text-stone-800">Affirmations</span>
                </button>

                {/* Breathe */}
                <button
                  type="button"
                  onClick={() => {
                    onOpenBreathing();
                    onClose();
                  }}
                  className="p-2.5 rounded-xl bg-emerald-50/60 hover:bg-emerald-100/70 border border-emerald-200/60 text-left transition-all cursor-pointer flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <Wind className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold text-stone-800">Breathe</span>
                  </div>
                  {breathingStreak > 0 && (
                    <span className="text-[10px] font-bold bg-emerald-200 text-emerald-900 px-1.5 py-0.2 rounded-full">
                      {breathingStreak}d
                    </span>
                  )}
                </button>

                {/* Care List */}
                <button
                  type="button"
                  onClick={() => {
                    onOpenCareList();
                    onClose();
                  }}
                  className="p-2.5 rounded-xl bg-sky-50/60 hover:bg-sky-100/70 border border-sky-200/60 text-left transition-all cursor-pointer flex items-center gap-2"
                >
                  <List className="w-4 h-4 text-sky-600 shrink-0" />
                  <span className="font-semibold text-stone-800">Care List</span>
                </button>

                {/* Journey */}
                <button
                  type="button"
                  onClick={() => {
                    onOpenJourney();
                    onClose();
                  }}
                  className="p-2.5 rounded-xl bg-purple-50/60 hover:bg-purple-100/70 border border-purple-200/60 text-left transition-all cursor-pointer flex items-center gap-2"
                >
                  <History className="w-4 h-4 text-purple-600 shrink-0" />
                  <span className="font-semibold text-stone-800">Journey</span>
                </button>
              </div>
            </div>

            {/* 3. SYSTEM & PREFERENCES */}
            <div className="space-y-2 pt-2 border-t border-stone-100">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-stone-400 font-sans">
                System &amp; Preferences
              </h4>

              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenSettingsTab) onOpenSettingsTab('voice');
                    else onOpenSettings();
                    onClose();
                  }}
                  className="w-full p-2.5 rounded-xl bg-stone-50 hover:bg-stone-100 border border-stone-200/60 text-left flex items-center justify-between text-xs font-semibold text-stone-700 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <Settings className="w-4 h-4 text-stone-500" />
                    <span>Settings &amp; Voice Persona</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenSplash();
                    onClose();
                  }}
                  className="w-full p-2.5 rounded-xl bg-stone-50 hover:bg-stone-100 border border-stone-200/60 text-left flex items-center justify-between text-xs font-semibold text-stone-700 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>Replay 3D Animated Intro</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
                </button>

                {!isAppInstalled && (
                  <button
                    type="button"
                    onClick={() => {
                      onInstallApp();
                      onClose();
                    }}
                    className="w-full p-2.5 rounded-xl bg-stone-50 hover:bg-stone-100 border border-stone-200/60 text-left flex items-center justify-between text-xs font-semibold text-stone-700 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Smartphone className="w-4 h-4 text-orange-500" />
                      <span>Install App on Device</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
                  </button>
                )}

                <button
                  type="button"
                  disabled={isRefreshingApp}
                  onClick={() => {
                    setIsRefreshingApp(true);
                    window.setTimeout(() => setIsRefreshingApp(false), 4000);
                    void forceRefreshApp();
                  }}
                  className="w-full p-2.5 rounded-xl bg-stone-50 hover:bg-stone-100 border border-stone-200/60 text-left flex items-center justify-between text-xs font-semibold text-stone-700 cursor-pointer disabled:opacity-60"
                >
                  <div className="flex items-center gap-2.5">
                    <RefreshCw className={`w-4 h-4 text-stone-500 ${isRefreshingApp ? 'animate-spin' : ''}`} />
                    <span>{isRefreshingApp ? 'Updating App...' : 'Refresh & Update App'}</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
                </button>
              </div>
            </div>

          </div>

          {/* Drawer Footer */}
          <div className="p-3.5 border-t border-stone-100 bg-stone-50 text-center text-[10px] text-stone-400 font-mono">
            inans Natural Intelligence • Conceived by Inans Daniel
            {typeof __APP_BUILD_TAG__ !== 'undefined' && formatShortBuildTag(__APP_BUILD_TAG__) ? (
              <span> · {formatShortBuildTag(__APP_BUILD_TAG__)}</span>
            ) : null}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
