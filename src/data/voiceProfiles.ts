export interface VoiceProfile {
  id: string;
  name: string;
  tagline: string;
  icon: string;
  tone: string;
  pitch: number;
  rate: number;
  geminiLiveVoice: string; // Ursa, Kore, Aoede, Charon, Zephyr
  elevenLabsId: string;
  previewText: string;
}

export const VOICE_PROFILES: VoiceProfile[] = [
  {
    id: 'ursa-matured',
    name: 'Ursa (Gemini Matured)',
    tagline: 'Calm, poised, warm mature senior-peer voice with steady grounded presence',
    icon: '🎙️',
    tone: 'Calm & Mature',
    pitch: 0.99,
    rate: 0.98,
    geminiLiveVoice: 'Kore',
    elevenLabsId: '21m00Tcm4TlvDq8ikWAM', // Rachel
    previewText: 'I am right here with you—speaking in a calm, steady, mature voice with genuine warmth and clarity.'
  },
  {
    id: 'zephyr-breezy',
    name: 'Zephyr (Warm & Bright)',
    tagline: 'Warm, kind, gentle feminine cadence with calm conversational ease',
    icon: '🍃',
    tone: 'Warm & Kind',
    pitch: 1.0,
    rate: 0.99,
    geminiLiveVoice: 'Zephyr',
    elevenLabsId: 'EXAVITQu4vr4xnSDxMaL',
    previewText: 'Good to talk with you. Tell me what is on your mind—I am listening closely.'
  },
  {
    id: 'charon-deep',
    name: 'Charon (Deep & Mature)',
    tagline: 'Deep, calm, resonant masculine timbre with unhurried grounded steadiness',
    icon: '🌊',
    tone: 'Deep & Steady',
    pitch: 0.92,
    rate: 0.96,
    geminiLiveVoice: 'Charon',
    elevenLabsId: 'pNInz6obpgDQGcFmaJgB', // Adam
    previewText: 'Take a slow breath with me. Let us walk through this clearly, one grounded step at a time.'
  },
  {
    id: 'fenrir-grounded',
    name: 'Fenrir (Steady & Grounded)',
    tagline: 'Confident, poised, warm mature masculine presence with clear authority',
    icon: '🪵',
    tone: 'Resonant & Clear',
    pitch: 0.95,
    rate: 0.98,
    geminiLiveVoice: 'Fenrir',
    elevenLabsId: 'pNInz6obpgDQGcFmaJgB',
    previewText: 'I have got you. Share the full picture with me, and we will work through it cleanly together.'
  },
  {
    id: 'puck-crisp',
    name: 'Puck (Crisp & Expressive)',
    tagline: 'Crisp, attentive, articulate conversational cadence with natural poise',
    icon: '✨',
    tone: 'Crisp & Poised',
    pitch: 1.0,
    rate: 1.0,
    geminiLiveVoice: 'Puck',
    elevenLabsId: 'AZnzlk1XvdvUeBnXmlld',
    previewText: 'I am right here and tuned in. What idea or challenge are we tackling together today?'
  }
];

