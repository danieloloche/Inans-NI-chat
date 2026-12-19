import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Radio, 
  Users, 
  ShieldCheck, 
  Activity, 
  MessageSquare, 
  Mic, 
  Smartphone, 
  Monitor, 
  Tablet, 
  Clock, 
  Send, 
  Sparkles, 
  RefreshCw, 
  X, 
  Check, 
  KeyRound,
  Lock,
  Zap, 
  Brain,
  Volume2,
  AlertTriangle,
  ShieldAlert,
  Copy,
  ExternalLink,
  Trash2,
  CheckCircle2,
  TrendingUp,
  Bug,
  Code2
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  CartesianGrid 
} from 'recharts';
import { Socket } from 'socket.io-client';

export type ServerHealthStatus = 'Operational' | 'Degraded' | 'Under Load' | 'Critical';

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

interface ClientErrorLog {
  id: string;
  timestamp: string;
  message: string;
  stack?: string;
  url?: string;
  userAgent?: string;
}

interface TrafficHistoryPoint {
  time: string;
  timestamp: number;
  activeUsers: number;
  apiRequests: number;
}

interface ServerHealth {
  status: ServerHealthStatus;
  statusDetails?: string;
  safeModeActive: boolean;
  rateLimitActive: boolean;
  heapUsedMB: number;
  heapTotalMB: number;
  rssMB: number;
  heapPercent: number;
  geminiTotalCalls: number;
  geminiErrorCalls: number;
  geminiAvgLatencyMs: number;
  clientErrors: ClientErrorLog[];
}

interface CreatorOverseerModalProps {
  isOpen: boolean;
  onClose: () => void;
  socket: Socket | null;
  currentUserEmail?: string;
}

