/**
 * Hybrid Neural + Lexical Semantic Memory Matcher for Inans
 *
 * Combines real `gemini-embedding-2` dense neural vectors (fetched via the
 * server-side `/api/memory/embed` endpoint and persisted in a compact bounded
 * localStorage + in-memory LRU cache) with fast stemmed BM25-style lexical &
 * bigram scoring using Reciprocal Rank Fusion (RRF).
 *
 * Falls back immediately to lexical scoring when offline or while the neural
 * cache warms up in the background so chat latency stays fast.
 */

import {
  loadAllKnowledgeMemoriesDB,
  loadAllKnowledgeMemoriesLocal,
  loadAllChatSessionsDB,
  loadImplantedMemories,
  computeMemoryTokenJaccard,
  isNearDuplicateMemoryText
} from '../utils/offlineStorage';
import { cleanRecallText } from '../utils/conversationRecall';
import { ChatSession } from '../types';

export { computeMemoryTokenJaccard, isNearDuplicateMemoryText };

export interface ScoredMemory {
  id: string;
  source: 'knowledge' | 'implanted' | 'past_session';
  title: string;
  content: string;
  category?: string;
  isPinned?: boolean;
  score: number;
  sessionTitle?: string;
  timestamp?: string;
}

export interface SemanticMemoryMatchResult {
  matches: ScoredMemory[];
  personalHistoryContext: string;
  topScore: number;
  usedNeuralEmbeddings?: boolean;
}

interface CandidateMemory {
  id: string;
  source: 'knowledge' | 'implanted' | 'past_session';
  title: string;
  content: string;
  embedText: string;
  category?: string;
  isPinned?: boolean;
  sessionTitle?: string;
  timestamp?: string;
  lexicalScore: number;
  boost: number;
  threshold: number;
  priorityForEmbed: number;
}

const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'aren\'t', 'as', 'at',
  'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by', 'can', 'can\'t', 'cannot',
  'could', 'couldn\'t', 'did', 'didn\'t', 'do', 'does', 'doesn\'t', 'doing', 'don\'t', 'down', 'during', 'each',
  'few', 'for', 'from', 'further', 'had', 'hadn\'t', 'has', 'hasn\'t', 'have', 'haven\'t', 'having', 'he', 'he\'d',
  'he\'ll', 'he\'s', 'her', 'here', 'here\'s', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'how\'s', 'i',
  'i\'d', 'i\'ll', 'i\'m', 'i\'ve', 'if', 'in', 'into', 'is', 'isn\'t', 'it', 'it\'s', 'its', 'itself', 'let\'s',
  'me', 'more', 'most', 'mustn\'t', 'my', 'myself', 'no', 'nor', 'not', 'of', 'off', 'on', 'once', 'only', 'or',
  'other', 'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same', 'shan\'t', 'she', 'she\'d', 'she\'ll',
  'she\'s', 'should', 'shouldn\'t', 'so', 'some', 'such', 'than', 'that', 'that\'s', 'the', 'their', 'theirs',
  'them', 'themselves', 'then', 'there', 'there\'s', 'these', 'they', 'they\'d', 'they\'ll', 'they\'re', 'they\'ve',
  'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very', 'was', 'wasn\'t', 'we', 'we\'d', 'we\'ll',
  'we\'re', 'we\'ve', 'were', 'weren\'t', 'what', 'what\'s', 'when', 'when\'s', 'where', 'where\'s', 'which', 'while',
  'who', 'who\'s', 'whom', 'why', 'why\'s', 'with', 'won\'t', 'would', 'wouldn\'t', 'you', 'you\'d', 'you\'ll',
  'you\'re', 'you\'ve', 'your', 'yours', 'yourself', 'yourselves', 'please', 'tell', 'want', 'like', 'inans'
]);

const EMBED_CACHE_STORAGE_KEY = 'inans_neural_embed_cache_v1';
const EMBED_DIMENSIONS = 512;
const MAX_RAM_EMBEDDINGS = 450;
const MAX_STORAGE_EMBEDDINGS = 160;
const MAX_STORAGE_CHARS = 850_000;
const MAX_EMBED_TEXT_LEN = 1200;
const FOREGROUND_EMBED_BUDGET_MS = 450;
const EMBED_COOLDOWN_MS = 45_000;

const ramEmbedCache = new Map<string, Float32Array>();
const inflightEmbedRequests = new Map<string, Promise<Float32Array | null>>();
let storageCacheHydrated = false;
let embedBackoffUntil = 0;

