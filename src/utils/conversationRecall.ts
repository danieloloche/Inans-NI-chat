import type {
  ChatSession,
  ConversationRecallSessionSummary,
  ConversationRecallSnapshot,
  CurrentThreadContextSummary,
  DiscussionRecallResult,
  Message,
  WorkspaceFileEntry,
} from '../types';

export const STORAGE_CONVERSATION_SUMMARIES_KEY = 'inans_conversation_summaries_v1';

export const ALL_RECALL_SOURCE_NAMES = [
  'Memory',
  'Recent Conversation History',
  'Personal Context Retrieval',
  'Current Conversation Context',
  'Saved Conversation Summaries',
  'Model Knowledge',
  'Context Retrieval',
  'Conversation Reference Data',
  'Cross-Conversation Context',
  'Reasoning and Information Synthesis',
] as const;

export type RecallSourceName = (typeof ALL_RECALL_SOURCE_NAMES)[number];

const SHORT_TECH_TOKENS = new Set([
  'ai', 'ni', 'ml', 'dl', 'rl', 'cv', 'ui', 'ux', 'db', 'js', 'ts', 'py', 'go', 'rs', 'os', 'io', 'id', 'ip',
  'api', 'sdk', 'cli', 'ide', 'css', 'sql', 'svg', 'png', 'jpg', 'gif', 'pdf', 'csv', 'xml', 'pwa', 'rag',
  'llm', 'nlp', 'app', 'web', 'dev', 'bug', 'fix', 'git', 'ssh', 'tls', 'ssl', 'jwt', 'dns', 'cdn', 'seo',
  'faq', 'rss', 'tcp', 'udp', 'aws', 'gcp', '3d', '2d', 'fx', 'btc', 'eth', 'sol', 'usd', 'ngn',
  'eur', 'gbp', 'cad', 'aud', 'jpy', 'bio', 'job', 'art', 'tag', 'key', 'map', 'log', 'cpu', 'gpu', 'ram',
  'tts', 'asr', 'ocr', 'mcp', 'rfc', 'mdn', 'cve', 'dom', 'ssr', 'spa', 'orm', 'env', 'npm', 'pip', 'url',
]);

const RECALL_STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'as', 'at',
  'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by', 'can', 'cannot',
  'could', 'did', 'do', 'does', 'doing', 'don', 'dont', 'down', 'during', 'each', 'few', 'for', 'from',
  'further', 'had', 'has', 'have', 'having', 'he', 'her', 'here', 'hers', 'him', 'his', 'how', 'i', 'if',
  'in', 'into', 'is', 'it', 'its', 'just', 'let', 'like', 'me', 'more', 'most', 'my', 'no', 'nor', 'not',
  'now', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'our', 'out', 'over', 'own', 'please', 'same',
  'she', 'should', 'so', 'some', 'such', 'tell', 'than', 'that', 'the', 'their', 'them', 'then', 'there',
  'these', 'they', 'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very', 'want', 'was',
  'we', 'were', 'what', 'when', 'where', 'which', 'while', 'who', 'why', 'will', 'with', 'would', 'you',
  'your', 'inans', 'hey', 'hello', 'thanks', 'thank', 'okay', 'yeah', 'yes', 'also', 'really', 'thing',
  'things', 'something', 'anything', 'everything', 'make', 'made', 'know', 'think', 'need', 'help', 'using',
]);

const GENERIC_RECALL_META_WORDS = new Set([
  'remember', 'recall', 'recalled', 'recalling', 'memory', 'memories', 'previous', 'previously', 'earlier', 'before',
  'last', 'time', 'past', 'yesterday', 'today', 'week', 'recent', 'recently', 'chat', 'chats', 'chatting', 'talk',
  'talked', 'talking', 'discuss', 'discussed', 'discussing', 'discussion', 'discussions', 'conversation',
  'conversations', 'session', 'sessions', 'thread', 'threads', 'history', 'context', 'summary', 'summaries',
  'summarize', 'summarizing', 'recap', 'continue', 'continued', 'continuing', 'resume', 'resuming', 'revisit',
  'stopped', 'stop', 'stopping', 'left', 'off', 'another', 'remind', 'reminded', 'said', 'say', 'saying',
  'wrote', 'write', 'asked', 'ask', 'spoke', 'speak', 'mentioned', 'mention', 'tools', 'tool', 'sources', 'source',
  'used', 'list', 'show', 'give', 'message', 'messages', 'topic', 'topics', 'detail', 'details', 'prior', 'ago',
  'already', 'ever', 'again', 'cover', 'covered', 'covering', 'decide', 'decided', 'pick', 'back', 'catch',
  'working', 'work', 'worked', 'shared', 'share', 'notes', 'note', 'review', 'check',
]);

