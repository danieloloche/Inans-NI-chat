import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit as firestoreLimit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ChatSession,
  CognitiveMode,
  FileAttachment,
  ImplantedMemory,
  Message,
  ToolCitation,
  UserProfile,
} from '../types';
import { DEFAULT_IMPLANTED_MEMORIES } from './offlineStorage';

export interface CloudTodoItem {
  id: string;
  text: string;
  completed: boolean;
  createdAt: Date;
}

export interface CloudUserProfilePayload {
  userProfile: UserProfile;
  cognitiveMode: CognitiveMode;
  selectedVoiceName: string;
  voiceSpeed: number;
  moodHistory: { timestamp: string; mood: string }[];
  breathingStreak: number;
  breathingTotalMinutes: number;
}

const DEFAULT_IMPLANTED_IDS = new Set(DEFAULT_IMPLANTED_MEMORIES.map((m) => m.id));
const VALID_MODES = new Set<CognitiveMode>(['companion', 'reasoning', 'coder', 'creative', 'planner']);

const docWriteQueues = new Map<string, Promise<unknown>>();
const confirmedMasterUsers = new Set<string>();
const ensureUserDocInFlight = new Map<string, Promise<CloudUserProfilePayload | null>>();

function enqueueDocWrite<T>(path: string, task: () => Promise<T>): Promise<T> {
  const previous = docWriteQueues.get(path) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(task);
  const tracked = next.finally(() => {
    if (docWriteQueues.get(path) === tracked) {
      docWriteQueues.delete(path);
    }
  });
  docWriteQueues.set(path, tracked);
  return next;
}

const DEFAULT_BOOT_PROFILE_PAYLOAD: CloudUserProfilePayload = {
  userProfile: {
    name: '',
    role: '',
    pronouns: '',
    personalityTraits: [],
    communicationPreference: 'balanced, empathetic, and clear',
    coreInterests: [],
    customBio: '',
    updatedAt: new Date().toISOString(),
  },
  cognitiveMode: 'companion',
  selectedVoiceName: 'Ursa (Gemini Matured)',
  voiceSpeed: 1.03,
  moodHistory: [],
  breathingStreak: 0,
  breathingTotalMinutes: 0,
};

async function ensureMasterUserGate(safeUid: string): Promise<void> {
  if (confirmedMasterUsers.has(safeUid)) return;
  const pending = ensureUserDocInFlight.get(safeUid);
  if (pending) {
    await pending;
    return;
  }
  await ensureUserDocExists(safeUid, DEFAULT_BOOT_PROFILE_PAYLOAD);
}

export function sanitizeDocId(rawId: string | undefined | null, prefix = 'doc'): string {
  const cleaned = String(rawId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);
  if (cleaned.length > 0) return cleaned;
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function clampString(value: unknown, maxLen: number, fallback = ''): string {
  const str = typeof value === 'string' ? value : value == null ? fallback : String(value);
  return str.length > maxLen ? str.slice(0, maxLen) : str;
}

function sanitizeStringArray(arr: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(arr)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of arr) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, maxItemLen);
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= maxItems) break;
  }
  return out;
}

function sanitizeMoodHistory(arr: unknown): { timestamp: string; mood: string }[] {
  if (!Array.isArray(arr)) return [];
  const valid = arr
    .filter((item): item is { timestamp: string; mood: string } => Boolean(item && typeof item.mood === 'string' && typeof item.timestamp === 'string'))
    .map((item) => ({
      mood: clampString(item.mood.trim() || 'calm', 64, 'calm'),
      timestamp: clampString(item.timestamp.trim() || new Date().toISOString(), 64),
    }));
  return valid.slice(-200);
}

function sanitizeCognitiveMode(mode: unknown): CognitiveMode {
  if (typeof mode === 'string' && VALID_MODES.has(mode as CognitiveMode)) {
    return mode as CognitiveMode;
  }
  return 'companion';
}

