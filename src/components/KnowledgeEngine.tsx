import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Brain,
  Sparkles,
  Search,
  Plus,
  Trash2,
  Pin,
  PinOff,
  RefreshCw,
  X,
  BookOpen,
  MessageSquare,
  Tag,
  Check,
  Database,
  Layers,
  Bot,
  Zap,
  Edit2,
  CheckSquare,
  Square,
  Download,
  User,
  Sliders,
  BookmarkCheck,
  FolderTree
} from 'lucide-react';
import { KnowledgeMemory, UserProfile } from '../types';
import {
  loadAllKnowledgeMemoriesDB,
  saveKnowledgeMemoryDB,
  deleteKnowledgeMemoryDB,
  curateMemoriesFromChatSessions,
  getContinuityContextForPrompt,
  normalizeKnowledgeCategory,
  loadUserProfileLocal,
  saveUserProfileLocal,
  DEFAULT_USER_PROFILE
} from '../utils/offlineStorage';

interface KnowledgeEngineProps {
  isOpen: boolean;
  onClose: () => void;
  currentSessionId?: string;
  onApplyContextPreview?: (text: string) => void;
  userProfile?: UserProfile;
  onUpdateUserProfile?: (profile: UserProfile) => void;
  onMemoriesChange?: () => void;
}

const PRESET_PERSONALITY_TRAITS = [
  'Analytical',
  'Visionary',
  'Empathetic',
  'Direct & Concise',
  'Creative',
  'Calm & Grounded',
  'Inquisitive',
  'Playful & Witty',
  'Action-Driven',
  'Philosophical',
  'Detail-Oriented',
  'Socratic'
];

const COMMUNICATION_PRESETS = [
  {
    id: 'concise',
    label: 'Direct & Action-Driven',
    desc: 'Crisp code, minimal boilerplate, high-density rationale, zero robotic fluff'
  },
  {
    id: 'deep',
    label: 'Deep & Philosophical',
    desc: 'Intellectually rich, exploring cosmic wonder, ethics, and multi-layered reasoning'
  },
  {
    id: 'supportive',
    label: 'Gentle & Grounding Sanctuary',
    desc: 'Empathetic presence, holding space for human friction, somatic breath cues'
  },
  {
    id: 'rigorous',
    label: 'Technical Precision & Systems',
    desc: 'Architectural rigor, edge cases, strict TypeScript contracts, deep verification'
  }
];