export function resolveVoiceProfile(query?: string): VoiceProfile {
  const raw = String(query || '').trim();
  const q = raw.toLowerCase();
  if (!q) return VOICE_PROFILES[0];

  const exact = VOICE_PROFILES.find(
    (p) =>
      p.name.toLowerCase() === q ||
      p.id.toLowerCase() === q ||
      p.geminiLiveVoice.toLowerCase() === q
  );
  if (exact) return exact;

  if (/\b(charon|deep\s*(?:male|masculine|man|baritone|bass)|calm\s*(?:male|masculine)|christopher)\b/i.test(q)) {
    return VOICE_PROFILES[2];
  }
  if (/\b(fenrir|masculine|male\s*voice|man'?s?\s*voice|\bmale\b|\bman\b|guy|strong\s*(?:male|masculine)|steady\s*male)\b/i.test(q)) {
    return VOICE_PROFILES[3];
  }
  if (/\b(zephyr|jenny|bright|soft\s*(?:female|woman)|warm\s*(?:female|woman))\b/i.test(q)) {
    return VOICE_PROFILES[1];
  }
  if (/\b(puck|aria|siri|crisp|lively|expressive)\b/i.test(q)) {
    return VOICE_PROFILES[4];
  }
  if (/\b(ursa|kore|aoede|emma|ava|mature|lady|woman|female|feminine|default|original|reset|back)\b/i.test(q)) {
    return VOICE_PROFILES[0];
  }

  return VOICE_PROFILES[0];
}

export const MESSAGE_REACTIONS = [
  { emoji: '❤️', label: 'Soulful', count: 0 },
  { emoji: '✨', label: 'Inspiring', count: 0 },
  { emoji: '💡', label: 'Insightful', count: 0 },
  { emoji: '🌿', label: 'Calming', count: 0 },
  { emoji: '👏', label: 'Brilliant', count: 0 },
  { emoji: '🫂', label: 'Comforting', count: 0 }
];

export function getTimeGreeting(): { greeting: string; icon: string; subtext: string } {
  const hour = new Date().getHours();
  
  const pickRandom = (items: { greeting: string; icon: string; subtext: string }[]) => {
    return items[Math.floor(Math.random() * items.length)];
  };

  if (hour >= 5 && hour < 9) {
    return pickRandom([
      { greeting: 'Good morning', icon: '🌅', subtext: 'Wishing you a clear, peaceful morning' },
      { greeting: 'Soft morning light', icon: '✨', subtext: 'A gentle, mindful start to your day' },
      { greeting: 'Early dawn greetings', icon: '🌿', subtext: 'Finding stillness in the morning quiet' },
      { greeting: 'Rise & shine', icon: '☀️', subtext: 'New horizons and fresh possibilities' }
    ]);
  } else if (hour >= 9 && hour < 12) {
    return pickRandom([
      { greeting: 'Good morning', icon: '☀️', subtext: 'Hope your morning brings focus and clarity' },
      { greeting: 'Happy mid-morning', icon: '☕', subtext: 'Stepping forward with steady momentum' },
      { greeting: 'Bright morning to you', icon: '🌿', subtext: 'Taking things one grounded step at a time' },
      { greeting: 'Good to see you', icon: '🕊️', subtext: 'Here whenever you want to think out loud' }
    ]);
  } else if (hour >= 12 && hour < 14) {
    return pickRandom([
      { greeting: 'Good midday', icon: '☀️', subtext: 'A gentle pause in the middle of your day' },
      { greeting: 'Good afternoon', icon: '🍃', subtext: 'Hope your day is flowing smoothly' },
      { greeting: 'Midday breather', icon: '☕', subtext: 'Take a slow, nourishing breath' },
      { greeting: 'Hello', icon: '✨', subtext: 'Ready whenever your curiosity sparks' }
    ]);
  } else if (hour >= 14 && hour < 18) {
    return pickRandom([
      { greeting: 'Good afternoon', icon: '☀️', subtext: 'Hope your afternoon is treating you kindly' },
      { greeting: 'Afternoon breeze', icon: '🍃', subtext: 'Channeling clarity and creative flow' },
      { greeting: 'Afternoon greetings', icon: '🌿', subtext: 'Carrying forward steady progress' },
      { greeting: 'Good to connect', icon: '✨', subtext: 'Here for questions, code, or reflections' }
    ]);
  } else if (hour >= 18 && hour < 21) {
    return pickRandom([
      { greeting: 'Good evening', icon: '🌇', subtext: 'A gentle time to unwind and reflect' },
      { greeting: 'Golden hour', icon: '🌅', subtext: 'As the day eases into quiet twilight' },
      { greeting: 'Peaceful evening', icon: '🕯️', subtext: 'Reflecting on the moments that shaped today' },
      { greeting: 'Evening greetings', icon: '🕊️', subtext: 'Holding space for your thoughts tonight' }
    ]);
  } else if (hour >= 21 && hour < 24) {
    return pickRandom([
      { greeting: 'Peaceful night', icon: '🌙', subtext: 'Resting your mind is a form of self-care' },
      { greeting: 'Good evening', icon: '✨', subtext: 'Winding down gently before rest' },
      { greeting: 'Quiet night', icon: '🕯️', subtext: 'A safe, calm space in the evening stillness' },
      { greeting: 'Restful thoughts', icon: '🌌', subtext: 'Releasing the day with ease' }
    ]);
  } else {
    return pickRandom([
      { greeting: 'Late night quiet', icon: '🌌', subtext: 'In the stillness of the midnight hours' },
      { greeting: 'Hello night owl', icon: '🦉', subtext: 'Late night thoughts and starry reflections' },
      { greeting: 'Midnight peace', icon: '🌙', subtext: 'Taking quiet time just for you' },
      { greeting: 'Stillness of night', icon: '✨', subtext: 'Gentle presence in the quietest hours' }
    ]);
  }
}
