import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  inMemoryPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Initialize Firestore with the provisioned named database ID and auto-detected long-polling
// so healthy browsers use fast streaming WebChannel while preview iframes or restrictive proxies
// automatically fall back to long-polling without 10-second handshake timeouts.
const configuredDatabaseId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId;

export const db: Firestore = (() => {
  const settings = {
    experimentalAutoDetectLongPolling: true,
    ignoreUndefinedProperties: true,
  };
  try {
    return configuredDatabaseId
      ? initializeFirestore(app, settings, configuredDatabaseId)
      : initializeFirestore(app, settings);
  } catch {
    return configuredDatabaseId
      ? getFirestore(app, configuredDatabaseId)
      : getFirestore(app);
  }
})();

// Initialize Auth with resilient persistence fallback chain and explicit popup/redirect resolver
export const auth: Auth = (() => {
  try {
    return initializeAuth(app, {
      persistence: [
        indexedDBLocalPersistence,
        browserLocalPersistence,
        browserSessionPersistence,
        inMemoryPersistence,
      ],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    return getAuth(app);
  }
})();

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/contacts',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/documents.readonly',
  'https://www.googleapis.com/auth/spreadsheets.readonly',
  'https://www.googleapis.com/auth/presentations.readonly',
  'https://www.googleapis.com/auth/tasks',
  'https://www.googleapis.com/auth/forms.body.readonly',
  'https://www.googleapis.com/auth/forms.responses.readonly',
  'https://www.googleapis.com/auth/meetings.space.readonly',
  'https://www.googleapis.com/auth/meetings.space.created',
  'https://www.googleapis.com/auth/classroom.courses.readonly',
  'https://www.googleapis.com/auth/classroom.coursework.me.readonly',
  'https://www.googleapis.com/auth/classroom.announcements.readonly',
] as const;

// Keep standard Firebase Sign-In clean (profile + email only) so basic login is never blocked
// by Workspace scope prompts. All 16 Workspace scopes are requested explicitly in connectGoogleWorkspace().
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

// STRICT IN-MEMORY TOKEN CACHE ONLY (never persisted to localStorage or sessionStorage)
let cachedWorkspaceAccessToken: string | null = null;
const workspaceTokenListeners = new Set<(token: string | null) => void>();

function notifyWorkspaceTokenListeners() {
  for (const listener of workspaceTokenListeners) {
    try {
      listener(cachedWorkspaceAccessToken);
    } catch {}
  }
}

export function getWorkspaceAccessToken(): string | null {
  return cachedWorkspaceAccessToken;
}

export function setWorkspaceAccessToken(token: string | null): void {
  cachedWorkspaceAccessToken = token && token.trim() ? token.trim() : null;
  notifyWorkspaceTokenListeners();
}

export function clearWorkspaceAccessToken(): void {
  if (cachedWorkspaceAccessToken !== null) {
    cachedWorkspaceAccessToken = null;
    notifyWorkspaceTokenListeners();
  }
}

export function subscribeWorkspaceAccessToken(listener: (token: string | null) => void): () => void {
  workspaceTokenListeners.add(listener);
  return () => {
    workspaceTokenListeners.delete(listener);
  };
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionCheckInFlight: Promise<void> | null = null;
let onlineRetryScheduled = false;

function scheduleOnlineConnectionTest() {
  if (typeof window === 'undefined' || onlineRetryScheduled) return;
  onlineRetryScheduled = true;
  window.addEventListener(
    'online',
    () => {
      onlineRetryScheduled = false;
      void testConnection();
    },
    { once: true }
  );
}

async function verifyFirestoreConfigOverRest(): Promise<'valid' | 'invalid-config' | 'network-unreachable'> {
  if (typeof fetch !== 'function' || !firebaseConfig.projectId || !firebaseConfig.apiKey) {
    return 'invalid-config';
  }
  const dbSegment = encodeURIComponent(configuredDatabaseId || '(default)');
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${dbSegment}/documents/test/connection?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeout = controller ? setTimeout(() => controller.abort(), 3500) : null;
  try {
    const res = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      signal: controller?.signal,
    });
    // 200 (readable) or 403 (security rules active) confirm the project, databaseId, and API key are valid
    if (res.status === 200 || res.status === 403) {
      return 'valid';
    }
    if (res.status === 400 || res.status === 401 || res.status === 404) {
      return 'invalid-config';
    }
    return 'network-unreachable';
  } catch {
    return 'network-unreachable';
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

async function testConnection(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    scheduleOnlineConnectionTest();
    return;
  }
  if (connectionCheckInFlight) {
    return connectionCheckInFlight;
  }

  const run = (async () => {
    const restState = await verifyFirestoreConfigOverRest();
    if (restState === 'network-unreachable') {
      scheduleOnlineConnectionTest();
      return;
    }
    if (restState === 'invalid-config') {
      console.error('Please check your Firebase configuration.');
      return;
    }
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
      const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
      if (msg.includes('permission-denied') || msg.includes('missing or insufficient permissions')) {
        // Expected when unauthenticated against default-deny /test/connection rules
        return;
      }
      if (msg.includes('offline') || msg.includes('unavailable') || msg.includes('10 seconds')) {
        scheduleOnlineConnectionTest();
      }
    }
  })().finally(() => {
    connectionCheckInFlight = null;
  });

  connectionCheckInFlight = run;
  return run;
}