export function KnowledgeEngine({
  isOpen,
  onClose,
  currentSessionId,
  onApplyContextPreview,
  userProfile: propUserProfile,
  onUpdateUserProfile,
  onMemoriesChange
}: KnowledgeEngineProps) {
  const [memories, setMemories] = useState<KnowledgeMemory[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'fact' | 'instruction' | 'wisdom'>('all');
  const [viewMode, setViewMode] = useState<'grouped' | 'list'>('grouped');
  const [isCurating, setIsCurating] = useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [editingMemoryId, setEditingMemoryId] = useState<string | null>(null);
  const [openCategoryMenuId, setOpenCategoryMenuId] = useState<string | null>(null);

  // Bulk Edit State
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [selectedMemoryIds, setSelectedMemoryIds] = useState<Set<string>>(new Set());
  const [bulkTagInput, setBulkTagInput] = useState('');
  const [showBulkTagModal, setShowBulkTagModal] = useState(false);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  // Form State
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formCategory, setFormCategory] = useState<'fact' | 'instruction' | 'wisdom'>('instruction');
  const [formTags, setFormTags] = useState('');
  const [formPinned, setFormPinned] = useState(true);

  // Active Sub-Header Tab: memories | profile | simulator
  const [activeTab, setActiveTab] = useState<'memories' | 'profile' | 'simulator'>('memories');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // User Profile & Personality Local Form State
  const [localProfile, setLocalProfile] = useState<UserProfile>(() => propUserProfile || loadUserProfileLocal());
  const [newTraitInput, setNewTraitInput] = useState('');
  const [newInterestInput, setNewInterestInput] = useState('');
  const [isProfileSaving, setIsProfileSaving] = useState(false);

  // Continuity Simulator State
  const [simulatorQuery, setSimulatorQuery] = useState('');
  const [simulatedContext, setSimulatedContext] = useState<string>('');
  const [simulatedMatches, setSimulatedMatches] = useState<KnowledgeMemory[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);

  // Sync propUserProfile
  useEffect(() => {
    if (propUserProfile) {
      setLocalProfile(propUserProfile);
    } else {
      setLocalProfile(loadUserProfileLocal());
    }
  }, [propUserProfile, isOpen]);

  // Load memories on open
  useEffect(() => {
    if (isOpen) {
      setOpenCategoryMenuId(null);
      refreshMemories(false);
    }
  }, [isOpen]);

  const refreshMemories = async (notifyParent = true) => {
    try {
      const data = await loadAllKnowledgeMemoriesDB();
      setMemories(data);
      if (notifyParent) {
        onMemoriesChange?.();
      }
    } catch (err) {
      console.warn('Failed to refresh memories in KnowledgeEngine:', err);
    }
  };

  const showNotice = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 3500);
  };

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts = { all: memories.length, fact: 0, instruction: 0, wisdom: 0 };
    for (const m of memories) {
      const cat = normalizeKnowledgeCategory(m.category);
      if (counts[cat] !== undefined) {
        counts[cat]++;
      }
    }
    return counts;
  }, [memories]);

  // Filtered Memories
  const filteredMemories = useMemo(() => {
    return memories.filter(m => {
      const normalized = normalizeKnowledgeCategory(m.category);
      const matchesCategory = selectedCategory === 'all' || normalized === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      if (!q) return matchesCategory;
      const matchesSearch =
        m.title.toLowerCase().includes(q) ||
        m.content.toLowerCase().includes(q) ||
        normalized.includes(q) ||
        (m.tags && m.tags.some(t => t.toLowerCase().includes(q))) ||
        (m.sessionTitle && m.sessionTitle.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [memories, selectedCategory, searchQuery]);

  // Grouped Memories by Category
  const groupedMemories = useMemo(() => {
    const groups: {
      fact: KnowledgeMemory[];
      instruction: KnowledgeMemory[];
      wisdom: KnowledgeMemory[];
    } = {
      fact: [],
      instruction: [],
      wisdom: []
    };

    for (const m of filteredMemories) {
      const cat = normalizeKnowledgeCategory(m.category);
      groups[cat].push(m);
    }

    return groups;
  }, [filteredMemories]);

  // Bulk Edit selection handlers
  const handleToggleSelectMemory = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedMemoryIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedMemoryIds.size === filteredMemories.length) {
      setSelectedMemoryIds(new Set());
    } else {
      setSelectedMemoryIds(new Set(filteredMemories.map(m => m.id)));
    }
  };

  const handleBulkChangeCategory = async (newCategory: 'fact' | 'instruction' | 'wisdom') => {
    if (selectedMemoryIds.size === 0) return;
    const targets = memories.filter(m => selectedMemoryIds.has(m.id));
    for (const m of targets) {
      await saveKnowledgeMemoryDB({
        ...m,
        category: newCategory,
        updatedAt: new Date().toISOString()
      });
    }
    await refreshMemories();
    showNotice(`Moved ${targets.length} memories to ${newCategory.toUpperCase()} category`);
  };

  const handleBulkPin = async (pinState: boolean) => {
    if (selectedMemoryIds.size === 0) return;
    const targets = memories.filter(m => selectedMemoryIds.has(m.id));
    for (const m of targets) {
      await saveKnowledgeMemoryDB({
        ...m,
        pinned: pinState,
        updatedAt: new Date().toISOString()
      });
    }
    await refreshMemories();
    showNotice(`${pinState ? 'Pinned' : 'Unpinned'} ${targets.length} memories in priority context`);
  };

  const handleBulkDelete = async () => {
    if (selectedMemoryIds.size === 0) return;
    const count = selectedMemoryIds.size;
    for (const id of Array.from(selectedMemoryIds)) {
      await deleteKnowledgeMemoryDB(id);
    }
    setSelectedMemoryIds(new Set());
    setConfirmBulkDelete(false);
    await refreshMemories();
    showNotice(`Deleted ${count} memories from IndexedDB`);
  };

  const handleBulkAddTag = async () => {
    if (!bulkTagInput.trim() || selectedMemoryIds.size === 0) return;
    const cleanTag = bulkTagInput.trim().toLowerCase().replace(/^#/, '');
    const targets = memories.filter(m => selectedMemoryIds.has(m.id));
    for (const m of targets) {
      const currentTags = m.tags || [];
      if (!currentTags.includes(cleanTag)) {
        await saveKnowledgeMemoryDB({
          ...m,
          tags: [...currentTags, cleanTag],
          updatedAt: new Date().toISOString()
        });
      }
    }
    setBulkTagInput('');
    setShowBulkTagModal(false);
    await refreshMemories();
    showNotice(`Added #${cleanTag} to ${targets.length} memories`);
  };

  const handleBulkExportJSON = () => {
    const targets = selectedMemoryIds.size > 0 
      ? memories.filter(m => selectedMemoryIds.has(m.id)) 
      : memories;
    const blob = new Blob([JSON.stringify(targets, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inans-knowledge-memories-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice(`Exported ${targets.length} knowledge memories as JSON`);
  };

  // Card Single Actions
  const handleTogglePin = async (memory: KnowledgeMemory) => {
    const updated: KnowledgeMemory = {
      ...memory,
      pinned: !memory.pinned,
      updatedAt: new Date().toISOString()
    };
    await saveKnowledgeMemoryDB(updated);
    await refreshMemories();
    showNotice(updated.pinned ? 'Memory pinned to priority context' : 'Memory unpinned');
  };

  const handleDelete = async (id: string) => {
    await deleteKnowledgeMemoryDB(id);
    await refreshMemories();
    showNotice('Memory deleted from IndexedDB');
  };

  const handleQuickChangeCategory = async (memory: KnowledgeMemory, newCat: 'fact' | 'instruction' | 'wisdom') => {
    await saveKnowledgeMemoryDB({
      ...memory,
      category: newCat,
      updatedAt: new Date().toISOString()
    });
    await refreshMemories();
    showNotice(`Updated memory category to ${newCat.toUpperCase()}`);
  };

  const handleStartEdit = (memory: KnowledgeMemory) => {
    setEditingMemoryId(memory.id);
    setFormTitle(memory.title);
    setFormContent(memory.content);
    setFormCategory(normalizeKnowledgeCategory(memory.category));
    setFormTags((memory.tags || []).join(', '));
    setFormPinned(Boolean(memory.pinned));
    setIsAddingNew(true);
    setActiveTab('memories');
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formContent.trim()) return;

    const tags = formTags
      .split(',')
      .map(t => t.trim().toLowerCase())
      .filter(Boolean);

    const memoryToSave: KnowledgeMemory = {
      id: editingMemoryId || `km-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: formTitle.trim(),
      content: formContent.trim(),
      category: formCategory,
      tags,
      pinned: formPinned,
      createdAt: editingMemoryId ? memories.find(m => m.id === editingMemoryId)?.createdAt || new Date().toISOString() : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      sessionId: currentSessionId
    };

    await saveKnowledgeMemoryDB(memoryToSave);
    await refreshMemories();
    setIsAddingNew(false);
    setEditingMemoryId(null);
    setFormTitle('');
    setFormContent('');
    setFormTags('');
    setFormPinned(false);
    showNotice(editingMemoryId ? 'Memory updated in IndexedDB' : 'New memory saved to IndexedDB');
  };

  const handleAutoCurate = async () => {
    setIsCurating(true);
    try {
      const updated = await curateMemoriesFromChatSessions();
      setMemories(updated);
      onMemoriesChange?.();
      showNotice(`Curated ${updated.length} memories across all past chat sessions`);
    } catch (err) {
      console.warn('Auto curate failed:', err);
    } finally {
      setIsCurating(false);
    }
  };

  // Profile Save
  const handleSaveProfile = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsProfileSaving(true);
    const updated = saveUserProfileLocal(localProfile);
    if (onUpdateUserProfile) {
      onUpdateUserProfile(updated);
    }
    setTimeout(() => {
      setIsProfileSaving(false);
      showNotice('👤 User profile & personality synced with Inans Brain!');
    }, 400);
  };

  const handleTogglePersonalityTrait = (trait: string) => {
    setLocalProfile(prev => {
      const current = prev.personalityTraits || [];
      const has = current.includes(trait);
      const nextTraits = has ? current.filter(t => t !== trait) : [...current, trait];
      return { ...prev, personalityTraits: nextTraits };
    });
  };

  const handleAddCustomTrait = () => {
    if (!newTraitInput.trim()) return;
    const clean = newTraitInput.trim();
    if (!localProfile.personalityTraits?.includes(clean)) {
      setLocalProfile(prev => ({
        ...prev,
        personalityTraits: [...(prev.personalityTraits || []), clean]
      }));
    }
    setNewTraitInput('');
  };

  const handleAddInterest = () => {
    if (!newInterestInput.trim()) return;
    const clean = newInterestInput.trim();
    if (!localProfile.coreInterests?.includes(clean)) {
      setLocalProfile(prev => ({
        ...prev,
        coreInterests: [...(prev.coreInterests || []), clean]
      }));
    }
    setNewInterestInput('');
  };

  const handleRemoveInterest = (interest: string) => {
    setLocalProfile(prev => ({
      ...prev,
      coreInterests: (prev.coreInterests || []).filter(i => i !== interest)
    }));
  };

  // Continuity Simulator
  const handleRunSimulator = async () => {
    if (!simulatorQuery.trim()) return;
    setIsSimulating(true);
    try {
      const result = await getContinuityContextForPrompt(simulatorQuery, currentSessionId);
      setSimulatedContext(result.contextText);
      setSimulatedMatches(result.referencedMemories);
    } catch (err) {
      console.warn('Simulator error:', err);
    } finally {
      setIsSimulating(false);
    }
  };

  if (!isOpen) return null;

  // Category visual helper
  const getCategoryTheme = (category: string) => {
    const norm = normalizeKnowledgeCategory(category);
    switch (norm) {
      case 'fact':
        return {
          label: 'Fact',
          badge: 'bg-sky-100 text-sky-800 border-sky-200/80',
          accent: 'border-sky-300 ring-sky-400/20',
          icon: BookOpen,
          desc: 'Verified world data, background facts & reference truths'
        };
      case 'instruction':
        return {
          label: 'Instruction',
          badge: 'bg-amber-100 text-amber-900 border-amber-200/80',
          accent: 'border-amber-300 ring-amber-400/20',
          icon: Sliders,
          desc: 'Directives, formatting rules, coding style & behavioral constraints'
        };
      case 'wisdom':
      default:
        return {
          label: 'Wisdom',
          badge: 'bg-purple-100 text-purple-900 border-purple-200/80',
          accent: 'border-purple-300 ring-purple-400/20',
          icon: Sparkles,
          desc: 'Deep insights, soul principles, life lessons & emotional presence'
        };
    }
  };

  // Render a Single Memory Card
  const renderMemoryCard = (mem: KnowledgeMemory) => {
    const isSelected = selectedMemoryIds.has(mem.id);
    const theme = getCategoryTheme(mem.category);
    const CategoryIcon = theme.icon;
    const normalizedCat = normalizeKnowledgeCategory(mem.category);

    return (
      <motion.div
        key={mem.id}
        layout
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={() => {
          if (isBulkMode) {
            handleToggleSelectMemory(mem.id);
          }
        }}
        className={`p-4 rounded-2xl bg-white border transition-all flex flex-col justify-between relative cursor-default ${
          isSelected
            ? 'border-orange-500 ring-2 ring-orange-400/40 bg-orange-50/20 shadow-md'
            : mem.pinned
            ? 'border-orange-300 ring-1 ring-orange-400/20 bg-gradient-to-br from-white to-orange-50/30'
            : 'border-stone-200 hover:border-stone-300 hover:shadow-xs'
        }`}
      >
        <div>
          {/* Card Top Row */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 flex-wrap">
              {/* Bulk Mode Checkbox */}
              {isBulkMode && (
                <button
                  type="button"
                  onClick={e => handleToggleSelectMemory(mem.id, e)}
                  className="text-stone-500 hover:text-orange-600 transition-colors p-0.5"
                >
                  {isSelected ? (
                    <CheckSquare className="w-4 h-4 text-orange-600 fill-orange-50" />
                  ) : (
                    <Square className="w-4 h-4 text-stone-400" />
                  )}
                </button>
              )}

              {/* Category Pill with Clickable Quick Switcher (mouse & touch friendly) */}
              <div className="relative">
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    setOpenCategoryMenuId(prev => (prev === mem.id ? null : mem.id));
                  }}
                  title="Click to switch category"
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 border cursor-pointer hover:opacity-85 transition-opacity ${theme.badge}`}
                >
                  <CategoryIcon className="w-2.5 h-2.5" />
                  <span>{theme.label}</span>
                </button>
                {openCategoryMenuId === mem.id && (
                  <div className="absolute left-0 top-full mt-1 flex flex-col bg-white border border-stone-200 rounded-xl shadow-lg p-1 z-20 w-32 text-xs">
                    <span className="text-[9px] font-bold text-stone-400 px-2 py-1 uppercase">Move to:</span>
                    {(['fact', 'instruction', 'wisdom'] as const).map(cat => (
                      <button
                        key={cat}
                        type="button"
                        disabled={normalizedCat === cat}
                        onClick={e => {
                          e.stopPropagation();
                          setOpenCategoryMenuId(null);
                          handleQuickChangeCategory(mem, cat);
                        }}
                        className={`text-left px-2 py-1 rounded-lg text-[11px] capitalize font-medium transition-colors ${
                          normalizedCat === cat ? 'text-stone-300 cursor-default' : 'hover:bg-stone-100 text-stone-700'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {mem.sessionTitle && (
                <span className="text-[11px] text-stone-400 flex items-center gap-1 truncate max-w-[130px]">
                  <MessageSquare className="w-2.5 h-2.5 shrink-0" />
                  <span className="truncate">{mem.sessionTitle}</span>
                </span>
              )}
            </div>

            {/* Card Action Icons */}
            <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
              <button
                onClick={() => handleTogglePin(mem)}
                title={mem.pinned ? 'Unpin from priority context' : 'Pin to priority context'}
                className={`p-1.5 rounded-lg transition-colors ${
                  mem.pinned
                    ? 'text-orange-600 hover:bg-orange-100'
                    : 'text-stone-400 hover:text-stone-700 hover:bg-stone-100'
                }`}
              >
                {mem.pinned ? <Pin className="w-3.5 h-3.5 fill-orange-600" /> : <PinOff className="w-3.5 h-3.5" />}
              </button>

              <button
                onClick={() => handleStartEdit(mem)}
                title="Edit memory"
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => handleDelete(mem.id)}
                title="Delete memory"
                className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Title & Content */}
          <h4 className="text-sm font-bold text-stone-900 mb-1 leading-snug">{mem.title}</h4>
          <p className="text-xs text-stone-600 leading-relaxed line-clamp-4">{mem.content}</p>
        </div>

        {/* Tags & Date */}
        <div className="pt-3 mt-3 border-t border-stone-100 flex items-center justify-between text-[10px] text-stone-400">
          <div className="flex items-center gap-1 flex-wrap">
            {(mem.tags || []).slice(0, 3).map((tag, idx) => (
              <span key={idx} className="px-1.5 py-0.5 rounded-sm bg-stone-100 text-stone-500">
                #{tag}
              </span>
            ))}
          </div>
          <span>{new Date(mem.updatedAt || mem.createdAt).toLocaleDateString()}</span>
        </div>
      </motion.div>
    );
  };

  return (
    <AnimatePresence>
      <div
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-stone-900/60 backdrop-blur-md"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 15 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-4xl h-[92vh] max-h-[850px] bg-stone-50 border border-stone-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-stone-800"
          onClick={e => {
            e.stopPropagation();
            if (openCategoryMenuId) setOpenCategoryMenuId(null);
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 sm:px-7 py-3.5 bg-white/90 border-b border-stone-200 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-400 flex items-center justify-center text-white shadow-md shadow-orange-500/20">
                <Brain className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-bold text-stone-900 font-sans tracking-tight">
                    Inans Knowledge Engine
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-orange-100 text-orange-800 border border-orange-200/60">
                    Cross-Session Memory &amp; Persona Link
                  </span>
                </div>
                <p className="text-xs text-stone-500">
                  Curate categorized memories, bulk edit knowledge, and attune Inans to your personality
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="refresh-knowledge-btn"
                onClick={() => refreshMemories(true)}
                title="Refresh memories from IndexedDB"
                className="p-2 rounded-xl text-stone-500 hover:text-stone-800 hover:bg-stone-100 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                id="close-knowledge-engine-btn"
                onClick={onClose}
                className="p-2 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center justify-between px-5 sm:px-7 py-2.5 bg-stone-100/80 border-b border-stone-200 gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white border border-stone-200/80 shadow-2xs">
              <button
                onClick={() => {
                  setActiveTab('memories');
                  setIsAddingNew(false);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'memories'
                    ? 'bg-orange-500 text-white shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>Memories ({memories.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('profile')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'profile'
                    ? 'bg-orange-500 text-white shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>User Personality &amp; Details</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              </button>

              <button
                onClick={() => setActiveTab('simulator')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'simulator'
                    ? 'bg-orange-500 text-white shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Context Simulator</span>
              </button>
            </div>

            {/* Quick Actions (Memories Tab) */}
            {activeTab === 'memories' && (
              <div className="flex items-center gap-2 flex-wrap">
                {/* Bulk Edit Mode Toggle Button */}
                <button
                  type="button"
                  id="toggle-bulk-mode-btn"
                  onClick={() => {
                    setIsBulkMode(!isBulkMode);
                    if (isBulkMode) setSelectedMemoryIds(new Set());
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                    isBulkMode
                      ? 'bg-stone-900 text-white border-stone-900 shadow-2xs'
                      : 'bg-white hover:bg-stone-50 text-stone-700 border-stone-200'
                  }`}
                >
                  <CheckSquare className="w-3.5 h-3.5 text-orange-500" />
                  <span>{isBulkMode ? 'Exit Bulk Mode' : 'Bulk Edit Mode'}</span>
                </button>

                <button
                  id="auto-curate-memories-btn"
                  onClick={handleAutoCurate}
                  disabled={isCurating}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/80 text-xs font-semibold transition-colors disabled:opacity-50 shadow-2xs"
                >
                  <Sparkles className={`w-3.5 h-3.5 text-amber-600 ${isCurating ? 'animate-spin' : ''}`} />
                  <span>{isCurating ? 'Curating...' : 'Auto-Curate Chats'}</span>
                </button>

                <button
                  id="add-memory-btn"
                  onClick={() => {
                    setEditingMemoryId(null);
                    setFormTitle('');
                    setFormContent('');
                    setFormTags('');
                    setFormCategory('wisdom');
                    setFormPinned(false);
                    setIsAddingNew(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold transition-colors shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Memory</span>
                </button>
              </div>
            )}
          </div>

          {/* Status Toast Notice */}
          <AnimatePresence>
            {statusNotice && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="mx-6 my-2 px-3 py-1.5 rounded-lg bg-orange-100 text-orange-900 border border-orange-200 text-xs flex items-center justify-between"
              >
                <span className="flex items-center gap-1.5 font-medium">
                  <Check className="w-3.5 h-3.5 text-orange-700" />
                  {statusNotice}
                </span>
                <button onClick={() => setStatusNotice(null)} className="text-orange-700">
                  <X className="w-3 h-3" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-7">
            {/* ============================================================ */}
            {/* TAB 1: MEMORIES (FILTER & GROUPING INTERFACE + BULK EDIT)    */}
            {/* ============================================================ */}
            {activeTab === 'memories' && (
              <div className="space-y-5">
                {/* Search Bar + Category Filter Interface + View Mode Switcher */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    {/* Search Input */}
                    <div className="relative flex-1">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                      <input
                        type="text"
                        placeholder="Search memories by keyword, topic, or session..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-stone-200 text-sm text-stone-800 placeholder-stone-400 focus:outline-hidden focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                      />
                      {searchQuery && (
                        <button
                          onClick={() => setSearchQuery('')}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* View Mode Toggle: Grouped by Category vs Flat List */}
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-100 border border-stone-200/80 shrink-0">
                      <button
                        type="button"
                        onClick={() => setViewMode('grouped')}
                        title="Group memories into distinct Fact, Instruction, and Wisdom category sections"
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                          viewMode === 'grouped'
                            ? 'bg-white text-stone-900 shadow-2xs border border-stone-200/60'
                            : 'text-stone-500 hover:text-stone-800'
                        }`}
                      >
                        <FolderTree className="w-3.5 h-3.5 text-orange-600" />
                        <span>Grouped</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('list')}
                        title="View all memories in a flat list"
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                          viewMode === 'list'
                            ? 'bg-white text-stone-900 shadow-2xs border border-stone-200/60'
                            : 'text-stone-500 hover:text-stone-800'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5 text-stone-600" />
                        <span>List</span>
                      </button>
                    </div>
                  </div>

                  {/* Filter Interface to Group & Browse by Category (Fact, Instruction, Wisdom) */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                      {/* All Button */}
                      <button
                        onClick={() => setSelectedCategory('all')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                          selectedCategory === 'all'
                            ? 'bg-stone-900 text-white border-stone-900 shadow-2xs'
                            : 'bg-white hover:bg-stone-100 text-stone-600 border-stone-200'
                        }`}
                      >
                        All <span className="opacity-70 text-[10px]">({categoryCounts.all})</span>
                      </button>

                      {/* Fact Pill */}
                      <button
                        onClick={() => setSelectedCategory('fact')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                          selectedCategory === 'fact'
                            ? 'bg-sky-700 text-white border-sky-700 shadow-2xs'
                            : 'bg-sky-50/80 hover:bg-sky-100 text-sky-900 border-sky-200/80'
                        }`}
                      >
                        <BookOpen className="w-3 h-3 text-sky-500" />
                        <span>Fact</span>
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-sky-200/60 text-sky-900 font-bold">
                          {categoryCounts.fact}
                        </span>
                      </button>

                      {/* Instruction Pill */}
                      <button
                        onClick={() => setSelectedCategory('instruction')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                          selectedCategory === 'instruction'
                            ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                            : 'bg-amber-50/80 hover:bg-amber-100 text-amber-900 border-amber-200/80'
                        }`}
                      >
                        <Sliders className="w-3 h-3 text-amber-600" />
                        <span>Instruction</span>
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-200/60 text-amber-900 font-bold">
                          {categoryCounts.instruction}
                        </span>
                      </button>

                      {/* Wisdom Pill */}
                      <button
                        onClick={() => setSelectedCategory('wisdom')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                          selectedCategory === 'wisdom'
                            ? 'bg-purple-700 text-white border-purple-700 shadow-2xs'
                            : 'bg-purple-50/80 hover:bg-purple-100 text-purple-900 border-purple-200/80'
                        }`}
                      >
                        <Sparkles className="w-3 h-3 text-purple-600" />
                        <span>Wisdom</span>
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-purple-200/60 text-purple-900 font-bold">
                          {categoryCounts.wisdom}
                        </span>
                      </button>
                    </div>

                    {/* Fast JSON Export */}
                    <button
                      onClick={handleBulkExportJSON}
                      title="Export all or selected memories as JSON"
                      className="flex items-center gap-1 text-[11px] font-semibold text-stone-500 hover:text-stone-800 transition-colors ml-auto"
                    >
                      <Download className="w-3 h-3" />
                      <span>Export JSON</span>
                    </button>
                  </div>
                </div>

                {/* ============================================================ */}
                {/* BULK EDIT TOOLBAR (Active when Bulk Mode is Enabled)          */}
                {/* ============================================================ */}
                <AnimatePresence>
                  {isBulkMode && (
                    <motion.div
                      initial={{ opacity: 0, y: -6, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: 'auto' }}
                      exit={{ opacity: 0, y: -6, height: 0 }}
                      className="p-3.5 rounded-2xl bg-gradient-to-r from-stone-900 to-stone-800 text-white shadow-lg space-y-2.5"
                    >
                      <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={handleSelectAll}
                            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-700 hover:bg-stone-600 font-medium transition-colors"
                          >
                            {selectedMemoryIds.size === filteredMemories.length && filteredMemories.length > 0 ? (
                              <>
                                <CheckSquare className="w-3.5 h-3.5 text-orange-400" />
                                <span>Deselect All</span>
                              </>
                            ) : (
                              <>
                                <Square className="w-3.5 h-3.5 text-stone-300" />
                                <span>Select All ({filteredMemories.length})</span>
                              </>
                            )}
                          </button>
                          <span className="px-2 py-0.5 rounded-full bg-orange-500/30 text-orange-300 border border-orange-500/40 font-bold text-[11px]">
                            {selectedMemoryIds.size} Selected
                          </span>
                        </div>

                        {/* Bulk Move Category Buttons */}
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-stone-400 text-[11px]">Set Category:</span>
                          <button
                            type="button"
                            disabled={selectedMemoryIds.size === 0}
                            onClick={() => handleBulkChangeCategory('fact')}
                            className="px-2.5 py-1 rounded-lg bg-sky-900/80 hover:bg-sky-800 text-sky-200 border border-sky-700/60 text-[11px] font-semibold disabled:opacity-40 transition-colors"
                          >
                            🏛️ Fact
                          </button>
                          <button
                            type="button"
                            disabled={selectedMemoryIds.size === 0}
                            onClick={() => handleBulkChangeCategory('instruction')}
                            className="px-2.5 py-1 rounded-lg bg-amber-900/80 hover:bg-amber-800 text-amber-200 border border-amber-700/60 text-[11px] font-semibold disabled:opacity-40 transition-colors"
                          >
                            📜 Instruction
                          </button>
                          <button
                            type="button"
                            disabled={selectedMemoryIds.size === 0}
                            onClick={() => handleBulkChangeCategory('wisdom')}
                            className="px-2.5 py-1 rounded-lg bg-purple-900/80 hover:bg-purple-800 text-purple-200 border border-purple-700/60 text-[11px] font-semibold disabled:opacity-40 transition-colors"
                          >
                            💡 Wisdom
                          </button>
                        </div>
                      </div>

                      {/* Secondary Actions Bar */}
                      <div className="flex items-center justify-between pt-2 border-t border-stone-700/80 gap-2 flex-wrap text-xs">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={selectedMemoryIds.size === 0}
                            onClick={() => handleBulkPin(true)}
                            className="px-2.5 py-1 rounded-lg bg-stone-700 hover:bg-stone-600 text-stone-200 text-[11px] disabled:opacity-40"
                          >
                            📌 Pin Priority
                          </button>
                          <button
                            type="button"
                            disabled={selectedMemoryIds.size === 0}
                            onClick={() => handleBulkPin(false)}
                            className="px-2.5 py-1 rounded-lg bg-stone-700 hover:bg-stone-600 text-stone-200 text-[11px] disabled:opacity-40"
                          >
                            Unpin
                          </button>
                          <button
                            type="button"
                            disabled={selectedMemoryIds.size === 0}
                            onClick={() => setShowBulkTagModal(true)}
                            className="px-2.5 py-1 rounded-lg bg-stone-700 hover:bg-stone-600 text-stone-200 text-[11px] disabled:opacity-40 flex items-center gap-1"
                          >
                            <Tag className="w-3 h-3 text-orange-400" />
                            <span>Add Tag</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          {confirmBulkDelete ? (
                            <div className="flex items-center gap-1.5 bg-rose-950/80 p-1 rounded-lg border border-rose-500/50">
                              <span className="text-[10px] text-rose-200 px-1 font-medium">Delete {selectedMemoryIds.size}?</span>
                              <button
                                type="button"
                                onClick={handleBulkDelete}
                                className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold"
                              >
                                Yes
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmBulkDelete(false)}
                                className="px-2 py-0.5 rounded bg-stone-700 hover:bg-stone-600 text-stone-200 text-[10px]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={selectedMemoryIds.size === 0}
                              onClick={() => setConfirmBulkDelete(true)}
                              className="px-2.5 py-1 rounded-lg bg-rose-600/30 hover:bg-rose-600/50 text-rose-300 border border-rose-500/40 text-[11px] font-semibold disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete Selected</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setIsBulkMode(false);
                              setSelectedMemoryIds(new Set());
                              setConfirmBulkDelete(false);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-stone-600 hover:bg-stone-500 text-white text-[11px] font-medium cursor-pointer"
                          >
                            Done
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Bulk Add Tag Input Dialog */}
                {showBulkTagModal && (
                  <div className="p-3.5 rounded-2xl bg-orange-50 border border-orange-200 flex items-center gap-2 text-xs">
                    <Tag className="w-4 h-4 text-orange-600 shrink-0" />
                    <span className="font-semibold text-orange-950">Add tag to {selectedMemoryIds.size} items:</span>
                    <input
                      type="text"
                      placeholder="e.g. priority, coding-rule, core"
                      value={bulkTagInput}
                      onChange={e => setBulkTagInput(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') handleBulkAddTag();
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-orange-300 text-xs flex-1 focus:ring-2 focus:ring-orange-400"
                    />
                    <button
                      onClick={handleBulkAddTag}
                      className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs"
                    >
                      Apply
                    </button>
                    <button
                      onClick={() => setShowBulkTagModal(false)}
                      className="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {/* Add / Edit Form Modal Sub-Panel */}
                <AnimatePresence>
                  {isAddingNew && (
                    <motion.form
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      onSubmit={handleSaveForm}
                      className="p-5 rounded-2xl bg-white border border-orange-200 shadow-sm space-y-4"
                    >
                      <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                        <h3 className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
                          <Brain className="w-4 h-4 text-orange-600" />
                          <span>{editingMemoryId ? 'Edit Knowledge Memory' : 'Curate New Knowledge Memory'}</span>
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setIsAddingNew(false);
                            setEditingMemoryId(null);
                          }}
                          className="text-stone-400 hover:text-stone-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2 space-y-1">
                          <label className="text-xs font-semibold text-stone-600">Memory Title / Key Topic</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g., Coding Standards, Creator Origin, Empathy Grounding"
                            value={formTitle}
                            onChange={e => setFormTitle(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:bg-white focus:ring-2 focus:ring-orange-500/30"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-stone-600">Category</label>
                          <select
                            value={formCategory}
                            onChange={e => setFormCategory(e.target.value as any)}
                            className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:bg-white focus:ring-2 focus:ring-orange-500/30 capitalize"
                          >
                            <option value="fact">🏛️ Fact (World & Domain Data)</option>
                            <option value="instruction">📜 Instruction (Rules & Guidelines)</option>
                            <option value="wisdom">💡 Wisdom (Insights & Soul Principles)</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-stone-600">Memory Knowledge Content</label>
                        <textarea
                          required
                          rows={3}
                          placeholder="What should Inans permanently remember, verify, and reference across conversations?"
                          value={formContent}
                          onChange={e => setFormContent(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:bg-white focus:ring-2 focus:ring-orange-500/30"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-stone-600">Tags (comma-separated)</label>
                          <input
                            type="text"
                            placeholder="typescript, architecture, goals"
                            value={formTags}
                            onChange={e => setFormTags(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:bg-white focus:ring-2 focus:ring-orange-500/30"
                          />
                        </div>

                        <div className="flex items-center justify-between pt-4 sm:pt-0">
                          <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-stone-700">
                            <input
                              type="checkbox"
                              checked={formPinned}
                              onChange={e => setFormPinned(e.target.checked)}
                              className="rounded-md border-stone-300 text-orange-600 focus:ring-orange-500 w-4 h-4"
                            />
                            <span>Pin to Priority Injection</span>
                          </label>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setIsAddingNew(false);
                                setEditingMemoryId(null);
                              }}
                              className="px-3 py-1.5 rounded-xl border border-stone-200 text-xs font-medium text-stone-600 hover:bg-stone-100"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="px-4 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs"
                            >
                              Save to IndexedDB
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>

                {/* Empty State */}
                {filteredMemories.length === 0 ? (
                  <div className="text-center py-12 px-4 rounded-2xl bg-white border border-dashed border-stone-200">
                    <BookOpen className="w-10 h-10 text-stone-300 mx-auto mb-3" />
                    <h4 className="text-base font-semibold text-stone-800">No knowledge memories found</h4>
                    <p className="text-xs text-stone-500 max-w-md mx-auto mt-1 mb-4">
                      {searchQuery
                        ? 'Try adjusting your search query or switching to another category.'
                        : 'Curate your first cross-session memory or click Auto-Curate to extract wisdom from past conversations.'}
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={handleAutoCurate}
                        className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-medium"
                      >
                        Auto-Curate From Chats
                      </button>
                      <button
                        onClick={() => {
                          setFormCategory('wisdom');
                          setIsAddingNew(true);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-medium"
                      >
                        Add Memory Manually
                      </button>
                    </div>
                  </div>
                ) : viewMode === 'grouped' && selectedCategory === 'all' ? (
                  /* ============================================================ */
                  /* GROUPED VIEW: FACT / INSTRUCTION / WISDOM SECTIONS           */
                  /* ============================================================ */
                  <div className="space-y-6">
                    {/* SECTION 1: FACTS */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-sky-50/40 border border-sky-100 space-y-3">
                      <div className="flex items-center justify-between border-b border-sky-200/60 pb-2.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-sky-600 flex items-center justify-center text-white shadow-2xs">
                            <BookOpen className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-sky-950 flex items-center gap-2">
                              <span>Facts & Grounded Knowledge</span>
                              <span className="px-2 py-0.2 rounded-full text-[10px] bg-sky-200 text-sky-900 font-bold">
                                {groupedMemories.fact.length}
                              </span>
                            </h3>
                            <p className="text-[11px] text-sky-700/80">
                              Verified world data, background facts, project truth & reference origins
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setFormCategory('fact');
                            setEditingMemoryId(null);
                            setFormTitle('');
                            setFormContent('');
                            setFormTags('fact');
                            setIsAddingNew(true);
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-900 text-xs font-semibold transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Fact</span>
                        </button>
                      </div>

                      {groupedMemories.fact.length === 0 ? (
                        <p className="text-xs text-sky-600/70 italic py-2">No facts in this view.</p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {groupedMemories.fact.map(renderMemoryCard)}
                        </div>
                      )}
                    </div>

                    {/* SECTION 2: INSTRUCTIONS */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/40 border border-amber-100 space-y-3">
                      <div className="flex items-center justify-between border-b border-amber-200/60 pb-2.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-amber-600 flex items-center justify-center text-white shadow-2xs">
                            <Sliders className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-amber-950 flex items-center gap-2">
                              <span>Instructions & Directives</span>
                              <span className="px-2 py-0.2 rounded-full text-[10px] bg-amber-200 text-amber-900 font-bold">
                                {groupedMemories.instruction.length}
                              </span>
                            </h3>
                            <p className="text-[11px] text-amber-700/80">
                              Rules, formatting guidelines, behavioral constraints & operational standards
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setFormCategory('instruction');
                            setEditingMemoryId(null);
                            setFormTitle('');
                            setFormContent('');
                            setFormTags('instruction');
                            setIsAddingNew(true);
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Instruction</span>
                        </button>
                      </div>

                      {groupedMemories.instruction.length === 0 ? (
                        <p className="text-xs text-amber-600/70 italic py-2">No instructions in this view.</p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {groupedMemories.instruction.map(renderMemoryCard)}
                        </div>
                      )}
                    </div>

                    {/* SECTION 3: WISDOM */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-purple-50/40 border border-purple-100 space-y-3">
                      <div className="flex items-center justify-between border-b border-purple-200/60 pb-2.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-purple-600 flex items-center justify-center text-white shadow-2xs">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-purple-950 flex items-center gap-2">
                              <span>Wisdom & Soul Principles</span>
                              <span className="px-2 py-0.2 rounded-full text-[10px] bg-purple-200 text-purple-900 font-bold">
                                {groupedMemories.wisdom.length}
                              </span>
                            </h3>
                            <p className="text-[11px] text-purple-700/80">
                              Deep reflections, philosophical insights, somatic grounding & emotional resonance
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setFormCategory('wisdom');
                            setEditingMemoryId(null);
                            setFormTitle('');
                            setFormContent('');
                            setFormTags('wisdom');
                            setIsAddingNew(true);
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-100 hover:bg-purple-200 text-purple-900 text-xs font-semibold transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Wisdom</span>
                        </button>
                      </div>

                      {groupedMemories.wisdom.length === 0 ? (
                        <p className="text-xs text-purple-600/70 italic py-2">No wisdom memories in this view.</p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {groupedMemories.wisdom.map(renderMemoryCard)}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* ============================================================ */
                  /* FLAT LIST VIEW (Filtered by specific category or toggle)     */
                  /* ============================================================ */
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {filteredMemories.map(renderMemoryCard)}
                  </div>
                )}
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB 2: USER DETAILS & PERSONALITY ENGINE                     */}
            {/* ============================================================ */}
            {activeTab === 'profile' && (
              <div className="max-w-3xl mx-auto space-y-6">
                {/* Header Banner */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-orange-50 via-amber-50 to-white border border-orange-200/80 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-orange-600 text-white flex items-center justify-center shadow-xs">
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-stone-900">User Details & Personality Engine</h3>
                        <p className="text-xs text-stone-500">
                          Configure the exact personal details and personality Inans accesses to attune its voice and reasoning
                        </p>
                      </div>
                    </div>

                    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Inans Attunement Active
                    </span>
                  </div>
                </div>

                <form onSubmit={handleSaveProfile} className="space-y-5">
                  {/* Card 1: Core User Details */}
                  <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-4">
                    <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider flex items-center gap-1.5 border-b border-stone-100 pb-2">
                      <BookmarkCheck className="w-4 h-4 text-orange-600" />
                      <span>1. Core Identity & Calling</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1 sm:col-span-1">
                        <label className="text-xs font-semibold text-stone-600">Preferred Calling Name</label>
                        <input
                          type="text"
                          value={localProfile.name || ''}
                          onChange={e => setLocalProfile(p => ({ ...p, name: e.target.value }))}
                          placeholder="e.g. Inans Daniel, Alex"
                          className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-xs focus:bg-white focus:ring-2 focus:ring-orange-400"
                        />
                      </div>

                      <div className="space-y-1 sm:col-span-1">
                        <label className="text-xs font-semibold text-stone-600">Role / Calling</label>
                        <input
                          type="text"
                          value={localProfile.role || ''}
                          onChange={e => setLocalProfile(p => ({ ...p, role: e.target.value }))}
                          placeholder="e.g. Creator & Engineer"
                          className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-xs focus:bg-white focus:ring-2 focus:ring-orange-400"
                        />
                      </div>

                      <div className="space-y-1 sm:col-span-1">
                        <label className="text-xs font-semibold text-stone-600">Pronouns / Address</label>
                        <input
                          type="text"
                          value={localProfile.pronouns || ''}
                          onChange={e => setLocalProfile(p => ({ ...p, pronouns: e.target.value }))}
                          placeholder="e.g. he/him, they/them"
                          className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-xs focus:bg-white focus:ring-2 focus:ring-orange-400"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-stone-600">Personal Context / Bio</label>
                      <textarea
                        rows={2}
                        value={localProfile.customBio || ''}
                        onChange={e => setLocalProfile(p => ({ ...p, customBio: e.target.value }))}
                        placeholder="Brief summary of what you care about or are working on..."
                        className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-xs focus:bg-white focus:ring-2 focus:ring-orange-400"
                      />
                    </div>
                  </div>

                  {/* Card 2: User Personality Traits */}
                  <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-4">
                    <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider flex items-center gap-1.5 border-b border-stone-100 pb-2">
                      <Sparkles className="w-4 h-4 text-orange-600" />
                      <span>2. Your Personality Traits</span>
                    </h4>

                    <p className="text-xs text-stone-500">
                      Select or add personality traits that reflect your natural energy. Inans uses these to calibrate its conversational resonance:
                    </p>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {PRESET_PERSONALITY_TRAITS.map(trait => {
                        const isSelected = localProfile.personalityTraits?.includes(trait);
                        return (
                          <button
                            key={trait}
                            type="button"
                            onClick={() => handleTogglePersonalityTrait(trait)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                              isSelected
                                ? 'bg-orange-600 text-white border-orange-600 shadow-2xs'
                                : 'bg-stone-50 hover:bg-stone-100 text-stone-700 border-stone-200'
                            }`}
                          >
                            {isSelected ? '✓ ' : '+ '}
                            {trait}
                          </button>
                        );
                      })}
                    </div>

                    {/* Custom Trait Adder */}
                    <div className="flex gap-2 pt-2">
                      <input
                        type="text"
                        placeholder="Add custom personality trait (e.g. Stoic, Dreamer)..."
                        value={newTraitInput}
                        onChange={e => setNewTraitInput(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomTrait();
                          }
                        }}
                        className="flex-1 px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-200 text-xs focus:bg-white focus:ring-2 focus:ring-orange-400"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomTrait}
                        className="px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-900 text-white text-xs font-semibold"
                      >
                        Add Trait
                      </button>
                    </div>
                  </div>

                  {/* Card 3: Communication Style */}
                  <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-4">
                    <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider flex items-center gap-1.5 border-b border-stone-100 pb-2">
                      <Sliders className="w-4 h-4 text-orange-600" />
                      <span>3. Preferred Communication Cadence</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {COMMUNICATION_PRESETS.map(preset => {
                        const isSelected = localProfile.communicationPreference === preset.desc;
                        return (
                          <div
                            key={preset.id}
                            onClick={() => setLocalProfile(p => ({ ...p, communicationPreference: preset.desc }))}
                            className={`p-3 rounded-xl border cursor-pointer transition-all ${
                              isSelected
                                ? 'bg-orange-50/80 border-orange-400 ring-1 ring-orange-300'
                                : 'bg-stone-50/60 hover:bg-stone-100/70 border-stone-200'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-bold text-stone-900">{preset.label}</span>
                              {isSelected && <Check className="w-3.5 h-3.5 text-orange-600" />}
                            </div>
                            <p className="text-[11px] text-stone-500 leading-snug">{preset.desc}</p>
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-1 pt-1">
                      <label className="text-xs font-semibold text-stone-600">Custom Communication Directive</label>
                      <input
                        type="text"
                        value={localProfile.communicationPreference || ''}
                        onChange={e => setLocalProfile(p => ({ ...p, communicationPreference: e.target.value }))}
                        placeholder="Custom instruction for how Inans should speak to you..."
                        className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-xs focus:bg-white focus:ring-2 focus:ring-orange-400"
                      />
                    </div>
                  </div>

                  {/* Card 4: Core Interests & Focus */}
                  <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-3">
                    <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider flex items-center gap-1.5 border-b border-stone-100 pb-2">
                      <Tag className="w-4 h-4 text-orange-600" />
                      <span>4. Core Interests & Passions</span>
                    </h4>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(localProfile.coreInterests || []).map((interest, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-lg bg-orange-50 text-orange-900 border border-orange-200 text-xs flex items-center gap-1"
                        >
                          <span>{interest}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveInterest(interest)}
                            className="text-orange-400 hover:text-orange-700 ml-0.5"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Add topic (e.g. Natural Intelligence, Architecture, Poetry)..."
                        value={newInterestInput}
                        onChange={e => setNewInterestInput(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddInterest();
                          }
                        }}
                        className="flex-1 px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-200 text-xs focus:bg-white focus:ring-2 focus:ring-orange-400"
                      />
                      <button
                        type="button"
                        onClick={handleAddInterest}
                        className="px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-900 text-white text-xs font-semibold"
                      >
                        Add Topic
                      </button>
                    </div>
                  </div>

                  {/* Live Inans Injection Preview */}
                  <div className="p-4 rounded-2xl bg-stone-900 text-stone-200 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-[11px] text-stone-400">
                      <span className="flex items-center gap-1.5 font-semibold text-orange-400">
                        <Bot className="w-3.5 h-3.5" />
                        <span>Live Preview: Inans Brain Injection</span>
                      </span>
                      <span>Included in Gemini System Directive</span>
                    </div>
                    <pre className="p-3 rounded-xl bg-stone-950 font-mono text-[11px] text-stone-300 whitespace-pre-wrap leading-relaxed overflow-x-auto">
{`👤 USER PROFILE & ATTUNED PERSONALITY:
• Name: "${localProfile.name || 'Friend'}"
• Calling: "${localProfile.role || 'Creator'}"
• Personality Traits: ${(localProfile.personalityTraits || []).join(', ') || 'Attuned, curious'}
• Cadence: "${localProfile.communicationPreference || 'Direct & clear'}"
• Passions: ${(localProfile.coreInterests || []).join(', ') || 'Knowledge & creation'}`}
                    </pre>
                  </div>

                  {/* Form Actions */}
                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setLocalProfile({ ...DEFAULT_USER_PROFILE })}
                      className="px-3 py-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 text-xs font-semibold"
                    >
                      Reset to Default Inans Profile
                    </button>

                    <button
                      type="submit"
                      disabled={isProfileSaving}
                      className="px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-md shadow-orange-600/20 flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Check className="w-4 h-4" />
                      <span>{isProfileSaving ? 'Saving...' : 'Save User Personality to Inans Brain'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB 3: CONTEXT INJECTION SIMULATOR                           */}
            {/* ============================================================ */}
            {activeTab === 'simulator' && (
              <div className="space-y-5 max-w-3xl mx-auto">
                <div className="p-5 rounded-2xl bg-white border border-stone-200 space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
                      <Zap className="w-4 h-4 text-orange-600" />
                      <span>Real-Time Context & Personality Simulator</span>
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Test how Inans's Knowledge Engine scans IndexedDB memories and your attuned user personality to inject context into Gemini.
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter a prompt to simulate context injection (e.g., 'What are my coding rules?')"
                      value={simulatorQuery}
                      onChange={e => setSimulatorQuery(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') handleRunSimulator();
                      }}
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:bg-white focus:ring-2 focus:ring-orange-500/30"
                    />
                    <button
                      onClick={handleRunSimulator}
                      disabled={isSimulating || !simulatorQuery.trim()}
                      className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 flex items-center gap-1.5"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>{isSimulating ? 'Simulating...' : 'Simulate'}</span>
                    </button>
                  </div>

                  {/* Sample Query Suggestions */}
                  <div className="flex items-center gap-1.5 flex-wrap text-xs">
                    <span className="text-stone-400 text-[11px]">Try queries:</span>
                    {[
                      'What is my personality?',
                      'Who created Inans?',
                      'What are my coding guidelines?',
                      'Ground and breathe with me'
                    ].map((sample, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setSimulatorQuery(sample);
                          setTimeout(() => {
                            getContinuityContextForPrompt(sample, currentSessionId).then(res => {
                              setSimulatedContext(res.contextText);
                              setSimulatedMatches(res.referencedMemories);
                            });
                          }, 50);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-orange-50 hover:text-orange-800 text-stone-600 text-[11px] transition-colors border border-stone-200/60"
                      >
                        {sample}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Simulator Output Preview */}
                {simulatedContext ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200/80">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-orange-950 flex items-center gap-1.5">
                          <Bot className="w-3.5 h-3.5 text-orange-600" />
                          <span>Generated Context Injected Into Inans Brain</span>
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-200/60 text-orange-800 font-semibold">
                          {simulatedMatches.length} Memories Matched
                        </span>
                      </div>
                      <pre className="text-xs text-stone-800 font-mono whitespace-pre-wrap bg-white/80 p-3.5 rounded-xl border border-orange-200/60 overflow-x-auto leading-relaxed">
                        {simulatedContext}
                      </pre>
                    </div>

                    {/* Matched Memories Detail */}
                    {simulatedMatches.length > 0 && (
                      <div className="p-4 rounded-2xl bg-white border border-stone-200 space-y-2">
                        <h4 className="text-xs font-bold text-stone-900">Referenced Memory Cards</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {simulatedMatches.map(m => (
                            <div key={m.id} className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-stone-800">{m.title}</span>
                                <span className="text-[9px] uppercase px-1.5 py-0.2 rounded-sm bg-stone-200 text-stone-700">
                                  {normalizeKnowledgeCategory(m.category)}
                                </span>
                              </div>
                              <div className="text-[11px] text-stone-500 truncate mt-0.5">{m.content}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-10 rounded-2xl bg-stone-100/50 border border-dashed border-stone-200 text-stone-400 text-xs">
                    Enter a prompt above and click "Simulate" to see real-time cross-session continuity and personality injection.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-5 sm:px-7 py-3 bg-white border-t border-stone-200 flex items-center justify-between text-xs text-stone-500">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>IndexedDB & Persona Engine: inans_offline_db / knowledge_memories</span>
            </div>
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-semibold transition-colors"
            >
              Done
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
