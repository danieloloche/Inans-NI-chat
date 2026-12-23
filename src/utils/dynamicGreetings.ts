/**
 * Dynamic Welcoming Message Engine for Inans
 * Provides clean, minimal, Gemini-style short welcoming messages that rotate
 * dynamically each time the user opens or re-enters the app.
 */

export const FIVE_HOURS_MS = 5 * 60 * 60 * 1000;

export const GEMINI_WELCOMING_MESSAGES = [
  "How can I help you today?",
  "Where should we begin today?",
  "What would you like to explore or work through today?",
  "Tell me what is on your mind.",
  "Ready to think through whatever you need.",
  "Take your time. What should we explore together?",
  "What would bring you clarity or comfort right now?",
  "Let's turn your thoughts into step-by-step clarity.",
  "What idea, challenge, or question is on your mind?",
  "I'm right here with you. What shall we unpack today?",
  "A quiet space for your thoughts. Where shall we start?",
  "What are you curious about today?",
  "How can I support your thinking right now?",
  "Step-by-step or heart-to-heart, where shall we begin?"
];

/**
 * Returns a personalized clean display name for the welcoming greeting.
 */
export function getCleanGreetingName(rawName?: string): string {
  if (!rawName || typeof rawName !== 'string') return 'Inans';
  const trimmed = rawName.trim();
  // Filter out auto-generated placeholding names with digits
  const isGenerated = /^(Kind Soul|Healer|Seeker|Friend|Light|Heart)\s+\d+$/i.test(trimmed);
  if (isGenerated || trimmed.length === 0 || trimmed.length > 25) {
    return 'Inans';
  }
  return trimmed;
}

/**
 * Retrieves or rotates a dynamic welcoming message for the current app session.
 * When the user closes the app/tab and enters again (new session), a new message is selected.
 */
export function getDynamicWelcomingMessage(userName?: string): {
  headline: string;
  subtitle: string;
} {
  const cleanName = getCleanGreetingName(userName);
  const hour = new Date().getHours();

  let timeSalutation = "Hello";
  if (hour >= 5 && hour < 12) timeSalutation = "Good morning";
  else if (hour >= 12 && hour < 17) timeSalutation = "Good afternoon";
  else if (hour >= 17 && hour < 22) timeSalutation = "Good evening";
  else timeSalutation = "Peaceful night";

  const headline = `${timeSalutation}, ${cleanName}`;

  // Session-based rotation: Check sessionStorage for current session
  let currentSubtitle = '';
  try {
    currentSubtitle = sessionStorage.getItem('inans_session_welcoming_subtitle') || '';
  } catch (e) {}

  if (!currentSubtitle) {
    // Choose a new welcoming message that differs from the last stored one
    let lastUsed = '';
    try {
      lastUsed = localStorage.getItem('inans_last_welcome_subtitle') || '';
    } catch (e) {}

    const candidates = GEMINI_WELCOMING_MESSAGES.filter(msg => msg !== lastUsed);
    const pool = candidates.length > 0 ? candidates : GEMINI_WELCOMING_MESSAGES;
    currentSubtitle = pool[Math.floor(Math.random() * pool.length)];

    try {
      sessionStorage.setItem('inans_session_welcoming_subtitle', currentSubtitle);
      localStorage.setItem('inans_last_welcome_subtitle', currentSubtitle);
    } catch (e) {}
  }

  return {
    headline,
    subtitle: currentSubtitle
  };
}

/**
 * Compatibility helper for existing call sites.
 */
export function generateShortGreeting(userName?: string): string {
  const welcome = getDynamicWelcomingMessage(userName);
  return `${welcome.headline}. ${welcome.subtitle}`;
}

export function rotateWelcomingMessage(userName?: string, currentSubtitle?: string): {
  headline: string;
  subtitle: string;
} {
  const cleanName = getCleanGreetingName(userName);
  const hour = new Date().getHours();

  let timeSalutation = "Hello";
  if (hour >= 5 && hour < 12) timeSalutation = "Good morning";
  else if (hour >= 12 && hour < 17) timeSalutation = "Good afternoon";
  else if (hour >= 17 && hour < 22) timeSalutation = "Good evening";
  else timeSalutation = "Peaceful night";

  const headline = `${timeSalutation}, ${cleanName}`;
  const candidates = GEMINI_WELCOMING_MESSAGES.filter(msg => msg !== currentSubtitle);
  const pool = candidates.length > 0 ? candidates : GEMINI_WELCOMING_MESSAGES;
  const nextSubtitle = pool[Math.floor(Math.random() * pool.length)];

  try {
    sessionStorage.setItem('inans_session_welcoming_subtitle', nextSubtitle);
    localStorage.setItem('inans_last_welcome_subtitle', nextSubtitle);
  } catch (e) {}

  return { headline, subtitle: nextSubtitle };
}

export function getOrRotateWelcomeGreeting(userName?: string, _forceRotate: boolean = false): {
  text: string;
  isNewPeriod: boolean;
} {
  const welcome = getDynamicWelcomingMessage(userName);
  return {
    text: `${welcome.headline}. ${welcome.subtitle}`,
    isNewPeriod: true
  };
}
