import { Message } from '../types';

/**
 * Intelligent Client-Side Session Title Generator
 * Generates an immediate, meaningful title based on conversation content,
 * eliminating generic conversational fluff, filler words, and raw syntax.
 */
export function generateSmartSessionTitle(messages: Message[], existingTitle?: string): string {
  // If an existing title is already custom or meaningful, keep it
  if (
    existingTitle &&
    existingTitle !== 'Conversation' &&
    existingTitle !== 'Mindful Dialogue' &&
    existingTitle !== 'New Conversation' &&
    !existingTitle.startsWith('[Uploaded') &&
    !existingTitle.startsWith('Analyze the attached')
  ) {
    return existingTitle;
  }

  if (!messages || messages.length === 0) {
    return 'Mindful Dialogue';
  }

  // Find first user message with content or attachments
  const firstUser = messages.find(m => m.role === 'user' && (m.text?.trim() || (m.attachments && m.attachments.length > 0)));
  if (!firstUser) {
    return 'Mindful Dialogue';
  }

  // If there are uploaded attachments, prioritize summarizing based on file topic
  if (firstUser.attachments && firstUser.attachments.length > 0) {
    const firstAtt = firstUser.attachments[0];
    const rawFileName = firstAtt.name || 'Document';
    const cleanFileName = rawFileName.replace(/\.[a-zA-Z0-9]+$/i, '').replace(/[-_]/g, ' ').trim();
    const shortName = cleanFileName.length > 20 ? cleanFileName.slice(0, 18).trim() + '...' : cleanFileName;

    const userText = (firstUser.text || '').toLowerCase();
    if (userText.includes('error') || userText.includes('fix') || userText.includes('bug')) {
      return `Fixing ${shortName}`;
    }
    if (userText.includes('explain') || userText.includes('what is') || userText.includes('understand')) {
      return `Explanation: ${shortName}`;
    }
    if (userText.includes('summarize') || userText.includes('read') || userText.includes('review')) {
      return `Reviewing ${shortName}`;
    }
    return `Analysis: ${shortName}`;
  }

  let text = (firstUser.text || '').replace(/\[MOOD:[^\]]+\]/g, '').trim();

  // Strip slash commands
  text = text.replace(/^(\/imagine|\/image|ni imagine|build image:|create image:)\s*/i, '');

  // Strip conversational filler & polite prefixes
  text = text.replace(
    /^(can you\s+(please\s+)?(help me\s+(with\s+)?|explain\s+|tell me\s+(about\s+)?|write\s+|build\s+|show me\s+)?|could you\s+(please\s+)?|please\s+(help me\s+|explain\s+|tell me\s+)?|i want to\s+(know\s+|understand\s+|learn\s+)?|i need (help\s+with\s+|to know\s+)?|how (do|can|to|would)\s+(i\s+)?|why (when|does|is|are|do)\s+|what (is|are|does|do)\s+|tell me\s+about\s+)/i,
    ''
  ).trim();

  // If input was a simple greeting
  if (/^(hi|hello|hey|good morning|good evening|greetings|yo)\b/i.test(text) && text.length < 25) {
    // Check if there is a second turn or subsequent user message
    const subsequentUser = messages.filter(m => m.role === 'user')[1];
    if (subsequentUser && subsequentUser.text?.trim()) {
      return generateSmartSessionTitle([subsequentUser]);
    }
    return 'Warm Welcome & Greeting';
  }

  if (!text) {
    return 'Mindful Dialogue';
  }

  // Split into clean words and pick 3-6 meaningful words
  const words = text.split(/\s+/).filter(Boolean);
  const pickedWords = words.slice(0, 6);
  let candidate = pickedWords.join(' ');

  // Clean trailing punctuation
  candidate = candidate.replace(/[?!,.:;~*#`-]+$/, '').trim();

  if (candidate.length > 36) {
    candidate = candidate.slice(0, 34).trim() + '...';
  }

  // Format to Title Case
  const formatted = candidate
    .split(' ')
    .map((word, idx) => {
      const lower = word.toLowerCase();
      // Keep minor prepositions lowercase unless first word
      if (idx > 0 && ['a', 'an', 'the', 'and', 'but', 'or', 'for', 'nor', 'on', 'at', 'to', 'from', 'by', 'of', 'in', 'with'].includes(lower)) {
        return lower;
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');

  return formatted || 'Thoughtful Dialogue';
}

// In-flight and completed trackers to prevent duplicate API requests for the same session ID
const inFlightTitleSummaries = new Set<string>();
const attemptedTitleSummaries = new Set<string>();

/**
 * Calls backend automated title summarizer powered by Gemini API
 */
export async function fetchAiSessionTitle(
  sessionId: string,
  messages: Message[],
  currentTitle?: string,
  options?: { force?: boolean }
): Promise<{ title: string; source: 'ai' | 'heuristic' } | null> {
  if (!messages || messages.length === 0 || !sessionId) {
    return null;
  }

  // Prevent repeated automatic calls for a session that already attempted AI titling
  if (!options?.force && attemptedTitleSummaries.has(sessionId)) {
    return null;
  }

  // If already being summarized, avoid duplicate call
  if (inFlightTitleSummaries.has(sessionId)) {
    return null;
  }

  inFlightTitleSummaries.add(sessionId);

  try {
    const compactMessages = messages.slice(0, 6).map(m => ({
      role: m.role,
      text: (m.text || '').slice(0, 400),
      attachments: m.attachments ? m.attachments.map(a => ({ name: a.name, type: a.type })) : undefined,
    }));

    const response = await fetch('/api/summarize-session-title', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: compactMessages,
        currentTitle,
      }),
    });

    attemptedTitleSummaries.add(sessionId);

    if (!response.ok) {
      throw new Error(`Title summarization failed with status ${response.status}`);
    }

    const data = await response.json();
    if (data && data.title && typeof data.title === 'string') {
      const cleanTitle = data.title.trim().replace(/^["'`]|["'`]$/g, '').replace(/[.:;!]+$/, '').trim();
      return {
        title: cleanTitle,
        source: data.source || 'ai',
      };
    }

    return null;
  } catch (err) {
    console.warn('[Session Title Summarizer] Notice:', err);
    return null;
  } finally {
    inFlightTitleSummaries.delete(sessionId);
  }
}
