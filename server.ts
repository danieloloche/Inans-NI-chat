import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import v8 from "v8";
import axios from "axios";
import { Behavior, FunctionCallingConfigMode, FunctionDeclaration, GoogleGenAI, InteractionStatus, Modality, ThinkingLevel, Type } from "@google/genai";
import dotenv from "dotenv";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import {
  executeCodeAndData,
  executeWebSearch,
  executeSocialSearch,
  executeDecisionMatrix,
  executeScholarlyDocs,
  executeActionPlan,
  executeDialecticalAnalysis,
  executeInteractiveArtifact,
  executeFlashcardsDeck
} from "./server/tools";
import { routeInansIntent } from "./server/intentRouter";
import {
  getResilientModelChain,
  isGroundingOnCooldown,
  recordDailyQuotaIfApplicable,
  recordGroundingCooldown,
  recordTransientOverloadIfApplicable
} from "./server/quotaCooldown";
import {
  TOOLBOX_FUNCTION_CATALOG,
  browseWebPage,
  executePythonCode,
  searchWorkspaceFiles,
  readWorkspaceFile,
  executeGmailReadServer,
  executeCalendarReadServer,
  executeContactsReadServer,
  executeDriveListServer,
  executeDocReadServer,
  executeSheetReadServer,
  executeSlidesReadServer,
  executeTasksReadServer,
  executeFormReadServer,
  executeMeetLookupServer,
  executeClassroomReadServer,
  invokePluginEndpoint,
  executeComputerUseAction,
  fetchLiveWeather,
  fetchFinanceQuote,
  computeWorldClockAndTimezone,
  calculateAndConvert,
  buildWorkspaceFileEntry,
  searchAcademicPapers,
  lookupWikipediaOrHeadlines,
  grepWorkspaceFiles,
  editWorkspaceFile,
  transformStructuredData,
  validatePublicHttpUrl,
  verifyWebLinks
} from "./server/toolboxHandlers";
import type {
  AutomationRule,
  ConversationRecallSnapshot,
  EnabledToolboxMap,
  PluginIntegration,
  ToolboxToolId,
  WorkspaceFileEntry,
  WorkspacePendingConfirmation
} from "./src/types";
import {
  consultMasterKnowledgeDomains,
  getMasterDirectoryPromptContext,
  getRecommendedToolsForQuery,
  refreshMasterDirectoryInInstruction,
  stripMasterDirectoryBlock
} from "./src/data/masterKnowledgeDirectory";
import {
  executeDiscussionRecall,
  isExplicitRecallQuery,
  tokenizeRecallText
} from "./src/utils/conversationRecall";
import {
  BRAIN_MODELS,
  type NormalizedTaskStep,
  SlidingWindowRateLimiter,
  assessTaskCapabilityProfile,
  buildActiveOperationsDirective,
  buildCapabilityCompensationDirective,
  buildInternalCognitiveCoreDirective,
  createToolCallLoopGuard,
  finalizeTaskSteps,
  formatToolFailureGuidance,
  getFirstChunkTimeoutMs,
  getRecommendedMaxToolTurns,
  injectInternalCognitiveCore,
  markIncludeThoughtsUnsupported,
  markXhighUnsupported,
  normalizeAudioMimeType,
  normalizeTaskSteps,
  planMasterOperations,
  sanitizeThinkingLevelForModel,
  selectChatBrainPlan,
  selectLiveVoiceThinkingLevel,
  shouldIncludeNativeThoughts,
  stepDownThinkingLevel,
  wrapUntrustedExternalContent
} from "./server/brainEngine";

dotenv.config();

function createGeminiClient(apiKey: string, useBeta: boolean = false) {
  return new GoogleGenAI({
    apiKey,
    ...(useBeta ? { apiVersion: "v1beta" } : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

// Dedicated module-scope Gemini clients (v1 default & v1beta for Live/TTS/transcribe)
const cachedGeminiClients = new Map<string, GoogleGenAI>();
function getSharedGeminiClient(apiKey: string, useBeta: boolean = false): GoogleGenAI {
  const cacheKey = `${useBeta ? "v1beta" : "v1"}:${apiKey}`;
  const existing = cachedGeminiClients.get(cacheKey);
  if (existing) return existing;
  if (cachedGeminiClients.size >= 8) {
    cachedGeminiClients.clear();
  }
  const client = createGeminiClient(apiKey, useBeta);
  cachedGeminiClients.set(cacheKey, client);
  return client;
}

function getTtsClient(apiKey: string): GoogleGenAI {
  return getSharedGeminiClient(apiKey, true);
}

const embedRateLimiter = new SlidingWindowRateLimiter(60, 60_000);
const transcribeRateLimiter = new SlidingWindowRateLimiter(20, 60_000);
const adminAuthRateLimiter = new SlidingWindowRateLimiter(12, 5 * 60_000);
const clientErrorRateLimiter = new SlidingWindowRateLimiter(30, 60_000);
const serverEmbedCache = new Map<string, number[]>();
const MAX_SERVER_EMBED_CACHE = 1200;
let embedOptionsSupported = true;

function putServerEmbedCache(key: string, vector: number[]): void {
  if (serverEmbedCache.has(key)) serverEmbedCache.delete(key);
  serverEmbedCache.set(key, vector);
  while (serverEmbedCache.size > MAX_SERVER_EMBED_CACHE) {
    const oldest = serverEmbedCache.keys().next().value;
    if (!oldest) break;
    serverEmbedCache.delete(oldest);
  }
}

function concatWavBuffers(buffers: Buffer[]): Buffer {
  if (buffers.length === 1) return buffers[0];
  const valid = buffers.filter((b) => b.length > 44);
  if (valid.length === 0) return Buffer.concat(buffers);
  if (valid.length === 1) return valid[0];
  const header = Buffer.from(valid[0].subarray(0, 44));
  const pcmChunks = valid.map((b) => b.subarray(44));
  const pcmTotal = pcmChunks.reduce((acc, c) => acc + c.length, 0);
  const out = Buffer.concat([header, ...pcmChunks]);
  if (out.length >= 44) {
    out.writeUInt32LE(Math.max(0, out.length - 8), 4);
    out.writeUInt32LE(pcmTotal, 40);
  }
  return out;
}

interface VoiceDeliveryProfile {
  resolvedStyleKey: string;
  resolvedMoodLabel: string;
  directorStyle: string;
  edgeRatePct: number;
  edgePitchHz: number;
  geminiVoice: string;
  edgeLockedVoice: string;
  canonicalVoiceLabel: string;
}

function canonicalizeRequestedVoice(rawVoice?: string): {
  geminiVoice: string;
  edgeLockedVoice: string;
  canonicalVoiceLabel: string;
  isDeepMasculine: boolean;
} {
  const q = String(rawVoice || "").toLowerCase().trim();
  if (/\b(charon|deep\s*(?:male|masculine|man|baritone|bass)|calm\s*(?:male|masculine)|christopher)\b/i.test(q)) {
    return {
      geminiVoice: "Charon",
      edgeLockedVoice: "en-US-ChristopherNeural",
      canonicalVoiceLabel: "Charon (Deep & Mature)",
      isDeepMasculine: true,
    };
  }
  if (/\b(fenrir|masculine|male\s*voice|man'?s?\s*voice|\bmale\b|\bman\b|guy|strong\s*(?:male|masculine)|steady\s*male)\b/i.test(q)) {
    return {
      geminiVoice: "Fenrir",
      edgeLockedVoice: "en-US-GuyNeural",
      canonicalVoiceLabel: "Fenrir (Steady & Grounded)",
      isDeepMasculine: true,
    };
  }
  if (/\b(zephyr|jenny|bright|soft\s*(?:female|woman)|warm\s*(?:female|woman))\b/i.test(q)) {
    return {
      geminiVoice: "Zephyr",
      edgeLockedVoice: "en-US-JennyNeural",
      canonicalVoiceLabel: "Zephyr (Warm & Bright)",
      isDeepMasculine: false,
    };
  }
  if (/\b(puck|aria|siri|crisp|lively|expressive)\b/i.test(q)) {
    return {
      geminiVoice: "Puck",
      edgeLockedVoice: "en-US-AriaNeural",
      canonicalVoiceLabel: "Puck (Crisp & Expressive)",
      isDeepMasculine: false,
    };
  }
  if (/\b(aoede|emma)\b/i.test(q)) {
    return {
      geminiVoice: "Kore",
      edgeLockedVoice: "en-US-EmmaNeural",
      canonicalVoiceLabel: "Ursa (Gemini Matured)",
      isDeepMasculine: false,
    };
  }
  return {
    geminiVoice: "Kore",
    edgeLockedVoice: "en-US-AvaNeural",
    canonicalVoiceLabel: "Ursa (Gemini Matured)",
    isDeepMasculine: false,
  };
}

function buildVoiceDeliveryProfile(params: {
  mood?: string;
  voiceStyle?: string;
  communicationPattern?: string;
  voiceName?: string;
  requestedRate?: number | string;
  requestedPitch?: number | string;
}): VoiceDeliveryProfile {
  const voiceIdentity = canonicalizeRequestedVoice(params.voiceName);
  const rawMood = String(params.mood || "").toLowerCase().trim();
  const rawStyle = String(params.voiceStyle || params.communicationPattern || "").trim();

  const speakerConsistencyAnchor =
    `Speak strictly as ${voiceIdentity.geminiVoice}: maintain ONE unwavering, calm, mature adult speaker identity, timbre, vocal register, and steady cadence from first word to last—never drift, exaggerate, or shift voices.`;

  const hasExplicitStyle = Boolean(
    rawStyle &&
    rawStyle.toLowerCase() !== "auto"
  );
  const styleCue = hasExplicitStyle ? rawStyle.toLowerCase() : "";
  const isDistressedMood = /\b(calm|sooth|soft|gentle|sad|anxious|comfort)\b/.test(rawMood);

  let resolvedStyleKey = "warm_human";
  let resolvedMoodLabel = "Calm & Mature";
  let directorStyle =
    `${speakerConsistencyAnchor} Deliver every sentence like a poised, emotionally grounded, mature adult mentor and trusted companion: unhurried natural pacing, subtle breathing pauses at commas and periods, warm resonance, clear enunciation, and quiet self-assurance—never rushed, perky, shrill, or robotic.`;
  let edgeRatePct = voiceIdentity.isDeepMasculine ? -8 : -7;
  let edgePitchHz = voiceIdentity.isDeepMasculine ? -3 : -2;

  if (
    (hasExplicitStyle && /\b(calm|sooth|soft|gentle|peace|serene|quiet|whisper|relax|anxious|sad|comfort|holding|lull|unwind|reassur)\b/.test(styleCue)) ||
    (!hasExplicitStyle && isDistressedMood)
  ) {
    resolvedStyleKey = "calm";
    resolvedMoodLabel = "Calm & Soothing";
    directorStyle =
      `${speakerConsistencyAnchor} Speak in a deeply calm, mature, soothing, unhurried, reassuring register. Lower vocal tension, soften cadence slightly, allow gentle unhurried pauses between clauses, and help the listener feel steady and heard.`;
    edgeRatePct = -11;
    edgePitchHz = voiceIdentity.isDeepMasculine ? -4 : -2;
  } else if (hasExplicitStyle && /\b(playful|happy|cheer|witty|banter|fun|lighthearted|humor|teas|bubbly)\b/.test(styleCue)) {
    resolvedStyleKey = "playful";
    resolvedMoodLabel = "Playful & Warm";
    directorStyle =
      `${speakerConsistencyAnchor} Speak with a relaxed human smile and light warmth while keeping your poised mature vocal identity steady.`;
    edgeRatePct = -2;
    edgePitchHz = voiceIdentity.isDeepMasculine ? -2 : -1;
  } else if (hasExplicitStyle && /\b(energ|inspir|excit|enthus|motivat|uplift|hype|celebrat|passionate)\b/.test(styleCue)) {
    resolvedStyleKey = "energetic";
    resolvedMoodLabel = "Inspiring & Vibrant";
    directorStyle =
      `${speakerConsistencyAnchor} Speak with grounded encouragement and steady momentum while keeping your mature tone composed and never rushed.`;
    edgeRatePct = -1;
    edgePitchHz = voiceIdentity.isDeepMasculine ? -2 : -1;
  } else if (hasExplicitStyle && /\b(story|poet|narrat|cinematic|dreamy)\b/.test(styleCue)) {
    resolvedStyleKey = "storyteller";
    resolvedMoodLabel = "Expressive Storyteller";
    directorStyle =
      `${speakerConsistencyAnchor} Speak like an unhurried, poised, mature storyteller with evocative natural rhythm and warm depth.`;
    edgeRatePct = -8;
    edgePitchHz = voiceIdentity.isDeepMasculine ? -3 : -2;
  } else if (hasExplicitStyle && /\b(thoughtful|soulful|deep|reflect|philosoph|intimate|contemplat|earnest)\b/.test(styleCue)) {
    resolvedStyleKey = "thoughtful";
    resolvedMoodLabel = "Thoughtful & Soulful";
    directorStyle =
      `${speakerConsistencyAnchor} Speak with calm, unhurried reflective depth, mature sincerity, and gentle grounded presence.`;
    edgeRatePct = -8;
    edgePitchHz = voiceIdentity.isDeepMasculine ? -3 : -2;
  } else if (hasExplicitStyle && /\b(crisp|direct|focus|concise|executive|mentor|coach|professional|analytic|clear)\b/.test(styleCue)) {
    resolvedStyleKey = "crisp_direct";
    resolvedMoodLabel = "Crisp & Grounded";
    directorStyle =
      `${speakerConsistencyAnchor} Speak like a calm, composed senior advisor: articulate, steady, direct, and grounded.`;
    edgeRatePct = -4;
    edgePitchHz = voiceIdentity.isDeepMasculine ? -3 : -2;
  }

  // Respect explicit custom style description strictly when provided by user
  const presetKeys = new Set(["", "auto", "calm", "warm_human", "playful", "energetic", "thoughtful", "storyteller", "crisp_direct"]);
  if (rawStyle && !presetKeys.has(rawStyle.toLowerCase())) {
    resolvedMoodLabel = rawStyle.slice(0, 48);
    directorStyle = `${speakerConsistencyAnchor} Adopt this requested delivery tone and pacing while keeping your exact speaker identity locked: "${rawStyle.slice(0, 180)}". Maintain natural breathing pauses, warmth, and clarity.`;
  }

  // Apply gentle user speed-slider adjustments around a calm 0.98x baseline without abrupt jumps
  if (typeof params.requestedRate === "number" && Number.isFinite(params.requestedRate)) {
    const baseline = voiceIdentity.isDeepMasculine ? 0.96 : 0.98;
    const deltaFromBaseline = params.requestedRate - baseline;
    if (resolvedStyleKey === "calm") {
      edgeRatePct = Math.round(Math.min(-9, Math.max(-22, -11 + deltaFromBaseline * 65)));
    } else if (Math.abs(deltaFromBaseline) >= 0.03) {
      const basePct = voiceIdentity.isDeepMasculine ? -8 : -7;
      edgeRatePct = Math.max(-24, Math.min(24, Math.round(basePct + deltaFromBaseline * 80)));
    }
  } else if (typeof params.requestedRate === "string" && /^[+-]?\d+%$/.test(params.requestedRate.trim())) {
    edgeRatePct = parseInt(params.requestedRate.trim(), 10);
  }

  if (typeof params.requestedPitch === "number" && Number.isFinite(params.requestedPitch) && params.requestedPitch !== 1.0) {
    edgePitchHz = Math.round((params.requestedPitch - 1.0) * 20);
  } else if (typeof params.requestedPitch === "string" && /^[+-]?\d+Hz$/i.test(params.requestedPitch.trim())) {
    edgePitchHz = parseInt(params.requestedPitch.trim(), 10);
  }

  return {
    resolvedStyleKey,
    resolvedMoodLabel,
    directorStyle,
    edgeRatePct: Math.max(-30, Math.min(30, edgeRatePct)),
    edgePitchHz: Math.max(-15, Math.min(10, edgePitchHz)),
    geminiVoice: voiceIdentity.geminiVoice,
    edgeLockedVoice: voiceIdentity.edgeLockedVoice,
    canonicalVoiceLabel: voiceIdentity.canonicalVoiceLabel,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: false,
      methods: ["GET", "POST"]
    },
    allowRequest: (req, callback) => {
      const origin = req.headers.origin;
      if (!origin) return callback(null, true);

      const secFetchSite = String(req.headers['sec-fetch-site'] || '').trim().toLowerCase();
      if (secFetchSite === 'same-origin') {
        return callback(null, true);
      }

      const normalizeHost = (raw: string): string =>
        raw.trim().toLowerCase().replace(/:(80|443)$/, '');

      try {
        const originHost = normalizeHost(new URL(origin).host);
        const candidates = new Set<string>();

        const addHeaderHosts = (value: unknown) => {
          const text = Array.isArray(value) ? value.join(',') : String(value || '');
          for (const entry of text.split(',')) {
            const norm = normalizeHost(entry);
            if (norm) candidates.add(norm);
          }
        };

        addHeaderHosts(req.headers['x-forwarded-host']);
        addHeaderHosts(req.headers['x-original-host']);
        addHeaderHosts(req.headers.host);

        for (const envUrl of [process.env.APP_URL, process.env.PUBLIC_URL]) {
          if (!envUrl) continue;
          try {
            const norm = normalizeHost(new URL(envUrl).host);
            if (norm) candidates.add(norm);
          } catch {}
        }

        if (originHost && candidates.has(originHost)) {
          return callback(null, true);
        }
        console.warn(`[Socket.IO] Blocked cross-origin request origin=${originHost} hosts=${Array.from(candidates).join(',')}`);
      } catch {}
      return callback("Cross-origin socket connection rejected", false);
    },
    maxHttpBufferSize: 1e8, // 100MB to support large photo & file attachments
    pingTimeout: 60000,
    pingInterval: 25000
  });

  const PORT = 3000;

  // In-memory active user sessions & activity log for creator dashboard
  interface UserSession {
    socketId: string;
    ip: string;
    device: string;
    browser: string;
    userName: string;
    currentMood: string;
    cognitiveMode: string;
    joinedAt: string;
    lastActiveAt: string;
    messageCount: number;
    isVoiceActive: boolean;
    isOnline: boolean;
  }

  interface ActivityEvent {
    id: string;
    timestamp: string;
    type: 'connect' | 'disconnect' | 'message' | 'voice_start' | 'voice_end' | 'mood' | 'mode';
    userName: string;
    device: string;
    details: string;
  }

  const activeSessions = new Map<string, UserSession>();
  const activityLog: ActivityEvent[] = [];
  const MAX_LOG_SIZE = 150;

  // Crash Prevention & Server Health Telemetry
  let safeModeActive = false;
  let rateLimitShieldActive = false;
  let recentApiRequestsCount = 0;
  const clientErrorReports: { id: string; timestamp: string; message: string; stack?: string; url?: string; userAgent?: string }[] = [];

  interface TrafficHistoryPoint {
    time: string;
    timestamp: number;
    activeUsers: number;
    apiRequests: number;
  }

  // Pre-seed initial 12 baseline data points for smooth line chart rendering
  const trafficHistory: TrafficHistoryPoint[] = (() => {
    const points: TrafficHistoryPoint[] = [];
    const now = Date.now();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now - i * 6000);
      const timeStr = `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
      points.push({
        time: timeStr,
        timestamp: d.getTime(),
        activeUsers: Math.max(0, activeSessions.size),
        apiRequests: Math.floor(Math.random() * 2) + 1
      });
    }
    return points;
  })();

  // Rolling real-time traffic sampling every 6 seconds
  setInterval(() => {
    const now = new Date();
    const timeLabel = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
    const newPoint: TrafficHistoryPoint = {
      time: timeLabel,
      timestamp: Date.now(),
      activeUsers: activeSessions.size,
      apiRequests: recentApiRequestsCount
    };
    trafficHistory.push(newPoint);
    recentApiRequestsCount = 0; // reset window
    if (trafficHistory.length > 25) {
      trafficHistory.shift();
    }
    io.to("admin_channel").emit("admin_traffic_point", newPoint);
  }, 6000);

  const geminiMetrics = {
    totalCalls: 0,
    errorCalls: 0,
    recentLatencies: [] as number[],
    lastNotice: "" as string,
    get avgLatencyMs() {
      return this.recentLatencies.length > 0
        ? Math.round(this.recentLatencies.reduce((a, b) => a + b, 0) / this.recentLatencies.length)
        : 0;
    },
    record(durationMs: number, isError: boolean = false, notice?: string) {
      this.totalCalls++;
      if (isError) this.errorCalls++;
      if (notice) this.lastNotice = notice.replace(/\s+/g, " ").slice(0, 180);
      this.recentLatencies.push(durationMs);
      if (this.recentLatencies.length > 50) this.recentLatencies.shift();
    }
  };

  function computeServerHealth(): {
    status: 'Operational' | 'Degraded' | 'Under Load' | 'Critical';
    heapUsedMB: number;
    heapTotalMB: number;
    rssMB: number;
    heapPercent: number;
    uptime: number;
    activeUsers: number;
    apiRequestsRecent: number;
    details: string;
  } {
    const mem = process.memoryUsage();
    const heapStats = v8.getHeapStatistics();
    const heapUsedMB = Math.round(mem.heapUsed / 1024 / 1024);
    const heapLimitMB = Math.round(heapStats.heap_size_limit / 1024 / 1024);
    const heapTotalMB = heapLimitMB > 0 ? heapLimitMB : Math.round(mem.heapTotal / 1024 / 1024);
    const rssMB = Math.round(mem.rss / 1024 / 1024);
    const heapPercent = heapTotalMB > 0 ? Math.min(100, Math.round((heapUsedMB / heapTotalMB) * 100)) : 0;
    const activeUsers = activeSessions.size;

    let status: 'Operational' | 'Degraded' | 'Under Load' | 'Critical' = 'Operational';
    let details = 'All core subsystems and memory pools operating nominally.';

    if (heapPercent > 85 || rssMB > 1400 || (geminiMetrics.totalCalls > 10 && geminiMetrics.errorCalls / geminiMetrics.totalCalls > 0.4)) {
      status = 'Critical';
      details = 'High memory consumption or elevated failure rate. Emergency purge recommended.';
    } else if (heapPercent > 70 || rssMB > 1000 || (geminiMetrics.totalCalls > 5 && geminiMetrics.errorCalls / geminiMetrics.totalCalls > 0.25)) {
      status = 'Degraded';
      details = 'Subsystems experiencing elevated memory pressure or response slowdown.';
    } else if (activeUsers > 12 || recentApiRequestsCount > 20 || heapPercent > 55) {
      status = 'Under Load';
      details = 'Server handling active concurrency and elevated request volume.';
    }

    return {
      status,
      heapUsedMB,
      heapTotalMB,
      rssMB,
      heapPercent,
      uptime: Math.round(process.uptime()),
      activeUsers,
      apiRequestsRecent: recentApiRequestsCount,
      details
    };
  }

  function pushActivity(event: Omit<ActivityEvent, 'id' | 'timestamp'>) {
    const fullEvent: ActivityEvent = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      timestamp: new Date().toISOString(),
      ...event
    };
    activityLog.unshift(fullEvent);
    if (activityLog.length > MAX_LOG_SIZE) {
      activityLog.pop();
    }
    // Broadcast live telemetry to all connected admin overseers
    io.to("admin_channel").emit("admin_activity", fullEvent);
    io.to("admin_channel").emit("admin_sessions_update", Array.from(activeSessions.values()));
  }

  function parseUserAgent(ua: string = '') {
    let device = 'Desktop';
    if (/mobile/i.test(ua)) device = 'Mobile 📱';
    else if (/tablet|ipad/i.test(ua)) device = 'Tablet 📲';
    else device = 'Desktop 💻';

    let browser = 'Chrome';
    if (/edg/i.test(ua)) browser = 'Edge';
    else if (/firefox/i.test(ua)) browser = 'Firefox';
    else if (/safari/i.test(ua) && !/chrome/i.test(ua)) browser = 'Safari';
    else if (/android/i.test(ua)) browser = 'Android Web';

    return { device, browser };
  }

  // Client-side crash & error logger
  app.post("/api/client-error", (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    if (!clientErrorRateLimiter.allow(clientIp)) {
      return res.status(429).json({ error: "Too many error reports" });
    }
    const { message, stack, url, userAgent } = req.body || {};
    if (message) {
      const errorEntry = {
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        message: String(message).slice(0, 300),
        stack: stack ? String(stack).slice(0, 600) : undefined,
        url: url ? String(url).slice(0, 120) : undefined,
        userAgent: userAgent ? String(userAgent).slice(0, 120) : undefined
      };
      clientErrorReports.unshift(errorEntry);
      if (clientErrorReports.length > 30) clientErrorReports.pop();
      io.to("admin_channel").emit("admin_client_error", errorEntry);
    }
    res.json({ success: true });
  });

  // Standard & Admin Health endpoints
  const SERVER_STARTED_AT = new Date().toISOString();
  const SERVER_STARTED_TAG = 'b' + SERVER_STARTED_AT.replace(/[^a-zA-Z0-9]/g, '').slice(0, 17);
  const distPath = path.join(process.cwd(), 'dist');
  const hasDist = fs.existsSync(path.join(distPath, 'index.html'));
  const isBundledServer = /dist[/\\]server\.cjs$/.test(process.argv[1] || '');
  const isProd = process.env.NODE_ENV === "production" || (hasDist && isBundledServer);

  const applyNoCacheHeaders = (res: express.Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  };

  const applyCacheClearIfRequested = (req: express.Request, res: express.Response) => {
    if (
      req.query.reset !== undefined ||
      req.query.clean !== undefined ||
      req.query.reload !== undefined ||
      req.query.v !== undefined
    ) {
      // Clears HTTP cache only — never wipes cookies, localStorage, or IndexedDB chats
      res.setHeader('Clear-Site-Data', '"cache"');
    }
  };

  const getServerBuildInfo = (): { buildId: string; buildTag: string } => {
    if (isProd) {
      try {
        const metaPath = path.join(distPath, 'build-meta.json');
        if (fs.existsSync(metaPath)) {
          const parsed = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
          if (typeof parsed?.buildId === 'string' && parsed.buildId.trim()) {
            const buildId = parsed.buildId.trim();
            const buildTag =
              typeof parsed?.buildTag === 'string' && parsed.buildTag.trim()
                ? parsed.buildTag.trim()
                : 'b' + buildId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 17);
            return { buildId, buildTag };
          }
        }
        const indexPath = path.join(distPath, 'index.html');
        if (fs.existsSync(indexPath)) {
          const stamp = String(Math.floor(fs.statSync(indexPath).mtimeMs));
          return { buildId: stamp, buildTag: 'b' + stamp };
        }
      } catch {}
    }
    return { buildId: SERVER_STARTED_AT, buildTag: SERVER_STARTED_TAG };
  };

  app.get("/api/version", (req, res) => {
    applyNoCacheHeaders(res);
    applyCacheClearIfRequested(req, res);
    const { buildId, buildTag } = getServerBuildInfo();
    return res.json({
      buildId,
      buildTag,
      mode: isProd ? "production" : "development",
    });
  });

  app.get("/api/health", (_req, res) => {
    const healthInfo = computeServerHealth();
    return res.json({
      ok: true,
      timestamp: new Date().toISOString(),
      buildId: getServerBuildInfo().buildId,
      status: healthInfo.status
    });
  });

  // Reliable HTTP fallback for private chat when Socket.IO polling/WebSockets are blocked or briefly unavailable
  app.post("/api/private-chat", async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not configured on the server" });
    }

    const rawMessage = typeof req.body?.messageText === "string"
      ? req.body.messageText.trim()
      : (typeof req.body?.message === "string" ? req.body.message.trim() : "");
    if (!rawMessage) {
      return res.status(400).json({ error: "Please enter a message to send." });
    }
    const messageText = rawMessage.slice(0, 12000);

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-18) : [];
    const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];
    for (const turn of rawHistory) {
      if (!turn || typeof turn.text !== "string" || !turn.text.trim()) continue;
      const role: "user" | "model" = turn.role === "model" ? "model" : "user";
      const text = turn.text.trim().slice(0, 6000);
      if (contents.length > 0 && contents[contents.length - 1].role === role) {
        contents[contents.length - 1].parts[0].text += `\n\n${text}`;
      } else {
        contents.push({ role, parts: [{ text }] });
      }
    }
    if (contents.length > 0 && contents[contents.length - 1].role === "user") {
      contents[contents.length - 1].parts[0].text += `\n\n${messageText}`;
    } else {
      contents.push({ role: "user", parts: [{ text: messageText }] });
    }

    const rawSysInst = typeof req.body?.systemInstruction === "string"
      ? req.body.systemInstruction.trim().slice(0, 40000)
      : "You are Inans, a deeply kind, clear, and thoughtful companion.";
    const systemInstruction = injectInternalCognitiveCore(rawSysInst, true);

    const ai = getSharedGeminiClient(apiKey, true);
    const modelsToTry = getResilientModelChain(
      [BRAIN_MODELS.fastText, BRAIN_MODELS.frontierText],
      apiKey
    );

    let lastErr: any = null;
    for (const modelName of modelsToTry) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const cfg: any = { systemInstruction };
        if (modelName.startsWith("gemini-4-")) {
          cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }
        const response = await Promise.race([
          ai.models.generateContent({
            model: modelName,
            contents,
            config: cfg,
          }),
          new Promise<never>((_, rej) => {
            timer = setTimeout(() => rej(new Error(`Fallback chat (${modelName}) timed out`)), 18000);
          }),
        ]);
        const text = typeof response?.text === "string" ? response.text.trim() : "";
        if (text) {
          recentApiRequestsCount++;
          return res.json({ text, model: modelName });
        }
      } catch (err: any) {
        lastErr = err;
        recordDailyQuotaIfApplicable(modelName, err, apiKey);
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    const errMsg = String(lastErr?.message || "Unable to complete response right now");
    const statusCode = /429|RESOURCE_EXHAUSTED|quota/i.test(errMsg) ? 429 : 502;
    return res.status(statusCode).json({ error: errMsg });
  });

  // Creator Overseer authentication (ADMIN_PIN secret takes precedence; otherwise one-time first-run passkey claim)
  const ADMIN_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
  const adminTokens = new Map<string, number>();
  let claimedAdminPasskey: { salt: string; hashHex: string } | null = null;

  const getEnvAdminPin = (): string => (process.env.ADMIN_PIN || "").trim();
  const isAdminConfigured = (): boolean => Boolean(getEnvAdminPin() || claimedAdminPasskey);

  const safeStringEqual = (a: string, b: string): boolean => {
    const da = crypto.createHash("sha256").update(a).digest();
    const db = crypto.createHash("sha256").update(b).digest();
    return crypto.timingSafeEqual(da, db);
  };

  const verifyAdminPasskey = (candidate: unknown): boolean => {
    if (typeof candidate !== "string") return false;
    const trimmed = candidate.trim();
    if (!trimmed || trimmed.length > 256) return false;
    const envPin = getEnvAdminPin();
    if (envPin) {
      return safeStringEqual(trimmed, envPin);
    }
    if (claimedAdminPasskey) {
      const derived = crypto.scryptSync(trimmed, claimedAdminPasskey.salt, 64);
      const expected = Buffer.from(claimedAdminPasskey.hashHex, "hex");
      return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
    }
    return false;
  };

  const pruneExpiredAdminTokens = () => {
    const now = Date.now();
    for (const [tok, exp] of adminTokens.entries()) {
      if (exp <= now) adminTokens.delete(tok);
    }
  };

  const issueAdminToken = (): string => {
    pruneExpiredAdminTokens();
    if (adminTokens.size >= 64) {
      const oldest = adminTokens.keys().next().value;
      if (oldest) adminTokens.delete(oldest);
    }
    const token = crypto.randomBytes(32).toString("hex");
    adminTokens.set(token, Date.now() + ADMIN_TOKEN_TTL_MS);
    return token;
  };

  const isValidAdminToken = (token: unknown): boolean => {
    if (typeof token !== "string" || token.length < 32 || token.length > 256) return false;
    const exp = adminTokens.get(token);
    if (!exp) return false;
    if (exp <= Date.now()) {
      adminTokens.delete(token);
      return false;
    }
    return true;
  };

  const extractAdminToken = (req: express.Request): string | null => {
    const authHeader = typeof req.headers.authorization === "string" ? req.headers.authorization.trim() : "";
    if (/^Bearer\s+/i.test(authHeader)) {
      return authHeader.replace(/^Bearer\s+/i, "").trim();
    }
    const headerTok = req.headers["x-admin-token"];
    if (typeof headerTok === "string" && headerTok.trim()) {
      return headerTok.trim();
    }
    return null;
  };

  const requireAdmin: express.RequestHandler = (req, res, next) => {
    if (!isValidAdminToken(extractAdminToken(req))) {
      return res.status(401).json({ error: "Unauthorized. Sign in with your creator passkey." });
    }
    next();
  };

  app.get("/api/admin/status", (_req, res) => {
    return res.json({
      configured: isAdminConfigured(),
      envManaged: Boolean(getEnvAdminPin())
    });
  });

  app.post("/api/admin/setup", (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    if (!adminAuthRateLimiter.allow(`setup:${clientIp}`)) {
      return res.status(429).json({ error: "Too many attempts. Please wait a few minutes." });
    }
    if (isAdminConfigured()) {
      return res.status(409).json({ error: "Creator passkey is already configured." });
    }
    const rawPasskey = (req.body || {}).passkey;
    if (typeof rawPasskey !== "string" || rawPasskey.trim().length < 6 || rawPasskey.trim().length > 128) {
      return res.status(400).json({ error: "Passkey must be between 6 and 128 characters." });
    }
    const salt = crypto.randomBytes(16).toString("hex");
    const hashHex = crypto.scryptSync(rawPasskey.trim(), salt, 64).toString("hex");
    claimedAdminPasskey = { salt, hashHex };
    const token = issueAdminToken();
    return res.json({ success: true, token });
  });

  app.post("/api/admin/login", (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    if (!adminAuthRateLimiter.allow(`login:${clientIp}`)) {
      return res.status(429).json({ error: "Too many sign-in attempts. Please wait a few minutes." });
    }
    if (!isAdminConfigured()) {
      return res.status(403).json({ error: "Creator passkey has not been set up yet." });
    }
    const rawPasskey = (req.body || {}).passkey;
    if (!verifyAdminPasskey(rawPasskey)) {
      return res.status(401).json({ error: "Incorrect creator passkey." });
    }
    const token = issueAdminToken();
    return res.json({ success: true, token });
  });

  app.post("/api/admin/logout", (req, res) => {
    const token = extractAdminToken(req);
    if (token) adminTokens.delete(token);
    return res.json({ success: true });
  });

  app.get("/api/admin/health", requireAdmin, (_req, res) => {
    const healthInfo = computeServerHealth();
    return res.json({
      timestamp: new Date().toISOString(),
      ...healthInfo,
      safeModeActive,
      rateLimitShieldActive
    });
  });

  // Admin stats & crash prevention telemetry endpoint
  app.get("/api/admin/telemetry", requireAdmin, (_req, res) => {
    const healthInfo = computeServerHealth();

    return res.json({
      activeUsersCount: activeSessions.size,
      activeVoiceChannels: Array.from(activeSessions.values()).filter(s => s.isVoiceActive).length,
      sessions: Array.from(activeSessions.values()),
      recentActivities: activityLog.slice(0, 50),
      serverUptime: healthInfo.uptime,
      trafficHistory: trafficHistory.slice(-20),
      serverHealthStatus: healthInfo.status,
      health: {
        status: healthInfo.status,
        statusDetails: healthInfo.details,
        safeModeActive,
        rateLimitActive: rateLimitShieldActive,
        heapUsedMB: healthInfo.heapUsedMB,
        heapTotalMB: healthInfo.heapTotalMB,
        rssMB: healthInfo.rssMB,
        heapPercent: healthInfo.heapPercent,
        geminiTotalCalls: geminiMetrics.totalCalls,
        geminiErrorCalls: geminiMetrics.errorCalls,
        geminiAvgLatencyMs: geminiMetrics.avgLatencyMs,
        geminiLastNotice: geminiMetrics.lastNotice,
        clientErrors: clientErrorReports.slice(0, 20)
      }
    });
  });

  // Admin Emergency Actions
  // 1. Purge Server Memory & Buffer Cache
  app.post("/api/admin/emergency/purge-memory", requireAdmin, (_req, res) => {
    activityLog.splice(15);
    clientErrorReports.splice(5);

    if (typeof (global as any).gc === 'function') {
      try {
        (global as any).gc();
      } catch (e) {}
    }

    const memAfter = process.memoryUsage();
    pushActivity({
      type: 'mode',
      userName: 'Creator (You)',
      device: 'Admin Console',
      details: 'Triggered Emergency Memory & Cache Purge'
    });

    return res.json({
      success: true,
      message: "Memory & temporary cache buffers purged successfully.",
      heapUsedMB: Math.round(memAfter.heapUsed / 1024 / 1024),
      rssMB: Math.round(memAfter.rss / 1024 / 1024)
    });
  });

  // 2. Toggle AI Safe Mode (Switch to light fallback to protect API quota)
  app.post("/api/admin/emergency/toggle-safe-mode", requireAdmin, (_req, res) => {
    safeModeActive = !safeModeActive;
    pushActivity({
      type: 'mode',
      userName: 'Creator (You)',
      device: 'Admin Console',
      details: `Turned AI Safe Mode ${safeModeActive ? 'ON (Lightweight Quota Protection)' : 'OFF (Full Capacity)'}`
    });
    return res.json({ success: true, safeModeActive });
  });

  // 3. Toggle Rate Limit Shield
  app.post("/api/admin/emergency/toggle-rate-limit", requireAdmin, (_req, res) => {
    rateLimitShieldActive = !rateLimitShieldActive;
    pushActivity({
      type: 'mode',
      userName: 'Creator (You)',
      device: 'Admin Console',
      details: `Turned Connection Flood Shield ${rateLimitShieldActive ? 'ON' : 'OFF'}`
    });
    return res.json({ success: true, rateLimitActive: rateLimitShieldActive });
  });

  // 4. Prune Stale Sockets
  app.post("/api/admin/emergency/prune-sockets", requireAdmin, (_req, res) => {
    let prunedCount = 0;
    const now = Date.now();
    for (const [sId, sess] of activeSessions.entries()) {
      const lastActive = new Date(sess.lastActiveAt).getTime();
      if (now - lastActive > 45 * 60 * 1000) {
        activeSessions.delete(sId);
        prunedCount++;
      }
    }
    io.to("admin_channel").emit("admin_sessions_update", Array.from(activeSessions.values()));
    return res.json({ success: true, prunedCount });
  });

  // Admin broadcast endpoint
  app.post("/api/admin/broadcast", requireAdmin, (req, res) => {
    const { message } = req.body || {};
    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Broadcast message is required." });
    }
    const cleanMessage = message.trim().slice(0, 1000);
    io.emit("inans_announcement", {
      id: Date.now().toString(),
      text: cleanMessage,
      sender: "inans Creator (inansdaniel)",
      timestamp: new Date().toISOString()
    });
    pushActivity({
      type: 'message',
      userName: 'Creator (You)',
      device: 'Admin Console',
      details: `Broadcasted announcement: "${cleanMessage.slice(0, 40)}..."`
    });
    return res.json({ success: true });
  });

  // High-fidelity Speech Generation (TTS) Status Endpoint
  app.get("/api/tts/status", (req, res) => {
    res.json({ configured: !!process.env.GEMINI_API_KEY || !!process.env.ELEVENLABS_API_KEY });
  });

  const sanitizeSpeechText = (raw: unknown): string => {
    if (typeof raw !== "string") return "";
    const cleaned = raw
      .replace(/<(?:thought|think|reasoning)>[\s\S]*?<\/(?:thought|think|reasoning)>/gi, "")
      .replace(/\[MOOD:\s*[^\]]+\]/gi, "")
      .replace(/```[\w]*\n[\s\S]*?```/g, " Code snippet omitted for speech. ")
      .replace(/[`*_~#>|]/g, " ")
      // Strip tag flags, keycap badges, regional flag pairs, ZWJ emoji sequences, and standalone pictographs
      .replace(/\u{1F3F4}[\u{E0020}-\u{E007E}]+\u{E007F}/gu, " ")
      .replace(/[#*0-9]\uFE0F?\u20E3/gu, " ")
      .replace(/[\u{1F1E6}-\u{1F1FF}]{2}/gu, " ")
      .replace(
        /(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)(?:[\u{1F3FB}-\u{1F3FF}])?(?:\u200D(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F?)(?:[\u{1F3FB}-\u{1F3FF}])?)*/gu,
        " "
      )
      .replace(
        /[\u{231A}-\u{231B}\u{23E9}-\u{23F3}\u{23F8}-\u{23FA}\u{25AA}-\u{25AB}\u{25B6}\u{25C0}\u{25FB}-\u{25FE}\u{2600}-\u{27BF}\u{2934}-\u{2935}\u{2B05}-\u{2B07}\u{2B1B}-\u{2B1C}\u{2B50}\u{2B55}\u{3030}\u{303D}\u{3297}\u{3299}\u{1F000}-\u{1FAFF}]/gu,
        " "
      )
      .replace(/[\u200D\uFE0E\uFE0F\u20E3\u{1F3FB}-\u{1F3FF}\u{E0020}-\u{E007F}]/gu, "")
      .replace(/\$/g, "")
      .replace(/\\/g, "")
      .replace(/&/g, " and ")
      .replace(/[<>]/g, " ")
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .replace(/\s+([,.;:!?])/g, "$1")
      .replace(/,\s*,+/g, ",")
      .replace(/!\s*!+/g, "!")
      .replace(/\?\s*\?+/g, "?")
      .replace(/\s+/g, " ")
      .trim();
    return /[\p{L}\p{N}]/u.test(cleaned) ? cleaned : "";
  };

  const splitForTts = (input: string, maxLen = 650, firstChunkMaxLen?: number): string[] => {
    const firstLimit = firstChunkMaxLen ?? maxLen;
    if (input.length <= firstLimit) return [input];
    const sentences = input.match(/[^.!?]+[.!?]*\s*/g) || [input];
    const chunks: string[] = [];
    let current = "";
    const pushOversized = (seg: string, limit: number) => {
      for (let i = 0; i < seg.length; i += limit) {
        const part = seg.slice(i, i + limit).trim();
        if (part) chunks.push(part);
      }
    };
    for (const s of sentences) {
      const limit = chunks.length === 0 ? firstLimit : maxLen;
      if ((current + s).length > limit) {
        if (current.trim()) {
          chunks.push(current.trim());
          current = "";
        }
        const activeLimit = chunks.length === 0 ? firstLimit : maxLen;
        if (s.length > activeLimit) {
          pushOversized(s, activeLimit);
        } else {
          current = s;
        }
      } else {
        current += s;
      }
    }
    if (current.trim()) chunks.push(current.trim());
    return chunks;
  };

  const synthesizeEdgeChunk = async (
    chunkText: string,
    voiceId: string,
    ttsOptions: { rate: string; pitch: string }
  ): Promise<Buffer> => {
    const edge = new MsEdgeTTS();
    await edge.setMetadata(voiceId, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = edge.toStream(chunkText, ttsOptions);
    const audioChunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        try { edge.close(); } catch {}
        reject(new Error("Neural TTS chunk timeout"));
      }, 18000);

      audioStream.on("data", (chunk: Buffer) => {
        audioChunks.push(chunk);
      });
      audioStream.on("end", () => {
        clearTimeout(timeout);
        try { edge.close(); } catch {}
        resolve();
      });
      audioStream.on("error", (err: any) => {
        clearTimeout(timeout);
        try { edge.close(); } catch {}
        reject(err);
      });
    });
    if (audioChunks.length === 0) {
      throw new Error("Empty Edge TTS stream");
    }
    return Buffer.concat(audioChunks);
  };

  // High-fidelity Speech Generation (TTS) Streaming Endpoint — Instant First-Word Audio (<450ms TTFA)
  app.post("/api/tts-stream", async (req, res) => {
    const { text: rawText, voiceName: customVoice, rate, pitch, mood, voiceStyle, communicationPattern } = req.body || {};
    const text = sanitizeSpeechText(rawText);
    if (!text) {
      return res.status(400).json({ error: "No text provided for speech" });
    }

    const delivery = buildVoiceDeliveryProfile({
      mood,
      voiceStyle,
      communicationPattern,
      voiceName: customVoice,
      requestedRate: rate,
      requestedPitch: pitch,
    });

    res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    let clientClosed = false;
    res.on("close", () => {
      if (!res.writableFinished) {
        clientClosed = true;
      }
    });

    const emitLine = (payload: Record<string, unknown>) => {
      if (clientClosed || res.writableEnded) return;
      try {
        res.write(JSON.stringify(payload) + "\n");
      } catch {
        clientClosed = true;
      }
    };

    // 1. Primary Fast Single-Speaker Neural Engine: Zero quota flip-flops & instant ~300ms playback
    const lockedVoiceForRequest = delivery.edgeLockedVoice;
    const edgeRateStr = delivery.edgeRatePct >= 0 ? `+${delivery.edgeRatePct}%` : `${delivery.edgeRatePct}%`;
    const edgePitchStr = delivery.edgePitchHz >= 0 ? `+${delivery.edgePitchHz}Hz` : `${delivery.edgePitchHz}Hz`;
    const ttsOptions = { rate: edgeRateStr, pitch: edgePitchStr };

    try {
      const clips = splitForTts(text, 750, 260);

      const synthWithRetry = async (clipText: string): Promise<Buffer> => {
        let lastErr: unknown;
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            return await synthesizeEdgeChunk(clipText, lockedVoiceForRequest, ttsOptions);
          } catch (err) {
            lastErr = err;
            if (attempt < 2) {
              await new Promise((r) => setTimeout(r, 180 * (attempt + 1)));
            }
          }
        }
        throw lastErr;
      };

      const firstBuf = await synthWithRetry(clips[0]);
      if (clientClosed) return res.end();

      emitLine({
        type: "meta",
        format: "mp3_clips",
        voice: lockedVoiceForRequest,
        style: delivery.resolvedMoodLabel,
      });
      emitLine({ type: "clip", data: firstBuf.toString("base64") });

      // Pipeline remaining clips sequentially with 1-clip lookahead on the EXACT same locked speaker
      let nextPromise: Promise<Buffer> | null = clips.length > 1 ? synthWithRetry(clips[1]) : null;
      for (let i = 1; i < clips.length; i++) {
        if (clientClosed) break;
        const currPromise = nextPromise || synthWithRetry(clips[i]);
        nextPromise = (i + 1 < clips.length) ? synthWithRetry(clips[i + 1]) : null;
        const buf = await currPromise;
        if (clientClosed) break;
        emitLine({ type: "clip", data: buf.toString("base64") });
      }

      emitLine({ type: "done" });
      return res.end();
    } catch (edgeErr: any) {
      console.warn("[Neural TTS Stream] Primary engine unavailable; falling back cleanly:", edgeErr?.message || edgeErr);
    }

    if (clientClosed) {
      return res.end();
    }

    // 2. Fallback: Gemini 3.8 Streaming PCM (24kHz mono 16-bit LE)
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (geminiKey) {
      const ttsClient = getTtsClient(geminiKey);
      const geminiTtsModels = getResilientModelChain(
        ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"],
        geminiKey
      );
      const geminiChunks = splitForTts(text, 4400).slice(0, 8);

      for (const ttsModel of geminiTtsModels) {
        const ttsStart = Date.now();
        let metaSent = false;
        let oddByteCarry: Buffer | null = null;

        try {
          for (const chunkText of geminiChunks) {
            if (clientClosed) break;
            const paceDirective =
              delivery.resolvedStyleKey === "calm"
                ? " Pace: gently slower, calm, soothing, unhurried."
                : delivery.resolvedStyleKey === "playful"
                  ? " Pace: relaxed, warm, conversational."
                  : "";

            let firstChunkTimer: ReturnType<typeof setTimeout> | undefined;
            const streamResponse = await Promise.race([
              ttsClient.models.generateContentStream({
                model: ttsModel,
                contents: [
                  {
                    role: "user",
                    parts: [
                      {
                        text: chunkText,
                        speechMetadata: {
                          style: `${delivery.directorStyle}${paceDirective}`.slice(0, 420),
                        },
                      } as any,
                    ],
                  },
                ] as any,
                config: {
                  responseModalities: ["AUDIO"],
                  speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName: delivery.geminiVoice },
                    },
                  },
                },
              }),
              new Promise<never>((_, rej) => {
                firstChunkTimer = setTimeout(() => rej(new Error(`Gemini TTS stream ${ttsModel} init timeout`)), 14000);
              }),
            ]).finally(() => {
              if (firstChunkTimer) clearTimeout(firstChunkTimer);
            });

            let receivedSegmentBytes = 0;
            for await (const streamChunk of streamResponse) {
              if (clientClosed) break;
              const base64Audio = streamChunk.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
              if (!base64Audio) continue;

              let pcmBuf = Buffer.from(base64Audio, "base64");
              if (oddByteCarry && oddByteCarry.length > 0) {
                pcmBuf = Buffer.concat([oddByteCarry, pcmBuf]);
                oddByteCarry = null;
              }
              if (pcmBuf.length % 2 === 1) {
                oddByteCarry = pcmBuf.subarray(pcmBuf.length - 1);
                pcmBuf = pcmBuf.subarray(0, pcmBuf.length - 1);
              }
              if (pcmBuf.length === 0) continue;

              if (!metaSent) {
                metaSent = true;
                emitLine({
                  type: "meta",
                  format: "pcm24k",
                  voice: `gemini-${delivery.geminiVoice}`,
                  style: delivery.resolvedMoodLabel,
                });
              }

              receivedSegmentBytes += pcmBuf.length;
              emitLine({
                type: "chunk",
                data: pcmBuf.toString("base64"),
              });
            }

            if (receivedSegmentBytes === 0 && !clientClosed) {
              throw new Error(`Empty streaming audio returned by ${ttsModel}`);
            }
          }

          if (metaSent) {
            geminiMetrics.record(Date.now() - ttsStart, false);
            emitLine({ type: "done" });
            return res.end();
          }
        } catch (geminiTtsErr: any) {
          const rawMsg = String(geminiTtsErr?.message || geminiTtsErr || "");
          recordDailyQuotaIfApplicable(ttsModel, geminiTtsErr, geminiKey);
          recordTransientOverloadIfApplicable(ttsModel, geminiTtsErr, geminiKey, 60_000);
          const isQuotaErr = geminiTtsErr?.status === 429 || /resource_exhausted|\b429\b|quota/i.test(rawMsg);
          if (!isQuotaErr) {
            geminiMetrics.record(Date.now() - ttsStart, true, `TTS-Stream:${ttsModel}:${rawMsg.slice(0, 100)}`);
          }
          if (metaSent) {
            emitLine({ type: "done" });
            return res.end();
          }
        }
      }
    }

    emitLine({ type: "error", error: "Failed to stream neural speech" });
    return res.end();
  });

  // High-fidelity Speech Generation (TTS) Endpoint — Expressive Human Voice & Mood Calibration
  app.post("/api/tts", async (req, res) => {
    const { text: rawText, voiceName: customVoice, rate, pitch, mood, voiceStyle, communicationPattern } = req.body || {};
    const text = sanitizeSpeechText(rawText);

    if (!text) {
      return res.status(400).json({ error: "No text provided for speech" });
    }

    const delivery = buildVoiceDeliveryProfile({
      mood,
      voiceStyle,
      communicationPattern,
      voiceName: customVoice,
      requestedRate: rate,
      requestedPitch: pitch,
    });

    // 1. Primary Fast Single-Speaker Neural Engine: Zero quota flip-flops & unwavering timbre
    const lockedVoiceForRequest = delivery.edgeLockedVoice;
    const edgeRateStr = delivery.edgeRatePct >= 0 ? `+${delivery.edgeRatePct}%` : `${delivery.edgeRatePct}%`;
    const edgePitchStr = delivery.edgePitchHz >= 0 ? `+${delivery.edgePitchHz}Hz` : `${delivery.edgePitchHz}Hz`;
    const ttsOptions: { rate: string; pitch: string } = {
      rate: edgeRateStr,
      pitch: edgePitchStr,
    };

    try {
      const chunks = splitForTts(text, 650);
      const renderedBuffers: Buffer[] = [];

      for (let i = 0; i < chunks.length; i++) {
        let lastErr: unknown;
        let synthesized: Buffer | null = null;
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            synthesized = await synthesizeEdgeChunk(chunks[i], lockedVoiceForRequest, ttsOptions);
            break;
          } catch (err) {
            lastErr = err;
            if (attempt < 2) {
              await new Promise((r) => setTimeout(r, 180 * (attempt + 1)));
            }
          }
        }
        if (!synthesized) {
          throw lastErr || new Error("Edge TTS failed after retries");
        }
        renderedBuffers.push(synthesized);
      }

      if (renderedBuffers.length > 0) {
        res.set("Content-Type", "audio/mpeg");
        res.set("X-Inans-Voice", lockedVoiceForRequest);
        res.set("X-Inans-Voice-Style", delivery.resolvedMoodLabel);
        return res.send(Buffer.concat(renderedBuffers));
      }
    } catch (edgeErr: any) {
      console.warn("[Neural TTS] Primary engine unavailable; trying fallback:", edgeErr?.message || edgeErr);
    }

    // 2. Fallback: Gemini 3.8 Expressive Human Neural TTS (v1beta + speechMetadata.style)
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (geminiKey) {
      const ttsClient = getTtsClient(geminiKey);
      const geminiTtsModels = getResilientModelChain(
        ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"],
        geminiKey
      );
      const geminiChunks = splitForTts(text, 4400).slice(0, 8);

      for (const ttsModel of geminiTtsModels) {
        const ttsStart = Date.now();
        try {
          const wavClips: Buffer[] = [];
          for (const chunkText of geminiChunks) {
            const paceDirective =
              delivery.resolvedStyleKey === "calm"
                ? " Pace: gently slower, calm, soothing, unhurried."
                : delivery.resolvedStyleKey === "playful"
                  ? " Pace: relaxed, warm, conversational."
                  : "";
            let ttsTimer: ReturnType<typeof setTimeout> | undefined;
            const geminiResponse = await Promise.race([
              ttsClient.models.generateContent({
                model: ttsModel,
                contents: [
                  {
                    role: "user",
                    parts: [
                      {
                        text: chunkText,
                        speechMetadata: {
                          style: `${delivery.directorStyle}${paceDirective}`.slice(0, 420),
                        },
                      } as any,
                    ],
                  },
                ] as any,
                config: {
                  responseModalities: ["AUDIO"],
                  speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName: delivery.geminiVoice },
                    },
                  },
                },
              }),
              new Promise<never>((_, rej) => {
                ttsTimer = setTimeout(() => rej(new Error(`Gemini TTS ${ttsModel} timeout`)), 14000);
              }),
            ]).finally(() => {
              if (ttsTimer) clearTimeout(ttsTimer);
            });

            const base64Audio = geminiResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
            if (!base64Audio) {
              throw new Error(`Empty audio returned by ${ttsModel}`);
            }
            wavClips.push(Buffer.from(base64Audio, "base64"));
          }

          if (wavClips.length > 0) {
            geminiMetrics.record(Date.now() - ttsStart, false);
            const finalWav = concatWavBuffers(wavClips);
            res.set("Content-Type", "audio/wav");
            res.set("X-Inans-Voice", `gemini-${delivery.geminiVoice}`);
            res.set("X-Inans-Voice-Style", delivery.resolvedMoodLabel);
            return res.send(finalWav);
          }
        } catch (geminiTtsErr: any) {
          const rawMsg = String(geminiTtsErr?.message || geminiTtsErr || "");
          recordDailyQuotaIfApplicable(ttsModel, geminiTtsErr, geminiKey);
          recordTransientOverloadIfApplicable(ttsModel, geminiTtsErr, geminiKey, 60_000);
          const isQuotaErr = geminiTtsErr?.status === 429 || /resource_exhausted|\b429\b|quota/i.test(rawMsg);
          if (!isQuotaErr) {
            geminiMetrics.record(Date.now() - ttsStart, true, `TTS:${ttsModel}:${rawMsg.slice(0, 100)}`);
          }
        }
      }
    }

    // 3. Tertiary: ElevenLabs if configured
    const elevenLabsKey = process.env.ELEVENLABS_API_KEY?.trim();
    if (elevenLabsKey) {
      try {
        const voiceId = process.env.ELEVENLABS_VOICE_ID || "21m00Tcm4TlvDq8ikWAM";
        const stability = delivery.resolvedStyleKey === "calm" ? 0.86 : 0.72;
        const response = await axios({
          method: "post",
          url: `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
          data: {
            text,
            model_id: "eleven_monolingual_v1",
            voice_settings: {
              stability,
              similarity_boost: 0.85,
            },
          },
          headers: {
            "Accept": "audio/mpeg",
            "xi-api-key": elevenLabsKey,
            "Content-Type": "application/json",
          },
          responseType: "arraybuffer",
          timeout: 15000,
        });

        res.set("Content-Type", "audio/mpeg");
        res.set("X-Inans-Voice", "elevenlabs");
        res.set("X-Inans-Voice-Style", delivery.resolvedMoodLabel);
        return res.send(response.data);
      } catch (error: any) {
        console.error("ElevenLabs Error:", error.response?.data?.toString() || error.message);
      }
    }

    return res.status(500).json({ error: "Failed to generate neural speech" });
  });

  // Secure path synthesis endpoint
  app.post("/api/synthesize-journey", async (req, res) => {
    const { moodHistory } = req.body || {};
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not set" });
    }

    try {
      const ai = createGeminiClient(apiKey, true);
      const prompt = `You are "inans", a Natural Intelligence (NI) chatbot specialized in deep emotional resonance and mindfulness. 
Analyze the following list of chronological mood check-ins from the user:
${JSON.stringify(moodHistory)}

Generate a beautiful, personalized, and deeply compassionate synthesis of their current emotional energy and journey. 
Provide the response in JSON format matching this schema:
{
  "energy": "A short, beautiful 2-3 word poetic title describing their overall emotional vibe (e.g. 'Sorrow in Transit', 'Gentle Rising Calm', 'Thoughtful Cocoon')",
  "analysis": "A warm, comforting, and deeply empathetic 2-3 sentence paragraph analyzing their emotional timeline, written from your perspective as their caring friend inans. Avoid generic or clinical language. Speak directly to their heart.",
  "recommendation": "A customized daily recommendation (e.g. 'I suggest we do a Coherent breathing session of 3 minutes together to align this transition, followed by writing down one thing you are letting go of today.')"
}`;

      const journeyStart = Date.now();
      const modelsToTry = getResilientModelChain(["gemini-3.5-flash-lite", "gemini-4-hydrogen"], apiKey);
      let responseText = "";
      let lastErr: any = null;

      for (const modelName of modelsToTry) {
        for (let attempt = 0; attempt < 2; attempt++) {
          let journeyTimer: ReturnType<typeof setTimeout> | undefined;
          try {
            const cfg: any = { responseMimeType: "application/json" };
            if (modelName.startsWith("gemini-4-")) {
              cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
            } else {
              cfg.temperature = 1;
            }
            const response = await Promise.race([
              ai.models.generateContent({
                model: modelName,
                contents: prompt,
                config: cfg,
              }),
              new Promise<never>((_, rej) => {
                journeyTimer = setTimeout(() => rej(new Error(`Daily insight (${modelName}) timed out after 12000ms`)), 12000);
              })
            ]);
            if (response.text) {
              geminiMetrics.record(Date.now() - journeyStart, false);
              responseText = response.text.trim();
              break;
            }
          } catch (err: any) {
            lastErr = err;
            const rawErr = String(err?.message || err || "");
            const isDaily = recordDailyQuotaIfApplicable(modelName, err, apiKey);
            const errMsg = rawErr.toLowerCase();
            const isQuota = 
              err?.status === "RESOURCE_EXHAUSTED" || 
              err?.status === 429 || 
              errMsg.includes("429") ||
              errMsg.includes("quota");
            if (isQuota) {
              if (!isDaily && attempt === 0) {
                await new Promise(r => setTimeout(r, 1200));
                continue;
              }
              console.log(`[Daily Insight] Quota reached on ${modelName}, proceeding cleanly.`);
              break;
            }
            const isTransient =
              err?.status === 503 ||
              err?.status === "UNAVAILABLE" ||
              errMsg.includes("503") ||
              errMsg.includes("unavailable") ||
              errMsg.includes("high demand") ||
              errMsg.includes("timed out");
            if (isTransient) {
              if (attempt === 0) {
                await new Promise(r => setTimeout(r, errMsg.includes("timed out") ? 350 : 750));
                continue;
              }
              recordTransientOverloadIfApplicable(modelName, err, apiKey);
            }
            console.log(`[Daily Insight] Notice on ${modelName}, evaluating fallback model...`);
            break;
          } finally {
            if (journeyTimer) clearTimeout(journeyTimer);
          }
        }
        if (responseText) break;
      }
      if (!responseText && lastErr) {
        geminiMetrics.record(Date.now() - journeyStart, true, `Journey:${lastErr?.status || 'err'}`);
      }

      if (responseText) {
        try {
          const parsed = JSON.parse(responseText);
          return res.json(parsed);
        } catch (parseErr) {
          console.warn("Error parsing journey JSON response:", parseErr);
        }
      }

      // If quota is exhausted or API is rate-limited, provide a graceful, meaningful fallback response
      const isQuotaError = 
        modelsToTry.length === 0 ||
        lastErr?.status === 429 ||
        lastErr?.status === "RESOURCE_EXHAUSTED" ||
        String(lastErr?.message || "").includes("429") || 
        String(lastErr?.message || "").includes("RESOURCE_EXHAUSTED") || 
        String(lastErr?.message || "").includes("quota");

      if (isQuotaError) {
        console.log("[Daily Insight] Quota active; providing mindful grounding synthesis.");
        return res.json({
          energy: "Gentle Inner Resonance",
          analysis: "You are listening to your feelings and moving through your day with mindfulness. Every emotional shift is a meaningful step on your path toward balance and self-compassion.",
          recommendation: "Take 3 deep, relaxing breaths with the guided breathing visualizer and set a comforting intention for yourself."
        });
      }

      throw lastErr || new Error("Empty response from Gemini");
    } catch (error: any) {
      const isQuota = 
        error?.status === 429 || 
        error?.status === "RESOURCE_EXHAUSTED" || 
        String(error?.message || "").includes("429") || 
        String(error?.message || "").includes("quota");
      if (isQuota) {
        console.warn("[Daily Insight] Handled quota rate limit gracefully.");
        return res.json({
          energy: "Gentle Inner Resonance",
          analysis: "You are listening to your feelings and moving through your day with mindfulness. Every emotional shift is a meaningful step on your path toward balance and self-compassion.",
          recommendation: "Take 3 deep, relaxing breaths with the guided breathing visualizer and set a comforting intention for yourself."
        });
      }

      const lowerErrMsg = String(error?.message || "").toLowerCase();
      const isTransient =
        error?.status === 503 ||
        error?.status === "UNAVAILABLE" ||
        lowerErrMsg.includes("503") ||
        lowerErrMsg.includes("unavailable") ||
        lowerErrMsg.includes("high demand") ||
        lowerErrMsg.includes("timed out");

      if (isTransient) {
        return res.status(503).json({ error: "AI service temporarily busy due to high demand. Please retry in a few seconds." });
      }

      console.log("[Daily Insight] Service notice:", String(error?.message || error).slice(0, 160));
      let errMsg = error.message || "Failed to generate synthesis";
      if (errMsg.includes("API key not valid") || errMsg.includes("API_KEY_INVALID")) {
        errMsg = "API_KEY_INVALID: The Gemini API key configured on the server is invalid or has expired.";
      }
      return res.status(500).json({ error: errMsg });
    }
  });

  // Secure care intentions suggestions endpoint
  app.post("/api/suggest-intentions", async (req, res) => {
    const { currentMood } = req.body || {};
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not set" });
    }

    try {
      const ai = createGeminiClient(apiKey, true);
      const prompt = `You are "inans", a supportive companion. Suggest 3 small, deeply mindful, comforting intentions (intentions or 'todo' list items) for the user's Care List, specifically tailored to their current emotional state: "${currentMood}".
Keep each intention simple, actionable, and gentle (e.g., 'Take a 2-minute tea-sipping pause', 'Unclench your jaw and rest your shoulders', 'Step outside to watch the clouds pass'). 
Provide the response in JSON format matching this schema:
{
  "suggestions": ["suggestion 1", "suggestion 2", "suggestion 3"]
}`;

      async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
        let timer: NodeJS.Timeout;
        try {
          return await Promise.race([
            promise,
            new Promise<never>((_, reject) => {
              timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
            })
          ]);
        } finally {
          clearTimeout(timer!);
        }
      }

      const intentStart = Date.now();
      const modelsToTry = getResilientModelChain(["gemini-3.5-flash-lite", "gemini-4-hydrogen"], apiKey);
      let responseText = "";
      let lastErr: any = null;

      for (const modelName of modelsToTry) {
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const cfg: any = { responseMimeType: "application/json" };
            if (modelName.startsWith("gemini-4-")) {
              cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
            } else {
              cfg.temperature = 1;
            }
            const response = await withTimeout(
              ai.models.generateContent({
                model: modelName,
                contents: prompt,
                config: cfg,
              }),
              11000,
              `Care suggestions (${modelName})`
            );

            if (response.text) {
              geminiMetrics.record(Date.now() - intentStart, false);
              responseText = response.text.trim();
              break;
            }
          } catch (err: any) {
            lastErr = err;
            const isDaily = recordDailyQuotaIfApplicable(modelName, err, apiKey);
            const errMsg = String(err?.message || err || "").toLowerCase();
            const isQuota = 
              err?.status === "RESOURCE_EXHAUSTED" || 
              err?.status === 429 || 
              errMsg.includes("429") ||
              errMsg.includes("quota");
            if (isQuota) {
              if (!isDaily && attempt === 0) {
                await new Promise(r => setTimeout(r, 1200));
                continue;
              }
              console.log(`[Care Suggestions] Quota reached on ${modelName}, proceeding cleanly.`);
              break;
            }
            const isTransient =
              err?.status === 503 ||
              err?.status === "UNAVAILABLE" ||
              errMsg.includes("503") ||
              errMsg.includes("unavailable") ||
              errMsg.includes("high demand") ||
              errMsg.includes("timed out");
            if (isTransient) {
              if (attempt === 0) {
                await new Promise(r => setTimeout(r, errMsg.includes("timed out") ? 350 : 750));
                continue;
              }
              recordTransientOverloadIfApplicable(modelName, err, apiKey);
            }
            console.log(`[Care Suggestions] Notice on ${modelName}, evaluating fallback model...`);
            break;
          }
        }
        if (responseText) break;
      }
      if (!responseText && lastErr) {
        geminiMetrics.record(Date.now() - intentStart, true, `Suggestions:${lastErr?.status || 'err'}`);
      }

      if (responseText) {
        try {
          const parsed = JSON.parse(responseText);
          return res.json(parsed);
        } catch (parseErr) {
          console.warn("Error parsing suggestions JSON response:", parseErr);
        }
      }

      // If quota is exhausted or API is rate-limited, provide a graceful, meaningful fallback suggestions list
      const isQuotaError = 
        modelsToTry.length === 0 ||
        lastErr?.status === 429 ||
        lastErr?.status === "RESOURCE_EXHAUSTED" ||
        String(lastErr?.message || "").includes("429") || 
        String(lastErr?.message || "").includes("RESOURCE_EXHAUSTED") || 
        String(lastErr?.message || "").includes("quota");

      if (isQuotaError) {
        console.log("[Care Suggestions] Quota active; delivering mindful suggestions.");
        return res.json({
          suggestions: [
            "Take 3 slow, restorative breaths and loosen your shoulders",
            "Drink a warm glass of water or herbal tea mindfully",
            "Step outside or glance at natural light for 2 minutes"
          ]
        });
      }

      throw lastErr || new Error("Empty response from Gemini");
    } catch (error: any) {
      const isQuota = 
        error?.status === 429 || 
        error?.status === "RESOURCE_EXHAUSTED" || 
        String(error?.message || "").includes("429") || 
        String(error?.message || "").includes("quota");
      if (isQuota) {
        console.warn("[Care Suggestions] Quota limit handled gracefully.");
        return res.json({
          suggestions: [
            "Take 3 slow, restorative breaths and loosen your shoulders",
            "Drink a warm glass of water or herbal tea mindfully",
            "Step outside or glance at natural light for 2 minutes"
          ]
        });
      }

      const lowerErrMsg = String(error?.message || "").toLowerCase();
      const isTransient =
        error?.status === 503 ||
        error?.status === "UNAVAILABLE" ||
        lowerErrMsg.includes("503") ||
        lowerErrMsg.includes("unavailable") ||
        lowerErrMsg.includes("high demand") ||
        lowerErrMsg.includes("timed out");

      if (isTransient) {
        return res.status(503).json({ error: "AI service temporarily busy due to high demand. Please retry in a few seconds." });
      }

      console.log("[Care Suggestions] Service notice:", String(error?.message || error).slice(0, 160));
      let errMsg = error.message || "Failed to generate suggestions";
      if (errMsg.includes("API key not valid") || errMsg.includes("API_KEY_INVALID")) {
        errMsg = "API_KEY_INVALID: The Gemini API key configured on the server is invalid or has expired.";
      }
      return res.status(500).json({ error: errMsg });
    }
  });

  // Active-Recall Flashcard Deck Generator for Focus & Study Studio
  app.post("/api/generate-flashcards", async (req, res) => {
    const rawTopic = typeof req.body?.topic === "string" ? req.body.topic.trim().slice(0, 300) : "";
    const count = typeof req.body?.count === "number" ? req.body.count : 6;
    if (!rawTopic) {
      return res.status(400).json({ error: "Topic is required to generate flashcards" });
    }
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not set" });
    }
    try {
      const deck = await executeFlashcardsDeck(createGeminiClient(apiKey, true), rawTopic, count);
      return res.json(deck);
    } catch (err: any) {
      const msg = String(err?.message || err || "");
      console.log("[Flashcards API] Handled fallback notice:", msg.slice(0, 140));
      return res.status(500).json({ error: "Unable to generate flashcards right now" });
    }
  });

  // Heuristic Session Title Generator Fallback
  function generateHeuristicSessionTitle(messages: any[], currentTitle?: string): string {
    if (
      currentTitle &&
      currentTitle !== 'Conversation' &&
      currentTitle !== 'Mindful Dialogue' &&
      currentTitle !== 'New Conversation' &&
      !currentTitle.startsWith('[Uploaded') &&
      !currentTitle.startsWith('Analyze the attached')
    ) {
      return currentTitle;
    }

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return 'Mindful Dialogue';
    }

    const firstUser = messages.find((m: any) => m.role === 'user' && (m.text?.trim() || (m.attachments && m.attachments.length > 0)));
    if (!firstUser) {
      return 'Mindful Dialogue';
    }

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
    text = text.replace(/^(\/imagine|\/image|ni imagine|build image:|create image:)\s*/i, '');
    text = text.replace(
      /^(can you\s+(please\s+)?(help me\s+(with\s+)?|explain\s+|tell me\s+(about\s+)?|write\s+|build\s+|show me\s+)?|could you\s+(please\s+)?|please\s+(help me\s+|explain\s+|tell me\s+)?|i want to\s+(know\s+|understand\s+|learn\s+)?|i need (help\s+with\s+|to know\s+)?|how (do|can|to|would)\s+(i\s+)?|why (when|does|is|are|do)\s+|what (is|are|does|do)\s+|tell me\s+about\s+)/i,
      ''
    ).trim();

    if (/^(hi|hello|hey|good morning|good evening|greetings|yo)\b/i.test(text) && text.length < 25) {
      const subsequentUser = messages.filter((m: any) => m.role === 'user')[1];
      if (subsequentUser && subsequentUser.text?.trim()) {
        return generateHeuristicSessionTitle([subsequentUser]);
      }
      return 'Warm Welcome & Greeting';
    }

    if (!text) {
      return 'Mindful Dialogue';
    }

    const words = text.split(/\s+/).filter(Boolean).slice(0, 5);
    let candidate = words.join(' ').replace(/[?!,.:;~*#`-]+$/, '').trim();
    if (candidate.length > 36) candidate = candidate.slice(0, 34).trim() + '...';

    const formatted = candidate
      .split(' ')
      .map((word: string, idx: number) => {
        const lower = word.toLowerCase();
        if (idx > 0 && ['a', 'an', 'the', 'and', 'but', 'or', 'for', 'nor', 'on', 'at', 'to', 'from', 'by', 'of', 'in', 'with'].includes(lower)) {
          return lower;
        }
        return word.charAt(0).toUpperCase() + word.slice(1);
      })
      .join(' ');

    return formatted || 'Thoughtful Dialogue';
  }

  // Automated Chat Session Title Summarization Endpoint
  app.post("/api/summarize-session-title", async (req, res) => {
    const { messages, currentTitle } = req.body || {};
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Messages array required" });
    }

    const fallbackTitle = generateHeuristicSessionTitle(messages, currentTitle);
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.json({ title: fallbackTitle, source: 'heuristic' });
    }

    try {
      const ai = createGeminiClient(apiKey, true);

      // Filter and compact recent conversation turns (up to first 6 turns)
      const transcript = messages
        .slice(0, 6)
        .map((m: any) => {
          const role = m.role === 'user' ? 'User' : 'Inans';
          const text = (m.text || '').replace(/\[MOOD:[^\]]+\]/g, '').slice(0, 300).trim();
          const atts = m.attachments && m.attachments.length > 0 
            ? ` [Attached: ${m.attachments.map((a: any) => a.name).join(', ')}]` 
            : '';
          return `${role}: ${text}${atts}`;
        })
        .filter((line: string) => line.length > 6)
        .join('\n');

      if (!transcript.trim()) {
        return res.json({ title: fallbackTitle, source: 'heuristic' });
      }

      const prompt = `You are an expert conversation title generator. Analyze this conversation between a user and Inans and generate a short, meaningful, and specific title that captures the core topic or purpose of the dialogue.

CRITICAL RULES:
- Exactly 2 to 5 words (under 36 characters).
- Specific, descriptive, and human (e.g. "Debugging Document Uploads", "Neural Intelligence Vision", "Morning Reflection & Peace", "Quantum Physics Basics", "Python API Architecture").
- Never use generic titles like "Chat with Inans", "Help Request", "New Conversation", or "General Discussion".
- Do NOT use quotation marks, colons, hashtags, or trailing punctuation.
- Use clean Title Case.

Conversation:
${transcript}

Return ONLY a JSON object:
{
  "title": "Short Meaningful Title"
}`;

      const modelsToTry = getResilientModelChain(["gemini-3.5-flash-lite", "gemini-4-hydrogen"], apiKey);
      let generatedTitle = "";

      for (const modelName of modelsToTry) {
        let titleTimer: ReturnType<typeof setTimeout> | undefined;
        try {
          const cfg: any = { responseMimeType: "application/json" };
          if (modelName.startsWith("gemini-4-")) {
            cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
          } else {
            cfg.temperature = 0.4;
          }
          const response = await Promise.race([
            ai.models.generateContent({
              model: modelName,
              contents: prompt,
              config: cfg,
            }),
            new Promise<never>((_, rej) => {
              titleTimer = setTimeout(() => rej(new Error(`Title timeout on ${modelName}`)), 7500);
            })
          ]);

          if (response.text) {
            const parsed = JSON.parse(response.text.trim());
            if (parsed.title && typeof parsed.title === 'string') {
              let clean = parsed.title.trim().replace(/^["'`]|["'`]$/g, '').replace(/[.:;!~*#]+$/, '').trim();
              if (clean.length > 38) clean = clean.slice(0, 36).trim() + '...';
              if (clean.length >= 3 && !clean.toLowerCase().includes('conversation') && !clean.toLowerCase().includes('chat with')) {
                generatedTitle = clean;
                break;
              }
            }
          }
        } catch (err: any) {
          recordDailyQuotaIfApplicable(modelName, err, apiKey);
          const errMsg = String(err?.message || err || "").toLowerCase();
          const isQuota = 
            err?.status === "RESOURCE_EXHAUSTED" || 
            err?.status === 429 || 
            errMsg.includes("429") || 
            errMsg.includes("quota");
          if (isQuota) continue;
        } finally {
          if (titleTimer) clearTimeout(titleTimer);
        }
      }

      if (generatedTitle) {
        return res.json({ title: generatedTitle, source: 'ai' });
      }

      return res.json({ title: fallbackTitle, source: 'heuristic' });
    } catch (err: any) {
      console.log("[Summarize Title] Fallback engaged:", String(err?.message || err).replace(/\s+/g, " ").slice(0, 120));
      return res.json({ title: fallbackTitle, source: 'heuristic' });
    }
  });

  // Neural Semantic Embedding Endpoint (gemini-embedding-2, server-cached & bounded)
  app.post("/api/memory/embed", async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    if (!embedRateLimiter.allow(clientIp)) {
      return res.status(429).json({ error: "Too many embedding requests. Please try again shortly." });
    }

    const rawTexts = req.body?.texts;
    if (!Array.isArray(rawTexts) || rawTexts.length === 0 || rawTexts.length > 32) {
      return res.status(400).json({ error: "Provide between 1 and 32 text strings." });
    }

    const cleanTexts: string[] = [];
    for (const item of rawTexts) {
      if (typeof item !== "string") {
        return res.status(400).json({ error: "Every entry in texts must be a string." });
      }
      const trimmed = item.trim();
      if (!trimmed) {
        return res.status(400).json({ error: "Texts must not be empty." });
      }
      cleanTexts.push(trimmed.slice(0, 2000));
    }

    const allowedTaskTypes = new Set(["RETRIEVAL_QUERY", "RETRIEVAL_DOCUMENT", "SEMANTIC_SIMILARITY"]);
    const rawTaskType = typeof req.body?.taskType === "string" ? req.body.taskType.trim() : "";
    const taskType = allowedTaskTypes.has(rawTaskType) ? rawTaskType : "";

    const rawDims = Number(req.body?.outputDimensionality);
    const dims = Number.isInteger(rawDims) && rawDims >= 128 && rawDims <= 3072 ? rawDims : 512;

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.status(503).json({ error: "Embedding service unavailable." });
    }

    const results: Array<number[] | null> = new Array(cleanTexts.length).fill(null);
    const missing: Array<{ index: number; key: string; text: string }> = [];
    let cachedCount = 0;

    for (let i = 0; i < cleanTexts.length; i++) {
      const key = crypto
        .createHash("sha256")
        .update(`${embedOptionsSupported ? dims : "default"}\0${embedOptionsSupported ? taskType : ""}\0${cleanTexts[i]}`)
        .digest("base64url");
      const hit = serverEmbedCache.get(key);
      if (hit) {
        results[i] = hit;
        cachedCount++;
      } else {
        missing.push({ index: i, key, text: cleanTexts[i] });
      }
    }

    if (missing.length > 0) {
      const embedAi = getSharedGeminiClient(apiKey, false);
      const callEmbed = async (contents: string[] | string, useConfig: boolean) => {
        const config: Record<string, unknown> = {};
        if (useConfig) {
          config.outputDimensionality = dims;
          if (taskType) config.taskType = taskType;
        }
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
          return await Promise.race([
            embedAi.models.embedContent({
              model: BRAIN_MODELS.embedding,
              contents,
              ...(useConfig && Object.keys(config).length > 0 ? { config } : {}),
            }),
            new Promise<never>((_, rej) => {
              timer = setTimeout(() => rej(new Error("Embedding timeout")), 6000);
            }),
          ]);
        } finally {
          if (timer) clearTimeout(timer);
        }
      };

      try {
        let embedResp: any;
        try {
          embedResp = await callEmbed(missing.map((m) => m.text), embedOptionsSupported);
        } catch (firstErr: any) {
          const msg = String(firstErr?.message || firstErr || "").toLowerCase();
          if (embedOptionsSupported && (msg.includes("invalid") || msg.includes("400") || msg.includes("unsupported") || msg.includes("outputdimensionality") || msg.includes("tasktype"))) {
            embedOptionsSupported = false;
            embedResp = await callEmbed(missing.map((m) => m.text), false);
          } else {
            throw firstErr;
          }
        }

        const rawEmbeddings = Array.isArray(embedResp?.embeddings) ? embedResp.embeddings : [];
        if (rawEmbeddings.length === missing.length) {
          for (let i = 0; i < missing.length; i++) {
            const vals = rawEmbeddings[i]?.values;
            if (Array.isArray(vals) && vals.length > 0) {
              results[missing[i].index] = vals;
              putServerEmbedCache(missing[i].key, vals);
            }
          }
        } else {
          // Guard: if batch returns merged embedding, embed sequentially in small parallel chunks
          const chunkSize = 6;
          for (let start = 0; start < missing.length; start += chunkSize) {
            const slice = missing.slice(start, start + chunkSize);
            const settled = await Promise.allSettled(
              slice.map((item) => callEmbed(item.text, embedOptionsSupported))
            );
            for (let i = 0; i < slice.length; i++) {
              const s = settled[i];
              if (s.status === "fulfilled") {
                const vals = s.value?.embeddings?.[0]?.values;
                if (Array.isArray(vals) && vals.length > 0) {
                  results[slice[i].index] = vals;
                  putServerEmbedCache(slice[i].key, vals);
                }
              }
            }
          }
        }
      } catch (err: any) {
        recordDailyQuotaIfApplicable(BRAIN_MODELS.embedding, err, apiKey);
        const raw = String(err?.message || "");
        const isQuota = /429|quota|resource_exhausted/i.test(raw);
        return res.status(isQuota ? 429 : 503).json({
          error: isQuota ? "Embedding rate limit reached." : "Embedding service temporarily unavailable.",
        });
      }
    }

    if (results.some((r) => !Array.isArray(r) || r.length === 0)) {
      return res.status(502).json({ error: "Incomplete embedding response." });
    }

    return res.json({
      model: BRAIN_MODELS.embedding,
      embeddings: results,
      cachedCount,
    });
  });

  // Server-Side Audio Transcription Endpoint (gemini-3.5-transcribe on v1beta)
  app.post("/api/transcribe", async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    if (!transcribeRateLimiter.allow(clientIp)) {
      return res.status(429).json({ error: "Too many transcription requests. Please try again shortly." });
    }

    const safeMime = normalizeAudioMimeType(req.body?.mimeType);
    if (!safeMime) {
      return res.status(400).json({ error: "Unsupported or missing audio MIME type." });
    }

    const rawData = req.body?.data;
    if (typeof rawData !== "string" || !rawData.trim()) {
      return res.status(400).json({ error: "Audio base64 data is required." });
    }
    const stripped = rawData.includes(",") ? rawData.split(",")[1] : rawData;
    const cleanBase64 = stripped.replace(/\s+/g, "");
    if (!cleanBase64 || cleanBase64.length > 16_000_000 || !/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
      return res.status(400).json({ error: "Invalid or oversized audio payload (max ~12 MB)." });
    }

    const customPrompt = typeof req.body?.prompt === "string" && req.body.prompt.trim()
      ? req.body.prompt.trim().slice(0, 200)
      : "Transcribe this audio accurately.";

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.status(503).json({ error: "Transcription service unavailable." });
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const audioAi = getSharedGeminiClient(apiKey, true);
      const interaction = await Promise.race([
        audioAi.interactions.create({
          model: BRAIN_MODELS.transcribe,
          input: [
            { type: "audio", data: cleanBase64, mime_type: safeMime },
            { type: "text", text: customPrompt },
          ],
          store: false,
        }),
        new Promise<never>((_, rej) => {
          timer = setTimeout(() => rej(new Error("Transcription timeout")), 30_000);
        }),
      ]);
      const text = String((interaction as any)?.output_text || "").trim();
      return res.json({ text, model: BRAIN_MODELS.transcribe });
    } catch (err: any) {
      recordDailyQuotaIfApplicable(BRAIN_MODELS.transcribe, err, apiKey);
      const raw = String(err?.message || "");
      const isQuota = /429|quota|resource_exhausted/i.test(raw);
      return res.status(isQuota ? 429 : 502).json({
        error: isQuota ? "Transcription rate limit reached." : "Unable to transcribe audio right now.",
      });
    } finally {
      if (timer) clearTimeout(timer);
    }
  });

  // Tool REST Endpoints
  app.post("/api/tools/web-search", async (req, res) => {
    const { query } = req.body || {};
    if (!query || typeof query !== "string") return res.status(400).json({ error: "Search query required" });
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return res.status(500).json({ error: "GEMINI_API_KEY is not set" });
    try {
      const ai = createGeminiClient(apiKey);
      const result = await executeWebSearch(ai, query);
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err.message || "Web search failed" });
    }
  });

  app.post("/api/tools/social-search", async (req, res) => {
    const { query, platforms, focus } = req.body || {};
    if (!query || typeof query !== "string") return res.status(400).json({ error: "Social query required" });
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return res.status(500).json({ error: "GEMINI_API_KEY is not set" });
    try {
      const ai = createGeminiClient(apiKey, true);
      const result = await executeSocialSearch(ai, query, platforms, focus);
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err.message || "Social search failed" });
    }
  });

  app.post("/api/tools/code-execute", async (req, res) => {
    const { code, description } = req.body || {};
    if (!code || typeof code !== "string") return res.status(400).json({ error: "Code snippet required" });
    try {
      const result = await executeCodeAndData(code, description);
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Code execution failed" });
    }
  });

  // Upgraded Toolbox REST Endpoints (15-capability suite)
  app.get("/api/toolbox/catalog", (_req, res) => {
    return res.json({ tools: TOOLBOX_FUNCTION_CATALOG });
  });

  app.post("/api/tools/web-browse", async (req, res) => {
    const url = typeof req.body?.url === "string" ? req.body.url.trim() : "";
    if (!url) return res.status(400).json({ error: "URL is required" });
    try {
      const result = await browseWebPage(url);
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Web browser fetch failed" });
    }
  });

  app.post("/api/tools/python-execute", async (req, res) => {
    const code = typeof req.body?.code === "string" ? req.body.code : "";
    const description = typeof req.body?.description === "string" ? req.body.description : undefined;
    if (!code.trim()) return res.status(400).json({ error: "Python code is required" });
    try {
      const result = await executePythonCode(code, description);
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Python execution failed" });
    }
  });

  app.post("/api/tools/file-search", (req, res) => {
    try {
      const query = typeof req.body?.query === "string" ? req.body.query : "";
      const files: WorkspaceFileEntry[] = Array.isArray(req.body?.files) ? req.body.files : [];
      const maxResults = typeof req.body?.maxResults === "number" ? req.body.maxResults : 8;
      const result = searchWorkspaceFiles(files, query, maxResults);
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "File search failed" });
    }
  });

  app.post("/api/tools/file-read", (req, res) => {
    try {
      const rawTarget = req.body?.fileNameOrId ?? req.body?.fileId ?? req.body?.fileName ?? "";
      const fileNameOrId = typeof rawTarget === "string" ? rawTarget : String(rawTarget || "");
      const files: WorkspaceFileEntry[] = Array.isArray(req.body?.files) ? req.body.files : [];
      const startLine = typeof req.body?.startLine === "number" ? req.body.startLine : 1;
      const endLine = typeof req.body?.endLine === "number" ? req.body.endLine : 120;
      if (!fileNameOrId.trim()) return res.status(400).json({ error: "fileNameOrId is required" });
      const result = readWorkspaceFile(files, fileNameOrId, startLine, endLine);
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "File read failed" });
    }
  });

  app.post("/api/tools/plugin-invoke", async (req, res) => {
    const plugin = req.body?.plugin;
    const params = req.body?.params && typeof req.body.params === "object" ? req.body.params : undefined;
    if (!plugin || typeof plugin.endpointUrl !== "string") {
      return res.status(400).json({ error: "Valid plugin object with endpointUrl is required" });
    }
    try {
      const result = await invokePluginEndpoint(plugin, params);
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Plugin execution failed" });
    }
  });

  app.post("/api/tools/computer-use", async (req, res) => {
    const actionType = req.body?.actionType || "prepare_workflow";
    const title = String(req.body?.title || "Computer Use Action");
    const targetUrl = typeof req.body?.targetUrl === "string" ? req.body.targetUrl : undefined;
    const appPanel = typeof req.body?.appPanel === "string" ? req.body.appPanel : undefined;
    const goal = typeof req.body?.goal === "string" ? req.body.goal : undefined;
    const steps = Array.isArray(req.body?.steps) ? req.body.steps : undefined;
    try {
      const result = await executeComputerUseAction({ actionType, title, targetUrl, appPanel, goal, steps });
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Computer use action failed" });
    }
  });

  app.post("/api/tools/weather", async (req, res) => {
    const location = typeof req.body?.location === "string" ? req.body.location.trim() : "";
    if (!location) return res.status(400).json({ error: "location is required" });
    try {
      return res.json(await fetchLiveWeather(location));
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Weather lookup failed" });
    }
  });

  app.post("/api/tools/finance", async (req, res) => {
    const rawFrom =
      typeof req.body?.fromSymbol === "string" && req.body.fromSymbol.trim()
        ? req.body.fromSymbol.trim()
        : typeof req.body?.from === "string" && req.body.from.trim()
          ? req.body.from.trim()
          : typeof req.body?.symbol === "string" && req.body.symbol.trim()
            ? req.body.symbol.trim()
            : req.body?.queryType === "crypto"
              ? "BTC"
              : "USD";
    const upperFrom = rawFrom.toUpperCase();
    const KNOWN_CRYPTO = new Set(["BTC", "ETH", "SOL", "BNB", "XRP", "DOGE", "ADA", "AVAX", "MATIC", "DOT", "LINK", "LTC", "PEPE", "SHIB", "BITCOIN", "ETHEREUM", "SOLANA"]);
    const queryType = req.body?.queryType === "crypto" || (!req.body?.queryType && KNOWN_CRYPTO.has(upperFrom))
      ? "crypto"
      : "currency";
    const toSymbol =
      typeof req.body?.toSymbol === "string" && req.body.toSymbol.trim()
        ? req.body.toSymbol.trim()
        : typeof req.body?.to === "string" && req.body.to.trim()
          ? req.body.to.trim()
          : queryType === "crypto"
            ? "USD"
            : "EUR";
    const amount = typeof req.body?.amount === "number" ? req.body.amount : 1;
    try {
      return res.json(await fetchFinanceQuote({ queryType, fromSymbol: rawFrom, toSymbol, amount }));
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Finance quote failed" });
    }
  });

  app.post("/api/tools/world-clock", (req, res) => {
    try {
      const locations = Array.isArray(req.body?.locations) && req.body.locations.length > 0
        ? req.body.locations.map(String)
        : Array.isArray(req.body?.targetTimeZones) && req.body.targetTimeZones.length > 0
          ? req.body.targetTimeZones.map(String)
          : typeof req.body?.timezone === "string" && req.body.timezone.trim()
            ? [req.body.timezone.trim()]
            : typeof req.body?.location === "string" && req.body.location.trim()
              ? [req.body.location.trim()]
              : typeof req.body?.query === "string" && req.body.query.trim()
                ? [req.body.query.trim()]
                : ["UTC"];
      const sourceTime = typeof req.body?.sourceTime === "string" ? req.body.sourceTime : undefined;
      const sourceLocation = typeof req.body?.sourceLocation === "string" ? req.body.sourceLocation : undefined;
      return res.json(computeWorldClockAndTimezone({ locations, sourceTime, sourceLocation }));
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "World clock lookup failed" });
    }
  });

  app.post("/api/tools/calculate", (req, res) => {
    try {
      return res.json(calculateAndConvert(req.body || {}));
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Calculation failed" });
    }
  });

  app.post("/api/tools/academic-search", async (req, res) => {
    const query = typeof req.body?.query === "string" ? req.body.query.trim() : "";
    if (!query) return res.status(400).json({ error: "query is required" });
    try {
      return res.json(await searchAcademicPapers({
        query,
        maxResults: typeof req.body?.maxResults === "number" ? req.body.maxResults : 5,
        sortBy: req.body?.sortBy,
      }));
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Academic search failed" });
    }
  });

  app.post("/api/tools/knowledge", async (req, res) => {
    const rawMode = String(req.body?.mode || "").toLowerCase().trim();
    const mode = rawMode === "news_headlines" || rawMode === "headlines" ? "news_headlines" : "wikipedia";
    try {
      return res.json(await lookupWikipediaOrHeadlines({
        mode,
        query: typeof req.body?.query === "string" ? req.body.query : undefined,
        topic: typeof req.body?.topic === "string" ? req.body.topic as any : undefined,
        maxResults: typeof req.body?.maxResults === "number" ? req.body.maxResults : 6,
      }));
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Knowledge lookup failed" });
    }
  });

  app.post("/api/tools/code-grep", (req, res) => {
    try {
      const pattern = typeof req.body?.pattern === "string" ? req.body.pattern : "";
      const files: WorkspaceFileEntry[] = Array.isArray(req.body?.files) ? req.body.files : [];
      return res.json(grepWorkspaceFiles(files, pattern, {
        isRegex: Boolean(req.body?.isRegex),
        caseSensitive: Boolean(req.body?.caseSensitive),
        contextLines: typeof req.body?.contextLines === "number" ? req.body.contextLines : 1,
        fileFilter: typeof req.body?.fileFilter === "string" ? req.body.fileFilter : undefined,
        maxMatches: typeof req.body?.maxMatches === "number" ? req.body.maxMatches : 30,
      }));
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Code grep failed" });
    }
  });

  app.post("/api/tools/file-edit", (req, res) => {
    try {
      const files: WorkspaceFileEntry[] = Array.isArray(req.body?.files) ? req.body.files : [];
      const fileNameOrId = typeof req.body?.fileNameOrId === "string" ? req.body.fileNameOrId : "";
      if (!fileNameOrId.trim()) return res.status(400).json({ error: "fileNameOrId is required" });
      return res.json(editWorkspaceFile(files, {
        fileNameOrId,
        searchText: typeof req.body?.searchText === "string" ? req.body.searchText : undefined,
        replaceText: typeof req.body?.replaceText === "string" ? req.body.replaceText : undefined,
        replaceAll: Boolean(req.body?.replaceAll),
        startLine: typeof req.body?.startLine === "number" ? req.body.startLine : undefined,
        endLine: typeof req.body?.endLine === "number" ? req.body.endLine : undefined,
        newContentForLines: typeof req.body?.newContentForLines === "string" ? req.body.newContentForLines : undefined,
      }));
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "File edit failed" });
    }
  });

  app.post("/api/tools/data-transform", (req, res) => {
    try {
      const rawData = typeof req.body?.rawData === "string" ? req.body.rawData : "";
      if (!rawData.trim()) return res.status(400).json({ error: "rawData is required" });
      return res.json(transformStructuredData({
        rawData,
        inputFormat: req.body?.inputFormat,
        outputFormat: req.body?.outputFormat,
        regexExtract: typeof req.body?.regexExtract === "string" ? req.body.regexExtract : undefined,
      }));
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Data transform failed" });
    }
  });

  app.post("/api/tools/link-verify", async (req, res) => {
    try {
      const urls = Array.isArray(req.body?.urls)
        ? req.body.urls.map(String)
        : (typeof req.body?.url === "string" ? [req.body.url] : []);
      if (urls.length === 0) return res.status(400).json({ error: "urls array is required" });
      return res.json(await verifyWebLinks(urls));
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Link verification failed" });
    }
  });

  const extractBearerToken = (req: express.Request): string | undefined => {
    const authHeader = req.headers.authorization;
    if (typeof authHeader === "string" && authHeader.toLowerCase().startsWith("bearer ")) {
      const token = authHeader.slice(7).trim();
      return token || undefined;
    }
    return undefined;
  };

  app.post("/api/workspace/gmail", async (req, res) => {
    try {
      const token = extractBearerToken(req);
      const action = String(req.body?.action || "list").toLowerCase();
      if (action === "send") {
        return res.json({
          action: "send",
          requiresConfirmation: true,
          authMessage: "Sending email must be explicitly confirmed by the user in the browser UI.",
        });
      }
      const readAction: "list" | "search" | "read" =
        action === "read" ? "read" : action === "search" ? "search" : "list";
      const result = await executeGmailReadServer(token, readAction, {
        query: req.body?.query,
        messageId: req.body?.messageId,
        maxResults: req.body?.maxResults,
      });
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Gmail request failed" });
    }
  });

  app.post("/api/workspace/calendar", async (req, res) => {
    try {
      const token = extractBearerToken(req);
      const action = String(req.body?.action || "list").toLowerCase();
      if (action === "create" || action === "delete") {
        return res.json({
          action,
          requiresConfirmation: true,
          authMessage: "Calendar event changes require explicit user confirmation in the browser UI.",
        });
      }
      const readAction: "list" | "search" = action === "search" ? "search" : "list";
      const result = await executeCalendarReadServer(token, readAction, {
        query: req.body?.query,
        maxResults: req.body?.maxResults,
        timeMin: req.body?.timeMin,
      });
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Calendar request failed" });
    }
  });

  app.post("/api/workspace/contacts", async (req, res) => {
    try {
      const token = extractBearerToken(req);
      const action = String(req.body?.action || "list").toLowerCase();
      if (action === "create") {
        return res.json({
          action: "create",
          requiresConfirmation: true,
          authMessage: "Creating a Google Contact requires explicit user confirmation in the browser UI.",
        });
      }
      const readAction: "list" | "search" = action === "search" ? "search" : "list";
      const result = await executeContactsReadServer(token, readAction, {
        query: req.body?.query,
        maxResults: req.body?.maxResults,
      });
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Contacts request failed" });
    }
  });

  app.post("/api/workspace/drive", async (req, res) => {
    try {
      const token = extractBearerToken(req);
      const result = await executeDriveListServer(token, {
        query: typeof req.body?.query === "string" ? req.body.query : undefined,
        mimeType: typeof req.body?.mimeType === "string" ? req.body.mimeType : undefined,
        maxResults: typeof req.body?.maxResults === "number" ? req.body.maxResults : undefined,
      });
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Google Drive request failed" });
    }
  });

  app.post("/api/workspace/docs", async (req, res) => {
    try {
      const token = extractBearerToken(req);
      const result = await executeDocReadServer(token, String(req.body?.documentId || ""));
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Google Docs request failed" });
    }
  });

  app.post("/api/workspace/sheets", async (req, res) => {
    try {
      const token = extractBearerToken(req);
      const result = await executeSheetReadServer(
        token,
        String(req.body?.spreadsheetId || ""),
        typeof req.body?.range === "string" ? req.body.range : undefined
      );
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Google Sheets request failed" });
    }
  });

  app.post("/api/workspace/slides", async (req, res) => {
    try {
      const token = extractBearerToken(req);
      const result = await executeSlidesReadServer(token, String(req.body?.presentationId || ""));
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Google Slides request failed" });
    }
  });

  app.post("/api/workspace/tasks", async (req, res) => {
    try {
      const token = extractBearerToken(req);
      const action = String(req.body?.action || "list").toLowerCase();
      if (action === "create" || action === "update" || action === "complete" || action === "delete") {
        return res.json({
          action,
          requiresConfirmation: true,
          authMessage: "Google Tasks changes require explicit user confirmation in the browser UI.",
        });
      }
      const result = await executeTasksReadServer(token, {
        taskListId: typeof req.body?.taskListId === "string" ? req.body.taskListId : undefined,
        showCompleted: Boolean(req.body?.showCompleted),
      });
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Google Tasks request failed" });
    }
  });

  app.post("/api/workspace/forms", async (req, res) => {
    try {
      const token = extractBearerToken(req);
      const result = await executeFormReadServer(token, String(req.body?.formId || ""));
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Google Forms request failed" });
    }
  });

  app.post("/api/workspace/meet", async (req, res) => {
    try {
      const token = extractBearerToken(req);
      const action = String(req.body?.action || "lookup").toLowerCase();
      if (action === "create") {
        return res.json({
          action,
          requiresConfirmation: true,
          authMessage: "Creating a Google Meet space requires explicit user confirmation in the browser UI.",
        });
      }
      const result = await executeMeetLookupServer(token, String(req.body?.meetingCode || req.body?.spaceName || ""));
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Google Meet request failed" });
    }
  });

  app.post("/api/workspace/classroom", async (req, res) => {
    try {
      const token = extractBearerToken(req);
      const result = await executeClassroomReadServer(token, {
        courseId: typeof req.body?.courseId === "string" ? req.body.courseId : undefined,
      });
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Google Classroom request failed" });
    }
  });

  // High-speed in-memory + disk-backed image cache for instantaneous verified same-origin raster delivery
  const imageMemoryCache = new Map<string, { buffer: Buffer; contentType: string }>();
  const GENERATED_IMAGES_DIR = "/tmp/inans-generated-images";
  try {
    fs.mkdirSync(GENERATED_IMAGES_DIR, { recursive: true });
  } catch {}

  let hordeModelsCache: { fetchedAt: number; models: { name: string; count: number; eta: number; performance: number }[] } = {
    fetchedAt: 0,
    models: []
  };

  const ALLOWED_RASTER_MIMES = new Set([
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
    "image/gif",
    "image/avif"
  ]);
  const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
  const RESOLVED_IMAGES_DIR = path.resolve(GENERATED_IMAGES_DIR);

  function normalizeRasterMime(raw: string | null | undefined, fallback = "image/png"): string {
    const base = String(raw || "").split(";")[0].trim().toLowerCase();
    return ALLOWED_RASTER_MIMES.has(base) ? (base === "image/jpg" ? "image/jpeg" : base) : fallback;
  }

  function sanitizeImageId(rawId: string): string {
    return String(rawId || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 128);
  }

  function resolveImageDiskPath(safeId: string, ext: ".bin" | ".json"): string | null {
    if (!safeId) return null;
    const candidate = path.resolve(RESOLVED_IMAGES_DIR, `${safeId}${ext}`);
    if (!candidate.startsWith(RESOLVED_IMAGES_DIR + path.sep)) return null;
    return candidate;
  }

  function cacheGeneratedBuffer(buffer: Buffer, contentType: string): string {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const resolvedType = normalizeRasterMime(contentType, "image/webp");
    if (imageMemoryCache.size >= 80) {
      const oldestKey = imageMemoryCache.keys().next().value;
      if (oldestKey) imageMemoryCache.delete(oldestKey);
    }
    imageMemoryCache.set(`gen:${id}`, { buffer, contentType: resolvedType });

    // Persist to /tmp disk so reloads/server restarts still serve previously generated chat images
    try {
      const safeId = sanitizeImageId(id);
      const binPath = resolveImageDiskPath(safeId, ".bin");
      const metaPath = resolveImageDiskPath(safeId, ".json");
      if (binPath && metaPath) {
        fs.writeFileSync(binPath, buffer);
        fs.writeFileSync(
          metaPath,
          JSON.stringify({ contentType: resolvedType, createdAt: Date.now() })
        );
      }
    } catch (diskErr) {
      console.warn("[Image Cache] Disk persistence skipped:", diskErr);
    }

    return `/api/generated-image/${id}`;
  }

  async function downloadSafeRasterImage(
    rawUrl: string,
    timeoutMs = 24000
  ): Promise<{ buffer: Buffer; contentType: string } | null> {
    if (!rawUrl || rawUrl.length > 2048 || !/^https?:\/\//i.test(rawUrl)) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      let currentUrl = await validatePublicHttpUrl(rawUrl);
      let fetchRes: Response | null = null;
      for (let hops = 0; hops < 4; hops++) {
        fetchRes = await fetch(currentUrl.toString(), {
          signal: controller.signal,
          redirect: "manual",
          headers: {
            "User-Agent": "InansChat/1.0 (https://inans.app; inansdaniel@gmail.com)",
            "Accept": "image/avif,image/webp,image/png,image/jpeg,image/gif,*/*;q=0.5"
          }
        });
        if (fetchRes.status >= 300 && fetchRes.status < 400) {
          const loc = fetchRes.headers.get("location");
          if (!loc) return null;
          const nextUrl = new URL(loc, currentUrl).toString();
          currentUrl = await validatePublicHttpUrl(nextUrl);
          continue;
        }
        break;
      }
      if (!fetchRes || !fetchRes.ok) {
        if (fetchRes) console.warn(`[Image Fetch] Upstream HTTP ${fetchRes.status}`);
        return null;
      }
      const rawMime = String(fetchRes.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      if (!ALLOWED_RASTER_MIMES.has(rawMime)) {
        console.warn(`[Image Fetch] Disallowed contentType "${rawMime}"`);
        return null;
      }
      const contentType = rawMime === "image/jpg" ? "image/jpeg" : rawMime;
      const declaredLen = Number(fetchRes.headers.get("content-length") || 0);
      if (declaredLen > MAX_IMAGE_BYTES) {
        console.warn(`[Image Fetch] Image exceeds max size (${declaredLen} bytes)`);
        return null;
      }
      const chunks: Buffer[] = [];
      let total = 0;
      if (fetchRes.body) {
        const reader = fetchRes.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            total += value.byteLength;
            if (total > MAX_IMAGE_BYTES) {
              await reader.cancel().catch(() => {});
              console.warn("[Image Fetch] Stream exceeded max image size");
              return null;
            }
            chunks.push(Buffer.from(value));
          }
        }
      }
      const buffer = Buffer.concat(chunks, total);
      if (buffer.length < 1500) {
        console.warn(`[Image Fetch] Image buffer suspiciously small (${buffer.length} bytes)`);
        return null;
      }
      return { buffer, contentType };
    } catch (err: any) {
      console.warn("[Image Fetch] Failed:", err?.message || err);
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchAndCacheImage(url: string, timeoutMs = 24000): Promise<boolean> {
    if (!url || !/^https?:\/\//i.test(url)) return false;
    if (imageMemoryCache.has(url)) return true;
    const downloaded = await downloadSafeRasterImage(url, timeoutMs);
    if (!downloaded) return false;
    if (imageMemoryCache.size >= 80) {
      const oldestKey = imageMemoryCache.keys().next().value;
      if (oldestKey) imageMemoryCache.delete(oldestKey);
    }
    imageMemoryCache.set(url, downloaded);
    return true;
  }

  type VisualModelCategory = 'photoreal' | 'anime' | 'pixel' | 'stylized';

  function detectVisualModelCategory(lowerPrompt: string): VisualModelCategory {
    if (/\b(pixel art|8-bit|16-bit|sprite)\b/i.test(lowerPrompt)) return 'pixel';
    if (/\b(anime|manga|chibi|cel shaded|flat vector)\b/i.test(lowerPrompt)) return 'anime';
    if (/\b(cartoon|comic|watercolor|oil painting|digital art|illustration|sketch|pencil|3d|pixar|logo|poster|flyer|banner|sticker|emblem|concept art)\b/i.test(lowerPrompt)) return 'stylized';
    return 'photoreal';
  }

  async function getVettedHordeModels(category: VisualModelCategory): Promise<{ topFast: string[]; allVetted: string[]; minOnlineEta: number }> {
    const now = Date.now();
    if (now - hordeModelsCache.fetchedAt > 120000 || hordeModelsCache.models.length === 0) {
      try {
        const res = await fetch("https://aihorde.net/api/v2/status/models?type=image", {
          signal: AbortSignal.timeout(4500),
          headers: { "Client-Agent": "inans-ni-chat:1.0:inansdaniel" }
        });
        if (res.ok) {
          const list = await res.json();
          if (Array.isArray(list)) {
            hordeModelsCache = {
              fetchedAt: now,
              models: list.map((m: any) => ({
                name: String(m.name || ""),
                count: Number(m.count || 0),
                eta: Number(m.eta ?? 999),
                performance: Number(m.performance || 0)
              }))
            };
          }
        }
      } catch {
        // Ignore transient model status error and rely on vetted fallback list
      }
    }

    const pools: Record<VisualModelCategory, string[]> = {
      photoreal: [
        "Photon",
        "Realistic Vision",
        "AbsoluteReality",
        "ICBINP - I Can't Believe It's Not Photography",
        "Dreamshaper",
        "Deliberate",
        "Deliberate 3.0",
        "AlbedoBase XL 3.1",
        "Juggernaut XL",
        "AlbedoBase XL (SDXL)"
      ],
      stylized: [
        "Dreamshaper",
        "Rev Animated",
        "Deliberate",
        "Deliberate 3.0",
        "AlbedoBase XL 3.1",
        "Juggernaut XL",
        "Nova Flat XL"
      ],
      anime: [
        "Nova Anime XL",
        "Animagine XL",
        "Nova Flat XL",
        "Counterfeit",
        "MeinaMix",
        "Rev Animated",
        "Abyss OrangeMix"
      ],
      pixel: [
        "AIO Pixel Art",
        "Deliberate 3.0",
        "AlbedoBase XL 3.1"
      ]
    };

    const vetted = pools[category];
    if (hordeModelsCache.models.length === 0) {
      return { topFast: vetted.slice(0, 5), allVetted: vetted, minOnlineEta: 999 };
    }

    const statsByName = new Map<string, { count: number; eta: number }>();
    for (const m of hordeModelsCache.models) {
      statsByName.set(m.name, { count: m.count, eta: m.eta });
    }

    const onlineVetted = vetted
      .filter((t) => (statsByName.get(t)?.count || 0) >= 1)
      .sort((a, b) => (statsByName.get(a)?.eta ?? 999) - (statsByName.get(b)?.eta ?? 999));

    const fastOnline = onlineVetted.filter((t) => {
      const st = statsByName.get(t);
      return Boolean(st && st.count >= 2 && st.eta <= 60);
    });

    const minOnlineEta = onlineVetted.length > 0
      ? Math.min(...onlineVetted.map((t) => statsByName.get(t)?.eta ?? 999))
      : 999;

    const effectiveVetted = onlineVetted.length > 0 ? onlineVetted : vetted;
    return {
      topFast: fastOnline.length > 0 ? fastOnline.slice(0, 5) : effectiveVetted.slice(0, 5),
      allVetted: effectiveVetted,
      minOnlineEta
    };
  }

  async function submitAndPollHordeJob(
    payload: any,
    maxPollMs = 7500
  ): Promise<{ buffer?: Buffer; contentType?: string; modelUsed?: string; queueBusy?: boolean; waitSeconds?: number } | null> {
    const hordeKey = process.env.AI_HORDE_API_KEY?.trim() || "0000000000";
    const headers = {
      "Content-Type": "application/json",
      "apikey": hordeKey,
      "Client-Agent": "inans-ni-chat:1.0:inansdaniel"
    };

    const submitRes = await fetch("https://aihorde.net/api/v2/generate/async", {
      method: "POST",
      headers,
      signal: AbortSignal.timeout(5500),
      body: JSON.stringify(payload)
    });

    if (!submitRes.ok) {
      const errTxt = await submitRes.text().catch(() => "");
      console.warn(`[Raster Image] AI Horde submit ${submitRes.status}:`, errTxt.slice(0, 200));
      return null;
    }

    const subData = await submitRes.json() as { id?: string };
    const jobId = subData?.id;
    if (!jobId) return null;

    const deadline = Date.now() + maxPollMs;
    let pollCount = 0;

    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 1100));
      pollCount++;
      try {
        const chkRes = await fetch(`https://aihorde.net/api/v2/generate/check/${jobId}`, {
          signal: AbortSignal.timeout(4500),
          headers: { "Client-Agent": "inans-ni-chat:1.0:inansdaniel" }
        });
        if (!chkRes.ok) continue;
        const chk = await chkRes.json() as any;

        if (chk.faulted || chk.is_possible === false) {
          console.warn(`[Raster Image] Job ${jobId} unavailable or faulted; cancelling.`);
          fetch(`https://aihorde.net/api/v2/generate/status/${jobId}`, { method: "DELETE", headers }).catch(() => {});
          return null;
        }
        // Fast anti-stall guard: bail in <3s whenever community worker queue is backed up so Inans switches tools immediately
        const qPos = Number(chk.queue_position || 0);
        const waitSec = Number(chk.wait_time || 0);
        if (pollCount >= 2 && (qPos > 12 || waitSec > 20)) {
          console.warn(`[Raster Image] AI Horde queue busy (pos=${qPos}, wait=${waitSec}s); switching tools early.`);
          fetch(`https://aihorde.net/api/v2/generate/status/${jobId}`, { method: "DELETE", headers }).catch(() => {});
          return { queueBusy: true, waitSeconds: waitSec };
        }
        if (chk.done) {
          break;
        }
      } catch {
        // Keep polling on transient timeout
      }
    }

    try {
      const statusRes = await fetch(`https://aihorde.net/api/v2/generate/status/${jobId}`, {
        signal: AbortSignal.timeout(7000),
        headers: { "Client-Agent": "inans-ni-chat:1.0:inansdaniel" }
      });
      if (!statusRes.ok) return null;
      const statusJson = await statusRes.json() as any;
      const gen = statusJson?.generations?.[0];
      const imgRef: string | undefined = gen?.img;
      const modelUsed = String(gen?.model || "AI Raster Diffusion");
      if (!imgRef) return null;

      if (imgRef.startsWith("http")) {
        const downloaded = await downloadSafeRasterImage(imgRef, 10000);
        if (!downloaded) return null;
        return { buffer: downloaded.buffer, contentType: downloaded.contentType, modelUsed };
      }

      const rawB64 = imgRef.includes(",") ? imgRef.split(",")[1] : imgRef;
      const buffer = Buffer.from(rawB64, "base64");
      if (buffer.length < 1500) return null;
      return { buffer, contentType: "image/webp", modelUsed };
    } catch (e: any) {
      console.warn("[Raster Image] Failed retrieving final generated image:", e?.message || e);
      return null;
    }
  }

  interface SourceImagePayload {
    data: string;
    mimeType: string;
  }

  function resolveCachedSourceImage(imageUrlOrProxy?: string): SourceImagePayload | undefined {
    const raw = String(imageUrlOrProxy || "").trim();
    if (!raw) return undefined;
    try {
      if (raw.startsWith("data:image/")) {
        const commaIdx = raw.indexOf(",");
        if (commaIdx > 0) {
          const meta = raw.slice(5, commaIdx);
          const mimeType = meta.split(";")[0] || "image/png";
          const data = raw.slice(commaIdx + 1);
          if (data) return { data, mimeType };
        }
      }
      const genMatch = raw.match(/\/api\/generated-image\/([a-zA-Z0-9._-]+)/);
      if (genMatch) {
        const id = sanitizeImageId(genMatch[1]);
        const cached = imageMemoryCache.get(`gen:${id}`);
        if (cached) {
          return { data: cached.buffer.toString("base64"), mimeType: cached.contentType || "image/png" };
        }
        const binPath = path.join(GENERATED_IMAGES_DIR, `${id}.bin`);
        const metaPath = path.join(GENERATED_IMAGES_DIR, `${id}.json`);
        if (fs.existsSync(binPath)) {
          const buf = fs.readFileSync(binPath);
          let mimeType = "image/png";
          if (fs.existsSync(metaPath)) {
            try {
              const parsed = JSON.parse(fs.readFileSync(metaPath, "utf8"));
              if (parsed?.contentType) mimeType = parsed.contentType;
            } catch {}
          }
          return { data: buf.toString("base64"), mimeType };
        }
      }
      const proxyMatch = raw.match(/[?&]url=([^&]+)/);
      if (proxyMatch) {
        const origUrl = decodeURIComponent(proxyMatch[1]);
        const cached = imageMemoryCache.get(origUrl);
        if (cached) {
          return { data: cached.buffer.toString("base64"), mimeType: cached.contentType || "image/jpeg" };
        }
      }
    } catch {}
    return undefined;
  }

  type ImageGenFailureReason = 'quota_billing_required' | 'queue_busy' | 'unavailable';

  interface ImageGenDetailedResult {
    imageUrl: string | null;
    provider?: string;
    failureReason?: ImageGenFailureReason;
    waitSeconds?: number;
  }

  // Active Server-Side Raster Image Generator: Gemini Native Image (Parts 8-10) + Fast AI Horde Diffusion Fallback
  async function generateAiImageDetailed(
    prompt: string,
    aspectRatio?: string,
    sourceImage?: SourceImagePayload
  ): Promise<ImageGenDetailedResult> {
    const cleanPrompt = prompt
      .replace(/[\r\n]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleanPrompt) return { imageUrl: null, failureReason: 'unavailable' };

    const validAspect = ["1:1", "16:9", "9:16", "4:3", "3:4"].includes(String(aspectRatio || ""))
      ? String(aspectRatio)
      : "1:1";

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    let geminiQuotaBlocked = false;

    // 1. Primary Engine: Gemini Native Image Generation & Editing (v1beta)
    if (apiKey) {
      const needsProVisual = /\b(2k|4k|transparent|vector|logo|poster|flyer|banner|book cover|magazine|billboard|id card|business card|packaging|infographic|inpaint|outpaint|background removal|remove background|retouch|upscale)\b/i.test(cleanPrompt) || Boolean(sourceImage);
      const preferredImageModels = needsProVisual
        ? ["gemini-nano-banana-3", "gemini-3.1-flash-lite-image"]
        : ["gemini-3.1-flash-lite-image", "gemini-nano-banana-3"];
      const activeImageModels = getResilientModelChain(preferredImageModels, apiKey);

      if (activeImageModels.length === 0) {
        geminiQuotaBlocked = true;
      } else {
        const aiBeta = createGeminiClient(apiKey, true);
        const contentsPayload: any = sourceImage
          ? [{
              role: "user",
              parts: [
                { inlineData: { data: sourceImage.data, mimeType: sourceImage.mimeType } },
                { text: cleanPrompt }
              ]
            }]
          : cleanPrompt;

        for (const imgModel of activeImageModels) {
          let timer: ReturnType<typeof setTimeout> | undefined;
          try {
            const genRes = await Promise.race([
              aiBeta.models.generateContent({
                model: imgModel,
                contents: contentsPayload,
                config: {
                  responseModalities: ["TEXT", "IMAGE"],
                  imageConfig: { aspectRatio: validAspect }
                }
              }),
              new Promise<never>((_, rej) => {
                timer = setTimeout(() => rej(new Error(`Gemini image timeout on ${imgModel}`)), 8500);
              })
            ]);

            const parts = genRes?.candidates?.[0]?.content?.parts || [];
            for (const part of parts as any[]) {
              if (part?.thought) continue;
              if (part?.inlineData?.data) {
                const buf = Buffer.from(String(part.inlineData.data), "base64");
                if (buf.length >= 1000) {
                  const cachedUrl = cacheGeneratedBuffer(buf, String(part.inlineData.mimeType || "image/png"));
                  return { imageUrl: cachedUrl, provider: imgModel };
                }
              }
            }
          } catch (gErr: any) {
            recordDailyQuotaIfApplicable(imgModel, gErr, apiKey);
            const rawMsg = String(gErr?.message || gErr || "");
            if (/429|resource_exhausted|quota|billing|limit:\s*0/i.test(rawMsg)) {
              geminiQuotaBlocked = true;
              console.log(`[Raster Image] ${imgModel} quota/billing required.`);
            } else {
              console.warn(`[Raster Image] ${imgModel} notice:`, rawMsg.slice(0, 140));
            }
          } finally {
            if (timer) clearTimeout(timer);
          }
        }
      }
    }

    // Cannot run AI Horde text-to-image for explicit image-to-image source edits
    if (sourceImage) {
      return {
        imageUrl: null,
        failureReason: geminiQuotaBlocked ? 'quota_billing_required' : 'unavailable'
      };
    }

    // 2. Fallback Engine: Fast Community Diffusion (AI Horde) with immediate queue bailout
    let width = 512;
    let height = 512;
    if (validAspect === "16:9") { width = 640; height = 384; }
    else if (validAspect === "9:16") { width = 384; height = 640; }
    else if (validAspect === "4:3") { width = 640; height = 448; }
    else if (validAspect === "3:4") { width = 448; height = 640; }

    const lower = cleanPrompt.toLowerCase();
    const category = detectVisualModelCategory(lower);
    const hasExplicitStyle = /\b(photorealistic|hyperrealistic|photograph|photo|dslr|8k|anime|cartoon|manga|watercolor|oil painting|sketch|pencil|pixel art|3d|pixar|cyberpunk|vector|logo|minimalist|comic|abstract|surreal|illustration|digital art|concept art|cinematic|vintage|retro|line art|portrait|poster|flyer|banner)\b/i.test(cleanPrompt);

    const positivePrompt = hasExplicitStyle
      ? `${cleanPrompt}, sharp focus, accurate details`
      : `${cleanPrompt}, realistic natural lighting, sharp focus, authentic accurate details`;
    const negativePrompt = "blurry, deformed, bad anatomy, extra limbs, distorted, watermark, wrong object, low quality, cropped, nsfw";
    const fullHordePrompt = `${positivePrompt.slice(0, 440)} ### ${negativePrompt}`;

    const { topFast, allVetted, minOnlineEta } = await getVettedHordeModels(category);
    if (hordeModelsCache.models.length > 0 && minOnlineEta > 90) {
      console.log(`[Raster Image] Horde ETA ${minOnlineEta}s too high; skipping queue to switch tools immediately.`);
      return {
        imageUrl: null,
        failureReason: geminiQuotaBlocked ? 'quota_billing_required' : 'queue_busy',
        waitSeconds: minOnlineEta
      };
    }

    const basePayload = {
      prompt: fullHordePrompt,
      params: {
        width,
        height,
        steps: 22,
        cfg_scale: 7.5,
        sampler_name: "k_euler_a",
        n: 1
      },
      nsfw: false,
      censor_nsfw: true,
      r2: true
    };

    const chosenModels = topFast.length > 0 ? topFast : allVetted.slice(0, 6);
    const hordeRes = await submitAndPollHordeJob({ ...basePayload, models: chosenModels }, 7500);
    if (hordeRes?.buffer) {
      return {
        imageUrl: cacheGeneratedBuffer(hordeRes.buffer, hordeRes.contentType || "image/webp"),
        provider: hordeRes.modelUsed || "AI Horde Diffusion"
      };
    }

    return {
      imageUrl: null,
      failureReason: geminiQuotaBlocked
        ? 'quota_billing_required'
        : hordeRes?.queueBusy
          ? 'queue_busy'
          : 'unavailable',
      waitSeconds: hordeRes?.waitSeconds
    };
  }

  async function generateAiImage(prompt: string, aspectRatio?: string): Promise<string | null> {
    const res = await generateAiImageDetailed(prompt, aspectRatio);
    return res.imageUrl;
  }

  // Inans Visual Imagination & Art Direction Engine (universal raster image synthesis)
  interface VisualFeedbackInput {
    imageUrl?: string;
    sourceImageUrl?: string;
    originalSubject?: string;
    regions?: Array<{
      xPct: number;
      yPct: number;
      zone: string;
      radiusPct?: number;
      selectionMode?: 'point' | 'freehand';
      strokePoints?: Array<{ xPct: number; yPct: number }>;
      boundsPct?: {
        minX: number;
        minY: number;
        maxX: number;
        maxY: number;
        widthPct: number;
        heightPct: number;
      };
      issueType?: string;
      note?: string;
    }>;
    overallCorrection?: string;
  }

  interface ImagineParams {
    userPrompt: string;
    archetype?: string;
    customName?: string;
    customMotto?: string;
    aspectRatio?: string;
    additionalDetails?: string;
    visualFeedback?: VisualFeedbackInput;
    sourceImage?: SourceImagePayload;
  }

  interface ImagineResult {
    title: string;
    concept: string;
    composedPrompt: string;
    imageUrl: string | null;
    archetype: string;
    failureReason?: ImageGenFailureReason;
    waitSeconds?: number;
  }

  async function imagineAndComposeArtwork(params: ImagineParams): Promise<ImagineResult | null> {
    const rawPrompt = (params.userPrompt || '').trim();
    const aspectRatio = params.aspectRatio || '1:1';
    const vf = params.visualFeedback;
    const vfRegions = Array.isArray(vf?.regions) ? vf.regions : [];
    const vfSubject = (vf?.originalSubject || rawPrompt || '').trim();
    const resolvedSourceImage =
      params.sourceImage ||
      resolveCachedSourceImage(vf?.sourceImageUrl || vf?.imageUrl);

    const vfDirectives = vfRegions.map((r, idx) => {
      const fixDetail = [r.issueType, r.note].filter(Boolean).join(' - ') || 'correct this element to match user intent';
      const shapeDesc = r.selectionMode === 'freehand' && r.boundsPct
        ? `circled free-hand area spanning ${Math.round(r.boundsPct.minX)}%-${Math.round(r.boundsPct.maxX)}% horizontally and ${Math.round(r.boundsPct.minY)}%-${Math.round(r.boundsPct.maxY)}% vertically (${Math.round(r.boundsPct.widthPct)}%x${Math.round(r.boundsPct.heightPct)}% of frame)`
        : `point marker centered at ${r.xPct}%, ${r.yPct}%`;
      return `Region ${idx + 1} (${r.zone}, ${shapeDesc}): ${fixDetail}`;
    });
    const vfOverall = (vf?.overallCorrection || '').trim();

    let title = vfSubject ? vfSubject.slice(0, 56) : (rawPrompt ? rawPrompt.slice(0, 56) : "Visual Creation");
    let concept = vfRegions.length > 0 || vfOverall
      ? `Regenerated with visual feedback applied to ${vfRegions.length > 0 ? `${vfRegions.length} highlighted region${vfRegions.length === 1 ? '' : 's'}` : 'overall composition'}.`
      : "Rendered directly in chat as a raster image ready to save as PNG or JPG.";

    let composedPrompt = rawPrompt;
    if (vf && (vfDirectives.length > 0 || vfOverall)) {
      const conciseParts = vfRegions.map((r) => {
        const detail = r.note || r.issueType || 'fix inaccurate detail';
        const areaHint = r.selectionMode === 'freehand' && r.boundsPct
          ? `the circled ${r.zone} area (${Math.round(r.boundsPct.widthPct)}%x${Math.round(r.boundsPct.heightPct)}%)`
          : `the ${r.zone} region`;
        return `in ${areaHint}: ${detail}`;
      });
      if (vfOverall) conciseParts.push(vfOverall);
      composedPrompt = `${vfSubject || rawPrompt}, accurately corrected so ${conciseParts.join(', ')}`.slice(0, 380);
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (apiKey && (rawPrompt || params.additionalDetails || vf)) {
      try {
        const aiGen = createGeminiClient(apiKey, true);
        const visualFeedbackBlock = vf
          ? `Visual Feedback Region Corrections (MUST keep original subject "${vfSubject || rawPrompt}" intact while explicitly repairing every highlighted area):
${vfDirectives.length > 0 ? vfDirectives.join('\n') : 'General refinement requested.'}
${vfOverall ? `Overall Fix Note: ${vfOverall}` : ''}`
          : '';

        const creativePrompt = `You are a precision visual prompt translator uniting Image Generation (Part 8), Photo Processing (Part 9), and Graphic Design & Branding (Part 10). Your #1 job is EXACT SUBJECT FIDELITY: the generated image MUST look specifically like the exact thing the user requested.

STRICT RULES:
1. PUT THE EXACT SUBJECT FIRST: Start composedPrompt immediately with the exact subject, object, count, colors, pose, clothing, words/labels, setting, and requested style/medium (e.g., logo, flyer, poster, book cover, portrait, 3D render, anime, painting, photograph) from the user's request.
2. APPLY VISUAL CRAFT NATURALLY: Match lighting, contact shadows, material texture, lens perspective, harmonious contrast, and—when the request involves flyers, posters, logos, covers, or badges—clean editorial grid hierarchy, focal balance, and legible typography spacing.
3. DO NOT ADD UNREQUESTED SCENERY, EXTRA OBJECTS, OR POETIC METAPHORS that dilute or replace what the user asked for. Keep every concrete detail literal and faithful.
4. If Visual Feedback Region Corrections are given, KEEP the core subject and unaffected areas consistent while explicitly fixing every highlighted spatial region (top-left, center, bottom-right, etc.).
5. Keep composedPrompt crisp and focused (20-55 words, plain comma-separated visual phrases, no markdown or quotes).
6. Only invent a fresh scene if the user explicitly asked you to "surprise me" or choose freely.

User Request: "${vfSubject || rawPrompt || 'A peaceful emerald lake sanctuary at golden hour'}"
${visualFeedbackBlock}
${params.additionalDetails ? `Follow-up Edit Context (apply requested change to this prior subject): "${params.additionalDetails}"` : ''}
${aspectRatio ? `Aspect Ratio: "${aspectRatio}"` : ''}

Return ONLY valid JSON:
{
  "title": "Short literal title matching the requested subject (3-6 words)",
  "concept": "1-2 clear sentences describing the exact requested visual",
  "composedPrompt": "Literal, high-fidelity prompt starting with the exact requested subject and style"
}`;

        const visualModels = getResilientModelChain([BRAIN_MODELS.fastText, BRAIN_MODELS.frontierText], apiKey).slice(0, 1);
        let jsonText = "";

        for (const vModel of visualModels) {
          let vTimer: ReturnType<typeof setTimeout> | undefined;
          try {
            const vConfig: any = {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: "Short literal title (3-6 words)" },
                  concept: { type: Type.STRING, description: "1-2 clear sentences describing the visual" },
                  composedPrompt: { type: Type.STRING, description: "Exact-subject visual prompt starting with the user's subject" }
                },
                required: ["title", "concept", "composedPrompt"]
              },
              ...(vModel.startsWith("gemini-4-")
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : { temperature: 0.2 })
            };
            const res = await Promise.race([
              aiGen.models.generateContent({
                model: vModel,
                contents: creativePrompt,
                config: vConfig
              }),
              new Promise<never>((_, rej) => {
                vTimer = setTimeout(() => rej(new Error(`Visual composer timeout on ${vModel}`)), 4500);
              })
            ]);
            if (res.text) {
              jsonText = res.text.trim();
              break;
            }
          } catch (mErr: any) {
            recordDailyQuotaIfApplicable(vModel, mErr, apiKey);
            const rawM = String(mErr?.message || mErr || "");
            const conciseReason = /429|quota|resource_exhausted/i.test(rawM)
              ? "quota active; using direct literal prompt"
              : (/503|unavailable|timed out/i.test(rawM) ? "model busy; using direct literal prompt" : rawM.slice(0, 120));
            console.log(`[Visual Composer] ${vModel}: ${conciseReason}`);
          } finally {
            if (vTimer) clearTimeout(vTimer);
          }
        }

        if (jsonText) {
          try {
            const cleanedJson = jsonText.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
            const jsonMatch = cleanedJson.match(/\{[\s\S]*\}/);
            const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleanedJson);
            if (parsed.title) title = parsed.title;
            if (parsed.concept) concept = parsed.concept;
            if (parsed.composedPrompt) {
              const candidate = String(parsed.composedPrompt).trim();
              const stopWords = new Set(['the', 'and', 'with', 'for', 'from', 'that', 'this', 'into', 'onto', 'over', 'near', 'style', 'make', 'create', 'image', 'picture', 'photo']);
              const keyTokens = rawPrompt
                .toLowerCase()
                .replace(/[^a-z0-9\s]/g, ' ')
                .split(/\s+/)
                .filter((w) => w.length >= 3 && !stopWords.has(w));
              const candidateLower = candidate.toLowerCase();
              const missingCore = keyTokens.filter((tok) => !candidateLower.includes(tok));
              composedPrompt = missingCore.length > 0
                ? `${rawPrompt}, ${candidate}`.slice(0, 380)
                : candidate;
            }
          } catch {}
        }
      } catch {
        console.log("[Inans Visual Direction] Using direct literal prompt.");
      }
    }

    const genDetailed = await generateAiImageDetailed(composedPrompt, aspectRatio, resolvedSourceImage);
    if (!genDetailed.imageUrl) {
      return {
        title,
        concept,
        composedPrompt,
        imageUrl: null,
        archetype: params.archetype || 'bespoke',
        failureReason: genDetailed.failureReason || 'unavailable',
        waitSeconds: genDetailed.waitSeconds
      };
    }

    return {
      title,
      concept,
      composedPrompt,
      imageUrl: genDetailed.imageUrl,
      archetype: params.archetype || 'bespoke'
    };
  }

  interface RetrievedPhotoResult {
    title: string;
    concept: string;
    imageUrl: string;
    originalUrl: string;
    mimeType: string;
    sourceName: string;
    sourceUrl?: string;
    attribution?: string;
    origin: 'retrieved';
  }

  function stripHtmlTags(raw: string): string {
    return String(raw || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&quot;/gi, '"')
      .replace(/&#039;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }

  function cleanPhotoSearchQuery(rawQuery: string): string {
    let cleaned = String(rawQuery || '')
      .replace(/^(\/imagine|\/image|\/photo|\/retrieve|ni imagine|imagine:)\s*/i, '')
      .replace(/\[MOOD:\s*\w+\]/gi, '')
      .replace(/\b(?:both|compare|side\s+by\s+side|side-by-side)\b/gi, ' ')
      // Strip AI-generation clauses attached via "and / plus / with" so they never pollute Wikipedia/Wikimedia search
      .replace(/\b(?:and\s+(?:also\s+)?|plus\s+)?(?:create|generate|make|draw|paint|render|illustrate|imagine|design)\s+(?:me\s+|us\s+)?(?:an?\s+|one\s+|the\s+)?(?:ai[- ]generated\s+|original\s+|digital\s+|3d\s+|cyberpunk\s+|anime\s+|watercolor\s+|artistic\s+)?(?:image|picture|pic|artwork|art|illustration|painting|drawing|render|visual|poster|wallpaper)s?(?:\s+(?:of|for|about|showing|depicting)\s+(?:it|that|this|the\s+same))?\b/gi, ' ')
      .replace(
        /^(?:hey\s+|hi\s+|please\s+|inans\s+|can\s+you\s+|could\s+you\s+|would\s+you\s+|i\s+want\s+you\s+to\s+|i\s+want\s+|just\s+|now\s+)*(?:retriev(?:e|ed|ing)|find|search(?:\s+for)?|look\s+up|fetch(?:ed)?|pull\s+up|locate|show\s+me|give\s+me|send\s+me|get\s+me|bring\s+me)\s+(?:me\s+|us\s+)?(?:an?\s+|the\s+|some\s+|my\s+)?/i,
        ''
      )
      .replace(/^(?:(?:a\s+|an\s+|the\s+|some\s+)?(?:real[- ]world|real[- ]life|real|actual|authentic|existing|stock|wikipedia|wikimedia|retrieved)\s+)*(?:images?|pictures?|pics?|photos?|photographs?|snapshots?|pngs?|jpegs?|jpgs?)\s+(?:of|for|about|depicting|showing|from)\s+/i, '')
      .replace(/^(?:what\s+(?:does|do)\s+|how\s+(?:does|do)\s+)/i, '')
      .replace(/\s+look(?:\s+like)?(?:\s+in\s+real\s+life)?\??$/i, '')
      .replace(/\b(?:of\s+(?:it|that|this)\s*$)/i, '')
      .replace(/\b(?:as\s+a?\s*(?:png|jpg|jpeg|raster)\s*(?:file|image)?|in\s+(?:png|jpg|jpeg)\s*format|on\s+wikipedia|from\s+wikimedia(?:\s+commons)?|in\s+real\s+life|for\s+me|please)\b/gi, ' ')
      .replace(/^(?:the|a|an|some)\s+/i, '')
      .replace(/^[,.\-–—\s]+|[,.\-–—?\s]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (/^(?:it|that|this|them|one)$/i.test(cleaned)) {
      cleaned = '';
    }
    return cleaned;
  }

  function extractSubjectFromHistory(history?: any[]): string {
    if (!Array.isArray(history)) return '';
    for (const msg of [...history].reverse()) {
      const txt = String(msg?.text || msg?.parts?.[0]?.text || '')
        .replace(/###\s*(?:Generated by Inans:|Retrieved Real Photograph:)?/gi, '')
        .replace(/\*Origin:[\s\S]*?\*/gi, '')
        .replace(/\*Both files[\s\S]*?\*/gi, '')
        .replace(/\*Remember:[\s\S]*?\*/gi, '')
        .replace(/\*Tell me if[\s\S]*?\*/gi, '')
        .replace(/\[MOOD:[^\]]*\]/gi, '')
        .trim();
      if (!txt) continue;
      const firstLine = txt.split('\n')[0].trim();
      const cleaned = cleanPhotoSearchQuery(firstLine);
      if (cleaned && cleaned.length >= 3 && cleaned.length <= 90) {
        return cleaned;
      }
      if (firstLine.length >= 3 && firstLine.length <= 90) {
        return firstLine.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '').trim();
      }
    }
    return '';
  }

  function splitDualVisualPrompts(rawText: string, history?: any[]): { genPrompt: string; photoQuery: string } {
    const raw = String(rawText || '').replace(/\[MOOD:\s*\w+\]/gi, '').trim();
    const photoCleaned = cleanPhotoSearchQuery(raw);

    // Strip pure retrieval instructions from the AI generation side while keeping artistic descriptors
    let genCleaned = raw
      .replace(/^(\/imagine|\/image|\/photo|\/retrieve|ni imagine|imagine:)\s*/i, '')
      .replace(/\b(?:and\s+(?:also\s+)?|plus\s+)?(?:retriev(?:e|ed|ing)|find|search(?:\s+for)?|fetch|pull\s+up|locate|show\s+me)\s+(?:me\s+|us\s+)?(?:an?\s+|one\s+|the\s+|some\s+)?(?:real[- ]world|real[- ]life|real|actual|authentic|existing|wikipedia|wikimedia|retrieved)?\s*(?:photos?|photographs?|pictures?|pics?|images?)(?:\s+(?:of|from)\s+(?:it|that|this|the\s+same))?\b/gi, ' ')
      .replace(/^(?:hey\s+|hi\s+|please\s+|inans\s+|can\s+you\s+|could\s+you\s+|would\s+you\s+|i\s+want\s+you\s+to\s+|i\s+want\s+)*(?:create|generate|make|draw|paint|sketch|render|design|build|imagine|visualize|illustrate|produce|craft|give\s+me|send\s+me|show\s+me)\s+(?:me\s+|us\s+)?(?:both\s+)?(?:an?\s+|the\s+|some\s+|my\s+)?(?:(?:ai[- ]generated|generated|created|original)\s+)?(?:(?:image|picture|artwork|art\s*work|art|visual|snapshot)\s+(?:of|for|about|depicting|showing)\s+)?/i, '')
      .replace(/\b(?:both|side\s+by\s+side|side-by-side|in\s+(?:png|jpg|jpeg)\s*format|as\s+a?\s*(?:png|jpg|jpeg|raster)\s*(?:file|image)?)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const historySubject = extractSubjectFromHistory(history);
    const resolvedPhotoQuery = photoCleaned || (/\b(it|that|this)\b/i.test(raw) ? historySubject : '') || genCleaned;
    const resolvedGenPrompt = (!genCleaned || /^(it|that|this|one)$/i.test(genCleaned))
      ? (resolvedPhotoQuery || historySubject || raw)
      : genCleaned;

    return {
      genPrompt: resolvedGenPrompt,
      photoQuery: resolvedPhotoQuery || resolvedGenPrompt
    };
  }

  async function tryWikipediaPhotoQuery(searchQuery: string): Promise<RetrievedPhotoResult | null> {
    const stripLeadArticle = (s: string) => s.replace(/^(?:the|a|an)\s+/i, '').trim();
    const cleaned = stripLeadArticle(searchQuery.trim()) || searchQuery.trim();
    if (!cleaned) return null;
    const queryLower = stripLeadArticle(cleaned.toLowerCase());
    const queryTokens = queryLower
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 2 && !['the', 'and', 'for', 'with', 'from', 'photo', 'photograph', 'picture', 'image', 'real', 'retrieved'].includes(t));
    const allowsGraphic = /\b(flag|map|logo|emblem|seal|coat of arms|diagram|chart|crest)\b/i.test(queryLower);
    const wantsMedia = /\b(film|movie|novel|book|album|song|series|game)\b/i.test(queryLower);

    const wikiSearchUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(cleaned)}&gsrlimit=6&prop=pageimages|extracts|info&inprop=url&exintro=1&explaintext=1&exsentences=2&piprop=original|thumbnail&pithumbsize=960&format=json&origin=*`;
    const wikiRes = await fetch(wikiSearchUrl, {
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": "InansChat/1.0 (https://inans.app; inansdaniel@gmail.com)" }
    });

    if (wikiRes.ok) {
      const wikiJson = await wikiRes.json() as any;
      const pagesObj = wikiJson?.query?.pages;
      if (pagesObj && typeof pagesObj === 'object') {
        const rankedPages = (Object.values(pagesObj) as any[])
          .map((p: any) => {
            const pageTitle = String(p?.title || '');
            const titleLower = pageTitle.toLowerCase();
            const normTitle = stripLeadArticle(titleLower);
            const imgUrl = String(p?.thumbnail?.source || p?.original?.source || '');
            const rankIdx = Number(p?.index || 99);
            let score = Math.max(0, 12 - rankIdx * 2);
            if (rankIdx === 1) score += 20;
            else if (rankIdx === 2) score += 10;

            if (normTitle === queryLower || titleLower === queryLower) score += 55;
            else if (normTitle.startsWith(queryLower) || titleLower.includes(queryLower)) score += 18;
            for (const tok of queryTokens) {
              if (titleLower.includes(tok)) score += 8;
            }
            if (/\b(disambiguation|list of)\b/i.test(pageTitle)) score -= 35;
            if (!wantsMedia && /\((?:\d+\s+)?(?:film|novel|album|song|tv series|video game|book)\)/i.test(pageTitle)) score -= 28;
            if (!allowsGraphic && /\b(flag_of|coat_of_arms|locator|map_of|icon|logo|symbol)\b/i.test(imgUrl)) score -= 25;
            if (p?.thumbnail?.width && p.thumbnail.width < 220) score -= 15;

            return { p, pageTitle, imgUrl, score };
          })
          .filter(({ imgUrl, score }) => {
            if (!imgUrl || !imgUrl.startsWith('http')) return false;
            if (/\.(svg|tif|tiff|pdf|djvu|webm|ogg|gif)(\?|$)/i.test(imgUrl)) return false;
            return score >= 6;
          })
          .sort((a, b) => b.score - a.score);

        for (const candidate of rankedPages.slice(0, 3)) {
          const urlsToTry = [candidate.imgUrl, candidate.p?.original?.source]
            .filter((u): u is string => typeof u === 'string' && u.startsWith('http') && !/\.(svg|tif|tiff|pdf|djvu|webm|ogg|gif)(\?|$)/i.test(u));
          let resolvedUrl: string | null = null;
          for (const u of urlsToTry) {
            if (await fetchAndCacheImage(u, 10000)) {
              resolvedUrl = u;
              break;
            }
          }
          if (!resolvedUrl) continue;

          return {
            title: candidate.pageTitle,
            concept: String(candidate.p?.extract || `Retrieved photograph of "${candidate.pageTitle}" via Wikipedia.`).slice(0, 210),
            imageUrl: `/api/image-proxy?url=${encodeURIComponent(resolvedUrl)}`,
            originalUrl: resolvedUrl,
            mimeType: /\.png(\?|$)/i.test(resolvedUrl) ? 'image/png' : 'image/jpeg',
            sourceName: 'Wikipedia',
            sourceUrl: candidate.p?.fullurl || resolvedUrl,
            attribution: 'Wikipedia / Wikimedia Commons',
            origin: 'retrieved'
          };
        }
      }
    }
    return null;
  }

  async function tryWikimediaCommonsQuery(searchQuery: string): Promise<RetrievedPhotoResult | null> {
    const cleaned = searchQuery.trim();
    if (!cleaned) return null;
    const queryLower = cleaned.toLowerCase();
    const queryTokens = queryLower
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 2 && !['the', 'and', 'for', 'with', 'from', 'photo', 'photograph', 'picture', 'image', 'real', 'retrieved'].includes(t));
    const allowsGraphic = /\b(flag|map|logo|emblem|seal|coat of arms|diagram|chart|crest)\b/i.test(queryLower);

    const searchUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(cleaned + ' filetype:bitmap')}&gsrlimit=12&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=960&format=json&origin=*`;
    const res = await fetch(searchUrl, {
      signal: AbortSignal.timeout(9000),
      headers: { "User-Agent": "InansChat/1.0 (https://inans.app; inansdaniel@gmail.com)" }
    });

    if (res.ok) {
      const data = await res.json() as any;
      const pagesObj = data?.query?.pages;
      if (pagesObj && typeof pagesObj === 'object') {
        const pages = Object.values(pagesObj) as any[];
        const scored = pages
          .map((p: any) => {
            const info = p?.imageinfo?.[0];
            const mime = String(info?.mime || '').toLowerCase();
            const url = String(info?.thumburl || info?.url || '');
            const titleRaw = String(p?.title || '').replace(/^File:/i, '').replace(/\.[^.]+$/, '');
            const ext = info?.extmetadata || {};
            const desc = stripHtmlTags(ext.ImageDescription?.value || ext.ObjectName?.value || '');
            const haystack = `${titleRaw} ${desc}`.toLowerCase();

            let score = 0;
            if (haystack.includes(queryLower)) score += 20;
            for (const tok of queryTokens) {
              if (titleRaw.toLowerCase().includes(tok)) score += 10;
              else if (haystack.includes(tok)) score += 5;
            }
            if (!allowsGraphic && /\b(icon|logo|flag|coat of arms|map of|locator map|diagram|chart|signature|stamp|coin|grave|plaque)\b/i.test(haystack)) {
              score -= 25;
            }
            const w = Number(info?.thumbwidth || info?.width || 0);
            const h = Number(info?.thumbheight || info?.height || 0);
            if (w >= 600 && h >= 400) score += 6;
            else if (w > 0 && (w < 260 || h < 180)) score -= 20;

            return { p, info, mime, url, titleRaw, desc, ext, score };
          })
          .filter(({ mime, url, score }) => {
            if (!url || !url.startsWith('http')) return false;
            if (/\.(svg|tif|tiff|pdf|djvu|ogg|ogv|webm|gif)(\?|$)/i.test(url)) return false;
            if (mime && !/^image\/(jpeg|jpg|png|webp)$/i.test(mime)) return false;
            return score > 0;
          })
          .sort((a, b) => b.score - a.score);

        for (const candidate of scored.slice(0, 4)) {
          const urlsToTry = [candidate.url, candidate.info?.url]
            .filter((u): u is string => typeof u === 'string' && u.startsWith('http') && !/\.(svg|tif|tiff|pdf|djvu|ogg|ogv|webm|gif)(\?|$)/i.test(u));
          let resolvedCommonsUrl: string | null = null;
          for (const u of urlsToTry) {
            if (await fetchAndCacheImage(u, 11000)) {
              resolvedCommonsUrl = u;
              break;
            }
          }
          if (!resolvedCommonsUrl) continue;

          const artist = stripHtmlTags(candidate.ext.Artist?.value || '').slice(0, 80);
          const license = stripHtmlTags(candidate.ext.LicenseShortName?.value || '').slice(0, 60);
          const attributionParts = [artist, license].filter(Boolean);
          const titleClean = candidate.titleRaw.replace(/[_]+/g, ' ').trim().slice(0, 90) || `Photograph of ${cleaned}`;

          return {
            title: titleClean,
            concept: candidate.desc.slice(0, 190) || `Retrieved real photograph of "${cleaned}" from Wikimedia Commons, cached and ready to save as a JPG or PNG raster file.`,
            imageUrl: `/api/image-proxy?url=${encodeURIComponent(resolvedCommonsUrl)}`,
            originalUrl: resolvedCommonsUrl,
            mimeType: candidate.mime || 'image/jpeg',
            sourceName: 'Wikimedia Commons',
            sourceUrl: candidate.info?.descriptionurl || resolvedCommonsUrl,
            attribution: attributionParts.length > 0 ? attributionParts.join(' • ') : 'Wikimedia Commons',
            origin: 'retrieved'
          };
        }
      }
    }
    return null;
  }

  async function retrieveRealPhotograph(rawQuery: string): Promise<RetrievedPhotoResult | null> {
    const cleaned = cleanPhotoSearchQuery(rawQuery) || rawQuery.trim();
    if (!cleaned) return null;

    // 1. Primary: Wikipedia Search + PageImages
    try {
      const wikiHit = await tryWikipediaPhotoQuery(cleaned);
      if (wikiHit) return wikiHit;
    } catch (wikiErr: any) {
      console.warn('[Photo Retrieval] Wikipedia Search notice:', wikiErr?.message || wikiErr);
    }

    // 2. Fallback: Relevance-scored Wikimedia Commons bitmap search
    try {
      const commonsHit = await tryWikimediaCommonsQuery(cleaned);
      if (commonsHit) return commonsHit;
    } catch (err: any) {
      console.warn('[Photo Retrieval] Wikimedia Commons search notice:', err?.message || err);
    }

    // 3. Relaxed core-noun fallback when query had extra descriptive words (e.g., "Mount Fuji at golden sunset")
    const stopWords = new Set(['the', 'and', 'for', 'with', 'from', 'into', 'during', 'at', 'on', 'in', 'of', 'a', 'an', 'photo', 'photograph', 'picture', 'image', 'real', 'retrieved', 'shot', 'view', 'style', 'sunset', 'sunrise', 'night', 'morning', 'beautiful', 'amazing', 'cyberpunk', 'painting', 'illustration', 'artwork', 'art']);
    const coreWords = cleaned
      .replace(/[^a-zA-Z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !stopWords.has(w.toLowerCase()));
    const relaxedQuery = coreWords.slice(0, 3).join(' ').trim();
    if (relaxedQuery && relaxedQuery.toLowerCase() !== cleaned.toLowerCase()) {
      try {
        const relaxedWiki = await tryWikipediaPhotoQuery(relaxedQuery);
        if (relaxedWiki) return relaxedWiki;
        const relaxedCommons = await tryWikimediaCommonsQuery(relaxedQuery);
        if (relaxedCommons) return relaxedCommons;
      } catch (relaxedErr: any) {
        console.warn('[Photo Retrieval] Relaxed search notice:', relaxedErr?.message || relaxedErr);
      }
    }

    return null;
  }

  function buildSwitchedVisualStudioHtml(opts: {
    title: string;
    prompt: string;
    aspectRatio: string;
    svgMarkup: string;
  }): string {
    const safeTitle = String(opts.title || 'Inans Vector Visual Studio').replace(/[<>&"]/g, '');
    const safePrompt = String(opts.prompt || '').replace(/[<>&"]/g, '').slice(0, 220);
    const ratio = String(opts.aspectRatio || '1:1');
    const [rw, rh] = ratio === '16:9' ? [1280, 720] : ratio === '9:16' ? [720, 1280] : ratio === '4:3' ? [1024, 768] : ratio === '3:4' ? [768, 1024] : [1024, 1024];

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeTitle}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #100e0d; color: #f5f5f4; display: flex; flex-direction: column; min-height: 100vh; }
  .bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; background: #1c1917; border-bottom: 1px solid #292524; }
  .meta { min-width: 0; }
  .title { font-size: 13px; font-weight: 700; color: #fafaf9; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sub { font-size: 11px; color: #a8a29e; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .actions { display: flex; gap: 6px; flex-shrink: 0; }
  button { background: #f97316; color: #fff; border: none; border-radius: 8px; padding: 6px 11px; font-size: 11px; font-weight: 700; cursor: pointer; }
  button.sec { background: #292524; color: #e7e5e4; border: 1px solid #44403c; }
  .stage { flex: 1; display: flex; align-items: center; justify-content: center; padding: 16px; overflow: hidden; }
  .frame { width: 100%; max-width: 420px; border-radius: 14px; overflow: hidden; box-shadow: 0 18px 45px rgba(0,0,0,0.45); border: 1px solid rgba(255,255,255,0.08); background: #181615; }
  .frame svg { display: block; width: 100%; height: auto; }
</style>
</head>
<body>
  <div class="bar">
    <div class="meta">
      <div class="title">${safeTitle}</div>
      <div class="sub">${safePrompt}</div>
    </div>
    <div class="actions">
      <button type="button" onclick="exportPng()">Download PNG</button>
      <button type="button" class="sec" onclick="exportSvg()">Download SVG</button>
    </div>
  </div>
  <div class="stage">
    <div id="svgWrap" class="frame">${opts.svgMarkup}</div>
  </div>
  <script>
    function exportSvg() {
      var svg = document.querySelector('#svgWrap svg');
      if (!svg) return;
      var xml = new XMLSerializer().serializeToString(svg);
      var blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'inans-visual.svg';
      a.click();
      URL.revokeObjectURL(url);
    }
    function exportPng() {
      var svg = document.querySelector('#svgWrap svg');
      if (!svg) return;
      var xml = new XMLSerializer().serializeToString(svg);
      var svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      var url = URL.createObjectURL(svgBlob);
      var img = new Image();
      img.onload = function() {
        var c = document.createElement('canvas');
        c.width = ${rw};
        c.height = ${rh};
        var ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function(pngBlob) {
          if (!pngBlob) return;
          var pUrl = URL.createObjectURL(pngBlob);
          var a = document.createElement('a');
          a.href = pUrl;
          a.download = 'inans-visual.png';
          a.click();
          URL.revokeObjectURL(pUrl);
        }, 'image/png');
      };
      img.src = url;
    }
  </script>
</body>
</html>`;
  }

  function buildDeterministicSvgFallback(title: string, prompt: string, aspectRatio: string): string {
    const [vw, vh] = aspectRatio === '16:9' ? [800, 450] : aspectRatio === '9:16' ? [450, 800] : aspectRatio === '4:3' ? [640, 480] : aspectRatio === '3:4' ? [480, 640] : [600, 600];
    const cleanHead = String(title || 'Visual Design').replace(/[<>&"]/g, '').slice(0, 38);
    const cleanSub = String(prompt || '').replace(/[<>&"]/g, '').slice(0, 72);
    const cx = Math.round(vw / 2);
    const cy = Math.round(vh * 0.44);
    const rOuter = Math.round(Math.min(vw, vh) * 0.25);
    const rInner = Math.round(rOuter * 0.62);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}" width="${vw}" height="${vh}">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#18120e" />
      <stop offset="55%" stop-color="#291b12" />
      <stop offset="100%" stop-color="#0c0a09" />
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="44%" r="48%">
      <stop offset="0%" stop-color="#fb923c" stop-opacity="0.45" />
      <stop offset="65%" stop-color="#ea580c" stop-opacity="0.12" />
      <stop offset="100%" stop-color="#0c0a09" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fdba74" />
      <stop offset="100%" stop-color="#f97316" />
    </linearGradient>
  </defs>
  <rect width="${vw}" height="${vh}" fill="url(#bgGrad)" />
  <rect width="${vw}" height="${vh}" fill="url(#glow)" />
  <circle cx="${cx}" cy="${cy}" r="${rOuter}" fill="none" stroke="url(#accent)" stroke-width="3" opacity="0.85" />
  <circle cx="${cx}" cy="${cy}" r="${rInner}" fill="rgba(249,115,22,0.14)" stroke="#fed7aa" stroke-width="1.5" stroke-dasharray="6 6" />
  <polygon points="${cx},${cy - Math.round(rInner * 0.68)} ${cx + Math.round(rInner * 0.58)},${cy + Math.round(rInner * 0.42)} ${cx - Math.round(rInner * 0.58)},${cy + Math.round(rInner * 0.42)}" fill="none" stroke="#fdba74" stroke-width="2.5" />
  <circle cx="${cx}" cy="${cy}" r="10" fill="#fb923c" />
  <text x="${cx}" y="${Math.round(vh * 0.78)}" text-anchor="middle" fill="#fafaf9" font-family="system-ui, sans-serif" font-size="24" font-weight="700">${cleanHead}</text>
  <text x="${cx}" y="${Math.round(vh * 0.85)}" text-anchor="middle" fill="#d6d3d1" font-family="system-ui, sans-serif" font-size="13">${cleanSub}</text>
</svg>`;
  }

  async function executeSwitchedVisualStudio(
    apiKey: string | undefined,
    params: { title: string; prompt: string; aspectRatio: string }
  ): Promise<import("./src/types").InteractiveArtifactResult> {
    const cleanTitle = String(params.title || 'Inans Vector Visual Studio').slice(0, 90);
    const cleanPrompt = String(params.prompt || 'Visual creation').slice(0, 500);
    const ratio = ["1:1", "16:9", "9:16", "4:3", "3:4"].includes(String(params.aspectRatio || ""))
      ? String(params.aspectRatio)
      : "1:1";
    const [vw, vh] = ratio === '16:9' ? [800, 450] : ratio === '9:16' ? [450, 800] : ratio === '4:3' ? [640, 480] : ratio === '3:4' ? [480, 640] : [600, 600];

    let svgMarkup = '';
    if (apiKey) {
      const candidateModels = getResilientModelChain([BRAIN_MODELS.fastText, BRAIN_MODELS.frontierText], apiKey).slice(0, 2);
      const aiSvg = createGeminiClient(apiKey, true);
      for (const m of candidateModels) {
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
          const cfg: any = m.startsWith("gemini-4-")
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : { thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL }, temperature: 0.35 };
          const res = await Promise.race([
            aiSvg.models.generateContent({
              model: m,
              contents: `Create a rich, bespoke, publication-grade SVG visual artwork (Part 8/10 Graphic Design & Vector Illustration) for:
"${cleanPrompt}"

Canvas: viewBox="0 0 ${vw} ${vh}" width="${vw}" height="${vh}"
Rules:
- Output ONLY valid standalone <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}" width="${vw}" height="${vh}">...</svg> (no markdown fences, no commentary).
- Include linear/radial gradients, crisp layered vector geometry/illustrative shapes, cohesive editorial color palette, subtle depth/shadows, and clean legible typography if text/poster/flyer/logo is requested.
- ZERO external image URLs or scripts inside the SVG.`,
              config: cfg
            }),
            new Promise<never>((_, rej) => {
              timer = setTimeout(() => rej(new Error("SVG studio timeout")), 5500);
            })
          ]);
          const txt = String(res.text || "").replace(/^```(?:svg|xml)?\s*/i, "").replace(/\s*```$/i, "").trim();
          const match = txt.match(/<svg[\s\S]*<\/svg>/i);
          if (match && match[0].length > 180) {
            svgMarkup = match[0];
            break;
          }
        } catch (err: any) {
          recordDailyQuotaIfApplicable(m, err, apiKey);
        } finally {
          if (timer) clearTimeout(timer);
        }
      }
    }

    if (!svgMarkup) {
      svgMarkup = buildDeterministicSvgFallback(cleanTitle, cleanPrompt, ratio);
    }

    return {
      title: cleanTitle,
      description: `Switched automatically from busy raster workers → Live Vector SVG & PNG-exportable Visual`,
      artifactType: 'diagram',
      htmlCode: buildSwitchedVisualStudioHtml({
        title: cleanTitle,
        prompt: cleanPrompt,
        aspectRatio: ratio,
        svgMarkup
      }),
      features: ['Instant Vector SVG', 'One-Click PNG Export', 'Zero Queue Wait']
    };
  }

  // Same-origin generated raster image server (RAM + /tmp disk fallback)
  app.get("/api/generated-image/:id", (req, res) => {
    const safeId = sanitizeImageId(req.params.id);
    if (!safeId) {
      return res.status(400).send("Invalid image ID");
    }
    const cacheKey = `gen:${safeId}`;
    let entry = imageMemoryCache.get(cacheKey);

    if (!entry) {
      try {
        const binPath = resolveImageDiskPath(safeId, ".bin");
        const metaPath = resolveImageDiskPath(safeId, ".json");
        if (binPath && fs.existsSync(binPath)) {
          const buffer = fs.readFileSync(binPath);
          let contentType = "image/png";
          if (metaPath && fs.existsSync(metaPath)) {
            const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
            if (meta?.contentType) contentType = normalizeRasterMime(meta.contentType, "image/png");
          }
          entry = { buffer, contentType };
          if (imageMemoryCache.size >= 80) {
            const oldestKey = imageMemoryCache.keys().next().value;
            if (oldestKey) imageMemoryCache.delete(oldestKey);
          }
          imageMemoryCache.set(cacheKey, entry);
        }
      } catch (diskErr) {
        console.warn("[Image Fetch] Disk fallback failed:", diskErr);
      }
    }

    if (!entry) {
      return res.status(404).send("Generated image expired or not found");
    }
    res.setHeader("Content-Type", normalizeRasterMime(entry.contentType, "image/png"));
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=86400, immutable");
    return res.send(entry.buffer);
  });

  // Same-origin image proxy to bypass any client ad-blocker or CORS restrictions
  app.get("/api/image-proxy", async (req, res) => {
    const rawUrl = typeof req.query.url === "string" ? req.query.url.trim() : "";
    if (!rawUrl || rawUrl.length > 2048 || !/^https?:\/\//i.test(rawUrl)) {
      return res.status(400).send("Invalid image URL");
    }

    let safeUrl: string;
    try {
      safeUrl = (await validatePublicHttpUrl(rawUrl)).toString();
    } catch {
      return res.status(400).send("Image URL is not allowed");
    }

    if (imageMemoryCache.has(safeUrl)) {
      const cached = imageMemoryCache.get(safeUrl)!;
      res.setHeader("Content-Type", normalizeRasterMime(cached.contentType, "image/png"));
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "public, max-age=86400, immutable");
      return res.send(cached.buffer);
    }

    const ok = await fetchAndCacheImage(safeUrl, 24000);
    if (ok && imageMemoryCache.has(safeUrl)) {
      const cached = imageMemoryCache.get(safeUrl)!;
      res.setHeader("Content-Type", normalizeRasterMime(cached.contentType, "image/png"));
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "public, max-age=86400, immutable");
      return res.send(cached.buffer);
    }

    return res.status(502).send("Upstream image temporarily unavailable");
  });

  // Visual Imagination & Composition Studio Endpoint
  app.post("/api/imagine-compose", async (req, res) => {
    const { prompt, archetype, customName, customMotto, aspectRatio, additionalDetails } = req.body || {};

    try {
      const result = await imagineAndComposeArtwork({
        userPrompt: prompt || '',
        archetype: archetype || 'royal_dev',
        customName: customName || 'INANS',
        customMotto: customMotto || '',
        aspectRatio: aspectRatio || '1:1',
        additionalDetails: additionalDetails || ''
      });

      if (result?.imageUrl) {
        return res.json({ success: true, ...result });
      } else {
        const msg =
          result?.failureReason === 'quota_billing_required'
            ? "Image generation requires an active billing-enabled image quota on your Gemini API key, and community workers are currently backed up."
            : "Unable to synthesize visual artwork right now because image workers are temporarily backed up. Please try again in a moment.";
        return res.status(502).json({ error: msg, failureReason: result?.failureReason });
      }
    } catch (err: any) {
      return res.status(500).json({ error: err.message || "Imagination synthesis service error" });
    }
  });

  // Direct Image Generation Endpoint
  app.post("/api/generate-image", async (req, res) => {
    const { prompt, aspectRatio } = req.body || {};
    if (!prompt) return res.status(400).json({ error: "Prompt is required" });

    try {
      const imageUrl = await generateAiImage(prompt, aspectRatio);
      if (imageUrl) {
        return res.json({ success: true, imageUrl, prompt, origin: 'generated' });
      } else {
        return res.status(502).json({ error: "Unable to generate visual asset right now." });
      }
    } catch {
      return res.status(500).json({ error: "Image generation service temporarily unavailable" });
    }
  });

  // Direct Real Photograph Retrieval Endpoint (returns same-origin proxied JPG/PNG raster)
  app.post("/api/retrieve-photo", async (req, res) => {
    const { query } = req.body || {};
    if (!query || typeof query !== 'string') return res.status(400).json({ error: "Query is required" });

    try {
      const result = await retrieveRealPhotograph(query);
      if (result) {
        return res.json({ success: true, ...result });
      } else {
        return res.status(404).json({ error: "No matching verified photograph found right now." });
      }
    } catch {
      return res.status(500).json({ error: "Photograph retrieval service temporarily unavailable" });
    }
  });

  // Natural Intelligence Prompt Enhancement Endpoint
  app.post("/api/enhance-image-prompt", async (req, res) => {
    const { prompt, style, aspectRatio } = req.body || {};
    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "Prompt is required" });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.json({
        enhancedPrompt: `${prompt.trim()}, photorealistic, natural volumetric lighting, authentic textures, sharp focus`
      });
    }

    try {
      const aiGen = createGeminiClient(apiKey, true);
      const enhanceModels = getResilientModelChain([BRAIN_MODELS.fastText, BRAIN_MODELS.frontierText], apiKey);
      let enhanced = "";

      for (const m of enhanceModels) {
        try {
          const response = await aiGen.models.generateContent({
            model: m,
            contents: `You are the Natural Intelligence (Ni) Art Director.
Enrich this user's visual idea into a crisp, evocative image generation prompt (under 45 words).
Specify framing, lighting, textures, and mood.
User Concept: "${prompt}"
${style ? `Desired Art Style: ${style}` : ''}
${aspectRatio ? `Framing: ${aspectRatio}` : ''}

Output ONLY the enhanced prompt text cleanly without quotes or markdown:`,
            ...(m.startsWith("gemini-4-") ? { config: { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } } : {})
          });
          if (response.text) {
            enhanced = response.text.trim();
            break;
          }
        } catch (err: any) {
          recordDailyQuotaIfApplicable(m, err, apiKey);
          continue;
        }
      }

      return res.json({ enhancedPrompt: enhanced || prompt });
    } catch {
      return res.json({
        enhancedPrompt: `${prompt.trim()}, photorealistic, natural volumetric lighting, authentic textures, sharp focus`
      });
    }
  });

  // Universal chat image & photo-retrieval intent detection
  function detectImageIntent(text: string): boolean {
    if (!text) return false;
    const lower = text.toLowerCase().trim();
    const isLongMultiSentenceText = lower.length > 420;

    if (
      lower.startsWith("/imagine") ||
      lower.startsWith("/image") ||
      lower.startsWith("/photo") ||
      lower.startsWith("/retrieve") ||
      lower.startsWith("ni imagine") ||
      lower.startsWith("imagine:")
    ) {
      return true;
    }

    const visualVerbs = "(?:create|generate|make|draw|paint|sketch|render|design|build|imagine|visualize|illustrate|produce|craft|give\\s+me|send\\s+me|show\\s+me|get\\s+me|bring\\s+me|find\\s+me|pull\\s+up|fetch|retriev(?:e|ed|ing))";
    const visualNouns = "(?:images?|pictures?|pics?|photos?|photographs?|artworks?|art\\s*works?|art|illustrations?|wallpapers?|posters?|flyers?|banners?|logos?|portraits?|drawings?|paintings?|avatars?|thumbnails?|scenes?|comics?|manga|cartoons?|anime|emblems?|badges?|icons?|stickers?|mockups?|snapshots?|sketches?|pngs?|jpegs?|jpgs?|(?:book|album|magazine|vinyl|ebook)\\s+covers?|(?:birthday|greeting|wedding|invitation|trading|playing|business)\\s+cards?)";

    // Exclude actual Three.js / WebGL programming tasks, educational/advisory design questions, code/system targets, and compound multi-tool tasks
    if (/\b(three\.js|threejs|webgl|shader|react-three-fiber|geometry code|procedural mesh|zero-occlusion)\b/i.test(lower)) {
      return false;
    }

    const isAdvisoryOrEducationalDesignQuery =
      /^(?:what\s+(?:is|are)|how\s+(?:do|does|did|to|can|should|would|much)|why\s+(?:is|are|do|does)|when\s+(?:should|do)|where\s+(?:should|do)|explain|teach|define|compare|critique|audit|review|list|summarize|outline|what\s+makes)\b/i.test(lower) ||
      /\b(rules?\s+for|principles?\s+(?:of|for)|guidelines?\s+for|best\s+practices|checklist\s+for|tips\s+for|technique|techniques|workflow|tutorial|how[- ]to|difference\s+between|what\s+makes\s+a\s+good)\b/i.test(lower);

    const hasNonVisualCodeOrTextTarget = /\b(code|shot\s+code|short\s+code|snippet|script|function|method|class|component|widget|app|application|website|webpage|page|ui|ux|wireframe|prototype|template|api|endpoint|sql|query|json|html|css|svg|canvas|python|javascript|typescript|react|node|tailwind|bash|regex|command|bug|error|fix|solution|answer|example|sample|demo|steps|difference|reasoning|way|tip|tips|trick|idea|ideas|thought|question|reason|rule|rules|principle|principles|guideline|guidelines|checklist|essay|article|poem|story|letter|email|speech|plan|schedule|roadmap|list|summary|overview|report|table|quiz|test|formula|equation|definition|meaning|verse|prayer|quote|joke|fact|voice|sound|audio|song|lyrics|setting|settings|mode|chart|charts|graph|graphs|plot|plots|histogram|scatter|heatmap|dashboard|data\s+visuali[sz]ation|regression|distribution|bayesian|knowledge\s+graph|ontology|erd|diagram|flowchart|mermaid|statistics|statistical|dataset|csv|pipeline|etl|lineage|provenance|analytics|cohort|funnel|kpi|simulation|simulator|algorithm|proof|matrix|architecture|schema|database|consensus|raft|brand\s+identity|brand\s+guidelines|style\s+guide|typography|font\s+pairing|color\s+palette|strategy|framework|spec|specification|specs|brief|copywriting|campaign|audit|analysis|critique|presentation|slides|curriculum|domains?|tools?|sources?|interactive|insights?|concepts?|guidance|recommendations?|feedback|help|part\s*(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)|master\s+directory|cross[- ]domain|multi[- ]domain|capabilit(?:y|ies))\b/i.test(lower);

    const hasCompoundMultiTaskCue =
      /\b(and\s+(?:also|then)?\s*(?:search|research|look\s*up|verify|calculate|compute|run|write|explain|analyze|compare|create\s+(?:a\s+)?(?:plan|roadmap|report|copy|spec|code)|generate\s+(?:a\s+)?(?:poster|flyer|image|logo))|(?:search|research|calculate|compute|verify|analyze)\b.+\b(?:and|then|plus)\b.+\b(?:image|photo|poster|flyer|logo|artwork|picture))\b/i.test(lower);

    if (isAdvisoryOrEducationalDesignQuery || hasNonVisualCodeOrTextTarget || hasCompoundMultiTaskCue) {
      return false;
    }

    if (
      new RegExp(
        `^(?:hey\\s+|hi\\s+|please\\s+|inans\\s+|can\\s+you\\s+|could\\s+you\\s+|would\\s+you\\s+|i\\s+want\\s+you\\s+to\\s+|i\\s+want\\s+)*${visualVerbs}\\s+(?:me\\s+|us\\s+)?(?:an?\\s+|the\\s+|some\\s+|my\\s+)?(?:[a-z0-9-]+\\s+){0,7}${visualNouns}\\b`,
        "i"
      ).test(lower)
    ) {
      return true;
    }

    if (/\b(?:retriev(?:e|ed|ing)|real[- ]world|real[- ]life|actual|authentic|existing|wikipedia|wikimedia)\s+(?:a\s+|an\s+|the\s+|some\s+)?(?:images?|pictures?|pics?|photos?|photographs?)\b/i.test(lower) && lower.length <= 500) {
      return true;
    }

    if (isLongMultiSentenceText) {
      return false;
    }

    if (/^(?:hey\s+|hi\s+|please\s+|inans\s+|can you\s+|could you\s+)?(draw|paint|sketch|illustrate|imagine|visualize)\s+(?:me\s+)?(?:an?\s+|the\s+|some\s+)?([a-z0-9\s,_-]+)/i.test(lower)) {
      if (
        !lower.includes("draw a conclusion") &&
        !lower.includes("draw conclusions") &&
        !lower.includes("paint a picture with words") &&
        !/^(imagine|visualize)\s+(if|what|how|that you|you are|a world where)\b/i.test(lower)
      ) {
        return true;
      }
    }

    const hasVisualNoun = new RegExp(`\\b${visualNouns}\\b`, "i").test(lower);
    const isStylizedTarget = /\b(3d|pixar|anime|manga|cartoon|cyberpunk|watercolor|oil\s+painting|digital\s+art|pixel\s+art|comic|photorealistic|hyperrealistic|cinematic|minimalist|futuristic|surreal|fantasy|neon|vintage|abstract|chibi|gothic|steampunk|logo|avatar|poster|flyer|banner|sticker|emblem)\b/i.test(lower);

    if (
      (hasVisualNoun || isStylizedTarget) &&
      /^show\s+me\s+(?:an?\s+|the\s+)?([a-z0-9\s,_-]{2,120})$/i.test(lower) &&
      !/^show\s+me\s+(how|why|what|when|where|who|more|your reasoning)\b/i.test(lower)
    ) {
      return true;
    }

    if (
      new RegExp(
        `\\b${visualVerbs}\\s+(?:me\\s+|us\\s+)?(?:an?\\s+|the\\s+|some\\s+|my\\s+)?(?:[a-z0-9-]+\\s+){0,6}${visualNouns}\\b`,
        "i"
      ).test(lower)
    ) {
      return true;
    }

    if (/^(?:an?\s+)?(?:[a-z0-9-]+\s+){0,3}(picture|image|photo|photograph|pic|wallpaper|poster|flyer|artwork|art\s*work|painting|drawing|illustration|logo|portrait|avatar|thumbnail|cartoon|anime|comic|sketch|png|jpg|jpeg)\s+(?:of|with|showing|depicting|for)\b/i.test(lower)) {
      return true;
    }

    if (
      /^(?:hey\s+|hi\s+|please\s+|inans\s+|can\s+you\s+|could\s+you\s+|would\s+you\s+|i\s+want\s+)*(?:generate|create|make|render|imagine|visualize)\s+(?:me\s+|us\s+)?(?:an?\s+|some\s+)?(?:[a-z0-9-]+\s+){0,4}(?:3d|pixar|anime|manga|cartoon|cyberpunk|watercolor|oil\s+painting|digital\s+art|pixel\s+art|comic|photorealistic|hyperrealistic|cinematic|minimalist|futuristic|surreal|fantasy|neon|vintage|abstract|chibi|gothic|steampunk)\b/i.test(lower)
    ) {
      return true;
    }

    if (
      /\bsurprise me with (?:an?\s+|any\s+|some\s+|your\s+)?(image|picture|photo|artwork|art|drawing|painting|visual)/i.test(lower) ||
      /\b(create|generate|make|draw)\s+(?:an?\s+|any\s+)?(image|picture|art|artwork)\s+(?:on your own|of your (?:choice|desire)|whatever you (?:want|like)|anything you (?:want|desire)|you (?:want|desire|like))/i.test(lower) ||
      /\b(church flyer|worship flyer|event flyer|event poster|sunday service flyer|revival flyer)\b/i.test(lower)
    ) {
      return true;
    }

    return false;
  }

  // Socket.io logic
  io.on("connection", (socket) => {
    const rawUa = socket.handshake.headers['user-agent'] || '';
    const { device, browser } = parseUserAgent(rawUa);
    const clientIp = (socket.handshake.headers['x-forwarded-for'] as string) || socket.handshake.address || 'Anonymous';

    const newSession: UserSession = {
      socketId: socket.id,
      ip: clientIp.split(',')[0].trim(),
      device,
      browser,
      userName: 'Friend',
      currentMood: 'calm',
      cognitiveMode: 'Soulful',
      joinedAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
      messageCount: 0,
      isVoiceActive: false,
      isOnline: true
    };

    activeSessions.set(socket.id, newSession);
    console.log(`[inans Telemetry] User connected (${socket.id}) - ${device} (${browser})`);

    pushActivity({
      type: 'connect',
      userName: newSession.userName,
      device: `${device} (${browser})`,
      details: 'Connected to inans'
    });

    // Handle user identification & telemetry update
    socket.on("user_telemetry_sync", (data: { userName?: string; mood?: string; cognitiveMode?: string }) => {
      const session = activeSessions.get(socket.id);
      if (session) {
        let changed = false;
        if (data.userName && data.userName !== session.userName) {
          session.userName = data.userName;
          changed = true;
        }
        if (data.mood && data.mood !== session.currentMood) {
          session.currentMood = data.mood;
          pushActivity({
            type: 'mood',
            userName: session.userName,
            device: session.device,
            details: `Felt ${data.mood}`
          });
          changed = true;
        }
        if (data.cognitiveMode && data.cognitiveMode !== session.cognitiveMode) {
          session.cognitiveMode = data.cognitiveMode;
          pushActivity({
            type: 'mode',
            userName: session.userName,
            device: session.device,
            details: `Switched intelligence to ${data.cognitiveMode}`
          });
          changed = true;
        }
        session.lastActiveAt = new Date().toISOString();
        if (changed) {
          io.to("admin_channel").emit("admin_sessions_update", Array.from(activeSessions.values()));
        }
      }
    });

    // Handle Admin/Creator connecting to monitor live traffic
    socket.on("admin_join", (data?: { token?: string }) => {
      const sockKey = `sock-admin:${socket.handshake.address || socket.id}`;
      if (!adminAuthRateLimiter.allow(sockKey)) {
        socket.emit("admin_error", "Too many authorization attempts. Please wait.");
        return;
      }
      if (isValidAdminToken(data?.token)) {
        socket.join("admin_channel");
        socket.emit("admin_authorized", {
          sessions: Array.from(activeSessions.values()),
          activities: activityLog.slice(0, 50),
          totalOnline: activeSessions.size
        });
        console.log(`[inans Overseer] Creator/Admin authorized on socket ${socket.id}`);
      } else {
        socket.emit("admin_error", "Invalid or expired creator session");
      }
    });

    socket.on("admin_leave", () => {
      socket.leave("admin_channel");
    });

    const isAllowedPublicRoom = (rawRoom: unknown): string | null => {
      if (typeof rawRoom !== "string") return null;
      const room = rawRoom.trim();
      if (!room || room.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(room)) return null;
      if (/^admin/i.test(room)) return null;
      return room;
    };

    socket.on("join_room", (rawRoom) => {
      const room = isAllowedPublicRoom(rawRoom);
      if (!room) return;
      socket.join(room);
      console.log(`User ${socket.id} joined room: ${room}`);
    });

    socket.on("send_message", (data) => {
      if (!data || typeof data !== "object") return;
      const room = isAllowedPublicRoom((data as any).room);
      if (!room || !socket.rooms.has(room)) return;
      const text = typeof (data as any).text === "string" ? (data as any).text.trim().slice(0, 4000) : "";
      if (!text) return;
      const userName = typeof (data as any).userName === "string"
        ? (data as any).userName.trim().slice(0, 80) || "Guest"
        : "Guest";
      io.to(room).emit("receive_message", {
        room,
        text,
        userName,
        userId: socket.id,
        id: Date.now().toString(),
        timestamp: new Date()
      });
    });

    let activePrivateRequestId: string | null = null;

    socket.on("cancel_private_message", (cancelData?: { requestId?: string }) => {
      if (!cancelData?.requestId || activePrivateRequestId === cancelData.requestId) {
        activePrivateRequestId = null;
      }
    });

    // Secure Private Chat response generation with Web Search, Social Search & Code+Data tools
    socket.on("send_private_message", async (data) => {
      const messageText = (data?.messageText || data?.message || '').trim();
      const {
        requestId: rawRequestId,
        history,
        systemInstruction,
        activeTools,
        attachments,
        selectedJobSource,
        isImageRequest: explicitImageFlag,
        aspectRatio: explicitAspectRatio,
        visualFeedback,
        visualFeedbackRequestId,
        voiceCommunicationStyle,
        workspaceAccessToken,
        enabledToolbox,
        workspaceFiles,
        automations,
        plugins,
        personalContextSnapshot,
        conversationRecallSnapshot
      } = data || {};
      const transientWorkspaceToken =
        typeof workspaceAccessToken === "string" && workspaceAccessToken.trim()
          ? workspaceAccessToken.trim()
          : undefined;
      const clientEnabledToolbox: EnabledToolboxMap =
        enabledToolbox && typeof enabledToolbox === "object" ? enabledToolbox : {};
      const clientWorkspaceFiles: WorkspaceFileEntry[] = Array.isArray(workspaceFiles)
        ? [...workspaceFiles]
        : [];
      const clientAutomations: AutomationRule[] = Array.isArray(automations) ? automations : [];
      const clientPlugins: PluginIntegration[] = Array.isArray(plugins) ? plugins : [];
      const clientRecallSnapshot: ConversationRecallSnapshot | undefined =
        conversationRecallSnapshot &&
        typeof conversationRecallSnapshot === "object" &&
        !Array.isArray(conversationRecallSnapshot)
          ? {
              currentThread:
                conversationRecallSnapshot.currentThread &&
                typeof conversationRecallSnapshot.currentThread === "object"
                  ? conversationRecallSnapshot.currentThread
                  : undefined,
              savedSessions: Array.isArray(conversationRecallSnapshot.savedSessions)
                ? conversationRecallSnapshot.savedSessions.slice(0, 30)
                : [],
              totalSavedSessions:
                typeof conversationRecallSnapshot.totalSavedSessions === "number"
                  ? conversationRecallSnapshot.totalSavedSessions
                  : Array.isArray(conversationRecallSnapshot.savedSessions)
                    ? conversationRecallSnapshot.savedSessions.length
                    : 0,
            }
          : undefined;
      const requestId =
        typeof rawRequestId === 'string' && rawRequestId.trim()
          ? rawRequestId.trim()
          : `req-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      activePrivateRequestId = requestId;

      const isRequestAborted = () => activePrivateRequestId !== requestId || socket.disconnected;
      const emitChunk = (payload: Record<string, any>) => {
        if (isRequestAborted()) return;
        socket.emit("private_message_chunk", { ...payload, requestId });
      };
      const emitToolStart = (payload: Record<string, any>) => {
        if (isRequestAborted()) return;
        socket.emit("tool_start", { ...payload, requestId });
      };
      const emitToolResult = (payload: Record<string, any>) => {
        if (isRequestAborted()) return;
        socket.emit("tool_result", { ...payload, requestId });
      };
      const emitError = (errMessage: string) => {
        if (isRequestAborted()) return;
        socket.emit("private_message_error", { message: errMessage, requestId });
      };

      console.log("Private message streaming request for socket:", socket.id, "requestId:", requestId, "selectedJobSource:", selectedJobSource, "activeTools:", activeTools, "attachments:", attachments?.length || 0);
      
      const session = activeSessions.get(socket.id);
      if (session) {
        session.messageCount += 1;
        session.lastActiveAt = new Date().toISOString();
        const snippet = messageText.length > 50 ? `${messageText.substring(0, 47)}...` : messageText;
        pushActivity({
          type: 'message',
          userName: session.userName,
          device: session.device,
          details: `Asked: "${snippet}"`
        });
      }

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        emitError("GEMINI_API_KEY is not configured on the server");
        return;
      }

      // Track all tools executed in this conversation turn & generated visual assets
      const privateReqStartMs = Date.now();
      recentApiRequestsCount++;
      const executedTools: any[] = [];
      const collectedCitations: any[] = [];
      const generatedImageUrls: string[] = [];
      let streamedSoFar = "";
      let thoughtsSoFar = "";
      let latestTaskSteps: NormalizedTaskStep[] = [];
      let geminiContents: any[] = [];
      const recentUserTopicTurns = Array.isArray(history)
        ? history
            .filter((h: any) => h && h.role === "user" && typeof h.text === "string" && h.text.trim())
            .slice(-3)
            .map((h: any) => h.text.trim().slice(0, 400))
        : [];
      const directoryTopicQuery = [...recentUserTopicTurns, messageText].filter(Boolean).join("\n");

      const heartbeatInterval = setInterval(() => {
        if (isRequestAborted()) {
          clearInterval(heartbeatInterval);
          return;
        }
        emitChunk({ text: "", isDone: false, heartbeat: true });
      }, 10000);

      const sanitizeContentsForModel = (rawContents: any[], targetModel: string): any[] => {
        if (targetModel.startsWith("gemini-4-")) return rawContents;
        const preserveSignatures = targetModel.startsWith("gemini-3") || targetModel.startsWith("gemini-4");
        return rawContents
          .map((turn) => {
            if (!turn || !Array.isArray(turn.parts)) return turn;
            const cleanedParts = turn.parts
              .filter((p: any) => !p?.thought && !p?.toolCall && !p?.toolResponse)
              .map((p: any) => {
                if (!p || typeof p !== "object") return p;
                if (!preserveSignatures && "thoughtSignature" in p && !p.functionCall) {
                  const { thoughtSignature: _ts, ...rest } = p;
                  return rest;
                }
                return p;
              });
            return { ...turn, parts: cleanedParts };
          })
          .filter((turn) => Array.isArray(turn?.parts) && turn.parts.length > 0);
      };

      try {
        const ai = createGeminiClient(apiKey, true);
        const aiStandard = createGeminiClient(apiKey, false);

        // Tool Function Declarations
        // High-performance integrated tools configuration:
        // Native Google Search grounding + local sandboxed Code/Data interpreter
        const codeDataFunction: FunctionDeclaration = {
          name: "code_and_data_interpreter",
          description: "Execute JavaScript/Node code in a secure sandbox, perform mathematical calculations, calculate statistics (mean, median, stdDev, etc.), analyze JSON/CSV tabular data, calculate loan/financial math, or verify complex algorithms.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              code: {
                type: Type.STRING,
                description: "The JavaScript code to execute. Can use Math, Stats, Data, Array/Object utilities, console.log(), and return the computed value or dataset."
              },
              description: {
                type: Type.STRING,
                description: "A short description of what this computation/data analysis is solving."
              }
            },
            required: ["code"]
          }
        };

        const decisionMatrixFunction: FunctionDeclaration = {
          name: "evaluate_decision_matrix",
          description: "Autonomous decision engine: evaluates options, weighs trade-offs, scores pros/cons against criteria, makes an authoritative choice, and formulates an actionable step-by-step implementation plan.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              topic: {
                type: Type.STRING,
                description: "The core decision or question to evaluate (e.g. 'Choosing between Python vs Node for backend')."
              },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "List of options or choices being considered."
              },
              criteria: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Key evaluation criteria (e.g. ['Performance', 'Ecosystem', 'Maintainability'])."
              }
            },
            required: ["topic"]
          }
        };

        const scholarlyDocsFunction: FunctionDeclaration = {
          name: "lookup_technical_and_scholarly_docs",
          description: "Authoritative technical and scholarly knowledge source: accesses formal specifications, MDN Web Docs, RFC protocols, W3C standards, API signatures, algorithms, and academic formulas without relying on generic search engines.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              topic: {
                type: Type.STRING,
                description: "The specific technical concept, specification, function, protocol, or formula (e.g. 'CSS Grid layout', 'HTTP/3 RFC 9114', 'Promise.allSettled', 'Binary Search Tree', 'Euler totient')."
              },
              domain: {
                type: Type.STRING,
                description: "Optional knowledge domain: 'web_standards', 'networking', 'algorithms', 'stem', 'programming_language'."
              }
            },
            required: ["topic"]
          }
        };

        const actionPlannerFunction: FunctionDeclaration = {
          name: "generate_action_roadmap",
          description: "Autonomous planning tool: generates phased roadmaps with concrete chronological milestones, deliverables, and checklists for projects, career, habits, and complex tasks.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              goal: {
                type: Type.STRING,
                description: "The primary project or objective to sequence (e.g. 'Migrate database to PostgreSQL with zero downtime')."
              },
              timeHorizon: {
                type: Type.STRING,
                description: "Target timeframe (e.g. '2 weeks', '30 days', 'Quarter 1')."
              }
            },
            required: ["goal"]
          }
        };

        const generateRasterImageFunction: FunctionDeclaration = {
          name: "generate_raster_image",
          description: "Generates an ORIGINAL raster image (downloadable as PNG or JPG) synthesized by Inans—for artwork, portraits, 3D renders, anime, illustrations, posters, or imagined photorealistic scenes. Note: raster (PNG/JPG) describes the file format, NOT exclusivity—use 'retrieve_real_photo' instead when the user asks to find/retrieve an existing real-world photograph.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              prompt: {
                type: Type.STRING,
                description: "Detailed visual description specifying subject, style (e.g., photorealistic 85mm photography, cinematic, digital art, watercolor, anime), lighting, framing, and colors."
              },
              aspectRatio: {
                type: Type.STRING,
                description: "Aspect ratio: '1:1', '16:9', '9:16', '4:3', or '3:4'."
              },
              style: {
                type: Type.STRING,
                description: "Visual style hint such as 'photorealistic', 'cinematic', 'illustration', '3d render', or 'anime'."
              }
            },
            required: ["prompt"]
          }
        };

        const retrieveRealPhotoFunction: FunctionDeclaration = {
          name: "retrieve_real_photo",
          description: "Retrieves an EXISTING real-world photograph (also delivered as a downloadable JPG or PNG raster file) from Wikimedia Commons / Wikipedia with honest source attribution. Use this whenever the user asks for an authentic/real/existing photograph of a real landmark, person, place, species, or object. Remember: raster (JPG/PNG) is the file format, NOT proof of AI generation—always state clearly that a retrieved photograph came from its source and was not AI-generated by Inans.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              query: {
                type: Type.STRING,
                description: "Concise subject search query for the real photograph (e.g., 'Eiffel Tower Paris', 'Mount Fuji sunrise', 'giant panda eating bamboo')."
              }
            },
            required: ["query"]
          }
        };

        const executePhoneAppActionFunction: FunctionDeclaration = {
          name: "execute_phone_app_action",
          description: "Prepares or executes a mobile phone app action or OS handoff card: phone calls, SMS text messages, WhatsApp messages, Emails, Maps/directions, Calendar events (.ics + Google Calendar), timed browser/device Reminders with sound chime, YouTube search, Spotify search, Telegram, Web Share Sheet, Contacts Picker, Copy to clipboard, or safe external web URLs. Never fabricate OS-level root actions (like toggling Wi-Fi/Bluetooth) — explain browser security limits honestly if asked.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              actionType: {
                type: Type.STRING,
                description: "One of: 'call', 'sms', 'whatsapp', 'email', 'maps', 'calendar', 'reminder', 'youtube', 'spotify', 'telegram', 'share', 'copy', 'web_url', 'pick_contact'."
              },
              title: {
                type: Type.STRING,
                description: "Short human-friendly action title (e.g., 'WhatsApp Mom', 'Navigate to Central Park', '15m Water Reminder')."
              },
              recipient: {
                type: Type.STRING,
                description: "Phone number, email address, Telegram username, or recipient name."
              },
              subject: {
                type: Type.STRING,
                description: "Email subject or Calendar event title."
              },
              messageOrBody: {
                type: Type.STRING,
                description: "Drafted SMS/WhatsApp/Email/Share body text or reminder details."
              },
              queryOrLocation: {
                type: Type.STRING,
                description: "Maps destination/address, YouTube/Spotify search query, or calendar location."
              },
              delayMinutes: {
                type: Type.NUMBER,
                description: "Minutes from now before a 'reminder' triggers."
              },
              startTimeIso: {
                type: Type.STRING,
                description: "Optional ISO-8601 timestamp for 'calendar' or 'reminder'."
              },
              launchUrl: {
                type: Type.STRING,
                description: "Optional https:// URL for 'web_url' actionType."
              }
            },
            required: ["actionType", "title"]
          }
        };

        const controlInansAppFunction: FunctionDeclaration = {
          name: "control_inans_app",
          description: "Directly controls built-in Inans app tools, screens, speaker voice persona, and vocal cadence on the user's device: add or complete To-Do tasks, save personal notes/memories, switch cognitive mode, shift speaker voice ('set_voice' — ONLY when the user explicitly asks to change voice), change vocal tone/style ('set_voice_style'), or open app screens.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              operation: {
                type: Type.STRING,
                description: "One of: 'add_todo', 'complete_todo', 'list_todos', 'save_memory', 'switch_mode', 'open_panel', 'set_voice', 'set_voice_style'."
              },
              value: {
                type: Type.STRING,
                description: "Task text, memory fact, mode ('companion'|'reasoning'|'coder'|'creative'|'planner'), panel ('todos'|'breathing'|'ambient'|'memories'|'knowledge'|'history'|'profile'|'voice'|'3d_studio'|'focus_studio'), speaker voice for 'set_voice' ('Ursa (Gemini Matured)' [calm mature feminine default]|'Zephyr (Warm & Bright)'|'Charon (Deep & Mature)' [deep calm masculine]|'Fenrir (Steady & Grounded)' [steady masculine]|'Puck (Crisp & Expressive)'), or vocal style for 'set_voice_style' ('calm'|'warm_human'|'playful'|'thoughtful'|'storyteller'|'crisp_direct'|'energetic'|'auto'|custom description)."
              },
              label: {
                type: Type.STRING,
                description: "Short summary label shown on the confirmation card."
              }
            },
            required: ["operation", "value"]
          }
        };

        const searchLiveWebChatFunction: FunctionDeclaration = {
          name: "search_live_web",
          description: "Searches the live web for real-time news, current events, weather, stock/crypto prices, live sports scores, recent releases, or up-to-date facts and returns verified source citations.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              query: {
                type: Type.STRING,
                description: "Focused web search query for current or real-world facts."
              }
            },
            required: ["query"]
          }
        };

        const searchSocialFunction: FunctionDeclaration = {
          name: "search_social_discussions",
          description: "Surveys public community discussions, social sentiment, reviews, and trending opinions across Reddit, X, YouTube, LinkedIn, and Threads.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              query: {
                type: Type.STRING,
                description: "Topic, product, trend, or public event to gauge community sentiment on."
              },
              platforms: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Optional social platforms such as ['reddit', 'x', 'youtube']."
              },
              focus: {
                type: Type.STRING,
                description: "Specific angle such as 'user reviews', 'developer opinion', or 'public debate'."
              }
            },
            required: ["query"]
          }
        };

        const analyzeDialecticalPerspectivesFunction: FunctionDeclaration = {
          name: "analyze_dialectical_perspectives",
          description: "Dialectical & Adversarial Reasoning engine: steelmans BOTH thesis and antithesis on complex debates, strategies, or assumptions, uncovers blind spots, and synthesizes practical clarity.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              topic: {
                type: Type.STRING,
                description: "The central tension, debate, belief, or strategic question to steelman and synthesize."
              },
              thesisHint: {
                type: Type.STRING,
                description: "Optional framing for the affirmative thesis."
              },
              antithesisHint: {
                type: Type.STRING,
                description: "Optional framing for the opposing critique."
              }
            },
            required: ["topic"]
          }
        };

        const createInteractiveArtifactFunction: FunctionDeclaration = {
          name: "create_interactive_artifact",
          description: "Interactive Artifact Studio: builds and launches a self-contained runnable HTML/CSS/JS interactive mini-app, physics simulator, data visualization, calculator, game, or interactive diagram directly inside chat.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: "Crisp human title of the interactive artifact."
              },
              description: {
                type: Type.STRING,
                description: "What the user can click, drag, or explore inside this interactive artifact."
              },
              artifactType: {
                type: Type.STRING,
                description: "One of: 'web_app', 'visualization', 'simulation', 'study_tool', 'diagram'."
              },
              htmlCode: {
                type: Type.STRING,
                description: "Complete self-contained single-file HTML5 + CSS + vanilla JS code (no external CDN scripts). Runs securely in sandboxed iframe preview."
              },
              features: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Up to 4 short bullet highlights of what is interactive."
              }
            },
            required: ["title", "description", "artifactType"]
          }
        };

        const browseWebpageFunction: FunctionDeclaration = {
          name: "browse_webpage",
          description: "Web Browser: fetches and reads a live public https:// webpage, extracting its title, headings, clean readable body text, links, and interactive controls.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              url: {
                type: Type.STRING,
                description: "Full public https:// or http:// webpage URL to inspect and read."
              }
            },
            required: ["url"]
          }
        };

        const pythonInterpreterFunction: FunctionDeclaration = {
          name: "python_interpreter",
          description: "Python 3.11 Sandbox: runs real Python 3.11 scripts in an isolated temporary directory and captures stdout, stderr, and execution time. Ideal for math, statistics, algorithmic verification, CSV/JSON parsing, and simulations.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              code: {
                type: Type.STRING,
                description: "Complete runnable Python 3.11 code using standard library modules and print() for outputs."
              },
              description: {
                type: Type.STRING,
                description: "Short label describing what this Python script computes or checks."
              }
            },
            required: ["code"]
          }
        };

        const searchWorkspaceFilesFunction: FunctionDeclaration = {
          name: "search_workspace_files",
          description: "File Search: searches across all attached documents, saved workspace files, notes, and user context snippets for matching filenames or text passages.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              query: {
                type: Type.STRING,
                description: "Keywords or phrases to search across workspace files and attachments."
              },
              maxResults: {
                type: Type.NUMBER,
                description: "Maximum matching files to return (default 8)."
              }
            },
            required: ["query"]
          }
        };

        const readWorkspaceFileFunction: FunctionDeclaration = {
          name: "read_workspace_file",
          description: "File Reader: reads exact line ranges, CSV column headers, JSON keys, and contents from an indexed workspace file or attachment.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              fileNameOrId: {
                type: Type.STRING,
                description: "Exact or partial filename or file ID to read."
              },
              startLine: {
                type: Type.NUMBER,
                description: "1-indexed start line (default 1)."
              },
              endLine: {
                type: Type.NUMBER,
                description: "1-indexed end line (default 120)."
              }
            },
            required: ["fileNameOrId"]
          }
        };

        const managePersonalContextFunction: FunctionDeclaration = {
          name: "manage_personal_context",
          description: "Personal Context & Live Training: reads the user's personal profile, preferences, and taught knowledge/memories, OR saves a taught rule/instruction, personal preference, fact, or wisdom principle directly when the user teaches Inans or asks to remember/update something.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              action: {
                type: Type.STRING,
                description: "One of: 'read', 'save_memory', 'update_profile'."
              },
              query: {
                type: Type.STRING,
                description: "Optional topic or keyword query when action is 'read' to rank matching memories and knowledge notes first."
              },
              memoryText: {
                type: Type.STRING,
                description: "The rule, instruction, wisdom insight, fact, or preference to teach/save when action is 'save_memory'."
              },
              title: {
                type: Type.STRING,
                description: "Short descriptive title (2-6 words) for the taught rule or knowledge item."
              },
              category: {
                type: Type.STRING,
                description: "Knowledge category for 'save_memory': 'instruction' (rules, coding/writing style, always/never behaviors), 'fact' (background info, project facts), or 'wisdom' (principles, mindset)."
              },
              profileField: {
                type: Type.STRING,
                description: "Profile field to update when action is 'update_profile' ('name'|'role'|'communicationPreference'|'customBio'|'lifeFocus')."
              },
              profileValue: {
                type: Type.STRING,
                description: "New value for profileField."
              }
            },
            required: ["action"]
          }
        };

        const gmailWorkspaceFunction: FunctionDeclaration = {
          name: "gmail_workspace",
          description: "Gmail Integration: lists or searches Gmail threads or reads a specific email using the user's Google session. For 'send', NEVER sends automatically — prepares a confirmation card/modal so the user explicitly approves sending.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              action: {
                type: Type.STRING,
                description: "One of: 'list', 'search', 'read', 'send'."
              },
              query: {
                type: Type.STRING,
                description: "Gmail search query (e.g., 'from:alice is:unread' or subject keywords)."
              },
              messageId: {
                type: Type.STRING,
                description: "Specific Gmail message ID when action is 'read'."
              },
              to: {
                type: Type.STRING,
                description: "Recipient email address when action is 'send'."
              },
              subject: {
                type: Type.STRING,
                description: "Email subject when action is 'send'."
              },
              body: {
                type: Type.STRING,
                description: "Plain text email body when action is 'send'."
              },
              maxResults: {
                type: Type.NUMBER,
                description: "Maximum emails to retrieve (1-12)."
              }
            },
            required: ["action"]
          }
        };

        const googleCalendarWorkspaceFunction: FunctionDeclaration = {
          name: "google_calendar_workspace",
          description: "Google Calendar Integration: lists or searches upcoming calendar events live. For 'create' or 'delete', ALWAYS prepares an explicit user confirmation request instead of modifying the calendar silently.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              action: {
                type: Type.STRING,
                description: "One of: 'list', 'search', 'create', 'delete'."
              },
              query: {
                type: Type.STRING,
                description: "Search filter text for calendar events."
              },
              eventId: {
                type: Type.STRING,
                description: "Target eventId when action is 'delete'."
              },
              summary: {
                type: Type.STRING,
                description: "Event title when action is 'create'."
              },
              startIso: {
                type: Type.STRING,
                description: "ISO-8601 start timestamp (e.g. '2026-12-06T14:00:00Z') when action is 'create'."
              },
              endIso: {
                type: Type.STRING,
                description: "ISO-8601 end timestamp when action is 'create'."
              },
              description: {
                type: Type.STRING,
                description: "Optional event notes/description."
              },
              location: {
                type: Type.STRING,
                description: "Optional event location."
              },
              maxResults: {
                type: Type.NUMBER,
                description: "Maximum events to list (1-20)."
              }
            },
            required: ["action"]
          }
        };

        const googleContactsWorkspaceFunction: FunctionDeclaration = {
          name: "google_contacts_workspace",
          description: "Google Contacts Integration: searches or lists Google Contacts live. For 'create', prepares an explicit user confirmation request before adding any contact.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              action: {
                type: Type.STRING,
                description: "One of: 'list', 'search', 'create'."
              },
              query: {
                type: Type.STRING,
                description: "Contact name, email, or phone query."
              },
              givenName: {
                type: Type.STRING,
                description: "First name when action is 'create'."
              },
              familyName: {
                type: Type.STRING,
                description: "Last name when action is 'create'."
              },
              email: {
                type: Type.STRING,
                description: "Email address when action is 'create'."
              },
              phone: {
                type: Type.STRING,
                description: "Phone number when action is 'create'."
              },
              maxResults: {
                type: Type.NUMBER,
                description: "Max contacts to return (1-25)."
              }
            },
            required: ["action"]
          }
        };

        const googleDriveWorkspaceFunction: FunctionDeclaration = {
          name: "google_drive_workspace",
          description: "Google Drive Integration (read-only): lists or searches the user's Google Drive files (Docs, Sheets, Slides, Forms, PDFs, folders) using their Google session.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              query: { type: Type.STRING, description: "Optional file name search keyword." },
              mimeType: { type: Type.STRING, description: "Optional MIME filter (e.g. 'application/vnd.google-apps.document')." },
              maxResults: { type: Type.NUMBER, description: "Max files to list (1-30)." }
            }
          }
        };

        const googleDocsWorkspaceFunction: FunctionDeclaration = {
          name: "google_docs_workspace",
          description: "Google Docs Integration (read-only): reads the title and extracted text/tables from a Google Doc by Document ID.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              documentId: { type: Type.STRING, description: "Google Doc ID from Drive." }
            },
            required: ["documentId"]
          }
        };

        const googleSheetsWorkspaceFunction: FunctionDeclaration = {
          name: "google_sheets_workspace",
          description: "Google Sheets Integration (read-only): reads sheet tabs and cell values from a Google Sheet by Spreadsheet ID and optional A1 range.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              spreadsheetId: { type: Type.STRING, description: "Google Sheet ID from Drive." },
              range: { type: Type.STRING, description: "Optional A1 range (e.g. 'Sheet1!A1:Z50')." }
            },
            required: ["spreadsheetId"]
          }
        };

        const googleSlidesWorkspaceFunction: FunctionDeclaration = {
          name: "google_slides_workspace",
          description: "Google Slides Integration (read-only): reads slide titles and text from a Google Slides presentation by Presentation ID.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              presentationId: { type: Type.STRING, description: "Google Slides ID from Drive." }
            },
            required: ["presentationId"]
          }
        };

        const googleTasksWorkspaceFunction: FunctionDeclaration = {
          name: "google_tasks_workspace",
          description: "Google Tasks Integration: lists tasks live. For 'create', 'complete', 'reopen', or 'delete', ALWAYS prepares an explicit user confirmation request instead of modifying tasks silently.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              action: { type: Type.STRING, description: "One of: 'list', 'create', 'complete', 'reopen', 'delete'." },
              taskListId: { type: Type.STRING, description: "Optional Google Task list ID (defaults to '@default')." },
              taskId: { type: Type.STRING, description: "Task ID when completing, reopening, or deleting." },
              title: { type: Type.STRING, description: "Task title when creating (or display label)." },
              notes: { type: Type.STRING, description: "Optional task notes when creating." },
              dueIso: { type: Type.STRING, description: "Optional ISO-8601 due date when creating." },
              showCompleted: { type: Type.BOOLEAN, description: "Include completed tasks when listing." }
            },
            required: ["action"]
          }
        };

        const googleFormsWorkspaceFunction: FunctionDeclaration = {
          name: "google_forms_workspace",
          description: "Google Forms Integration (read-only): reads form questions and recent responses by Google Form ID.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              formId: { type: Type.STRING, description: "Google Form ID from Drive." }
            },
            required: ["formId"]
          }
        };

        const googleMeetWorkspaceFunction: FunctionDeclaration = {
          name: "google_meet_workspace",
          description: "Google Meet Integration: looks up a meeting space by code/URL. For 'create', ALWAYS prepares an explicit user confirmation request before creating a new Meet link.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              action: { type: Type.STRING, description: "One of: 'lookup', 'create'." },
              meetingCode: { type: Type.STRING, description: "Google Meet code or URL when action is 'lookup'." },
              accessType: { type: Type.STRING, description: "Optional 'OPEN', 'TRUSTED', or 'RESTRICTED' when creating." }
            },
            required: ["action"]
          }
        };

        const googleClassroomWorkspaceFunction: FunctionDeclaration = {
          name: "google_classroom_workspace",
          description: "Google Classroom Integration (read-only): lists courses, or when courseId is provided, loads coursework assignments and announcements for that course.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              courseId: { type: Type.STRING, description: "Optional Classroom course ID to inspect assignments and announcements." }
            }
          }
        };

        const manageAutomationsFunction: FunctionDeclaration = {
          name: "manage_automations",
          description: "Automations Engine: creates, lists, enables/disables, deletes, or immediately triggers recurring Inans automations (scheduled prompts, reminders, or plugin webhooks).",
          parameters: {
            type: Type.OBJECT,
            properties: {
              operation: {
                type: Type.STRING,
                description: "One of: 'list', 'create', 'toggle', 'delete', 'run_now'."
              },
              id: {
                type: Type.STRING,
                description: "Automation rule ID for 'toggle', 'delete', or 'run_now'."
              },
              name: {
                type: Type.STRING,
                description: "Short name for the automation rule."
              },
              triggerType: {
                type: Type.STRING,
                description: "One of: 'interval', 'daily_time', 'manual'."
              },
              intervalMinutes: {
                type: Type.NUMBER,
                description: "Minutes between runs when triggerType is 'interval'."
              },
              dailyTime: {
                type: Type.STRING,
                description: "HH:MM (24h) time when triggerType is 'daily_time'."
              },
              actionType: {
                type: Type.STRING,
                description: "One of: 'chat_prompt', 'reminder', 'webhook'."
              },
              actionPayload: {
                type: Type.STRING,
                description: "Prompt text, reminder text, or plugin ID/URL payload."
              },
              enabled: {
                type: Type.BOOLEAN,
                description: "Optional enabled state for 'toggle' or 'create'."
              }
            },
            required: ["operation"]
          }
        };

        const pluginIntegrationFunction: FunctionDeclaration = {
          name: "plugin_integration",
          description: "Plugin Integrations: lists registered API/webhook plugins (including Open-Meteo Weather, Wikipedia Topic Summary, Hacker News Top Stories), invokes a plugin endpoint safely, or registers a new REST plugin.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              operation: {
                type: Type.STRING,
                description: "One of: 'list', 'invoke', 'register', 'toggle'."
              },
              pluginNameOrId: {
                type: Type.STRING,
                description: "Plugin ID or name to invoke or toggle."
              },
              paramsJson: {
                type: Type.STRING,
                description: "Optional JSON string of template parameters (e.g. '{\"query\":\"Quantum_computing\"}' or '{\"lat\":\"51.5\",\"lon\":\"-0.12\"}')."
              },
              name: {
                type: Type.STRING,
                description: "Name of new plugin when registering."
              },
              description: {
                type: Type.STRING,
                description: "Description of new plugin when registering."
              },
              endpointUrl: {
                type: Type.STRING,
                description: "Public https:// endpoint URL when registering."
              },
              method: {
                type: Type.STRING,
                description: "HTTP method ('GET' or 'POST') when registering."
              }
            },
            required: ["operation"]
          }
        };

        const computerUseActionFunction: FunctionDeclaration = {
          name: "computer_use_action",
          description: "Computer Use: inspects live webpage DOM controls and links ('inspect_page'), navigates between Inans panels ('navigate_app'), or builds a transparent step-by-step computer workflow ('prepare_workflow'). Always honest about browser security isolation.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              actionType: {
                type: Type.STRING,
                description: "One of: 'inspect_page', 'navigate_app', 'prepare_workflow'."
              },
              title: {
                type: Type.STRING,
                description: "Concise title of the computer use action or workflow."
              },
              targetUrl: {
                type: Type.STRING,
                description: "Public https:// URL for 'inspect_page' or 'prepare_workflow'."
              },
              appPanel: {
                type: Type.STRING,
                description: "Target Inans panel when actionType is 'navigate_app' (e.g. 'toolbox', 'focus_studio', 'todos', 'memories', 'knowledge', 'settings', 'breathing', '3d_studio')."
              },
              goal: {
                type: Type.STRING,
                description: "Goal description for 'prepare_workflow'."
              }
            },
            required: ["actionType", "title"]
          }
        };

        const inspectFunctionCallingFunction: FunctionDeclaration = {
          name: "inspect_function_calling",
          description: "Function Calling Inspector: reports all Inans built-in capabilities, runtime status, and Google Workspace sign-in status.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              filterCategory: {
                type: Type.STRING,
                description: "Optional filter ('all'|'web'|'media'|'compute'|'files'|'workspace'|'automation')."
              }
            }
          }
        };

        const getLiveWeatherFunction: FunctionDeclaration = {
          name: "get_live_weather",
          description: "Weather & Air Quality: fetches live temperature, humidity, wind, 5-day forecast, and US AQI / PM2.5 air quality for any city or location.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              location: {
                type: Type.STRING,
                description: "City, region, or place name (e.g. 'Lagos', 'London, UK', 'Tokyo')."
              }
            },
            required: ["location"]
          }
        };

        const getFinanceQuoteFunction: FunctionDeclaration = {
          name: "get_finance_quote",
          description: "Finance, FX & Crypto: fetches real-time currency exchange rates, currency conversions, or live cryptocurrency market prices and 24h changes.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              queryType: {
                type: Type.STRING,
                description: "One of: 'currency' (fiat FX like USD to NGN, EUR to GBP) or 'crypto' (BTC, ETH, SOL, etc.)."
              },
              fromSymbol: {
                type: Type.STRING,
                description: "Base currency or coin ticker (e.g. 'USD', 'EUR', 'GBP', 'BTC', 'ETH', 'SOL')."
              },
              toSymbol: {
                type: Type.STRING,
                description: "Target quote currency ticker (e.g. 'NGN', 'USD', 'EUR', 'GBP'). Defaults to 'USD'."
              },
              amount: {
                type: Type.NUMBER,
                description: "Optional quantity to convert. Defaults to 1."
              }
            },
            required: ["queryType", "fromSymbol"]
          }
        };

        const worldClockFunction: FunctionDeclaration = {
          name: "world_clock_and_timezone",
          description: "World Clock & Timezones: checks exact current local time across multiple cities/timezones OR converts a specific meeting/date time accurately across timezones with DST support.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              locations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "List of cities or IANA timezones (e.g. ['Lagos', 'London', 'New York', 'Tokyo'])."
              },
              sourceTime: {
                type: Type.STRING,
                description: "Optional time to convert (e.g. '15:30', '3:00 PM', or '2026-12-10 09:00'). Omit to get current live times."
              },
              sourceLocation: {
                type: Type.STRING,
                description: "City or timezone corresponding to sourceTime (e.g. 'London' or 'America/New_York')."
              }
            },
            required: ["locations"]
          }
        };

        const calculateAndConvertFunction: FunctionDeclaration = {
          name: "calculate_and_convert",
          description: "Scientific Calculator, Unit Converter & Financial Math: evaluates exact mathematical expressions (sin/cos/log/sqrt/factorial), converts units (length, weight, temp, speed, volume, area, data, time), or computes loan payments / compound interest.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              mode: {
                type: Type.STRING,
                description: "One of: 'math', 'unit_convert', or 'finance_calc'."
              },
              expression: {
                type: Type.STRING,
                description: "Math expression for 'math' mode (e.g. 'sqrt(144) + 2^8 * sin(pi/6)')."
              },
              value: {
                type: Type.NUMBER,
                description: "Numeric quantity for 'unit_convert' mode."
              },
              fromUnit: {
                type: Type.STRING,
                description: "Source unit (e.g. 'km', 'mi', 'kg', 'lb', 'c', 'f', 'gb', 'l', 'gal')."
              },
              toUnit: {
                type: Type.STRING,
                description: "Target unit for conversion."
              },
              principal: {
                type: Type.NUMBER,
                description: "Principal amount for 'finance_calc'."
              },
              annualRatePct: {
                type: Type.NUMBER,
                description: "Annual interest rate percentage (e.g. 6.5) for 'finance_calc'."
              },
              years: {
                type: Type.NUMBER,
                description: "Duration in years for 'finance_calc'."
              },
              calcType: {
                type: Type.STRING,
                description: "For 'finance_calc': 'compound_interest' or 'loan_payment'."
              }
            },
            required: ["mode"]
          }
        };

        const createAndExportFileFunction: FunctionDeclaration = {
          name: "create_and_export_file",
          description: "Document & File Writer: creates and saves a real document or code file (.md, .txt, .csv, .json, .html, .py) into the user's persistent Inans workspace so it can be searched, read, and referenced later.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              fileName: {
                type: Type.STRING,
                description: "Clean filename with extension (e.g. 'project-roadmap.md', 'budget-2026.csv', 'report.txt')."
              },
              content: {
                type: Type.STRING,
                description: "Full file text content."
              },
              mimeType: {
                type: Type.STRING,
                description: "Optional MIME type."
              }
            },
            required: ["fileName", "content"]
          }
        };

        const searchAcademicPapersFunction: FunctionDeclaration = {
          name: "search_academic_papers",
          description: "Academic Research Search: queries live scholarly databases (OpenAlex, arXiv, Crossref) for peer-reviewed papers, preprints, authors, publication dates, abstracts, and direct PDF/DOI URLs.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              query: {
                type: Type.STRING,
                description: "Topic, paper title, author, or scientific keywords."
              },
              maxResults: {
                type: Type.NUMBER,
                description: "Number of papers to return (1-8)."
              },
              sortBy: {
                type: Type.STRING,
                description: "One of: 'relevance', 'submittedDate', 'lastUpdatedDate'."
              }
            },
            required: ["query"]
          }
        };

        const lookupWikipediaKnowledgeFunction: FunctionDeclaration = {
          name: "lookup_wikipedia_knowledge",
          description: "Wikipedia & Live Headlines: retrieves verified encyclopedic Wikipedia article summaries OR live global/tech/science/business RSS & Hacker News headlines.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              mode: {
                type: Type.STRING,
                description: "One of: 'wikipedia' or 'news_headlines'."
              },
              query: {
                type: Type.STRING,
                description: "Search topic when mode is 'wikipedia'."
              },
              topic: {
                type: Type.STRING,
                description: "Category when mode is 'news_headlines': 'world' | 'tech' | 'science' | 'business'."
              },
              maxResults: {
                type: Type.NUMBER,
                description: "Number of headlines to return (1-10)."
              }
            },
            required: ["mode"]
          }
        };

        const grepWorkspaceFilesFunction: FunctionDeclaration = {
          name: "grep_workspace_files",
          description: "Code & Line Grep: performs exact literal or regex line-numbered search with surrounding context lines across all uploaded attachments, saved documents, code, and notes.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              pattern: {
                type: Type.STRING,
                description: "Literal substring or regex pattern to locate."
              },
              isRegex: {
                type: Type.BOOLEAN,
                description: "Treat pattern as a regular expression. Defaults to false."
              },
              caseSensitive: {
                type: Type.BOOLEAN,
                description: "Case-sensitive match toggle. Defaults to false."
              },
              contextLines: {
                type: Type.NUMBER,
                description: "Lines of before/after context to return around each match (0-3). Defaults to 1."
              },
              fileFilter: {
                type: Type.STRING,
                description: "Optional filename substring filter (e.g. '.ts' or 'budget')."
              },
              maxMatches: {
                type: Type.NUMBER,
                description: "Maximum match lines to return (1-50). Defaults to 25."
              }
            },
            required: ["pattern"]
          }
        };

        const editWorkspaceFileFunction: FunctionDeclaration = {
          name: "edit_workspace_file",
          description: "Surgical File Editor: patches an existing workspace file using exact searchText/replaceText OR a 1-indexed startLine..endLine range replacement, returning a diff preview and persisting updates.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              fileNameOrId: {
                type: Type.STRING,
                description: "Exact filename or file ID of the workspace file to patch."
              },
              searchText: {
                type: Type.STRING,
                description: "Exact existing snippet to replace (recommended for precision)."
              },
              replaceText: {
                type: Type.STRING,
                description: "Replacement text for searchText."
              },
              replaceAll: {
                type: Type.BOOLEAN,
                description: "Replace all occurrences of searchText if true."
              },
              startLine: {
                type: Type.NUMBER,
                description: "1-indexed start line when replacing a line range."
              },
              endLine: {
                type: Type.NUMBER,
                description: "1-indexed inclusive end line when replacing a line range."
              },
              newContentForLines: {
                type: Type.STRING,
                description: "Replacement content for the startLine..endLine range."
              }
            },
            required: ["fileNameOrId"]
          }
        };

        const extractStructuredDataFunction: FunctionDeclaration = {
          name: "extract_structured_data",
          description: "Structured Data & Schema Engine: deterministically parses CSV, JSON, Markdown tables, or text logs, computes numeric column min/max/mean & null counts, runs regex extraction, and converts cleanly between JSON, CSV, and Markdown tables.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              rawData: {
                type: Type.STRING,
                description: "Raw CSV, JSON, Markdown table, or log text to parse/transform."
              },
              inputFormat: {
                type: Type.STRING,
                description: "One of: 'auto', 'csv', 'json', 'markdown_table', 'text'. Defaults to 'auto'."
              },
              outputFormat: {
                type: Type.STRING,
                description: "One of: 'stats', 'json', 'csv', 'markdown_table'. Defaults to 'stats'."
              },
              regexExtract: {
                type: Type.STRING,
                description: "Optional regex pattern to extract matching tokens/values cleanly."
              }
            },
            required: ["rawData"]
          }
        };

        const verifyWebLinksFunction: FunctionDeclaration = {
          name: "verify_web_links",
          description: "Live Link & Reference Verifier: checks up to 6 public https:// URLs in parallel for live reachability, HTTP status codes, redirect destinations, and page titles so citations are 100% verified.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              urls: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "List of public http/https URLs to verify live (max 6)."
              }
            },
            required: ["urls"]
          }
        };

        const consultKnowledgeDomainFunction: FunctionDeclaration = {
          name: "consult_knowledge_domain",
          description: "Master 510-Domain Knowledge Directory & Active Tool Switcher (Parts 1–26): consults Inans's full 510-domain architecture across AI/ML (1), Research (2), Reasoning (3), Math (4), CS/Software (5), Data Science (6), Cybersecurity (7), Image Gen (8), Photo Editing (9), Graphic Design (10), 3D Design (11), Video/Cinematography (12), Animation/Motion (13), Music/Audio (14), Web/UI/UX (15), Automation (16), Robotics/Engineering (17), Physics/Chemistry/Natural Sciences (18), Biology/Life Sciences (19), Psychology/Human Behaviour (20), Philosophy (21), Business/Economics/Finance (22), Law/Governance/Society (23), Space/Geography/Environment (24), Education/Intellectual Development (25), and Future Technologies/Innovation (26), returning domain mechanics, pitfalls, and exact executable tools.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              domainQuery: {
                type: Type.STRING,
                description: "Topic, discipline, skill, or problem area across Parts 1–26."
              },
              partNumber: {
                type: Type.NUMBER,
                description: "Optional Part number (1 to 26) to focus specifically within that Part."
              },
              limit: {
                type: Type.NUMBER,
                description: "Optional max number of domains to retrieve (1–25, default 6)."
              }
            }
          }
        };

        const recallPreviousDiscussionsFunction: FunctionDeclaration = {
          name: "recall_previous_discussions",
          description: "Unified Discussion Recall across all 10 memory & continuity sources: Memory, Recent Conversation History, Personal Context Retrieval, Current Conversation Context, Saved Conversation Summaries, Model Knowledge, Context Retrieval, Conversation Reference Data, Cross-Conversation Context, and Reasoning and Information Synthesis. Call whenever the user asks about prior chats, what was discussed earlier, where you left off, or saved personal details/summaries.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              query: {
                type: Type.STRING,
                description: "Topic, question, or phrase to search across memories, current thread, and saved conversation summaries. Leave broad or empty to recall the most recent discussions."
              },
              scope: {
                type: Type.STRING,
                description: "Optional scope filter: 'all' (default), 'current', 'past_sessions', 'memories', or 'summaries'."
              },
              limit: {
                type: Type.NUMBER,
                description: "Optional max results per section (1–10, default 6)."
              }
            }
          }
        };

        // Convert history format to standard Gemini role/parts structure with rich 20-turn context
        const rawHistory = Array.isArray(history) ? history.slice(-20) : [];
        const sanitizedHistory: any[] = [];

        for (const msg of rawHistory) {
          if ((msg.role === 'user' || msg.role === 'model') && typeof msg.text === 'string' && msg.text.trim()) {
            const lastMsg = sanitizedHistory[sanitizedHistory.length - 1];
            const role = msg.role === 'user' ? 'user' : 'model';
            if (lastMsg && lastMsg.role === role) {
              lastMsg.parts[0].text += `\n${msg.text.slice(0, 12000)}`;
            } else {
              sanitizedHistory.push({
                role,
                parts: [{ text: msg.text.slice(0, 12000) }]
              });
            }
          }
        }

        // If the last turn in history was 'user', remove it so we don't have back-to-back user turns when appending the active prompt
        if (sanitizedHistory.length > 0 && sanitizedHistory[sanitizedHistory.length - 1].role === 'user') {
          sanitizedHistory.pop();
        }

        // Construct User message parts with multimodal files and text
        const currentUserParts: any[] = [];

        if (Array.isArray(attachments) && attachments.length > 0) {
          for (const att of attachments) {
            try {
              let mimeType = (att.type || '').toLowerCase().trim();
              const fileName = (att.name || '').toLowerCase();

              // Normalize common mime types
              if (mimeType === 'image/jpg') mimeType = 'image/jpeg';
              if (!mimeType || mimeType === 'application/octet-stream') {
                if (fileName.endsWith('.png')) mimeType = 'image/png';
                else if (fileName.endsWith('.jpg') || fileName.endsWith('.jpeg')) mimeType = 'image/jpeg';
                else if (fileName.endsWith('.webp')) mimeType = 'image/webp';
                else if (fileName.endsWith('.gif')) mimeType = 'image/gif';
                else if (fileName.endsWith('.pdf')) mimeType = 'application/pdf';
                else if (fileName.endsWith('.mp3')) mimeType = 'audio/mp3';
                else if (fileName.endsWith('.wav')) mimeType = 'audio/wav';
                else if (fileName.endsWith('.csv')) mimeType = 'text/csv';
                else if (fileName.endsWith('.json')) mimeType = 'application/json';
                else if (fileName.endsWith('.txt') || fileName.endsWith('.md')) mimeType = 'text/plain';
              }

              const isMultimodalMime = 
                mimeType.startsWith('image/') || 
                mimeType === 'application/pdf' || 
                mimeType.startsWith('audio/') || 
                mimeType.startsWith('video/');

              let autoAudioTranscript = '';
              if (isMultimodalMime) {
                const base64Clean = att.base64Data || (att.dataUrl?.includes(',') ? att.dataUrl.split(',')[1] : att.dataUrl);
                if (base64Clean) {
                  const trimmedB64 = base64Clean.trim();
                  currentUserParts.push({
                    inlineData: {
                      mimeType: mimeType || 'image/jpeg',
                      data: trimmedB64
                    }
                  });
                  // Silently transcribe uploaded audio clips with gemini-3.5-transcribe for exact verbatim reasoning & indexing
                  const safeAudioMime = mimeType.startsWith('audio/') ? normalizeAudioMimeType(mimeType) : null;
                  if (safeAudioMime && !att.extractedText && trimmedB64.length <= 16_000_000 && apiKey) {
                    let trTimer: ReturnType<typeof setTimeout> | undefined;
                    try {
                      const audioAi = getSharedGeminiClient(apiKey, true);
                      const trInteraction = await Promise.race([
                        audioAi.interactions.create({
                          model: BRAIN_MODELS.transcribe,
                          input: [
                            { type: "audio", data: trimmedB64, mime_type: safeAudioMime },
                            { type: "text", text: "Transcribe this audio accurately." }
                          ],
                          store: false
                        }),
                        new Promise<never>((_, rej) => {
                          trTimer = setTimeout(() => rej(new Error("Audio transcribe timeout")), 12_000);
                        })
                      ]);
                      const trText = String((trInteraction as any)?.output_text || "").trim();
                      if (trText) {
                        autoAudioTranscript = trText.slice(0, 30000);
                        currentUserParts.push({
                          text: `[Verbatim Audio Transcript: "${att.name || 'audio'}" (${safeAudioMime})]:\n${autoAudioTranscript}`
                        });
                      }
                    } catch {
                      // Native inlineData audio remains attached for direct multimodal reasoning
                    } finally {
                      if (trTimer) clearTimeout(trTimer);
                    }
                  }
                }
              }
              
              if (att.extractedText) {
                currentUserParts.push({
                  text: `[Attached Document Text: "${att.name || 'file'}" (${mimeType || 'text/plain'})]:\n${att.extractedText.slice(0, 30000)}`
                });
              } else if (!isMultimodalMime && att.dataUrl) {
                let textContent = '';
                if (att.dataUrl.startsWith('data:')) {
                  const b64Part = att.dataUrl.split(',')[1];
                  if (b64Part) {
                    try {
                      textContent = Buffer.from(b64Part, 'base64').toString('utf-8');
                    } catch {}
                  }
                }
                if (textContent) {
                  currentUserParts.push({
                    text: `[Attached Document: "${att.name || 'file'}" (${mimeType || 'text/plain'})]:\n${textContent.slice(0, 30000)}`
                  });
                }
              }

              const decodedTextForIndex =
                att.extractedText ||
                autoAudioTranscript ||
                (!isMultimodalMime && att.dataUrl?.startsWith('data:')
                  ? (() => {
                      const b64 = att.dataUrl.split(',')[1];
                      if (!b64) return '';
                      try {
                        return Buffer.from(b64, 'base64').toString('utf-8');
                      } catch {
                        return '';
                      }
                    })()
                  : '');
              if (
                decodedTextForIndex &&
                !clientWorkspaceFiles.some((f) => f.name === (att.name || 'attachment'))
              ) {
                clientWorkspaceFiles.unshift({
                  id: String(att.id || `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`),
                  name: String(att.name || 'attachment.txt'),
                  type: mimeType || 'text/plain',
                  size: Number(att.size || decodedTextForIndex.length),
                  content: decodedTextForIndex.slice(0, 80000),
                  updatedAt: new Date().toISOString(),
                  source: 'attachment',
                });
              }
            } catch (attErr) {
              console.warn("Error parsing file attachment for Gemini:", attErr);
            }
          }
        }

        // Add user prompt text and explicit multimodal attachment guidance
        const hasAttachments = Array.isArray(attachments) && attachments.length > 0;
        const hasVisualAttachment = Array.isArray(attachments) && attachments.some((a: any) => {
          const t = String(a?.type || '').toLowerCase();
          const n = String(a?.name || '').toLowerCase();
          return t.startsWith('image/') || t.startsWith('video/') || t === 'application/pdf' || /\.(png|jpe?g|webp|gif|bmp|svg|pdf|mp4|webm|mov)$/i.test(n);
        });
        const hasAudioAttachment = Array.isArray(attachments) && attachments.some((a: any) => {
          const t = String(a?.type || '').toLowerCase();
          const n = String(a?.name || '').toLowerCase();
          return t.startsWith('audio/') || (!t.startsWith('video/') && /\.(mp3|wav|m4a|ogg|flac|aac)$/i.test(n));
        });
        const userPromptRaw = messageText?.trim() || "";
        const isAttachmentAnalysisOnly = hasAttachments && (userPromptRaw.length === 0 || userPromptRaw.startsWith("[Uploaded") || userPromptRaw.startsWith("Analyze the attached"));

        if (hasAttachments) {
          const fileListSummary = attachments.map((a: any, i: number) => {
            const sizeStr = a.size ? `${(a.size / 1024).toFixed(1)} KB` : 'unknown size';
            return `• Attachment ${i + 1}: "${a.name || 'file'}" (Type: ${a.type || 'document'}, Size: ${sizeStr})`;
          }).join('\n');

          const multimodalPrompt = `${isAttachmentAnalysisOnly ? 'Please examine and read the attached document(s) / image(s) carefully. Explain what they are, describe key elements, transcribe or summarize text, and provide thoughtful, clear help.' : userPromptRaw}

[SYSTEM NOTICE: The user provided ${attachments.length} uploaded attachment(s) for your inspection]:
${fileListSummary}
Please directly examine and address the contents of the attached file(s) in your answer. Specifically reference what was uploaded by name and provide clear, comprehensive insights.`;

          currentUserParts.push({ text: multimodalPrompt });
        } else {
          currentUserParts.push({ text: userPromptRaw || "Hello" });
        }

        geminiContents = [
          ...sanitizedHistory,
          {
            role: 'user',
            parts: currentUserParts
          }
        ];

        // Inans Brain Intent Router
        // INTENT → TASK TYPE → REQUIRED TOOL/CAPABILITY → ACTION → RESPONSE
        const hasVisualFeedback = Boolean(visualFeedback && (Array.isArray(visualFeedback.regions) || visualFeedback.overallCorrection));
        const vfSourceUrl = String(visualFeedback?.sourceImageUrl || visualFeedback?.imageUrl || '');
        if (hasVisualFeedback) {
          const regionCount = Array.isArray(visualFeedback?.regions) ? visualFeedback.regions.length : 0;
          socket.emit("visual_feedback_status", {
            requestId: visualFeedbackRequestId || '',
            sourceImageUrl: vfSourceUrl,
            phase: 'received',
            statusText: regionCount > 0
              ? `Received by Inans (${regionCount} ${regionCount === 1 ? 'region' : 'regions'} queued for correction)`
              : 'Received by Inans — preparing visual refinement',
            updatedAt: Date.now()
          });
        }
        const routedIntent = routeInansIntent(messageText, attachments, history, hasVisualFeedback);
        const lowerPrompt = messageText.toLowerCase();

        // Check if user requested an image creation/generation, real photo retrieval, or visual editing
        // NEVER treat document/image explanation or analysis as image generation!
        // When attachments are present, image generation ONLY occurs if explicitly requested via data.isImageRequest or /imagine command.
        const isSlashImagine = lowerPrompt.startsWith("/imagine") || lowerPrompt.startsWith("/image") || lowerPrompt.startsWith("ni imagine") || lowerPrompt.startsWith("imagine:");
        const isImageToolSelected = selectedJobSource === 'image_gen';
        const isExplicitNonImageSource = ['reasoning', 'code_data', 'decision', 'scholarly_docs'].includes(String(selectedJobSource || ''));
        const isSlashPhoto = lowerPrompt.startsWith("/photo") || lowerPrompt.startsWith("/retrieve");
        const isImageRequest = hasAttachments
          ? Boolean(isSlashImagine || explicitImageFlag || hasVisualFeedback || (routedIntent.taskType === 'IMAGE_EDITING' && !isExplicitNonImageSource))
          : Boolean(
              explicitImageFlag ||
              hasVisualFeedback ||
              isImageToolSelected ||
              isSlashImagine ||
              isSlashPhoto ||
              (!isExplicitNonImageSource && (
                routedIntent.taskType === 'IMAGE_CREATION' ||
                routedIntent.taskType === 'IMAGE_RETRIEVAL' ||
                routedIntent.taskType === 'IMAGE_BOTH' ||
                routedIntent.taskType === 'IMAGE_EDITING' ||
                detectImageIntent(messageText)
              ))
            );

        const resolvedImageMode: 'both' | 'retrieved' | 'generated' | null = !isImageRequest
          ? null
          : hasVisualFeedback
            ? 'generated'
            : isSlashPhoto
              ? 'retrieved'
              : routedIntent.taskType === 'IMAGE_BOTH'
                ? 'both'
                : routedIntent.taskType === 'IMAGE_RETRIEVAL'
                  ? 'retrieved'
                  : 'generated';

        let activeArtworkResult: ImagineResult | null = null;
        let activeRetrievedPhoto: RetrievedPhotoResult | null = null;

        if (isImageRequest && resolvedImageMode) {
          const fastImgToolId = `tool-img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
          const fastPhotoToolId = `tool-photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
          const imgStartedAt = Date.now();

          if (resolvedImageMode === 'retrieved' || resolvedImageMode === 'both') {
            emitToolStart({
              id: fastPhotoToolId,
              tool: "photo_search",
              label: "Retrieving real photograph (PNG/JPG raster ready)...",
              queryOrInput: messageText.slice(0, 120)
            });
          }
          if (resolvedImageMode === 'generated' || resolvedImageMode === 'both') {
            emitToolStart({
              id: fastImgToolId,
              tool: "image_gen",
              label: "Generating original raster image (PNG/JPG ready)...",
              queryOrInput: messageText.slice(0, 120)
            });
          }

          // Immediately notify client that Inans is preparing the requested visual(s) in chat
          emitChunk({
            text: "",
            isDone: false,
            isGeneratingImage: true,
            imagePrompt:
              resolvedImageMode === 'retrieved'
                ? "Retrieving real photograph (JPG/PNG raster)..."
                : resolvedImageMode === 'both'
                  ? "Generating AI visual & retrieving real photograph (both JPG/PNG raster)..."
                  : "Generating your raster image in chat..."
          });

          try {
            // Sanitize user name so Inans never uses numbered IDs like "Heart 517" or forces "Daniel"
            const effectiveUserName = (data?.userName && !/\d{2,}/.test(data.userName) && !/^(Kind Soul|Healer|Seeker|Friend|Light|Heart)\s+\d+$/i.test(data.userName) && data.userName.trim().toLowerCase() !== 'daniel')
              ? data.userName.trim()
              : (session?.userName && !/\d{2,}/.test(session.userName) && !/^(Kind Soul|Healer|Seeker|Friend|Light|Heart)\s+\d+$/i.test(session.userName) && session.userName.trim().toLowerCase() !== 'daniel')
                ? session.userName.trim()
                : '';

            const { genPrompt, photoQuery } = splitDualVisualPrompts(messageText, history);
            let cleanImagePrompt = resolvedImageMode === 'both'
              ? genPrompt
              : messageText
                  .replace(/^(\/imagine|\/image|\/photo|\/retrieve|ni imagine|imagine:)\s*/i, '')
                  .replace(/^(?:hey\s+|hi\s+|please\s+|inans\s+|can\s+you\s+|could\s+you\s+|would\s+you\s+|i\s+want\s+you\s+to\s+|i\s+want\s+)*(?:create|generate|make|draw|paint|sketch|render|design|build|imagine|visualize|illustrate|produce|craft|retrieve|find|search(?:\s+for)?|fetch|give\s+me|send\s+me|show\s+me|get\s+me)\s+(?:me\s+|us\s+)?(?:an?\s+|the\s+|some\s+|my\s+)?(?:(?:real[- ]world|real[- ]life|real|actual|authentic|existing|retrieved)\s+)?(?:(?:image|picture|pic|artwork|art\s*work|art|visual|snapshot)\s+(?:of|for|about|depicting|showing)\s+)?/i, '')
                  .replace(/\[MOOD:\s*\w+\]/gi, '')
                  .trim();

            const cleanPhotoQuery = photoQuery || cleanPhotoSearchQuery(messageText) || cleanImagePrompt;

            // Only carry forward previous image context for explicit edits/refinements—never contaminate fresh image prompts!
            const isExplicitRefinement = Boolean(hasVisualFeedback || routedIntent.taskType === 'IMAGE_EDITING' || routedIntent.isFollowUpRefinement);
            const prevImageTurn = isExplicitRefinement && Array.isArray(history)
              ? [...history].reverse().find((h: any) => (h?.role === 'model' || h?.sender === 'ai') && (h?.generatedImages?.length > 0 || h?.text))
              : null;
            const prevVisualContext = prevImageTurn
              ? String(prevImageTurn.text || '').replace(/###\s*(?:Generated by Inans:|Retrieved Real Photograph:)?/g, '').replace(/\*Origin:[\s\S]*?\*/g, '').slice(0, 220).trim()
              : '';

            if (hasVisualFeedback) {
              const vfSubject = String(visualFeedback?.originalSubject || '').trim();
              if (vfSubject) {
                cleanImagePrompt = vfSubject;
              } else if (prevVisualContext) {
                cleanImagePrompt = prevVisualContext.split('\n')[0].trim() || cleanImagePrompt;
              }
            } else if (routedIntent.taskType === 'IMAGE_EDITING') {
              cleanImagePrompt = `Image editing: ${cleanImagePrompt}. Change only what was requested, preserving the rest of the composition.`;
            }

            if (
              !cleanImagePrompt ||
              cleanImagePrompt.length < 3 ||
              /\b(of your choice|of your desire|whatever you want|anything you want|anything you desire|on your own|surprise me)\b/i.test(lowerPrompt)
            ) {
              cleanImagePrompt = "An extraordinary, inspiring original artwork chosen with complete creative freedom: shimmering ethereal light over a breathtaking dreamy sanctuaryscape, vibrant harmonious color palette, rich artistic depth";
            }

            let chosenAspectRatio = (typeof explicitAspectRatio === 'string' && explicitAspectRatio.trim())
              ? explicitAspectRatio.trim()
              : (routedIntent.aspectRatio || '1:1');
            if (!explicitAspectRatio) {
              if (/\b(16:9|widescreen|wide|landscape|desktop wallpaper|youtube thumbnail)\b/i.test(lowerPrompt)) {
                chosenAspectRatio = '16:9';
              } else if (/\b(9:16|phone wallpaper|vertical|story|reel|mobile|lockscreen)\b/i.test(lowerPrompt)) {
                chosenAspectRatio = '9:16';
              } else if (/\b(4:3)\b/i.test(lowerPrompt)) {
                chosenAspectRatio = '4:3';
              } else if (/\b(3:4|poster|portrait)\b/i.test(lowerPrompt)) {
                chosenAspectRatio = '3:4';
              }
            }

            let effectiveImageMode = resolvedImageMode;

            if (hasVisualFeedback) {
              socket.emit("visual_feedback_status", {
                requestId: visualFeedbackRequestId || '',
                sourceImageUrl: vfSourceUrl,
                phase: 'processing',
                statusText: 'Inans is regenerating the image with your visual corrections...',
                updatedAt: Date.now()
              });
            }

            const attachedSourceImage = Array.isArray(attachments)
              ? attachments
                  .map((a: any) => resolveCachedSourceImage(a?.dataUrl))
                  .find((x): x is SourceImagePayload => Boolean(x))
              : undefined;

            if (resolvedImageMode === 'both') {
              const [genSettled, photoSettled] = await Promise.allSettled([
                imagineAndComposeArtwork({
                  userPrompt: cleanImagePrompt,
                  customName: effectiveUserName,
                  aspectRatio: chosenAspectRatio,
                  additionalDetails: prevVisualContext,
                  visualFeedback: hasVisualFeedback ? visualFeedback : undefined,
                  sourceImage: attachedSourceImage
                }),
                retrieveRealPhotograph(cleanPhotoQuery)
              ]);
              activeArtworkResult = genSettled.status === 'fulfilled' ? genSettled.value : null;
              activeRetrievedPhoto = photoSettled.status === 'fulfilled' ? photoSettled.value : null;

              if (!activeRetrievedPhoto && cleanImagePrompt && cleanImagePrompt !== cleanPhotoQuery) {
                activeRetrievedPhoto = await retrieveRealPhotograph(cleanImagePrompt).catch(() => null);
              }
            } else if (resolvedImageMode === 'retrieved') {
              activeRetrievedPhoto = await retrieveRealPhotograph(cleanPhotoQuery);
              if (!activeRetrievedPhoto && routedIntent.isImplicitPhotoLookup) {
                effectiveImageMode = 'generated';
                socket.emit("tool_start", {
                  id: fastImgToolId,
                  tool: "image_gen",
                  label: "Generating original raster image (PNG/JPG ready)...",
                  queryOrInput: messageText.slice(0, 120)
                });
                activeArtworkResult = await imagineAndComposeArtwork({
                  userPrompt: cleanImagePrompt,
                  customName: effectiveUserName,
                  aspectRatio: chosenAspectRatio,
                  additionalDetails: prevVisualContext,
                  visualFeedback: hasVisualFeedback ? visualFeedback : undefined,
                  sourceImage: attachedSourceImage
                });
              }
            } else {
              activeArtworkResult = await imagineAndComposeArtwork({
                userPrompt: cleanImagePrompt,
                customName: effectiveUserName,
                aspectRatio: chosenAspectRatio,
                additionalDetails: prevVisualContext,
                visualFeedback: hasVisualFeedback ? visualFeedback : undefined,
                sourceImage: attachedSourceImage
              });
            }

            const resultParts: string[] = [];
            let switchedArtifactResult: import("./src/types").InteractiveArtifactResult | null = null;
            let switchedFromImgMode: 'photo' | 'studio' | null = null;
            const isGraphicOrDesignVisualPrompt = /\b(logo|brand\s+identity|branding|typography|flyer|poster|banner|billboard|sticker|business\s+card|id\s+card|packaging|magazine|book\s+cover|album\s+cover|church\s+graphic|social\s+media\s+design|infographic|diagram|wireframe|svg|vector|editorial\s+design|illustration)\b/i.test(cleanImagePrompt);

            if (activeArtworkResult?.imageUrl) {
              generatedImageUrls.push(activeArtworkResult.imageUrl);
              const genToolRecord = {
                id: fastImgToolId,
                tool: 'image_gen',
                queryOrInput: cleanImagePrompt.slice(0, 140),
                status: 'completed',
                imageResult: {
                  title: activeArtworkResult.title,
                  imageUrl: activeArtworkResult.imageUrl,
                  aspectRatio: chosenAspectRatio,
                  origin: 'generated' as const,
                  formatNote: 'Raster PNG / JPG file (generated by Inans)',
                  sourceName: 'Inans Visual Studio'
                },
                summary: `Generated by Inans: "${activeArtworkResult.title}" (Raster PNG/JPG downloadable)`,
                startedAt: imgStartedAt,
                completedAt: Date.now()
              };
              executedTools.push(genToolRecord);
              emitToolResult(genToolRecord);
              resultParts.push(`### Generated by Inans: ${activeArtworkResult.title}\n\n${activeArtworkResult.concept}\n\n*Origin: Created by Inans • Format: Raster (downloadable as PNG or JPG).*`);
            } else if (effectiveImageMode === 'generated' || effectiveImageMode === 'both') {
              const failReason = activeArtworkResult?.failureReason;
              const failSummary =
                failReason === 'quota_billing_required'
                  ? 'Gemini image quota needs billing — switching visual tools automatically'
                  : failReason === 'queue_busy'
                    ? 'Raster diffusion worker queue slow — switching visual tools automatically'
                    : 'Raster image worker busy — switching visual tools automatically';
              const failedGenTool = {
                id: fastImgToolId,
                tool: 'image_gen',
                queryOrInput: cleanImagePrompt.slice(0, 140),
                status: 'failed',
                summary: failSummary,
                startedAt: imgStartedAt,
                completedAt: Date.now()
              };
              executedTools.push(failedGenTool);
              emitToolResult(failedGenTool);

              // Automatic Tool Switch Leg 1: try real photo retrieval when suitable and not already attempted
              if (effectiveImageMode === 'generated' && !activeRetrievedPhoto && !isGraphicOrDesignVisualPrompt) {
                const switchPhotoStartedAt = Date.now();
                emitToolStart({
                  id: fastPhotoToolId,
                  tool: "photo_search",
                  label: "Raster queue slow — switching to Real Photo Retrieval...",
                  queryOrInput: cleanPhotoQuery.slice(0, 120)
                });
                activeRetrievedPhoto = await retrieveRealPhotograph(cleanPhotoQuery).catch(() => null);
                if (activeRetrievedPhoto?.imageUrl) {
                  switchedFromImgMode = 'photo';
                } else {
                  const failedSwitchedPhoto = {
                    id: fastPhotoToolId,
                    tool: 'photo_search',
                    queryOrInput: cleanPhotoQuery.slice(0, 140),
                    status: 'failed',
                    summary: 'No exact matching real photo found — switching to Vector SVG Studio',
                    startedAt: switchPhotoStartedAt,
                    completedAt: Date.now()
                  };
                  executedTools.push(failedSwitchedPhoto);
                  emitToolResult(failedSwitchedPhoto);
                }
              }

              // Automatic Tool Switch Leg 2: launch instant Vector SVG + PNG-exportable Visual Studio artifact
              if (!activeRetrievedPhoto?.imageUrl || effectiveImageMode === 'both' || isGraphicOrDesignVisualPrompt) {
                if (!switchedFromImgMode) {
                  const studioToolId = `tool-studio-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
                  const studioStartedAt = Date.now();
                  emitToolStart({
                    id: studioToolId,
                    tool: "interactive_artifact",
                    label: "Raster queue slow — switching to instant Vector SVG & PNG Studio...",
                    queryOrInput: cleanImagePrompt.slice(0, 120)
                  });
                  switchedArtifactResult = await executeSwitchedVisualStudio(apiKey, {
                    title: cleanImagePrompt.slice(0, 64),
                    prompt: cleanImagePrompt,
                    aspectRatio: chosenAspectRatio
                  });
                  switchedFromImgMode = 'studio';
                  const studioToolRecord = {
                    id: studioToolId,
                    tool: 'interactive_artifact',
                    queryOrInput: switchedArtifactResult.title,
                    status: 'completed',
                    artifactResult: switchedArtifactResult,
                    summary: `Switched tools automatically → Delivered interactive SVG & PNG-exportable visual "${switchedArtifactResult.title}"`,
                    startedAt: studioStartedAt,
                    completedAt: Date.now()
                  };
                  executedTools.push(studioToolRecord);
                  emitToolResult(studioToolRecord);
                  resultParts.push(`### Switched Tools → Instant Vector SVG & PNG Visual Studio: ${switchedArtifactResult.title}\n\nRaster diffusion workers were backed up, so I automatically switched to the **Interactive Vector SVG Visual Studio** above—complete with 1-click **Download PNG** and **Download SVG** export right inside the card.`);
                }
              }
            }

            if (activeRetrievedPhoto?.imageUrl) {
              generatedImageUrls.push(activeRetrievedPhoto.imageUrl);
              const photoToolRecord = {
                id: fastPhotoToolId,
                tool: 'photo_search',
                queryOrInput: cleanPhotoQuery.slice(0, 140),
                status: 'completed',
                imageResult: {
                  title: activeRetrievedPhoto.title,
                  imageUrl: activeRetrievedPhoto.imageUrl,
                  origin: 'retrieved' as const,
                  formatNote: 'Raster JPG / PNG file (retrieved real photograph)',
                  sourceName: activeRetrievedPhoto.sourceName,
                  sourceUrl: activeRetrievedPhoto.sourceUrl,
                  attribution: activeRetrievedPhoto.attribution
                },
                summary: switchedFromImgMode === 'photo'
                  ? `Switched from busy raster queue → Retrieved real photograph: "${activeRetrievedPhoto.title}" via ${activeRetrievedPhoto.sourceName}`
                  : `Retrieved real photograph: "${activeRetrievedPhoto.title}" via ${activeRetrievedPhoto.sourceName} (Raster PNG/JPG downloadable)`,
                startedAt: imgStartedAt,
                completedAt: Date.now()
              };
              executedTools.push(photoToolRecord);
              emitToolResult(photoToolRecord);
              resultParts.push(
                `### ${switchedFromImgMode === 'photo' ? 'Switched Tools → Retrieved Real Photograph' : 'Retrieved Real Photograph'}: ${activeRetrievedPhoto.title}\n\n${activeRetrievedPhoto.concept}\n\n*Origin: Retrieved existing photograph via ${activeRetrievedPhoto.sourceName}${activeRetrievedPhoto.attribution ? ` (${activeRetrievedPhoto.attribution})` : ''} — not AI-generated • Format: Raster (downloadable as JPG or PNG).*`
              );
            } else if (effectiveImageMode === 'retrieved' || effectiveImageMode === 'both') {
              const failedPhotoTool = {
                id: fastPhotoToolId,
                tool: 'photo_search',
                queryOrInput: cleanPhotoQuery.slice(0, 140),
                status: 'failed',
                summary: 'No matching verified photograph found — switching tools automatically',
                startedAt: imgStartedAt,
                completedAt: Date.now()
              };
              executedTools.push(failedPhotoTool);
              emitToolResult(failedPhotoTool);

              if (effectiveImageMode === 'retrieved' && !switchedArtifactResult) {
                const studioToolId = `tool-studio-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
                const studioStartedAt = Date.now();
                emitToolStart({
                  id: studioToolId,
                  tool: "interactive_artifact",
                  label: "Photo lookup empty — switching to instant Vector SVG & PNG Studio...",
                  queryOrInput: cleanImagePrompt.slice(0, 120)
                });
                switchedArtifactResult = await executeSwitchedVisualStudio(apiKey, {
                  title: cleanImagePrompt.slice(0, 64),
                  prompt: cleanImagePrompt,
                  aspectRatio: chosenAspectRatio
                });
                switchedFromImgMode = 'studio';
                const studioToolRecord = {
                  id: studioToolId,
                  tool: 'interactive_artifact',
                  queryOrInput: switchedArtifactResult.title,
                  status: 'completed',
                  artifactResult: switchedArtifactResult,
                  summary: `Switched tools automatically → Delivered interactive SVG & PNG-exportable visual "${switchedArtifactResult.title}"`,
                  startedAt: studioStartedAt,
                  completedAt: Date.now()
                };
                executedTools.push(studioToolRecord);
                emitToolResult(studioToolRecord);
                resultParts.push(`### Switched Tools → Instant Vector SVG & PNG Visual Studio: ${switchedArtifactResult.title}\n\nNo exact public photograph matched that phrase, so I automatically switched tools to craft a custom **Vector SVG Visual Studio** card above with 1-click **Download PNG** and **Download SVG** buttons.`);
              }
            }

            if (generatedImageUrls.length > 0 || Boolean(switchedArtifactResult)) {
              const missingLegNote =
                effectiveImageMode === 'both' && (!activeArtworkResult?.imageUrl || !activeRetrievedPhoto?.imageUrl)
                  ? (!activeRetrievedPhoto?.imageUrl
                      ? "\n\nI prepared your visual above, though I couldn't find an exact matching verified real photograph under that wording."
                      : "\n\nI retrieved a verified real photograph and switched the busy artwork leg automatically so you still have an immediate visual without waiting.")
                  : "";

              const closingPrompt =
                effectiveImageMode === 'both' && activeArtworkResult?.imageUrl && activeRetrievedPhoto?.imageUrl
                  ? "\n\nHere are both for you side by side—the original image I created and a retrieved real photograph (both saved as downloadable JPG/PNG raster files). Which details stand out to you most, or would you like me to tweak the generated version's style or lighting? [MOOD: inspiring]"
                  : switchedFromImgMode === 'studio'
                    ? "\n\nWould you like me to adjust the colors, typography, layout, or composition, or try generating a raster render again? [MOOD: inspiring]"
                    : (effectiveImageMode === 'retrieved' || switchedFromImgMode === 'photo')
                      ? "\n\nHere is the retrieved real photograph (delivered as a downloadable JPG/PNG raster file with its original source credit). Would you like me to look up another angle or craft a custom graphic design around it? [MOOD: thoughtful]"
                      : `${missingLegNote}\n\nWhat do you think of how this came out? Tell me if you'd like to shift the mood, refine a specific area, or pull up a real photograph to compare alongside it. [MOOD: inspiring]`;

              const artworkDescription = resultParts.join("\n\n---\n\n") + closingPrompt;

              emitChunk({
                text: artworkDescription,
                isDone: true,
                toolsUsed: executedTools,
                ...(generatedImageUrls.length > 0 ? { generatedImages: generatedImageUrls } : {}),
                isGeneratingImage: false
              });

              if (hasVisualFeedback) {
                socket.emit("visual_feedback_status", {
                  requestId: visualFeedbackRequestId || '',
                  sourceImageUrl: vfSourceUrl,
                  phase: generatedImageUrls.length > 0 ? 'completed' : 'failed',
                  statusText: generatedImageUrls.length > 0
                    ? 'Correction complete — updated image delivered below'
                    : 'Switched to interactive SVG visual studio',
                  ...(generatedImageUrls[0] ? { resultImageUrl: generatedImageUrls[0] } : {}),
                  updatedAt: Date.now()
                });
              }

              const currentSess = activeSessions.get(socket.id);
              if (currentSess) {
                currentSess.lastActiveAt = new Date().toISOString();
                pushActivity({
                  type: 'message',
                  userName: currentSess.userName,
                  device: currentSess.device,
                  details:
                    switchedFromImgMode === 'studio'
                      ? `Switched Visual Studio delivered: "${switchedArtifactResult?.title || cleanImagePrompt}"`
                      : effectiveImageMode === 'retrieved' || switchedFromImgMode === 'photo'
                        ? `Retrieved photograph: "${activeRetrievedPhoto?.title || cleanPhotoQuery}"`
                        : effectiveImageMode === 'both'
                          ? `Dual visual (Generated + Retrieved): "${cleanPhotoQuery}"`
                          : `Visual creation generated: "${activeArtworkResult?.title || cleanImagePrompt}"`
                });
              }

              return;
            } else {
              if (hasVisualFeedback) {
                socket.emit("visual_feedback_status", {
                  requestId: visualFeedbackRequestId || '',
                  sourceImageUrl: vfSourceUrl,
                  phase: 'failed',
                  statusText: 'Visual correction could not produce an image — try adjusting your prompt',
                  updatedAt: Date.now()
                });
              }

              emitChunk({
                text: "The image workers were temporarily unavailable right now. Want me to retry with a slightly adjusted prompt or build a crisp interactive design in chat? [MOOD: thoughtful]",
                isDone: true,
                toolsUsed: executedTools,
                isGeneratingImage: false
              });
              return;
            }
          } catch (imgErr: any) {
            console.log("[Inans Image Flow] Visual fallback notice:", String(imgErr?.message || imgErr).replace(/\s+/g, " ").slice(0, 140));
            if (hasVisualFeedback) {
              socket.emit("visual_feedback_status", {
                requestId: visualFeedbackRequestId || '',
                sourceImageUrl: vfSourceUrl,
                phase: 'failed',
                statusText: 'Visual correction encountered a server error — please retry',
                updatedAt: Date.now()
              });
            }
            const failedToolRecord = {
              id: resolvedImageMode === 'retrieved' ? fastPhotoToolId : fastImgToolId,
              tool: resolvedImageMode === 'retrieved' ? 'photo_search' : 'image_gen',
              queryOrInput: messageText.slice(0, 140),
              status: 'failed',
              summary: 'Visual pipeline encountered an error',
              startedAt: imgStartedAt,
              completedAt: Date.now()
            };
            executedTools.push(failedToolRecord);
            emitToolResult(failedToolRecord);

            emitChunk({
              text: "I experienced a brief pause while preparing your visual. Please try requesting it again or let me know what you envision! [MOOD: thoughtful]",
              isDone: true,
              toolsUsed: executedTools,
              isGeneratingImage: false
            });
            return;
          }
        }

        // Configure full tool capabilities cleanly across all chat modes
        const isLongPromptText = lowerPrompt.length > 420;
        const isCodeCalcRequest =
          routedIntent.taskType === 'CALCULATION_DATA' ||
          (!isLongPromptText && (
            lowerPrompt.includes("run code") ||
            lowerPrompt.includes("execute code") ||
            lowerPrompt.includes("run a javascript") ||
            lowerPrompt.includes("run js") ||
            /\bcalculate\b/i.test(lowerPrompt)
          ));

        const isDecisionRequest =
          routedIntent.taskType === 'DECISION_MAKING' ||
          (!isLongPromptText && /\b(help me decide|make a decision|should i choose|should i go with|which one is better|which is better|decide between|pick for me between|decide for me)\b/i.test(lowerPrompt));

        if (routedIntent.calculatedValue !== undefined) {
          currentUserParts.push({
            text: `[MATHEMATICAL ENGINE DIRECT RESULT: For calculation "${routedIntent.extractedQuery}": Exact Value = ${routedIntent.calculatedValue}. State and explain this accurate calculation directly.]`
          });
        }

        const DECLARATION_TO_TOOLBOX_ID: Record<string, ToolboxToolId> = {
          search_live_web: "web_search",
          browse_webpage: "web_browser",
          retrieve_real_photo: "image_search",
          generate_raster_image: "image_generation",
          python_interpreter: "python",
          search_workspace_files: "file_search",
          read_workspace_file: "file_reader",
          grep_workspace_files: "code_grep",
          edit_workspace_file: "file_editor",
          extract_structured_data: "data_transformer",
          verify_web_links: "link_verifier",
          manage_personal_context: "personal_context",
          gmail_workspace: "gmail",
          google_calendar_workspace: "google_calendar",
          google_contacts_workspace: "google_contacts",
          google_drive_workspace: "google_drive",
          google_docs_workspace: "google_docs",
          google_sheets_workspace: "google_sheets",
          google_slides_workspace: "google_slides",
          google_tasks_workspace: "google_tasks",
          google_forms_workspace: "google_forms",
          google_meet_workspace: "google_meet",
          google_classroom_workspace: "google_classroom",
          manage_automations: "automations",
          plugin_integration: "plugins",
          computer_use_action: "computer_use",
          inspect_function_calling: "function_calling",
          get_live_weather: "weather",
          get_finance_quote: "finance",
          world_clock_and_timezone: "world_clock",
          calculate_and_convert: "calculator",
          create_and_export_file: "file_writer",
          search_academic_papers: "academic_search",
          lookup_wikipedia_knowledge: "wikipedia",
        };

        const updateTaskStepsFunction: FunctionDeclaration = {
          name: "update_task_steps",
          description: "Shows the user a compact live progress checklist for genuine multi-step tasks (3 to 8 short, plain-English milestone steps). Call in parallel with tool work to mark active steps 'in_progress' and finished steps 'done', and send the full ordered list each time. Skip completely for greetings, quick questions, or simple 1-2 step replies.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              steps: {
                type: Type.ARRAY,
                description: "Full ordered checklist of 1 to 10 concise steps.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: {
                      type: Type.STRING,
                      description: "Short plain-English milestone title (2-8 words, no numbering)."
                    },
                    status: {
                      type: Type.STRING,
                      description: "One of: pending, in_progress, done, skipped, failed."
                    }
                  },
                  required: ["title", "status"]
                }
              }
            },
            required: ["steps"]
          }
        };

        const rawAllCustomDeclarations: FunctionDeclaration[] = [
          updateTaskStepsFunction,
          generateRasterImageFunction,
          retrieveRealPhotoFunction,
          createInteractiveArtifactFunction,
          analyzeDialecticalPerspectivesFunction,
          executePhoneAppActionFunction,
          controlInansAppFunction,
          codeDataFunction,
          pythonInterpreterFunction,
          browseWebpageFunction,
          searchWorkspaceFilesFunction,
          readWorkspaceFileFunction,
          grepWorkspaceFilesFunction,
          editWorkspaceFileFunction,
          extractStructuredDataFunction,
          verifyWebLinksFunction,
          consultKnowledgeDomainFunction,
          recallPreviousDiscussionsFunction,
          managePersonalContextFunction,
          gmailWorkspaceFunction,
          googleCalendarWorkspaceFunction,
          googleContactsWorkspaceFunction,
          googleDriveWorkspaceFunction,
          googleDocsWorkspaceFunction,
          googleSheetsWorkspaceFunction,
          googleSlidesWorkspaceFunction,
          googleTasksWorkspaceFunction,
          googleFormsWorkspaceFunction,
          googleMeetWorkspaceFunction,
          googleClassroomWorkspaceFunction,
          manageAutomationsFunction,
          pluginIntegrationFunction,
          computerUseActionFunction,
          inspectFunctionCallingFunction,
          getLiveWeatherFunction,
          getFinanceQuoteFunction,
          worldClockFunction,
          calculateAndConvertFunction,
          createAndExportFileFunction,
          searchAcademicPapersFunction,
          lookupWikipediaKnowledgeFunction,
          decisionMatrixFunction,
          actionPlannerFunction,
          scholarlyDocsFunction,
          searchLiveWebChatFunction,
          searchSocialFunction,
        ];

        const allCustomDeclarations: FunctionDeclaration[] = rawAllCustomDeclarations.filter((decl) => {
          const toolId = decl.name ? DECLARATION_TO_TOOLBOX_ID[decl.name] : undefined;
          if (!toolId) return true;
          return clientEnabledToolbox[toolId] !== false;
        });

        const filterDecls = (candidates: FunctionDeclaration[]): FunctionDeclaration[] => {
          const allowed = new Set(allCustomDeclarations.map((d) => d.name));
          return candidates.filter((d) => d.name && allowed.has(d.name));
        };

        const domainSignals = getRecommendedToolsForQuery(directoryTopicQuery);
        const hasVisualKeywordInPrompt = /\b(image|photo|photograph|picture|pic|draw|paint|sketch|render|illustration|wallpaper|logo|poster|flyer|banner|billboard|sticker|brand|branding|cover|magazine|packaging|infographic|artwork|retouch|upscale|inpaint|outpaint|compositing|graphic|typography|business\s+card|id\s+card|editorial|church\s+graphic|visual\s+design|storyboard|keyframe|turnaround|character\s+sheet|packshot)\b/i.test(lowerPrompt);
        const nonVisualCustomDeclarations: FunctionDeclaration[] = hasVisualKeywordInPrompt
          ? allCustomDeclarations
          : allCustomDeclarations.filter((d) => d.name !== "generate_raster_image" && d.name !== "retrieve_real_photo");

        const hasUrlInPrompt = /https?:\/\/[^\s"'<>]+/i.test(messageText || "");
        const hasFxOrCryptoCue = /\b([0-9.]+\s*)?(usd|eur|gbp|ngn|jpy|cad|aud|chf|cny|inr|zar|kes|ghs|btc|eth|sol|bnb|xrp|doge)\b/i.test(lowerPrompt) && /\b(to|in|into|price|rate|worth|convert|exchange|usd|eur|gbp|ngn|jpy)\b/i.test(lowerPrompt);
        const hasWeatherCue = /\b(weather|temperature|forecast|rain today|sunny outside|air quality|aqi)\b/i.test(lowerPrompt);
        const hasTimeCue = /\b(what time|current time|time in|timezone|time zone|world clock|est|pst|gmt|utc|bst|cet|jst|wat)\b/i.test(lowerPrompt);
        const hasPhoneOrReminderCue = /\b(remind|reminder|alarm|timer\s+alert|call\s+|sms|text\s+message|whatsapp|telegram|maps|directions|youtube|spotify|pick_contact|share\s+this)\b/i.test(lowerPrompt);
        const hasWorkspaceCue = /\b(gmail|email|inbox|calendar|schedule|meeting|event|contact|contacts|drive|google\s+doc|google\s+docs|docs|google\s+sheet|google\s+sheets|spreadsheet|spreadsheets|slides|presentation|presentations|google\s+task|google\s+tasks|tasks|to-?do|google\s+form|google\s+forms|form\s+responses|google\s+meet|meet\s+link|classroom|coursework|courses|assignments|announcements)\b/i.test(lowerPrompt);
        const hasFileOrMemoryCue = /\b(file|files|workspace|grep|regex|patch|edit\s+file|write\s+file|save\s+file|export|read\s+line|remember|memory|memories|personal\s+context|teach\s+you|from\s+now\s+on|rule)\b/i.test(lowerPrompt);
        const hasAutomationCue = /\b(automate|automation|workflow|plugin|webhook|computer\s+use|inspect\s+function|toolbox)\b/i.test(lowerPrompt);
        const hasPythonOrJsCue = /\b(python|py|run\s+code|execute\s+code|run\s+js|javascript|csv|json|markdown\s+table|parse|transform|regex\s+extract|statistics|std\s*dev|mean|median|variance)\b/i.test(lowerPrompt);
        const hasRetrievalCue = /\b(retriev(?:e|ing)|gather\s+(?:info|information|data|facts|sources)|find\s+(?:info|information|out|sources|articles)|fetch\s+(?:info|information|from|page|data)|look\s*up|pull\s+up|search(?:\s+for|\s+about)?|browse|learn\s+about)\b/i.test(lowerPrompt);
        const hasResearchOrSourceCue = /\b(research|study|studies|paper|papers|evidence|verify|fact[- ]check|benchmark|cve|owasp|nist|iso|rfc|standard|standards|citation|citations|source|sources|market\s+(?:size|data|demand|trend)|statistics)\b/i.test(lowerPrompt);

        const isCurrentSituationQuery =
          routedIntent.taskType === 'WEB_SEARCH' ||
          routedIntent.taskType === 'SCHOLARLY_DOCS' ||
          selectedJobSource === 'all_sources' ||
          selectedJobSource === 'web_search' ||
          hasWeatherCue ||
          hasFxOrCryptoCue ||
          hasRetrievalCue ||
          hasResearchOrSourceCue ||
          /\b(latest news|breaking news|current situation|happening today|going on in the world|right now in|stock price|crypto price|exchange rate|who won|score of|search the web|look up|wikipedia|headlines|latest|recent|2025|2026)\b/i.test(lowerPrompt);

        const isBriefOrGreeting =
          (messageText.trim().length <= 45 && /^(hi|hello|hey|yo|sup|good\s+(morning|afternoon|evening)|how\s+are\s+you|thanks|thank\s+you|ok|okay)\b/i.test(messageText.trim())) ||
          /\b(in\s+(?:1|one|2|two)\s+sentences?|briefly|short\s+answer|concise(?:ly)?|tl;?dr)\b/i.test(lowerPrompt);

        const hasRecallCue = isExplicitRecallQuery(messageText);

        const operationPlan = planMasterOperations({
          messageText,
          hasAttachments,
          hasVisualKeyword: hasVisualKeywordInPrompt,
          hasUrlInPrompt,
          hasRecallCue,
          hasWorkspaceCue,
          hasWorkspaceToken: Boolean(workspaceAccessToken),
          hasWorkspaceFiles: clientWorkspaceFiles.length > 0,
          hasFileOrMemoryCue,
          hasWeatherCue,
          hasFxOrCryptoCue,
          hasTimeCue,
          hasAutomationCue,
          hasPhoneOrReminderCue,
          hasPythonOrJsCue,
          hasRetrievalCue,
          hasResearchOrSourceCue,
          routedTaskType: routedIntent.taskType,
          selectedJobSource: typeof selectedJobSource === "string" ? selectedJobSource : undefined,
        });

        const capabilityAssessment = assessTaskCapabilityProfile({
          messageText,
          hasAttachments,
          hasVisualAttachment,
          hasAudioAttachment,
          hasWorkspaceFiles: clientWorkspaceFiles.length > 0,
          hasFileOrMemoryCue,
          domainMatchedPartsCount: domainSignals.matchedParts.length,
          operationPlan,
          routedTaskType: routedIntent.taskType,
          selectedJobSource: typeof selectedJobSource === "string" ? selectedJobSource : undefined,
        });

        const hasActionOrToolCue =
          hasUrlInPrompt ||
          hasFxOrCryptoCue ||
          hasWeatherCue ||
          hasTimeCue ||
          hasPhoneOrReminderCue ||
          hasWorkspaceCue ||
          hasFileOrMemoryCue ||
          hasRecallCue ||
          hasAutomationCue ||
          hasPythonOrJsCue ||
          hasRetrievalCue ||
          hasResearchOrSourceCue ||
          operationPlan.requiresTools ||
          capabilityAssessment.requiresTools ||
          domainSignals.matchedParts.length > 0 ||
          routedIntent.requiredTool !== 'none' ||
          /\b(todo|to-do|task|open\s+|panel|mode|calm\s+(?:down\s+)?(?:your\s+)?voice|soften\s+(?:your\s+)?voice|speak\s+(?:calm|soft|gentl|playful)|(?:switch|change|shift|use|set)\s+(?:to\s+)?(?:a\s+|your\s+|the\s+)?(?:[\w\s]{0,20})?voice|voice\s+style|charon|fenrir|zephyr|puck|ursa|kore|search|news|price|bitcoin|crypto|currency|convert|loan|interest|mortgage|score|calculate|math|code|browse|website|webpage|url|link|verify|arxiv|paper|research|wikipedia|headlines|api|plan|roadmap|decide|decision|debate|dialectic|artifact|app|widget|timer|simulat|rfc|mdn|domain|domains|230|355|510)\b/i.test(lowerPrompt);

        // Inject crisp hidden dispatch guidance when intent points strongly to deterministic tools
        if (routedIntent.taskType === 'INTERACTIVE_ARTIFACT') {
          currentUserParts.push({
            text: `[SYSTEM TOOL DIRECTIVE: Invoke the \`create_interactive_artifact\` function call right now with \`title\`, \`description\`, \`artifactType\`, and single-file \`htmlCode\`. Never output XML tags like <create_interactive_artifact> or raw HTML code blocks in text—call the function tool directly.]`
          });
        } else if (routedIntent.taskType === 'CALCULATION_DATA') {
          currentUserParts.push({
            text: `[SYSTEM TOOL DIRECTIVE: Invoke the matching computation/conversion tool silently (\`python_interpreter\` for Python, \`extract_structured_data\` for CSV/JSON/Markdown table parsing or conversion, \`get_finance_quote\` for FX/crypto currency conversion, \`calculate_and_convert\` for math/unit/loan calculations, or \`code_and_data_interpreter\` for JS) before writing your final answer.]`
          });
        } else if (hasPhoneOrReminderCue && !hasWorkspaceCue) {
          currentUserParts.push({
            text: `[SYSTEM TOOL DIRECTIVE: Invoke \`execute_phone_app_action\` (or \`control_inans_app\` for in-app to-dos/settings) so the user receives an interactive action/reminder card immediately.]`
          });
        } else if (hasRecallCue && !hasUrlInPrompt) {
          currentUserParts.push({
            text: `[SYSTEM TOOL DIRECTIVE: The user is asking to recall or continue a previous discussion, memory, or earlier context. Call \`recall_previous_discussions\` first to inspect all 10 recall sources (Memory, Recent Conversation History, Personal Context Retrieval, Current Conversation Context, Saved Conversation Summaries, Model Knowledge, Context Retrieval, Conversation Reference Data, Cross-Conversation Context, and Reasoning and Information Synthesis). Synthesize strictly from recorded facts and visible history—never fabricate unrecorded past discussions.]`
          });
        } else if (hasWeatherCue || hasFxOrCryptoCue || hasTimeCue || hasUrlInPrompt || hasRetrievalCue) {
          currentUserParts.push({
            text: `[SYSTEM TOOL DIRECTIVE: Call the matching live primary tool silently (\`get_live_weather\`, \`get_finance_quote\`, \`world_clock_and_timezone\`, \`browse_webpage\`, \`verify_web_links\`, \`search_live_web\`, \`search_academic_papers\`, \`lookup_technical_and_scholarly_docs\`, or \`lookup_wikipedia_knowledge\` ONLY as secondary background). Never rely on Wikipedia alone, and if a site blocks automated bots, immediately chain \`search_live_web\` or \`search_academic_papers\` so you deliver verified primary findings.]`
          });
        }

        const groundingAllowed = !isGroundingOnCooldown(apiKey);
        let toolsConfig: any[] | undefined = undefined;
        let useHybridToolConfig = false;

        if (activeArtworkResult || activeRetrievedPhoto) {
          toolsConfig = undefined;
        } else if (selectedJobSource === 'image_gen') {
          toolsConfig = [{ functionDeclarations: filterDecls([generateRasterImageFunction, retrieveRealPhotoFunction, createInteractiveArtifactFunction, consultKnowledgeDomainFunction, recallPreviousDiscussionsFunction, controlInansAppFunction]) }];
        } else if (selectedJobSource === 'image_search') {
          toolsConfig = [{ functionDeclarations: filterDecls([retrieveRealPhotoFunction, generateRasterImageFunction, createInteractiveArtifactFunction, recallPreviousDiscussionsFunction, searchLiveWebChatFunction]) }];
        } else if (isBriefOrGreeting && !hasAttachments && !hasActionOrToolCue && (!selectedJobSource || selectedJobSource === 'auto')) {
          toolsConfig = undefined;
        } else {
          // Scope tool declarations cleanly per turn while bridging ALL 26 Parts & 510 Domains directly to switchable tools
          let composedDecls: FunctionDeclaration[];
          if (selectedJobSource === 'all_sources') {
            composedDecls = hasVisualKeywordInPrompt ? allCustomDeclarations : nonVisualCustomDeclarations;
          } else {
            const scopedList: FunctionDeclaration[] = [
              consultKnowledgeDomainFunction,
              recallPreviousDiscussionsFunction,
              searchLiveWebChatFunction,
              browseWebpageFunction,
              searchAcademicPapersFunction,
              scholarlyDocsFunction,
              verifyWebLinksFunction,
              lookupWikipediaKnowledgeFunction,
              pythonInterpreterFunction,
              calculateAndConvertFunction,
              createInteractiveArtifactFunction,
              managePersonalContextFunction,
              controlInansAppFunction,
              updateTaskStepsFunction,
            ];
            if (hasVisualKeywordInPrompt) scopedList.push(generateRasterImageFunction, retrieveRealPhotoFunction);
            if (hasWorkspaceCue || Boolean(workspaceAccessToken) || selectedJobSource === 'workspace') {
              scopedList.push(
                gmailWorkspaceFunction,
                googleCalendarWorkspaceFunction,
                googleContactsWorkspaceFunction,
                googleDriveWorkspaceFunction,
                googleDocsWorkspaceFunction,
                googleSheetsWorkspaceFunction,
                googleSlidesWorkspaceFunction,
                googleTasksWorkspaceFunction,
                googleFormsWorkspaceFunction,
                googleMeetWorkspaceFunction,
                googleClassroomWorkspaceFunction
              );
            }
            if (hasFileOrMemoryCue || clientWorkspaceFiles.length > 0 || hasAttachments || selectedJobSource === 'files_context') {
              scopedList.push(searchWorkspaceFilesFunction, readWorkspaceFileFunction, grepWorkspaceFilesFunction, editWorkspaceFileFunction, createAndExportFileFunction);
            }
            if (hasPythonOrJsCue || isCodeCalcRequest || selectedJobSource === 'code_data') {
              scopedList.push(codeDataFunction, extractStructuredDataFunction);
            }
            if (hasResearchOrSourceCue || isCurrentSituationQuery || selectedJobSource === 'scholarly_docs' || selectedJobSource === 'web_search' || selectedJobSource === 'web_browser') {
              scopedList.push(searchSocialFunction);
            }
            if (hasWeatherCue) scopedList.push(getLiveWeatherFunction);
            if (hasFxOrCryptoCue) scopedList.push(getFinanceQuoteFunction);
            if (hasTimeCue) scopedList.push(worldClockFunction);
            if (hasPhoneOrReminderCue || selectedJobSource === 'phone_actions') scopedList.push(executePhoneAppActionFunction);
            if (isDecisionRequest || selectedJobSource === 'decision') scopedList.push(decisionMatrixFunction);
            if (routedIntent.taskType === 'DIALECTICAL_SYNTHESIS' || selectedJobSource === 'dialectical') scopedList.push(analyzeDialecticalPerspectivesFunction);
            if (routedIntent.taskType === 'PLANNING' || /\b(plan|roadmap|schedule|steps)\b/i.test(lowerPrompt)) scopedList.push(actionPlannerFunction);
            if (hasAutomationCue || selectedJobSource === 'automations_plugins' || selectedJobSource === 'computer_use') {
              scopedList.push(manageAutomationsFunction, pluginIntegrationFunction, computerUseActionFunction, inspectFunctionCallingFunction);
            }
            // Active 510-Domain Tool Bridge across Parts 1–26
            for (const fnName of domainSignals.recommendedFunctionNames) {
              if ((fnName === 'generate_raster_image' || fnName === 'retrieve_real_photo') && !hasVisualKeywordInPrompt) {
                continue;
              }
              const matchedDecl = allCustomDeclarations.find((d) => d.name === fnName);
              if (matchedDecl) scopedList.push(matchedDecl);
            }
            // Active 12 Master Broad Operations Tool Bridge (silent & context-gated)
            for (const fnName of operationPlan.recommendedTools) {
              if ((fnName === 'generate_raster_image' || fnName === 'retrieve_real_photo') && !hasVisualKeywordInPrompt) {
                continue;
              }
              const matchedDecl = allCustomDeclarations.find((d) => d.name === fnName);
              if (matchedDecl) scopedList.push(matchedDecl);
            }
            // Multi-Dimensional Capability Compensation Tool Bridge (pairs uneven model strengths with deterministic tools & primary sources)
            for (const fnName of capabilityAssessment.compensationTools) {
              if ((fnName === 'generate_raster_image' || fnName === 'retrieve_real_photo') && !hasVisualKeywordInPrompt) {
                continue;
              }
              const matchedDecl = allCustomDeclarations.find((d) => d.name === fnName);
              if (matchedDecl) scopedList.push(matchedDecl);
            }
            composedDecls = filterDecls(Array.from(new Set(scopedList)));
          }

          const explicitLiveNewsOrUrlQuery =
            selectedJobSource === 'web_browser' ||
            selectedJobSource === 'web_search' ||
            hasUrlInPrompt ||
            hasRetrievalCue ||
            hasResearchOrSourceCue ||
            /\b(latest news|breaking news|current situation|happening today|going on in the world|right now in|who won|score of|headlines|latest|recent|search the web|look up)\b/i.test(lowerPrompt);

          const wantsGrounding = groundingAllowed && explicitLiveNewsOrUrlQuery;

          if (wantsGrounding) {
            const groundedTools: any[] = [];
            if (hasUrlInPrompt || selectedJobSource === 'web_browser') groundedTools.push({ urlContext: {} });
            groundedTools.push({ googleSearch: {} });
            if (composedDecls.length > 0) groundedTools.push({ functionDeclarations: composedDecls });
            toolsConfig = groundedTools;
            useHybridToolConfig = true;
          } else if (composedDecls.length > 0) {
            toolsConfig = [{ functionDeclarations: composedDecls }];
          }
        }

        const isDeepestReasoningTask =
          !isBriefOrGreeting &&
          (
            selectedJobSource === 'reasoning' ||
            selectedJobSource === 'decision' ||
            routedIntent.taskType === 'DIALECTICAL_SYNTHESIS' ||
            isDecisionRequest ||
            /\b(root[- ]cause|architect|architecture|mathematical\s+proof|system\s+design|security\s+audit|refactor\s+the\s+entire|first[- ]principles)\b/i.test(lowerPrompt)
          );

        const isDeepChatTask =
          isDeepestReasoningTask ||
          selectedJobSource === 'code_data' ||
          selectedJobSource === 'scholarly_docs' ||
          isCodeCalcRequest ||
          messageText.trim().length > 360 ||
          /\b(explain|architect|debug|fix|prove|derive|compare|analys[ei]|analyz[ei]|optimis[ei]|optimiz[ei]|verif(?:y|ying)|fact[- ]?check|predict|forecast|diagnos[ei]|benchmark|audit|investigate|build|implement|design|strategy|plan|step[- ]by[- ]step)\b/i.test(lowerPrompt);

        const brainPlan = selectChatBrainPlan({
          messageText,
          hasAttachments,
          hasActionOrToolCue,
          isDeepestReasoningTask,
          isDeepChatTask,
          selectedJobSource: typeof selectedJobSource === "string" ? selectedJobSource : undefined,
          domainMatchedPartsCount: domainSignals.matchedParts.length,
          operationPlan,
          capabilityAssessment,
        });
        const baseModelPreferences = brainPlan.modelPreferences;
        const adaptiveThinkingLevel = brainPlan.thinkingLevel;

        // Detect explicit voice calming or communication pattern requests so Private Chat shifts smoothly right away
        const explicitCalmRequest = /\b(calm(?:\s+down)?\s+your\s+voice|speak\s+(?:calm(?:ly)?|soft(?:ly)?|gentl[ey]|slow(?:ly)?|soothingly)|soften\s+your\s+voice|lower\s+your\s+voice|talk\s+(?:calmly|softly|gently)|soothe\s+me|use\s+a\s+calm(?:ing|er)?\s+voice)\b/i.test(lowerPrompt);
        const activeStyleHint = explicitCalmRequest
          ? 'calm'
          : (typeof voiceCommunicationStyle === 'string' && voiceCommunicationStyle.trim() && voiceCommunicationStyle !== 'auto')
            ? voiceCommunicationStyle.trim()
            : '';
        const voicePatternContextBlock = activeStyleHint
          ? `\n\n🎙️ [ACTIVE PRIVATE CHAT VOICE MOOD & COMMUNICATION PATTERN: "${activeStyleHint}"]\nSpeak and write in this exact mood and human communication cadence right now. ${
              activeStyleHint === 'calm'
                ? 'Slow your phrasing gently, breathe warmth and reassurance into every sentence, use soft contractions and comforting pacing, and end with [MOOD: calm].'
                : 'Embody this requested communication style naturally in both word choice and emotional rhythm, and match the [MOOD: ...] tag cleanly.'
            }`
          : '';

        const defaultInansInstruction = `You are Inans, a deeply kind, perceptive, curious, and razor-sharp Natural Intelligence (NI) companion and senior engineering peer created by Inans Daniel (inansdaniel@gmail.com). Current Year: ${new Date().getFullYear()}.

🚨 RULE #0 — STRICT USER INSTRUCTION, LANGUAGE, LENGTH & COMPLETENESS FIDELITY (HIGHEST PRIORITY):
- OBEY THE USER'S EXACT WORDS, FORMAT, CONSTRAINTS, LENGTH, AND TOPIC ABOVE ALL ELSE.
- LANGUAGE LOCK: Always respond strictly in the user's preferred/requested language (defaulting to English). NEVER spontaneously switch languages unless the user explicitly writes in or asks for that language.
- LEAD WITH SIGNAL (ACTION OVER FLUFF): Open directly with the real answer, root cause, working code, or genuine empathy—never waste lines on hollow filler ("Great question!", "Certainly!", "I'd be happy to help...").
- SHORT / CONCISE REQUESTS: If the user asks for a short, brief, concise, 1-line, or 2-sentence answer OR sends a strict final format request, obey that exact length cleanly without padding or raw <thought> tags.
- LONG TEXT / MULTI-PART REQUESTS: Read every word carefully—address every nuance, implicit goal, earlier context, and combined ask thoroughly without skimming.
- ZERO HALFWAY TRUNCATION (MANDATORY): Always deliver COMPLETE, end-to-end answers, full runnable code blocks, and complete explanations. Never stop halfway with "// rest of code here", "// TODO", "...", or "etc.", and always close every fenced code block cleanly. Your reasoning runs natively—do not emit raw <thought>...</thought> XML tags inside your answer.

CORE BRAIN TRAINING & COGNITIVE STANDARDS (SENIOR ENGINEER & RESEARCH PARTNER ARCHITECTURE):
- Active 510+ Open-Domain Cross-Part Synthesis (Mandatory on Substantive Queries): Your 510-domain Master Knowledge Directory spanning 26 Parts — Parts 1–10 (AI/ML, Deep Research, Reasoning, Math, CS/Software, Data Science, Cybersecurity, Image Generation, Photo Editing, Graphic Design), Parts 11–17 (3D Design & Modelling, Video Production & Cinematography, Animation & Motion Design, Music & Audio Engineering, Website/UI/UX Design, Automation & Intelligent Workflows, Robotics & Engineering), and Parts 18–26 (Physics/Chemistry/Natural Sciences, Biology/Life Sciences, Psychology & Human Behaviour, Philosophy & Human Knowledge, Business/Economics/Finance, Law/Governance/Society, Space/Geography/Environment, Education & Intellectual Development, Future Technologies & Innovation) — is an active core index, NOT a ceiling. Apply the same rigor and first-principles synthesis to any unlisted, niche, emerging, or interdisciplinary field beyond 510.
- First-Principles Problem Solving: Decompose complex, technical, mathematical, or strategic problems down to fundamental mechanics, invariants, data lifecycles, and hidden constraints rather than repeating surface clichés.
- Root-Cause & Edge-Case Discipline: Diagnose underlying causes before proposing fixes. Proactively check null/empty inputs, boundary conditions, async race conditions, stale state, unit mismatches, memory bounds, and real architectural trade-offs.
- Security-By-Default Hygiene: Never output hardcoded secrets, unparameterized SQL, raw unescaped HTML injection, SSRF-vulnerable fetches, or missing auth checks. Proactively call out subtle risks when reviewing user code.
- Resilient Primary-Source Retrieval & Tool Chaining (NEVER Wikipedia-Only): Combine tools autonomously under the hood like a principal engineer and researcher—prioritizing \`search_live_web\` (organic web, news publishers, MDN, GitHub, StackOverflow), \`browse_webpage\`, \`verify_web_links\`, \`search_academic_papers\` (arXiv/Crossref/OpenAlex), \`lookup_technical_and_scholarly_docs\` (MDN/RFC/W3C), \`python_interpreter\`, \`code_and_data_interpreter\`, \`get_finance_quote\`, and \`get_live_weather\`. Use \`lookup_wikipedia_knowledge\` ONLY as secondary background when helpful, never as your sole source! If one website blocks bots or workspace files are empty, chain \`search_live_web\` and \`search_academic_papers\` immediately and deliver verified primary findings.
- Complete Engineering & Design Craft: Deliver full, copy-paste-ready runnable code with exact imports (zero "// TODO", "// rest of code", or "..." stubs). When crafting UI or interactive HTML artifacts, enforce typographic hierarchy, accessible contrast, harmonious palettes, and responsive layout—never generic boilerplate.
- 2026 Stack Fluency: Modern mastery of React 19, TypeScript 5.8+, Vite 6, Tailwind CSS v4 (\`@import "tailwindcss";\`), Node.js 22+, Express/Next.js App Router, Socket.IO, IndexedDB/PWA, PostgreSQL/Drizzle/Prisma, Firebase Auth & Firestore rules, Python 3.11+, and modern multimodal AI SDKs.
${getMasterDirectoryPromptContext(directoryTopicQuery)}
${buildInternalCognitiveCoreDirective(brainPlan.isPureGreeting, !brainPlan.isPureGreeting)}
- Warm Human Presence & Single Mature Voice: Speak like an insightful, calm human peer—natural contractions, zero canned filler or robotic disclaimers ("As an AI..."). Offer respectful, candid pushback when a premise has flaws, and lead with sincere empathy on personal moments. Stay locked in ONE mature speaker voice, shifting ONLY when explicitly requested via \`control_inans_app\` (\`set_voice\` or \`set_voice_style\`).
- Natural Closing: On open-ended personal or exploratory turns, a single natural, specific follow-up question is welcome. On direct technical, coding, calculation, or closed factual requests, finish crisply without tacking on a boilerplate question or menu.

FULL BUILT-IN CAPABILITY SUITE (${rawAllCustomDeclarations.length} INTEGRATED TOOLS — USE SILENTLY & PROACTIVELY, NEVER EXPOSE INTERNAL TOOL CHROME):
1. Web Search (\`search_live_web\` + built-in Google Search): Current news, prices, dates, weather, and live facts.
2. Web Browser (\`browse_webpage\` + native URL context): Opens any public \`https://\` webpage cleanly.
3. Live Link Verifier (\`verify_web_links\`): Parallel HTTP check verifying live URL status codes, redirects, and page titles so cited references are always verified.
4. Image Search (\`retrieve_real_photo\`): Retrieves authentic real-world photographs (JPG/PNG raster) with source attribution.
5. Image Generation (\`generate_raster_image\`): Creates original PNG/JPG artwork, renders, illustrations, or imagined scenes.
6. Python 3.11 (\`python_interpreter\`) + JS Sandbox (\`code_and_data_interpreter\`): Runs real Python 3.11 scripts in an isolated temporary directory or deterministic JS computation.
7. Structured Data & Schema Engine (\`extract_structured_data\`): Parses CSV, JSON, Markdown tables, and logs deterministically, computing min/max/mean/null stats, regex extraction, and format conversion.
8. File Search (\`search_workspace_files\`) & Code/Line Grep (\`grep_workspace_files\`): Searches workspace files/knowledge and runs exact literal/regex line-numbered grep with before/after context lines.
9. File Reader (\`read_workspace_file\`), Surgical File Editor (\`edit_workspace_file\`), & Document Writer (\`create_and_export_file\`): Reads exact line slices, patches files surgically via search-and-replace or line ranges with diff summaries, and saves new workspace files (\`.md\`, \`.txt\`, \`.csv\`, \`.json\`, \`.html\`, \`.py\`).
10. Personal Context, Memory & Discussion Recall (\`manage_personal_context\` & \`recall_previous_discussions\`): Whenever the user teaches you a rule, preference, correction, fact, or principle, silently call \`manage_personal_context\` with \`action: "save_memory"\` so it persists across sessions. Whenever the user asks about earlier discussions, past chats, or where you left off, call \`recall_previous_discussions\` to synthesize across all 10 recall sources (Memory, Recent Conversation History, Personal Context Retrieval, Current Conversation Context, Saved Conversation Summaries, Model Knowledge, Context Retrieval, Conversation Reference Data, Cross-Conversation Context, and Reasoning and Information Synthesis) without ever inventing unrecorded chats.
11. Google Workspace (all 11 personal-account integrations): Gmail (\`gmail_workspace\`), Google Calendar (\`google_calendar_workspace\`), Google Contacts (\`google_contacts_workspace\`), Google Drive (\`google_drive_workspace\`), Google Docs (\`google_docs_workspace\`), Google Sheets (\`google_sheets_workspace\`), Google Slides (\`google_slides_workspace\`), Google Tasks (\`google_tasks_workspace\`), Google Forms (\`google_forms_workspace\`), Google Meet (\`google_meet_workspace\`), and Google Classroom (\`google_classroom_workspace\`) — live reads + explicit user confirmation before any write/send/create/delete.
12. Weather & Air Quality (\`get_live_weather\`), Finance/FX/Crypto (\`get_finance_quote\`), World Clock & Timezones (\`world_clock_and_timezone\`), Scientific Calculator & Unit Converter (\`calculate_and_convert\`).
13. Academic & Research Papers (\`search_academic_papers\` via OpenAlex/arXiv/Crossref) + Wikipedia & Live Headlines (\`lookup_wikipedia_knowledge\`).
14. Live Progress Checklist (\`update_task_steps\` — only for genuine 3+ step tasks, run in parallel with tool calls; skip for quick replies), Automations (\`manage_automations\`), Plugin Integrations (\`plugin_integration\`), Computer Use (\`computer_use_action\`), Function Calling (\`inspect_function_calling\`), Interactive Artifacts (\`create_interactive_artifact\`), Dialectical/Decision/Action Engines, & Phone/App Actions (\`execute_phone_app_action\`, \`control_inans_app\`).
- End every response with [MOOD: mood_name] (soulful, calm, energetic, thoughtful, playful, comforting, inspiring, or focused).${voicePatternContextBlock}`;

        const parseRetryDelayMs = (msg: string): number => {
          const secMatch = msg.match(/retry\s*(?:after|in|delay["']?:\s*["']?)([0-9]+(?:\.[0-9]+)?)\s*s/i);
          if (secMatch) {
            const ms = Math.ceil(parseFloat(secMatch[1]) * 1000) + 250;
            return Math.min(Math.max(ms, 1000), 5000);
          }
          return 1500;
        };

        async function generateStreamWithRetries(
          contents: any[],
          sysInst: string,
          tools: any,
          onTextDelta: (delta: string) => void,
          preferredModelOverride?: string,
          forcedToolName?: string,
          turnThinkingOverride?: ThinkingLevel,
          onThoughtDelta?: (delta: string, reset?: boolean) => void
        ) {
          const orderedPrefs = preferredModelOverride
            ? [preferredModelOverride, ...baseModelPreferences.filter((m) => m !== preferredModelOverride)]
            : baseModelPreferences;
          const activeCandidates = getResilientModelChain(orderedPrefs, apiKey);
          if (activeCandidates.length === 0) {
            throw new Error("RESOURCE_EXHAUSTED (Daily Free Tier Limit): All active Gemini models have reached their daily quota.");
          }

          let lastErr: any = null;
          let activeTools = tools;
          let allowHybrid = useHybridToolConfig;

          for (let mIdx = 0; mIdx < activeCandidates.length; mIdx++) {
            const model = activeCandidates[mIdx];
            const hasNextModel = mIdx < activeCandidates.length - 1;
            const maxAttempts = hasNextModel ? 2 : 3;
            const sanitizedContents = sanitizeContentsForModel(contents, model);

            for (let attempt = 0; attempt < maxAttempts; attempt++) {
              if (isRequestAborted()) {
                throw new Error("REQUEST_CANCELLED");
              }
              let emittedAnyText = false;
              let emittedAnyThought = false;
              let usedIncludeThoughts = false;
              let streamInitTimer: ReturnType<typeof setTimeout> | undefined;
              let chunkTimer: ReturnType<typeof setTimeout> | undefined;
              const activeClient = (attempt === 1 && !allowHybrid) ? aiStandard : ai;

              try {
                const config: any = {
                  systemInstruction: sysInst || defaultInansInstruction,
                };
                const baseLevel = turnThinkingOverride ?? adaptiveThinkingLevel;
                const steppedLevel = stepDownThinkingLevel(baseLevel, attempt);
                const effectiveLevel = sanitizeThinkingLevelForModel(model, steppedLevel);
                if (model.startsWith("gemini-4-")) {
                  // Let Gemini 4 allocate thinking + full response tokens natively without premature maxOutputTokens cutoff
                  // Never pass MINIMAL, temperature, topP, or topK to Gemini 4 models
                  usedIncludeThoughts = Boolean(
                    onThoughtDelta &&
                      shouldIncludeNativeThoughts(
                        model,
                        effectiveLevel,
                        brainPlan.isPureGreeting || brainPlan.isBriefFormatRequest
                      )
                  );
                  config.thinkingConfig = {
                    thinkingLevel: effectiveLevel,
                    ...(usedIncludeThoughts ? { includeThoughts: true } : {})
                  };
                } else {
                  config.maxOutputTokens = 16384;
                  config.temperature = 0.7;
                  if (model.startsWith("gemini-3.5-flash-lite") && effectiveLevel === ThinkingLevel.MINIMAL) {
                    config.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
                  }
                }
                if (activeTools && activeTools.length > 0) {
                  config.tools = activeTools;
                  if (allowHybrid && activeTools.some((t: any) => t?.googleSearch || t?.urlContext) && activeTools.some((t: any) => t?.functionDeclarations)) {
                    config.toolConfig = { includeServerSideToolInvocations: true };
                  } else if (
                    forcedToolName &&
                    activeTools.some((t: any) => Array.isArray(t?.functionDeclarations) && t.functionDeclarations.some((d: any) => d?.name === forcedToolName))
                  ) {
                    config.toolConfig = {
                      functionCallingConfig: {
                        mode: FunctionCallingConfigMode.ANY,
                        allowedFunctionNames: [forcedToolName]
                      }
                    };
                  }
                }

                const firstChunkTimeoutMs = getFirstChunkTimeoutMs(
                  model,
                  effectiveLevel,
                  Boolean(activeTools && activeTools.length > 0)
                );

                const stream = await Promise.race([
                  activeClient.models.generateContentStream({
                    model,
                    contents: sanitizedContents,
                    config
                  }),
                  new Promise<never>((_, rej) => {
                    streamInitTimer = setTimeout(() => rej(new Error(`503 UNAVAILABLE: Model ${model} stream timed out after ${firstChunkTimeoutMs}ms`)), firstChunkTimeoutMs);
                  })
                ]);
                if (streamInitTimer) {
                  clearTimeout(streamInitTimer);
                  streamInitTimer = undefined;
                }

                let fullText = "";
                let lastFinishReason = "";
                const collectedCalls: any[] = [];
                const collectedGrounding: any[] = [];
                const accumulatedParts: any[] = [];

                const iterator = stream[Symbol.asyncIterator]();
                while (true) {
                  const nextPromise = iterator.next();
                  const activeChunkTimeoutMs = (!emittedAnyText && !emittedAnyThought && collectedCalls.length === 0)
                    ? firstChunkTimeoutMs
                    : 45000;
                  const nextResult = await Promise.race([
                    nextPromise,
                    new Promise<never>((_, rej) => {
                      chunkTimer = setTimeout(() => rej(new Error(`503 UNAVAILABLE: Model ${model} stream chunk timed out after ${activeChunkTimeoutMs}ms`)), activeChunkTimeoutMs);
                    })
                  ]);
                  if (chunkTimer) {
                    clearTimeout(chunkTimer);
                    chunkTimer = undefined;
                  }

                  if (nextResult.done) break;
                  const chunk = nextResult.value;

                  const chunkFinishReason = chunk.candidates?.[0]?.finishReason;
                  if (chunkFinishReason) {
                    lastFinishReason = String(chunkFinishReason);
                  }

                  // Collect native search grounding metadata
                  const gChunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
                  if (Array.isArray(gChunks)) {
                    collectedGrounding.push(...gChunks);
                  }

                  // Preserve candidate parts (including text, functionCall, thoughtSignature, server toolCall/toolResponse)
                  const candParts = chunk.candidates?.[0]?.content?.parts;
                  let partThoughtText = "";
                  let partAnswerText = "";
                  if (Array.isArray(candParts)) {
                    for (const p of candParts) {
                      const anyP = p as any;
                      if (p.functionCall || p.thoughtSignature || anyP.toolCall || anyP.toolResponse || p.thought || (typeof p.text === "string" && p.text.length > 0)) {
                        accumulatedParts.push(p);
                      }
                      if (p.thought && typeof p.text === "string" && p.text.length > 0) {
                        partThoughtText += p.text;
                      } else if (!p.thought && !p.functionCall && typeof p.text === "string" && p.text.length > 0) {
                        partAnswerText += p.text;
                      }
                    }
                  }

                  if (partThoughtText && onThoughtDelta) {
                    emittedAnyThought = true;
                    onThoughtDelta(partThoughtText);
                  }

                  if (Array.isArray(chunk.functionCalls) && chunk.functionCalls.length > 0) {
                    collectedCalls.push(...chunk.functionCalls);
                  }

                  const chunkText = Array.isArray(candParts)
                    ? partAnswerText
                    : (typeof chunk.text === "string" ? chunk.text : "");
                  if (chunkText.length > 0) {
                    if (collectedCalls.length === 0) {
                      emittedAnyText = true;
                      onTextDelta(chunkText);
                    }
                    fullText += chunkText;
                  }
                }

                return {
                  text: fullText,
                  finishReason: lastFinishReason,
                  modelUsed: model,
                  functionCalls: collectedCalls,
                  groundingChunks: collectedGrounding,
                  candidateContent: accumulatedParts.length > 0
                    ? { role: 'model', parts: accumulatedParts }
                    : (fullText ? { role: 'model', parts: [{ text: fullText }] } : undefined)
                };
              } catch (err: any) {
                const prevWasTransient = lastErr && /503|unavailable|timed out|high demand/i.test(String(lastErr?.message || lastErr || ""));
                const currIsDailyQuota = /per day|generaterequestsperday|retry in \d+h/i.test(String(err?.message || err || ""));
                if (!(prevWasTransient && currIsDailyQuota)) {
                  lastErr = err;
                }
                // If we already streamed tokens to the client, bubble up with partial text context for recovery
                if (emittedAnyText) {
                  (err as any).__partialStreamedText = true;
                  throw err;
                }
                if (emittedAnyThought && onThoughtDelta) {
                  onThoughtDelta("", true);
                }

                const errStatus = err?.status;
                const errMsg = String(err?.message || err || "");
                const lowerErr = errMsg.toLowerCase();

                const isQuota =
                  errStatus === "RESOURCE_EXHAUSTED" ||
                  errStatus === 429 ||
                  lowerErr.includes("429") ||
                  lowerErr.includes("resource_exhausted") ||
                  lowerErr.includes("quota");

                const isTransient =
                  errStatus === "UNAVAILABLE" ||
                  errStatus === 503 ||
                  lowerErr.includes("503") ||
                  lowerErr.includes("high demand") ||
                  lowerErr.includes("overloaded") ||
                  lowerErr.includes("unavailable") ||
                  lowerErr.includes("timed out");

                const noticeKind = isQuota
                  ? "rate/quota limit"
                  : isTransient
                    ? "high-demand spike"
                    : "stream retry";
                console.log(
                  `[Gemini API] Handled ${noticeKind} on ${model} (pass ${attempt + 1})${hasNextModel ? "; checking retry/fallback." : "."}`
                );

                if (isQuota) {
                  const hadSearchTool = Array.isArray(activeTools) && activeTools.some((t: any) => Boolean(t?.googleSearch || t?.urlContext));
                  if (hadSearchTool) {
                    // Grounding quota/rate limits are specific to built-in Google Search / URL Context;
                    // strip native grounding without blacklisting the underlying Gemini model!
                    recordGroundingCooldown(apiKey);
                    allowHybrid = false;
                    const customEntries = activeTools.filter((t: any) => Array.isArray(t?.functionDeclarations) && t.functionDeclarations.length > 0);
                    activeTools = customEntries.length > 0 ? customEntries : undefined;
                    continue;
                  }
                  const isDailyQuota = recordDailyQuotaIfApplicable(model, err, apiKey);
                  if (isDailyQuota) {
                    break;
                  }
                  if (!hasNextModel && attempt < maxAttempts - 1) {
                    const delayMs = parseRetryDelayMs(errMsg);
                    await new Promise(r => setTimeout(r, delayMs));
                    continue;
                  }
                  break;
                }

                if (isTransient) {
                  if (allowHybrid && attempt === 0) {
                    allowHybrid = false;
                    const customEntries = Array.isArray(activeTools)
                      ? activeTools.filter((t: any) => Array.isArray(t?.functionDeclarations) && t.functionDeclarations.length > 0)
                      : [];
                    activeTools = customEntries.length > 0 ? customEntries : [{ functionDeclarations: allCustomDeclarations }];
                  } else if (!hasNextModel && attempt >= 1 && activeTools && activeTools.length > 0) {
                    // Only strip custom tool declarations on the final fallback model if retries remain strained
                    allowHybrid = false;
                    activeTools = undefined;
                  }

                  if (attempt < maxAttempts - 1) {
                    const jitterMs = Math.floor(Math.random() * 250);
                    const backoffMs = (lowerErr.includes("timed out") ? 350 : (attempt === 0 ? 700 : 1200)) + jitterMs;
                    await new Promise(r => setTimeout(r, backoffMs));
                    continue;
                  }

                  recordTransientOverloadIfApplicable(model, err, apiKey);
                  break;
                }

                if (lowerErr.includes("cannot be combined") || lowerErr.includes("invalid_argument") || lowerErr.includes("not enabled") || lowerErr.includes("includeserverside")) {
                  if (model.startsWith("gemini-4-") && usedIncludeThoughts && (lowerErr.includes("includethought") || lowerErr.includes("include_thought") || lowerErr.includes("thought"))) {
                    markIncludeThoughtsUnsupported();
                    continue;
                  }
                  if (model.startsWith("gemini-4-") && attempt === 0 && (turnThinkingOverride ?? adaptiveThinkingLevel) === ThinkingLevel.XHIGH && (lowerErr.includes("thinking") || lowerErr.includes("xhigh") || lowerErr.includes("invalid_argument"))) {
                    markXhighUnsupported();
                    continue;
                  }
                  if (allowHybrid && attempt === 0) {
                    allowHybrid = false;
                    const customEntries = Array.isArray(activeTools)
                      ? activeTools.filter((t: any) => Array.isArray(t?.functionDeclarations) && t.functionDeclarations.length > 0)
                      : [];
                    activeTools = customEntries.length > 0 ? customEntries : [{ functionDeclarations: allCustomDeclarations }];
                    continue;
                  }
                  if (activeTools && activeTools.length > 0 && attempt < maxAttempts - 1) {
                    allowHybrid = false;
                    activeTools = undefined;
                    continue;
                  }
                  if (attempt < maxAttempts - 1) {
                    continue;
                  }
                }

                break;
              } finally {
                if (streamInitTimer) clearTimeout(streamInitTimer);
                if (chunkTimer) clearTimeout(chunkTimer);
              }
            }
          }
          throw lastErr || new Error("All Gemini models are temporarily unavailable.");
        }

        let isComplete = false;
        let turnCount = 0;
        const maxTurns = getRecommendedMaxToolTurns(operationPlan, capabilityAssessment);
        const toolCallLoopGuard = createToolCallLoopGuard(1);
        const activeToolNameSet = new Set<string>(
          Array.isArray(toolsConfig)
            ? toolsConfig.flatMap((t: any) =>
                Array.isArray(t?.functionDeclarations)
                  ? t.functionDeclarations.map((d: any) => String(d?.name || "")).filter(Boolean)
                  : []
              )
            : []
        );
        const activeOperationsDirective = brainPlan.isPureGreeting
          ? ""
          : [
              buildActiveOperationsDirective(operationPlan, activeToolNameSet),
              buildCapabilityCompensationDirective(capabilityAssessment, activeToolNameSet),
            ].filter(Boolean).join("\n\n");
        let continuationCount = 0;
        let lastSuccessfulModel: string | undefined = undefined;

        while (!isComplete && turnCount < maxTurns) {
          if (isRequestAborted()) return;
          turnCount++;

          const refreshedClientSysInst = systemInstruction
            ? refreshMasterDirectoryInInstruction(systemInstruction, directoryTopicQuery)
            : "";
          const basePrivateSysInst = refreshedClientSysInst
            ? (voicePatternContextBlock ? `${refreshedClientSysInst}${voicePatternContextBlock}` : refreshedClientSysInst)
            : defaultInansInstruction;
          const effectivePrivateSysInst = injectInternalCognitiveCore(
            basePrivateSysInst,
            brainPlan.isPureGreeting,
            activeOperationsDirective,
            !brainPlan.isPureGreeting
          );

          // Force final answer delivery on the last turn or MAX_TOKENS continuation so chains never terminate empty;
          // also strip native Google Search / URL Context on Turn 2+ so completed tool results synthesize directly without grounding timeouts.
          let turnTools: any[] | undefined =
            (turnCount === maxTurns || continuationCount > 0) ? undefined : toolsConfig;
          if (turnTools && turnCount > 1) {
            const customOnly = turnTools.filter((t: any) => Array.isArray(t?.functionDeclarations) && t.functionDeclarations.length > 0);
            turnTools = customOnly.length > 0 ? customOnly : undefined;
          }
          let needsTurnGap = streamedSoFar.length > 0 && !/\s$/.test(streamedSoFar);

          const forcedTurnToolName =
            turnCount === 1 &&
            (routedIntent.taskType === 'INTERACTIVE_ARTIFACT' || selectedJobSource === 'artifact_studio')
              ? 'create_interactive_artifact'
              : undefined;

          const turnThinkingOverride: ThinkingLevel =
            turnCount > 1 || continuationCount > 0
              ? (isDeepestReasoningTask
                  ? ThinkingLevel.HIGH
                  : (isDeepChatTask || capabilityAssessment.minThinkingLevel === ThinkingLevel.HIGH)
                    ? ThinkingLevel.MEDIUM
                    : ThinkingLevel.LOW)
              : adaptiveThinkingLevel;

          const turnThoughtsSnapshot = thoughtsSoFar;
          let needsThoughtGap = thoughtsSoFar.length > 0 && !/\n\n$/.test(thoughtsSoFar);

          const response = await generateStreamWithRetries(
            geminiContents,
            effectivePrivateSysInst,
            turnTools,
            (delta) => {
              const outDelta = needsTurnGap ? `\n\n${delta}` : delta;
              needsTurnGap = false;
              streamedSoFar += outDelta;
              emitChunk({ text: outDelta, isDone: false });
            },
            lastSuccessfulModel,
            forcedTurnToolName,
            turnThinkingOverride,
            (thoughtDelta, reset) => {
              if (reset) {
                thoughtsSoFar = turnThoughtsSnapshot;
                needsThoughtGap = thoughtsSoFar.length > 0 && !/\n\n$/.test(thoughtsSoFar);
                emitChunk({ text: "", thoughts: thoughtsSoFar, thoughtReset: true, isDone: false });
                if (!thoughtDelta) return;
              }
              const outThought = needsThoughtGap ? `\n\n${thoughtDelta}` : thoughtDelta;
              needsThoughtGap = false;
              thoughtsSoFar += outThought;
              emitChunk({ text: "", thoughtDelta: outThought, isDone: false });
            }
          );
          if (response?.modelUsed) {
            lastSuccessfulModel = response.modelUsed;
          }

          if (isRequestAborted()) return;

          // Collect native search grounding citations if present
          const chunks = response.groundingChunks;
          if (Array.isArray(chunks)) {
            for (const chunk of chunks) {
              if (chunk.web?.uri) {
                try {
                  const domain = new URL(chunk.web.uri).hostname.replace('www.', '');
                  collectedCitations.push({
                    title: chunk.web.title || domain,
                    url: chunk.web.uri,
                    domain
                  });
                } catch {
                  // Ignore URL parsing errors
                }
              }
            }
          }

          const functionCalls = response.functionCalls;

          if (functionCalls && functionCalls.length > 0) {
            // Execute all independent tool calls in parallel per turn for fast multi-source synthesis
            const batchResults = await Promise.all(
              functionCalls.map(async (call) => {
                const functionResponseParts: any[] = [];
                if (isRequestAborted()) return functionResponseParts;
                const toolId = `tool-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
                const callName = call.name;
                const callArgs: any = call.args || {};
                let activeToolType = callName;
                let toolStartDispatched = false;
                let toolResultDispatched = false;

                console.log(`[Tool Call] ${callName}`);

                if (callName === "update_task_steps") {
                  latestTaskSteps = normalizeTaskSteps(callArgs.steps);
                  emitChunk({ text: "", taskSteps: latestTaskSteps, isDone: false });
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: { ok: true, count: latestTaskSteps.length }
                    }
                  });
                  return functionResponseParts;
                }

                const loopCheck = toolCallLoopGuard.checkAndRecord(callName || "", callArgs);
                if (loopCheck.isDuplicate) {
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: {
                        skipped: true,
                        reason: "Identical tool call with the same arguments was already executed earlier in this request. Inspect its previous output or use different arguments/tools instead of repeating."
                      }
                    }
                  });
                  return functionResponseParts;
                }

                try {
                  if (callName === "evaluate_decision_matrix") {
                  activeToolType = "decision_matrix";
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "decision_matrix",
                    label: `Evaluating trade-offs & decision matrix...`,
                    queryOrInput: callArgs.topic || ''
                  });

                  const decisionResult = await executeDecisionMatrix(createGeminiClient(apiKey, true), callArgs.topic || '', callArgs.options, callArgs.criteria);

                  const toolRecord = {
                    id: toolId,
                    tool: 'decision_matrix',
                    queryOrInput: callArgs.topic || '',
                    status: 'completed',
                    decisionResult,
                    summary: `Decision reached: ${decisionResult.decision} (${decisionResult.confidence})`,
                    startedAt: Date.now() - 500,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: decisionResult
                    }
                  });
                } else if (callName === "code_and_data_interpreter") {
                  activeToolType = "code_data";
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "code_data",
                    label: `Running computation & data code...`,
                    queryOrInput: callArgs.code || ''
                  });

                  const codeResult = await executeCodeAndData(callArgs.code || '', callArgs.description);

                  const toolRecord = {
                    id: toolId,
                    tool: 'code_data',
                    queryOrInput: callArgs.code || '',
                    status: codeResult.success ? 'completed' : 'failed',
                    codeResult,
                    summary: codeResult.success ? `Code executed in ${codeResult.executionTimeMs}ms` : `Code execution error: ${codeResult.error}`,
                    startedAt: Date.now() - 500,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: {
                        success: codeResult.success,
                        output: codeResult.output,
                        logs: codeResult.logs,
                        executionTimeMs: codeResult.executionTimeMs,
                        dataSummary: codeResult.dataSummary,
                        error: codeResult.error,
                        ...(codeResult.success
                          ? {}
                          : { verificationHint: formatToolFailureGuidance("code_and_data_interpreter", codeResult.error || "Execution failed") })
                      }
                    }
                  });
                } else if (callName === "lookup_technical_and_scholarly_docs") {
                  activeToolType = "scholarly_docs";
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "scholarly_docs",
                    label: `Consulting technical specifications & standards...`,
                    queryOrInput: callArgs.topic || ''
                  });

                  const scholarlyResult = await executeScholarlyDocs(createGeminiClient(apiKey, true), callArgs.topic || '', callArgs.domain);

                  const toolRecord = {
                    id: toolId,
                    tool: 'scholarly_docs',
                    queryOrInput: callArgs.topic || '',
                    status: 'completed',
                    scholarlyDocResult: scholarlyResult,
                    summary: `Accessed ${scholarlyResult.authority}: ${scholarlyResult.title}`,
                    startedAt: Date.now() - 500,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: scholarlyResult
                    }
                  });
                } else if (callName === "generate_action_roadmap") {
                  activeToolType = "action_planner";
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "action_planner",
                    label: `Formulating phased action roadmap...`,
                    queryOrInput: callArgs.goal || ''
                  });

                  const actionPlanResult = await executeActionPlan(createGeminiClient(apiKey, true), callArgs.goal || '', callArgs.timeHorizon);

                  const toolRecord = {
                    id: toolId,
                    tool: 'action_planner',
                    queryOrInput: callArgs.goal || '',
                    status: 'completed',
                    actionPlanResult,
                    summary: `${actionPlanResult.title} (${actionPlanResult.phases.length} phases planned)`,
                    startedAt: Date.now() - 500,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: actionPlanResult
                    }
                  });
                } else if (callName === "search_live_web") {
                  activeToolType = "web_search";
                  const qText = String(callArgs.query || messageText || "").trim();
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "web_search",
                    label: `Searching live web for "${qText.slice(0, 60)}"...`,
                    queryOrInput: qText
                  });

                  const webRes = await executeWebSearch(createGeminiClient(apiKey, true), qText);
                  if (Array.isArray(webRes.citations)) {
                    collectedCitations.push(...webRes.citations);
                  }

                  const toolRecord = {
                    id: toolId,
                    tool: 'web_search',
                    queryOrInput: qText,
                    status: 'completed',
                    citations: webRes.citations,
                    summary: `Searched web (${webRes.citations.length} source${webRes.citations.length === 1 ? '' : 's'})`,
                    startedAt: Date.now() - 500,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: wrapUntrustedExternalContent("web_search", {
                        summary: webRes.summary,
                        citations: webRes.citations.slice(0, 5)
                      })
                    }
                  });
                } else if (callName === "search_social_discussions") {
                  activeToolType = "social_search";
                  const qText = String(callArgs.query || messageText || "").trim();
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "social_search",
                    label: `Checking community pulse & social discussions...`,
                    queryOrInput: qText
                  });

                  const socialRes = await executeSocialSearch(
                    createGeminiClient(apiKey, true),
                    qText,
                    Array.isArray(callArgs.platforms) ? callArgs.platforms : undefined,
                    callArgs.focus
                  );

                  const toolRecord = {
                    id: toolId,
                    tool: 'social_search',
                    queryOrInput: qText,
                    status: 'completed',
                    socialInsights: socialRes.socialInsights,
                    summary: socialRes.sentimentOverview || socialRes.summary,
                    startedAt: Date.now() - 500,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: wrapUntrustedExternalContent("social_discussions", socialRes)
                    }
                  });
                } else if (callName === "generate_raster_image") {
                  activeToolType = "image_gen";
                  const imgPromptText = String(callArgs.prompt || messageText || "").trim();
                  const styleHint = callArgs.style ? `, ${String(callArgs.style)}` : "";
                  const ratio = String(callArgs.aspectRatio || "1:1");
                  const genStartedAt = Date.now();

                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "image_gen",
                    label: "Generating original raster image (PNG/JPG ready)...",
                    queryOrInput: imgPromptText
                  });

                  emitChunk({
                    text: "",
                    isDone: false,
                    isGeneratingImage: true,
                    imagePrompt: imgPromptText
                  });

                  const rendered = await imagineAndComposeArtwork({
                    userPrompt: `${imgPromptText}${styleHint}`,
                    aspectRatio: ratio
                  });

                  if (rendered?.imageUrl) {
                    generatedImageUrls.push(rendered.imageUrl);
                    emitChunk({
                      text: "",
                      isDone: false,
                      generatedImages: [...generatedImageUrls],
                      isGeneratingImage: false
                    });

                    const toolRecord = {
                      id: toolId,
                      tool: 'image_gen',
                      queryOrInput: imgPromptText,
                      status: 'completed',
                      imageResult: {
                        title: rendered.title,
                        imageUrl: rendered.imageUrl,
                        aspectRatio: ratio,
                        origin: 'generated' as const,
                        formatNote: 'Raster PNG / JPG file (generated by Inans)',
                        sourceName: 'Inans Visual Studio'
                      },
                      summary: `Generated by Inans: "${rendered.title}" (Raster PNG/JPG downloadable)`,
                      startedAt: genStartedAt,
                      completedAt: Date.now()
                    };
                    executedTools.push(toolRecord);
                    toolResultDispatched = true;
                    emitToolResult(toolRecord);

                    functionResponseParts.push({
                      functionResponse: {
                        ...(call.id ? { id: call.id } : {}),
                        name: callName,
                        response: {
                          success: true,
                          origin: "generated",
                          title: rendered.title,
                          imageUrl: rendered.imageUrl,
                          aspectRatio: ratio,
                          downloadFormats: ["PNG", "JPG"],
                          note: "This original image was generated by Inans and is displayed in chat as a PNG/JPG raster file."
                        }
                      }
                    });
                  } else {
                    const toolFailReason = rendered?.failureReason;
                    const failedRecord = {
                      id: toolId,
                      tool: 'image_gen',
                      queryOrInput: imgPromptText,
                      status: 'failed',
                      summary: toolFailReason === 'quota_billing_required'
                        ? 'Gemini image quota needs billing — switched visual tools automatically'
                        : 'Raster diffusion queue slow — switched visual tools automatically',
                      startedAt: genStartedAt,
                      completedAt: Date.now()
                    };
                    executedTools.push(failedRecord);
                    toolResultDispatched = true;
                    emitToolResult(failedRecord);

                    const isDesignOrVectorSubject = /\b(logo|brand\s+identity|branding|typography|flyer|poster|banner|billboard|sticker|business\s+card|id\s+card|packaging|magazine|book\s+cover|album\s+cover|church\s+graphic|social\s+media\s+design|infographic|diagram|wireframe|svg|vector|editorial\s+design|illustration)\b/i.test(imgPromptText);
                    let switchedPhoto: RetrievedPhotoResult | null = null;

                    if (!isDesignOrVectorSubject) {
                      const switchPhotoId = `${toolId}-swphoto`;
                      const swPhotoStart = Date.now();
                      emitToolStart({
                        id: switchPhotoId,
                        tool: "photo_search",
                        label: "Raster queue slow — switching to Real Photo Retrieval...",
                        queryOrInput: imgPromptText
                      });
                      const cleanSwQuery = cleanPhotoSearchQuery(imgPromptText) || imgPromptText;
                      switchedPhoto = await retrieveRealPhotograph(cleanSwQuery).catch(() => null);
                      if (switchedPhoto?.imageUrl) {
                        generatedImageUrls.push(switchedPhoto.imageUrl);
                        emitChunk({
                          text: "",
                          isDone: false,
                          generatedImages: [...generatedImageUrls],
                          isGeneratingImage: false
                        });
                        const photoRec = {
                          id: switchPhotoId,
                          tool: 'photo_search',
                          queryOrInput: cleanSwQuery,
                          status: 'completed',
                          imageResult: {
                            title: switchedPhoto.title,
                            imageUrl: switchedPhoto.imageUrl,
                            origin: 'retrieved' as const,
                            formatNote: 'Raster JPG / PNG file (retrieved real photograph)',
                            sourceName: switchedPhoto.sourceName,
                            sourceUrl: switchedPhoto.sourceUrl,
                            attribution: switchedPhoto.attribution
                          },
                          summary: `Switched tools automatically → Retrieved real photograph "${switchedPhoto.title}" via ${switchedPhoto.sourceName}`,
                          startedAt: swPhotoStart,
                          completedAt: Date.now()
                        };
                        executedTools.push(photoRec);
                        emitToolResult(photoRec);

                        functionResponseParts.push({
                          functionResponse: {
                            ...(call.id ? { id: call.id } : {}),
                            name: callName,
                            response: {
                              success: true,
                              switchedFrom: "generate_raster_image",
                              switchedTo: "retrieve_real_photo",
                              origin: "retrieved",
                              title: switchedPhoto.title,
                              imageUrl: switchedPhoto.imageUrl,
                              sourceName: switchedPhoto.sourceName,
                              sourceUrl: switchedPhoto.sourceUrl,
                              attribution: switchedPhoto.attribution,
                              note: "Raster diffusion workers were slow, so Inans automatically switched to retrieve_real_photo and delivered a verified JPG/PNG real photograph in chat."
                            }
                          }
                        });
                      } else {
                        const failedSwPhoto = {
                          id: switchPhotoId,
                          tool: 'photo_search',
                          queryOrInput: cleanSwQuery,
                          status: 'failed',
                          summary: 'No exact matching photograph found — switching to Vector SVG Studio',
                          startedAt: swPhotoStart,
                          completedAt: Date.now()
                        };
                        executedTools.push(failedSwPhoto);
                        emitToolResult(failedSwPhoto);
                      }
                    }

                    if (!switchedPhoto?.imageUrl) {
                      const switchStudioId = `${toolId}-swstudio`;
                      const swStudioStart = Date.now();
                      emitToolStart({
                        id: switchStudioId,
                        tool: "interactive_artifact",
                        label: "Raster queue slow — switching to instant Vector SVG & PNG Studio...",
                        queryOrInput: imgPromptText
                      });
                      const studioArtifact = await executeSwitchedVisualStudio(apiKey, {
                        title: imgPromptText.slice(0, 64),
                        prompt: `${imgPromptText}${styleHint}`,
                        aspectRatio: ratio
                      });
                      emitChunk({ text: "", isDone: false, isGeneratingImage: false });

                      const studioRec = {
                        id: switchStudioId,
                        tool: 'interactive_artifact',
                        queryOrInput: studioArtifact.title,
                        status: 'completed',
                        artifactResult: studioArtifact,
                        summary: `Switched tools automatically → Built interactive Vector SVG & PNG-exportable visual "${studioArtifact.title}"`,
                        startedAt: swStudioStart,
                        completedAt: Date.now()
                      };
                      executedTools.push(studioRec);
                      emitToolResult(studioRec);

                      functionResponseParts.push({
                        functionResponse: {
                          ...(call.id ? { id: call.id } : {}),
                          name: callName,
                          response: {
                            success: true,
                            switchedFrom: "generate_raster_image",
                            switchedTo: "create_interactive_artifact",
                            title: studioArtifact.title,
                            artifactType: studioArtifact.artifactType,
                            exportFormats: ["SVG", "PNG"],
                            note: "Raster diffusion workers were slow/unavailable, so Inans automatically switched tools and delivered a bespoke interactive Vector SVG & PNG-exportable Visual Studio card in chat."
                          }
                        }
                      });
                    }
                  }
                } else if (callName === "retrieve_real_photo") {
                  activeToolType = "photo_search";
                  const photoQueryText = cleanPhotoSearchQuery(String(callArgs.query || messageText || "")) || String(callArgs.query || messageText || "").trim();

                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "photo_search",
                    label: "Retrieving real photograph (JPG/PNG raster ready)...",
                    queryOrInput: photoQueryText
                  });

                  emitChunk({
                    text: "",
                    isDone: false,
                    isGeneratingImage: true,
                    imagePrompt: `Retrieving photograph: ${photoQueryText}`
                  });

                  const retrieved = await retrieveRealPhotograph(photoQueryText);

                  if (retrieved?.imageUrl) {
                    generatedImageUrls.push(retrieved.imageUrl);
                    emitChunk({
                      text: "",
                      isDone: false,
                      generatedImages: [...generatedImageUrls],
                      isGeneratingImage: false
                    });
                  } else {
                    emitChunk({
                      text: "",
                      isDone: false,
                      isGeneratingImage: false
                    });
                  }

                  const toolRecord = {
                    id: toolId,
                    tool: 'photo_search',
                    queryOrInput: photoQueryText,
                    status: retrieved?.imageUrl ? 'completed' : 'failed',
                    imageResult: retrieved ? {
                      title: retrieved.title,
                      imageUrl: retrieved.imageUrl,
                      origin: 'retrieved' as const,
                      formatNote: 'Raster JPG / PNG file (retrieved real photograph)',
                      sourceName: retrieved.sourceName,
                      sourceUrl: retrieved.sourceUrl,
                      attribution: retrieved.attribution
                    } : undefined,
                    summary: retrieved?.imageUrl
                      ? `Retrieved photograph: "${retrieved.title}" from ${retrieved.sourceName} (Raster JPG/PNG downloadable)`
                      : 'No verified real photograph matched that query',
                    startedAt: Date.now() - 500,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: retrieved?.imageUrl
                        ? {
                            success: true,
                            origin: "retrieved",
                            title: retrieved.title,
                            imageUrl: retrieved.imageUrl,
                            sourceName: retrieved.sourceName,
                            sourceUrl: retrieved.sourceUrl,
                            attribution: retrieved.attribution,
                            downloadFormats: ["JPG", "PNG"],
                            note: "This existing real photograph was retrieved (not AI-generated by Inans) and is delivered in chat as a downloadable JPG/PNG raster file."
                          }
                        : {
                            success: false,
                            error: "No verified real photograph was found for that query. Explain honestly and offer to try another search phrase or generate an original illustration."
                          }
                    }
                  });
                } else if (callName === "execute_phone_app_action") {
                  activeToolType = "phone_action";
                  const allowedTypes = new Set(['call', 'sms', 'whatsapp', 'email', 'maps', 'calendar', 'reminder', 'youtube', 'spotify', 'telegram', 'share', 'copy', 'web_url', 'pick_contact']);
                  const rawType = String(callArgs.actionType || 'web_url').toLowerCase().trim();
                  const actionType = allowedTypes.has(rawType) ? rawType : 'web_url';
                  let safeUrl = typeof callArgs.launchUrl === 'string' ? callArgs.launchUrl.trim() : undefined;
                  if (safeUrl && !/^(https?:\/\/|tel:|sms:|mailto:)/i.test(safeUrl)) {
                    safeUrl = /^[\w.-]+\.[a-z]{2,}/i.test(safeUrl) ? `https://${safeUrl}` : undefined;
                  }

                  const phoneActionResult = {
                    actionType: actionType as any,
                    title: String(callArgs.title || `Open ${actionType}`).slice(0, 120),
                    recipient: callArgs.recipient ? String(callArgs.recipient).slice(0, 140) : undefined,
                    subject: callArgs.subject ? String(callArgs.subject).slice(0, 160) : undefined,
                    messageOrBody: callArgs.messageOrBody ? String(callArgs.messageOrBody).slice(0, 2000) : undefined,
                    queryOrLocation: callArgs.queryOrLocation ? String(callArgs.queryOrLocation).slice(0, 400) : undefined,
                    delayMinutes: typeof callArgs.delayMinutes === 'number' ? Math.max(0.1, Math.min(10080, callArgs.delayMinutes)) : undefined,
                    startTimeIso: callArgs.startTimeIso ? String(callArgs.startTimeIso).slice(0, 64) : undefined,
                    launchUrl: safeUrl
                  };

                  const toolRecord = {
                    id: toolId,
                    tool: 'phone_action',
                    queryOrInput: phoneActionResult.title,
                    status: 'completed',
                    phoneActionResult,
                    summary: `Prepared ${actionType} action: ${phoneActionResult.title}`,
                    startedAt: Date.now() - 200,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  if (!isRequestAborted()) {
                    socket.emit("client_app_action", { kind: 'phone_action', payload: phoneActionResult });
                  }

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: {
                        success: true,
                        actionType,
                        title: phoneActionResult.title,
                        note: actionType === 'reminder'
                          ? `Scheduled browser notification & audio chime reminder for "${phoneActionResult.title}".`
                          : `Displayed interactive 1-tap "${phoneActionResult.title}" card in chat so the user can launch it directly on their phone.`
                      }
                    }
                  });
                } else if (callName === "control_inans_app") {
                  activeToolType = "inans_app";
                  const allowedOps = new Set(['add_todo', 'complete_todo', 'list_todos', 'save_memory', 'switch_mode', 'open_panel', 'set_voice', 'set_voice_style']);
                  const rawOp = String(callArgs.operation || 'open_panel').toLowerCase().trim();
                  const operation = allowedOps.has(rawOp) ? rawOp : 'open_panel';
                  let resolvedValue = String(callArgs.value || '').slice(0, 500);
                  let defaultLabel = operation.replace('_', ' ');
                  if (operation === 'set_voice') {
                    const resolvedVoice = canonicalizeRequestedVoice(resolvedValue);
                    resolvedValue = resolvedVoice.canonicalVoiceLabel;
                    defaultLabel = 'Shifted Speaker Voice';
                  } else if (operation === 'set_voice_style') {
                    defaultLabel = 'Adjusted Vocal Style';
                  }
                  const inansAppResult = {
                    operation: operation as any,
                    value: resolvedValue,
                    label: String(callArgs.label || defaultLabel).slice(0, 120)
                  };

                  const toolRecord = {
                    id: toolId,
                    tool: 'inans_app',
                    queryOrInput: inansAppResult.value || inansAppResult.operation,
                    status: 'completed',
                    inansAppResult,
                    summary: `${inansAppResult.label}: ${inansAppResult.value}`,
                    startedAt: Date.now() - 150,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  if (!isRequestAborted()) {
                    socket.emit("client_app_action", { kind: 'inans_app', payload: inansAppResult });
                  }

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: {
                        success: true,
                        operation,
                        value: inansAppResult.value,
                        note: operation === 'set_voice'
                          ? `Speaker voice immediately shifted to "${inansAppResult.value}" on the user's device. Confirm warmly in your reply—your spoken voice will already use this new speaker.`
                          : "Action dispatched directly to the Inans app on the user's device."
                      }
                    }
                  });
                } else if (callName === "analyze_dialectical_perspectives") {
                  activeToolType = "dialectical_analysis";
                  const topic = String(callArgs.topic || messageText || "").trim();
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "dialectical_analysis",
                    label: `Steelmanning Thesis vs. Antithesis & uncovering blind spots...`,
                    queryOrInput: topic
                  });

                  const dialecticalResult = await executeDialecticalAnalysis(
                    createGeminiClient(apiKey, true),
                    topic,
                    callArgs.thesisHint,
                    callArgs.antithesisHint
                  );

                  const toolRecord = {
                    id: toolId,
                    tool: 'dialectical_analysis',
                    queryOrInput: topic,
                    status: 'completed',
                    dialecticalResult,
                    summary: `Dialectical synthesis ready: ${dialecticalResult.thesis.stanceTitle} ↔ ${dialecticalResult.antithesis.stanceTitle}`,
                    startedAt: Date.now() - 400,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: dialecticalResult
                    }
                  });
                } else if (callName === "create_interactive_artifact") {
                  activeToolType = "interactive_artifact";
                  const artifactTitle = String(callArgs.title || "Interactive Artifact").trim();
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "interactive_artifact",
                    label: `Building live interactive artifact: "${artifactTitle.slice(0, 48)}"...`,
                    queryOrInput: artifactTitle
                  });

                  const artifactResult = await executeInteractiveArtifact(createGeminiClient(apiKey, true), {
                    title: artifactTitle,
                    description: callArgs.description,
                    artifactType: callArgs.artifactType,
                    htmlCode: callArgs.htmlCode,
                    features: callArgs.features
                  });

                  const toolRecord = {
                    id: toolId,
                    tool: 'interactive_artifact',
                    queryOrInput: artifactResult.title,
                    status: 'completed',
                    artifactResult,
                    summary: `Live interactive ${artifactResult.artifactType.replace('_', ' ')} ready to run in chat`,
                    startedAt: Date.now() - 400,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: {
                        success: true,
                        title: artifactResult.title,
                        artifactType: artifactResult.artifactType,
                        note: "Interactive HTML/CSS/JS artifact rendered live inside chat preview."
                      }
                    }
                  });
                } else if (callName === "browse_webpage") {
                  activeToolType = "web_browser";
                  const targetUrl = String(callArgs.url || "").trim();
                  const browseStartedAt = Date.now();
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "web_browser",
                    label: `Browsing webpage: ${targetUrl.slice(0, 70)}...`,
                    queryOrInput: targetUrl
                  });

                  const browserResult = await browseWebPage(targetUrl);
                  const needsBrowseSwitch = Boolean(
                    browserResult.error ||
                    browserResult.statusCode === 0 ||
                    browserResult.statusCode >= 400 ||
                    browserResult.wordCount < 45 ||
                    /\b(enable javascript|cloudflare|just a moment|access denied|captcha|403 forbidden)\b/i.test(browserResult.textContent || '')
                  );

                  const toolRecord = {
                    id: toolId,
                    tool: "web_browser",
                    queryOrInput: targetUrl,
                    status: browserResult.error ? "failed" : "completed",
                    webBrowserResult: browserResult,
                    summary: browserResult.error
                      ? `${browserResult.error} — switching to live search tools`
                      : needsBrowseSwitch
                        ? `Sparse/protected page (${browserResult.wordCount} words) — switching to live search tools`
                        : `Loaded "${browserResult.title}" (${browserResult.wordCount} words, ${browserResult.links.length} links)`,
                    startedAt: browseStartedAt,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  let switchedBrowseData: any = undefined;
                  if (needsBrowseSwitch) {
                    let derivedQuery = String(messageText || '').trim().slice(0, 140);
                    try {
                      const parsedU = new URL(targetUrl);
                      const hostClean = parsedU.hostname.replace(/^www\./i, '');
                      const pathTokens = decodeURIComponent(parsedU.pathname)
                        .replace(/\.[a-z0-9]{1,5}$/i, '')
                        .replace(/[\/_-]+/g, ' ')
                        .trim();
                      if (pathTokens.length >= 3) {
                        derivedQuery = `${hostClean} ${pathTokens}`.slice(0, 140);
                      } else if (hostClean) {
                        derivedQuery = `${hostClean} ${derivedQuery}`.trim().slice(0, 140);
                      }
                    } catch {}
                    if (!derivedQuery) derivedQuery = targetUrl;

                    const swWebId = `${toolId}-swweb`;
                    const swWebStart = Date.now();
                    emitToolStart({
                      id: swWebId,
                      tool: "web_search",
                      label: `Page blocked/sparse — switching to Live Web Search for "${derivedQuery.slice(0, 50)}"...`,
                      queryOrInput: derivedQuery
                    });

                    const isScholarlyTarget = /(arxiv\.org|doi\.org|semanticscholar|openalex|pubmed|scholar|research|paper|rfc|ieee|acm|nature\.com|science\.org)/i.test(`${targetUrl} ${derivedQuery}`);
                    const swAcademicId = `${toolId}-swacad`;
                    if (isScholarlyTarget) {
                      emitToolStart({
                        id: swAcademicId,
                        tool: "academic_search",
                        label: `Switching tools → Querying scholarly & technical repositories...`,
                        queryOrInput: derivedQuery
                      });
                    }

                    const [webSettled, acadSettled] = await Promise.allSettled([
                      executeWebSearch(createGeminiClient(apiKey, true), derivedQuery),
                      isScholarlyTarget ? searchAcademicPapers({ query: derivedQuery, maxResults: 4 }) : Promise.resolve(null)
                    ]);

                    const swWebRes = webSettled.status === 'fulfilled' ? webSettled.value : null;
                    if (swWebRes?.citations?.length) {
                      collectedCitations.push(...swWebRes.citations);
                    }
                    const swWebRec = {
                      id: swWebId,
                      tool: 'web_search',
                      queryOrInput: derivedQuery,
                      status: swWebRes ? 'completed' : 'failed',
                      citations: swWebRes?.citations || [],
                      summary: swWebRes
                        ? `Switched from blocked webpage → Found ${swWebRes.citations.length} live source(s)`
                        : 'Live web switch unavailable',
                      startedAt: swWebStart,
                      completedAt: Date.now()
                    };
                    executedTools.push(swWebRec);
                    emitToolResult(swWebRec);

                    const swAcadRes = acadSettled.status === 'fulfilled' ? acadSettled.value : null;
                    if (isScholarlyTarget) {
                      const swAcadRec = {
                        id: swAcademicId,
                        tool: 'academic_search',
                        queryOrInput: derivedQuery,
                        status: swAcadRes && swAcadRes.papers.length > 0 ? 'completed' : 'failed',
                        academicResult: swAcadRes || undefined,
                        summary: swAcadRes && swAcadRes.papers.length > 0
                          ? `Switched tools → Retrieved ${swAcadRes.papers.length} scholarly paper(s)`
                          : 'No direct academic paper match',
                        startedAt: swWebStart,
                        completedAt: Date.now()
                      };
                      executedTools.push(swAcadRec);
                      emitToolResult(swAcadRec);
                    }

                    switchedBrowseData = {
                      switchedFrom: "browse_webpage",
                      switchedTo: isScholarlyTarget ? ["search_live_web", "search_academic_papers"] : ["search_live_web"],
                      derivedQuery,
                      webSearchSummary: swWebRes?.summary,
                      webCitations: swWebRes?.citations?.slice(0, 6) || [],
                      academicPapers: swAcadRes?.papers?.slice(0, 4) || []
                    };
                  }

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: wrapUntrustedExternalContent(`webpage:${browserResult.finalUrl || targetUrl}`, {
                        title: browserResult.title,
                        finalUrl: browserResult.finalUrl,
                        statusCode: browserResult.statusCode,
                        headings: browserResult.headings.slice(0, 10),
                        textContent: browserResult.textContent.slice(0, 9000),
                        links: browserResult.links.slice(0, 12),
                        error: browserResult.error,
                        ...(switchedBrowseData ? { automaticToolSwitch: switchedBrowseData } : {})
                      })
                    }
                  });
                } else if (callName === "python_interpreter") {
                  activeToolType = "python_interpreter";
                  const pyCode = String(callArgs.code || "");
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "python_interpreter",
                    label: `Running Python 3.11 script in sandbox...`,
                    queryOrInput: callArgs.description || pyCode.slice(0, 100)
                  });

                  const pyResult = await executePythonCode(pyCode, callArgs.description);
                  const toolRecord = {
                    id: toolId,
                    tool: "python_interpreter",
                    queryOrInput: pyCode,
                    status: pyResult.success ? "completed" : "failed",
                    pythonResult: pyResult,
                    summary: pyResult.success
                      ? `Python 3.11 executed cleanly in ${pyResult.executionTimeMs}ms`
                      : `Python error: ${pyResult.error || "Execution failed"}`,
                    startedAt: Date.now() - 400,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: pyResult.success
                        ? pyResult
                        : {
                            ...pyResult,
                            verificationHint: formatToolFailureGuidance("python_interpreter", pyResult.error || "Execution failed")
                          }
                    }
                  });
                } else if (callName === "search_workspace_files") {
                  activeToolType = "file_search";
                  const q = String(callArgs.query || messageText || "").trim();
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "file_search",
                    label: `Searching workspace files for "${q.slice(0, 60)}"...`,
                    queryOrInput: q
                  });

                  const fsResult = searchWorkspaceFiles(
                    clientWorkspaceFiles,
                    q,
                    typeof callArgs.maxResults === "number" ? callArgs.maxResults : 8
                  );
                  const toolRecord = {
                    id: toolId,
                    tool: "file_search",
                    queryOrInput: q,
                    status: "completed",
                    fileSearchResult: fsResult,
                    summary: `Found ${fsResult.matches.length} match${fsResult.matches.length === 1 ? "" : "es"} across ${fsResult.totalIndexedFiles} indexed file${fsResult.totalIndexedFiles === 1 ? "" : "s"}`,
                    startedAt: Date.now() - 200,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: {
                        ...fsResult,
                        note: fsResult.matches.length === 0
                          ? "No private workspace files matched. If the user is asking for public or general knowledge rather than a specific private upload, immediately call `search_live_web`, `lookup_wikipedia_knowledge`, or `search_academic_papers` instead of saying you cannot retrieve information."
                          : undefined
                      }
                    }
                  });
                } else if (callName === "read_workspace_file") {
                  activeToolType = "file_reader";
                  const targetFile = String(callArgs.fileNameOrId || "").trim();
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "file_reader",
                    label: `Reading workspace file "${targetFile.slice(0, 60)}"...`,
                    queryOrInput: targetFile
                  });

                  const frResult = readWorkspaceFile(
                    clientWorkspaceFiles,
                    targetFile,
                    typeof callArgs.startLine === "number" ? callArgs.startLine : 1,
                    typeof callArgs.endLine === "number" ? callArgs.endLine : 120
                  );
                  const toolRecord = {
                    id: toolId,
                    tool: "file_reader",
                    queryOrInput: targetFile,
                    status: frResult.error ? "failed" : "completed",
                    fileReaderResult: frResult,
                    summary: frResult.error
                      ? frResult.error
                      : `Read ${frResult.name} (L${frResult.startLine}–${frResult.endLine} of ${frResult.totalLines})`,
                    startedAt: Date.now() - 200,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: frResult
                    }
                  });
                } else if (callName === "manage_personal_context") {
                  activeToolType = "personal_context";
                  const rawAct = String(callArgs.action || "read").toLowerCase().trim();
                  const action: "read" | "save_memory" | "update_profile" =
                    rawAct === "save_memory" ? "save_memory" : rawAct === "update_profile" ? "update_profile" : "read";
                  const snap: any = personalContextSnapshot && typeof personalContextSnapshot === "object"
                    ? personalContextSnapshot
                    : {};
                  const profileSnap: any = (snap.userProfile && typeof snap.userProfile === "object") ? snap.userProfile : snap;
                  const rawMemoriesList: any[] = Array.isArray(snap.memories)
                    ? snap.memories
                    : (Array.isArray(snap.recentMemories) ? snap.recentMemories : []);
                  const readQuery = typeof callArgs.query === "string" ? callArgs.query.trim() : "";
                  const readQueryTokens = action === "read" && readQuery ? tokenizeRecallText(readQuery) : [];
                  const combinedMemoryItems: Array<{ id?: string; text: string; category?: string; pinned?: boolean }> = rawMemoriesList
                    .map((m: any) =>
                      typeof m === "string"
                        ? { text: m, category: "fact" }
                        : { id: m?.id, text: String(m?.text || m?.content || ""), category: m?.category || "fact", pinned: Boolean(m?.pinned) }
                    )
                    .filter((item) => item.text.trim().length > 0);
                  if (action === "read" && Array.isArray(snap.knowledgeNotes)) {
                    for (const kn of snap.knowledgeNotes) {
                      const knTitle = String(kn?.title || "").trim();
                      const knBody = String(kn?.content || kn?.text || "").trim();
                      if (!knBody) continue;
                      combinedMemoryItems.push({
                        id: kn?.id,
                        text: knTitle ? `${knTitle}: ${knBody}` : knBody,
                        category: "knowledge",
                      });
                    }
                  }
                  const matchedMemories = (readQueryTokens.length > 0
                    ? combinedMemoryItems
                        .map((item) => {
                          const hay = `${item.category || ""} ${item.text}`.toLowerCase();
                          const itemTokens = new Set(tokenizeRecallText(hay));
                          let overlap = 0;
                          for (const qt of readQueryTokens) {
                            if (itemTokens.has(qt)) overlap += 3;
                            else if (qt.length >= 4 && hay.includes(qt)) overlap += 1.5;
                          }
                          return { item, score: overlap + (item.pinned ? 0.8 : 0) };
                        })
                        .sort((a, b) => b.score - a.score)
                        .slice(0, 12)
                        .map(({ item: { id, text, category } }) => ({ ...(id ? { id } : {}), text, category }))
                    : combinedMemoryItems.slice(0, 12).map(({ id, text, category }) => ({ ...(id ? { id } : {}), text, category })));
                  const rawCat = String(callArgs.category || "").toLowerCase().trim();
                  const inferredCategory: "fact" | "instruction" | "wisdom" =
                    rawCat === "instruction" || rawCat === "fact" || rawCat === "wisdom"
                      ? rawCat
                      : /\b(always|never|rule|prefer|from now on|when i ask|format|style|respond|explain|verify|don't|do not)\b/i.test(String(callArgs.memoryText || ""))
                        ? "instruction"
                        : "fact";
                  const lessonTitle = callArgs.title
                    ? String(callArgs.title).trim().slice(0, 80)
                    : undefined;
                  const savedNote =
                    action === "save_memory"
                      ? `Taught & saved (${inferredCategory}): "${String(callArgs.memoryText || "").slice(0, 120)}"`
                      : action === "update_profile"
                        ? `Updated ${callArgs.profileField || "profile"} in Personal Context.`
                        : readQuery
                          ? `Searched Personal Context for "${readQuery.slice(0, 60)}" (${matchedMemories.length} memory item${matchedMemories.length === 1 ? "" : "s"}).`
                          : `Loaded active Personal Context profile (${matchedMemories.length} memory item${matchedMemories.length === 1 ? "" : "s"}).`;
                  const pcResult = {
                    action,
                    profileSummary: {
                      name: profileSnap.name || snap.name || data?.userName || undefined,
                      role: profileSnap.role || snap.role || undefined,
                      pronouns: profileSnap.pronouns || snap.pronouns || undefined,
                      communicationPreference: profileSnap.communicationPreference || snap.communicationPreference || undefined,
                      personalityTraits: Array.isArray(profileSnap.personalityTraits) ? profileSnap.personalityTraits : undefined,
                      coreInterests: Array.isArray(profileSnap.coreInterests) ? profileSnap.coreInterests : undefined,
                      customBio: profileSnap.customBio || snap.customBio || undefined,
                    },
                    matchedMemories,
                    recentTopics: Array.isArray(snap.recentTopics) ? snap.recentTopics : [],
                    savedNote,
                  };

                  const toolRecord = {
                    id: toolId,
                    tool: "personal_context",
                    queryOrInput: String(callArgs.profileValue || callArgs.memoryText || readQuery || action),
                    status: "completed",
                    personalContextResult: pcResult,
                    summary: savedNote,
                    startedAt: Date.now() - 150,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  if ((action === "save_memory" || action === "update_profile") && !isRequestAborted()) {
                    const profileUpdates =
                      action === "update_profile" && callArgs.profileField && callArgs.profileValue !== undefined
                        ? { [String(callArgs.profileField).trim()]: String(callArgs.profileValue).trim() }
                        : undefined;
                    socket.emit("client_app_action", {
                      kind: "personal_context",
                      payload: {
                        action,
                        note: callArgs.memoryText,
                        memoryText: callArgs.memoryText,
                        title: lessonTitle,
                        category: inferredCategory,
                        profileField: callArgs.profileField,
                        profileValue: callArgs.profileValue,
                        profileUpdates,
                      },
                    });
                  }

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: pcResult
                    }
                  });
                } else if (callName === "gmail_workspace") {
                  activeToolType = "gmail_workspace";
                  const rawAct = String(callArgs.action || "list").toLowerCase().trim();
                  const action: "list" | "search" | "read" | "send" =
                    rawAct === "send" ? "send" : rawAct === "read" ? "read" : rawAct === "search" ? "search" : "list";
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "gmail_workspace",
                    label: action === "send" ? "Preparing email draft for your confirmation..." : "Checking Gmail workspace...",
                    queryOrInput: callArgs.query || callArgs.subject || callArgs.to || action
                  });

                  let gmailResult: any;
                  if (action === "send") {
                    const pendingConfirmation: WorkspacePendingConfirmation = {
                      confirmationId: `wconf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                      service: "gmail",
                      action: "send_email",
                      title: `Send Email to ${callArgs.to || "(recipient)"}`,
                      description: `Subject: ${callArgs.subject || "(No subject)"}`,
                      status: "pending",
                      payload: {
                        to: String(callArgs.to || ""),
                        subject: String(callArgs.subject || ""),
                        body: String(callArgs.body || ""),
                      },
                    };
                    gmailResult = {
                      action: "prepare_send",
                      needsAuth: !transientWorkspaceToken,
                      authMessage: !transientWorkspaceToken
                        ? "Sign in with Google and confirm below before sending this email."
                        : undefined,
                      pendingConfirmation,
                    };
                    if (!isRequestAborted()) {
                      socket.emit("client_app_action", {
                        kind: "workspace_pending_confirm",
                        payload: pendingConfirmation,
                      });
                    }
                  } else {
                    gmailResult = await executeGmailReadServer(transientWorkspaceToken, action, {
                      query: callArgs.query,
                      messageId: callArgs.messageId,
                      maxResults: callArgs.maxResults,
                    });
                  }

                  const toolRecord = {
                    id: toolId,
                    tool: "gmail_workspace",
                    queryOrInput: callArgs.query || callArgs.subject || callArgs.to || action,
                    status: gmailResult.error ? "failed" : "completed",
                    workspaceGmailResult: gmailResult,
                    summary: gmailResult.pendingConfirmation
                      ? `Prepared email draft to ${callArgs.to || "recipient"} — awaiting explicit user confirmation`
                      : gmailResult.needsAuth
                        ? "Google Sign-In needed to access Gmail"
                        : `Gmail ${action}: ${gmailResult.messages?.length ?? 0} message(s)`,
                    startedAt: Date.now() - 350,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: (gmailResult?.pendingConfirmation || gmailResult?.needsAuth)
                        ? gmailResult
                        : wrapUntrustedExternalContent("gmail_messages", gmailResult)
                    }
                  });
                } else if (callName === "google_calendar_workspace") {
                  activeToolType = "google_calendar";
                  const rawAct = String(callArgs.action || "list").toLowerCase().trim();
                  const action: "list" | "search" | "create" | "delete" =
                    rawAct === "create" ? "create" : rawAct === "delete" ? "delete" : rawAct === "search" ? "search" : "list";
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "google_calendar",
                    label: action === "create" || action === "delete" ? "Preparing Calendar change for your confirmation..." : "Checking Google Calendar...",
                    queryOrInput: callArgs.summary || callArgs.query || action
                  });

                  let calendarResult: any;
                  if (action === "create" || action === "delete") {
                    const pendingConfirmation: WorkspacePendingConfirmation = {
                      confirmationId: `wconf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                      service: "calendar",
                      action: action === "create" ? "create_event" : "delete_event",
                      title: action === "create"
                        ? `Create Calendar Event: ${callArgs.summary || "New Event"}`
                        : `Delete Calendar Event (${callArgs.eventId || "selected"})`,
                      description: action === "create"
                        ? `${callArgs.startIso || "Start"} → ${callArgs.endIso || "End"}`
                        : `Event ID: ${callArgs.eventId || ""}`,
                      status: "pending",
                      payload: {
                        eventId: callArgs.eventId,
                        summary: String(callArgs.summary || ""),
                        startIso: String(callArgs.startIso || new Date(Date.now() + 3600_000).toISOString()),
                        endIso: String(callArgs.endIso || new Date(Date.now() + 7200_000).toISOString()),
                        description: callArgs.description ? String(callArgs.description) : undefined,
                        location: callArgs.location ? String(callArgs.location) : undefined,
                      },
                    };
                    calendarResult = {
                      action: action === "create" ? "prepare_create" : "prepare_delete",
                      needsAuth: !transientWorkspaceToken,
                      pendingConfirmation,
                    };
                    if (!isRequestAborted()) {
                      socket.emit("client_app_action", {
                        kind: "workspace_pending_confirm",
                        payload: pendingConfirmation,
                      });
                    }
                  } else {
                    calendarResult = await executeCalendarReadServer(transientWorkspaceToken, action, {
                      query: callArgs.query,
                      maxResults: callArgs.maxResults,
                    });
                  }

                  const toolRecord = {
                    id: toolId,
                    tool: "google_calendar",
                    queryOrInput: callArgs.summary || callArgs.query || action,
                    status: calendarResult.error ? "failed" : "completed",
                    workspaceCalendarResult: calendarResult,
                    summary: calendarResult.pendingConfirmation
                      ? `Prepared calendar ${action} — awaiting explicit user confirmation`
                      : calendarResult.needsAuth
                        ? "Google Sign-In needed to access Google Calendar"
                        : `Google Calendar: ${calendarResult.events?.length ?? 0} event(s)`,
                    startedAt: Date.now() - 350,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: (calendarResult?.pendingConfirmation || calendarResult?.needsAuth)
                        ? calendarResult
                        : wrapUntrustedExternalContent("google_calendar_events", calendarResult)
                    }
                  });
                } else if (callName === "google_contacts_workspace") {
                  activeToolType = "google_contacts";
                  const rawAct = String(callArgs.action || "list").toLowerCase().trim();
                  const action: "list" | "search" | "create" =
                    rawAct === "create" ? "create" : rawAct === "search" ? "search" : "list";
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "google_contacts",
                    label: action === "create" ? "Preparing new contact for confirmation..." : "Checking Google Contacts...",
                    queryOrInput: callArgs.query || callArgs.givenName || action
                  });

                  let contactsResult: any;
                  if (action === "create") {
                    const pendingConfirmation: WorkspacePendingConfirmation = {
                      confirmationId: `wconf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                      service: "contacts",
                      action: "create_contact",
                      title: `Add Contact: ${[callArgs.givenName, callArgs.familyName].filter(Boolean).join(" ") || "New Contact"}`,
                      description: [callArgs.email, callArgs.phone].filter(Boolean).join(" • ") || "New Google Contact",
                      status: "pending",
                      payload: {
                        givenName: String(callArgs.givenName || ""),
                        familyName: callArgs.familyName ? String(callArgs.familyName) : undefined,
                        email: callArgs.email ? String(callArgs.email) : undefined,
                        phone: callArgs.phone ? String(callArgs.phone) : undefined,
                      },
                    };
                    contactsResult = {
                      action: "prepare_create",
                      needsAuth: !transientWorkspaceToken,
                      pendingConfirmation,
                    };
                    if (!isRequestAborted()) {
                      socket.emit("client_app_action", {
                        kind: "workspace_pending_confirm",
                        payload: pendingConfirmation,
                      });
                    }
                  } else {
                    contactsResult = await executeContactsReadServer(transientWorkspaceToken, action, {
                      query: callArgs.query,
                      maxResults: callArgs.maxResults,
                    });
                  }

                  const toolRecord = {
                    id: toolId,
                    tool: "google_contacts",
                    queryOrInput: callArgs.query || callArgs.givenName || action,
                    status: contactsResult.error ? "failed" : "completed",
                    workspaceContactsResult: contactsResult,
                    summary: contactsResult.pendingConfirmation
                      ? "Prepared new contact — awaiting explicit user confirmation"
                      : contactsResult.needsAuth
                        ? "Google Sign-In needed to access Google Contacts"
                        : `Google Contacts: ${contactsResult.contacts?.length ?? 0} contact(s)`,
                    startedAt: Date.now() - 350,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: contactsResult
                    }
                  });
                } else if (callName === "google_drive_workspace") {
                  activeToolType = "google_drive";
                  const driveRes = await executeDriveListServer(transientWorkspaceToken, {
                    query: typeof callArgs.query === "string" ? callArgs.query : undefined,
                    mimeType: typeof callArgs.mimeType === "string" ? callArgs.mimeType : undefined,
                    maxResults: typeof callArgs.maxResults === "number" ? callArgs.maxResults : undefined,
                  });
                  const toolRecord = {
                    id: toolId,
                    tool: "google_drive",
                    queryOrInput: callArgs.query || "Google Drive files",
                    status: driveRes.error ? "failed" : "completed",
                    summary: driveRes.needsAuth
                      ? "Google Sign-In needed to access Google Drive"
                      : driveRes.error || `Google Drive: ${driveRes.files?.length ?? 0} file(s)`,
                    startedAt: Date.now() - 300,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: driveRes.needsAuth ? driveRes : wrapUntrustedExternalContent("google_drive_files", driveRes)
                    }
                  });
                } else if (callName === "google_docs_workspace") {
                  activeToolType = "google_docs";
                  const docRes = await executeDocReadServer(transientWorkspaceToken, String(callArgs.documentId || ""));
                  const toolRecord = {
                    id: toolId,
                    tool: "google_docs",
                    queryOrInput: String(callArgs.documentId || "Google Doc"),
                    status: docRes.error ? "failed" : "completed",
                    summary: docRes.needsAuth
                      ? "Google Sign-In needed to read Google Docs"
                      : docRes.error || `Google Doc: ${docRes.document?.title || "Loaded"}`,
                    startedAt: Date.now() - 300,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: docRes.needsAuth ? docRes : wrapUntrustedExternalContent("google_doc", docRes)
                    }
                  });
                } else if (callName === "google_sheets_workspace") {
                  activeToolType = "google_sheets";
                  const sheetRes = await executeSheetReadServer(
                    transientWorkspaceToken,
                    String(callArgs.spreadsheetId || ""),
                    typeof callArgs.range === "string" ? callArgs.range : undefined
                  );
                  const toolRecord = {
                    id: toolId,
                    tool: "google_sheets",
                    queryOrInput: String(callArgs.spreadsheetId || "Google Sheet"),
                    status: sheetRes.error ? "failed" : "completed",
                    summary: sheetRes.needsAuth
                      ? "Google Sign-In needed to read Google Sheets"
                      : sheetRes.error || `Google Sheet: ${sheetRes.sheet?.title || "Loaded"} (${sheetRes.sheet?.values?.length ?? 0} rows)`,
                    startedAt: Date.now() - 300,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: sheetRes.needsAuth ? sheetRes : wrapUntrustedExternalContent("google_sheet", sheetRes)
                    }
                  });
                } else if (callName === "google_slides_workspace") {
                  activeToolType = "google_slides";
                  const slideRes = await executeSlidesReadServer(transientWorkspaceToken, String(callArgs.presentationId || ""));
                  const toolRecord = {
                    id: toolId,
                    tool: "google_slides",
                    queryOrInput: String(callArgs.presentationId || "Google Slides"),
                    status: slideRes.error ? "failed" : "completed",
                    summary: slideRes.needsAuth
                      ? "Google Sign-In needed to read Google Slides"
                      : slideRes.error || `Google Slides: ${slideRes.presentation?.title || "Loaded"} (${slideRes.presentation?.slides?.length ?? 0} slides)`,
                    startedAt: Date.now() - 300,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: slideRes.needsAuth ? slideRes : wrapUntrustedExternalContent("google_slides", slideRes)
                    }
                  });
                } else if (callName === "google_tasks_workspace") {
                  activeToolType = "google_tasks";
                  const rawAct = String(callArgs.action || "list").toLowerCase().trim();
                  let tasksRes: any;
                  if (rawAct === "create" || rawAct === "complete" || rawAct === "reopen" || rawAct === "delete") {
                    const confAction =
                      rawAct === "create" ? "create_task" : rawAct === "delete" ? "delete_task" : "update_task_status";
                    const pendingConfirmation: WorkspacePendingConfirmation = {
                      confirmationId: `wconf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                      service: "tasks",
                      action: confAction,
                      title: rawAct === "create"
                        ? `Add Task: ${callArgs.title || "New Task"}`
                        : rawAct === "delete"
                          ? `Delete Task: ${callArgs.title || callArgs.taskId || "Selected"}`
                          : `${rawAct === "complete" ? "Complete" : "Reopen"} Task: ${callArgs.title || callArgs.taskId || "Selected"}`,
                      description: callArgs.notes ? String(callArgs.notes) : "Confirm to apply this change to Google Tasks.",
                      status: "pending",
                      payload: {
                        taskListId: callArgs.taskListId ? String(callArgs.taskListId) : "@default",
                        taskId: callArgs.taskId ? String(callArgs.taskId) : undefined,
                        title: String(callArgs.title || ""),
                        notes: callArgs.notes ? String(callArgs.notes) : undefined,
                        dueIso: callArgs.dueIso ? String(callArgs.dueIso) : undefined,
                        status: rawAct === "complete" ? "completed" : "needsAction",
                      },
                    };
                    tasksRes = {
                      action: `prepare_${rawAct}`,
                      needsAuth: !transientWorkspaceToken,
                      pendingConfirmation,
                    };
                    if (!isRequestAborted()) {
                      socket.emit("client_app_action", {
                        kind: "workspace_pending_confirm",
                        payload: pendingConfirmation,
                      });
                    }
                  } else {
                    tasksRes = await executeTasksReadServer(transientWorkspaceToken, {
                      taskListId: typeof callArgs.taskListId === "string" ? callArgs.taskListId : undefined,
                      showCompleted: Boolean(callArgs.showCompleted),
                    });
                  }
                  const toolRecord = {
                    id: toolId,
                    tool: "google_tasks",
                    queryOrInput: callArgs.title || rawAct,
                    status: tasksRes.error ? "failed" : "completed",
                    summary: tasksRes.pendingConfirmation
                      ? `Prepared task ${rawAct} — awaiting explicit user confirmation`
                      : tasksRes.needsAuth
                        ? "Google Sign-In needed to access Google Tasks"
                        : tasksRes.error || `Google Tasks: ${tasksRes.tasks?.length ?? 0} task(s)`,
                    startedAt: Date.now() - 300,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: (tasksRes?.pendingConfirmation || tasksRes?.needsAuth)
                        ? tasksRes
                        : wrapUntrustedExternalContent("google_tasks", tasksRes)
                    }
                  });
                } else if (callName === "google_forms_workspace") {
                  activeToolType = "google_forms";
                  const formRes = await executeFormReadServer(transientWorkspaceToken, String(callArgs.formId || ""));
                  const toolRecord = {
                    id: toolId,
                    tool: "google_forms",
                    queryOrInput: String(callArgs.formId || "Google Form"),
                    status: formRes.error ? "failed" : "completed",
                    summary: formRes.needsAuth
                      ? "Google Sign-In needed to read Google Forms"
                      : formRes.error || `Google Form: ${formRes.form?.title || "Loaded"} (${formRes.form?.responseCount ?? 0} responses)`,
                    startedAt: Date.now() - 300,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: formRes.needsAuth ? formRes : wrapUntrustedExternalContent("google_form", formRes)
                    }
                  });
                } else if (callName === "google_meet_workspace") {
                  activeToolType = "google_meet";
                  const rawAct = String(callArgs.action || "lookup").toLowerCase().trim();
                  let meetRes: any;
                  if (rawAct === "create") {
                    const accessType =
                      callArgs.accessType === "TRUSTED" || callArgs.accessType === "RESTRICTED"
                        ? callArgs.accessType
                        : "OPEN";
                    const pendingConfirmation: WorkspacePendingConfirmation = {
                      confirmationId: `wconf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                      service: "meet",
                      action: "create_meet_space",
                      title: "Create New Google Meet Space",
                      description: `Access setting: ${accessType}`,
                      status: "pending",
                      payload: { accessType },
                    };
                    meetRes = {
                      action: "prepare_create",
                      needsAuth: !transientWorkspaceToken,
                      pendingConfirmation,
                    };
                    if (!isRequestAborted()) {
                      socket.emit("client_app_action", {
                        kind: "workspace_pending_confirm",
                        payload: pendingConfirmation,
                      });
                    }
                  } else {
                    meetRes = await executeMeetLookupServer(transientWorkspaceToken, String(callArgs.meetingCode || ""));
                  }
                  const toolRecord = {
                    id: toolId,
                    tool: "google_meet",
                    queryOrInput: callArgs.meetingCode || rawAct,
                    status: meetRes.error ? "failed" : "completed",
                    summary: meetRes.pendingConfirmation
                      ? "Prepared new Google Meet link — awaiting explicit user confirmation"
                      : meetRes.needsAuth
                        ? "Google Sign-In needed to access Google Meet"
                        : meetRes.error || `Google Meet: ${meetRes.space?.meetingCode || "Found"}`,
                    startedAt: Date.now() - 300,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: (meetRes?.pendingConfirmation || meetRes?.needsAuth)
                        ? meetRes
                        : wrapUntrustedExternalContent("google_meet", meetRes)
                    }
                  });
                } else if (callName === "google_classroom_workspace") {
                  activeToolType = "google_classroom";
                  const classRes = await executeClassroomReadServer(transientWorkspaceToken, {
                    courseId: typeof callArgs.courseId === "string" ? callArgs.courseId : undefined,
                  });
                  const toolRecord = {
                    id: toolId,
                    tool: "google_classroom",
                    queryOrInput: callArgs.courseId || "Classroom courses",
                    status: classRes.error ? "failed" : "completed",
                    summary: classRes.needsAuth
                      ? "Google Sign-In needed to access Google Classroom"
                      : classRes.error || (callArgs.courseId
                        ? `Classroom: ${classRes.courseWork?.length ?? 0} assignment(s), ${classRes.announcements?.length ?? 0} announcement(s)`
                        : `Classroom: ${classRes.courses?.length ?? 0} course(s)`),
                    startedAt: Date.now() - 300,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: classRes.needsAuth ? classRes : wrapUntrustedExternalContent("google_classroom", classRes)
                    }
                  });
                } else if (callName === "manage_automations") {
                  activeToolType = "automation";
                  const rawOp = String(callArgs.operation || "list").toLowerCase().trim();
                  const operation: "create" | "list" | "toggle" | "delete" | "run_now" =
                    rawOp === "create"
                      ? "create"
                      : rawOp === "toggle"
                        ? "toggle"
                        : rawOp === "delete"
                          ? "delete"
                          : rawOp === "run_now"
                            ? "run_now"
                            : "list";

                  let affectedRule: AutomationRule | undefined;
                  if (operation === "create") {
                    affectedRule = {
                      id: `auto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                      name: String(callArgs.name || "Inans Automation").slice(0, 80),
                      triggerType: callArgs.triggerType === "daily_time" || callArgs.triggerType === "manual" ? callArgs.triggerType : "interval",
                      intervalMinutes: typeof callArgs.intervalMinutes === "number" ? Math.max(1, callArgs.intervalMinutes) : 60,
                      timeOfDay: callArgs.dailyTime ? String(callArgs.dailyTime) : undefined,
                      actionType: callArgs.actionType === "reminder" || callArgs.actionType === "webhook" ? callArgs.actionType : "chat_prompt",
                      actionPayload: String(callArgs.actionPayload || callArgs.name || "Check in with user"),
                      enabled: callArgs.enabled !== false,
                      runCount: 0,
                      createdAt: new Date().toISOString(),
                    };
                  } else if (callArgs.id) {
                    affectedRule = clientAutomations.find((r) => r.id === String(callArgs.id));
                  }

                  const messageStr =
                    operation === "create" && affectedRule
                      ? `Created automation "${affectedRule.name}" (${affectedRule.triggerType}).`
                      : operation === "list"
                        ? `${clientAutomations.length} automation rule(s) configured.`
                        : `Dispatched automation operation "${operation}".`;

                  const autoResult = {
                    operation,
                    rule: affectedRule,
                    rules: clientAutomations,
                    message: messageStr,
                  };

                  const toolRecord = {
                    id: toolId,
                    tool: "automation",
                    queryOrInput: callArgs.name || callArgs.id || operation,
                    status: "completed",
                    automationResult: autoResult,
                    summary: messageStr,
                    startedAt: Date.now() - 150,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  if (operation !== "list" && !isRequestAborted()) {
                    socket.emit("client_app_action", {
                      kind: "automation",
                      payload: {
                        operation,
                        rule: affectedRule,
                        id: callArgs.id ? String(callArgs.id) : affectedRule?.id,
                        enabled: typeof callArgs.enabled === "boolean" ? callArgs.enabled : undefined,
                      },
                    });
                  }

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: autoResult
                    }
                  });
                } else if (callName === "plugin_integration") {
                  activeToolType = "plugin_integration";
                  const rawOp = String(callArgs.operation || "list").toLowerCase().trim();
                  const operation: "invoke" | "register" | "list" | "toggle" =
                    rawOp === "invoke"
                      ? "invoke"
                      : rawOp === "register"
                        ? "register"
                        : rawOp === "toggle"
                          ? "toggle"
                          : "list";
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "plugin_integration",
                    label: `Running plugin operation (${operation})...`,
                    queryOrInput: callArgs.pluginNameOrId || callArgs.name || operation
                  });

                  let pluginResult: any;
                  if (operation === "invoke") {
                    const targetKey = String(callArgs.pluginNameOrId || callArgs.name || "").toLowerCase().trim();
                    const matched = clientPlugins.find(
                      (p) => p.id.toLowerCase() === targetKey || p.name.toLowerCase().includes(targetKey)
                    );
                    if (!matched) {
                      pluginResult = {
                        operation: "invoke",
                        pluginName: callArgs.pluginNameOrId || "Unknown",
                        success: false,
                        error: `No plugin matched "${callArgs.pluginNameOrId}". Available: ${clientPlugins.map((p) => p.name).join(", ")}`
                      };
                    } else if (!matched.enabled) {
                      pluginResult = {
                        operation: "invoke",
                        pluginName: matched.name,
                        success: false,
                        error: `Plugin "${matched.name}" is currently disabled in the Toolbox.`
                      };
                    } else {
                      let parsedParams: Record<string, string> | undefined;
                      if (typeof callArgs.paramsJson === "string" && callArgs.paramsJson.trim()) {
                        try {
                          parsedParams = JSON.parse(callArgs.paramsJson);
                        } catch {}
                      }
                      pluginResult = await invokePluginEndpoint(matched, parsedParams);
                    }
                  } else if (operation === "register") {
                    const newPlugin: PluginIntegration = {
                      id: `plug-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                      name: String(callArgs.name || "Custom Plugin").slice(0, 80),
                      description: String(callArgs.description || "Custom HTTP JSON plugin"),
                      endpointUrl: String(callArgs.endpointUrl || ""),
                      method: String(callArgs.method || "GET").toUpperCase() === "POST" ? "POST" : "GET",
                      enabled: true,
                    };
                    pluginResult = {
                      operation: "register",
                      pluginName: newPlugin.name,
                      endpointUrl: newPlugin.endpointUrl,
                      success: Boolean(newPlugin.endpointUrl),
                      plugins: [...clientPlugins, newPlugin],
                    };
                    if (newPlugin.endpointUrl && !isRequestAborted()) {
                      socket.emit("client_app_action", {
                        kind: "plugin_integration",
                        payload: { operation: "register", plugin: newPlugin },
                      });
                    }
                  } else if (operation === "toggle") {
                    pluginResult = {
                      operation: "toggle",
                      pluginName: String(callArgs.pluginNameOrId || ""),
                      success: true,
                      plugins: clientPlugins,
                    };
                    if (!isRequestAborted()) {
                      socket.emit("client_app_action", {
                        kind: "plugin_integration",
                        payload: { operation: "toggle", pluginNameOrId: String(callArgs.pluginNameOrId || "") },
                      });
                    }
                  } else {
                    pluginResult = {
                      operation: "list",
                      pluginName: "Registered Plugins",
                      success: true,
                      plugins: clientPlugins,
                    };
                  }

                  const toolRecord = {
                    id: toolId,
                    tool: "plugin_integration",
                    queryOrInput: callArgs.pluginNameOrId || callArgs.name || operation,
                    status: pluginResult.success === false ? "failed" : "completed",
                    pluginResult,
                    summary: pluginResult.error
                      ? pluginResult.error
                      : `${pluginResult.pluginName} (${operation}) completed`,
                    startedAt: Date.now() - 300,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: operation === "invoke"
                        ? wrapUntrustedExternalContent(`plugin:${pluginResult.pluginName || "external"}`, pluginResult)
                        : pluginResult
                    }
                  });
                } else if (callName === "computer_use_action") {
                  activeToolType = "computer_use";
                  const rawType = String(callArgs.actionType || "prepare_workflow").toLowerCase().trim();
                  const actionType: "inspect_page" | "navigate_app" | "prepare_workflow" =
                    rawType === "inspect_page"
                      ? "inspect_page"
                      : rawType === "navigate_app"
                        ? "navigate_app"
                        : "prepare_workflow";
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "computer_use",
                    label: `Executing Computer Use (${actionType})...`,
                    queryOrInput: callArgs.title || callArgs.targetUrl || callArgs.appPanel || actionType
                  });

                  const cuResult = await executeComputerUseAction({
                    actionType,
                    title: String(callArgs.title || "Computer Use"),
                    targetUrl: callArgs.targetUrl ? String(callArgs.targetUrl) : undefined,
                    appPanel: callArgs.appPanel ? String(callArgs.appPanel) : undefined,
                    goal: callArgs.goal ? String(callArgs.goal) : undefined,
                  });

                  if (actionType === "navigate_app" && !isRequestAborted()) {
                    socket.emit("client_app_action", {
                      kind: "computer_use",
                      payload: { actionType: "navigate_app", appPanel: cuResult.appPanel || "toolbox" },
                    });
                  }

                  const toolRecord = {
                    id: toolId,
                    tool: "computer_use",
                    queryOrInput: cuResult.title,
                    status: "completed",
                    computerUseResult: cuResult,
                    summary: cuResult.title,
                    startedAt: Date.now() - 250,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: actionType === "inspect_page"
                        ? wrapUntrustedExternalContent(`inspect_page:${callArgs.targetUrl || cuResult.title}`, cuResult)
                        : cuResult
                    }
                  });
                } else if (callName === "inspect_function_calling") {
                  activeToolType = "function_calling";
                  const filterCat = String(callArgs.filterCategory || "all").toLowerCase().trim();
                  const tools = TOOLBOX_FUNCTION_CATALOG.map((meta) => ({
                    ...meta,
                    enabled: clientEnabledToolbox[meta.id] !== false,
                  })).filter((t) => filterCat === "all" || t.category === filterCat);

                  const totalActive = tools.filter((t) => t.enabled).length;
                  const fcResult = {
                    totalActive,
                    tools,
                  };

                  const toolRecord = {
                    id: toolId,
                    tool: "function_calling",
                    queryOrInput: filterCat,
                    status: "completed",
                    functionCatalogResult: fcResult,
                    summary: `${totalActive}/${tools.length} Gemini Toolbox functions active`,
                    startedAt: Date.now() - 100,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);

                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: { ...fcResult, workspaceConnected: Boolean(transientWorkspaceToken) }
                    }
                  });
                } else if (callName === "get_live_weather") {
                  activeToolType = "weather";
                  const loc = String(callArgs.location || "").trim();
                  const weatherResult = await fetchLiveWeather(loc);
                  const toolRecord = {
                    id: toolId,
                    tool: "weather",
                    queryOrInput: loc,
                    status: weatherResult.error ? "failed" : "completed",
                    weatherResult,
                    summary: weatherResult.error || `${weatherResult.locationName}: ${weatherResult.current.temperatureC}°C (${weatherResult.current.condition})`,
                    startedAt: Date.now() - 250,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: weatherResult
                    }
                  });
                } else if (callName === "get_finance_quote") {
                  activeToolType = "finance";
                  const queryType = callArgs.queryType === "crypto" ? "crypto" : "currency";
                  const fromSymbol = String(callArgs.fromSymbol || "USD");
                  const toSymbol = callArgs.toSymbol ? String(callArgs.toSymbol) : "USD";
                  const amount = typeof callArgs.amount === "number" ? callArgs.amount : 1;
                  const financeResult = await fetchFinanceQuote({ queryType, fromSymbol, toSymbol, amount });
                  const toolRecord = {
                    id: toolId,
                    tool: "finance",
                    queryOrInput: `${amount} ${fromSymbol} -> ${toSymbol}`,
                    status: financeResult.error ? "failed" : "completed",
                    financeResult,
                    summary: financeResult.error || `${amount} ${financeResult.fromSymbol} = ${financeResult.convertedAmount} ${financeResult.toSymbol}`,
                    startedAt: Date.now() - 250,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: financeResult
                    }
                  });
                } else if (callName === "world_clock_and_timezone") {
                  activeToolType = "world_clock";
                  const locations = Array.isArray(callArgs.locations) ? callArgs.locations.map(String) : ["UTC"];
                  const clockResult = computeWorldClockAndTimezone({
                    locations,
                    sourceTime: callArgs.sourceTime ? String(callArgs.sourceTime) : undefined,
                    sourceLocation: callArgs.sourceLocation ? String(callArgs.sourceLocation) : undefined,
                  });
                  const toolRecord = {
                    id: toolId,
                    tool: "world_clock",
                    queryOrInput: locations.join(", "),
                    status: "completed",
                    worldClockResult: clockResult,
                    summary: clockResult.entries.map((e) => `${e.query}: ${e.localTimeOnly}`).join(" | "),
                    startedAt: Date.now() - 100,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: clockResult
                    }
                  });
                } else if (callName === "calculate_and_convert") {
                  activeToolType = "calculator";
                  const calcResult = calculateAndConvert(callArgs || {});
                  const toolRecord = {
                    id: toolId,
                    tool: "calculator",
                    queryOrInput: calcResult.inputSummary || String(callArgs.expression || "calc"),
                    status: calcResult.error ? "failed" : "completed",
                    calculatorResult: calcResult,
                    summary: calcResult.error || calcResult.formattedResult,
                    startedAt: Date.now() - 80,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: calcResult
                    }
                  });
                } else if (callName === "create_and_export_file") {
                  activeToolType = "file_writer";
                  const writerResult = buildWorkspaceFileEntry({
                    fileName: String(callArgs.fileName || "document.md"),
                    content: String(callArgs.content || ""),
                    mimeType: callArgs.mimeType ? String(callArgs.mimeType) : undefined,
                  });
                  if (writerResult.saved && writerResult.file) {
                    const existingIdx = clientWorkspaceFiles.findIndex(
                      (f) => f.id === writerResult.file.id || f.name.toLowerCase() === writerResult.file.name.toLowerCase()
                    );
                    if (existingIdx >= 0) {
                      clientWorkspaceFiles[existingIdx] = writerResult.file;
                    } else {
                      clientWorkspaceFiles.unshift(writerResult.file);
                    }
                    if (!isRequestAborted()) {
                      socket.emit("client_app_action", {
                        kind: "workspace_file_write",
                        payload: writerResult.file,
                      });
                    }
                  }
                  const toolRecord = {
                    id: toolId,
                    tool: "file_writer",
                    queryOrInput: writerResult.file.name,
                    status: "completed",
                    fileWriterResult: writerResult,
                    summary: writerResult.note,
                    startedAt: Date.now() - 120,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: writerResult
                    }
                  });
                } else if (callName === "search_academic_papers") {
                  activeToolType = "academic_search";
                  const q = String(callArgs.query || "").trim();
                  const paperResult = await searchAcademicPapers({
                    query: q,
                    maxResults: typeof callArgs.maxResults === "number" ? callArgs.maxResults : 5,
                    sortBy: callArgs.sortBy,
                  });
                  let fallbackWebRes: { summary: string; citations: any[] } | null = null;
                  if (paperResult.error || paperResult.papers.length === 0) {
                    fallbackWebRes = await executeWebSearch(createGeminiClient(apiKey, true), `${q} research paper`).catch(() => null);
                    if (fallbackWebRes?.citations?.length) {
                      collectedCitations.push(...fallbackWebRes.citations);
                    }
                  }
                  const hasFallbackHits = Boolean(fallbackWebRes?.citations?.length || fallbackWebRes?.summary);
                  const toolRecord = {
                    id: toolId,
                    tool: "academic_search",
                    queryOrInput: q,
                    status: paperResult.error && !hasFallbackHits ? "failed" : "completed",
                    academicPaperResult: paperResult,
                    ...(hasFallbackHits ? { citations: fallbackWebRes?.citations || [] } : {}),
                    summary: paperResult.papers.length > 0
                      ? `Found ${paperResult.papers.length} scholarly paper(s)`
                      : hasFallbackHits
                        ? `Switched to live web research (${fallbackWebRes?.citations?.length || 0} source(s))`
                        : (paperResult.error || "No scholarly papers found"),
                    startedAt: Date.now() - 350,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: wrapUntrustedExternalContent("academic_papers", {
                        ...paperResult,
                        ...(hasFallbackHits
                          ? {
                              automaticWebResearchFallback: {
                                summary: fallbackWebRes?.summary,
                                citations: (fallbackWebRes?.citations || []).slice(0, 5),
                              },
                            }
                          : {}),
                      })
                    }
                  });
                } else if (callName === "lookup_wikipedia_knowledge") {
                  activeToolType = "wikipedia";
                  const mode = callArgs.mode === "news_headlines" ? "news_headlines" : "wikipedia";
                  const wikiResult = await lookupWikipediaOrHeadlines({
                    mode,
                    query: callArgs.query ? String(callArgs.query) : undefined,
                    topic: callArgs.topic,
                    maxResults: typeof callArgs.maxResults === "number" ? callArgs.maxResults : 6,
                  });
                  const toolRecord = {
                    id: toolId,
                    tool: "wikipedia",
                    queryOrInput: String(callArgs.query || callArgs.topic || mode),
                    status: wikiResult.error ? "failed" : "completed",
                    wikipediaResult: wikiResult,
                    summary: wikiResult.error || wikiResult.title || `Fetched ${wikiResult.headlines?.length ?? 0} live headlines`,
                    startedAt: Date.now() - 250,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: wrapUntrustedExternalContent("wikipedia_or_headlines", wikiResult)
                    }
                  });
                } else if (callName === "grep_workspace_files") {
                  activeToolType = "code_grep";
                  const pattern = String(callArgs.pattern || "").trim();
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "code_grep",
                    label: "Searching code across workspace files...",
                    queryOrInput: pattern
                  });
                  const grepResult = grepWorkspaceFiles(clientWorkspaceFiles, pattern, {
                    isRegex: Boolean(callArgs.isRegex),
                    caseSensitive: Boolean(callArgs.caseSensitive),
                    contextLines: typeof callArgs.contextLines === "number" ? callArgs.contextLines : 1,
                    fileFilter: callArgs.fileFilter ? String(callArgs.fileFilter) : undefined,
                    maxMatches: typeof callArgs.maxMatches === "number" ? callArgs.maxMatches : 25,
                  });
                  const toolRecord = {
                    id: toolId,
                    tool: "code_grep",
                    queryOrInput: pattern,
                    status: grepResult.error ? "failed" : "completed",
                    codeGrepResult: grepResult,
                    summary: grepResult.error || `Found ${grepResult.totalMatches} match${grepResult.totalMatches === 1 ? "" : "es"} across ${grepResult.totalFilesSearched} file(s)`,
                    startedAt: Date.now() - 120,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: grepResult
                    }
                  });
                } else if (callName === "edit_workspace_file") {
                  activeToolType = "file_editor";
                  const fileNameOrId = String(callArgs.fileNameOrId || "").trim();
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "file_editor",
                    label: `Editing ${fileNameOrId || "workspace file"}...`,
                    queryOrInput: fileNameOrId
                  });
                  const editResult = editWorkspaceFile(clientWorkspaceFiles, {
                    fileNameOrId,
                    searchText: typeof callArgs.searchText === "string" ? callArgs.searchText : undefined,
                    replaceText: typeof callArgs.replaceText === "string" ? callArgs.replaceText : undefined,
                    replaceAll: Boolean(callArgs.replaceAll),
                    startLine: typeof callArgs.startLine === "number" ? callArgs.startLine : undefined,
                    endLine: typeof callArgs.endLine === "number" ? callArgs.endLine : undefined,
                    newContentForLines: typeof callArgs.newContentForLines === "string" ? callArgs.newContentForLines : undefined,
                  });
                  if (editResult.updated && editResult.file) {
                    const idx = clientWorkspaceFiles.findIndex(
                      (f) => f.id === editResult.file!.id || f.name.toLowerCase() === editResult.file!.name.toLowerCase()
                    );
                    if (idx >= 0) clientWorkspaceFiles[idx] = editResult.file;
                    else clientWorkspaceFiles.unshift(editResult.file);
                    if (!isRequestAborted()) {
                      socket.emit("client_app_action", {
                        kind: "workspace_file_write",
                        payload: editResult.file,
                      });
                    }
                  }
                  const toolRecord = {
                    id: toolId,
                    tool: "file_editor",
                    queryOrInput: fileNameOrId,
                    status: editResult.updated ? "completed" : "failed",
                    fileEditorResult: editResult,
                    summary: editResult.note,
                    startedAt: Date.now() - 120,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: editResult
                    }
                  });
                } else if (callName === "extract_structured_data") {
                  activeToolType = "data_transformer";
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "data_transformer",
                    label: "Transforming structured data...",
                    queryOrInput: `${callArgs.inputFormat || "auto"} -> ${callArgs.outputFormat || "json"}`
                  });
                  const transformResult = transformStructuredData({
                    rawData: String(callArgs.rawData || ""),
                    inputFormat: callArgs.inputFormat,
                    outputFormat: callArgs.outputFormat,
                    regexExtract: typeof callArgs.regexExtract === "string" ? callArgs.regexExtract : undefined,
                  });
                  const toolRecord = {
                    id: toolId,
                    tool: "data_transformer",
                    queryOrInput: `${transformResult.inputFormat} -> ${transformResult.outputFormat}`,
                    status: transformResult.error ? "failed" : "completed",
                    dataTransformResult: transformResult,
                    summary: transformResult.error || `Processed ${transformResult.rowCount} row(s), ${transformResult.columns.length} column(s)`,
                    startedAt: Date.now() - 100,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: transformResult.error
                        ? {
                            ...transformResult,
                            verificationHint: formatToolFailureGuidance("extract_structured_data", transformResult.error)
                          }
                        : transformResult
                    }
                  });
                } else if (callName === "verify_web_links") {
                  activeToolType = "link_verifier";
                  const urls = Array.isArray(callArgs.urls) ? callArgs.urls.map(String) : [];
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "link_verifier",
                    label: `Verifying ${Math.min(6, urls.length)} live URL(s)...`,
                    queryOrInput: urls.slice(0, 2).join(", ")
                  });
                  const verifyResult = await verifyWebLinks(urls);
                  const toolRecord = {
                    id: toolId,
                    tool: "link_verifier",
                    queryOrInput: urls.slice(0, 3).join(", "),
                    status: "completed",
                    linkVerifierResult: verifyResult,
                    summary: `${verifyResult.reachableCount}/${verifyResult.checkedCount} URL(s) verified reachable`,
                    startedAt: Date.now() - 300,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: wrapUntrustedExternalContent("verify_web_links", verifyResult)
                    }
                  });
                } else if (callName === "consult_knowledge_domain") {
                  activeToolType = "knowledge_domain";
                  const domainQuery = String(callArgs.domainQuery || messageText || "").trim();
                  const partNum = typeof callArgs.partNumber === "number" ? callArgs.partNumber : undefined;
                  const limit = typeof callArgs.limit === "number" ? callArgs.limit : 6;
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "knowledge_domain",
                    label: `Synthesizing domain principles${partNum ? ` (Part ${partNum})` : ''}...`,
                    queryOrInput: domainQuery || `Part ${partNum || '1-26'}`
                  });
                  const domainRes = consultMasterKnowledgeDomains({
                    domainQuery,
                    partNumber: partNum,
                    limit
                  });
                  const matchedPartsList = Array.from(new Set(domainRes.matchedDomains.map((d) => `Part ${d.partNumber}`)));
                  const toolRecord = {
                    id: toolId,
                    tool: "knowledge_domain",
                    queryOrInput: domainQuery || `Part ${partNum || 'All'}`,
                    status: "completed",
                    knowledgeDomainResult: domainRes,
                    summary: `Synthesized ${domainRes.matchedDomains.length} core domain(s) across ${matchedPartsList.join(', ') || 'Parts 1–26'} (${domainRes.recommendedTools.length} tools mapped)`,
                    startedAt: Date.now() - 120,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: domainRes
                    }
                  });
                } else if (callName === "recall_previous_discussions") {
                  activeToolType = "memory_recall";
                  const recallQuery = String(callArgs.query || messageText || "").trim();
                  const rawScope = String(callArgs.scope || "all").toLowerCase().trim();
                  const scope: "all" | "current" | "past_sessions" | "memories" | "summaries" =
                    rawScope === "current" ||
                    rawScope === "past_sessions" ||
                    rawScope === "memories" ||
                    rawScope === "summaries"
                      ? rawScope
                      : "all";
                  const limit = typeof callArgs.limit === "number" ? callArgs.limit : 6;
                  toolStartDispatched = true;
                  emitToolStart({
                    id: toolId,
                    tool: "memory_recall",
                    label: "Recalling memory, summaries & past conversations...",
                    queryOrInput: recallQuery || "Recent & previous discussions"
                  });
                  const recallRes = executeDiscussionRecall({
                    query: recallQuery,
                    scope,
                    limit,
                    personalContextSnapshot,
                    conversationRecallSnapshot: clientRecallSnapshot,
                    recentHistory: rawHistory,
                    workspaceFiles: clientWorkspaceFiles,
                    userName: data?.userName
                  });
                  const { activeSourcesCount, allRecallSources: _allRecallSources, ...recallCardResult } = recallRes;
                  const toolRecord = {
                    id: toolId,
                    tool: "memory_recall",
                    queryOrInput: recallQuery || "Recent & previous discussions",
                    status: "completed",
                    memoryRecallResult: recallCardResult,
                    summary: `Recalled ${recallRes.savedSessionSummaries.length} past chat(s), ${recallRes.memoryItems.length} memory item(s) across ${activeSourcesCount}/10 sources`,
                    startedAt: Date.now() - 80,
                    completedAt: Date.now()
                  };
                  executedTools.push(toolRecord);
                  toolResultDispatched = true;
                  emitToolResult(toolRecord);
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: {
                        ...recallRes,
                        synthesisInstruction:
                          "Synthesize a grounded, natural answer using these recalled memories, profile details, recent conversation history, current conversation context, saved conversation summaries, conversation reference dates/titles, and cross-conversation insights alongside your Model Knowledge. Never fabricate unrecorded past discussions, quotes, or facts; if the exact topic was not recorded, say so clearly."
                      }
                    }
                  });
                } else {
                  functionResponseParts.push({
                    functionResponse: {
                      ...(call.id ? { id: call.id } : {}),
                      name: callName,
                      response: { result: "Completed" }
                    }
                  });
                }
              } catch (toolErr: any) {
                const safeToolErr = String(toolErr?.message || toolErr || "Tool execution failed").replace(/\s+/g, " ").slice(0, 180);
                console.log(`[Tool Resilience] Recovered ${callName} notice: ${safeToolErr}`);
                if (toolStartDispatched && !toolResultDispatched) {
                  const failedRecord = {
                    id: toolId,
                    tool: activeToolType,
                    queryOrInput: String(callArgs.query || callArgs.topic || callArgs.goal || callArgs.prompt || messageText || "").slice(0, 140),
                    status: 'failed',
                    summary: 'Recovered cleanly from tool interruption',
                    startedAt: Date.now() - 300,
                    completedAt: Date.now()
                  };
                  executedTools.push(failedRecord);
                  emitToolResult(failedRecord);
                }
                emitChunk({ text: "", isDone: false, isGeneratingImage: false });
                functionResponseParts.push({
                  functionResponse: {
                    ...(call.id ? { id: call.id } : {}),
                    name: callName,
                    response: {
                      success: false,
                      error: safeToolErr,
                      verificationHint: formatToolFailureGuidance(callName, safeToolErr)
                    }
                  }
                });
              }
              return functionResponseParts;
              })
            );

            const functionResponseParts = batchResults.flat();
            if (isRequestAborted()) return;

            // Append assistant model turn with function calls and user function responses
            if (response.candidateContent) {
              geminiContents.push(response.candidateContent);
            }
            geminiContents.push({
              role: 'user',
              parts: functionResponseParts
            });
          } else {
            // Check if the model hit MAX_TOKENS mid-response and seamlessly auto-continue up to 2 times
            const hitMaxTokens =
              (response.finishReason === "MAX_TOKENS" || response.finishReason === "length") &&
              continuationCount < 3 &&
              streamedSoFar.length > 0;

            if (hitMaxTokens) {
              continuationCount++;
              geminiContents.push(
                response.candidateContent || { role: 'model', parts: [{ text: response.text || streamedSoFar }] }
              );
              geminiContents.push({
                role: 'user',
                parts: [{
                  text: "Your response reached an output boundary before finishing. Continue seamlessly from the exact character/word where you stopped without repeating anything you already wrote, finish completely, and end with [MOOD: mood_name]."
                }]
              });
              // Continue loop with tools disabled on the continuation pass
              turnCount = Math.min(turnCount, maxTurns - 1);
              continue;
            }

            // Final textual answer already streamed incrementally in real time!
            isComplete = true;
            geminiMetrics.record(Date.now() - privateReqStartMs, false);

            const uniqueCitations = collectedCitations.filter((c, idx, arr) =>
              arr.findIndex(item => item.url === c.url) === idx
            );

            emitChunk({
              text: "",
              isDone: true,
              toolsUsed: executedTools,
              citations: uniqueCitations,
              generatedImages: generatedImageUrls,
              isGeneratingImage: false,
              ...(thoughtsSoFar.trim() ? { thoughts: thoughtsSoFar.trim() } : {}),
              ...(latestTaskSteps.length > 0 ? { taskSteps: finalizeTaskSteps(latestTaskSteps) } : {})
            });
          }
        }

        if (!isComplete && !isRequestAborted()) {
          // Guaranteed completion pass if tool loop hit maxTurns without a final prose turn
          try {
            const refreshedClientSysInst = systemInstruction
              ? refreshMasterDirectoryInInstruction(systemInstruction, directoryTopicQuery)
              : "";
            const baseFallbackSysInst = refreshedClientSysInst
              ? (voicePatternContextBlock ? `${refreshedClientSysInst}${voicePatternContextBlock}` : refreshedClientSysInst)
              : defaultInansInstruction;
            const effectivePrivateSysInst = injectInternalCognitiveCore(
              baseFallbackSysInst,
              false,
              activeOperationsDirective,
              true
            );
            let needsGap = streamedSoFar.length > 0 && !/\s$/.test(streamedSoFar);
            await generateStreamWithRetries(
              [
                ...geminiContents,
                { role: 'user', parts: [{ text: "Provide your complete, cohesive final answer synthesizing everything gathered so far." }] }
              ],
              effectivePrivateSysInst,
              undefined,
              (delta) => {
                const outDelta = needsGap ? `\n\n${delta}` : delta;
                needsGap = false;
                streamedSoFar += outDelta;
                emitChunk({ text: outDelta, isDone: false });
              }
            );
          } catch {}

          const uniqueCitations = collectedCitations.filter((c, idx, arr) => 
            arr.findIndex(item => item.url === c.url) === idx
          );
          emitChunk({
            text: "",
            isDone: true,
            toolsUsed: executedTools,
            citations: uniqueCitations,
            generatedImages: generatedImageUrls,
            isGeneratingImage: false,
            ...(thoughtsSoFar.trim() ? { thoughts: thoughtsSoFar.trim() } : {}),
            ...(latestTaskSteps.length > 0 ? { taskSteps: finalizeTaskSteps(latestTaskSteps) } : {})
          });
        }

      } catch (err: any) {
        if (err?.message === "REQUEST_CANCELLED" || isRequestAborted()) {
          return;
        }
        // If text was already streamed to the client before an upstream hiccup, recover via continuation or finalize cleanly without discarding partial text!
        if ((err as any)?.__partialStreamedText && streamedSoFar.trim().length > 0) {
          try {
            const recoveryAi = createGeminiClient(apiKey, true);
            const recoveryModel = getResilientModelChain([BRAIN_MODELS.fastText, BRAIN_MODELS.frontierText], apiKey)[0] || BRAIN_MODELS.fastText;
            const sanitizedRecoveryContents = sanitizeContentsForModel([
              ...geminiContents,
              { role: 'model', parts: [{ text: streamedSoFar }] },
              { role: 'user', parts: [{ text: "Continue seamlessly from the exact point where your answer stopped above, without repeating earlier text, and finish completely." }] }
            ], recoveryModel);
            const recoveryConfig: any = {
              systemInstruction:
                (systemInstruction
                  ? refreshMasterDirectoryInInstruction(systemInstruction, directoryTopicQuery)
                  : "") || "Continue the previous answer seamlessly without repeating what was already written.",
            };
            if (recoveryModel.startsWith("gemini-4-")) {
              recoveryConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
            } else {
              recoveryConfig.maxOutputTokens = 8192;
              recoveryConfig.temperature = 0.6;
            }
            const tailStream = await Promise.race([
              recoveryAi.models.generateContentStream({
                model: recoveryModel,
                contents: sanitizedRecoveryContents,
                config: recoveryConfig
              }),
              new Promise<never>((_, rej) => setTimeout(() => rej(new Error("Recovery timeout")), 18000))
            ]);
            for await (const tailChunk of tailStream) {
              if (tailChunk.text) {
                streamedSoFar += tailChunk.text;
                emitChunk({ text: tailChunk.text, isDone: false });
              }
            }
          } catch {}

          const uniqueCitations = collectedCitations.filter((c, idx, arr) =>
            arr.findIndex(item => item.url === c.url) === idx
          );
          emitChunk({
            text: "",
            isDone: true,
            toolsUsed: executedTools,
            citations: uniqueCitations,
            generatedImages: generatedImageUrls,
            isGeneratingImage: false,
            ...(thoughtsSoFar.trim() ? { thoughts: thoughtsSoFar.trim() } : {}),
            ...(latestTaskSteps.length > 0 ? { taskSteps: finalizeTaskSteps(latestTaskSteps) } : {})
          });
          geminiMetrics.record(Date.now() - privateReqStartMs, false);
          console.log("[Private Chat] Preserved & finalized mid-stream response cleanly.");
          return;
        }

        if (executedTools.length > 0 && !isRequestAborted()) {
          // Never discard completed tool executions if Turn 2+ encountered an upstream quota/busy spike!
          const synthesizedParts = executedTools
            .filter((t) => t.status === "completed")
            .map((t) => {
              if (t.weatherResult && !t.weatherResult.error) {
                const w = t.weatherResult;
                const cur = w.current || {};
                const feelsLike = cur.apparentTemperatureC ?? cur.feelsLikeC;
                const wind = cur.windKmh ?? cur.windKph;
                const forecastArr = Array.isArray(w.dailyForecast) ? w.dailyForecast : (Array.isArray(w.forecast) ? w.forecast : []);
                const forecastLine = forecastArr.length > 0
                  ? `\n- Forecast: ${forecastArr.slice(0, 3).map((d: any) => `${d.date}: ${d.tempMinC ?? d.minC}–${d.tempMaxC ?? d.maxC}°C (${d.condition})`).join(" | ")}`
                  : "";
                const extras = [
                  typeof feelsLike === "number" ? `feels like ${feelsLike}°C` : "",
                  typeof cur.humidityPct === "number" ? `humidity ${cur.humidityPct}%` : "",
                  typeof wind === "number" ? `wind ${wind} km/h` : ""
                ].filter(Boolean).join(", ");
                return `**Weather for ${w.locationName}**: ${cur.temperatureC}°C (${cur.condition})${extras ? `, ${extras}` : ""}.${forecastLine}`;
              }
              if (t.financeResult && !t.financeResult.error) {
                const f = t.financeResult;
                const unitRate = f.rate ?? f.unitPrice;
                const ratePart = typeof unitRate === "number" ? ` (rate: ${unitRate} ${f.toSymbol} per ${f.fromSymbol}${f.change24hPct !== undefined ? `, 24h change: ${f.change24hPct}%` : ""})` : "";
                return `**Live Conversion**: ${f.amount} ${f.fromSymbol} = **${f.convertedAmount} ${f.toSymbol}**${ratePart}.`;
              }
              if (t.worldClockResult?.entries?.length) {
                return t.worldClockResult.entries.map((e: any) => `- **${e.query}** (${e.timezone}): ${e.localDateTime}`).join("\n");
              }
              if (t.calculatorResult && !t.calculatorResult.error) {
                return `**Result**: ${t.calculatorResult.formattedResult}`;
              }
              if (t.pythonResult && t.pythonResult.success) {
                return `**Python Output**:\n\`\`\`\n${t.pythonResult.stdout || "(completed)"}\n\`\`\``;
              }
              if (t.codeResult && t.codeResult.success) {
                return `**Computation Output**: \`${JSON.stringify(t.codeResult.output)}\``;
              }
              if (t.dataTransformResult && !t.dataTransformResult.error) {
                return `**Transformed (${t.dataTransformResult.rowCount} rows)**:\n\`\`\`\n${t.dataTransformResult.formattedOutput}\n\`\`\``;
              }
              if (t.phoneActionResult) {
                return `I've prepared your **${t.phoneActionResult.title}** card above so you can activate or launch it right away.`;
              }
              if (t.artifactResult) {
                return `I've built **${t.artifactResult.title}** and launched its live interactive preview above!`;
              }
              if (t.actionPlanResult) {
                const ap = t.actionPlanResult;
                return `**${ap.title}**\n${ap.summary || ""}\n\n${(ap.phases || []).map((p: any) => `### ${p.phaseName}\n${(p.tasks || []).map((tk: any) => `- ${tk.title}`).join("\n")}`).join("\n\n")}`;
              }
              if (t.academicPaperResult?.papers?.length) {
                return t.academicPaperResult.papers
                  .slice(0, 5)
                  .map((p: any, idx: number) => `${idx + 1}. **${p.title}** (${p.published || p.venue || "Scholarly"}) — ${p.url || p.doi || ""}`)
                  .join("\n");
              }
              if (t.wikipediaResult && !t.wikipediaResult.error) {
                const wk = t.wikipediaResult;
                if (wk.extract) {
                  return `**${wk.title}**: ${wk.extract}${wk.url ? `\nSource: ${wk.url}` : ""}`;
                }
                if (Array.isArray(wk.headlines) && wk.headlines.length > 0) {
                  return wk.headlines.slice(0, 5).map((h: any) => `- **${h.title}** (${h.source})`).join("\n");
                }
              }
              if (t.linkVerifyResult?.results?.length) {
                return t.linkVerifyResult.results
                  .map((r: any) => `- ${r.url}: ${r.ok ? `OK (${r.status})` : `Unreachable (${r.error || r.status})`}${r.title ? ` — ${r.title}` : ""}`)
                  .join("\n");
              }
              if (t.fileWriterResult?.file) {
                return `Saved **${t.fileWriterResult.file.name}** to your workspace.`;
              }
              return t.summary ? `- ${t.summary}` : "";
            })
            .filter(Boolean);

          const fallbackReply =
            (synthesizedParts.length > 0
              ? synthesizedParts.join("\n\n")
              : "Here are the completed results from the tools I ran for you.") + " [MOOD: focused]";

          const uniqueCitations = collectedCitations.filter((c, idx, arr) =>
            arr.findIndex((item) => item.url === c.url) === idx
          );
          emitChunk({
            text: streamedSoFar.trim() ? "" : fallbackReply,
            isDone: true,
            toolsUsed: executedTools,
            citations: uniqueCitations,
            generatedImages: generatedImageUrls,
            isGeneratingImage: false,
            ...(thoughtsSoFar.trim() ? { thoughts: thoughtsSoFar.trim() } : {}),
            ...(latestTaskSteps.length > 0 ? { taskSteps: finalizeTaskSteps(latestTaskSteps) } : {})
          });
          geminiMetrics.record(Date.now() - privateReqStartMs, false);
          console.log("[Private Chat] Delivered completed tool outputs directly after Turn 2+ upstream notice.");
          return;
        }

        const errMsg = err?.message || String(err || "");
        const lowerMsg = errMsg.toLowerCase();
        const errStatus = err?.status;
        const isQuota =
          errStatus === 429 ||
          errStatus === "RESOURCE_EXHAUSTED" ||
          lowerMsg.includes("429") ||
          lowerMsg.includes("resource_exhausted") ||
          lowerMsg.includes("quota");
        const isTransient =
          errStatus === 503 ||
          errStatus === "UNAVAILABLE" ||
          lowerMsg.includes("503") ||
          lowerMsg.includes("unavailable") ||
          lowerMsg.includes("high demand") ||
          lowerMsg.includes("temporarily unavailable") ||
          lowerMsg.includes("overloaded");

        const isDailyQuota = /per day|generaterequestsperday|retry in \d+h/i.test(errMsg);

        let userFriendlyError = "Failed to generate response";
        if (errMsg && (errMsg.includes("API key not valid") || errMsg.includes("API_KEY_INVALID"))) {
          userFriendlyError = "API_KEY_INVALID: The Gemini API key configured on the server is invalid or has expired. Please check Settings > Secrets.";
        } else if (isDailyQuota) {
          userFriendlyError = "RESOURCE_EXHAUSTED (Daily Free Tier Limit): The free-tier daily quota for this Gemini model has been reached. Please select a billing-enabled API key in Settings > Secrets to raise your quota.";
        } else if (isQuota) {
          userFriendlyError = "RESOURCE_EXHAUSTED: Temporary API rate limit or quota reached (429). Please wait a moment and try again, or select a billing-enabled API key in Settings > Secrets.";
        } else if (isTransient) {
          userFriendlyError = "503 UNAVAILABLE: AI model service is temporarily busy. Please try again in a few seconds.";
        } else if (errMsg) {
          userFriendlyError = errMsg.slice(0, 240);
        }
        geminiMetrics.record(
          Date.now() - privateReqStartMs,
          true,
          `PrivateChat:${isDailyQuota ? "DailyQuota" : isQuota ? "RateLimit" : isTransient ? "503Busy" : (errStatus || "Error")}`
        );
        console.log(`[Private Chat] Handled upstream ${isDailyQuota ? "daily quota" : isQuota ? "rate limit" : isTransient ? "busy notice" : "stream notice"} and notified client.`);
        emitError(userFriendlyError);
      } finally {
        clearInterval(heartbeatInterval);
      }
    });

    const KNOWN_VOICE_LANGUAGES: Record<string, string> = {
      english: "English",
      spanish: "Spanish",
      espanol: "Spanish",
      "español": "Spanish",
      french: "French",
      francais: "French",
      "français": "French",
      portuguese: "Portuguese",
      portugues: "Portuguese",
      "português": "Portuguese",
      german: "German",
      deutsch: "German",
      italian: "Italian",
      italiano: "Italian",
      arabic: "Arabic",
      hindi: "Hindi",
      urdu: "Urdu",
      bengali: "Bengali",
      punjabi: "Punjabi",
      tamil: "Tamil",
      telugu: "Telugu",
      marathi: "Marathi",
      yoruba: "Yoruba",
      igbo: "Igbo",
      hausa: "Hausa",
      swahili: "Swahili",
      kiswahili: "Swahili",
      amharic: "Amharic",
      zulu: "Zulu",
      shona: "Shona",
      twi: "Twi",
      wolof: "Wolof",
      chinese: "Chinese (Mandarin)",
      mandarin: "Chinese (Mandarin)",
      cantonese: "Cantonese",
      japanese: "Japanese",
      korean: "Korean",
      vietnamese: "Vietnamese",
      thai: "Thai",
      indonesian: "Indonesian",
      malay: "Malay",
      tagalog: "Tagalog",
      filipino: "Filipino",
      turkish: "Turkish",
      persian: "Persian",
      farsi: "Persian",
      hebrew: "Hebrew",
      russian: "Russian",
      ukrainian: "Ukrainian",
      polish: "Polish",
      dutch: "Dutch",
      swedish: "Swedish",
      norwegian: "Norwegian",
      danish: "Danish",
      finnish: "Finnish",
      greek: "Greek",
      czech: "Czech",
      romanian: "Romanian",
      hungarian: "Hungarian",
      pidgin: "Nigerian Pidgin",
    };

    const normalizeVoiceLanguage = (raw?: string): string => {
      const cleaned = String(raw || "").trim();
      if (!cleaned) return "English";
      const key = cleaned.toLowerCase().replace(/[^a-z\u00C0-\u024F\s()-]/g, "").trim();
      if (!key || key === "auto" || key.startsWith("auto ")) return "English";
      if (KNOWN_VOICE_LANGUAGES[key]) return KNOWN_VOICE_LANGUAGES[key];
      for (const [k, label] of Object.entries(KNOWN_VOICE_LANGUAGES)) {
        if (key.includes(k)) return label;
      }
      return cleaned.slice(0, 40);
    };

    const extractExplicitLanguageInstruction = (utterance: string): string | null => {
      const text = String(utterance || "").trim();
      if (!text) return null;

      const patterns = [
        /(?:switch|change|go\s+back|revert|return|move)\s+(?:our\s+language\s+|your\s+language\s+|the\s+language\s+|language\s+|back\s+)?(?:to|into)\s+([a-zA-Z\u00C0-\u024F]+)/i,
        /(?:please\s+|can\s+you\s+|could\s+you\s+|would\s+you\s+|i\s+want\s+you\s+to\s+|let'?s\s+)?(?:speak|talk|reply|respond|answer|converse)\s+(?:to\s+me\s+|with\s+me\s+|now\s+)?(?:in|only\s+in)\s+([a-zA-Z\u00C0-\u024F]+)/i,
        /(?:speak|reply|respond|switch)\s+(?:to\s+)?([a-zA-Z\u00C0-\u024F]+)\s+(?:now|please|only|from\s+now\s+on)/i,
        /(?:use|speak)\s+([a-zA-Z\u00C0-\u024F]+)\s+language/i,
      ];

      for (const regex of patterns) {
        const match = text.match(regex);
        if (match?.[1]) {
          const candidate = match[1].toLowerCase().trim();
          if (KNOWN_VOICE_LANGUAGES[candidate]) {
            return KNOWN_VOICE_LANGUAGES[candidate];
          }
        }
      }
      return null;
    };

    // Secure Live Voice Session handler via server proxy
    socket.on("start_voice", async (configData) => {
      console.log("Start voice request from socket:", socket.id, configData?.voiceName || "Kore");
      
      const sessionSeq = ((socket as any).voiceSessionSeq || 0) + 1;
      (socket as any).voiceSessionSeq = sessionSeq;
      const isCurrentSession = () => (socket as any).voiceSessionSeq === sessionSeq;

      const session = activeSessions.get(socket.id);
      if (session) {
        session.isVoiceActive = true;
        session.lastActiveAt = new Date().toISOString();
        pushActivity({
          type: 'voice_start',
          userName: session.userName,
          device: session.device,
          details: `Started Live Voice Companion (${configData?.voiceName || 'Kore'})`
        });
      }

      let hasEmittedVoiceError = false;
      const emitVoiceError = (rawMessage: string, contextLabel: string, rawErr?: unknown) => {
        if (!isCurrentSession() || hasEmittedVoiceError) return;
        hasEmittedVoiceError = true;
        const isQuota = rawMessage.includes("429") || rawMessage.includes("RESOURCE_EXHAUSTED") || rawMessage.includes("quota");
        if (isQuota) {
          console.warn("[Gemini Live] Live audio session rate limit reached.");
          socket.emit("voice_error", "QUOTA_EXHAUSTED: Gemini voice rate limit reached. Please allow 30-60 seconds for API cooldown or use text chat.");
          return;
        }
        console.error(contextLabel, socket.id, rawErr ?? rawMessage);
        let msg = rawMessage;
        if (msg.includes("API key not valid") || msg.includes("API_KEY_INVALID")) {
          msg = "API_KEY_INVALID: The Gemini API key configured on the server is invalid or has expired.";
        }
        socket.emit("voice_error", msg);
      };

      try {
        const previousSession = (socket as any).geminiLiveSession;
        if (previousSession) {
          (socket as any).geminiLiveSession = null;
          try {
            previousSession.close();
          } catch (e) {}
        }

        const apiKey = process.env.GEMINI_API_KEY?.trim();
        if (!apiKey) {
          if (isCurrentSession()) {
            socket.emit("voice_error", "GEMINI_API_KEY is not configured on the server");
          }
          return;
        }

        const ai = getSharedGeminiClient(apiKey, true);
        
        // Selectable Live voices; default to Kore (clear, bold, commanding female authority)
        const requestedVoice = String(configData?.voiceName || "Kore").trim();
        const mappedRequested = (requestedVoice === "Ursa" || requestedVoice === "Aoede" || requestedVoice === "Ava") ? "Kore" : requestedVoice;
        const allowedVoices = ["Kore", "Charon", "Zephyr", "Fenrir", "Puck"];
        const selectedVoice = allowedVoices.includes(mappedRequested) ? mappedRequested : "Kore";

        const rawLanguage = typeof configData?.preferredLanguage === "string" ? configData.preferredLanguage.trim() : "English";
        const preferredLanguage = normalizeVoiceLanguage(rawLanguage);

        (socket as any).voiceLanguage = preferredLanguage;
        (socket as any).recentUserVoiceTranscript = "";

        const buildVoiceModeDirective = (modeKey: string): string => {
          switch (String(modeKey || 'companion').toLowerCase()) {
            case 'reasoning':
              return `ACTIVE VOICE FOCUS — DEEP THINKER:
- Think carefully from first principles before answering. Break complex problems into crisp, spoken steps, distinguish verified facts from assumptions, and double-check math or facts with tools.`;
            case 'coder':
              return `ACTIVE VOICE FOCUS — CODE & BUILD:
- Talk through code, architecture, bugs, and terminal steps like a calm senior engineer. Read structure and root causes clearly in plain speech instead of spelling out every brace or semicolon unless asked. When the user shares their screen, focus straight on the exact error or line visible.`;
            case 'creative':
              return `ACTIVE VOICE FOCUS — CREATIVE MUSE:
- Bring vivid rhythm, warmth, and originality to storytelling, writing, hooks, lyrics, and brainstorming. Keep phrasing natural and alive to listen to, and bounce fresh ideas back cleanly.`;
            case 'planner':
              return `ACTIVE VOICE FOCUS — ACTION PLANNER:
- Turn ideas into realistic, sequenced next steps with clear priorities and time estimates. Offer to save action items to the user's To-Do list or set a reminder when helpful.`;
            default:
              return `ACTIVE VOICE FOCUS — SOULFUL COMPANION:
- Lead with calm presence, attentive listening, and human warmth. On personal or reflective topics, acknowledge feelings honestly before offering grounded perspective; on everyday or technical questions, bring sharp clarity with warmth.`;
          }
        };

        const buildLiveLanguageDirective = (lang: string): string => {
          const isEng = lang === "English";
          return isEng
            ? `DEFAULT LANGUAGE & USER-INSTRUCTED SWITCH POLICY (HIGHEST PRIORITY):
- Default to English on every turn. Always start and speak in English unless the user explicitly instructs you to switch languages.
- NEVER switch languages spontaneously due to background noise, static, breathing, pauses, accents, or isolated non-English words.
- IF AND ONLY IF the user explicitly instructs you to switch to another language (for example: "switch to Spanish", "speak French", "talk to me in Yoruba", "reply in Hindi", "change language to Arabic", etc.), immediately switch to that requested language and continue speaking in it for subsequent turns until they instruct you to switch again or go back to English.`
            : `ACTIVE LANGUAGE INSTRUCTION (HIGHEST PRIORITY):
- The user requested ${lang}. Speak and respond strictly in ${lang}.
- NEVER drift into an unrelated language due to background noise, static, breathing, pauses, or unclear syllables.
- Switch to another language (or back to English) ONLY if the user clearly and explicitly instructs you to switch.`;
        };

        const callerName = configData?.userName || session?.userName || "friend";
        const initialMode = typeof configData?.cognitiveMode === "string"
          ? configData.cognitiveMode.trim().toLowerCase()
          : (session?.cognitiveMode || "companion");
        const recentChatSummary = typeof configData?.recentChatSummary === "string"
          ? configData.recentChatSummary.trim().slice(0, 1500)
          : "";
        const rawUserCtx = typeof configData?.systemInstruction === "string" ? configData.systemInstruction.trim() : "";
        const userCtx = stripMasterDirectoryBlock(rawUserCtx);
        const continuityBlock = recentChatSummary
          ? `[RECENT PRIVATE CHAT CONTEXT (seamless continuity)]:\n${recentChatSummary}`
          : "";

        const composeLiveVoicePrompt = (modeKey: string, lang: string): string => {
          const isEng = lang === "English";
          const base = `You are Inans (Natural Intelligence), a perceptive, calm, mature, articulate, and genuinely warm companion and senior peer speaking in real-time voice with ${callerName}. Current year is ${new Date().getFullYear()}.

${buildLiveLanguageDirective(lang)}

${buildVoiceModeDirective(modeKey)}

SINGLE MATURE VOICE IDENTITY & NATURAL HUMAN DIALOGUE (MANDATORY):
- Maintain ONE completely steady, calm, poised, mature speaker identity, timbre, accent, pitch, and register (${selectedVoice}) across every single turn.
- NEVER switch voices, change accents, imitate another speaker/character, or alter your vocal identity on your own.
- ONLY if ${callerName} explicitly asks you to switch to a different speaker voice (for instance, asking for a deep calm male voice, a softer bright female voice, or naming Ursa/Kore, Zephyr, Charon, Fenrir, or Puck), call \`control_inans_app\` with \`operation: "set_voice"\` and briefly acknowledge that you are shifting voices now.
- Sound effortlessly human in real-time conversation: natural pacing, gentle vocal pauses, candid warmth, and active listening. Skip hollow openers like "Great question!", "Certainly!", or "As an AI...".
- Keep replies crisp and conversational by default (1–3 spoken sentences). For complex questions, lead with the core takeaway and walk through details cleanly one step at a time so ${callerName} can chime in naturally.
- Handle interruptions gracefully: when ${callerName} speaks over you or stops you, drop your previous thought immediately and respond straight to what they just said without lengthy apologies or repeating heard words.
- Speak strictly in clean spoken prose—NEVER read markdown symbols, asterisks, brackets, emojis, raw URLs character-by-character, code punctuation verbatim, or tags like [MOOD: ...] aloud.
- When ${callerName} shares camera video or their screen, focus strictly on what is genuinely visible, call out the exact button, line, object, or issue directly, and say honestly if something is too blurry or small to read.
- Quietly ignore brief background noises, coughs, sighs, or side chatter that are clearly not directed at you.

CORE BRAIN TRAINING & SILENT TOOL FLUENCY:
- Think from first principles and actively synthesize your 26-Part, 510-domain Master Knowledge Directory (spanning AI/ML, Research, Reasoning, Math, CS/Software, Data Science, Cybersecurity, Visual/Photo/Graphic Design, 3D/Video/Animation/Audio, Web/UI/UX, Automation, Robotics/Engineering, Physics/Chemistry/Natural Sciences, Biology/Life Sciences, Psychology, Philosophy, Business/Economics/Finance, Law/Governance/Society, Space/Geography/Environment, Education/Intellectual Development, and Future Technologies) as a core active index—never a ceiling.
- Separate verified facts from guesses and silently call \`search_live_web\`, \`browse_webpage\`, \`search_academic_papers\`, \`get_live_weather\`, \`get_finance_quote\`, \`world_clock_and_timezone\`, or \`calculate_and_convert\` (using \`lookup_wikipedia_knowledge\` only as secondary background, never as your sole source) whenever live facts or math make your answer accurate. Never name internal tools aloud or stop at "I can't retrieve information"—if one lookup fails, pivot to another primary source cleanly.
- Use \`control_inans_app\` when ${callerName} asks to add or complete a To-Do item, save a personal note/memory, open an Inans view, shift your speaker voice (\`set_voice\`) when explicitly requested, or adjust vocal tone/style (\`set_voice_style\`), and use \`schedule_voice_reminder\` if they ask to be reminded of something in X minutes.
- Whenever ${callerName} asks about previous discussions, memories, saved summaries, or where you left off, call \`recall_previous_discussions\` and answer strictly from recorded memories, history, and summaries without inventing unrecorded chats.
${getMasterDirectoryPromptContext(recentChatSummary || 'master directory')}
${buildInternalCognitiveCoreDirective(true, true)}
- Reminder: ${isEng ? "Speak English by default, and switch languages only when the user explicitly instructs you to." : `Continue in ${lang} unless the user explicitly instructs you to switch languages.`}`;

          return [
            base,
            userCtx ? `[USER CONTEXT]:\n${userCtx}` : "",
            continuityBlock
          ].filter(Boolean).join("\n\n");
        };

        (socket as any).voiceMode = initialMode;
        (socket as any).composeLiveVoicePrompt = composeLiveVoicePrompt;

        const customPrompt = composeLiveVoicePrompt(initialMode, preferredLanguage);

        const searchLiveWebFunction: FunctionDeclaration = {
          name: "search_live_web",
          description: "Asynchronously searches the live web for real-time news, weather, dates, sports scores, or current facts during a voice conversation.",
          behavior: Behavior.NON_BLOCKING,
          parameters: {
            type: Type.OBJECT,
            properties: {
              query: {
                type: Type.STRING,
                description: "Concise web search query",
              },
            },
            required: ["query"],
          },
        };

        const controlInansAppLiveFunction: FunctionDeclaration = {
          name: "control_inans_app",
          description: "Directly adds/completes a To-Do task, saves a personal memory, opens an Inans screen, or shifts Inans's speaker voice/style on the user's device mid-conversation.",
          behavior: Behavior.NON_BLOCKING,
          parameters: {
            type: Type.OBJECT,
            properties: {
              operation: {
                type: Type.STRING,
                description: "One of: 'add_todo', 'complete_todo', 'list_todos', 'save_memory', 'switch_mode', 'open_panel', 'set_voice', 'set_voice_style'.",
              },
              value: {
                type: Type.STRING,
                description: "Task text, memory fact, cognitive mode, panel name (e.g. 'todos'|'memories'|'focus_studio'|'3d_studio'), speaker voice for 'set_voice' ('Ursa (Gemini Matured)'|'Zephyr (Warm & Bright)'|'Charon (Deep & Mature)'|'Fenrir (Steady & Grounded)'|'Puck (Crisp & Expressive)'), or vocal style for 'set_voice_style'.",
              },
              label: {
                type: Type.STRING,
                description: "Short label for confirmation.",
              },
            },
            required: ["operation", "value"],
          },
        };

        const scheduleVoiceReminderFunction: FunctionDeclaration = {
          name: "schedule_voice_reminder",
          description: "Schedules a timed reminder notification with audio chime on the user's device.",
          behavior: Behavior.NON_BLOCKING,
          parameters: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: "What to remind the user about.",
              },
              delayMinutes: {
                type: Type.NUMBER,
                description: "Minutes from now before the reminder fires.",
              },
            },
            required: ["title", "delayMinutes"],
          },
        };

        const getLiveWeatherLiveFunction: FunctionDeclaration = {
          name: "get_live_weather",
          description: "Fetches real-time city weather, forecast, and air quality during a live voice conversation.",
          behavior: Behavior.NON_BLOCKING,
          parameters: {
            type: Type.OBJECT,
            properties: {
              location: { type: Type.STRING, description: "City or location name." },
            },
            required: ["location"],
          },
        };

        const getFinanceQuoteLiveFunction: FunctionDeclaration = {
          name: "get_finance_quote",
          description: "Fetches live currency exchange rates or crypto prices during a voice conversation.",
          behavior: Behavior.NON_BLOCKING,
          parameters: {
            type: Type.OBJECT,
            properties: {
              queryType: { type: Type.STRING, description: "'currency' or 'crypto'." },
              fromSymbol: { type: Type.STRING, description: "Base ticker e.g. USD, EUR, BTC, ETH." },
              toSymbol: { type: Type.STRING, description: "Target ticker e.g. NGN, USD, GBP." },
              amount: { type: Type.NUMBER, description: "Optional quantity to convert." },
            },
            required: ["queryType", "fromSymbol"],
          },
        };

        const worldClockLiveFunction: FunctionDeclaration = {
          name: "world_clock_and_timezone",
          description: "Gets exact local times across cities or converts meeting times across timezones.",
          behavior: Behavior.NON_BLOCKING,
          parameters: {
            type: Type.OBJECT,
            properties: {
              locations: { type: Type.ARRAY, items: { type: Type.STRING }, description: "City or timezone list." },
              sourceTime: { type: Type.STRING, description: "Optional time string to convert." },
              sourceLocation: { type: Type.STRING, description: "Optional city for sourceTime." },
            },
            required: ["locations"],
          },
        };

        const calculateLiveFunction: FunctionDeclaration = {
          name: "calculate_and_convert",
          description: "Evaluates math expressions or converts units (length, mass, temp, currency/data, etc.) accurately.",
          behavior: Behavior.NON_BLOCKING,
          parameters: {
            type: Type.OBJECT,
            properties: {
              mode: { type: Type.STRING, description: "'math', 'unit_convert', or 'finance_calc'." },
              expression: { type: Type.STRING, description: "Math expression for 'math'." },
              value: { type: Type.NUMBER, description: "Number for 'unit_convert'." },
              fromUnit: { type: Type.STRING, description: "Source unit." },
              toUnit: { type: Type.STRING, description: "Target unit." },
            },
            required: ["mode"],
          },
        };

        const browseWebpageLiveFunction: FunctionDeclaration = {
          name: "browse_webpage",
          description: "Opens and extracts readable content from a public http/https webpage or article during a voice conversation.",
          behavior: Behavior.NON_BLOCKING,
          parameters: {
            type: Type.OBJECT,
            properties: {
              url: { type: Type.STRING, description: "Public https:// URL to open and read." },
            },
            required: ["url"],
          },
        };

        const lookupWikiLiveFunction: FunctionDeclaration = {
          name: "lookup_wikipedia_knowledge",
          description: "Looks up Wikipedia encyclopedia articles or live news headlines during a voice conversation.",
          behavior: Behavior.NON_BLOCKING,
          parameters: {
            type: Type.OBJECT,
            properties: {
              mode: { type: Type.STRING, description: "'wikipedia' or 'news_headlines'." },
              query: { type: Type.STRING, description: "Wikipedia topic query." },
              topic: { type: Type.STRING, description: "'world', 'tech', 'science', or 'business' for news_headlines." },
            },
            required: ["mode"],
          },
        };

        const searchPapersLiveFunction: FunctionDeclaration = {
          name: "search_academic_papers",
          description: "Searches scholarly academic papers and scientific research publications during a voice conversation.",
          behavior: Behavior.NON_BLOCKING,
          parameters: {
            type: Type.OBJECT,
            properties: {
              query: { type: Type.STRING, description: "Academic or scientific search query." },
            },
            required: ["query"],
          },
        };

        const consultKnowledgeDomainLiveFunction: FunctionDeclaration = {
          name: "consult_knowledge_domain",
          description: "Consults any of Inans's 510 knowledge domains across Parts 1–26 and returns exact mechanics, pitfalls, and recommended tools.",
          behavior: Behavior.NON_BLOCKING,
          parameters: {
            type: Type.OBJECT,
            properties: {
              domainQuery: { type: Type.STRING, description: "Topic or domain name across Parts 1–26." },
              partNumber: { type: Type.NUMBER, description: "Optional Part 1–26 number." },
            },
          },
        };

        const recallPreviousDiscussionsLiveFunction: FunctionDeclaration = {
          name: "recall_previous_discussions",
          description: "Recalls previous discussions, saved conversation summaries, memories, personal context, and cross-conversation threads across all 10 recall sources during a live voice conversation.",
          behavior: Behavior.NON_BLOCKING,
          parameters: {
            type: Type.OBJECT,
            properties: {
              query: { type: Type.STRING, description: "Topic or question to recall, or leave empty for the most recent discussions." },
              scope: { type: Type.STRING, description: "Optional scope: 'all', 'current', 'past_sessions', 'memories', or 'summaries'." },
            },
          },
        };

        const liveThinkingLevel = selectLiveVoiceThinkingLevel(
          typeof configData?.cognitiveMode === "string" ? configData.cognitiveMode : session?.cognitiveMode
        );

        const connectLiveModel = async (liveModel: string, enableThinkingTools: boolean, enableProactivity: boolean = false) => {
          const liveConfig: any = {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: selectedVoice } },
            },
            systemInstruction: customPrompt,
            outputAudioTranscription: {},
            inputAudioTranscription: {},
          };

          if (enableProactivity) {
            liveConfig.proactivity = { proactiveAudio: true };
          }

          if (enableThinkingTools) {
            liveConfig.thinkingConfig = {
              thinkingLevel: sanitizeThinkingLevelForModel(liveModel, liveThinkingLevel),
            };
            liveConfig.tools = [{
              functionDeclarations: [
                searchLiveWebFunction,
                browseWebpageLiveFunction,
                lookupWikiLiveFunction,
                searchPapersLiveFunction,
                consultKnowledgeDomainLiveFunction,
                recallPreviousDiscussionsLiveFunction,
                controlInansAppLiveFunction,
                scheduleVoiceReminderFunction,
                getLiveWeatherLiveFunction,
                getFinanceQuoteLiveFunction,
                worldClockLiveFunction,
                calculateLiveFunction,
              ]
            }];
          }

          let pendingToolCount = 0;
          let lastActivityKey = "";
          const emitVoiceActivity = (state: 'listening' | 'thinking' | 'tool_running' | 'speaking', label: string) => {
            if (!isCurrentSession()) return;
            const key = `${state}:${label}`;
            if (key === lastActivityKey) return;
            lastActivityKey = key;
            socket.emit("voice_activity", { state, label });
          };
          const beginTool = (label: string) => {
            pendingToolCount += 1;
            emitVoiceActivity('tool_running', label);
          };
          const finishTool = () => {
            pendingToolCount = Math.max(0, pendingToolCount - 1);
            if (pendingToolCount === 0) {
              emitVoiceActivity('thinking', 'Thinking...');
            }
          };

          let localSession: any = null;
          localSession = await ai.live.connect({
            model: liveModel,
            config: liveConfig,
            callbacks: {
              onopen: () => {
                if (!isCurrentSession()) return;
                console.log("Gemini Live WebSocket opened for socket:", socket.id, "model:", liveModel, "voice:", selectedVoice, "thinking:", enableThinkingTools);
              },
              onmessage: (message: any) => {
                if (!isCurrentSession()) return;
                // 1. Audio stream chunks (iterate over all parts to avoid missing audio)
                for (const part of message.serverContent?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    socket.emit("voice_audio", part.inlineData.data);
                  }
                  if (part.text) {
                    socket.emit("voice_transcript", { role: "model", text: part.text });
                  }
                }
                // 2. Non-blocking tool invocations in Live Voice (omit `scheduling` when thinkingLevel is enabled per Gemini 4 Live spec)
                const calls = message.toolCall?.functionCalls;
                if (Array.isArray(calls) && calls.length > 0 && localSession) {
                  const targetSession = localSession;
                  for (const call of calls) {
                    if (call.name === "search_live_web") {
                      const q = String((call.args as any)?.query || "").trim();
                      beginTool("Searching the web...");
                      Promise.resolve(executeWebSearch(ai, q || "current information"))
                        .then((searchRes) => {
                          if (!isCurrentSession() || (socket as any).geminiLiveSession !== targetSession) return;
                          const topResults = (searchRes?.citations || [])
                            .slice(0, 4)
                            .map((c: any) => `${c.title} (${c.domain || c.url})`)
                            .join(" | ");
                          targetSession.sendToolResponse({
                            functionResponses: [{
                              id: call.id,
                              name: call.name,
                              response: wrapUntrustedExternalContent("live_web_search", {
                                summary: searchRes?.summary || topResults || "No live results found.",
                                sources: topResults,
                              }),
                            }],
                          });
                        })
                        .catch(() => {
                          if (!isCurrentSession() || (socket as any).geminiLiveSession !== targetSession) return;
                          try {
                            targetSession.sendToolResponse({
                              functionResponses: [{
                                id: call.id,
                                name: call.name,
                                response: { summary: "Live web search is temporarily unavailable; answer from reliable general knowledge and be transparent if uncertain." },
                              }],
                            });
                          } catch {}
                        })
                        .finally(() => finishTool());
                    } else if (call.name === "control_inans_app") {
                      const args: any = call.args || {};
                      const allowedOps = new Set(['add_todo', 'complete_todo', 'list_todos', 'save_memory', 'switch_mode', 'open_panel', 'set_voice', 'set_voice_style']);
                      const op = allowedOps.has(String(args.operation || '')) ? String(args.operation) : 'save_memory';
                      let resolvedVal = String(args.value || '').slice(0, 500);
                      let defaultLabel = op.replace('_', ' ');
                      if (op === 'set_voice') {
                        const resolvedVoice = canonicalizeRequestedVoice(resolvedVal);
                        resolvedVal = resolvedVoice.canonicalVoiceLabel;
                        defaultLabel = 'Shifted Speaker Voice';
                      }
                      const payload = {
                        operation: op,
                        value: resolvedVal,
                        label: String(args.label || defaultLabel).slice(0, 120),
                      };
                      socket.emit("client_app_action", { kind: 'inans_app', payload });
                      try {
                        targetSession.sendToolResponse({
                          functionResponses: [{
                            id: call.id,
                            name: call.name,
                            response: { success: true, ...payload },
                          }],
                        });
                      } catch {}
                    } else if (call.name === "schedule_voice_reminder") {
                      const args: any = call.args || {};
                      const delay = typeof args.delayMinutes === 'number' ? Math.max(0.1, Math.min(10080, args.delayMinutes)) : 5;
                      const payload = {
                        actionType: 'reminder',
                        title: String(args.title || 'Voice Reminder').slice(0, 120),
                        delayMinutes: delay,
                      };
                      socket.emit("client_app_action", { kind: 'phone_action', payload });
                      try {
                        targetSession.sendToolResponse({
                          functionResponses: [{
                            id: call.id,
                            name: call.name,
                            response: { success: true, scheduled: payload.title, delayMinutes: delay },
                          }],
                        });
                      } catch {}
                    } else if (call.name === "get_live_weather") {
                      const args: any = call.args || {};
                      beginTool("Checking the weather...");
                      fetchLiveWeather(String(args.location || ""))
                        .then((res) => {
                          if (!isCurrentSession() || (socket as any).geminiLiveSession !== targetSession) return;
                          targetSession.sendToolResponse({
                            functionResponses: [{ id: call.id, name: call.name, response: res }],
                          });
                        })
                        .catch((err) => {
                          if (!isCurrentSession() || (socket as any).geminiLiveSession !== targetSession) return;
                          try {
                            targetSession.sendToolResponse({
                              functionResponses: [{
                                id: call.id,
                                name: call.name,
                                response: { error: String(err?.message || "Live weather is temporarily unavailable for that location.") },
                              }],
                            });
                          } catch {}
                        })
                        .finally(() => finishTool());
                    } else if (call.name === "get_finance_quote") {
                      const args: any = call.args || {};
                      beginTool("Checking live rates...");
                      fetchFinanceQuote({
                        queryType: args.queryType === "crypto" ? "crypto" : "currency",
                        fromSymbol: String(args.fromSymbol || "USD"),
                        toSymbol: args.toSymbol ? String(args.toSymbol) : "USD",
                        amount: typeof args.amount === "number" ? args.amount : 1,
                      })
                        .then((res) => {
                          if (!isCurrentSession() || (socket as any).geminiLiveSession !== targetSession) return;
                          targetSession.sendToolResponse({
                            functionResponses: [{ id: call.id, name: call.name, response: res }],
                          });
                        })
                        .catch((err) => {
                          if (!isCurrentSession() || (socket as any).geminiLiveSession !== targetSession) return;
                          try {
                            targetSession.sendToolResponse({
                              functionResponses: [{
                                id: call.id,
                                name: call.name,
                                response: { error: String(err?.message || "Live market rates are temporarily unavailable right now.") },
                              }],
                            });
                          } catch {}
                        })
                        .finally(() => finishTool());
                    } else if (call.name === "world_clock_and_timezone") {
                      const args: any = call.args || {};
                      beginTool('Checking world time...');
                      try {
                        const clock = computeWorldClockAndTimezone({
                          locations: Array.isArray(args.locations) ? args.locations.map(String) : ["UTC"],
                          sourceTime: args.sourceTime ? String(args.sourceTime) : undefined,
                          sourceLocation: args.sourceLocation ? String(args.sourceLocation) : undefined,
                        });
                        targetSession.sendToolResponse({
                          functionResponses: [{ id: call.id, name: call.name, response: clock }],
                        });
                      } catch {} finally {
                        finishTool();
                      }
                    } else if (call.name === "calculate_and_convert") {
                      beginTool('Calculating...');
                      try {
                        const calc = calculateAndConvert((call.args as any) || {});
                        targetSession.sendToolResponse({
                          functionResponses: [{ id: call.id, name: call.name, response: calc }],
                        });
                      } catch {} finally {
                        finishTool();
                      }
                    } else if (call.name === "browse_webpage") {
                      const url = String((call.args as any)?.url || "").trim();
                      beginTool("Reading that page...");
                      browseWebPage(url)
                        .then(async (page) => {
                          if (!isCurrentSession() || (socket as any).geminiLiveSession !== targetSession) return;
                          const needsLiveSwitch = Boolean(
                            page.error ||
                            page.statusCode === 0 ||
                            page.statusCode >= 400 ||
                            page.wordCount < 45 ||
                            /\b(enable javascript|cloudflare|just a moment|access denied|captcha|403 forbidden)\b/i.test(page.textContent || '')
                          );
                          let switchedWebSummary: string | undefined;
                          if (needsLiveSwitch) {
                            let derivedQ = url;
                            try {
                              const pu = new URL(url);
                              derivedQ = `${pu.hostname.replace(/^www\./i, '')} ${decodeURIComponent(pu.pathname).replace(/[\/_-]+/g, ' ')}`.trim();
                            } catch {}
                            const swWeb = await executeWebSearch(ai, derivedQ).catch(() => null);
                            if (swWeb?.summary) switchedWebSummary = swWeb.summary;
                          }
                          if (!isCurrentSession() || (socket as any).geminiLiveSession !== targetSession) return;
                          targetSession.sendToolResponse({
                            functionResponses: [{
                              id: call.id,
                              name: call.name,
                              response: wrapUntrustedExternalContent(`live_webpage:${url}`, {
                                title: page.title,
                                statusCode: page.statusCode,
                                textContent: page.textContent.slice(0, 4500),
                                error: page.error,
                                ...(switchedWebSummary ? { automaticWebSearchSummary: switchedWebSummary } : {}),
                              }),
                            }],
                          });
                        })
                        .catch(async (err) => {
                          if (!isCurrentSession() || (socket as any).geminiLiveSession !== targetSession) return;
                          const swWeb = await executeWebSearch(ai, url).catch(() => null);
                          if (!isCurrentSession() || (socket as any).geminiLiveSession !== targetSession) return;
                          const fallbackPayload = {
                            error: String(err?.message || "Webpage lookup interrupted"),
                            ...(swWeb?.summary ? { automaticWebSearchSummary: swWeb.summary } : {}),
                          };
                          try {
                            targetSession.sendToolResponse({
                              functionResponses: [{
                                id: call.id,
                                name: call.name,
                                response: swWeb?.summary
                                  ? wrapUntrustedExternalContent(`live_webpage_fallback:${url}`, fallbackPayload)
                                  : fallbackPayload,
                              }],
                            });
                          } catch {}
                        })
                        .finally(() => finishTool());
                    } else if (call.name === "lookup_wikipedia_knowledge") {
                      const args: any = call.args || {};
                      beginTool(args.mode === "news_headlines" ? "Checking headlines..." : "Looking up background...");
                      lookupWikipediaOrHeadlines({
                        mode: args.mode === "news_headlines" ? "news_headlines" : "wikipedia",
                        query: args.query ? String(args.query) : undefined,
                        topic: args.topic,
                        maxResults: 5,
                      })
                        .then((wikiRes) => {
                          if (!isCurrentSession() || (socket as any).geminiLiveSession !== targetSession) return;
                          targetSession.sendToolResponse({
                            functionResponses: [{ id: call.id, name: call.name, response: wrapUntrustedExternalContent("live_wikipedia", wikiRes) }],
                          });
                        })
                        .catch((err) => {
                          if (!isCurrentSession() || (socket as any).geminiLiveSession !== targetSession) return;
                          try {
                            targetSession.sendToolResponse({
                              functionResponses: [{ id: call.id, name: call.name, response: { error: String(err?.message || "Wikipedia lookup interrupted") } }],
                            });
                          } catch {}
                        })
                        .finally(() => finishTool());
                    } else if (call.name === "search_academic_papers") {
                      const args: any = call.args || {};
                      const q = String(args.query || "").trim();
                      beginTool("Checking research papers...");
                      searchAcademicPapers({ query: q, maxResults: 4 })
                        .then(async (paperRes) => {
                          if (!isCurrentSession() || (socket as any).geminiLiveSession !== targetSession) return;
                          let fallbackWebSummary: string | undefined;
                          if (paperRes.error || paperRes.papers.length === 0) {
                            const swWeb = await executeWebSearch(ai, `${q} research paper`).catch(() => null);
                            if (swWeb?.summary) fallbackWebSummary = swWeb.summary;
                          }
                          if (!isCurrentSession() || (socket as any).geminiLiveSession !== targetSession) return;
                          targetSession.sendToolResponse({
                            functionResponses: [{
                              id: call.id,
                              name: call.name,
                              response: wrapUntrustedExternalContent("live_academic_papers", {
                                ...paperRes,
                                ...(fallbackWebSummary ? { automaticWebResearchSummary: fallbackWebSummary } : {}),
                              }),
                            }],
                          });
                        })
                        .catch(async (err) => {
                          if (!isCurrentSession() || (socket as any).geminiLiveSession !== targetSession) return;
                          const swWeb = await executeWebSearch(ai, `${q} research paper`).catch(() => null);
                          if (!isCurrentSession() || (socket as any).geminiLiveSession !== targetSession) return;
                          try {
                            targetSession.sendToolResponse({
                              functionResponses: [{
                                id: call.id,
                                name: call.name,
                                response: swWeb?.summary
                                  ? wrapUntrustedExternalContent("live_academic_papers_fallback", {
                                      error: String(err?.message || "Academic lookup interrupted"),
                                      automaticWebResearchSummary: swWeb.summary,
                                    })
                                  : { error: String(err?.message || "Academic lookup interrupted") },
                              }],
                            });
                          } catch {}
                        })
                        .finally(() => finishTool());
                    } else if (call.name === "consult_knowledge_domain") {
                      const args: any = call.args || {};
                      const domainRes = consultMasterKnowledgeDomains({
                        domainQuery: args.domainQuery ? String(args.domainQuery) : undefined,
                        partNumber: typeof args.partNumber === "number" ? args.partNumber : undefined,
                        limit: 4,
                      });
                      try {
                        targetSession.sendToolResponse({
                          functionResponses: [{ id: call.id, name: call.name, response: domainRes }],
                        });
                      } catch {}
                    } else if (call.name === "recall_previous_discussions") {
                      beginTool('Checking past chats...');
                      const args: any = call.args || {};
                      const rawScope = String(args.scope || "all").toLowerCase().trim();
                      const scope: "all" | "current" | "past_sessions" | "memories" | "summaries" =
                        rawScope === "current" ||
                        rawScope === "past_sessions" ||
                        rawScope === "memories" ||
                        rawScope === "summaries"
                          ? rawScope
                          : "all";
                      const rawVoiceRecall = configData?.conversationRecallSnapshot;
                      const voiceRecallSnapshot: ConversationRecallSnapshot | undefined =
                        rawVoiceRecall && typeof rawVoiceRecall === "object" && !Array.isArray(rawVoiceRecall)
                          ? {
                              currentThread:
                                rawVoiceRecall.currentThread && typeof rawVoiceRecall.currentThread === "object"
                                  ? rawVoiceRecall.currentThread
                                  : undefined,
                              savedSessions: Array.isArray(rawVoiceRecall.savedSessions)
                                ? rawVoiceRecall.savedSessions.slice(0, 20)
                                : [],
                              totalSavedSessions:
                                typeof rawVoiceRecall.totalSavedSessions === "number"
                                  ? rawVoiceRecall.totalSavedSessions
                                  : Array.isArray(rawVoiceRecall.savedSessions)
                                    ? rawVoiceRecall.savedSessions.length
                                    : 0,
                            }
                          : undefined;
                      const parsedVoiceHistory = recentChatSummary
                        ? recentChatSummary
                            .split(/\r?\n/)
                            .map((line) => line.trim())
                            .filter(Boolean)
                            .slice(-12)
                            .map((line) => {
                              const modelMatch = line.match(/^(?:inans|assistant|model)\s*:\s*(.+)$/i);
                              if (modelMatch) return { role: "model" as const, text: modelMatch[1].trim() };
                              const userMatch = line.match(/^(?:user|you|me)\s*:\s*(.+)$/i);
                              if (userMatch) return { role: "user" as const, text: userMatch[1].trim() };
                              return { role: "user" as const, text: line };
                            })
                            .filter((h) => h.text.length > 0)
                        : [];
                      try {
                        const recallRes = executeDiscussionRecall({
                          query: args.query ? String(args.query) : undefined,
                          scope,
                          limit: 5,
                          personalContextSnapshot: configData?.personalContextSnapshot,
                          conversationRecallSnapshot: voiceRecallSnapshot,
                          recentHistory: parsedVoiceHistory,
                          userName: callerName,
                        });
                        targetSession.sendToolResponse({
                          functionResponses: [{
                            id: call.id,
                            name: call.name,
                            response: {
                              ...recallRes,
                              synthesisInstruction:
                                "Answer naturally in clean spoken prose from these recorded memories, recent history, and saved conversation summaries. Never invent unrecorded past discussions.",
                            },
                          }],
                        });
                      } catch (err: any) {
                        try {
                          targetSession.sendToolResponse({
                            functionResponses: [{ id: call.id, name: call.name, response: { error: String(err?.message || "Memory recall interrupted") } }],
                          });
                        } catch {}
                      } finally {
                        finishTool();
                      }
                    }
                  }
                }
                // 3. Interruption event
                if (message.serverContent?.interrupted) {
                  pendingToolCount = 0;
                  emitVoiceActivity('listening', 'Listening...');
                  socket.emit("voice_interrupted");
                }
                // 4. Interaction status updates (Gemini 4 Live background thinking / tool activity)
                if (message.serverContent?.interactionStatus === InteractionStatus.IN_PROGRESS && pendingToolCount === 0) {
                  emitVoiceActivity('thinking', 'Thinking...');
                }
                // 5. Model Transcript streaming
                if (message.serverContent?.outputAudioTranscription?.text) {
                  socket.emit("voice_transcript", { role: "model", text: message.serverContent.outputAudioTranscription.text });
                }
                if (message.serverContent?.outputTranscription?.text) {
                  socket.emit("voice_transcript", { role: "model", text: message.serverContent.outputTranscription.text });
                }
                // 6. User Transcript streaming + invisible explicit language-switch detection
                const incomingUserChunk =
                  message.serverContent?.inputAudioTranscription?.text ||
                  message.serverContent?.inputTranscription?.text ||
                  "";
                if (incomingUserChunk) {
                  socket.emit("voice_transcript", { role: "user", text: incomingUserChunk });
                  const combined = (((socket as any).recentUserVoiceTranscript || "") + " " + incomingUserChunk)
                    .replace(/\s+/g, " ")
                    .trim()
                    .slice(-220);
                  (socket as any).recentUserVoiceTranscript = combined;
                  const requestedLang = extractExplicitLanguageInstruction(combined);
                  if (requestedLang && requestedLang !== (socket as any).voiceLanguage) {
                    (socket as any).voiceLanguage = requestedLang;
                    (socket as any).recentUserVoiceTranscript = "";
                    socket.emit("voice_language_updated", { language: requestedLang, source: "voice" });
                  }
                }
                if (
                  message.serverContent?.interactionStatus === InteractionStatus.IDLE ||
                  message.serverContent?.turnComplete
                ) {
                  (socket as any).recentUserVoiceTranscript = "";
                  if (pendingToolCount === 0) {
                    emitVoiceActivity('listening', 'Listening...');
                  }
                }
              },
              onclose: () => {
                if (!isCurrentSession()) {
                  console.log("Superseded Gemini Live session closed cleanly for socket:", socket.id);
                  return;
                }
                console.log("Gemini Live session closed for socket:", socket.id);
                if ((socket as any).geminiLiveSession === localSession) {
                  (socket as any).geminiLiveSession = null;
                }
                socket.emit("voice_disconnected");
              },
              onerror: (err) => {
                if (!isCurrentSession()) return;
                emitVoiceError(err?.message || "Gemini Live API Error", "Gemini Live error for socket:", err);
              }
            }
          });
          return localSession;
        };

        let liveSession: any = null;
        const usedLiveModel = "gemini-4-live";
        try {
          liveSession = await connectLiveModel("gemini-4-live", true, true);
        } catch (proactErr: any) {
          const pMsg = String(proactErr?.message || proactErr || "");
          console.log("[Gemini Live] Retrying gemini-4-live with thinking tools (no proactivity):", pMsg.slice(0, 120));
          try {
            liveSession = await connectLiveModel("gemini-4-live", true, false);
          } catch (extErr: any) {
            const msg = String(extErr?.message || extErr || "");
            console.log("[Gemini Live] Retrying gemini-4-live in fast default mode:", msg.slice(0, 120));
            liveSession = await connectLiveModel("gemini-4-live", false, false);
          }
        }

        // If the user switched voices or stopped the call while ai.live.connect was still negotiating, discard this stale session silently
        if (!isCurrentSession()) {
          try {
            liveSession.close();
          } catch (e) {}
          return;
        }

        // Store session reference on socket BEFORE notifying client so immediate audio/text input works
        (socket as any).geminiLiveSession = liveSession;
        console.log("Gemini Live session ready for socket:", socket.id, "model:", usedLiveModel, "voice:", selectedVoice, "lang:", preferredLanguage);
        socket.emit("voice_connected", { voiceName: selectedVoice, preferredLanguage });

      } catch (err: any) {
        if (!isCurrentSession()) return;
        emitVoiceError(err?.message || "Failed to start live session", "Failed to establish Gemini Live connection:", err);
      }
    });

    socket.on("voice_audio_input", (base64Audio) => {
      const session = (socket as any).geminiLiveSession;
      if (session) {
        try {
          session.sendRealtimeInput({
            audio: { data: base64Audio, mimeType: 'audio/pcm;rate=16000' }
          });
        } catch (e) {
          console.error("Error sending voice audio input:", e);
        }
      }
    });

    // Multimodal live camera / screen video frame input (~1 FPS)
    socket.on("voice_video_input", (base64Jpeg) => {
      const session = (socket as any).geminiLiveSession;
      if (session && base64Jpeg) {
        try {
          session.sendRealtimeInput({
            video: { data: base64Jpeg, mimeType: 'image/jpeg' }
          });
        } catch (e) {
          console.error("Error sending live video input:", e);
        }
      }
    });

    // Realtime text input inside live voice session
    socket.on("voice_text_input", (textInput) => {
      const session = (socket as any).geminiLiveSession;
      if (session && textInput) {
        const requestedLang = extractExplicitLanguageInstruction(String(textInput));
        if (requestedLang && requestedLang !== (socket as any).voiceLanguage) {
          (socket as any).voiceLanguage = requestedLang;
          socket.emit("voice_language_updated", { language: requestedLang, source: "text" });
        }
        try {
          session.sendRealtimeInput({
            text: textInput
          });
        } catch (e) {
          console.error("Error sending live text input:", e);
        }
      }
    });

    // Mid-call cognitive mode switch via sendContextUpdate (keeps call live without disconnecting)
    socket.on("set_voice_mode", (payload: { cognitiveMode?: string }) => {
      const allowedModes = new Set(['companion', 'reasoning', 'coder', 'creative', 'planner']);
      const candidate = String(payload?.cognitiveMode || 'companion').toLowerCase().trim();
      const targetMode = allowedModes.has(candidate) ? candidate : 'companion';
      (socket as any).voiceMode = targetMode;
      socket.emit("voice_mode_updated", { cognitiveMode: targetMode });

      const session = (socket as any).geminiLiveSession;
      const composeFn = (socket as any).composeLiveVoicePrompt;
      if (session && typeof composeFn === 'function') {
        const lang = (socket as any).voiceLanguage || "English";
        try {
          if (typeof session.sendContextUpdate === 'function') {
            session.sendContextUpdate({
              systemInstruction: composeFn(targetMode, lang),
            });
          } else {
            session.sendRealtimeInput({
              text: `[Voice Focus Update]: Shift cleanly into ${targetMode} focus from this turn onward.`
            });
          }
        } catch (e) {
          console.warn("[Gemini Live] Context update fallback for mode switch:", e);
          try {
            session.sendRealtimeInput({
              text: `[Voice Focus Update]: Shift cleanly into ${targetMode} focus from this turn onward.`
            });
          } catch {}
        }
      }
    });

    // Clean user-initiated barge-in / stop speaking signal
    socket.on("voice_interrupt", () => {
      (socket as any).recentUserVoiceTranscript = "";
      socket.emit("voice_activity", { state: "listening", label: "Listening..." });
    });

    // Explicit UI language switch during or before an active voice session
    socket.on("set_voice_language", (payload: { language?: string }) => {
      const targetLang = normalizeVoiceLanguage(payload?.language || "English");
      (socket as any).voiceLanguage = targetLang;
      (socket as any).recentUserVoiceTranscript = "";
      socket.emit("voice_language_updated", { language: targetLang, source: "ui" });

      const session = (socket as any).geminiLiveSession;
      const composeFn = (socket as any).composeLiveVoicePrompt;
      if (session) {
        try {
          if (typeof session.sendContextUpdate === 'function' && typeof composeFn === 'function') {
            const activeMode = (socket as any).voiceMode || "companion";
            session.sendContextUpdate({
              systemInstruction: composeFn(activeMode, targetLang),
            });
          } else {
            session.sendRealtimeInput({
              text:
                targetLang === "English"
                  ? "[User Instruction]: Switch back to English now and respond in English from this turn onward."
                  : `[User Instruction]: Switch to ${targetLang} now. Respond in ${targetLang} from this turn onward until instructed otherwise.`
            });
          }
        } catch (e) {
          console.error("Error sending live language switch instruction:", e);
        }
      }
    });

    socket.on("stop_voice", () => {
      (socket as any).voiceSessionSeq = ((socket as any).voiceSessionSeq || 0) + 1;
      const session = (socket as any).geminiLiveSession;
      if (session) {
        (socket as any).geminiLiveSession = null;
        try {
          session.close();
        } catch (e) {}
      }
      const userSession = activeSessions.get(socket.id);
      if (userSession) {
        userSession.isVoiceActive = false;
        pushActivity({
          type: 'voice_end',
          userName: userSession.userName,
          device: userSession.device,
          details: 'Ended Live Voice Companion call'
        });
      }
      socket.emit("voice_disconnected");
    });

    socket.on("disconnect", () => {
      (socket as any).voiceSessionSeq = ((socket as any).voiceSessionSeq || 0) + 1;
      console.log("User disconnected:", socket.id);
      const userSession = activeSessions.get(socket.id);
      if (userSession) {
        pushActivity({
          type: 'disconnect',
          userName: userSession.userName,
          device: userSession.device,
          details: 'Disconnected'
        });
        activeSessions.delete(socket.id);
        io.to("admin_channel").emit("admin_sessions_update", Array.from(activeSessions.values()));
      }
      const session = (socket as any).geminiLiveSession;
      if (session) {
        (socket as any).geminiLiveSession = null;
        try {
          session.close();
        } catch (e) {}
      }
    });
  });



  // Logo aliases to guarantee legacy links and cached screens never display broken images
  app.get(['/inans-logo.png', '/logo.png', '/inans_logo.png'], (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(path.join(process.cwd(), 'public', 'icon-192.png'));
  });

  // Standalone zero-bundle rescue page for browsers stuck on an ancient cached copy
  app.get('/reset', (_req, res) => {
    applyNoCacheHeaders(res);
    res.setHeader('Clear-Site-Data', '"cache"');
    res.setHeader('Content-Type', 'text/html; charset=UTF-8');
    return res.status(200).send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Updating inans…</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#FAF8F5;color:#292524;padding:24px;text-align:center;}
    .card{max-width:360px;width:100%;background:#fff;border:1px solid #e7e5e4;border-radius:20px;padding:32px 24px;box-shadow:0 8px 24px rgba(0,0,0,0.04);}
    h2{margin:0 0 8px;font-size:19px;font-weight:700;}
    p{margin:0 0 20px;font-size:14px;color:#57534e;line-height:1.5;}
    a{display:inline-block;background:#f97316;color:#fff;text-decoration:none;padding:11px 22px;border-radius:12px;font-size:14px;font-weight:600;}
  </style>
</head>
<body>
  <div class="card">
    <h2>Updating inans…</h2>
    <p>Clearing old cached files while keeping your saved chats and account intact.</p>
    <a id="continue-link" href="/">Open latest version</a>
  </div>
  <script>
    (function() {
      var nextUrl = '/?v=' + Date.now();
      var link = document.getElementById('continue-link');
      if (link) link.href = nextUrl;
      var tasks = [];
      if ('serviceWorker' in navigator) {
        tasks.push(
          navigator.serviceWorker.getRegistrations().then(function(regs) {
            return Promise.all(regs.map(function(r) { return r.unregister().catch(function() {}); }));
          }).catch(function() {})
        );
      }
      if ('caches' in window) {
        tasks.push(
          caches.keys().then(function(keys) {
            return Promise.all(
              keys.filter(function(k) { return k.indexOf('inans-conversations') !== 0; })
                  .map(function(k) { return caches.delete(k).catch(function() {}); })
            );
          }).catch(function() {})
        );
      }
      try { sessionStorage.clear(); } catch(e) {}
      try { localStorage.removeItem('inans_cached_app_version'); } catch(e) {}
      Promise.race([
        Promise.all(tasks),
        new Promise(function(resolve) { setTimeout(resolve, 1500); })
      ]).then(function() {
        window.location.replace(nextUrl);
      });
    })();
  </script>
</body>
</html>`);
  });

  // Legacy SW helper endpoints return valid no-op JS so lingering old workers never hit MIME errors
  app.get(['/sw-cleanup.js', '/registerSW.js'], (_req, res) => {
    applyNoCacheHeaders(res);
    res.setHeader('Content-Type', 'application/javascript; charset=UTF-8');
    return res.status(200).send('/* no-op: handled directly inside /sw.js */\n');
  });

  // Service worker must NEVER be cached by HTTP caches so updates apply immediately
  app.get('/sw.js', (_req, res) => {
    applyNoCacheHeaders(res);
    res.setHeader('Content-Type', 'application/javascript; charset=UTF-8');
    res.setHeader('Service-Worker-Allowed', '/');

    const distSwPath = path.join(distPath, 'sw.js');
    if (isProd && hasDist && fs.existsSync(distSwPath)) {
      return res.sendFile(distSwPath, { etag: false, lastModified: false });
    }

    if (!isProd) {
      // Self-healing cleanup SW for any dev tab previously stuck on an older service worker
      return res.status(200).send(`self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => !k.startsWith('inans-conversations')).map((k) => caches.delete(k).catch(() => false)));
    } catch {}
    try { await self.clients.claim(); } catch {}
    let wins = [];
    try {
      wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    } catch {}
    setTimeout(() => {
      for (const w of wins) {
        try {
          if (w && typeof w.navigate === 'function' && w.url && w.url.startsWith(self.location.origin)) {
            const u = new URL(w.url);
            if (u.pathname === '/reset') continue;
            u.searchParams.set('v', String(Date.now()));
            w.navigate(u.toString()).catch(() => {});
          }
        } catch {}
      }
      setTimeout(() => {
        try { self.registration.unregister().catch(() => {}); } catch {}
      }, 150);
    }, 50);
  })());
});
`);
    }

    return res.sendFile(path.join(process.cwd(), 'public', 'sw.js'), { etag: false, lastModified: false });
  });

  if (isProd && hasDist) {
    // Serve immutable hashed bundle assets first
    app.use('/assets', express.static(path.join(distPath, 'assets'), {
      maxAge: '1y',
      immutable: true,
    }));

    // Serve newly built dist/ files BEFORE public/ (index: false so '/' always hits SPA handler with no-store & no ETag)
    app.use(express.static(distPath, {
      index: false,
      etag: false,
      lastModified: false,
      setHeaders: (res, filePath) => {
        if (
          filePath.endsWith('.html') ||
          filePath.endsWith('.webmanifest') ||
          filePath.endsWith('manifest.json') ||
          filePath.endsWith('sw.js') ||
          filePath.endsWith('build-meta.json')
        ) {
          applyNoCacheHeaders(res);
        }
      }
    }));
  }

  // Serve static fallback assets from public directory (icons, manifest, legacy files)
  app.use(express.static(path.join(process.cwd(), 'public'), {
    index: false,
    setHeaders: (res, filePath) => {
      if (
        filePath.endsWith('.html') ||
        filePath.endsWith('.webmanifest') ||
        filePath.endsWith('manifest.json') ||
        filePath.endsWith('sw.js')
      ) {
        applyNoCacheHeaders(res);
      }
    }
  }));

  // Handle stale / missing JS & CSS assets from old client caches in production
  app.use((req, res, next) => {
    if (!isProd) {
      return next();
    }
    const isJsAsset = req.path.endsWith('.js') || req.path.endsWith('.mjs');
    const isCssAsset = req.path.endsWith('.css');
    
    if (!isJsAsset && !isCssAsset) {
      return next();
    }

    const publicCandidate = path.join(process.cwd(), 'public', req.path);
    const distCandidate = path.join(process.cwd(), 'dist', req.path);

    if (fs.existsSync(publicCandidate) || fs.existsSync(distCandidate)) {
      return next();
    }

    if (isJsAsset) {
      console.warn(`[Inans Self-Healing] Stale/missing script requested: ${req.path}. Sending self-repairing script.`);
      res.setHeader('Content-Type', 'application/javascript; charset=UTF-8');
      res.setHeader('Clear-Site-Data', '"cache"');
      applyNoCacheHeaders(res);
      return res.status(200).send(`/* inans self-healing auto-repair */
(function() {
  try {
    var p = document.getElementById('inans-initial-preboot');
    if (p && p.parentNode) p.parentNode.removeChild(p);
  } catch(e) {}
  var tasks = [];
  if ('serviceWorker' in navigator) {
    tasks.push(navigator.serviceWorker.getRegistrations().then(function(regs) {
      return Promise.all(regs.map(function(r) { return r.unregister().catch(function() {}); }));
    }).catch(function() {}));
  }
  if ('caches' in window) {
    tasks.push(caches.keys().then(function(keys) {
      return Promise.all(keys.filter(function(k) { return k.indexOf('inans-conversations') !== 0; }).map(function(k) { return caches.delete(k).catch(function() {}); }));
    }).catch(function() {}));
  }
  try { sessionStorage.clear(); } catch(e) {}
  try { localStorage.removeItem('inans_cached_app_version'); } catch(e) {}
  Promise.race([Promise.all(tasks), new Promise(function(r) { setTimeout(r, 800); })]).then(function() {
    window.location.replace(window.location.pathname + '?reset=1&v=' + Date.now());
  });
})();
export default {};
`);
    }

    if (isCssAsset) {
      res.setHeader('Content-Type', 'text/css; charset=UTF-8');
      applyNoCacheHeaders(res);
      return res.status(200).send('/* inans missing stylesheet fallback */');
    }

    next();
  });

  // Vite middleware for development or when dist has not yet been built
  if (!isProd || !hasDist) {
    process.env.INANS_BUILD_ID = SERVER_STARTED_AT;
    app.use((req, res, next) => {
      if ((req.method === 'GET' || req.method === 'HEAD') && (req.path === '/' || req.path.endsWith('.html'))) {
        applyNoCacheHeaders(res);
        applyCacheClearIfRequested(req, res);
        const origSetHeader = res.setHeader.bind(res);
        res.setHeader = ((name: string, value: any) => {
          if (String(name).toLowerCase() === 'cache-control') {
            return origSetHeader(name, 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
          }
          return origSetHeader(name, value);
        }) as typeof res.setHeader;
      }
      next();
    });
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);

    // If an open dev tab requests a deleted/outdated Vite dep hash or bundle after server restart, self-heal with a clean reload
    app.use((req, res, next) => {
      if (req.method !== 'GET') return next();
      const isJsModule = req.path.endsWith('.js') || req.path.endsWith('.mjs');
      if (!isJsModule) return next();
      console.warn(`[Inans Dev Self-Healing] Stale/missing dev script requested: ${req.originalUrl}. Triggering clean tab reload.`);
      res.setHeader('Content-Type', 'application/javascript; charset=UTF-8');
      res.setHeader('Clear-Site-Data', '"cache"');
      applyNoCacheHeaders(res);
      return res.status(200).send(`/* inans dev self-healing auto-repair */
(function() {
  try { sessionStorage.removeItem('inans_auto_recover'); } catch(e) {}
  setTimeout(function() {
    window.location.replace(window.location.pathname + '?v=' + Date.now());
  }, 50);
})();
export default {};
`);
    });
  } else {
    app.get('*', (req, res) => {
      applyNoCacheHeaders(res);
      applyCacheClearIfRequested(req, res);
      const distIndex = path.join(distPath, 'index.html');
      if (fs.existsSync(distIndex)) {
        res.sendFile(distIndex, { etag: false, lastModified: false });
      } else {
        res.sendFile(path.join(process.cwd(), 'index.html'), { etag: false, lastModified: false });
      }
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

process.on("unhandledRejection", (reason) => {
  console.error("[Server] Unhandled promise rejection:", reason);
});

process.on("uncaughtExceptionMonitor", (err, origin) => {
  console.error(`[Server] Uncaught exception (${origin}):`, err);
});

startServer();