function sanitizeMessagesForFirestore(messages: Message[]): Record<string, unknown>[] {
  if (!Array.isArray(messages)) return [];
  const recent = messages.slice(-250);
  const sanitized = recent.map((m) => {
    const msgId = sanitizeDocId(m.id, 'msg');
    const role: 'user' | 'model' | 'other' =
      m.role === 'user' || m.role === 'model' || m.role === 'other' ? m.role : 'model';
    const rawTs: unknown = m.timestamp;
    const tsIso =
      rawTs instanceof Date && !Number.isNaN(rawTs.getTime())
        ? rawTs.toISOString()
        : typeof rawTs === 'string' && rawTs.trim()
        ? rawTs.trim()
        : new Date().toISOString();

    const record: Record<string, unknown> = {
      id: msgId,
      role,
      text: clampString(m.text ?? '', 60000, ''),
      timestamp: clampString(tsIso, 64),
    };

    if (typeof m.userName === 'string' && m.userName.trim()) {
      record.userName = clampString(m.userName.trim(), 120);
    }
    if (typeof m.mood === 'string' && m.mood.trim()) {
      record.mood = clampString(m.mood.trim(), 64);
    }
    if (typeof m.isGreeting === 'boolean') {
      record.isGreeting = m.isGreeting;
    }
    if (typeof m.isRemembered === 'boolean') {
      record.isRemembered = m.isRemembered;
    }

    if (Array.isArray(m.attachments) && m.attachments.length > 0) {
      record.attachments = m.attachments.slice(0, 12).map((att: FileAttachment) => {
        const cleanAtt: Record<string, unknown> = {
          id: sanitizeDocId(att.id, 'att'),
          name: clampString(att.name || 'attachment', 200),
          type: clampString(att.type || 'application/octet-stream', 100),
          size: typeof att.size === 'number' && Number.isFinite(att.size) ? Math.max(0, att.size) : 0,
          dataUrl: '',
          status: att.status || 'uploaded',
        };
        if (typeof att.extractedText === 'string' && att.extractedText.trim()) {
          cleanAtt.extractedText = clampString(att.extractedText, 1500);
        }
        return cleanAtt;
      });
    }

    if (Array.isArray(m.generatedImages) && m.generatedImages.length > 0) {
      const safeUrls = m.generatedImages
        .filter((u): u is string => typeof u === 'string' && !u.startsWith('data:') && u.length <= 1024)
        .slice(0, 4);
      if (safeUrls.length > 0) {
        record.generatedImages = safeUrls;
      }
    }

    if (Array.isArray(m.citations) && m.citations.length > 0) {
      record.citations = m.citations.slice(0, 12).map((c: ToolCitation) => {
        const cleanCite: Record<string, unknown> = {
          title: clampString(c.title || c.url || 'Source', 200),
          url: clampString(c.url || '', 1024),
        };
        if (typeof c.domain === 'string' && c.domain.trim()) {
          cleanCite.domain = clampString(c.domain, 128);
        }
        return cleanCite;
      });
    }

    return record;
  });

  // Safety payload budget guard: ensure serialized size stays comfortably below Firestore's 1 MB limit
  let serializedSize = JSON.stringify(sanitized).length;
  while (serializedSize > 700_000 && sanitized.length > 1) {
    sanitized.shift();
    serializedSize = JSON.stringify(sanitized).length;
  }

  return sanitized;
}

function hydrateMessagesFromFirestore(rawMessages: unknown): Message[] {
  if (!Array.isArray(rawMessages)) return [];
  return rawMessages.map((m: any) => ({
    id: typeof m?.id === 'string' ? m.id : `msg-${Date.now()}`,
    role: m?.role === 'user' || m?.role === 'model' || m?.role === 'other' ? m.role : 'model',
    text: typeof m?.text === 'string' ? m.text : '',
    timestamp: m?.timestamp ? new Date(m.timestamp) : new Date(),
    ...(typeof m?.userName === 'string' ? { userName: m.userName } : {}),
    ...(typeof m?.mood === 'string' ? { mood: m.mood } : {}),
    ...(typeof m?.isGreeting === 'boolean' ? { isGreeting: m.isGreeting } : {}),
    ...(typeof m?.isRemembered === 'boolean' ? { isRemembered: m.isRemembered } : {}),
    ...(Array.isArray(m?.attachments) ? { attachments: m.attachments } : {}),
    ...(Array.isArray(m?.generatedImages) ? { generatedImages: m.generatedImages } : {}),
    ...(Array.isArray(m?.citations) ? { citations: m.citations } : {}),
  }));
}

function timestampToIso(ts: unknown, fallbackIso?: unknown): string {
  if (typeof fallbackIso === 'string' && fallbackIso.trim()) return fallbackIso;
  if (ts instanceof Timestamp) return ts.toDate().toISOString();
  if (ts && typeof (ts as any).toDate === 'function') {
    try {
      return (ts as any).toDate().toISOString();
    } catch {}
  }
  if (typeof ts === 'string' && ts.trim()) return ts;
  return new Date().toISOString();
}