if (typeof window !== 'undefined') {
  void testConnection();
}

let activePopupPromise: Promise<User> | null = null;
let activePopupAttemptId: number | null = null;
let activePopupStartedAt = 0;
let latestPopupAttemptId = 0;
const cancelledPopupAttemptIds = new Set<number>();
let hasWarmedUpResolver = false;

let activeRedirectResultPromise: Promise<User | null> | null = null;

export function isRunningInIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

export function getStandaloneSignInUrl(): string {
  if (typeof window === 'undefined') return '/?cloud_signin=1';
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('reload');
    url.searchParams.set('cloud_signin', '1');
    return url.toString();
  } catch {
    return '/?cloud_signin=1';
  }
}

export function warmUpGoogleAuth(): void {
  if (hasWarmedUpResolver || typeof window === 'undefined') return;
  hasWarmedUpResolver = true;
  try {
    const resolver = (auth as any)?._popupRedirectResolver;
    if (resolver && typeof resolver._initialize === 'function') {
      resolver._initialize(auth).catch(() => {
        hasWarmedUpResolver = false;
      });
    }
  } catch {
    hasWarmedUpResolver = false;
  }
}

export function cancelGooglePopupAttempt(): void {
  if (activePopupAttemptId !== null) {
    cancelledPopupAttemptIds.add(activePopupAttemptId);
  }
  activePopupPromise = null;
  activePopupAttemptId = null;
  activePopupStartedAt = 0;
}

export interface FormattedFirebaseAuthError {
  code: string;
  message: string;
  isCancelled: boolean;
  shouldSuggestNewTab: boolean;
}

export function formatFirebaseAuthError(
  err: unknown,
  inIframe: boolean = isRunningInIframe()
): FormattedFirebaseAuthError {
  const rawCode = String((err as any)?.code || '').trim();
  const rawMessage = String((err as any)?.message || err || '').trim();
  const combined = `${rawCode} ${rawMessage}`.toLowerCase();

  if (combined.includes('ui-cancelled')) {
    return {
      code: 'auth/ui-cancelled',
      isCancelled: true,
      shouldSuggestNewTab: false,
      message: 'Sign-in cancelled.',
    };
  }

  if (combined.includes('cancelled-popup-request')) {
    return {
      code: 'auth/cancelled-popup-request',
      isCancelled: true,
      shouldSuggestNewTab: inIframe,
      message: inIframe
        ? 'Google Sign-In inside the preview frame was interrupted. Click "Open in New Tab to Sign In" below.'
        : 'Previous sign-in window was closed or replaced. Tap Google Sign-In once to sign in.',
    };
  }

  if (combined.includes('popup-closed-by-user')) {
    return {
      code: 'auth/popup-closed-by-user',
      isCancelled: true,
      shouldSuggestNewTab: inIframe,
      message: inIframe
        ? 'Sign-in popup closed before finishing inside the preview frame. Use "Open in New Tab to Sign In" below.'
        : 'Google sign-in popup was closed before completing.',
    };
  }

  if (combined.includes('popup-blocked')) {
    return {
      code: 'auth/popup-blocked',
      isCancelled: false,
      shouldSuggestNewTab: inIframe,
      message: inIframe
        ? 'The preview frame blocked the sign-in popup. Click "Open in New Tab to Sign In" below.'
        : 'Your browser blocked the Google Sign-In popup. Allow popups for this site and tap Google Sign-In again.',
    };
  }

  if (combined.includes('unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return {
      code: 'auth/unauthorized-domain',
      isCancelled: false,
      shouldSuggestNewTab: false,
      message: `This domain (${host}) is not authorized for Google Sign-In in Firebase Authentication.`,
    };
  }

  if (
    combined.includes('operation-not-supported-in-this-environment') ||
    combined.includes('web-storage-unsupported')
  ) {
    return {
      code: rawCode || 'auth/operation-not-supported-in-this-environment',
      isCancelled: false,
      shouldSuggestNewTab: true,
      message:
        'Browser storage is restricted inside this embedded frame. Click "Open in New Tab to Sign In" below.',
    };
  }

  if (combined.includes('network-request-failed')) {
    return {
      code: 'auth/network-request-failed',
      isCancelled: false,
      shouldSuggestNewTab: false,
      message: 'Network error while connecting to Google Sign-In. Please check your connection and try again.',
    };
  }

  const cleanedMessage = rawMessage
    .replace(/^Firebase:\s*Error\s*\(auth\/[^)]+\)\.?\s*/i, '')
    .trim();

  return {
    code: rawCode || 'auth/unknown',
    isCancelled: false,
    shouldSuggestNewTab: inIframe,
    message: cleanedMessage || 'Google sign-in could not be completed. Please try again.',
  };
}