interface CachedSummaryRecord {
  updatedAt: string;
  messageCount: number;
  title: string;
  entry: ConversationRecallSessionSummary;
}

function safeIso(ts: unknown): string | undefined {
  if (!ts) return undefined;
  if (ts instanceof Date) return Number.isNaN(ts.getTime()) ? undefined : ts.toISOString();
  if (typeof ts === 'string') {
    const trimmed = ts.trim();
    return trimmed || undefined;
  }
  return undefined;
}

export function formatShortRecallDate(iso?: string): string {
  if (!iso) return 'unknown date';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  try {
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

export function cleanRecallText(raw: string, maxLen = 220): string {
  if (!raw || typeof raw !== 'string') return '';
  const cleaned = raw
    .replace(/<thought>[\s\S]*?<\/thought>/gi, ' ')
    .replace(/\[MOOD:\s*[^\]]+\]/gi, ' ')
    .replace(/```[\s\S]*?```/g, ' [code] ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_`~>]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, Math.max(0, maxLen - 1)).trimEnd()}…`;
}

export function tokenizeRecallText(text: string): string[] {
  if (!text) return [];
  const raw = text
    .toLowerCase()
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const out: string[] = [];
  for (const w of raw) {
    const clean = w.replace(/^-+|-+$/g, '');
    if (!clean) continue;
    if (SHORT_TECH_TOKENS.has(clean)) {
      out.push(clean);
      continue;
    }
    if (clean.length < 3 || RECALL_STOP_WORDS.has(clean)) continue;
    let stem = clean;
    if (stem.length >= 6 && /(?:ies|ing|ment|ness|less|ful)$/.test(stem)) {
      stem = stem.replace(/(?:ies|ing|ment|ness|less|ful)$/, '');
      if (/([bcdfghjklmnpqrstvwxz])\1$/.test(stem) && stem.length >= 4) {
        stem = stem.slice(0, -1);
      }
    } else if (stem.length >= 5 && stem.endsWith('ed') && !stem.endsWith('eed')) {
      stem = stem.slice(0, -2);
      if (/([bcdfghjklmnpqrstvwxz])\1$/.test(stem) && stem.length >= 4) {
        stem = stem.slice(0, -1);
      }
    } else if (stem.length >= 5 && /(?:ch|sh|x|z|ss)es$/.test(stem)) {
      stem = stem.slice(0, -2);
    } else if (stem.length >= 4 && stem.endsWith('s') && !/(?:ss|us|is|js|ts)$/.test(stem)) {
      stem = stem.slice(0, -1);
    }
    out.push(stem.length >= 3 ? stem : clean);
  }
  return out;
}

const STEMMED_RECALL_META_WORDS = new Set<string>(
  Array.from(GENERIC_RECALL_META_WORDS).flatMap((w) => [w, ...tokenizeRecallText(w)])
);

export function isExplicitRecallQuery(prompt: string): boolean {
  const q = String(prompt || '').trim();
  if (!q) return false;
  return /\b(do you remember|remember when|remember what|remember that|remember my|remember our|did we (?:ever |already )?(?:talk|discuss|chat|say|cover|decide|build|work|mention|plan)|have we (?:ever |already )?(?:talked|discussed|chatted|covered|decided|worked|mentioned)|what did (?:we|i|you) (?:talk|discuss|chat|say|decide|agree|work|cover|do|mention|ask|stop)|what were (?:we|i|you) (?:talking|discussing|working|doing|covering|building|planning)|what we (?:talked|discussed|covered|built|worked|decided|agreed|said)|where did we (?:leave off|stop|end)|where we (?:left off|stop|stopped)|pick up where|continue (?:from )?(?:where|our (?:last|previous|earlier))|resume (?:from )?(?:where|our (?:last|previous|earlier)|the (?:last|previous|earlier))|catch me up|last time we|in (?:our|my|the) (?:last|previous|earlier|other|past|prior) (?:chat|conversation|discussion|session|thread)|previous (?:chat|chats|conversation|conversations|discussion|discussions|session|sessions|topic|topics)|past (?:chat|chats|conversation|conversations|discussion|discussions|session|sessions)|earlier (?:today|in this chat|conversation|discussion|message|we talked|you said|i said|i asked)|recap (?:our|the|this)|summarize (?:our|my|the) (?:past|previous|earlier|recent|last)? ?(?:chat|chats|conversation|conversations|discussion|discussions)|what do you (?:remember|know) about me|remind me (?:what|about|of)|cross[- ]conversation|saved conversation summar|conversation history|recall (?:our|my|the|previous|earlier)|yesterday(?:'s)? (?:chat|discussion|conversation)|from before|earlier on)\b/i.test(q);
}

export function isSubstantiveMessage(m: Message | { role?: string; text?: string; id?: string; isGreeting?: boolean }): boolean {
  if (!m || (m.role !== 'user' && m.role !== 'model')) return false;
  if ('isGreeting' in m && m.isGreeting) return false;
  if ('id' in m && typeof m.id === 'string' && m.id.startsWith('model-error-')) return false;
  const txt = cleanRecallText(String(m.text || ''), 400);
  if (txt.length < 2) return false;
  if (m.role === 'model' && /^offline review mode/i.test(txt)) return false;
  return true;
}

export function extractKeyTopicsFromMessages(
  messages: Array<{ role?: string; text?: string }>,
  title?: string,
  maxTopics = 6
): string[] {
  const counts = new Map<string, number>();
  const addTokens = (text: string, weight: number) => {
    const rawWords = text
      .toLowerCase()
      .replace(/[^\w\s-]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
    for (const w of rawWords) {
      const clean = w.replace(/^-+|-+$/g, '');
      if (!clean || RECALL_STOP_WORDS.has(clean) || GENERIC_RECALL_META_WORDS.has(clean)) continue;
      if (clean.length < 3 && !SHORT_TECH_TOKENS.has(clean)) continue;
      if (/^\d+$/.test(clean) && clean.length < 3) continue;
      counts.set(clean, (counts.get(clean) || 0) + weight);
    }
  };

  if (title && !/^(conversation|mindful dialogue|new conversation|warm welcome & greeting|thoughtful dialogue)$/i.test(title.trim())) {
    addTokens(title, 3.5);
  }
  for (const m of messages) {
    if (!m.text) continue;
    const snippet = cleanRecallText(m.text, 280);
    addTokens(snippet, m.role === 'user' ? 1.8 : 0.7);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxTopics)
    .map(([word]) => word);
}

export function buildSessionSummary(session: ChatSession): ConversationRecallSessionSummary {
  const valid = (Array.isArray(session.messages) ? session.messages : []).filter(isSubstantiveMessage);
  const userMsgs = valid.filter((m) => m.role === 'user');
  const modelMsgs = valid.filter((m) => m.role === 'model');

  const firstUser = userMsgs[0] ? cleanRecallText(userMsgs[0].text, 120) : '';
  const midUser = userMsgs.length >= 4 ? cleanRecallText(userMsgs[Math.floor(userMsgs.length / 2)].text, 90) : '';
  const lastUser = userMsgs.length >= 2 ? cleanRecallText(userMsgs[userMsgs.length - 1].text, 110) : '';
  const lastModel = modelMsgs.length > 0 ? cleanRecallText(modelMsgs[modelMsgs.length - 1].text, 130) : '';

  const summaryParts: string[] = [];
  if (firstUser) summaryParts.push(`Started with: "${firstUser}"`);
  if (midUser && midUser !== firstUser && midUser !== lastUser) summaryParts.push(`Also covered: "${midUser}"`);
  if (lastUser && lastUser !== firstUser) summaryParts.push(`Latest ask: "${lastUser}"`);
  if (lastModel) summaryParts.push(`Outcome: ${lastModel}`);

  const summary = summaryParts.join(' • ').slice(0, 420) || (session.title || 'Saved conversation');
  const keyTopics = extractKeyTopicsFromMessages(valid.slice(-24), session.title, 6);

  // Pick opening user turn + most recent 5 substantive user/model turns (deduped)
  const pickedIndices = new Set<number>();
  const firstUserIdx = valid.findIndex((m) => m.role === 'user');
  if (firstUserIdx >= 0) pickedIndices.add(firstUserIdx);
  const tailStart = Math.max(0, valid.length - 5);
  for (let i = tailStart; i < valid.length; i++) {
    pickedIndices.add(i);
  }

  const recentTurns = Array.from(pickedIndices)
    .sort((a, b) => a - b)
    .slice(0, 6)
    .map((idx) => {
      const m = valid[idx];
      return {
        role: m.role === 'user' ? ('user' as const) : ('model' as const),
        text: cleanRecallText(m.text, 210),
        timestamp: safeIso(m.timestamp),
      };
    });

  return {
    sessionId: session.id,
    title: session.title || 'Untitled Conversation',
    createdAt: session.createdAt || new Date().toISOString(),
    updatedAt: session.updatedAt || session.createdAt || new Date().toISOString(),
    messageCount: valid.length,
    cognitiveMode: session.cognitiveMode,
    summary,
    keyTopics,
    recentTurns,
  };
}

function readSummaryCache(): Record<string, CachedSummaryRecord> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_CONVERSATION_SUMMARIES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeSummaryCache(cache: Record<string, CachedSummaryRecord>): void {
  if (typeof localStorage === 'undefined') return;
  try {
    // Keep at most 60 newest cached summaries to stay lightweight in localStorage
    const entries = Object.entries(cache)
      .sort((a, b) => new Date(b[1].updatedAt).getTime() - new Date(a[1].updatedAt).getTime())
      .slice(0, 60);
    localStorage.setItem(STORAGE_CONVERSATION_SUMMARIES_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function persistConversationSummaryForSession(session: ChatSession): ConversationRecallSessionSummary | null {
  if (!session || !session.id) return null;
  const validCount = (Array.isArray(session.messages) ? session.messages : []).filter(isSubstantiveMessage).length;
  if (validCount === 0) return null;
  const entry = buildSessionSummary(session);
  const cache = readSummaryCache();
  cache[session.id] = {
    updatedAt: session.updatedAt || entry.updatedAt,
    messageCount: validCount,
    title: session.title || entry.title,
    entry,
  };
  writeSummaryCache(cache);
  return entry;
}

export function buildCurrentThreadContextSummary(
  currentMessages: Message[],
  sessionTitle: string,
  activeWindowSize = 18
): CurrentThreadContextSummary | undefined {
  const valid = (Array.isArray(currentMessages) ? currentMessages : []).filter(isSubstantiveMessage);
  if (valid.length === 0) return undefined;

  const earliestTimestamp = safeIso(valid[0]?.timestamp);
  const latestTimestamp = safeIso(valid[valid.length - 1]?.timestamp);

  if (valid.length <= activeWindowSize) {
    const topics = extractKeyTopicsFromMessages(valid, sessionTitle, 5);
    return {
      sessionTitle: sessionTitle || 'Current Conversation',
      totalMessages: valid.length,
      earlierMessagesCount: 0,
      earlierTopicsSummary: topics.length > 0
        ? `All ${valid.length} turn(s) are inside the active window. Topics: ${topics.join(', ')}.`
        : `All ${valid.length} turn(s) are inside the active window.`,
      earlierHighlights: [],
      earliestTimestamp,
      latestTimestamp,
    };
  }

  const earlier = valid.slice(0, valid.length - activeWindowSize);
  const topics = extractKeyTopicsFromMessages(earlier, sessionTitle, 6);
  const earlierUser = earlier.filter((m) => m.role === 'user');
  const earlierModel = earlier.filter((m) => m.role === 'model');

  const summaryBits: string[] = [];
  if (topics.length > 0) summaryBits.push(`Earlier topics: ${topics.join(', ')}`);
  if (earlierUser[0]) summaryBits.push(`Opened with: "${cleanRecallText(earlierUser[0].text, 110)}"`);
  if (earlierUser.length > 2) {
    const mid = earlierUser[Math.floor(earlierUser.length / 2)];
    summaryBits.push(`Progressed to: "${cleanRecallText(mid.text, 100)}"`);
  }
  if (earlierModel.length > 0) {
    const lastEarlierModel = earlierModel[earlierModel.length - 1];
    summaryBits.push(`Prior milestone: ${cleanRecallText(lastEarlierModel.text, 110)}`);
  }

  // Pick up to 6 spaced representative highlights from earlier messages
  const maxHighlights = 6;
  const highlights: Array<{ role: 'user' | 'model'; text: string; timestamp?: string }> = [];
  if (earlier.length <= maxHighlights) {
    for (const m of earlier) {
      highlights.push({
        role: m.role === 'user' ? 'user' : 'model',
        text: cleanRecallText(m.text, 190),
        timestamp: safeIso(m.timestamp),
      });
    }
  } else {
    const step = (earlier.length - 1) / (maxHighlights - 1);
    const seen = new Set<number>();
    for (let i = 0; i < maxHighlights; i++) {
      const idx = Math.round(i * step);
      if (seen.has(idx)) continue;
      seen.add(idx);
      const m = earlier[idx];
      highlights.push({
        role: m.role === 'user' ? 'user' : 'model',
        text: cleanRecallText(m.text, 190),
        timestamp: safeIso(m.timestamp),
      });
    }
  }

  return {
    sessionTitle: sessionTitle || 'Current Conversation',
    totalMessages: valid.length,
    earlierMessagesCount: earlier.length,
    earlierTopicsSummary: summaryBits.join(' • ').slice(0, 420),
    earlierHighlights: highlights,
    earliestTimestamp,
    latestTimestamp,
  };
}

export function buildConversationRecallSnapshot(
  sessions: ChatSession[],
  currentSessionId: string | undefined,
  currentMessages: Message[],
  activeWindowSize = 18,
  maxSavedSessions = 24
): ConversationRecallSnapshot {
  const safeSessions = Array.isArray(sessions) ? sessions : [];
  const activeSession = safeSessions.find((s) => s.id === currentSessionId);
  const currentThread = buildCurrentThreadContextSummary(
    currentMessages,
    activeSession?.title || 'Current Conversation',
    activeWindowSize
  );

  const otherSessions = safeSessions
    .filter((s) => s && s.id && s.id !== currentSessionId)
    .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime());

  const cache = readSummaryCache();
  let cacheDirty = false;
  const savedSessions: ConversationRecallSessionSummary[] = [];

  for (const s of otherSessions.slice(0, maxSavedSessions)) {
    const validCount = (Array.isArray(s.messages) ? s.messages : []).filter(isSubstantiveMessage).length;
    if (validCount === 0) continue;
    const cached = cache[s.id];
    if (
      cached &&
      cached.updatedAt === (s.updatedAt || s.createdAt || '') &&
      cached.messageCount === validCount &&
      cached.title === (s.title || 'Untitled Conversation')
    ) {
      savedSessions.push(cached.entry);
    } else {
      const entry = buildSessionSummary(s);
      cache[s.id] = {
        updatedAt: s.updatedAt || entry.updatedAt,
        messageCount: validCount,
        title: s.title || entry.title,
        entry,
      };
      cacheDirty = true;
      savedSessions.push(entry);
    }
  }

  if (cacheDirty) {
    writeSummaryCache(cache);
  }

  return {
    currentThread,
    savedSessions,
    totalSavedSessions: otherSessions.filter((s) => (s.messages || []).some(isSubstantiveMessage)).length,
  };
}

function scoreOverlap(queryTokens: string[], targetText: string): number {
  if (queryTokens.length === 0 || !targetText) return 0;
  const targetLower = targetText.toLowerCase();
  const targetTokens = new Set(tokenizeRecallText(targetText));
  let score = 0;
  for (const qt of queryTokens) {
    if (targetTokens.has(qt)) {
      score += 3;
    } else if (qt.length >= 4 && targetLower.includes(qt)) {
      score += 1.8;
    }
  }
  return score;
}

export function buildCompactRecallDirectoryContext(
  snapshot: ConversationRecallSnapshot | undefined,
  currentPrompt: string
): string {
  if (!snapshot) return '';
  const blocks: string[] = [];

  if (snapshot.currentThread && snapshot.currentThread.earlierMessagesCount > 0) {
    const ct = snapshot.currentThread;
    const highlightLines = ct.earlierHighlights
      .slice(0, 4)
      .map((h) => `  - ${h.role === 'user' ? 'User' : 'Inans'}: "${h.text}"`)
      .join('\n');
    blocks.push(
      `CURRENT CONVERSATION EARLIER CONTEXT ("${ct.sessionTitle}", ${ct.earlierMessagesCount} earlier messages before active window):\n• ${ct.earlierTopicsSummary}${highlightLines ? `\n${highlightLines}` : ''}`
    );
  }

  if (snapshot.savedSessions.length > 0) {
    const explicitRecall = isExplicitRecallQuery(currentPrompt);
    const topicTokens = tokenizeRecallText(currentPrompt).filter((t) => !STEMMED_RECALL_META_WORDS.has(t));

    if (explicitRecall) {
      const ranked = snapshot.savedSessions
        .map((s, idx) => {
          const hay = `${s.title} ${s.keyTopics.join(' ')} ${s.summary} ${s.recentTurns.map((t) => t.text).join(' ')}`;
          const overlap = scoreOverlap(topicTokens, hay);
          const recency = Math.max(0, 6 - idx * 0.35);
          return { s, score: overlap * 2 + recency };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 8)
        .map((x) => x.s);

      const lines = ranked.map((s) =>
        `• "${s.title}" (${formatShortRecallDate(s.updatedAt)}, ${s.messageCount} msgs${s.cognitiveMode ? `, ${s.cognitiveMode}` : ''}): ${s.summary.slice(0, 220)}`
      ).join('\n');
      blocks.push(
        `SAVED CONVERSATION SUMMARIES & CROSS-CONVERSATION INDEX (${snapshot.totalSavedSessions} total saved chats; call \`recall_previous_discussions\` for deeper excerpts):\n${lines}`
      );
    } else if (topicTokens.length > 0) {
      const matches = snapshot.savedSessions
        .map((s) => {
          const hay = `${s.title} ${s.keyTopics.join(' ')} ${s.summary}`;
          return { s, score: scoreOverlap(topicTokens, hay) };
        })
        .filter((x) => x.score >= 4.5)
        .sort((a, b) => b.score - a.score)
        .slice(0, 2)
        .map((x) => x.s);

      if (matches.length > 0) {
        const lines = matches.map((s) =>
          `• "${s.title}" (${formatShortRecallDate(s.updatedAt)}): ${s.summary.slice(0, 190)}`
        ).join('\n');
        blocks.push(
          `RELATED SAVED CONVERSATION SUMMARIES:\n${lines}`
        );
      } else {
        const recentTitles = snapshot.savedSessions.slice(0, 5).map((s) => `"${s.title}"`).join(', ');
        blocks.push(
          `CROSS-CONVERSATION REFERENCE: ${snapshot.totalSavedSessions} past chat(s) saved (most recent: ${recentTitles}). Call \`recall_previous_discussions\` if the user refers to a prior discussion.`
        );
      }
    }
  }

  return blocks.join('\n\n').slice(0, 2600);
}

export interface ExecuteDiscussionRecallParams {
  query?: string;
  scope?: 'all' | 'current' | 'past_sessions' | 'memories' | 'summaries';
  limit?: number;
  personalContextSnapshot?: any;
  conversationRecallSnapshot?: ConversationRecallSnapshot;
  recentHistory?: Array<{ role?: string; text?: string; timestamp?: string }>;
  workspaceFiles?: WorkspaceFileEntry[];
  userName?: string;
}

export function executeDiscussionRecall(params: ExecuteDiscussionRecallParams): DiscussionRecallResult & {
  activeSourcesCount: number;
  allRecallSources: Array<{ name: RecallSourceName; active: boolean; detail: string }>;
} {
  const rawQuery = String(params.query || '').trim();
  const scope = params.scope || 'all';
  const limit = Math.max(1, Math.min(10, Number(params.limit) || 6));

  const allTokens = tokenizeRecallText(rawQuery);
  const topicTokens = allTokens.filter((t) => !STEMMED_RECALL_META_WORDS.has(t));
  const isBroadRecencyRecall = !rawQuery || topicTokens.length === 0;

  const snap: any = params.personalContextSnapshot && typeof params.personalContextSnapshot === 'object'
    ? params.personalContextSnapshot
    : {};
  const profileSnap: any = (snap.userProfile && typeof snap.userProfile === 'object') ? snap.userProfile : snap;
  const profileName = String(profileSnap.name || snap.name || params.userName || '').trim() || undefined;
  const hasPersonalProfileData = Boolean(
    profileName ||
    profileSnap.role ||
    profileSnap.customBio ||
    profileSnap.communicationPreference ||
    (Array.isArray(profileSnap.coreInterests) && profileSnap.coreInterests.length > 0) ||
    (Array.isArray(profileSnap.personalityTraits) && profileSnap.personalityTraits.length > 0)
  );

  // 1. Memory (Implanted memories + Knowledge notes)
  const memoryCandidates: Array<{ title?: string; text: string; category?: string; pinned?: boolean; score: number }> = [];
  const rawMemories: any[] = Array.isArray(snap.memories)
    ? snap.memories
    : (Array.isArray(snap.recentMemories) ? snap.recentMemories : []);
  const rawKnowledge: any[] = Array.isArray(snap.knowledgeNotes) ? snap.knowledgeNotes : [];

  if (scope === 'all' || scope === 'memories') {
    for (const m of rawMemories) {
      const text = typeof m === 'string' ? m : String(m?.text || m?.content || '');
      if (!text.trim()) continue;
      const category = typeof m === 'object' && m?.category ? String(m.category) : 'fact';
      const pinned = Boolean(typeof m === 'object' && m?.pinned);
      const overlap = scoreOverlap(topicTokens, `${category} ${text}`);
      const score = isBroadRecencyRecall ? (pinned ? 4 : 2) : overlap + (pinned ? 0.8 : 0);
      if (isBroadRecencyRecall || overlap > 0) {
        memoryCandidates.push({ text: cleanRecallText(text, 240), category, pinned, score });
      }
    }
    for (const kn of rawKnowledge) {
      const title = String(kn?.title || '').trim();
      const text = String(kn?.content || kn?.text || '').trim();
      if (!text) continue;
      const overlap = scoreOverlap(topicTokens, `${title} ${text}`);
      const score = isBroadRecencyRecall ? 2.5 : overlap + 0.5;
      if (isBroadRecencyRecall || overlap > 0) {
        memoryCandidates.push({ title: title || undefined, text: cleanRecallText(text, 240), category: 'knowledge', score });
      }
    }
  }

  // Deduplicate memory candidates
  const seenMem = new Set<string>();
  const memoryItems = memoryCandidates
    .sort((a, b) => b.score - a.score)
    .filter((item) => {
      const k = item.text.toLowerCase().slice(0, 70);
      if (seenMem.has(k)) return false;
      seenMem.add(k);
      return true;
    })
    .slice(0, limit)
    .map(({ title, text, category, score }) => ({
      ...(title ? { title } : {}),
      text,
      category,
      score: Math.round(score * 10) / 10,
    }));

  // 2. Saved Conversation Summaries & Cross-Conversation Context
  const recallSnap = params.conversationRecallSnapshot;
  const savedList = Array.isArray(recallSnap?.savedSessions) ? recallSnap!.savedSessions : [];
  const savedSessionSummaries: DiscussionRecallResult['savedSessionSummaries'] = [];
  let hadExactSavedSessionMatch = isBroadRecencyRecall;

  if (scope === 'all' || scope === 'past_sessions' || scope === 'summaries') {
    const scoredSessions = savedList.map((s, idx) => {
      const titleScore = scoreOverlap(topicTokens, `${s.title} ${(s.keyTopics || []).join(' ')}`) * 1.6;
      const summaryScore = scoreOverlap(topicTokens, s.summary) * 1.2;
      const turnMatches = (Array.isArray(s.recentTurns) ? s.recentTurns : [])
        .map((t) => ({ t, sc: scoreOverlap(topicTokens, t.text) }))
        .sort((a, b) => b.sc - a.sc);
      const bestTurnScore = turnMatches[0]?.sc || 0;
      const recencyBonus = Math.max(0, 5 - idx * 0.25);
      const relevance = titleScore + summaryScore + bestTurnScore;
      const totalScore = isBroadRecencyRecall ? recencyBonus + 1 : relevance * 2 + recencyBonus * 0.2;

      const matchedExcerpts = isBroadRecencyRecall
        ? (s.recentTurns || []).slice(-2)
        : turnMatches
            .filter((x) => x.sc > 0)
            .slice(0, 3)
            .map((x) => x.t);

      return { s, relevance, totalScore, matchedExcerpts };
    });

    const filtered = isBroadRecencyRecall
      ? scoredSessions
      : scoredSessions.filter((x) => x.relevance > 0);

    hadExactSavedSessionMatch = isBroadRecencyRecall || filtered.length > 0;
    // If topic search had zero exact hits on saved sessions, include the top 2 newest sessions softly for verification
    const chosen = (filtered.length > 0 ? filtered : scoredSessions.slice(0, 2))
      .sort((a, b) => b.totalScore - a.totalScore)
      .slice(0, limit);

    for (const item of chosen) {
      savedSessionSummaries.push({
        sessionId: item.s.sessionId,
        title: item.s.title,
        updatedAt: item.s.updatedAt,
        messageCount: item.s.messageCount,
        cognitiveMode: item.s.cognitiveMode,
        summary: item.s.summary,
        keyTopics: item.s.keyTopics,
        matchedExcerpts:
          item.matchedExcerpts.length > 0
            ? item.matchedExcerpts
            : (item.s.recentTurns || []).slice(0, 1),
      });
    }
  }

  // 3. Current Conversation Context & Recent Conversation History
  const currentThreadSummary = (scope === 'all' || scope === 'current') ? recallSnap?.currentThread : undefined;
  const recentHistory = Array.isArray(params.recentHistory)
    ? params.recentHistory.filter((h) => h && (h.role === 'user' || h.role === 'model') && typeof h.text === 'string' && h.text.trim())
    : [];

  // 4. Reasoning and Information Synthesis: compute cross-conversation recurring themes & date span
  const crossConversationInsights: string[] = [];
  const topicSessionCounts = new Map<string, number>();
  for (const s of savedSessionSummaries) {
    for (const kw of new Set(s.keyTopics || [])) {
      topicSessionCounts.set(kw, (topicSessionCounts.get(kw) || 0) + 1);
    }
  }
  const recurringThemes = Array.from(topicSessionCounts.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([kw, count]) => `${kw} (${count} chats)`);
  if (recurringThemes.length > 0) {
    crossConversationInsights.push(`Recurring themes across saved chats: ${recurringThemes.join(', ')}.`);
  }
  if (!hadExactSavedSessionMatch && savedSessionSummaries.length > 0) {
    crossConversationInsights.push(
      `No exact topic match found for "${cleanRecallText(rawQuery, 80)}" in saved summaries; attached the ${savedSessionSummaries.length} most recent chat(s) only for verification — do not claim the topic was discussed.`
    );
  }
  if (savedSessionSummaries.length >= 2) {
    const newest = formatShortRecallDate(savedSessionSummaries[0].updatedAt);
    const oldest = formatShortRecallDate(savedSessionSummaries[savedSessionSummaries.length - 1].updatedAt);
    crossConversationInsights.push(`Bridged ${savedSessionSummaries.length} prior conversation(s) spanning ${oldest} to ${newest}.`);
  }
  if (currentThreadSummary && currentThreadSummary.earlierMessagesCount > 0) {
    crossConversationInsights.push(
      `Active thread "${currentThreadSummary.sessionTitle}" has ${currentThreadSummary.earlierMessagesCount} earlier turn(s) compressed ahead of the ${recentHistory.length} recent turns.`
    );
  }
  if (memoryItems.length > 0) {
    const instructionCount = memoryItems.filter((m) => m.category === 'instruction').length;
    crossConversationInsights.push(
      `Retrieved ${memoryItems.length} saved memory/knowledge item(s)${instructionCount > 0 ? ` (including ${instructionCount} pinned instruction/rule${instructionCount === 1 ? '' : 's'})` : ''}.`
    );
  }
  const workspaceMemoryFiles = Array.isArray(params.workspaceFiles)
    ? params.workspaceFiles.filter((f) => f && (f.source === 'memory' || f.source === 'knowledge')).length
    : 0;

  const hasCurrentContext = Boolean(currentThreadSummary || recentHistory.length > 0);
  const hasSavedSummaries = savedSessionSummaries.length > 0;
  const hasReferenceData = Boolean(
    hasSavedSummaries ||
    currentThreadSummary?.earliestTimestamp ||
    currentThreadSummary?.totalMessages
  );
  const hasCrossConv = Boolean(
    savedSessionSummaries.length >= 2 ||
    (savedSessionSummaries.length >= 1 && hasCurrentContext)
  );

  const allRecallSources: Array<{ name: RecallSourceName; active: boolean; detail: string }> = [
    {
      name: 'Memory',
      active: memoryItems.length > 0 || rawMemories.length > 0,
      detail: memoryItems.length > 0
        ? `${memoryItems.length} memory & knowledge item(s) matched`
        : `${rawMemories.length} stored memory item(s) scanned`,
    },
    {
      name: 'Recent Conversation History',
      active: recentHistory.length > 0,
      detail: `${recentHistory.length} recent turn(s) in active window`,
    },
    {
      name: 'Personal Context Retrieval',
      active: hasPersonalProfileData,
      detail: hasPersonalProfileData
        ? `Profile loaded${profileName ? ` (${profileName})` : ''}${profileSnap.role ? ` • ${profileSnap.role}` : ''}`
        : 'No custom profile fields set yet',
    },
    {
      name: 'Current Conversation Context',
      active: hasCurrentContext,
      detail: currentThreadSummary
        ? `${currentThreadSummary.totalMessages} turn(s)${currentThreadSummary.earlierMessagesCount > 0 ? `, ${currentThreadSummary.earlierMessagesCount} earlier compressed` : ''}`
        : `${recentHistory.length} turn(s) tracked`,
    },
    {
      name: 'Saved Conversation Summaries',
      active: hasSavedSummaries,
      detail: `${savedSessionSummaries.length} of ${recallSnap?.totalSavedSessions ?? savedList.length} saved summary record(s)`,
    },
    {
      name: 'Model Knowledge',
      active: true,
      detail: 'Available for domain framing without fabricating unrecorded chats',
    },
    {
      name: 'Context Retrieval',
      active: true,
      detail: isBroadRecencyRecall
        ? `Recency-ranked scan across memories, ${savedList.length} saved chats & ${workspaceMemoryFiles} note(s)`
        : `Topic-ranked scan (${topicTokens.slice(0, 5).join(', ')}) across ${savedList.length} saved chats`,
    },
    {
      name: 'Conversation Reference Data',
      active: hasReferenceData,
      detail: hasSavedSummaries
        ? 'Session IDs, titles, timestamps, message counts & modes attached'
        : 'Active thread metadata tracked',
    },
    {
      name: 'Cross-Conversation Context',
      active: hasCrossConv,
      detail: hasCrossConv
        ? `Linked ${savedSessionSummaries.length} prior chat(s) with current thread`
        : 'Single-thread context only so far',
    },
    {
      name: 'Reasoning and Information Synthesis',
      active: true,
      detail: crossConversationInsights.length > 0
        ? `${crossConversationInsights.length} continuity synthesis insight(s) generated`
        : 'Ready to synthesize recalled evidence cleanly',
    },
  ];

  const sourcesUsed = allRecallSources.filter((s) => s.active).map((s) => s.name);

  return {
    query: rawQuery || 'Recent & previous discussions',
    sourcesUsed,
    personalContextMatched: hasPersonalProfileData ? 1 : 0,
    profileName,
    memoryItems,
    currentThreadSummary,
    savedSessionSummaries,
    crossConversationInsights,
    totalSavedSessionsScanned: recallSnap?.totalSavedSessions ?? savedList.length,
    activeSourcesCount: sourcesUsed.length,
    allRecallSources,
  };
}