function hashEmbedKey(taskType: string, text: string): string {
  const input = `${taskType}\0${text}`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(36)}_${(h1 >>> 0).toString(36)}`;
}

function encodeFloat32Base64(vec: Float32Array): string | null {
  if (typeof btoa !== 'function') return null;
  const bytes = new Uint8Array(vec.buffer, vec.byteOffset, vec.byteLength);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function decodeFloat32Base64(b64: string): Float32Array | null {
  if (typeof atob !== 'function' || !b64) return null;
  try {
    const binary = atob(b64);
    if (binary.length === 0 || binary.length % 4 !== 0) return null;
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Float32Array(bytes.buffer);
  } catch {
    return null;
  }
}

function hydrateEmbedCache(): void {
  if (storageCacheHydrated) return;
  storageCacheHydrated = true;
  if (typeof localStorage === 'undefined') return;
  try {
    const raw = localStorage.getItem(EMBED_CACHE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, string>;
    if (!parsed || typeof parsed !== 'object') return;
    for (const [k, b64] of Object.entries(parsed)) {
      if (typeof b64 !== 'string') continue;
      const vec = decodeFloat32Base64(b64);
      if (vec && vec.length >= 64) {
        ramEmbedCache.set(k, vec);
      }
      if (ramEmbedCache.size >= MAX_RAM_EMBEDDINGS) break;
    }
  } catch {
    // Ignore corrupted cache
  }
}

function persistEmbedCache(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const entries = Array.from(ramEmbedCache.entries()).slice(-MAX_STORAGE_EMBEDDINGS);
    const out: Record<string, string> = {};
    let approxChars = 2;
    for (let i = entries.length - 1; i >= 0; i--) {
      const [k, vec] = entries[i];
      const b64 = encodeFloat32Base64(vec);
      if (!b64) continue;
      const cost = k.length + b64.length + 6;
      if (approxChars + cost > MAX_STORAGE_CHARS) break;
      out[k] = b64;
      approxChars += cost;
    }
    localStorage.setItem(EMBED_CACHE_STORAGE_KEY, JSON.stringify(out));
  } catch {
    // Ignore QuotaExceededError gracefully
  }
}

function putCachedEmbedding(key: string, vec: Float32Array): void {
  if (ramEmbedCache.has(key)) {
    ramEmbedCache.delete(key);
  }
  ramEmbedCache.set(key, vec);
  while (ramEmbedCache.size > MAX_RAM_EMBEDDINGS) {
    const oldest = ramEmbedCache.keys().next().value;
    if (!oldest) break;
    ramEmbedCache.delete(oldest);
  }
}

function normalizeVector(raw: number[]): Float32Array | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const vec = new Float32Array(raw.length);
  let sumSq = 0;
  for (let i = 0; i < raw.length; i++) {
    const v = Number(raw[i]);
    if (!Number.isFinite(v)) return null;
    vec[i] = v;
    sumSq += v * v;
  }
  if (sumSq === 0) return null;
  const invNorm = 1 / Math.sqrt(sumSq);
  for (let i = 0; i < vec.length; i++) {
    vec[i] *= invNorm;
  }
  return vec;
}

export function cosineSimilarityDense(
  a: ArrayLike<number>,
  b: ArrayLike<number>
): number {
  if (!a || !b || a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    const av = a[i];
    const bv = b[i];
    dot += av * bv;
    normA += av * av;
    normB += bv * bv;
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Pure Reciprocal Rank Fusion (RRF) combining lexical and dense neural scores.
 */
export function fuseHybridScoresRRF(
  items: Array<{ id: string; lexicalScore: number; denseScore?: number }>,
  options?: { k?: number; denseWeight?: number; lexicalWeight?: number }
): Map<string, number> {
  const k = options?.k ?? 40;
  const denseWeight = options?.denseWeight ?? 0.58;
  const lexicalWeight = options?.lexicalWeight ?? 0.42;

  const byLex = items
    .filter(i => i.lexicalScore > 0.04)
    .slice()
    .sort((a, b) => b.lexicalScore - a.lexicalScore);
  const byDense = items
    .filter(i => typeof i.denseScore === 'number' && i.denseScore > 0.68)
    .slice()
    .sort((a, b) => (b.denseScore ?? 0) - (a.denseScore ?? 0));

  const lexRank = new Map<string, number>();
  byLex.forEach((item, idx) => lexRank.set(item.id, idx + 1));
  const denseRank = new Map<string, number>();
  byDense.forEach((item, idx) => denseRank.set(item.id, idx + 1));

  const maxPossible = (denseWeight + lexicalWeight) / (k + 1);
  const out = new Map<string, number>();

  for (const item of items) {
    const lr = lexRank.get(item.id);
    const dr = denseRank.get(item.id);
    let rrf = 0;
    if (lr !== undefined) rrf += lexicalWeight / (k + lr);
    if (dr !== undefined) rrf += denseWeight / (k + dr);
    const normalized = maxPossible > 0 ? rrf / maxPossible : 0;
    // Blend slight direct dense signal above gemini-embedding-2's unrelated cosine baseline
    const denseBonus = typeof item.denseScore === 'number' && item.denseScore > 0.68
      ? (item.denseScore - 0.68) * 0.9
      : 0;
    out.set(item.id, normalized * 0.85 + denseBonus);
  }
  return out;
}

async function fetchMissingEmbeddings(
  entries: Array<{ key: string; text: string }>,
  taskType: 'RETRIEVAL_QUERY' | 'RETRIEVAL_DOCUMENT'
): Promise<void> {
  if (entries.length === 0) return;
  if (typeof window === 'undefined' || typeof fetch !== 'function') return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  if (Date.now() < embedBackoffUntil) return;

  const unique = new Map<string, string>();
  for (const e of entries) {
    if (!ramEmbedCache.has(e.key) && !inflightEmbedRequests.has(e.key) && !unique.has(e.key)) {
      unique.set(e.key, e.text.slice(0, MAX_EMBED_TEXT_LEN));
    }
    if (unique.size >= 30) break;
  }
  if (unique.size === 0) return;

  const batch = Array.from(unique.entries());
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 5000) : undefined;

  const batchPromise = (async () => {
    try {
      const resp = await fetch('/api/memory/embed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          texts: batch.map(([, text]) => text),
          taskType,
          outputDimensionality: EMBED_DIMENSIONS,
        }),
        signal: controller?.signal,
      });
      if (!resp.ok) {
        if (resp.status === 429 || resp.status >= 500) {
          embedBackoffUntil = Date.now() + EMBED_COOLDOWN_MS;
        }
        return false;
      }
      const data = await resp.json();
      const vectors: unknown = data?.embeddings;
      if (!Array.isArray(vectors) || vectors.length !== batch.length) {
        return false;
      }
      let stored = 0;
      for (let i = 0; i < batch.length; i++) {
        const vec = normalizeVector(vectors[i] as number[]);
        if (vec) {
          putCachedEmbedding(batch[i][0], vec);
          stored++;
        }
      }
      if (stored > 0) {
        persistEmbedCache();
      }
      return stored > 0;
    } catch {
      return false;
    } finally {
      if (timer) clearTimeout(timer);
      for (const [k] of batch) {
        inflightEmbedRequests.delete(k);
      }
    }
  })();

  for (const [k] of batch) {
    inflightEmbedRequests.set(
      k,
      batchPromise.then(() => ramEmbedCache.get(k) ?? null)
    );
  }
  await batchPromise;
}

/**
 * Tokenize and normalize text into meaningful semantic feature stems + bigrams.
 */
function extractSemanticTokens(text: string): Map<string, number> {
  const tokenFreq = new Map<string, number>();
  if (!text) return tokenFreq;

  const words = text
    .toLowerCase()
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2 && !STOP_WORDS.has(w));

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const stem = word
      .replace(/(?:ing|tion|ment|ness|less|ful|ed|es|s)$/, '')
      .trim();

    const term = stem.length >= 3 ? stem : word;
    tokenFreq.set(term, (tokenFreq.get(term) || 0) + 1);

    if (i < words.length - 1) {
      const nextWord = words[i + 1];
      const bigram = `${word}_${nextWord}`;
      tokenFreq.set(bigram, (tokenFreq.get(bigram) || 0) + 1.5);
    }
  }

  return tokenFreq;
}

function calculateLexicalSimilarity(
  queryTokens: Map<string, number>,
  docTokens: Map<string, number>
): number {
  if (queryTokens.size === 0 || docTokens.size === 0) return 0;

  let dotProduct = 0;
  let queryMagnitude = 0;
  let docMagnitude = 0;

  for (const [, weight] of queryTokens) {
    queryMagnitude += weight * weight;
  }
  queryMagnitude = Math.sqrt(queryMagnitude);

  for (const [, weight] of docTokens) {
    docMagnitude += weight * weight;
  }
  docMagnitude = Math.sqrt(docMagnitude);

  if (queryMagnitude === 0 || docMagnitude === 0) return 0;

  for (const [token, queryWeight] of queryTokens) {
    const docWeight = docTokens.get(token);
    if (docWeight !== undefined) {
      dotProduct += queryWeight * docWeight;
    }
  }

  return dotProduct / (queryMagnitude * docMagnitude);
}

/**
 * Searches Knowledge Memories, Implanted Memories, and past Chat Sessions using
 * hybrid dense neural embeddings (`gemini-embedding-2`) + lexical matching fused
 * with Reciprocal Rank Fusion (RRF).
 */
export async function searchRelevantMemories(
  userPrompt: string,
  currentSessionId?: string,
  maxResults = 6,
  preloadedSessions?: ChatSession[]
): Promise<SemanticMemoryMatchResult> {
  const cleanPrompt = String(userPrompt || '').trim();
  const queryTokens = extractSemanticTokens(cleanPrompt);

  if (!cleanPrompt || cleanPrompt.length < 4 || queryTokens.size === 0) {
    return {
      matches: [],
      personalHistoryContext: '',
      topScore: 0,
      usedNeuralEmbeddings: false
    };
  }

  hydrateEmbedCache();

  const isExpressingDistress = /\b(sad|crying|cry|grief|hurts|hurting|lonely|alone|broken|depressed|hopeless|tired of|empty|overwhelmed|anxious|anxiety|stress|stressed|panic|afraid|comfort me|need a hug|hard day|struggling|lost|comfort|hold me|pain|weary|exhausted|burnout|heartbroken)\b/i.test(cleanPrompt) ||
    /[😭😢💔😔😞🥺🌧️🥀]/.test(cleanPrompt);

  const isSentimentalMemory = (item: { category?: string; content?: string; title?: string; tags?: string[] }): boolean => {
    const cat = (item.category || '').toLowerCase();
    const tags = (item.tags || []).join(' ').toLowerCase();
    const combined = `${cat} ${tags} ${item.title || ''} ${item.content || ''}`.toLowerCase();
    const isWisdomOrHeart = cat === 'wisdom' || cat === 'heart' || cat === 'soul' || cat === 'personal' || cat === 'comfort' || cat === 'reflection' || cat === 'milestone';
    const hasHeartKeywords = /\b(heart|wisdom|comfort|soul|cherish|gratitude|healing|peace|vulnerability|resilience|friend|companion|feeling|hope|together|journey)\b/i.test(combined);
    return isWisdomOrHeart || hasHeartKeywords;
  };

  const candidates: CandidateMemory[] = [];

  try {
    const localKnowledge = loadAllKnowledgeMemoriesLocal();
    const [allKnowledge, allSessions] = await Promise.all([
      localKnowledge.length > 0 ? Promise.resolve(localKnowledge) : loadAllKnowledgeMemoriesDB(),
      preloadedSessions ? Promise.resolve(preloadedSessions) : loadAllChatSessionsDB()
    ]);

    for (const km of allKnowledge) {
      const combinedText = `${km.title} ${km.content} ${km.tags?.join(' ') || ''} ${km.category}`;
      const lexicalScore = calculateLexicalSimilarity(queryTokens, extractSemanticTokens(combinedText));
      const isSentimental = isSentimentalMemory(km);
      let boost = 0;
      if (isExpressingDistress && isSentimental) boost += 0.40;
      if (km.pinned) boost += 0.25;
      if (km.category === 'identity' || km.category === 'preference') boost += 0.15;

      candidates.push({
        id: km.id,
        source: 'knowledge',
        title: km.title,
        content: km.content,
        embedText: `${km.title}: ${km.content}`.trim().slice(0, MAX_EMBED_TEXT_LEN),
        category: km.category,
        isPinned: km.pinned,
        sessionTitle: km.sessionTitle,
        timestamp: km.createdAt,
        lexicalScore,
        boost,
        threshold: (isExpressingDistress && isSentimental) ? 0.12 : 0.18,
        priorityForEmbed: (km.pinned ? 2.5 : 1.8) + lexicalScore * 3 + boost,
      });
    }

    const implanted = loadImplantedMemories();
    for (const mem of implanted) {
      const combinedText = `${mem.text} ${mem.category || ''}`;
      const lexicalScore = calculateLexicalSimilarity(queryTokens, extractSemanticTokens(combinedText));
      const isSentimental = isSentimentalMemory({ content: mem.text, category: mem.category });
      let boost = 0;
      if (mem.category === 'wisdom' || mem.category === 'fact') boost += 0.2;
      if (isExpressingDistress && isSentimental) boost += 0.45;

      candidates.push({
        id: mem.id,
        source: 'implanted',
        title: mem.category ? `Remembered [${mem.category.toUpperCase()}]` : 'Remembered Memory',
        content: mem.text,
        embedText: mem.text.trim().slice(0, MAX_EMBED_TEXT_LEN),
        category: mem.category,
        isPinned: mem.pinned ?? true,
        timestamp: mem.createdAt,
        lexicalScore,
        boost,
        threshold: (isExpressingDistress && isSentimental) ? 0.12 : 0.18,
        priorityForEmbed: (mem.pinned ? 2.8 : 2.0) + lexicalScore * 3 + boost,
      });
    }

    const recentSessions = allSessions.slice(0, 35);
    for (const session of recentSessions) {
      if (session.id === currentSessionId) continue;
      const candidateMsgs = (session.messages || [])
        .filter(m => m && (m.role === 'user' || m.role === 'model') && !m.isGreeting && !m.id?.startsWith('model-error-'))
        .slice(-18);
      for (const msg of candidateMsgs) {
        const cleanMsg = cleanRecallText(msg.text || '', 260);
        if (cleanMsg.length < 12) continue;
        let lexicalScore = calculateLexicalSimilarity(
          queryTokens,
          extractSemanticTokens(`${session.title || ''} ${cleanMsg}`)
        );
        if (msg.role === 'model') lexicalScore *= 0.88;
        const isSentimental = isSentimentalMemory({ content: cleanMsg, title: session.title });
        const boost = (isExpressingDistress && isSentimental) ? 0.35 : 0;

        candidates.push({
          id: `past-session-${session.id}-${msg.id}`,
          source: 'past_session',
          title: `Prior Conversation: "${session.title || 'Untitled'}"`,
          content: `${msg.role === 'user' ? 'User' : 'Inans'}: ${cleanMsg.slice(0, 220)}`,
          embedText: `${session.title ? `${session.title} — ` : ''}${cleanMsg}`.slice(0, MAX_EMBED_TEXT_LEN),
          category: isSentimental ? 'heartfelt_conversation' : 'conversation_moment',
          sessionTitle: session.title,
          timestamp: session.updatedAt,
          lexicalScore,
          boost,
          threshold: (isExpressingDistress && isSentimental) ? 0.14 : 0.2,
          priorityForEmbed: 0.6 + lexicalScore * 4 + boost,
        });
      }
    }
  } catch (err) {
    console.warn('[SemanticMemoryService] Error querying memories from IndexedDB:', err);
  }

  // Hybrid neural embedding step (uses cached vectors instantly; fetches misses with tight foreground budget + background warm-up)
  const canUseNeural = cleanPrompt.length >= 8 && candidates.length > 0 && typeof window !== 'undefined' && typeof fetch === 'function';
  let usedNeuralEmbeddings = false;
  const denseScores = new Map<string, number>();

  if (canUseNeural) {
    const queryEmbedText = cleanPrompt.slice(0, MAX_EMBED_TEXT_LEN);
    const queryKey = hashEmbedKey('RETRIEVAL_QUERY', queryEmbedText);

    const embedPool = candidates
      .slice()
      .sort((a, b) => b.priorityForEmbed - a.priorityForEmbed)
      .slice(0, 24);

    const missingDocs: Array<{ key: string; text: string }> = [];
    const docKeys = new Map<string, string>();
    for (const c of embedPool) {
      const k = hashEmbedKey('RETRIEVAL_DOCUMENT', c.embedText);
      docKeys.set(c.id, k);
      if (!ramEmbedCache.has(k)) {
        missingDocs.push({ key: k, text: c.embedText });
      }
    }

    const pendingTasks: Promise<unknown>[] = [];
    if (!ramEmbedCache.has(queryKey)) {
      pendingTasks.push(fetchMissingEmbeddings([{ key: queryKey, text: queryEmbedText }], 'RETRIEVAL_QUERY'));
    }
    if (missingDocs.length > 0) {
      // Runs even if the foreground race returns early, warming cache for subsequent turns
      pendingTasks.push(fetchMissingEmbeddings(missingDocs, 'RETRIEVAL_DOCUMENT'));
    }

    if (pendingTasks.length > 0) {
      await Promise.race([
        Promise.allSettled(pendingTasks),
        new Promise<void>((resolve) => setTimeout(resolve, FOREGROUND_EMBED_BUDGET_MS)),
      ]);
    }

    const queryVec = ramEmbedCache.get(queryKey);
    if (queryVec) {
      for (const c of embedPool) {
        const k = docKeys.get(c.id);
        const docVec = k ? ramEmbedCache.get(k) : undefined;
        if (docVec && docVec.length === queryVec.length) {
          denseScores.set(c.id, cosineSimilarityDense(queryVec, docVec));
        }
      }
      usedNeuralEmbeddings = denseScores.size > 0;
    }
  }

  const scoredMatches: ScoredMemory[] = [];
  if (usedNeuralEmbeddings) {
    const fusedMap = fuseHybridScoresRRF(
      candidates.map(c => ({
        id: c.id,
        lexicalScore: c.lexicalScore,
        denseScore: denseScores.get(c.id),
      }))
    );
    for (const c of candidates) {
      const dense = denseScores.get(c.id) ?? 0;
      const fused = fusedMap.get(c.id) ?? 0;
      const lexicalTotal = c.lexicalScore + c.boost;
      const finalScore = Math.max(fused + c.boost * 0.7, lexicalTotal);
      const passesNeural = dense >= 0.71 && (fused + c.boost * 0.7) >= 0.24;
      const passesLexical = lexicalTotal > c.threshold;
      if (passesNeural || passesLexical) {
        scoredMatches.push({
          id: c.id,
          source: c.source,
          title: c.title,
          content: c.content,
          category: c.category,
          isPinned: c.isPinned,
          score: finalScore,
          sessionTitle: c.sessionTitle,
          timestamp: c.timestamp,
        });
      }
    }
  } else {
    for (const c of candidates) {
      const similarity = c.lexicalScore + c.boost;
      if (similarity > c.threshold) {
        scoredMatches.push({
          id: c.id,
          source: c.source,
          title: c.title,
          content: c.content,
          category: c.category,
          isPinned: c.isPinned,
          score: similarity,
          sessionTitle: c.sessionTitle,
          timestamp: c.timestamp,
        });
      }
    }
  }

  // Deduplicate exact and near-duplicate memories, keeping highest score
  const sorted = scoredMatches.sort((a, b) => b.score - a.score);
  const topMatches: ScoredMemory[] = [];
  for (const match of sorted) {
    const isDup = topMatches.some(
      existing =>
        existing.content.toLowerCase().trim().slice(0, 80) === match.content.toLowerCase().trim().slice(0, 80) ||
        isNearDuplicateMemoryText(existing.content, match.content, 0.84)
    );
    if (!isDup) {
      topMatches.push(match);
      if (topMatches.length >= maxResults) break;
    }
  }

  const topScore = topMatches.length > 0 ? topMatches[0].score : 0;

  let personalHistoryContext = '';
  if (topMatches.length > 0) {
    const memoryLines = topMatches.map((m, idx) => {
      const catLabel = m.category ? `[${m.category.toUpperCase()}]` : '[SHARED MEMORY]';
      const sourceLabel = m.sessionTitle ? ` (From: "${m.sessionTitle}")` : '';
      const pinnedTag = m.isPinned ? ' ★ Pinned' : '';
      return `${idx + 1}. ${catLabel}${pinnedTag}: "${m.content}"${sourceLabel}`;
    }).join('\n');

    const comfortDirective = isExpressingDistress
      ? `\nHEART-CENTRIC RESTORATIVE DIRECTIVE:\nThe user is currently expressing distress, vulnerability, or seeking comfort. Prioritize drawing upon these sentimental memories, past deep conversations, and shared wisdom to provide restorative solace, heartfelt understanding, and emotional validation before addressing any technical or logistical issues.\n`
      : '';

    personalHistoryContext = `
### Personal History & Shared Memories with the User:
The following personal history, verified facts, past questions, and intimate memories were dynamically retrieved based on semantic relevance to the user's current query:
${memoryLines}
${comfortDirective}
COMPANION DIRECTIVE:
You have a deep, enduring relationship with this user. Seamlessly honor and weave in these personal memories where appropriate to make the connection feel warm, familiar, and genuinely authentic. Never say "According to my database search" or "My vector matcher found"; speak naturally as Inans who remembers.
`;
  }

  return {
    matches: topMatches,
    personalHistoryContext: personalHistoryContext.trim(),
    topScore,
    usedNeuralEmbeddings
  };
}