export async function signInWithGooglePopup(): Promise<User> {
  // Prevent accidental rapid double-taps from cancelling the just-opened popup
  if (activePopupPromise && Date.now() - activePopupStartedAt < 1800) {
    return activePopupPromise;
  }

  // If a prior popup attempt was still lingering (e.g. closing poll window), mark it superseded
  // so its auth/cancelled-popup-request rejection is ignored cleanly.
  if (activePopupAttemptId !== null) {
    cancelledPopupAttemptIds.add(activePopupAttemptId);
  }

  const attemptId = ++latestPopupAttemptId;
  activePopupAttemptId = attemptId;
  activePopupStartedAt = Date.now();

  const popupPromise = signInWithPopup(auth, googleProvider)
    .then((result) => {
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setWorkspaceAccessToken(credential.accessToken);
      }
      return result.user;
    })
    .catch((err) => {
      if (cancelledPopupAttemptIds.has(attemptId)) {
        const uiCancelled = new Error('Sign-in cancelled');
        (uiCancelled as any).code = 'auth/ui-cancelled';
        throw uiCancelled;
      }
      throw err;
    })
    .finally(() => {
      cancelledPopupAttemptIds.delete(attemptId);
      if (activePopupAttemptId === attemptId) {
        activePopupAttemptId = null;
        activePopupPromise = null;
        activePopupStartedAt = 0;
      }
    });

  activePopupPromise = popupPromise;
  return popupPromise;
}

export async function connectGoogleWorkspace(): Promise<{ user: User; accessToken: string }> {
  const workspaceProvider = new GoogleAuthProvider();
  for (const scope of WORKSPACE_SCOPES) {
    workspaceProvider.addScope(scope);
  }
  workspaceProvider.setCustomParameters({
    prompt: 'consent select_account',
  });
  const result = await signInWithPopup(auth, workspaceProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error('Google sign-in completed, but no Workspace permission token was returned. Please grant access to Google Workspace when prompted.');
  }
  setWorkspaceAccessToken(credential.accessToken);
  return { user: result.user, accessToken: credential.accessToken };
}

export async function signInWithGoogleRedirect(): Promise<void> {
  await signInWithRedirect(auth, googleProvider);
}

export async function consumeGoogleRedirectResult(): Promise<User | null> {
  if (!activeRedirectResultPromise) {
    activeRedirectResultPromise = getRedirectResult(auth)
      .then((result) => {
        if (result) {
          const credential = GoogleAuthProvider.credentialFromResult(result);
          if (credential?.accessToken) {
            setWorkspaceAccessToken(credential.accessToken);
          }
        }
        return result?.user ?? null;
      })
      .catch(() => null);
  }
  return activeRedirectResultPromise;
}

export async function signOutCloudSync(): Promise<void> {
  cancelGooglePopupAttempt();
  clearWorkspaceAccessToken();
  await signOut(auth);
}

export { firebaseConfig };