function buildUserProfileWriteFields(uid: string, payload: CloudUserProfilePayload) {
  const voiceSpeedNum = Number.isFinite(payload.voiceSpeed)
    ? Math.max(0.5, Math.min(2.0, Number(payload.voiceSpeed)))
    : 1.03;

  return {
    name: clampString(payload.userProfile?.name ?? '', 120, ''),
    role: clampString(payload.userProfile?.role ?? '', 160, ''),
    pronouns: clampString(payload.userProfile?.pronouns ?? '', 64, ''),
    personalityTraits: sanitizeStringArray(payload.userProfile?.personalityTraits, 25, 80),
    communicationPreference: clampString(
      payload.userProfile?.communicationPreference ?? 'balanced, empathetic, and clear',
      160
    ),
    coreInterests: sanitizeStringArray(payload.userProfile?.coreInterests, 25, 80),
    customBio: clampString(payload.userProfile?.customBio ?? '', 2000, ''),
    cognitiveMode: sanitizeCognitiveMode(payload.cognitiveMode),
    selectedVoiceName: clampString(payload.selectedVoiceName || 'Ursa (Gemini Matured)', 100),
    voiceSpeed: voiceSpeedNum,
    moodHistory: sanitizeMoodHistory(payload.moodHistory),
    breathingStreak: Math.max(0, Math.min(100000, Math.floor(payload.breathingStreak || 0))),
    breathingTotalMinutes: Math.max(0, Math.min(10000000, Math.floor(payload.breathingTotalMinutes || 0))),
  };
}

