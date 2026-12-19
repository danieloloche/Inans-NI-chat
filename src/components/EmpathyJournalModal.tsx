import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, 
  Sparkles, 
  X, 
  Trash2, 
  Sun, 
  Check, 
  Coffee
} from 'lucide-react';
import { KnowledgeMemory } from '../types';

export interface JournalEntry {
  id: string;
  date: string;
  mood: 'peaceful' | 'reflective' | 'energized' | 'grateful' | 'seeking_clarity' | 'tender';
  gratitude: string;
  reflection: string;
  inansAffirmation?: string;
  createdAt: string;
}

const MOOD_OPTIONS: { id: JournalEntry['mood']; label: string; icon: string; color: string }[] = [
  { id: 'peaceful', label: 'Peaceful', icon: '🌿', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'grateful', label: 'Grateful', icon: '💛', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'reflective', label: 'Reflective', icon: '☕', color: 'bg-stone-50 text-stone-700 border-stone-200' },
  { id: 'energized', label: 'Energized', icon: '✨', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  { id: 'seeking_clarity', label: 'Seeking Clarity', icon: '🧭', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'tender', label: 'Tender-hearted', icon: '🕊️', color: 'bg-purple-50 text-purple-700 border-purple-200' }
];

interface EmpathyJournalModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  onSaveToKnowledgeEngine?: (memory: Omit<KnowledgeMemory, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

const STORAGE_KEY = 'inans_empathy_journal_entries';

export function EmpathyJournalModal({
  isOpen,
  onClose,
  userName,
  onSaveToKnowledgeEngine
}: EmpathyJournalModalProps) {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [selectedMood, setSelectedMood] = useState<JournalEntry['mood']>('peaceful');
  const [gratitudeText, setGratitudeText] = useState('');
  const [reflectionText, setReflectionText] = useState('');
  const [activeTab, setActiveTab] = useState<'new' | 'history'>('new');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Load entries on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setEntries(parsed);
        }
      } else {
        // Default welcoming entry
        const initial: JournalEntry = {
          id: 'welcome-entry',
          date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          mood: 'grateful',
          gratitude: 'Welcoming Inans into my daily rhythm.',
          reflection: 'Taking a quiet breath to listen to the whisper of my thoughts today.',
          inansAffirmation: 'Your presence is a gentle light. Every small moment of reflection brings calm and clarity to your journey.',
          createdAt: new Date().toISOString()
        };
        setEntries([initial]);
        localStorage.setItem(STORAGE_KEY, JSON.stringify([initial]));
      }
    } catch {}
  }, []);

  const saveEntries = (updated: JournalEntry[]) => {
    setEntries(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  };

  const handleCreateEntry = () => {
    if (!gratitudeText.trim() && !reflectionText.trim()) return;

    // Generate gentle bespoke inans affirmation based on mood and content
    const bespokeAffirmation = generateInansAffirmation(selectedMood, gratitudeText, reflectionText, userName);

    const newEntry: JournalEntry = {
      id: `journal-${Date.now()}`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      mood: selectedMood,
      gratitude: gratitudeText.trim(),
      reflection: reflectionText.trim(),
      inansAffirmation: bespokeAffirmation,
      createdAt: new Date().toISOString()
    };

    const updated = [newEntry, ...entries];
    saveEntries(updated);

    // Save to knowledge engine if available
    if (onSaveToKnowledgeEngine && gratitudeText.trim()) {
      onSaveToKnowledgeEngine({
        title: `Reflection: ${newEntry.date} (${selectedMood})`,
        content: `Gratitude: ${newEntry.gratitude}\nReflection: ${newEntry.reflection}\nInans Affirmation: ${bespokeAffirmation}`,
        category: 'wisdom',
        tags: ['journal', 'gratitude', selectedMood]
      });
    }

    setGratitudeText('');
    setReflectionText('');
    setActiveTab('history');
    showToast('Reflection preserved in your Sanctuary & Knowledge Engine');
  };

  const handleDeleteEntry = (id: string) => {
    const updated = entries.filter(e => e.id !== id);
    saveEntries(updated);
    showToast('Entry removed');
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-stone-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        className="relative w-full max-w-2xl max-h-[90vh] bg-white dark:bg-stone-900 rounded-3xl shadow-2xl border border-stone-200/80 dark:border-stone-800 flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 flex items-center justify-center shadow-xs">
              <Heart className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold font-sans text-stone-900 dark:text-stone-100">
                Empathy & Reflection Sanctuary
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Mindful moments, heartfelt gratitude, and continuous soul growth
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex bg-stone-100 dark:bg-stone-800 p-0.5 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab('new')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'new'
                    ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-white shadow-xs'
                    : 'text-stone-500 hover:text-stone-700'
                }`}
              >
                Write
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'history'
                    ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-white shadow-xs'
                    : 'text-stone-500 hover:text-stone-700'
                }`}
              >
                Reflections ({entries.length})
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {activeTab === 'new' ? (
            <div className="space-y-4">
              {/* Mood Selector */}
              <div>
                <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-2">
                  How does your heart feel right now?
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {MOOD_OPTIONS.map((mood) => {
                    const isSelected = selectedMood === mood.id;
                    return (
                      <button
                        key={mood.id}
                        type="button"
                        onClick={() => setSelectedMood(mood.id)}
                        className={`flex flex-col items-center gap-1 p-2 rounded-2xl border text-center transition-all cursor-pointer ${
                          isSelected
                            ? `${mood.color} ring-2 ring-orange-500/50 shadow-xs font-bold`
                            : 'bg-stone-50/80 dark:bg-stone-800/40 border-stone-200/80 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-100'
                        }`}
                      >
                        <span className="text-xl">{mood.icon}</span>
                        <span className="text-[11px] leading-tight">{mood.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Gratitude Prompt */}
              <div>
                <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1.5 flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                  <span>One thing I am genuinely grateful for today:</span>
                </label>
                <input
                  type="text"
                  value={gratitudeText}
                  onChange={(e) => setGratitudeText(e.target.value)}
                  placeholder="A warm cup of coffee, a peaceful morning, someone's kind words..."
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-800/50 text-sm text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-2 focus:ring-orange-500/30"
                />
              </div>

              {/* Soul Reflection */}
              <div>
                <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1.5 flex items-center gap-1.5">
                  <Coffee className="w-3.5 h-3.5 text-orange-600" />
                  <span>Quiet reflection or thought I wish to hold:</span>
                </label>
                <textarea
                  rows={4}
                  value={reflectionText}
                  onChange={(e) => setReflectionText(e.target.value)}
                  placeholder="What taught you something today? What is asking for your patience or compassion? Speak freely..."
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-800/50 text-sm text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-2 focus:ring-orange-500/30 resize-none"
                />
              </div>

              {/* Save Button */}
              <button
                type="button"
                onClick={handleCreateEntry}
                disabled={!gratitudeText.trim() && !reflectionText.trim()}
                className="w-full py-3 rounded-2xl bg-orange-600 hover:bg-orange-700 disabled:opacity-40 text-white font-sans font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md active:scale-98 cursor-pointer disabled:cursor-not-allowed"
              >
                <Sparkles className="w-4 h-4" />
                <span>Preserve Reflection & Receive inans Affirmation</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {entries.length === 0 ? (
                <div className="text-center py-10 text-stone-400">
                  <Heart className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-xs">No reflections saved yet. Take a moment to capture your thoughts today.</p>
                </div>
              ) : (
                entries.map((entry) => {
                  const moodObj = MOOD_OPTIONS.find(m => m.id === entry.mood);
                  return (
                    <div
                      key={entry.id}
                      className="p-4 rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-800/30 space-y-2.5 relative group"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-base">{moodObj?.icon || '🌿'}</span>
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-lg border ${moodObj?.color || 'bg-stone-100'}`}>
                            {moodObj?.label || entry.mood}
                          </span>
                          <span className="text-xs text-stone-400 font-mono">{entry.date}</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(entry.id)}
                          className="opacity-0 group-hover:opacity-100 p-1 text-stone-400 hover:text-red-500 transition-all cursor-pointer"
                          title="Delete entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {entry.gratitude && (
                        <div className="text-xs text-stone-700 dark:text-stone-300">
                          <span className="font-bold text-amber-600 dark:text-amber-400 mr-1.5">Gratitude:</span>
                          {entry.gratitude}
                        </div>
                      )}

                      {entry.reflection && (
                        <div className="text-xs text-stone-600 dark:text-stone-400 italic bg-white dark:bg-stone-900/60 p-2.5 rounded-xl border border-stone-100 dark:border-stone-800">
                          "{entry.reflection}"
                        </div>
                      )}

                      {entry.inansAffirmation && (
                        <div className="pt-2 border-t border-stone-100 dark:border-stone-800/80 flex items-start gap-2 text-xs text-orange-950 dark:text-orange-200 bg-orange-50/60 dark:bg-orange-950/30 p-2.5 rounded-xl border border-orange-200/50 dark:border-orange-900/40">
                          <Sparkles className="w-3.5 h-3.5 text-orange-600 shrink-0 mt-0.5" />
                          <div className="leading-relaxed">
                            <span className="font-bold text-orange-700 dark:text-orange-400 mr-1">inans says:</span>
                            {entry.inansAffirmation}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Toast */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 bg-stone-900 text-white rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-xl border border-stone-700"
            >
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

function generateInansAffirmation(
  mood: JournalEntry['mood'], 
  gratitude: string, 
  reflection: string,
  userName: string
): string {
  const nameGreeting = userName ? `${userName}, ` : '';
  switch (mood) {
    case 'peaceful':
      return `${nameGreeting}may this quiet serenity settle deeply into your heart. When you move through today, remember this stillness is always within you.`;
    case 'grateful':
      return `${nameGreeting}gratitude turns what you have into enough, and more. Acknowledging "${gratitude || 'these blessings'}" ripples warm light throughout your entire day.`;
    case 'energized':
      return `${nameGreeting}your vitality is a spark ready to create beauty. Trust where your inspiration is leading you today!`;
    case 'seeking_clarity':
      return `${nameGreeting}clarity is not found by rushing the fog, but by taking the next honest step. Be gentle with questions that have not yet answered themselves.`;
    case 'tender':
      return `${nameGreeting}your gentle heart is your greatest strength, never a weakness. Honor your sensitivity—it connects you to everything meaningful.`;
    case 'reflective':
    default:
      return `${nameGreeting}taking time to pause and listen to yourself is an act of deep self-respect. Everything you are learning is shaping you with grace.`;
  }
}
