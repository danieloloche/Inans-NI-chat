export interface Affirmation {
  id: string;
  text: string;
  theme: 'Self-Compassion' | 'Inner Calm' | 'Presence' | 'Courage' | 'Quiet Strength' | 'Gentleness' | 'Hope' | 'Patience' | 'Belonging';
  author: string;
  promptSuggestion?: string;
}

export const INANS_AFFIRMATIONS: Affirmation[] = [
  {
    id: 'aff-1',
    text: "You don't need to carry the whole mountain all at once. Just this one breath, this one gentle step, is more than enough.",
    theme: 'Quiet Strength',
    author: 'inans',
    promptSuggestion: "How can I remind myself to take things one step at a time today?"
  },
  {
    id: 'aff-2',
    text: "Your worth is not measured by your productivity today. You are allowed to simply exist, breathe, and be held by the moment.",
    theme: 'Self-Compassion',
    author: 'inans',
    promptSuggestion: "I feel a bit overwhelmed with expectations. Can you remind me of my inherent worth?"
  },
  {
    id: 'aff-3',
    text: "Even on days when your energy is a quiet whisper, you are still growing beneath the surface like roots in spring soil.",
    theme: 'Patience',
    author: 'inans',
    promptSuggestion: "How do I practice patience with myself when my energy feels low?"
  },
  {
    id: 'aff-4',
    text: "Give yourself permission to soften your shoulders and unclench your jaw. You are safe in this moment right now.",
    theme: 'Inner Calm',
    author: 'inans',
    promptSuggestion: "Can we do a short grounding exercise together?"
  },
  {
    id: 'aff-5',
    text: "You are allowed to feel whatever is in your heart without having to fix or explain it. Every emotion has a right to be felt.",
    theme: 'Empathy' as any,
    author: 'inans',
    promptSuggestion: "I'm experiencing a mix of emotions right now and would love to talk through them."
  },
  {
    id: 'aff-6',
    text: "Small acts of kindness to yourself ripple further than you know. Offer yourself the same warmth you so freely give to others.",
    theme: 'Gentleness',
    author: 'inans',
    promptSuggestion: "What are some gentle ways I can show kindness to myself today?"
  },
  {
    id: 'aff-7',
    text: "You have survived all of your hardest days so far. There is a deep, quiet resilience in you that never truly leaves.",
    theme: 'Courage',
    author: 'inans',
    promptSuggestion: "Remind me of my strength when uncertainty shows up."
  },
  {
    id: 'aff-8',
    text: "Today doesn't require perfection; it only asks for your honest presence. Show up gently as you are.",
    theme: 'Presence',
    author: 'inans',
    promptSuggestion: "Help me stay grounded in the present moment today."
  },
  {
    id: 'aff-9',
    text: "It is okay to pause and say 'not now.' Setting gentle boundaries is an act of deep reverence for your peace.",
    theme: 'Self-Compassion',
    author: 'inans',
    promptSuggestion: "How can I set gentle boundaries without feeling guilty?"
  },
  {
    id: 'aff-10',
    text: "The universe is not in a hurry with you. Allow yourself the grace of becoming at your own natural pace.",
    theme: 'Patience',
    author: 'inans',
    promptSuggestion: "I feel behind in life. Can you give me a more compassionate perspective?"
  },
  {
    id: 'aff-11',
    text: "You belong here. Your thoughts, your voice, and your heart are welcome in this world just as they are.",
    theme: 'Belonging',
    author: 'inans',
    promptSuggestion: "Help me reconnect with a feeling of belonging and peace."
  },
  {
    id: 'aff-12',
    text: "Trust the pauses between the notes. That is often where the most beautiful harmony of your life begins.",
    theme: 'Inner Calm',
    author: 'inans',
    promptSuggestion: "What does it mean to trust the quiet pauses in life?"
  },
  {
    id: 'aff-13',
    text: "You don't have to figure out the whole future today. Just honor what your heart needs in the next ten minutes.",
    theme: 'Presence',
    author: 'inans',
    promptSuggestion: "How can I focus on right now instead of worrying about tomorrow?"
  },
  {
    id: 'aff-14',
    text: "Whatever you couldn't finish today is not a failure—it's simply where you rest until tomorrow's sun rises.",
    theme: 'Gentleness',
    author: 'inans',
    promptSuggestion: "Help me release the urge to be hard on myself before resting."
  },
  {
    id: 'aff-15',
    text: "Like the sky that holds every storm without breaking, you have the space within you to hold whatever life brings.",
    theme: 'Quiet Strength',
    author: 'inans',
    promptSuggestion: "Can you help me cultivate inner space and emotional peace today?"
  },
  {
    id: 'aff-16',
    text: "Every morning is a quiet invitation from life to start fresh, free of yesterday's burdens.",
    theme: 'Hope',
    author: 'inans',
    promptSuggestion: "What is an uplifting intention I can carry throughout my day?"
  },
  {
    id: 'aff-17',
    text: "Celebrate the quiet victories: getting out of bed, taking a deep breath, choosing kindness over criticism.",
    theme: 'Self-Compassion',
    author: 'inans',
    promptSuggestion: "Let's acknowledge some quiet, overlooked victories together."
  },
  {
    id: 'aff-18',
    text: "Your sensitivity is not a weakness; it is the open window through which you experience the depth and beauty of this world.",
    theme: 'Quiet Strength',
    author: 'inans',
    promptSuggestion: "How can I embrace my sensitivity as a strength?"
  }
];

export interface StoredDailyAffirmation {
  date: string; // YYYY-MM-DD
  affirmation: Affirmation;
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDailyAffirmation(): Affirmation {
  const todayStr = getTodayDateString();
  const STORAGE_KEY = 'inans_daily_affirmation';

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: StoredDailyAffirmation = JSON.parse(raw);
      if (parsed && parsed.date === todayStr && parsed.affirmation) {
        return parsed.affirmation;
      }
    }
  } catch (err) {
    console.warn("Failed to read daily affirmation from localStorage:", err);
  }

  // Generate deterministic or random daily pick based on the date string seed
  const hash = todayStr.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const selectedIndex = hash % INANS_AFFIRMATIONS.length;
  const chosenAffirmation = INANS_AFFIRMATIONS[selectedIndex] || INANS_AFFIRMATIONS[0];

  try {
    const stored: StoredDailyAffirmation = {
      date: todayStr,
      affirmation: chosenAffirmation
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch (err) {
    console.warn("Failed to write daily affirmation to localStorage:", err);
  }

  return chosenAffirmation;
}

export function refreshDailyAffirmation(currentId?: string): Affirmation {
  const todayStr = getTodayDateString();
  const STORAGE_KEY = 'inans_daily_affirmation';
  
  const pool = INANS_AFFIRMATIONS.filter(a => a.id !== currentId);
  const randomIndex = Math.floor(Math.random() * pool.length);
  const newAffirmation = pool[randomIndex] || INANS_AFFIRMATIONS[0];

  try {
    const stored: StoredDailyAffirmation = {
      date: todayStr,
      affirmation: newAffirmation
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch (err) {
    console.warn("Failed to update daily affirmation in localStorage:", err);
  }

  return newAffirmation;
}

export function getSavedAffirmations(): Affirmation[] {
  try {
    const raw = localStorage.getItem('inans_saved_affirmations');
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.warn("Failed to get saved affirmations:", err);
  }
  return [];
}

export function saveAffirmationsList(list: Affirmation[]): void {
  try {
    localStorage.setItem('inans_saved_affirmations', JSON.stringify(list));
  } catch (err) {
    console.warn("Failed to save affirmations list:", err);
  }
}