export async function ensureUserDocExists(
  uid: string,
  localPayload: CloudUserProfilePayload
): Promise<CloudUserProfilePayload | null> {
  const safeUid = sanitizeDocId(uid, 'user');
  const existingInFlight = ensureUserDocInFlight.get(safeUid);
  if (existingInFlight) {
    return existingInFlight;
  }

  const run = enqueueDocWrite(`users/${safeUid}`, async (): Promise<CloudUserProfilePayload | null> => {
    const path = `users/${safeUid}`;
    const ref = doc(db, 'users', safeUid);

    let snap;
    try {
      snap = await getDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    if (!snap.exists()) {
      const fields = buildUserProfileWriteFields(safeUid, localPayload);
      try {
        await setDoc(ref, {
          ownerId: safeUid,
          ...fields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        confirmedMasterUsers.add(safeUid);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
      return null;
    }

    confirmedMasterUsers.add(safeUid);
    const data = snap.data() as Record<string, any>;
    return {
      userProfile: {
        name: typeof data.name === 'string' ? data.name : localPayload.userProfile.name,
        role: typeof data.role === 'string' ? data.role : localPayload.userProfile.role,
        pronouns: typeof data.pronouns === 'string' ? data.pronouns : localPayload.userProfile.pronouns,
        personalityTraits: Array.isArray(data.personalityTraits)
          ? data.personalityTraits
          : localPayload.userProfile.personalityTraits,
        communicationPreference:
          typeof data.communicationPreference === 'string'
            ? data.communicationPreference
            : localPayload.userProfile.communicationPreference,
        coreInterests: Array.isArray(data.coreInterests)
          ? data.coreInterests
          : localPayload.userProfile.coreInterests,
        customBio: typeof data.customBio === 'string' ? data.customBio : localPayload.userProfile.customBio,
        updatedAt: timestampToIso(data.updatedAt),
      },
      cognitiveMode: sanitizeCognitiveMode(data.cognitiveMode || localPayload.cognitiveMode),
      selectedVoiceName:
        typeof data.selectedVoiceName === 'string' ? data.selectedVoiceName : localPayload.selectedVoiceName,
      voiceSpeed: typeof data.voiceSpeed === 'number' ? data.voiceSpeed : localPayload.voiceSpeed,
      moodHistory: Array.isArray(data.moodHistory) ? data.moodHistory : localPayload.moodHistory,
      breathingStreak:
        typeof data.breathingStreak === 'number' ? data.breathingStreak : localPayload.breathingStreak,
      breathingTotalMinutes:
        typeof data.breathingTotalMinutes === 'number'
          ? data.breathingTotalMinutes
          : localPayload.breathingTotalMinutes,
    };
  }).finally(() => {
    if (ensureUserDocInFlight.get(safeUid) === run) {
      ensureUserDocInFlight.delete(safeUid);
    }
  });

  ensureUserDocInFlight.set(safeUid, run);
  return run;
}

export async function syncProfileToCloud(
  uid: string,
  payload: CloudUserProfilePayload
): Promise<void> {
  const safeUid = sanitizeDocId(uid, 'user');
  const path = `users/${safeUid}`;

  await enqueueDocWrite(path, async () => {
    const ref = doc(db, 'users', safeUid);
    const fields = buildUserProfileWriteFields(safeUid, payload);

    let snap;
    try {
      snap = await getDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    if (!snap.exists()) {
      try {
        await setDoc(ref, {
          ownerId: safeUid,
          ...fields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        confirmedMasterUsers.add(safeUid);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } else {
      confirmedMasterUsers.add(safeUid);
      try {
        await updateDoc(ref, {
          ...fields,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  });
}

export async function syncSessionToCloud(uid: string, session: ChatSession): Promise<void> {
  if (!uid || !session) return;
  const safeUid = sanitizeDocId(uid, 'user');
  await ensureMasterUserGate(safeUid);

  const safeSessionId = sanitizeDocId(session.id, 'session');
  const path = `users/${safeUid}/sessions/${safeSessionId}`;

  await enqueueDocWrite(path, async () => {
    const ref = doc(db, 'users', safeUid, 'sessions', safeSessionId);
    const sanitizedMessages = sanitizeMessagesForFirestore(session.messages || []);
    const safeTitle = clampString(session.title?.trim() || 'Conversation', 200, 'Conversation');
    const clientCreatedAt = clampString(session.createdAt || new Date().toISOString(), 64);
    const clientUpdatedAt = clampString(session.updatedAt || new Date().toISOString(), 64);

    let snap;
    try {
      snap = await getDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    if (!snap.exists()) {
      try {
        await setDoc(ref, {
          id: safeSessionId,
          ownerId: safeUid,
          title: safeTitle,
          cognitiveMode: sanitizeCognitiveMode(session.cognitiveMode),
          isAiTitled: Boolean(session.isAiTitled),
          isCustomRenamed: Boolean(session.isCustomRenamed),
          clientCreatedAt,
          clientUpdatedAt,
          messages: sanitizedMessages,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } else {
      try {
        await updateDoc(ref, {
          title: safeTitle,
          messages: sanitizedMessages,
          cognitiveMode: sanitizeCognitiveMode(session.cognitiveMode),
          isAiTitled: Boolean(session.isAiTitled),
          isCustomRenamed: Boolean(session.isCustomRenamed),
          clientUpdatedAt,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  });
}

export async function renameSessionInCloud(
  uid: string,
  sessionId: string,
  newTitle: string,
  isCustomRenamed = true
): Promise<void> {
  if (!uid || !sessionId || !newTitle.trim()) return;
  const safeUid = sanitizeDocId(uid, 'user');
  const safeSessionId = sanitizeDocId(sessionId, 'session');
  const path = `users/${safeUid}/sessions/${safeSessionId}`;
  const ref = doc(db, 'users', safeUid, 'sessions', safeSessionId);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) return;

  try {
    await updateDoc(ref, {
      title: clampString(newTitle.trim(), 200, 'Conversation'),
      isCustomRenamed: Boolean(isCustomRenamed),
      clientUpdatedAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSessionFromCloud(uid: string, sessionId: string): Promise<void> {
  if (!uid || !sessionId) return;
  const safeUid = sanitizeDocId(uid, 'user');
  const safeSessionId = sanitizeDocId(sessionId, 'session');
  const path = `users/${safeUid}/sessions/${safeSessionId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'sessions', safeSessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllSessionsFromCloud(uid: string): Promise<void> {
  if (!uid) return;
  const safeUid = sanitizeDocId(uid, 'user');
  const colPath = `users/${safeUid}/sessions`;
  let snap;
  try {
    snap = await getDocs(query(collection(db, 'users', safeUid, 'sessions'), where('ownerId', '==', safeUid), firestoreLimit(200)));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }

  for (const docSnap of snap.docs) {
    const docPath = `${colPath}/${docSnap.id}`;
    try {
      await deleteDoc(docSnap.ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, docPath);
    }
  }
}

export async function syncMemoryToCloud(uid: string, memory: ImplantedMemory): Promise<void> {
  if (!uid || !memory || !memory.text?.trim()) return;
  const safeUid = sanitizeDocId(uid, 'user');
  await ensureMasterUserGate(safeUid);

  const safeMemId = sanitizeDocId(memory.id, 'mem');
  const path = `users/${safeUid}/memories/${safeMemId}`;

  await enqueueDocWrite(path, async () => {
    const ref = doc(db, 'users', safeUid, 'memories', safeMemId);

    const validCategory: 'fact' | 'question' | 'instruction' | 'wisdom' =
      memory.category === 'fact' ||
      memory.category === 'question' ||
      memory.category === 'instruction' ||
      memory.category === 'wisdom'
        ? memory.category
        : 'wisdom';

    const sourceRole: 'user' | 'model' = memory.sourceRole === 'model' ? 'model' : 'user';
    const tags = sanitizeStringArray(memory.tags, 15, 64);

    let snap;
    try {
      snap = await getDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    if (!snap.exists()) {
      const createPayload: Record<string, unknown> = {
        id: safeMemId,
        ownerId: safeUid,
        text: clampString(memory.text.trim(), 8000),
        sourceRole,
        category: validCategory,
        tags,
        pinned: Boolean(memory.pinned),
        clientCreatedAt: clampString(memory.createdAt || new Date().toISOString(), 64),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (memory.messageId) {
        createPayload.messageId = clampString(memory.messageId, 128);
      }

      try {
        await setDoc(ref, createPayload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } else {
      const updatePayload: Record<string, any> = {
        text: clampString(memory.text.trim(), 8000),
        category: validCategory,
        sourceRole,
        tags,
        pinned: Boolean(memory.pinned),
        updatedAt: serverTimestamp(),
      };
      if (memory.messageId) {
        updatePayload.messageId = clampString(memory.messageId, 128);
      }

      try {
        await updateDoc(ref, updatePayload);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  });
}

export async function deleteMemoryFromCloud(uid: string, memoryId: string): Promise<void> {
  if (!uid || !memoryId) return;
  const safeUid = sanitizeDocId(uid, 'user');
  const safeMemId = sanitizeDocId(memoryId, 'mem');
  const path = `users/${safeUid}/memories/${safeMemId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'memories', safeMemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllMemoriesFromCloud(uid: string): Promise<void> {
  if (!uid) return;
  const safeUid = sanitizeDocId(uid, 'user');
  const colPath = `users/${safeUid}/memories`;
  let snap;
  try {
    snap = await getDocs(query(collection(db, 'users', safeUid, 'memories'), where('ownerId', '==', safeUid), firestoreLimit(200)));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }

  for (const docSnap of snap.docs) {
    const docPath = `${colPath}/${docSnap.id}`;
    try {
      await deleteDoc(docSnap.ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, docPath);
    }
  }
}

export async function syncTodoToCloud(uid: string, todo: CloudTodoItem): Promise<void> {
  if (!uid || !todo || !todo.text?.trim()) return;
  const safeUid = sanitizeDocId(uid, 'user');
  await ensureMasterUserGate(safeUid);

  const safeTodoId = sanitizeDocId(todo.id, 'todo');
  const path = `users/${safeUid}/todos/${safeTodoId}`;

  await enqueueDocWrite(path, async () => {
    const ref = doc(db, 'users', safeUid, 'todos', safeTodoId);

    const rawCreated: unknown = todo.createdAt;
    const clientCreatedAt =
      rawCreated instanceof Date && !Number.isNaN(rawCreated.getTime())
        ? rawCreated.toISOString()
        : typeof rawCreated === 'string' && rawCreated.trim()
        ? rawCreated.trim()
        : new Date().toISOString();

    let snap;
    try {
      snap = await getDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    if (!snap.exists()) {
      try {
        await setDoc(ref, {
          id: safeTodoId,
          ownerId: safeUid,
          text: clampString(todo.text.trim(), 500),
          completed: Boolean(todo.completed),
          clientCreatedAt: clampString(clientCreatedAt, 64),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } else {
      try {
        await updateDoc(ref, {
          text: clampString(todo.text.trim(), 500),
          completed: Boolean(todo.completed),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  });
}

export async function deleteTodoFromCloud(uid: string, todoId: string): Promise<void> {
  if (!uid || !todoId) return;
  const safeUid = sanitizeDocId(uid, 'user');
  const safeTodoId = sanitizeDocId(todoId, 'todo');
  const path = `users/${safeUid}/todos/${safeTodoId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'todos', safeTodoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface CloudBlueprintProgressItem {
  stageId: string;
  stageStatus: 'not_started' | 'in_progress' | 'completed';
  note: string;
  updatedAt: string;
}

const VALID_BLUEPRINT_STATUSES = new Set(['not_started', 'in_progress', 'completed']);

export async function loadBlueprintProgressFromCloud(
  uid: string
): Promise<Record<string, CloudBlueprintProgressItem>> {
  if (!uid) return {};
  const safeUid = sanitizeDocId(uid, 'user');
  const path = `users/${safeUid}/blueprintProgress`;
  try {
    const q = query(
      collection(db, 'users', safeUid, 'blueprintProgress'),
      where('ownerId', '==', safeUid),
      firestoreLimit(200)
    );
    const snap = await getDocs(q);
    const result: Record<string, CloudBlueprintProgressItem> = {};
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      const stageId = sanitizeDocId(String(data.stageId || docSnap.id), 'stage');
      const rawStatus = String(data.stageStatus || 'not_started');
      const stageStatus = (
        VALID_BLUEPRINT_STATUSES.has(rawStatus) ? rawStatus : 'not_started'
      ) as CloudBlueprintProgressItem['stageStatus'];
      const note = clampString(data.note ?? '', 1000);
      const updatedAt =
        data.updatedAt instanceof Timestamp
          ? data.updatedAt.toDate().toISOString()
          : typeof data.clientUpdatedAt === 'string' && data.clientUpdatedAt
            ? data.clientUpdatedAt
            : new Date().toISOString();
      result[stageId] = { stageId, stageStatus, note, updatedAt };
    });
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return {};
  }
}

export async function syncBlueprintProgressToCloud(
  uid: string,
  item: CloudBlueprintProgressItem
): Promise<void> {
  if (!uid || !item || !item.stageId) return;
  const safeUid = sanitizeDocId(uid, 'user');
  await ensureMasterUserGate(safeUid);

  const safeStageId = sanitizeDocId(item.stageId, 'stage');
  const path = `users/${safeUid}/blueprintProgress/${safeStageId}`;
  const stageStatus = VALID_BLUEPRINT_STATUSES.has(item.stageStatus)
    ? item.stageStatus
    : 'not_started';
  const note = clampString(item.note ?? '', 1000);
  const clientUpdatedAt = clampString(item.updatedAt || new Date().toISOString(), 64);

  await enqueueDocWrite(path, async () => {
    const ref = doc(db, 'users', safeUid, 'blueprintProgress', safeStageId);
    let snap;
    try {
      snap = await getDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    if (!snap.exists()) {
      try {
        await setDoc(ref, {
          id: safeStageId,
          ownerId: safeUid,
          stageId: safeStageId,
          stageStatus,
          note,
          clientUpdatedAt,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } else {
      try {
        await updateDoc(ref, {
          stageStatus,
          note,
          clientUpdatedAt,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  });
}

export async function deleteBlueprintProgressFromCloud(
  uid: string,
  stageId: string
): Promise<void> {
  if (!uid || !stageId) return;
  const safeUid = sanitizeDocId(uid, 'user');
  const safeStageId = sanitizeDocId(stageId, 'stage');
  const path = `users/${safeUid}/blueprintProgress/${safeStageId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'blueprintProgress', safeStageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>
): Promise<void> {
  if (items.length === 0) return;
  let nextIndex = 0;
  const workerCount = Math.min(Math.max(1, concurrency), items.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (nextIndex < items.length) {
        const current = items[nextIndex++];
        await worker(current);
      }
    })
  );
}

export async function mergeLocalAndCloudOnSignIn(
  uid: string,
  localState: {
    profilePayload: CloudUserProfilePayload;
    sessions: ChatSession[];
    memories: ImplantedMemory[];
    todos: CloudTodoItem[];
  }
): Promise<{ warnings: string[] }> {
  const safeUid = sanitizeDocId(uid, 'user');
  const warnings: string[] = [];

  // 1. Ensure master user gate document exists first
  const cloudProfile = await ensureUserDocExists(safeUid, localState.profilePayload);

  if (cloudProfile) {
    // Merge profile / mood / breathing progress upward if local has richer data
    const mergedMoodMap = new Map<string, { timestamp: string; mood: string }>();
    for (const entry of [...(cloudProfile.moodHistory || []), ...(localState.profilePayload.moodHistory || [])]) {
      if (entry && entry.timestamp && entry.mood) {
        mergedMoodMap.set(`${entry.timestamp}|${entry.mood}`, entry);
      }
    }
    const mergedMoods = Array.from(mergedMoodMap.values())
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
      .slice(-200);

    const localHasMoreMoods = mergedMoods.length > (cloudProfile.moodHistory?.length || 0);
    const localHasName =
      Boolean(localState.profilePayload.userProfile?.name?.trim()) && !cloudProfile.userProfile?.name?.trim();
    const maxStreak = Math.max(
      cloudProfile.breathingStreak || 0,
      localState.profilePayload.breathingStreak || 0
    );
    const maxMinutes = Math.max(
      cloudProfile.breathingTotalMinutes || 0,
      localState.profilePayload.breathingTotalMinutes || 0
    );

    if (
      localHasMoreMoods ||
      localHasName ||
      maxStreak > (cloudProfile.breathingStreak || 0) ||
      maxMinutes > (cloudProfile.breathingTotalMinutes || 0)
    ) {
      try {
        await syncProfileToCloud(safeUid, {
          ...cloudProfile,
          userProfile: {
            ...cloudProfile.userProfile,
            name: cloudProfile.userProfile?.name?.trim()
              ? cloudProfile.userProfile.name
              : localState.profilePayload.userProfile?.name || '',
          },
          moodHistory: mergedMoods,
          breathingStreak: maxStreak,
          breathingTotalMinutes: maxMinutes,
        });
      } catch (err: any) {
        warnings.push(err?.message || 'Profile upward merge failed');
      }
    }
  }

  // 2. Push local-only or newer offline-edited chat sessions to cloud (up to 40 most recent, batched)
  try {
    const existingSessionSnap = await getDocs(
      query(collection(db, 'users', safeUid, 'sessions'), where('ownerId', '==', safeUid), firestoreLimit(200))
    );
    const cloudSessionMsgCounts = new Map<string, number>();
    for (const d of existingSessionSnap.docs) {
      const data = d.data() as Record<string, any>;
      const count = Array.isArray(data?.messages) ? data.messages.length : 0;
      cloudSessionMsgCounts.set(d.id, count);
    }

    const sessionsToPush = (localState.sessions || [])
      .slice(0, 40)
      .filter((localSession) => {
        if (!localSession?.messages?.some((m) => m.role === 'user')) return false;
        const safeSessionId = sanitizeDocId(localSession.id, 'session');
        const cloudCount = cloudSessionMsgCounts.get(safeSessionId);
        return cloudCount === undefined || (localSession.messages?.length || 0) > cloudCount;
      });

    await runWithConcurrency(sessionsToPush, 5, async (localSession) => {
      const safeSessionId = sanitizeDocId(localSession.id, 'session');
      try {
        await syncSessionToCloud(safeUid, localSession);
      } catch (err: any) {
        warnings.push(err?.message || `Failed to sync session ${safeSessionId}`);
      }
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, `users/${safeUid}/sessions`);
    } catch (wrapped: any) {
      warnings.push(wrapped?.message || 'Could not list cloud sessions');
    }
  }

  // 3. Push local custom implanted memories not yet in cloud (batched)
  try {
    const existingMemoriesSnap = await getDocs(
      query(collection(db, 'users', safeUid, 'memories'), where('ownerId', '==', safeUid), firestoreLimit(200))
    );
    const cloudMemoryIds = new Set(existingMemoriesSnap.docs.map((d) => d.id));
    const memoriesToPush = (localState.memories || []).filter((localMem) => {
      if (DEFAULT_IMPLANTED_IDS.has(localMem.id)) return false;
      const safeMemId = sanitizeDocId(localMem.id, 'mem');
      return !cloudMemoryIds.has(safeMemId);
    });

    await runWithConcurrency(memoriesToPush, 5, async (localMem) => {
      const safeMemId = sanitizeDocId(localMem.id, 'mem');
      try {
        await syncMemoryToCloud(safeUid, localMem);
      } catch (err: any) {
        warnings.push(err?.message || `Failed to sync memory ${safeMemId}`);
      }
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, `users/${safeUid}/memories`);
    } catch (wrapped: any) {
      warnings.push(wrapped?.message || 'Could not list cloud memories');
    }
  }

  // 4. Push local todos not yet in cloud (batched)
  try {
    const existingTodosSnap = await getDocs(
      query(collection(db, 'users', safeUid, 'todos'), where('ownerId', '==', safeUid), firestoreLimit(200))
    );
    const cloudTodoIds = new Set(existingTodosSnap.docs.map((d) => d.id));
    const todosToPush = (localState.todos || []).filter((localTodo) => {
      const safeTodoId = sanitizeDocId(localTodo.id, 'todo');
      return !cloudTodoIds.has(safeTodoId);
    });

    await runWithConcurrency(todosToPush, 5, async (localTodo) => {
      const safeTodoId = sanitizeDocId(localTodo.id, 'todo');
      try {
        await syncTodoToCloud(safeUid, localTodo);
      } catch (err: any) {
        warnings.push(err?.message || `Failed to sync todo ${safeTodoId}`);
      }
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, `users/${safeUid}/todos`);
    } catch (wrapped: any) {
      warnings.push(wrapped?.message || 'Could not list cloud todos');
    }
  }

  return { warnings };
}

export interface CloudSyncCallbacks {
  onProfileSnapshot: (payload: CloudUserProfilePayload) => void;
  onSessionsSnapshot: (sessions: ChatSession[]) => void;
  onMemoriesSnapshot: (memories: ImplantedMemory[]) => void;
  onTodosSnapshot: (todos: CloudTodoItem[]) => void;
  onError?: (err: Error) => void;
}

export function subscribeToUserCloudData(
  uid: string,
  callbacks: CloudSyncCallbacks
): Unsubscribe {
  const safeUid = sanitizeDocId(uid, 'user');
  const unsubscribers: Unsubscribe[] = [];

  const userPath = `users/${safeUid}`;
  unsubscribers.push(
    onSnapshot(
      doc(db, 'users', safeUid),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data() as Record<string, any>;
        callbacks.onProfileSnapshot({
          userProfile: {
            name: typeof data.name === 'string' ? data.name : '',
            role: typeof data.role === 'string' ? data.role : '',
            pronouns: typeof data.pronouns === 'string' ? data.pronouns : '',
            personalityTraits: Array.isArray(data.personalityTraits) ? data.personalityTraits : [],
            communicationPreference:
              typeof data.communicationPreference === 'string'
                ? data.communicationPreference
                : 'balanced, empathetic, and clear',
            coreInterests: Array.isArray(data.coreInterests) ? data.coreInterests : [],
            customBio: typeof data.customBio === 'string' ? data.customBio : '',
            updatedAt: timestampToIso(data.updatedAt),
          },
          cognitiveMode: sanitizeCognitiveMode(data.cognitiveMode),
          selectedVoiceName:
            typeof data.selectedVoiceName === 'string'
              ? data.selectedVoiceName
              : 'Ursa (Gemini Matured)',
          voiceSpeed: typeof data.voiceSpeed === 'number' ? data.voiceSpeed : 1.03,
          moodHistory: Array.isArray(data.moodHistory) ? data.moodHistory : [],
          breathingStreak: typeof data.breathingStreak === 'number' ? data.breathingStreak : 0,
          breathingTotalMinutes:
            typeof data.breathingTotalMinutes === 'number' ? data.breathingTotalMinutes : 0,
        });
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, userPath);
        } catch (wrapped) {
          callbacks.onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    )
  );

  const sessionsPath = `users/${safeUid}/sessions`;
  unsubscribers.push(
    onSnapshot(
      query(collection(db, 'users', safeUid, 'sessions'), where('ownerId', '==', safeUid), firestoreLimit(200)),
      (snapshot) => {
        const list: ChatSession[] = snapshot.docs.map((d) => {
          const data = d.data() as Record<string, any>;
          return {
            id: typeof data.id === 'string' ? data.id : d.id,
            title: typeof data.title === 'string' ? data.title : 'Conversation',
            createdAt: timestampToIso(data.createdAt, data.clientCreatedAt),
            updatedAt: timestampToIso(data.updatedAt, data.clientUpdatedAt),
            cognitiveMode: sanitizeCognitiveMode(data.cognitiveMode),
            isAiTitled: Boolean(data.isAiTitled),
            isCustomRenamed: Boolean(data.isCustomRenamed),
            messages: hydrateMessagesFromFirestore(data.messages),
          };
        });
        list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        callbacks.onSessionsSnapshot(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, sessionsPath);
        } catch (wrapped) {
          callbacks.onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    )
  );

  const memoriesPath = `users/${safeUid}/memories`;
  unsubscribers.push(
    onSnapshot(
      query(collection(db, 'users', safeUid, 'memories'), where('ownerId', '==', safeUid), firestoreLimit(200)),
      (snapshot) => {
        const list: ImplantedMemory[] = snapshot.docs.map((d) => {
          const data = d.data() as Record<string, any>;
          return {
            id: typeof data.id === 'string' ? data.id : d.id,
            ...(typeof data.messageId === 'string' ? { messageId: data.messageId } : {}),
            text: typeof data.text === 'string' ? data.text : '',
            sourceRole: data.sourceRole === 'model' ? 'model' : 'user',
            createdAt: timestampToIso(data.createdAt, data.clientCreatedAt),
            category:
              data.category === 'fact' ||
              data.category === 'question' ||
              data.category === 'instruction' ||
              data.category === 'wisdom'
                ? data.category
                : 'wisdom',
            tags: Array.isArray(data.tags) ? data.tags : [],
            pinned: Boolean(data.pinned),
          };
        });
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        callbacks.onMemoriesSnapshot(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, memoriesPath);
        } catch (wrapped) {
          callbacks.onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    )
  );

  const todosPath = `users/${safeUid}/todos`;
  unsubscribers.push(
    onSnapshot(
      query(collection(db, 'users', safeUid, 'todos'), where('ownerId', '==', safeUid), firestoreLimit(200)),
      (snapshot) => {
        const list: CloudTodoItem[] = snapshot.docs.map((d) => {
          const data = d.data() as Record<string, any>;
          return {
            id: typeof data.id === 'string' ? data.id : d.id,
            text: typeof data.text === 'string' ? data.text : '',
            completed: Boolean(data.completed),
            createdAt: new Date(timestampToIso(data.createdAt, data.clientCreatedAt)),
          };
        });
        list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        callbacks.onTodosSnapshot(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, todosPath);
        } catch (wrapped) {
          callbacks.onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    )
  );

  return () => {
    unsubscribers.forEach((unsub) => {
      try {
        unsub();
      } catch {}
    });
  };
}