export function CreatorOverseerModal({ isOpen, onClose, socket, currentUserEmail }: CreatorOverseerModalProps) {
  const [passkeyInput, setPasskeyInput] = useState('');
  const [confirmPasskeyInput, setConfirmPasskeyInput] = useState('');
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [isConfigured, setIsConfigured] = useState<boolean | null>(null);
  const [isEnvManaged, setIsEnvManaged] = useState(false);
  const [isAuthSubmitting, setIsAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [activities, setActivities] = useState<ActivityEvent[]>([]);
  const [clientErrors, setClientErrors] = useState<ClientErrorLog[]>([]);
  const [trafficHistory, setTrafficHistory] = useState<TrafficHistoryPoint[]>([]);
  const [healthStatus, setHealthStatus] = useState<ServerHealthStatus>('Operational');
  const [healthDetails, setHealthDetails] = useState<string>('Sign in to inspect live health');
  const [health, setHealth] = useState<ServerHealth | null>(null);
  const [serverUptime, setServerUptime] = useState<number>(0);
  const [totalOnline, setTotalOnline] = useState(0);
  const [broadcastText, setBroadcastText] = useState('');
  const [broadcastStatus, setBroadcastStatus] = useState('');
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);
  const [expandedErrorId, setExpandedErrorId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'vitals' | 'traffic' | 'errors' | 'sessions' | 'feed' | 'broadcast' | 'links'>('vitals');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isActionPending, setIsActionPending] = useState(false);

  const isAuthenticated = Boolean(adminToken);

  const devUrl = 'https://ais-dev-odtagbkp4urdwciduxlxz6-220588806559.europe-west1.run.app/?admin=true';
  const sharedUrl = 'https://ais-pre-odtagbkp4urdwciduxlxz6-220588806559.europe-west1.run.app/?admin=true';

  const authHeaders = (token: string): Record<string, string> => ({
    Authorization: `Bearer ${token}`,
  });

  const handleSessionExpired = (message = 'Session expired. Please sign in again.') => {
    setAdminToken(null);
    setAuthError(message);
    setHealthDetails('Sign in to inspect live health');
  };

  // Clear any legacy locally saved PIN on mount and inspect server setup status when opened
  useEffect(() => {
    try {
      localStorage.removeItem('inans_creator_pin');
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/admin/status');
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) {
          setIsConfigured(Boolean(data.configured));
          setIsEnvManaged(Boolean(data.envManaged));
        }
      } catch {
        if (!cancelled) setIsConfigured(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // Dedicated Server Health Polling Endpoint (authenticated)
  const pollServerHealth = async (token: string) => {
    try {
      const res = await fetch('/api/admin/health', { headers: authHeaders(token) });
      if (res.status === 401) {
        handleSessionExpired();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data.status) {
          setHealthStatus(data.status);
          if (data.details) setHealthDetails(data.details);
        }
      }
    } catch {
      // In case of network glitch
    }
  };

  const fetchTelemetryREST = async (token: string) => {
    try {
      setIsRefreshing(true);
      const res = await fetch('/api/admin/telemetry', { headers: authHeaders(token) });
      if (res.ok) {
        const data = await res.json();
        setSessions(data.sessions || []);
        setActivities(data.recentActivities || []);
        setTotalOnline(data.activeUsersCount || 0);
        setServerUptime(data.serverUptime || 0);
        if (data.trafficHistory && Array.isArray(data.trafficHistory)) {
          setTrafficHistory(data.trafficHistory);
        }
        if (data.serverHealthStatus) {
          setHealthStatus(data.serverHealthStatus);
        }
        if (data.health) {
          setHealth(data.health);
          if (data.health.status) setHealthStatus(data.health.status);
          if (data.health.statusDetails) setHealthDetails(data.health.statusDetails);
          if (data.health.clientErrors) {
            setClientErrors(data.health.clientErrors);
          }
        }
        setAuthError('');
      } else if (res.status === 401) {
        handleSessionExpired();
      }
    } catch (e) {
      console.warn("Telemetry fetch error:", e);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleLogin = async () => {
    const trimmed = passkeyInput.trim();
    if (!trimmed) {
      setAuthError('Please enter your creator passkey.');
      return;
    }
    setIsAuthSubmitting(true);
    setAuthError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passkey: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.token === 'string') {
        setAdminToken(data.token);
        setPasskeyInput('');
        setConfirmPasskeyInput('');
        setIsConfigured(true);
      } else {
        setAuthError(data.error || 'Incorrect creator passkey.');
        if (res.status === 403) setIsConfigured(false);
      }
    } catch {
      setAuthError('Could not reach the server. Please try again.');
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleSetupPasskey = async () => {
    const trimmed = passkeyInput.trim();
    if (trimmed.length < 6) {
      setAuthError('Choose a passkey with at least 6 characters.');
      return;
    }
    if (trimmed !== confirmPasskeyInput.trim()) {
      setAuthError('Passkeys do not match.');
      return;
    }
    setIsAuthSubmitting(true);
    setAuthError('');
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passkey: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.token === 'string') {
        setAdminToken(data.token);
        setPasskeyInput('');
        setConfirmPasskeyInput('');
        setIsConfigured(true);
      } else {
        setAuthError(data.error || 'Unable to save passkey.');
        if (res.status === 409) setIsConfigured(true);
      }
    } catch {
      setAuthError('Could not reach the server. Please try again.');
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleLockConsole = async () => {
    const token = adminToken;
    setAdminToken(null);
    setAuthError('');
    setHealthDetails('Sign in to inspect live health');
    if (socket) {
      socket.emit('admin_leave');
    }
    if (token) {
      try {
        await fetch('/api/admin/logout', { method: 'POST', headers: authHeaders(token) });
      } catch {
        // Ignore network errors on logout
      }
    }
  };

  // Subscribe to live telemetry and poll only while open and authenticated
  useEffect(() => {
    if (!isOpen || !adminToken) return;

    pollServerHealth(adminToken);
    fetchTelemetryREST(adminToken);

    const onAuthorized = (data: { sessions: UserSession[]; activities: ActivityEvent[]; totalOnline: number }) => {
      setSessions(data.sessions || []);
      setActivities(data.activities || []);
      setTotalOnline(data.totalOnline || 0);
      setAuthError('');
    };

    const onActivity = (event: ActivityEvent) => {
      setActivities((prev) => [event, ...prev.slice(0, 99)]);
    };

    const onSessionsUpdate = (updatedSessions: UserSession[]) => {
      setSessions(updatedSessions);
      setTotalOnline(updatedSessions.length);
    };

    const onClientError = (errLog: ClientErrorLog) => {
      setClientErrors((prev) => [errLog, ...prev.slice(0, 49)]);
    };

    const onTrafficPoint = (point: TrafficHistoryPoint) => {
      setTrafficHistory((prev) => [...prev.slice(-24), point]);
    };

    const onAdminError = (err: string) => {
      handleSessionExpired(err || 'Session expired. Please sign in again.');
    };

    if (socket) {
      socket.on('admin_authorized', onAuthorized);
      socket.on('admin_activity', onActivity);
      socket.on('admin_sessions_update', onSessionsUpdate);
      socket.on('admin_client_error', onClientError);
      socket.on('admin_traffic_point', onTrafficPoint);
      socket.on('admin_error', onAdminError);
      socket.emit('admin_join', { token: adminToken });
    }

    const healthInterval = setInterval(() => pollServerHealth(adminToken), 5000);
    const telemetryInterval = setInterval(() => fetchTelemetryREST(adminToken), 8000);

    return () => {
      clearInterval(healthInterval);
      clearInterval(telemetryInterval);
      if (socket) {
        socket.off('admin_authorized', onAuthorized);
        socket.off('admin_activity', onActivity);
        socket.off('admin_sessions_update', onSessionsUpdate);
        socket.off('admin_client_error', onClientError);
        socket.off('admin_traffic_point', onTrafficPoint);
        socket.off('admin_error', onAdminError);
      }
    };
  }, [isOpen, socket, adminToken]);

  // Emergency Crash Prevention Actions
  const handlePurgeMemory = async () => {
    if (!adminToken) return;
    setIsActionPending(true);
    try {
      const res = await fetch('/api/admin/emergency/purge-memory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders(adminToken) },
        body: JSON.stringify({})
      });
      if (res.status === 401) {
        handleSessionExpired();
      } else if (res.ok) {
        const data = await res.json();
        setActionNotice(`🧹 ${data.message} Heap now: ${data.heapUsedMB}MB`);
        fetchTelemetryREST(adminToken);
        pollServerHealth(adminToken);
      } else {
        setActionNotice('Failed to purge memory.');
      }
    } catch {
      setActionNotice('Network error while purging memory.');
    } finally {
      setIsActionPending(false);
      setTimeout(() => setActionNotice(null), 4000);
    }
  };

  const handleToggleSafeMode = async () => {
    if (!adminToken) return;
    setIsActionPending(true);
    try {
      const res = await fetch('/api/admin/emergency/toggle-safe-mode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders(adminToken) },
        body: JSON.stringify({})
      });
      if (res.status === 401) {
        handleSessionExpired();
      } else if (res.ok) {
        const data = await res.json();
        setActionNotice(`🛡️ AI Safe Mode is now ${data.safeModeActive ? 'ACTIVE (Lightweight Fallback)' : 'OFF (Full Reasoning)'}`);
        fetchTelemetryREST(adminToken);
        pollServerHealth(adminToken);
      }
    } catch {
      setActionNotice('Error toggling Safe Mode');
    } finally {
      setIsActionPending(false);
      setTimeout(() => setActionNotice(null), 4000);
    }
  };

  const handleToggleRateLimit = async () => {
    if (!adminToken) return;
    setIsActionPending(true);
    try {
      const res = await fetch('/api/admin/emergency/toggle-rate-limit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders(adminToken) },
        body: JSON.stringify({})
      });
      if (res.status === 401) {
        handleSessionExpired();
      } else if (res.ok) {
        const data = await res.json();
        setActionNotice(`⚡ Connection Flood Shield is now ${data.rateLimitActive ? 'ACTIVE' : 'OFF'}`);
        fetchTelemetryREST(adminToken);
        pollServerHealth(adminToken);
      }
    } catch {
      setActionNotice('Error toggling Flood Shield');
    } finally {
      setIsActionPending(false);
      setTimeout(() => setActionNotice(null), 4000);
    }
  };

  const handlePruneSockets = async () => {
    if (!adminToken) return;
    setIsActionPending(true);
    try {
      const res = await fetch('/api/admin/emergency/prune-sockets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders(adminToken) },
        body: JSON.stringify({})
      });
      if (res.status === 401) {
        handleSessionExpired();
      } else if (res.ok) {
        const data = await res.json();
        setActionNotice(`🔄 Pruned ${data.prunedCount} idle zombie socket(s).`);
        fetchTelemetryREST(adminToken);
        pollServerHealth(adminToken);
      }
    } catch {
      setActionNotice('Error pruning sockets');
    } finally {
      setIsActionPending(false);
      setTimeout(() => setActionNotice(null), 4000);
    }
  };

  const handleTriggerTestError = async () => {
    try {
      await fetch('/api/client-error', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: 'Simulated client diagnostic error for admin verification',
          url: window.location.href,
          userAgent: navigator.userAgent,
          stack: 'Error: Simulated client diagnostic error\n    at handleTriggerTestError'
        })
      });
      setActionNotice('✓ Sent simulated test error report to Error Feed');
      if (adminToken) fetchTelemetryREST(adminToken);
      setTimeout(() => setActionNotice(null), 3000);
    } catch {
      // fallback
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastText.trim() || !adminToken) return;

    try {
      setBroadcastStatus('Sending...');
      const res = await fetch('/api/admin/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders(adminToken) },
        body: JSON.stringify({ message: broadcastText.trim() })
      });
      if (res.status === 401) {
        handleSessionExpired();
      } else if (res.ok) {
        setBroadcastStatus('Broadcast sent to all active screens!');
        setBroadcastText('');
        setTimeout(() => setBroadcastStatus(''), 3500);
      } else {
        const err = await res.json().catch(() => ({}));
        setBroadcastStatus(err.error || 'Failed to broadcast');
      }
    } catch {
      setBroadcastStatus('Network error');
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    try {
      navigator.clipboard.writeText(text);
      setCopiedIndex(id);
      setTimeout(() => setCopiedIndex(null), 2500);
    } catch {
      // fallback
    }
  };

  const formatUptime = (sec: number) => {
    if (!sec || sec < 60) return `${sec || 0}s`;
    const m = Math.floor(sec / 60);
    if (m < 60) return `${m}m ${sec % 60}s`;
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m`;
  };

  const getDeviceIcon = (deviceStr: string = '') => {
    if (deviceStr.includes('Mobile') || /iphone|android/i.test(deviceStr)) return <Smartphone className="w-4 h-4 text-orange-500" />;
    if (deviceStr.includes('Tablet') || /ipad/i.test(deviceStr)) return <Tablet className="w-4 h-4 text-purple-500" />;
    return <Monitor className="w-4 h-4 text-blue-500" />;
  };

  const formatRelativeTime = (isoString: string) => {
    try {
      const diff = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
      if (diff < 10) return 'just now';
      if (diff < 60) return `${diff}s ago`;
      if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
      return `${Math.floor(diff / 3600)}h ago`;
    } catch {
      return 'recently';
    }
  };

  const formatExactTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return '';
    }
  };

  const parseUserAgentBadge = (ua: string = '') => {
    if (/iPhone/i.test(ua)) return 'iPhone (iOS)';
    if (/iPad/i.test(ua)) return 'iPad (iPadOS)';
    if (/Android/i.test(ua)) return 'Android Device';
    if (/Macintosh/i.test(ua)) return 'macOS Safari/Chrome';
    if (/Windows/i.test(ua)) return 'Windows Desktop';
    if (/Linux/i.test(ua)) return 'Linux';
    return 'Web Client';
  };

  // Color-coded badge styles for Server Health Indicator
  const getHealthBadgeConfig = (status: ServerHealthStatus) => {
    switch (status) {
      case 'Operational':
        return {
          containerClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
          dotClass: 'bg-emerald-400',
          label: 'Operational',
          icon: <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
        };
      case 'Under Load':
        return {
          containerClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
          dotClass: 'bg-amber-400',
          label: 'Under Load',
          icon: <Zap className="w-3 h-3 text-amber-300 animate-pulse" />
        };
      case 'Degraded':
        return {
          containerClass: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
          dotClass: 'bg-orange-400',
          label: 'Degraded',
          icon: <AlertTriangle className="w-3 h-3 text-orange-400" />
        };
      case 'Critical':
        return {
          containerClass: 'bg-red-500/25 text-red-300 border-red-500/50 animate-pulse',
          dotClass: 'bg-red-500',
          label: 'Critical',
          icon: <ShieldAlert className="w-3 h-3 text-red-400" />
        };
      default:
        return {
          containerClass: 'bg-stone-500/20 text-stone-300 border-stone-500/30',
          dotClass: 'bg-stone-400',
          label: 'Checking...',
          icon: <RefreshCw className="w-3 h-3 animate-spin" />
        };
    }
  };

  const healthConfig = getHealthBadgeConfig(healthStatus);
  const last10Errors = clientErrors.slice(0, 10);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-stone-950/80 backdrop-blur-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="w-full max-w-4xl bg-white dark:bg-stone-900 rounded-3xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col max-h-[94vh]"
          >
            {/* TOP HEADER WITH PROMINENT SERVER HEALTH INDICATOR */}
            <div className="px-5 sm:px-6 py-4 bg-stone-900 text-white flex items-center justify-between border-b border-stone-800">
              <div className="flex items-center gap-3">
                <div className="relative flex items-center justify-center w-10 h-10 rounded-2xl bg-orange-500/20 border border-orange-500/30 text-orange-400 shrink-0">
                  <Radio className="w-5 h-5 animate-pulse" />
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full ring-2 ring-stone-900 animate-ping" />
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full ring-2 ring-stone-900" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-sm sm:text-base tracking-tight">inans Overseer</h3>
                    
                    {/* SERVER HEALTH INDICATOR BADGE (Polled in Real Time) */}
                    <div 
                      title={`Server Health: ${healthStatus} — ${healthDetails}`}
                      className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold tracking-wide border shadow-xs transition-all ${healthConfig.containerClass}`}
                    >
                      <span className="relative flex items-center justify-center w-2 h-2">
                        <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${healthConfig.dotClass}`} />
                        <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${healthConfig.dotClass}`} />
                      </span>
                      <span>Server Health: {healthConfig.label}</span>
                    </div>

                    <span className="px-2 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wider bg-orange-500/20 text-orange-300 border border-orange-500/40">
                      Creator Console
                    </span>
                  </div>

                  <p className="text-xs text-stone-400 flex items-center gap-2 mt-0.5 flex-wrap">
                    <span>{isAuthenticated ? `Online: ${totalOnline} | Uptime: ${formatUptime(serverUptime)}` : 'Creator authentication required'}</span>
                    <span className="text-stone-500">•</span>
                    <span className="text-stone-400 font-medium">{healthDetails}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={handleLockConsole}
                    title="Lock Console"
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-stone-300 hover:text-white bg-stone-800 hover:bg-stone-700 border border-stone-700 transition-colors cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5 text-orange-400" />
                    <span className="hidden sm:inline">Lock</span>
                  </button>
                )}
                <button
                  onClick={onClose}
                  className="p-2 rounded-full text-stone-400 hover:text-white hover:bg-stone-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Notification Toast */}
            {actionNotice && (
              <div className="px-4 py-2 bg-orange-500 text-white text-xs font-semibold flex items-center justify-between">
                <span>{actionNotice}</span>
                <button onClick={() => setActionNotice(null)} className="p-0.5 text-white/80 hover:text-white cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Passkey Login Gate */}
            {!isAuthenticated ? (
              <div className="p-8 text-center space-y-6">
                <div className="w-16 h-16 mx-auto rounded-3xl bg-orange-50 dark:bg-stone-800 flex items-center justify-center text-orange-500 border border-orange-200 dark:border-stone-700 shadow-inner">
                  <KeyRound className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-lg font-bold text-stone-800 dark:text-stone-100">
                    {isConfigured === false ? 'Create Creator Passkey' : 'Enter Creator Passkey'}
                  </h4>
                  <p className="text-xs text-stone-500 dark:text-stone-400 max-w-sm mx-auto">
                    {isConfigured === false
                      ? 'Set a private passkey (at least 6 characters) to protect live traffic charts, error logs, and crash-prevention controls. For permanent storage across restarts, set ADMIN_PIN in app secrets.'
                      : 'Only the creator (inansdaniel) can monitor real-time traffic charts, inspect captured error logs, and take immediate crash-prevention action.'}
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (isConfigured === false) {
                      handleSetupPasskey();
                    } else {
                      handleLogin();
                    }
                  }}
                  className="max-w-xs mx-auto space-y-3"
                >
                  <input
                    type="password"
                    autoComplete={isConfigured === false ? 'new-password' : 'current-password'}
                    value={passkeyInput}
                    onChange={(e) => setPasskeyInput(e.target.value)}
                    placeholder={isConfigured === false ? 'Create a passkey (min 6 chars)' : 'Enter creator passkey'}
                    className="w-full px-4 py-3 rounded-2xl border border-stone-200 dark:border-stone-700 dark:bg-stone-800 text-center font-mono text-base focus:outline-none focus:ring-2 focus:ring-orange-400 tracking-widest text-stone-800 dark:text-stone-100"
                  />

                  {isConfigured === false && (
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={confirmPasskeyInput}
                      onChange={(e) => setConfirmPasskeyInput(e.target.value)}
                      placeholder="Confirm passkey"
                      className="w-full px-4 py-3 rounded-2xl border border-stone-200 dark:border-stone-700 dark:bg-stone-800 text-center font-mono text-base focus:outline-none focus:ring-2 focus:ring-orange-400 tracking-widest text-stone-800 dark:text-stone-100"
                    />
                  )}

                  {authError && (
                    <p className="text-xs text-red-500 font-medium">{authError}</p>
                  )}

                  <button
                    type="submit"
                    disabled={isAuthSubmitting || isConfigured === null}
                    className="w-full py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-semibold text-sm shadow-lg shadow-orange-500/30 transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>
                      {isAuthSubmitting
                        ? 'Verifying...'
                        : isConfigured === false
                        ? 'Save Passkey & Unlock'
                        : 'Unlock Overseer Console'}
                    </span>
                  </button>
                </form>
              </div>
            ) : (
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Navigation Tabs */}
                <div className="px-4 sm:px-6 py-2.5 bg-stone-50 dark:bg-stone-800/60 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between overflow-x-auto no-scrollbar gap-2">
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => setActiveTab('vitals')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'vitals'
                          ? 'bg-orange-500 text-white shadow-xs'
                          : 'text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-700'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>Crash Shield & Vitals</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('traffic')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'traffic'
                          ? 'bg-orange-500 text-white shadow-xs'
                          : 'text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-700'
                      }`}
                    >
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Traffic Chart</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('errors')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'errors'
                          ? 'bg-orange-500 text-white shadow-xs'
                          : 'text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-700'
                      }`}
                    >
                      <Bug className="w-3.5 h-3.5 text-red-500" />
                      <span>Error Feed ({last10Errors.length})</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('sessions')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'sessions'
                          ? 'bg-orange-500 text-white shadow-xs'
                          : 'text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-700'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Users ({sessions.length})</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('feed')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'feed'
                          ? 'bg-orange-500 text-white shadow-xs'
                          : 'text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-700'
                      }`}
                    >
                      <Activity className="w-3.5 h-3.5" />
                      <span>Live Stream</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('broadcast')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'broadcast'
                          ? 'bg-orange-500 text-white shadow-xs'
                          : 'text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-700'
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Broadcast</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('links')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'links'
                          ? 'bg-orange-500 text-white shadow-xs'
                          : 'text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-700'
                      }`}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Links</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => {
                        if (!adminToken) return;
                        pollServerHealth(adminToken);
                        fetchTelemetryREST(adminToken);
                      }}
                      disabled={isRefreshing}
                      title="Sync live telemetry"
                      className="flex items-center gap-1 text-[11px] font-sans font-medium text-stone-600 dark:text-stone-300 hover:text-orange-600 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 px-2 py-1 rounded-lg transition-all active:scale-95 cursor-pointer"
                    >
                      <RefreshCw className={`w-3 h-3 text-orange-500 ${isRefreshing ? 'animate-spin' : ''}`} />
                      <span className="hidden sm:inline">Sync</span>
                    </button>
                  </div>
                </div>

                {/* Tab Content Body */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">

                  {/* TAB 1: CRASH SHIELD & SERVER VITALS */}
                  {activeTab === 'vitals' && (
                    <div className="space-y-4">
                      {/* Live System Vitals Banner */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div className="p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800 space-y-1 shadow-2xs">
                          <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider block">Server Health</span>
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${healthConfig.dotClass}`} />
                            <span className="text-base font-bold font-sans text-stone-800 dark:text-stone-100">{healthConfig.label}</span>
                          </div>
                          <span className="text-[10px] text-stone-500 dark:text-stone-400 truncate block">
                            {healthDetails}
                          </span>
                        </div>

                        <div className="p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800 space-y-1 shadow-2xs">
                          <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider block">Heap Used</span>
                          <div className="flex items-baseline gap-1">
                            <span className="text-xl font-bold font-mono text-stone-800 dark:text-stone-100">{health?.heapUsedMB || 0}</span>
                            <span className="text-xs text-stone-400 font-medium">/ {health?.heapTotalMB || 0} MB</span>
                          </div>
                          <div className="w-full bg-stone-100 dark:bg-stone-700 h-1.5 rounded-full overflow-hidden">
                            <div 
                              className={`h-full transition-all duration-500 ${
                                (health?.heapPercent || 0) > 85 ? 'bg-red-500' : (health?.heapPercent || 0) > 70 ? 'bg-amber-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.min(health?.heapPercent || 15, 100)}%` }}
                            />
                          </div>
                        </div>

                        <div className="p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800 space-y-1 shadow-2xs">
                          <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider block">AI API Latency</span>
                          <div className="flex items-baseline gap-1">
                            <span className="text-xl font-bold font-mono text-orange-600 dark:text-orange-400">
                              {health?.geminiAvgLatencyMs ? `${(health.geminiAvgLatencyMs / 1000).toFixed(1)}` : '1.2'}
                            </span>
                            <span className="text-xs text-stone-400 font-medium">sec avg</span>
                          </div>
                          <span className="text-[10px] text-stone-400">
                            {health?.geminiErrorCalls || 0} err / {health?.geminiTotalCalls || 0} calls
                          </span>
                        </div>

                        <div className="p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800 space-y-1 shadow-2xs">
                          <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider block">Active Devices</span>
                          <div className="flex items-baseline gap-1">
                            <span className="text-xl font-bold font-mono text-stone-800 dark:text-stone-100">{totalOnline}</span>
                            <span className="text-xs text-stone-400 font-medium">online</span>
                          </div>
                          <span className="text-[10px] text-emerald-500 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Event Loop Nominal
                          </span>
                        </div>
                      </div>

                      {/* QUICK TRAFFIC PREVIEW (Jumps to Traffic Tab) */}
                      <div className="p-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-800/40 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-emerald-500" />
                            <h4 className="font-bold text-xs text-stone-800 dark:text-stone-100">
                              Real-Time Traffic Pulse (Active Users & API Volume)
                            </h4>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTab('traffic')}
                            className="text-[11px] font-semibold text-orange-600 hover:text-orange-700 flex items-center gap-1 cursor-pointer"
                          >
                            <span>Open Full Line Chart</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        </div>

                        {/* Embedded Mini Line Chart */}
                        <div className="w-full h-40 bg-white dark:bg-stone-900 rounded-xl p-2 border border-stone-200/80 dark:border-stone-800">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={trafficHistory} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#525252" strokeOpacity={0.15} />
                              <XAxis dataKey="time" stroke="#a8a29e" fontSize={10} tickLine={false} />
                              <YAxis stroke="#a8a29e" fontSize={10} tickLine={false} allowDecimals={false} />
                              <Tooltip 
                                contentStyle={{ 
                                  backgroundColor: '#1c1917', 
                                  borderRadius: '0.75rem', 
                                  borderColor: '#44403c', 
                                  color: '#fff', 
                                  fontSize: '11px' 
                                }} 
                              />
                              <Line 
                                type="monotone" 
                                dataKey="activeUsers" 
                                name="Active Users" 
                                stroke="#10b981" 
                                strokeWidth={2.5} 
                                dot={{ r: 2 }} 
                                activeDot={{ r: 5 }} 
                              />
                              <Line 
                                type="monotone" 
                                dataKey="apiRequests" 
                                name="API Requests" 
                                stroke="#f97316" 
                                strokeWidth={2} 
                                dot={{ r: 2 }} 
                                activeDot={{ r: 5 }} 
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* IMMEDIATE CRASH PREVENTATIVE ACTION CONTROLS */}
                      <div className="p-4 rounded-2xl bg-gradient-to-r from-orange-50/80 via-amber-50/60 to-stone-50 border border-orange-200 dark:from-stone-800 dark:to-stone-850 dark:border-stone-700 space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100 flex items-center gap-2">
                            <ShieldAlert className="w-4 h-4 text-orange-600" />
                            <span>Immediate Crash Prevention Action Center</span>
                          </h4>
                          <span className="text-[11px] text-stone-500">1-click intervention</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {/* 1. Purge RAM */}
                          <button
                            type="button"
                            onClick={handlePurgeMemory}
                            disabled={isActionPending}
                            className="p-3 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 hover:border-orange-400 hover:shadow-xs transition-all text-left flex items-start gap-3 active:scale-98 cursor-pointer"
                          >
                            <div className="w-8 h-8 rounded-lg bg-orange-100 dark:bg-stone-700 text-orange-600 flex items-center justify-center shrink-0">
                              <Trash2 className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-xs text-stone-800 dark:text-stone-100">
                                🧹 Purge RAM & Buffer Cache
                              </div>
                              <p className="text-[11px] text-stone-500 leading-tight mt-0.5">
                                Flushes server activity logs, garbage collection buffers, and temporary memory to stop OOM crashes.
                              </p>
                            </div>
                          </button>

                          {/* 2. AI Safe Mode Toggle */}
                          <button
                            type="button"
                            onClick={handleToggleSafeMode}
                            disabled={isActionPending}
                            className={`p-3 rounded-xl border transition-all text-left flex items-start gap-3 active:scale-98 cursor-pointer ${
                              health?.safeModeActive
                                ? 'bg-amber-50 border-amber-300 dark:bg-amber-950/40 dark:border-amber-700'
                                : 'bg-white dark:bg-stone-800 border-stone-200 dark:border-stone-700 hover:border-amber-400'
                            }`}
                          >
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              health?.safeModeActive ? 'bg-amber-500 text-white' : 'bg-stone-100 dark:bg-stone-700 text-stone-600'
                            }`}>
                              <ShieldCheck className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-xs text-stone-800 dark:text-stone-100 flex items-center justify-between">
                                <span>🛡️ AI Quota Safe Mode</span>
                                <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                                  health?.safeModeActive ? 'bg-amber-200 text-amber-900' : 'bg-stone-100 text-stone-500'
                                }`}>
                                  {health?.safeModeActive ? 'ACTIVE' : 'OFF'}
                                </span>
                              </div>
                              <p className="text-[11px] text-stone-500 leading-tight mt-0.5">
                                Automatically routes requests through lightweight quota-saving pipelines to prevent 429 quota burnout.
                              </p>
                            </div>
                          </button>

                          {/* 3. Connection Flood Shield */}
                          <button
                            type="button"
                            onClick={handleToggleRateLimit}
                            disabled={isActionPending}
                            className={`p-3 rounded-xl border transition-all text-left flex items-start gap-3 active:scale-98 cursor-pointer ${
                              health?.rateLimitActive
                                ? 'bg-red-50 border-red-300 dark:bg-red-950/40 dark:border-red-700'
                                : 'bg-white dark:bg-stone-800 border-stone-200 dark:border-stone-700 hover:border-red-400'
                            }`}
                          >
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              health?.rateLimitActive ? 'bg-red-500 text-white' : 'bg-stone-100 dark:bg-stone-700 text-stone-600'
                            }`}>
                              <Zap className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-xs text-stone-800 dark:text-stone-100 flex items-center justify-between">
                                <span>⚡ Rate Limit & Flood Shield</span>
                                <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                                  health?.rateLimitActive ? 'bg-red-200 text-red-900' : 'bg-stone-100 text-stone-500'
                                }`}>
                                  {health?.rateLimitActive ? 'ACTIVE' : 'OFF'}
                                </span>
                              </div>
                              <p className="text-[11px] text-stone-500 leading-tight mt-0.5">
                                Instantly throttles rapid socket requests and prevents bot or DDoS spikes from crashing the app.
                              </p>
                            </div>
                          </button>

                          {/* 4. Prune Stale Zombie Sockets */}
                          <button
                            type="button"
                            onClick={handlePruneSockets}
                            disabled={isActionPending}
                            className="p-3 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 hover:border-blue-400 hover:shadow-xs transition-all text-left flex items-start gap-3 active:scale-98 cursor-pointer"
                          >
                            <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-stone-700 text-blue-600 flex items-center justify-center shrink-0">
                              <RefreshCw className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-xs text-stone-800 dark:text-stone-100">
                                🔄 Prune Stale Sockets
                              </div>
                              <p className="text-[11px] text-stone-500 leading-tight mt-0.5">
                                Disconnects dead or inactive sockets (&gt;45m) to release file descriptors and server memory.
                              </p>
                            </div>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: RECHARTS TRAFFIC MONITOR (ACTIVE USERS & API REQUEST VOLUME) */}
                  {activeTab === 'traffic' && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-2xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 space-y-3">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div>
                            <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100 flex items-center gap-2">
                              <TrendingUp className="w-4 h-4 text-emerald-500" />
                              <span>Live Traffic Patterns & API Volume</span>
                            </h4>
                            <p className="text-xs text-stone-500 dark:text-stone-400">
                              Real-time streaming line chart tracking concurrent connected users and request density to prevent crashes.
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 rounded-xl border border-emerald-200 dark:border-emerald-800">
                              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                              Live Updating (6s window)
                            </span>
                          </div>
                        </div>

                        {/* Recharts Line Chart */}
                        <div className="w-full h-72 bg-stone-50/70 dark:bg-stone-900/60 rounded-2xl p-3 border border-stone-200/80 dark:border-stone-700/60">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={trafficHistory} margin={{ top: 10, right: 15, left: -20, bottom: 5 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#78716c" strokeOpacity={0.2} />
                              <XAxis 
                                dataKey="time" 
                                stroke="#a8a29e" 
                                fontSize={11} 
                                tickLine={false} 
                              />
                              <YAxis 
                                stroke="#a8a29e" 
                                fontSize={11} 
                                tickLine={false} 
                                allowDecimals={false} 
                              />
                              <Tooltip 
                                contentStyle={{ 
                                  backgroundColor: '#1c1917', 
                                  borderRadius: '0.75rem', 
                                  borderColor: '#44403c', 
                                  color: '#fff', 
                                  fontSize: '12px',
                                  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.4)'
                                }} 
                              />
                              <Legend 
                                wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} 
                              />
                              <Line 
                                type="monotone" 
                                dataKey="activeUsers" 
                                name="Active Users" 
                                stroke="#10b981" 
                                strokeWidth={3} 
                                dot={{ r: 3, fill: '#10b981' }} 
                                activeDot={{ r: 6 }} 
                              />
                              <Line 
                                type="monotone" 
                                dataKey="apiRequests" 
                                name="API Requests (per 6s)" 
                                stroke="#f97316" 
                                strokeWidth={2.5} 
                                strokeDasharray="4 2" 
                                dot={{ r: 2.5, fill: '#f97316' }} 
                                activeDot={{ r: 5 }} 
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>

                        {/* Traffic Insight Metrics */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                          <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-850 border border-stone-200 dark:border-stone-700">
                            <span className="text-[10px] text-stone-400 font-bold uppercase block">Current Active Sessions</span>
                            <span className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                              {totalOnline} <span className="text-xs font-normal text-stone-400">connected</span>
                            </span>
                          </div>
                          <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-850 border border-stone-200 dark:border-stone-700">
                            <span className="text-[10px] text-stone-400 font-bold uppercase block">Peak Requests Window</span>
                            <span className="text-xl font-bold font-mono text-orange-600 dark:text-orange-400">
                              {Math.max(...trafficHistory.map(p => p.apiRequests), 0)} <span className="text-xs font-normal text-stone-400">req/window</span>
                            </span>
                          </div>
                          <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-850 border border-stone-200 dark:border-stone-700">
                            <span className="text-[10px] text-stone-400 font-bold uppercase block">Concurrency Status</span>
                            <span className="text-xl font-bold font-sans text-stone-800 dark:text-stone-100 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-emerald-500" />
                              <span>{totalOnline > 10 ? 'High' : 'Normal'}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: ERROR FEED (LAST 10 CLIENT-SIDE ERRORS WITH USER AGENT & TIMESTAMPS) */}
                  {activeTab === 'errors' && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-2xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 space-y-2">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div>
                            <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100 flex items-center gap-2">
                              <Bug className="w-4 h-4 text-red-500" />
                              <span>Captured Client-Side Error Feed</span>
                            </h4>
                            <p className="text-xs text-stone-500 dark:text-stone-400">
                              Showing the last {last10Errors.length} client exceptions captured by the global error handler with timestamps and user agents.
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handleTriggerTestError}
                              className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-200 transition-colors cursor-pointer"
                            >
                              + Trigger Test Error
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setClientErrors([]);
                                setActionNotice('✓ Cleared client error reports view');
                                setTimeout(() => setActionNotice(null), 2500);
                              }}
                              className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
                            >
                              Clear Feed
                            </button>
                          </div>
                        </div>
                      </div>

                      {last10Errors.length === 0 ? (
                        <div className="py-16 text-center text-stone-400 dark:text-stone-500 space-y-2">
                          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                          <h5 className="font-bold text-sm text-stone-700 dark:text-stone-300">Clean Health Slate!</h5>
                          <p className="text-xs max-w-sm mx-auto">
                            No unhandled client errors recorded. All user devices and browser instances are executing without runtime crashes.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {last10Errors.map((errLog, index) => {
                            const isExpanded = expandedErrorId === errLog.id;
                            const deviceBadge = parseUserAgentBadge(errLog.userAgent);

                            return (
                              <div
                                key={errLog.id || index}
                                className="p-4 rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50/40 dark:bg-red-950/20 space-y-2.5 transition-all hover:border-red-300"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-start gap-2.5 min-w-0">
                                    <div className="p-2 rounded-xl bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400 shrink-0 mt-0.5">
                                      <AlertTriangle className="w-4 h-4" />
                                    </div>
                                    <div className="min-w-0">
                                      <h5 className="font-bold text-xs text-red-900 dark:text-red-300 break-words">
                                        {errLog.message}
                                      </h5>
                                      <div className="flex items-center gap-2 text-[11px] text-stone-500 dark:text-stone-400 mt-1 flex-wrap">
                                        <span className="font-mono bg-stone-100 dark:bg-stone-800 px-2 py-0.5 rounded text-[10px]">
                                          #{index + 1}
                                        </span>
                                        <span className="flex items-center gap-1 font-mono text-[10px] text-stone-500">
                                          <Clock className="w-3 h-3" />
                                          {formatExactTime(errLog.timestamp)} ({formatRelativeTime(errLog.timestamp)})
                                        </span>
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-stone-200/80 dark:bg-stone-750 text-stone-700 dark:text-stone-300">
                                          {deviceBadge}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => copyToClipboard(
                                      `Error: ${errLog.message}\nTime: ${errLog.timestamp}\nUser-Agent: ${errLog.userAgent || 'N/A'}\nURL: ${errLog.url || 'N/A'}\nStack:\n${errLog.stack || 'No stack'}`,
                                      errLog.id
                                    )}
                                    className="p-1.5 rounded-lg bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 hover:border-orange-400 text-stone-600 dark:text-stone-300 text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                                    title="Copy full error report for debugging"
                                  >
                                    {copiedIndex === errLog.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                    <span>{copiedIndex === errLog.id ? 'Copied!' : 'Copy'}</span>
                                  </button>
                                </div>

                                {/* URL Origin */}
                                {errLog.url && (
                                  <div className="text-[11px] text-stone-600 dark:text-stone-400 font-mono bg-white/70 dark:bg-stone-900/60 p-2 rounded-xl border border-stone-200/50 dark:border-stone-800 truncate">
                                    <span className="text-stone-400">URL: </span>{errLog.url}
                                  </div>
                                )}

                                {/* User Agent String (Explicit Requirement) */}
                                <div className="text-[10px] text-stone-500 dark:text-stone-400 font-mono bg-white/60 dark:bg-stone-900/40 p-2 rounded-xl border border-stone-200/40 dark:border-stone-800 break-all">
                                  <span className="text-stone-400 font-bold block mb-0.5">User-Agent:</span>
                                  {errLog.userAgent || 'Mozilla/5.0 (Standard Web Environment)'}
                                </div>

                                {/* Stack Trace Section */}
                                {errLog.stack && (
                                  <div>
                                    <button
                                      type="button"
                                      onClick={() => setExpandedErrorId(isExpanded ? null : errLog.id)}
                                      className="text-[11px] font-semibold text-orange-600 hover:text-orange-700 flex items-center gap-1 cursor-pointer"
                                    >
                                      <Code2 className="w-3 h-3" />
                                      <span>{isExpanded ? 'Hide Stack Trace' : 'View Full Stack Trace'}</span>
                                    </button>

                                    {isExpanded && (
                                      <pre className="mt-2 p-3 rounded-xl bg-stone-900 text-stone-300 font-mono text-[10px] overflow-x-auto max-h-48 leading-relaxed border border-stone-800 select-all">
                                        {errLog.stack}
                                      </pre>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 4: LIVE USER SESSIONS */}
                  {activeTab === 'sessions' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 pb-1">
                        <span>Connected Outside Devices</span>
                        <span>Total Active: <strong>{sessions.length}</strong></span>
                      </div>

                      {sessions.length === 0 ? (
                        <div className="py-12 text-center text-stone-400 dark:text-stone-500 text-xs">
                          No external users currently connected. When someone opens your inans link, they will appear here live!
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {sessions.map((sess, idx) => (
                            <div
                              key={sess.socketId || idx}
                              className="p-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-800/40 space-y-3 hover:border-orange-200 transition-colors"
                            >
                              <div className="flex items-start justify-between">
                                <div className="flex items-center gap-2">
                                  <div className="p-2 rounded-xl bg-white dark:bg-stone-700 shadow-xs border border-stone-200 dark:border-stone-600">
                                    {getDeviceIcon(sess.device)}
                                  </div>
                                  <div>
                                    <h5 className="font-bold text-sm text-stone-800 dark:text-stone-100 flex items-center gap-1.5">
                                      {sess.userName || 'Anonymous Friend'}
                                      {sess.isVoiceActive && (
                                        <span className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-red-100 text-red-700 font-bold animate-pulse">
                                          <Mic className="w-2.5 h-2.5" /> VOICE CALL
                                        </span>
                                      )}
                                    </h5>
                                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                                      {sess.device} • {sess.browser}
                                    </p>
                                  </div>
                                </div>
                                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-100 dark:ring-emerald-950/60" />
                              </div>

                              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-stone-200/60 dark:border-stone-700/60 text-center text-[11px]">
                                <div className="bg-white dark:bg-stone-800/80 p-1.5 rounded-xl border border-stone-200/50 dark:border-stone-700">
                                  <span className="text-stone-400 text-[10px] block">Mood</span>
                                  <span className="font-semibold text-orange-600 dark:text-orange-400 capitalize">
                                    {sess.currentMood || 'calm'}
                                  </span>
                                </div>
                                <div className="bg-white dark:bg-stone-800/80 p-1.5 rounded-xl border border-stone-200/50 dark:border-stone-700">
                                  <span className="text-stone-400 text-[10px] block">Mode</span>
                                  <span className="font-semibold text-purple-600 dark:text-purple-400 truncate block">
                                    {sess.cognitiveMode || 'Soulful'}
                                  </span>
                                </div>
                                <div className="bg-white dark:bg-stone-800/80 p-1.5 rounded-xl border border-stone-200/50 dark:border-stone-700">
                                  <span className="text-stone-400 text-[10px] block">Queries</span>
                                  <span className="font-semibold text-stone-700 dark:text-stone-200">
                                    {sess.messageCount} msg
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center justify-between text-[10px] text-stone-400 pt-1">
                                <span>Joined {formatRelativeTime(sess.joinedAt)}</span>
                                <span>Active {formatRelativeTime(sess.lastActiveAt)}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 5: REAL-TIME ACTIVITY FEED */}
                  {activeTab === 'feed' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-stone-500 pb-1">
                        <span>Real-Time Interaction Feed</span>
                        <span>Showing latest actions</span>
                      </div>

                      {activities.length === 0 ? (
                        <div className="py-12 text-center text-stone-400 text-xs">
                          No activity recorded yet. As people send messages or start calls, updates stream here.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {activities.map((act) => (
                            <div
                              key={act.id}
                              className="p-3 rounded-xl border border-stone-100 dark:border-stone-800 bg-white dark:bg-stone-800 flex items-start gap-3 shadow-2xs hover:border-orange-200 transition-colors"
                            >
                              <div className="p-2 rounded-lg bg-stone-100 dark:bg-stone-700 shrink-0 mt-0.5">
                                {act.type === 'message' && <MessageSquare className="w-3.5 h-3.5 text-blue-500" />}
                                {act.type === 'voice_start' && <Mic className="w-3.5 h-3.5 text-red-500 animate-pulse" />}
                                {act.type === 'voice_end' && <Mic className="w-3.5 h-3.5 text-stone-400" />}
                                {act.type === 'connect' && <Zap className="w-3.5 h-3.5 text-emerald-500" />}
                                {act.type === 'disconnect' && <X className="w-3.5 h-3.5 text-stone-400" />}
                                {act.type === 'mood' && <Sparkles className="w-3.5 h-3.5 text-amber-500" />}
                                {act.type === 'mode' && <Brain className="w-3.5 h-3.5 text-purple-500" />}
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-xs font-semibold text-stone-800 dark:text-stone-100 truncate">
                                    {act.userName} <span className="text-stone-400 font-normal">({act.device})</span>
                                  </p>
                                  <span className="text-[10px] text-stone-400 shrink-0 font-mono">
                                    {formatRelativeTime(act.timestamp)}
                                  </span>
                                </div>
                                <p className="text-xs text-stone-600 dark:text-stone-300 mt-0.5 break-words">
                                  {act.details}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 6: BROADCAST PUSH */}
                  {activeTab === 'broadcast' && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800 space-y-2">
                        <h5 className="font-bold text-sm text-orange-900 dark:text-orange-200 flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-orange-500" />
                          Send Live Push Broadcast
                        </h5>
                        <p className="text-xs text-orange-800 dark:text-orange-300 leading-relaxed">
                          This message will instantly appear as an in-app banner to every user currently connected to inans anywhere in the world.
                        </p>
                      </div>

                      <form onSubmit={handleSendBroadcast} className="space-y-3">
                        <textarea
                          rows={3}
                          value={broadcastText}
                          onChange={(e) => setBroadcastText(e.target.value)}
                          placeholder="Type an announcement or loving note to everyone using inans..."
                          className="w-full p-4 rounded-2xl border border-stone-200 dark:border-stone-700 dark:bg-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 text-stone-800 dark:text-stone-100"
                        />

                        {broadcastStatus && (
                          <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                            {broadcastStatus}
                          </p>
                        )}

                        <button
                          type="submit"
                          disabled={!broadcastText.trim()}
                          className="w-full py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20 transition-all active:scale-95 cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                          <span>Broadcast to All Connected Screens</span>
                        </button>
                      </form>
                    </div>
                  )}

                  {/* TAB 7: DIRECT ADMIN ACCESS LINKS */}
                  {activeTab === 'links' && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 space-y-2">
                        <h5 className="font-bold text-sm text-stone-900 dark:text-stone-100 flex items-center gap-2">
                          <ExternalLink className="w-4 h-4 text-orange-600" />
                          <span>Direct Admin Dashboard Links</span>
                        </h5>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          Bookmark these direct URLs on your phone or computer to open this Admin Overseer anytime with one click:
                        </p>
                      </div>

                      <div className="space-y-3">
                        {/* Dev URL */}
                        <div className="p-3.5 rounded-2xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-stone-800 dark:text-stone-100">Development Server URL</span>
                            <span className="text-[10px] text-orange-600 font-mono font-semibold">Direct Access</span>
                          </div>
                          <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-900 font-mono text-[11px] text-stone-600 dark:text-stone-300 break-all select-all">
                            {devUrl}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => copyToClipboard(devUrl, 'dev')}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold transition-all cursor-pointer"
                            >
                              {copiedIndex === 'dev' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                              <span>{copiedIndex === 'dev' ? 'Copied Link!' : 'Copy Link'}</span>
                            </button>
                            <a
                              href={devUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-semibold hover:bg-stone-200 transition-all cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Open in New Tab</span>
                            </a>
                          </div>
                        </div>

                        {/* Shared / Production URL */}
                        <div className="p-3.5 rounded-2xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-stone-800 dark:text-stone-100">Shared Preview URL</span>
                            <span className="text-[10px] text-emerald-600 font-mono font-semibold">Shared Access</span>
                          </div>
                          <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-900 font-mono text-[11px] text-stone-600 dark:text-stone-300 break-all select-all">
                            {sharedUrl}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => copyToClipboard(sharedUrl, 'shared')}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold transition-all cursor-pointer"
                            >
                              {copiedIndex === 'shared' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                              <span>{copiedIndex === 'shared' ? 'Copied Link!' : 'Copy Link'}</span>
                            </button>
                            <a
                              href={sharedUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-semibold hover:bg-stone-200 transition-all cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Open in New Tab</span>
                            </a>
                          </div>
                        </div>

                        {/* Passkey management note */}
                        <div className="p-3 rounded-xl bg-stone-100 dark:bg-stone-800 text-[11px] text-stone-500 flex items-center justify-between gap-2">
                          <span>Passkey status:</span>
                          <span className="font-semibold text-stone-700 dark:text-stone-300">
                            {isEnvManaged ? 'Managed via ADMIN_PIN secret' : 'Active for this server session (set ADMIN_PIN in secrets to persist)'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                </div>
              </div>
            )}

            {/* Footer */}
            <div className="px-5 sm:px-6 py-3 bg-stone-100 dark:bg-stone-950 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between text-xs text-stone-500">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Creator: <strong>inansdaniel@gmail.com</strong>
              </span>
              <button
                onClick={onClose}
                className="font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
              >
                Close Console
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
