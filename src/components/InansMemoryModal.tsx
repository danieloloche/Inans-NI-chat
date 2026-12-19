import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Brain, 
  Plus, 
  Trash2, 
  X, 
  Search, 
  Copy, 
  Check, 
  BookmarkCheck, 
  HelpCircle, 
  Lightbulb, 
  FileText, 
  Compass, 
  Edit2, 
  Volume2, 
  VolumeX, 
  Download, 
  Upload, 
  Wand2
} from 'lucide-react';
import { ImplantedMemory, Message } from '../types';

interface InansMemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  memories: ImplantedMemory[];
  onAddMemory: (text: string, category: 'fact' | 'question' | 'instruction' | 'wisdom') => void;
  onUpdateMemory?: (memoryId: string, updatedText: string, updatedCategory?: 'fact' | 'question' | 'instruction' | 'wisdom') => void;
  onDeleteMemory: (memoryId: string) => void;
  onClearAllMemories: () => void;
  onImportMemories?: (newMemories: ImplantedMemory[]) => void;
  currentMessages?: Message[];
}

const CATEGORY_LABELS: Record<string, { label: string; icon: any; badgeBg: string; text: string; border: string }> = {
  question: { 
    label: 'Key Question', 
    icon: HelpCircle, 
    badgeBg: 'bg-indigo-50 dark:bg-indigo-950/50', 
    text: 'text-indigo-700 dark:text-indigo-300', 
    border: 'border-indigo-200 dark:border-indigo-800' 
  },
  fact: { 
    label: 'Core Fact', 
    icon: Lightbulb, 
    badgeBg: 'bg-emerald-50 dark:bg-emerald-950/50', 
    text: 'text-emerald-700 dark:text-emerald-300', 
    border: 'border-emerald-200 dark:border-emerald-800' 
  },
  instruction: { 
    label: 'Directive', 
    icon: FileText, 
    badgeBg: 'bg-blue-50 dark:bg-blue-950/50', 
    text: 'text-blue-700 dark:text-blue-300', 
    border: 'border-blue-200 dark:border-blue-800' 
  },
  wisdom: { 
    label: 'Soul & Wisdom', 
    icon: Compass, 
    badgeBg: 'bg-amber-50 dark:bg-amber-950/50', 
    text: 'text-amber-800 dark:text-amber-300', 
    border: 'border-amber-200 dark:border-amber-800' 
  },
};

