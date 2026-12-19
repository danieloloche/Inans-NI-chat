import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare, Plus, Trash2, X, Search, Clock, Calendar, 
  ChevronRight, Edit2, Check, Download, Copy, Sparkles, Brain, Database
} from 'lucide-react';
import { ChatSession } from '../types';
import { downloadChatSessionAsTxt } from '../utils/chatExport';

interface ChatHistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: ChatSession[];
  currentSessionId?: string;
  onSelectSession: (session: ChatSession) => void;
  onNewChat: () => void;
  onDeleteSession: (sessionId: string) => void;
  onClearAllSessions: () => void;
  onRenameSession?: (sessionId: string, newTitle: string) => void;
  onSummarizeSessionTitle?: (sessionId: string) => void;
  onOpenKnowledgeEngine?: () => void;
}

export function ChatHistoryDrawer({
  isOpen,
  onClose,
  sessions,
  currentSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  onClearAllSessions,
  onRenameSession,
  onSummarizeSessionTitle,
  onOpenKnowledgeEngine
}: ChatHistoryDrawerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredSessions = sessions.filter(s => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const titleMatch = s.title?.toLowerCase().includes(q);
    const messagesMatch = s.messages?.some(m => m.text?.toLowerCase().includes(q));
    return titleMatch || messagesMatch;
  });

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

      if (diffDays === 0) {
        return `Today at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      } else if (diffDays === 1) {
        return `Yesterday at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      } else if (diffDays < 7) {
        return date.toLocaleDateString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' });
      }
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  };

  const handleStartRename = (session: ChatSession, e?: React.MouseEvent | React.SyntheticEvent) => {
    if (e) e.stopPropagation();
    setEditingSessionId(session.id);
    setEditingTitle(session.title || 'Conversation');
  };

  const handleSaveRename = (sessionId: string, e?: React.MouseEvent | React.KeyboardEvent | React.SyntheticEvent) => {
    if (e) {
      e.stopPropagation();
      if ('preventDefault' in e) e.preventDefault();
    }
    const trimmed = editingTitle.trim();
    if (trimmed && onRenameSession) {
      onRenameSession(sessionId, trimmed);
    }
    setEditingSessionId(null);
  };

  const handleCancelRename = (e?: React.MouseEvent | React.KeyboardEvent | React.SyntheticEvent) => {
    if (e) e.stopPropagation();
    setEditingSessionId(null);
  };

  const handleExportSession = (session: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      downloadChatSessionAsTxt(session.messages || [], {
        sessionId: session.id,
        sessionTitle: session.title || 'Inans Conversation',
        cognitiveMode: session.cognitiveMode,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt || session.createdAt,
        source: 'Saved Chat History',
      });
    } catch (err) {
      console.warn('Failed to export conversation:', err);
    }
  };

  const handleCopySession = async (session: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const summary = session.messages.map(m => {
        const author = m.role === 'user' ? 'You' : 'Inans';
        const cleanText = m.text.replace(/\[MOOD:[^\]]+\]/g, '').trim();
        return `${author}: ${cleanText}`;
      }).join('\n\n');

      await navigator.clipboard.writeText(summary);
      setCopiedId(session.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.warn('Failed to copy conversation:', err);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden flex">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity cursor-pointer"
          />

          {/* Drawer Panel */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative w-full max-w-sm sm:max-w-md bg-white shadow-2xl z-10 flex flex-col h-full border-r border-stone-200"
          >
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-stone-200/80 bg-stone-50/70 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600 shadow-2xs">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-stone-900 font-sans">Chat History</h2>
                    <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200/60">
                      <Database className="w-2.5 h-2.5" />
                      IndexedDB
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 font-sans">
                    {sessions.length} saved {sessions.length === 1 ? 'conversation' : 'conversations'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {onOpenKnowledgeEngine && (
                  <button
                    id="drawer-open-knowledge-btn"
                    onClick={() => {
                      onClose();
                      onOpenKnowledgeEngine();
                    }}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-semibold border border-orange-200/80 transition-colors"
                    title="Open Knowledge Engine"
                  >
                    <Brain className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Memories</span>
                  </button>
                )}
                <button
                  onClick={onClose}
                  className="p-2 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                  title="Close chat history"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Actions Bar: New Chat & Search */}
            <div className="p-3 sm:p-4 border-b border-stone-100 space-y-2.5 bg-white">
              <button
                onClick={() => {
                  onNewChat();
                  onClose();
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-orange-500 hover:bg-orange-600 active:scale-[0.99] text-white rounded-xl text-sm font-semibold transition-all shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Start Fresh Chat</span>
              </button>

              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search past conversations..."
                  className="w-full pl-9 pr-8 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs sm:text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-200 focus:bg-white transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Sessions List */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5">
              {filteredSessions.length === 0 ? (
                <div className="py-12 text-center text-stone-400 space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-full bg-stone-100 flex items-center justify-center text-stone-300">
                    <MessageSquare className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-medium text-stone-600">
                    {searchQuery ? 'No matching chats found' : 'No saved conversations yet'}
                  </p>
                  <p className="text-xs text-stone-400 max-w-xs mx-auto">
                    {searchQuery 
                      ? 'Try a different keyword or question from your conversation history.'
                      : 'As you talk with Inans, your conversations will be safely stored here for you to return to anytime.'}
                  </p>
                  {!searchQuery && (
                    <button
                      onClick={() => {
                        onNewChat();
                        onClose();
                      }}
                      className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-orange-50 hover:bg-orange-100 text-orange-700 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Start Your First Chat</span>
                    </button>
                  )}
                </div>
              ) : (
                filteredSessions.map((session) => {
                  const isSelected = session.id === currentSessionId;
                  const firstUserMsg = session.messages.find(m => m.role === 'user');
                  const lastMsg = session.messages[session.messages.length - 1];
                  const isEditing = editingSessionId === session.id;

                  return (
                    <motion.div
                      key={session.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className={`group relative rounded-xl p-3 sm:p-3.5 transition-all cursor-pointer border ${
                        isSelected 
                          ? 'bg-orange-50/90 border-orange-300/80 text-stone-900 shadow-xs ring-1 ring-orange-200' 
                          : 'bg-white hover:bg-stone-50/90 border-stone-200/80 text-stone-700 hover:shadow-2xs'
                      }`}
                      onClick={() => {
                        if (!isEditing) {
                          onSelectSession(session);
                          onClose();
                        }
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0 pr-1">
                          {isEditing ? (
                            <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                              <input
                                id={`edit-session-title-input-${session.id}`}
                                type="text"
                                value={editingTitle}
                                onChange={(e) => setEditingTitle(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveRename(session.id, e);
                                  if (e.key === 'Escape') handleCancelRename(e);
                                }}
                                autoFocus
                                className="w-full text-xs font-semibold py-1 px-2 border border-orange-400 rounded-lg bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-orange-500 shadow-2xs"
                                placeholder="Conversation title..."
                              />
                              <button
                                id={`save-session-title-btn-${session.id}`}
                                type="button"
                                onClick={(e) => handleSaveRename(session.id, e)}
                                className="p-1 rounded-md bg-orange-500 text-white hover:bg-orange-600 transition-colors shrink-0 shadow-2xs cursor-pointer"
                                title="Save Title"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                id={`cancel-session-title-btn-${session.id}`}
                                type="button"
                                onClick={handleCancelRename}
                                className="p-1 rounded-md bg-stone-100 text-stone-600 hover:bg-stone-200 transition-colors shrink-0 cursor-pointer"
                                title="Cancel"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div 
                              className="flex items-center gap-1.5 group/title"
                              onDoubleClick={(e) => handleStartRename(session, e)}
                              title="Double-click to edit title"
                            >
                              <h3 className="text-xs sm:text-sm font-semibold truncate text-stone-900 group-hover:text-orange-600 transition-colors">
                                {session.title || firstUserMsg?.text?.slice(0, 45) || 'Conversation'}
                              </h3>
                              {isSelected && (
                                <span className="inline-flex items-center px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-orange-200/80 text-orange-900 shrink-0">
                                  Active
                                </span>
                              )}
                            </div>
                          )}
                          
                          <p className="text-[11px] text-stone-500 line-clamp-2 mt-1 leading-relaxed">
                            {lastMsg ? lastMsg.text.replace(/\[MOOD:[^\]]+\]/g, '').trim() : 'Empty conversation'}
                          </p>

                          <div className="flex flex-wrap items-center gap-2 mt-2 text-[10px] text-stone-400 font-sans">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {formatDate(session.updatedAt || session.createdAt)}
                            </span>
                            <span>•</span>
                            <span>{session.messages.length} messages</span>
                            {session.cognitiveMode && (
                              <>
                                <span>•</span>
                                <span className="capitalize text-stone-500">{session.cognitiveMode}</span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-0.5 shrink-0 pt-0.5">
                          {/* AI Summarize Title */}
                          {onSummarizeSessionTitle && !isEditing && deletingSessionId !== session.id && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSummarizeSessionTitle(session.id);
                              }}
                              className="p-1.5 rounded-lg text-amber-500 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                              title="Generate smart title with AI"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Rename */}
                          {onRenameSession && !isEditing && deletingSessionId !== session.id && (
                            <button
                              type="button"
                              onClick={(e) => handleStartRename(session, e)}
                              className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                              title="Rename chat"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Export / Download */}
                          {deletingSessionId !== session.id && (
                            <button
                              type="button"
                              onClick={(e) => handleExportSession(session, e)}
                              className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                              title="Export conversation as formatted .txt"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Copy */}
                          {deletingSessionId !== session.id && (
                            <button
                              type="button"
                              onClick={(e) => handleCopySession(session, e)}
                              className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                              title={copiedId === session.id ? "Copied!" : "Copy conversation"}
                            >
                              {copiedId === session.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}

                          {/* Individual Delete Session Button with Inline Confirmation */}
                          {deletingSessionId === session.id ? (
                            <div 
                              className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-1.5 py-0.5 animate-in fade-in zoom-in-95 duration-150"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span className="text-[10px] font-semibold text-rose-700">Delete?</span>
                              <button
                                type="button"
                                id={`confirm-delete-${session.id}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteSession(session.id);
                                  setDeletingSessionId(null);
                                }}
                                className="px-1.5 py-0.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-[10px] font-bold transition-colors cursor-pointer"
                                title="Confirm Delete"
                              >
                                Yes
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeletingSessionId(null);
                                }}
                                className="px-1.5 py-0.5 bg-stone-200 hover:bg-stone-300 text-stone-700 rounded text-[10px] font-medium transition-colors cursor-pointer"
                                title="Cancel"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              id={`delete-session-${session.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeletingSessionId(session.id);
                              }}
                              className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Delete this chat history entry"
                              aria-label="Delete chat history entry"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {deletingSessionId !== session.id && (
                            <ChevronRight className="w-4 h-4 text-stone-300 group-hover:text-stone-500 transition-colors ml-0.5" />
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            {sessions.length > 0 && (
              <div className="p-3 sm:p-4 border-t border-stone-200 bg-stone-50/90">
                {confirmClearAll ? (
                  <div className="space-y-2 p-3 bg-rose-50 border border-rose-200 rounded-xl">
                    <p className="text-xs font-semibold text-rose-800">Clear all chat history?</p>
                    <p className="text-[11px] text-rose-600 leading-tight">
                      This will permanently remove all stored conversation sessions from your device.
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={() => {
                          onClearAllSessions();
                          setConfirmClearAll(false);
                        }}
                        className="flex-1 py-1.5 px-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                      >
                        Yes, delete all
                      </button>
                      <button
                        onClick={() => setConfirmClearAll(false)}
                        className="py-1.5 px-3 bg-white border border-stone-200 text-stone-700 text-xs font-medium rounded-lg hover:bg-stone-50 transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmClearAll(true)}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium text-stone-500 hover:text-rose-600 hover:bg-rose-50/80 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear All Chat History</span>
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