export function InansMemoryModal({
  isOpen,
  onClose,
  memories,
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
  onClearAllMemories,
  onImportMemories,
  currentMessages = []
}: InansMemoryModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [newMemoryText, setNewMemoryText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'fact' | 'question' | 'instruction' | 'wisdom'>('wisdom');
  const [isAdding, setIsAdding] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  
  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editCategory, setEditCategory] = useState<'fact' | 'question' | 'instruction' | 'wisdom'>('wisdom');

  // Speech synthesis state
  const [speakingMemoryId, setSpeakingMemoryId] = useState<string | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Auto-extraction drawer state
  const [showAutoExtract, setShowAutoExtract] = useState(false);
  const [extractedCandidates, setExtractedCandidates] = useState<{ text: string; category: 'fact' | 'question' | 'instruction' | 'wisdom' }[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis;
    }
    return () => {
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, []);

  // Filter memories
  const filteredMemories = memories.filter(m => {
    const matchesCat = filterCategory === 'all' || m.category === filterCategory;
    if (!matchesCat) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return m.text.toLowerCase().includes(q) || m.category?.toLowerCase().includes(q);
  });

  const categoryCounts = {
    all: memories.length,
    wisdom: memories.filter(m => (m.category || 'wisdom') === 'wisdom').length,
    fact: memories.filter(m => m.category === 'fact').length,
    instruction: memories.filter(m => m.category === 'instruction').length,
    question: memories.filter(m => m.category === 'question').length,
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemoryText.trim()) return;
    onAddMemory(newMemoryText.trim(), selectedCategory);
    setNewMemoryText('');
    setIsAdding(false);
  };

  const handleStartEdit = (m: ImplantedMemory) => {
    setEditingId(m.id);
    setEditText(m.text);
    setEditCategory(m.category || 'wisdom');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId || !editText.trim()) return;
    if (onUpdateMemory) {
      onUpdateMemory(editingId, editText.trim(), editCategory);
    }
    setEditingId(null);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSpeakMemory = (memory: ImplantedMemory) => {
    if (!synthRef.current) return;

    if (speakingMemoryId === memory.id) {
      synthRef.current.cancel();
      setSpeakingMemoryId(null);
      return;
    }

    synthRef.current.cancel();
    const utterance = new SpeechSynthesisUtterance(memory.text);
    utterance.rate = 1.0;
    utterance.pitch = 1.02;

    const voices = synthRef.current.getVoices();
    const naturalVoice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha')));
    if (naturalVoice) utterance.voice = naturalVoice;

    utterance.onend = () => setSpeakingMemoryId(null);
    utterance.onerror = () => setSpeakingMemoryId(null);

    setSpeakingMemoryId(memory.id);
    synthRef.current.speak(utterance);
  };

  const handleExportBackup = () => {
    const backupData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      creator: 'Inans Daniel',
      companion: 'inans Natural Intelligence',
      totalMemories: memories.length,
      memories
    };
    const jsonBlob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(jsonBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inans-memories-vault-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        const importedList = Array.isArray(parsed) ? parsed : parsed?.memories;
        if (Array.isArray(importedList) && onImportMemories) {
          onImportMemories(importedList);
        }
      } catch (err) {
        console.warn('Failed to parse memories backup:', err);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Auto-extract candidate memories from active chat
  const handleExtractFromChat = () => {
    if (!currentMessages || currentMessages.length === 0) return;

    const candidates: { text: string; category: 'fact' | 'question' | 'instruction' | 'wisdom' }[] = [];
    const seen = new Set(memories.map(m => m.text.trim().toLowerCase()));

    for (const msg of currentMessages) {
      const text = (msg.text || '').replace(/\[MOOD:[^\]]+\]/g, '').trim();
      if (!text || text.length < 15 || text.length > 500) continue;

      // Extract questions
      if (text.endsWith('?') || /^(what|how|why|when|where|who)\b/i.test(text)) {
        if (!seen.has(text.toLowerCase())) {
          candidates.push({ text, category: 'question' });
          seen.add(text.toLowerCase());
        }
      } 
      // Extract instructions / directives
      else if (/^(always|never|remember|please make sure|prefer|note that)\b/i.test(text)) {
        if (!seen.has(text.toLowerCase())) {
          candidates.push({ text, category: 'instruction' });
          seen.add(text.toLowerCase());
        }
      }
      // Extract personal facts
      else if (/^(i am|my name|i like|i prefer|i live|i work|my project|inans is)\b/i.test(text)) {
        if (!seen.has(text.toLowerCase())) {
          candidates.push({ text, category: 'fact' });
          seen.add(text.toLowerCase());
        }
      }
      // Deep wisdom from Inans or user
      else if (text.length > 40 && (text.includes('peace') || text.includes('soul') || text.includes('presence') || text.includes('heart') || text.includes('wisdom') || text.includes('insight'))) {
        if (!seen.has(text.toLowerCase())) {
          candidates.push({ text, category: 'wisdom' });
          seen.add(text.toLowerCase());
        }
      }
    }

    setExtractedCandidates(candidates.slice(0, 6));
    setShowAutoExtract(true);
  };

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return '';
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-3 sm:p-4 md:p-6 select-none">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity cursor-pointer"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-2xl bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl shadow-2xl border border-amber-200/60 dark:border-amber-900/40 z-10 overflow-hidden flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-stone-200/80 dark:border-stone-800 bg-gradient-to-r from-amber-50/70 via-orange-50/40 to-stone-50/50 dark:from-amber-950/20 dark:to-stone-900 flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-400 flex items-center justify-center text-white shadow-md shadow-orange-500/20 shrink-0">
                  <Brain className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 font-sans">
                      Inans Memory & Implanted Wisdom
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300/80 dark:border-amber-800">
                      {memories.length} Held
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 dark:text-stone-400 font-sans mt-0.5 leading-snug">
                    Permanently stored wisdom, core facts, and questions referenced across all sessions.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {/* Backup / Export */}
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="p-1.5 rounded-lg text-stone-500 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                  title="Export Memories Backup (.json)"
                >
                  <Download className="w-4 h-4" />
                </button>
                {/* Restore / Import */}
                {onImportMemories && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-1.5 rounded-lg text-stone-500 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                    title="Import Memories (.json)"
                  >
                    <Upload className="w-4 h-4" />
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={handleImportFile}
                />
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-full text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer shrink-0"
                  title="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Controls Bar: Search, Category Tabs, Add Button */}
            <div className="p-3 sm:p-4 border-b border-stone-100 dark:border-stone-800 bg-white dark:bg-stone-900 space-y-2.5 shrink-0">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search remembered questions, directives, or wisdom..."
                    className="w-full pl-9 pr-8 py-2 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl text-xs sm:text-sm text-stone-800 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-300 transition-all"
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

                {/* Auto Extract from Chat */}
                {currentMessages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExtractFromChat}
                    className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border border-orange-200/80 dark:border-orange-800 transition-all cursor-pointer shrink-0 active:scale-95"
                    title="Extract key wisdom & questions from current dialogue"
                  >
                    <Wand2 className="w-3.5 h-3.5 text-orange-500" />
                    <span className="hidden sm:inline">Extract Insights</span>
                  </button>
                )}

                {/* Add New Memory Toggle */}
                <button
                  onClick={() => setIsAdding(!isAdding)}
                  className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer shrink-0 ${
                    isAdding 
                      ? 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200' 
                      : 'bg-amber-500 hover:bg-amber-600 text-white shadow-xs'
                  }`}
                >
                  {isAdding ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  <span>{isAdding ? 'Cancel' : 'Implant'}</span>
                </button>
              </div>

              {/* Category Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                {[
                  { id: 'all', label: 'All', count: categoryCounts.all },
                  { id: 'wisdom', label: 'Soul & Wisdom', count: categoryCounts.wisdom },
                  { id: 'fact', label: 'Core Facts', count: categoryCounts.fact },
                  { id: 'instruction', label: 'Directives', count: categoryCounts.instruction },
                  { id: 'question', label: 'Key Questions', count: categoryCounts.question },
                ].map((tab) => {
                  const isSelected = filterCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setFilterCategory(tab.id)}
                      className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        isSelected ? 'bg-amber-700 text-white' : 'bg-stone-200 dark:bg-stone-700 text-stone-600 dark:text-stone-400'
                      }`}>
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Auto-Extract Insights Drawer */}
              <AnimatePresence>
                {showAutoExtract && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden pt-1"
                  >
                    <div className="p-3 bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-950/30 dark:to-amber-950/30 border border-orange-200 dark:border-orange-800/60 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-orange-900 dark:text-orange-200 flex items-center gap-1.5">
                          <Wand2 className="w-3.5 h-3.5 text-orange-600" />
                          <span>Extracted from active conversation ({extractedCandidates.length})</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowAutoExtract(false)}
                          className="text-stone-400 hover:text-stone-600 text-xs font-semibold cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>

                      {extractedCandidates.length === 0 ? (
                        <p className="text-xs text-stone-500 py-1">
                          No distinct new insights found in current messages yet. Keep chatting to surface wisdom!
                        </p>
                      ) : (
                        <div className="space-y-1.5 max-h-40 overflow-y-auto">
                          {extractedCandidates.map((cand, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between gap-2 p-2 bg-white dark:bg-stone-800 rounded-lg border border-amber-200/60 dark:border-stone-700 text-xs"
                            >
                              <div className="min-w-0 flex-1">
                                <span className="font-semibold text-[10px] uppercase tracking-wider text-amber-700 dark:text-amber-400 block mb-0.5">
                                  {cand.category}
                                </span>
                                <p className="text-stone-800 dark:text-stone-200 truncate">
                                  {cand.text}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  onAddMemory(cand.text, cand.category);
                                  setExtractedCandidates(prev => prev.filter((_, i) => i !== idx));
                                }}
                                className="px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] shrink-0 active:scale-95 cursor-pointer shadow-xs"
                              >
                                Implant
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Add New Memory Form */}
              <AnimatePresence>
                {isAdding && (
                  <motion.form
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    onSubmit={handleAddSubmit}
                    className="overflow-hidden pt-1 space-y-2.5"
                  >
                    <div className="p-3 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl space-y-2.5">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <label className="text-xs font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                          <span>What would you like Inans to permanently remember?</span>
                        </label>
                        <div className="flex items-center gap-1 text-[11px]">
                          {(['wisdom', 'question', 'fact', 'instruction'] as const).map((cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setSelectedCategory(cat)}
                              className={`px-2 py-0.5 rounded-md font-medium transition-all cursor-pointer ${
                                selectedCategory === cat 
                                  ? 'bg-amber-600 text-white shadow-2xs' 
                                  : 'bg-white dark:bg-stone-800 text-amber-800 dark:text-amber-300 hover:bg-amber-100'
                              }`}
                            >
                              {cat.charAt(0).toUpperCase() + cat.slice(1)}
                            </button>
                          ))}
                        </div>
                      </div>

                      <textarea
                        value={newMemoryText}
                        onChange={(e) => setNewMemoryText(e.target.value)}
                        placeholder="e.g. Inan prefers concise technical deep-dives with architectural trade-offs, or remember this life question: What truly brings peace to my spirit?..."
                        rows={3}
                        className="w-full p-2.5 bg-white dark:bg-stone-800 border border-amber-200 dark:border-amber-800 rounded-lg text-xs sm:text-sm text-stone-800 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-300"
                        autoFocus
                      />

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setIsAdding(false)}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={!newMemoryText.trim()}
                          className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white transition-colors disabled:opacity-40 cursor-pointer shadow-xs"
                        >
                          <BookmarkCheck className="w-3.5 h-3.5" />
                          <span>Hold in Inans Memory</span>
                        </button>
                      </div>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {/* Memories List */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
              {filteredMemories.length === 0 ? (
                <div className="py-12 text-center text-stone-400 space-y-3">
                  <div className="w-14 h-14 mx-auto rounded-full bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center text-amber-500 border border-amber-200/60 dark:border-amber-800">
                    <Sparkles className="w-7 h-7" />
                  </div>
                  <h3 className="text-sm sm:text-base font-semibold text-stone-700 dark:text-stone-200">
                    {searchQuery ? 'No matching memories found' : 'No memories in this category'}
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 max-w-sm mx-auto leading-relaxed">
                    {searchQuery 
                      ? 'Try searching with different terms or reset the filter.' 
                      : 'Click the star or bookmark icon on any message in chat, or use "Implant" to add personal wisdom.'}
                  </p>
                </div>
              ) : (
                filteredMemories.map((memory) => {
                  const catConfig = CATEGORY_LABELS[memory.category || 'wisdom'] || CATEGORY_LABELS.wisdom;
                  const Icon = catConfig.icon;
                  const isSpeaking = speakingMemoryId === memory.id;
                  const isEditingThis = editingId === memory.id;

                  if (isEditingThis) {
                    return (
                      <motion.form
                        key={memory.id}
                        layout
                        onSubmit={handleSaveEdit}
                        className="p-3.5 sm:p-4 rounded-xl border border-amber-400 bg-amber-50/50 dark:bg-stone-800 space-y-2.5 shadow-sm"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                            Editing Memory
                          </span>
                          <div className="flex items-center gap-1 text-[11px]">
                            {(['wisdom', 'question', 'fact', 'instruction'] as const).map((cat) => (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setEditCategory(cat)}
                                className={`px-2 py-0.5 rounded-md font-medium cursor-pointer ${
                                  editCategory === cat
                                    ? 'bg-amber-600 text-white'
                                    : 'bg-white dark:bg-stone-700 text-stone-700 dark:text-stone-300'
                                }`}
                              >
                                {cat.charAt(0).toUpperCase() + cat.slice(1)}
                              </button>
                            ))}
                          </div>
                        </div>
                        <textarea
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          rows={3}
                          className="w-full p-2 bg-white dark:bg-stone-900 border border-amber-300 dark:border-stone-700 rounded-lg text-xs sm:text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-400"
                          autoFocus
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={handleCancelEdit}
                            className="px-3 py-1 text-xs font-medium text-stone-600 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-700 rounded cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-3.5 py-1 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white rounded cursor-pointer shadow-xs"
                          >
                            Save
                          </button>
                        </div>
                      </motion.form>
                    );
                  }

                  return (
                    <motion.div
                      key={memory.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className={`group p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all shadow-2xs hover:shadow-xs ${
                        isSpeaking
                          ? 'border-amber-400 bg-amber-50/70 dark:bg-amber-950/40 ring-1 ring-amber-300'
                          : 'border-amber-200/70 dark:border-amber-900/40 bg-gradient-to-br from-amber-50/30 via-white to-orange-50/20 dark:from-stone-900 dark:to-stone-850 hover:border-amber-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${catConfig.badgeBg} ${catConfig.text} ${catConfig.border}`}>
                            <Icon className="w-3 h-3" />
                            <span>{catConfig.label}</span>
                          </span>

                          <span className="text-[10px] text-stone-400 font-sans">
                            {formatDate(memory.createdAt)}
                          </span>

                          {memory.sourceRole && (
                            <span className="text-[10px] text-stone-400 font-sans">
                              • From {memory.sourceRole === 'user' ? 'You' : 'Inans'}
                            </span>
                          )}

                          {isSpeaking && (
                            <span className="text-[10px] font-bold text-amber-600 animate-pulse">
                              Reciting...
                            </span>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                          {/* Speak */}
                          <button
                            type="button"
                            onClick={() => handleSpeakMemory(memory)}
                            className={`p-1 rounded-md transition-colors cursor-pointer ${
                              isSpeaking 
                                ? 'bg-amber-600 text-white' 
                                : 'text-stone-400 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-stone-800'
                            }`}
                            title={isSpeaking ? "Stop recitation" : "Listen to Inans speak this memory"}
                          >
                            {isSpeaking ? (
                              <VolumeX className="w-3.5 h-3.5" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {/* Edit */}
                          {onUpdateMemory && (
                            <button
                              type="button"
                              onClick={() => handleStartEdit(memory)}
                              className="p-1 rounded-md text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                              title="Edit memory"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Copy */}
                          <button
                            type="button"
                            onClick={() => handleCopy(memory.text, memory.id)}
                            className="p-1 rounded-md text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                            title="Copy text"
                          >
                            {copiedId === memory.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => onDeleteMemory(memory.id)}
                            className="p-1 rounded-md text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                            title="Remove from memory"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="mt-2 text-xs sm:text-sm text-stone-800 dark:text-stone-200 leading-relaxed font-sans font-normal whitespace-pre-wrap">
                        {memory.text}
                      </p>
                    </motion.div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="p-3 sm:p-4 border-t border-stone-200 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-900/90 flex items-center justify-between gap-3 text-xs shrink-0">
              <span className="text-stone-500 dark:text-stone-400 text-[11px] font-sans flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Inans actively honors and synthesizes all memories in every dialogue</span>
              </span>

              {memories.length > 0 && (
                <div>
                  {confirmClearAll ? (
                    <div className="flex items-center gap-2">
                      <span className="text-rose-600 text-[11px] font-semibold">Delete all?</span>
                      <button
                        onClick={() => {
                          onClearAllMemories();
                          setConfirmClearAll(false);
                        }}
                        className="py-1 px-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-[11px] font-semibold cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => setConfirmClearAll(false)}
                        className="py-1 px-2 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 rounded text-[11px] font-medium cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmClearAll(true)}
                      className="text-stone-400 hover:text-rose-600 text-[11px] font-medium cursor-pointer transition-colors"
                    >
                      Clear all memories
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
