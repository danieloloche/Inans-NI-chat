import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Wrench,
  Globe,
  Terminal,
  FileSearch,
  Mail,
  Zap,
  Plug,
  Monitor,
  Code2,
  Play,
  Plus,
  Trash2,
  Upload,
  AlertCircle,
  Loader2,
  FolderOpen,
  UserCheck,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import type {
  AutomationRule,
  ComputerUseResult,
  EnabledToolboxMap,
  FileReaderResult,
  FileSearchResult,
  FunctionCallingToolMeta,
  FunctionCallLogEntry,
  PluginIntegration,
  PluginInvocationResult,
  PythonExecutionResult,
  ToolboxToolId,
  UserProfile,
  WebBrowserResult,
  WorkspaceCalendarEventItem,
  WorkspaceContactItem,
  WorkspaceFileEntry,
  WorkspaceGmailItem,
  WorkspacePendingConfirmation,
} from '../types';
import { clearWorkspaceAccessToken, connectGoogleWorkspace } from '../firebase';
import { GoogleSignInButton } from './GoogleSignInButton';

export type ToolboxTabId =
  | 'functions'
  | 'web_python'
  | 'files_context'
  | 'workspace'
  | 'automations_plugins'
  | 'computer_use';

interface InansToolboxModalProps {
  isOpen: boolean;
  initialTab?: ToolboxTabId;
  onClose: () => void;
  enabledToolbox: EnabledToolboxMap;
  onChangeEnabledToolbox: (next: EnabledToolboxMap) => void;
  workspaceFiles: WorkspaceFileEntry[];
  onUpsertWorkspaceFile: (entry: WorkspaceFileEntry) => void;
  onDeleteWorkspaceFile: (fileId: string) => void;
  automations: AutomationRule[];
  onSaveAutomations: (next: AutomationRule[]) => void;
  onRunAutomationNow: (rule: AutomationRule) => void;
  plugins: PluginIntegration[];
  onSavePlugins: (next: PluginIntegration[]) => void;
  functionCallLogs: FunctionCallLogEntry[];
  workspaceToken: string | null;
  onRequestWorkspaceConfirm: (confirmation: WorkspacePendingConfirmation) => void;
  userProfile?: UserProfile;
  memoryCount?: number;
  onNavigateAppPanel: (panel: string) => void;
}

const FALLBACK_CATALOG: FunctionCallingToolMeta[] = [
  { id: 'web_search', functionName: 'search_live_web', displayName: 'Web Search', category: 'web', description: 'Live global search grounding for current events and facts.', enabled: true },
  { id: 'web_browser', functionName: 'browse_webpage', displayName: 'Web Browser', category: 'web', description: 'SSRF-safe live webpage reader extracting text, headings, and links.', enabled: true },
  { id: 'image_search', functionName: 'retrieve_real_photo', displayName: 'Image Search', category: 'media', description: 'Retrieves real-world photographs from Wikimedia / Wikipedia.', enabled: true },
  { id: 'image_generation', functionName: 'generate_raster_image', displayName: 'Image Generation', category: 'media', description: 'Generates original PNG/JPG artwork and visuals.', enabled: true },
  { id: 'python', functionName: 'python_interpreter', displayName: 'Python 3.11', category: 'compute', description: 'Executes Python 3.11 scripts in an isolated sandboxed subprocess.', enabled: true },
  { id: 'file_search', functionName: 'search_workspace_files', displayName: 'File Search', category: 'files', description: 'Searches uploaded attachments, workspace files, notes, and memories.', enabled: true },
  { id: 'file_reader', functionName: 'read_workspace_file', displayName: 'File Reader', category: 'files', description: 'Reads line slices and CSV/JSON schemas from workspace files.', enabled: true },
  { id: 'personal_context', functionName: 'manage_personal_context', displayName: 'Personal Context', category: 'files', description: 'Reads or updates profile preferences and saved memories.', enabled: true },
  { id: 'gmail', functionName: 'gmail_workspace', displayName: 'Gmail Integration', category: 'workspace', description: 'Reads/searches Gmail live; prepares user-confirmed emails.', enabled: true, requiresAuth: true },
  { id: 'google_calendar', functionName: 'google_calendar_workspace', displayName: 'Google Calendar', category: 'workspace', description: 'Lists/searches events; prepares user-confirmed creations.', enabled: true, requiresAuth: true },
  { id: 'google_contacts', functionName: 'google_contacts_workspace', displayName: 'Google Contacts', category: 'workspace', description: 'Searches contacts; prepares user-confirmed additions.', enabled: true, requiresAuth: true },
  { id: 'automations', functionName: 'manage_automations', displayName: 'Automations', category: 'automation', description: 'Creates, lists, toggles, and triggers scheduled workflows.', enabled: true },
  { id: 'plugins', functionName: 'plugin_integration', displayName: 'Plugin Integrations', category: 'automation', description: 'Invokes or registers external REST/webhook JSON plugins.', enabled: true },
  { id: 'computer_use', functionName: 'computer_use_action', displayName: 'Computer Use', category: 'automation', description: 'Inspects webpage controls, opens Inans panels, and builds workflows.', enabled: true },
  { id: 'function_calling', functionName: 'inspect_function_calling', displayName: 'Function Calling', category: 'compute', description: 'Inspects active Gemini declarations and toolbox call logs.', enabled: true },
];

export const InansToolboxModal: React.FC<InansToolboxModalProps> = ({
  isOpen,
  initialTab = 'functions',
  onClose,
  enabledToolbox,
  onChangeEnabledToolbox,
  workspaceFiles,
  onUpsertWorkspaceFile,
  onDeleteWorkspaceFile,
  automations,
  onSaveAutomations,
  onRunAutomationNow,
  plugins,
  onSavePlugins,
  functionCallLogs,
  workspaceToken,
  onRequestWorkspaceConfirm,
  userProfile,
  memoryCount = 0,
  onNavigateAppPanel,
}) => {
  const [activeTab, setActiveTab] = useState<ToolboxTabId>(initialTab);
  const [catalog, setCatalog] = useState<FunctionCallingToolMeta[]>(FALLBACK_CATALOG);

  // Web Browser state
  const [browseUrl, setBrowseUrl] = useState('https://en.wikipedia.org/wiki/Python_(programming_language)');
  const [browsing, setBrowsing] = useState(false);
  const [browseResult, setBrowseResult] = useState<WebBrowserResult | null>(null);
  const [browseError, setBrowseError] = useState<string | null>(null);

  // Python Sandbox state
  const [pythonCode, setPythonCode] = useState(
    'import math, statistics\ndata = [14, 18, 21, 25, 29, 34]\nprint("Count:", len(data))\nprint("Mean:", round(statistics.mean(data), 2))\nprint("Sqrt(2):", round(math.sqrt(2), 6))'
  );
  const [pythonRunning, setPythonRunning] = useState(false);
  const [pythonResult, setPythonResult] = useState<PythonExecutionResult | null>(null);

  // Files & Context state
  const [fileSearchQuery, setFileSearchQuery] = useState('');
  const [fileSearchResult, setFileSearchResult] = useState<FileSearchResult | null>(null);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [fileStartLine, setFileStartLine] = useState(1);
  const [fileEndLine, setFileEndLine] = useState(80);
  const [fileReaderResult, setFileReaderResult] = useState<FileReaderResult | null>(null);
  const [newNoteName, setNewNoteName] = useState('');
  const [newNoteContent, setNewNoteContent] = useState('');

  // Google Workspace state
  const [wsConnecting, setWsConnecting] = useState(false);
  const [wsError, setWsError] = useState<string | null>(null);
  const [wsSubTab, setWsSubTab] = useState<'gmail' | 'calendar' | 'contacts'>('gmail');
  const [gmailQuery, setGmailQuery] = useState('');
  const [gmailLoading, setGmailLoading] = useState(false);
  const [gmailMessages, setGmailMessages] = useState<WorkspaceGmailItem[]>([]);
  const [composeTo, setComposeTo] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');

  const [calQuery, setCalQuery] = useState('');
  const [calLoading, setCalLoading] = useState(false);
  const [calEvents, setCalEvents] = useState<WorkspaceCalendarEventItem[]>([]);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventStart, setNewEventStart] = useState('');
  const [newEventEnd, setNewEventEnd] = useState('');
  const [newEventLocation, setNewEventLocation] = useState('');

  const [contactsQuery, setContactsQuery] = useState('');
  const [contactsLoading, setContactsLoading] = useState(false);
  const [contactsList, setContactsList] = useState<WorkspaceContactItem[]>([]);
  const [newContactFirst, setNewContactFirst] = useState('');
  const [newContactLast, setNewContactLast] = useState('');
  const [newContactEmail, setNewContactEmail] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');

  // Automations form state
  const [autoName, setAutoName] = useState('');
  const [autoTrigger, setAutoTrigger] = useState<'interval' | 'daily_time' | 'manual'>('interval');
  const [autoIntervalMin, setAutoIntervalMin] = useState(60);
  const [autoDailyTime, setAutoDailyTime] = useState('09:00');
  const [autoActionType, setAutoActionType] = useState<'chat_prompt' | 'reminder' | 'webhook'>('reminder');
  const [autoPayload, setAutoPayload] = useState('');

  // Plugins form & test state
  const [plugName, setPlugName] = useState('');
  const [plugMethod, setPlugMethod] = useState<'GET' | 'POST'>('GET');
  const [plugUrl, setPlugUrl] = useState('');
  const [plugDesc, setPlugDesc] = useState('');
  const [pluginParamsText, setPluginParamsText] = useState('{"lat": "37.7749", "lon": "-122.4194", "query": "Artificial_intelligence"}');
  const [pluginTestingId, setPluginTestingId] = useState<string | null>(null);
  const [pluginTestResult, setPluginTestResult] = useState<PluginInvocationResult | null>(null);

  // Computer Use state
  const [cuUrl, setCuUrl] = useState('https://news.ycombinator.com');
  const [cuGoal, setCuGoal] = useState('Inspect top links and headings cleanly');
  const [cuLoading, setCuLoading] = useState(false);
  const [cuResult, setCuResult] = useState<ComputerUseResult | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      fetch('/api/toolbox/catalog')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (Array.isArray(data?.tools) && data.tools.length > 0) {
            setCatalog(data.tools);
          }
        })
        .catch(() => {});
    }
  }, [isOpen, initialTab]);

  const activeDeclarationCount = useMemo(
    () => catalog.filter((t) => enabledToolbox[t.id] !== false).length,
    [catalog, enabledToolbox]
  );

  if (!isOpen) return null;

  const toggleTool = (id: ToolboxToolId) => {
    onChangeEnabledToolbox({
      ...enabledToolbox,
      [id]: enabledToolbox[id] === false,
    });
  };

  const handleBrowse = async () => {
    if (!browseUrl.trim()) return;
    setBrowsing(true);
    setBrowseError(null);
    try {
      const res = await fetch('/api/tools/web-browse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: browseUrl.trim() }),
      });
      const data = await res.json();
      if (data.error) setBrowseError(data.error);
      setBrowseResult(data);
    } catch (err: any) {
      setBrowseError(err?.message || 'Browse request failed');
    } finally {
      setBrowsing(false);
    }
  };

  const handleRunPython = async () => {
    if (!pythonCode.trim()) return;
    setPythonRunning(true);
    try {
      const res = await fetch('/api/tools/python-execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: pythonCode, description: 'Toolbox Python 3.11 Sandbox' }),
      });
      const data = await res.json();
      setPythonResult(data);
    } catch (err: any) {
      setPythonResult({
        code: pythonCode,
        stdout: '',
        stderr: err?.message || 'Failed to invoke Python runtime',
        executionTimeMs: 0,
        success: false,
        error: err?.message || 'Request failed',
      });
    } finally {
      setPythonRunning(false);
    }
  };

  const handleUploadFiles = async (filesList: FileList | null) => {
    if (!filesList) return;
    for (const file of Array.from(filesList)) {
      try {
        const text = await file.text();
        onUpsertWorkspaceFile({
          id: `wsfile-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          type: file.type || 'text/plain',
          size: file.size,
          source: 'toolbox',
          content: text.slice(0, 60000),
          updatedAt: new Date().toISOString(),
        });
      } catch {}
    }
  };

  const handleSaveNewNote = () => {
    const cleanName = newNoteName.trim() || `note-${Date.now()}.md`;
    if (!newNoteContent.trim()) return;
    onUpsertWorkspaceFile({
      id: `wsnote-${Date.now()}`,
      name: cleanName,
      type: 'text/markdown',
      size: newNoteContent.length,
      source: 'toolbox',
      content: newNoteContent,
      updatedAt: new Date().toISOString(),
    });
    setNewNoteName('');
    setNewNoteContent('');
  };

  const handleFileSearch = async () => {
    const res = await fetch('/api/tools/file-search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: fileSearchQuery, files: workspaceFiles, maxResults: 10 }),
    });
    const data = await res.json();
    setFileSearchResult(data);
  };

  const handleFileRead = async (targetName?: string) => {
    const fileToRead = (targetName || selectedFileName).trim();
    if (!fileToRead) return;
    setSelectedFileName(fileToRead);
    const res = await fetch('/api/tools/file-read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileNameOrId: fileToRead,
        files: workspaceFiles,
        startLine: fileStartLine,
        endLine: fileEndLine,
      }),
    });
    const data = await res.json();
    setFileReaderResult(data);
  };

  const handleConnectGoogle = async () => {
    setWsConnecting(true);
    setWsError(null);
    try {
      await connectGoogleWorkspace();
    } catch (err: any) {
      setWsError(err?.message || 'Google sign-in cancelled or blocked by browser.');
    } finally {
      setWsConnecting(false);
    }
  };

  const handleFetchGmail = async () => {
    setGmailLoading(true);
    setWsError(null);
    try {
      const res = await fetch('/api/workspace/gmail', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(workspaceToken ? { Authorization: `Bearer ${workspaceToken}` } : {}),
        },
        body: JSON.stringify({
          action: gmailQuery.trim() ? 'search' : 'list',
          query: gmailQuery.trim() || undefined,
          maxResults: 8,
        }),
      });
      const data = await res.json();
      if (data.error || data.authMessage) {
        if (data.needsAuth) setWsError(data.authMessage || 'Google Workspace sign-in needed.');
        else if (data.error) setWsError(data.error);
      }
      setGmailMessages(Array.isArray(data.messages) ? data.messages : []);
    } catch (err: any) {
      setWsError(err?.message || 'Gmail fetch failed');
    } finally {
      setGmailLoading(false);
    }
  };

  const handleFetchCalendar = async () => {
    setCalLoading(true);
    setWsError(null);
    try {
      const res = await fetch('/api/workspace/calendar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(workspaceToken ? { Authorization: `Bearer ${workspaceToken}` } : {}),
        },
        body: JSON.stringify({
          action: calQuery.trim() ? 'search' : 'list',
          query: calQuery.trim() || undefined,
          maxResults: 10,
        }),
      });
      const data = await res.json();
      if (data.needsAuth) setWsError(data.authMessage || 'Google Workspace sign-in needed.');
      else if (data.error) setWsError(data.error);
      setCalEvents(Array.isArray(data.events) ? data.events : []);
    } catch (err: any) {
      setWsError(err?.message || 'Calendar fetch failed');
    } finally {
      setCalLoading(false);
    }
  };

  const handleFetchContacts = async () => {
    setContactsLoading(true);
    setWsError(null);
    try {
      const res = await fetch('/api/workspace/contacts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(workspaceToken ? { Authorization: `Bearer ${workspaceToken}` } : {}),
        },
        body: JSON.stringify({
          action: contactsQuery.trim() ? 'search' : 'list',
          query: contactsQuery.trim() || undefined,
          maxResults: 15,
        }),
      });
      const data = await res.json();
      if (data.needsAuth) setWsError(data.authMessage || 'Google Workspace sign-in needed.');
      else if (data.error) setWsError(data.error);
      setContactsList(Array.isArray(data.contacts) ? data.contacts : []);
    } catch (err: any) {
      setWsError(err?.message || 'Contacts fetch failed');
    } finally {
      setContactsLoading(false);
    }
  };

  const handleAddAutomation = () => {
    if (!autoName.trim() || !autoPayload.trim()) return;
    const newRule: AutomationRule = {
      id: `auto-${Date.now()}`,
      name: autoName.trim(),
      triggerType: autoTrigger,
      intervalMinutes: autoTrigger === 'interval' ? Math.max(1, autoIntervalMin) : undefined,
      timeOfDay: autoTrigger === 'daily_time' ? autoDailyTime : undefined,
      actionType: autoActionType,
      actionPayload: autoPayload.trim(),
      enabled: true,
      createdAt: new Date().toISOString(),
      runCount: 0,
    };
    onSaveAutomations([newRule, ...automations]);
    setAutoName('');
    setAutoPayload('');
  };

  const handleAddPlugin = () => {
    if (!plugName.trim() || !plugUrl.trim()) return;
    const newPlug: PluginIntegration = {
      id: `plug-${Date.now()}`,
      name: plugName.trim(),
      description: plugDesc.trim() || 'Custom JSON plugin endpoint',
      endpointUrl: plugUrl.trim(),
      method: plugMethod,
      enabled: true,
    };
    onSavePlugins([newPlug, ...plugins]);
    setPlugName('');
    setPlugUrl('');
    setPlugDesc('');
  };

  const handleTestPlugin = async (plugin: PluginIntegration) => {
    setPluginTestingId(plugin.id);
    try {
      let parsedParams: Record<string, string> | undefined;
      try {
        parsedParams = JSON.parse(pluginParamsText);
      } catch {}
      const res = await fetch('/api/tools/plugin-invoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plugin, params: parsedParams }),
      });
      const data = await res.json();
      setPluginTestResult(data);
    } catch (err: any) {
      setPluginTestResult({
        operation: 'invoke',
        pluginName: plugin.name,
        success: false,
        error: err?.message || 'Plugin request failed',
      });
    } finally {
      setPluginTestingId(null);
    }
  };

  const handleComputerUseRun = async (actionType: 'inspect_page' | 'prepare_workflow') => {
    setCuLoading(true);
    try {
      const res = await fetch('/api/tools/computer-use', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionType,
          title: actionType === 'inspect_page' ? 'Live Page Inspection' : 'Guided Workflow Plan',
          targetUrl: cuUrl.trim() || undefined,
          goal: cuGoal.trim() || undefined,
        }),
      });
      const data = await res.json();
      setCuResult(data);
    } catch {}
    setCuLoading(false);
  };

  const tabs: { id: ToolboxTabId; label: string; icon: React.ReactNode }[] = [
    { id: 'functions', label: `Functions (${activeDeclarationCount}/15)`, icon: <Code2 className="w-3.5 h-3.5" /> },
    { id: 'web_python', label: 'Web & Python', icon: <Terminal className="w-3.5 h-3.5" /> },
    { id: 'files_context', label: 'Files & Context', icon: <FileSearch className="w-3.5 h-3.5" /> },
    { id: 'workspace', label: 'Google Workspace', icon: <Mail className="w-3.5 h-3.5" /> },
    { id: 'automations_plugins', label: 'Automations & Plugins', icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'computer_use', label: 'Computer Use', icon: <Monitor className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4 bg-stone-900/65 backdrop-blur-xs">
      <div className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-white border border-stone-200 shadow-2xl overflow-hidden flex flex-col font-sans text-stone-800">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-stone-200 bg-gradient-to-r from-stone-50 via-orange-50/40 to-amber-50/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-xs shrink-0">
              <Wrench className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-stone-900 truncate">
                Inans Unified Toolbox &amp; Function Calling Hub
              </h2>
              <p className="text-[11px] text-stone-500 truncate">
                15 live capabilities • Gemini tool declarations • SSRF-protected web/plugins • Isolated Python 3.11
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
            aria-label="Close Toolbox"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-3 sm:px-4 py-2 bg-stone-50/90 border-b border-stone-200/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-stone-900 text-white shadow-2xs'
                    : 'text-stone-600 hover:bg-stone-200/70'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* TAB 1: FUNCTION CALLING */}
          {activeTab === 'functions' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-2xl bg-orange-50/70 border border-orange-200/80">
                <div>
                  <p className="text-xs font-bold text-orange-950">
                    {activeDeclarationCount} of 15 Gemini Function Declarations Active
                  </p>
                  <p className="text-[11px] text-orange-800/85">
                    Toggle individual tools on or off below. Active tools are dynamically registered into Inans' live function-calling turns.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const allOn = Object.keys(enabledToolbox).reduce((acc, k) => {
                      acc[k as ToolboxToolId] = true;
                      return acc;
                    }, {} as EnabledToolboxMap);
                    onChangeEnabledToolbox(allOn);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-bold cursor-pointer"
                >
                  Enable All 15
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {catalog.map((tool) => {
                  const isOn = enabledToolbox[tool.id] !== false;
                  return (
                    <div
                      key={tool.id}
                      className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                        isOn ? 'bg-white border-stone-200 shadow-2xs' : 'bg-stone-50 border-stone-200/60 opacity-65'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-stone-900">{tool.displayName}</span>
                            {tool.requiresAuth && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-sky-100 text-sky-700">
                                OAuth
                              </span>
                            )}
                          </div>
                          <code className="text-[10px] font-mono text-orange-700 block truncate">
                            {tool.functionName}()
                          </code>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleTool(tool.id)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-colors shrink-0 ${
                            isOn
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-stone-200 text-stone-600 hover:bg-stone-300'
                          }`}
                        >
                          {isOn ? 'ON' : 'OFF'}
                        </button>
                      </div>
                      <p className="text-[11px] text-stone-600 leading-snug">{tool.description}</p>
                    </div>
                  );
                })}
              </div>

              {/* Execution Log */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Recent Function Call Log ({functionCallLogs.length})
                </h3>
                {functionCallLogs.length === 0 ? (
                  <p className="text-xs text-stone-400 italic p-3 rounded-xl bg-stone-50 border border-stone-200/70">
                    No tool calls recorded yet in this session. Ask Inans to browse a site, run Python, search your files, or check Gmail/Calendar!
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-60 overflow-y-auto">
                    {functionCallLogs.slice(0, 15).map((log) => (
                      <div
                        key={log.id}
                        className="px-3 py-2 rounded-xl border border-stone-200/80 bg-stone-50/70 flex items-center justify-between gap-2 text-[11px]"
                      >
                        <div className="min-w-0">
                          <span className="font-mono font-bold text-stone-800">{log.functionName}</span>
                          <span className="text-stone-400 mx-1.5">•</span>
                          <span className="text-stone-600 truncate">{log.queryOrInput}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {typeof log.durationMs === 'number' && (
                            <span className="text-[10px] text-stone-400 font-mono">{log.durationMs}ms</span>
                          )}
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              log.status === 'completed'
                                ? 'bg-emerald-100 text-emerald-700'
                                : log.status === 'failed'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {log.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: WEB BROWSER & PYTHON 3.11 */}
          {activeTab === 'web_python' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Live Web Browser */}
              <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-sky-600" />
                  <h3 className="text-xs font-bold text-stone-900">Live Web Browser (SSRF-Protected)</h3>
                </div>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={browseUrl}
                    onChange={(e) => setBrowseUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="flex-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs focus:outline-none focus:border-sky-400"
                  />
                  <button
                    type="button"
                    onClick={handleBrowse}
                    disabled={browsing}
                    className="px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {browsing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
                    <span>Browse</span>
                  </button>
                </div>
                {browseError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px]">
                    {browseError}
                  </div>
                )}
                {browseResult && !browseResult.error && (
                  <div className="space-y-2 rounded-xl bg-white border border-stone-200 p-3 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-stone-900 truncate">{browseResult.title}</span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                        HTTP {browseResult.statusCode} • {browseResult.wordCount} words
                      </span>
                    </div>
                    {browseResult.headings?.length > 0 && (
                      <div className="text-[10px] text-stone-500">
                        <span className="font-semibold">Headings:</span> {browseResult.headings.slice(0, 4).join(' • ')}
                      </div>
                    )}
                    <p className="text-stone-700 max-h-48 overflow-y-auto whitespace-pre-wrap leading-relaxed bg-stone-50 p-2 rounded-lg">
                      {browseResult.textContent}
                    </p>
                  </div>
                )}
              </div>

              {/* Python 3.11 Sandbox */}
              <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-xs font-bold text-stone-900">Python 3.11 Sandbox</h3>
                  </div>
                  <button
                    type="button"
                    onClick={handleRunPython}
                    disabled={pythonRunning}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {pythonRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                    <span>Run Python</span>
                  </button>
                </div>
                <textarea
                  value={pythonCode}
                  onChange={(e) => setPythonCode(e.target.value)}
                  rows={7}
                  className="w-full rounded-xl border border-stone-300 bg-stone-950 text-emerald-300 font-mono text-[11px] p-3 focus:outline-none focus:border-emerald-500"
                  spellCheck={false}
                />
                {pythonResult && (
                  <div className="rounded-xl bg-stone-950 text-stone-200 border border-stone-800 p-3 text-[11px] font-mono space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] text-stone-400">
                      <span>{pythonResult.pythonVersion || 'Python 3.11'}</span>
                      <span>
                        {pythonResult.success ? 'SUCCESS' : 'ERROR'} • {pythonResult.executionTimeMs}ms
                      </span>
                    </div>
                    {pythonResult.stdout && (
                      <pre className="text-emerald-300 whitespace-pre-wrap max-h-36 overflow-y-auto">
                        {pythonResult.stdout}
                      </pre>
                    )}
                    {(pythonResult.stderr || pythonResult.error) && (
                      <pre className="text-rose-400 whitespace-pre-wrap max-h-32 overflow-y-auto">
                        {pythonResult.stderr || pythonResult.error}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: FILES & PERSONAL CONTEXT */}
          {activeTab === 'files_context' && (
            <div className="space-y-4">
              {/* Personal Context Summary */}
              <div className="p-3.5 rounded-2xl border border-violet-200 bg-violet-50/50 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <UserCheck className="w-4 h-4 text-violet-600 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-bold text-stone-900">
                      Personal Context: {userProfile?.name || 'Friend'}
                      {userProfile?.role ? ` (${userProfile.role})` : ''}
                    </p>
                    <p className="text-[11px] text-stone-600">
                      {memoryCount} memory item(s) • Style: {userProfile?.communicationPreference || 'Natural & thoughtful'}
                      {userProfile?.coreInterests?.length ? ` • Interests: ${userProfile.coreInterests.join(', ')}` : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onNavigateAppPanel('settings');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white border border-violet-200 text-violet-700 text-[11px] font-bold hover:bg-violet-100 cursor-pointer"
                >
                  Edit Profile
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Workspace File Index & Upload */}
                <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FolderOpen className="w-4 h-4 text-amber-600" />
                      <h3 className="text-xs font-bold text-stone-900">Workspace Files ({workspaceFiles.length})</h3>
                    </div>
                    <label className="px-2.5 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>Upload File</span>
                      <input
                        type="file"
                        multiple
                        accept=".txt,.md,.json,.csv,.py,.ts,.tsx,.js,.html,.xml,.yaml,.yml,.log"
                        className="hidden"
                        onChange={(e) => handleUploadFiles(e.target.files)}
                      />
                    </label>
                  </div>

                  {/* Quick Note Creator */}
                  <div className="p-2.5 rounded-xl bg-white border border-stone-200 space-y-2">
                    <input
                      type="text"
                      value={newNoteName}
                      onChange={(e) => setNewNoteName(e.target.value)}
                      placeholder="Filename (e.g. project-notes.md)"
                      className="w-full rounded-lg border border-stone-200 px-2.5 py-1 text-xs"
                    />
                    <textarea
                      value={newNoteContent}
                      onChange={(e) => setNewNoteContent(e.target.value)}
                      rows={2}
                      placeholder="Paste CSV, JSON, code, or notes for Inans to search & read..."
                      className="w-full rounded-lg border border-stone-200 px-2.5 py-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleSaveNewNote}
                      className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Save to Workspace Index
                    </button>
                  </div>

                  {/* Indexed Files List */}
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {workspaceFiles.length === 0 ? (
                      <p className="text-xs text-stone-400 italic">No workspace files indexed yet.</p>
                    ) : (
                      workspaceFiles.map((f) => (
                        <div
                          key={f.id}
                          className="px-2.5 py-2 rounded-xl bg-white border border-stone-200 flex items-center justify-between gap-2 text-[11px]"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-stone-800 truncate">{f.name}</p>
                            <p className="text-[10px] text-stone-400">
                              {f.source} • {Math.max(1, Math.round(f.size / 1024))} KB
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleFileRead(f.name)}
                              className="px-2 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[10px] font-semibold cursor-pointer"
                            >
                              Read
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteWorkspaceFile(f.id)}
                              className="p-1 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              aria-label={`Delete ${f.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* File Search & Line Reader */}
                <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                  <div className="flex items-center gap-2">
                    <FileSearch className="w-4 h-4 text-orange-600" />
                    <h3 className="text-xs font-bold text-stone-900">File Search &amp; Line Reader</h3>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={fileSearchQuery}
                      onChange={(e) => setFileSearchQuery(e.target.value)}
                      placeholder="Search filenames or contents..."
                      className="flex-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleFileSearch}
                      className="px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Search
                    </button>
                  </div>

                  {fileSearchResult && (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      <p className="text-[10px] font-semibold text-stone-500">
                        {fileSearchResult.matches.length} match(es) across {fileSearchResult.totalIndexedFiles} file(s)
                      </p>
                      {fileSearchResult.matches.map((m) => (
                        <div key={m.id} className="p-2 rounded-lg bg-white border border-stone-200 text-[11px] flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-bold text-stone-800 truncate">{m.name}</p>
                            {m.snippets[0] && <p className="text-[10px] text-stone-500 truncate">{m.snippets[0]}</p>}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleFileRead(m.name)}
                            className="px-2 py-1 rounded bg-orange-50 text-orange-700 font-semibold text-[10px] cursor-pointer shrink-0"
                          >
                            Read Lines
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="pt-2 border-t border-stone-200/80 space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <input
                        type="text"
                        value={selectedFileName}
                        onChange={(e) => setSelectedFileName(e.target.value)}
                        placeholder="File name or ID"
                        className="flex-1 min-w-[140px] rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs"
                      />
                      <input
                        type="number"
                        min={1}
                        value={fileStartLine}
                        onChange={(e) => setFileStartLine(Number(e.target.value) || 1)}
                        className="w-16 rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs"
                      />
                      <span className="text-stone-400">to</span>
                      <input
                        type="number"
                        min={1}
                        value={fileEndLine}
                        onChange={(e) => setFileEndLine(Number(e.target.value) || 80)}
                        className="w-16 rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleFileRead()}
                        className="px-2.5 py-1 rounded-lg bg-stone-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        Read
                      </button>
                    </div>
                    {fileReaderResult && (
                      <div className="rounded-xl bg-white border border-stone-200 p-2.5 text-[11px] space-y-1">
                        {fileReaderResult.error ? (
                          <p className="text-rose-600">{fileReaderResult.error}</p>
                        ) : (
                          <>
                            <p className="text-[10px] font-semibold text-stone-500">
                              {fileReaderResult.name} • Lines {fileReaderResult.startLine}–{fileReaderResult.endLine} of {fileReaderResult.totalLines}
                            </p>
                            <pre className="text-[10px] font-mono bg-stone-950 text-stone-100 p-2 rounded-lg max-h-40 overflow-auto whitespace-pre-wrap">
                              {fileReaderResult.content}
                            </pre>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: GOOGLE WORKSPACE (GMAIL, CALENDAR, CONTACTS) */}
          {activeTab === 'workspace' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl border border-stone-200 bg-stone-50 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className={`w-5 h-5 ${workspaceToken ? 'text-emerald-600' : 'text-stone-400'}`} />
                  <div className="text-xs">
                    <p className="font-bold text-stone-900">
                      {workspaceToken ? 'Google Workspace Connected (In-Memory Token Active)' : 'Connect Google Workspace'}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      Tokens stay strictly in browser memory (never persisted) and expire automatically on sign-out. Write actions always ask confirmation.
                    </p>
                  </div>
                </div>
                {workspaceToken ? (
                  <button
                    type="button"
                    onClick={() => clearWorkspaceAccessToken()}
                    className="px-3 py-1.5 rounded-xl border border-stone-300 bg-white hover:bg-rose-50 text-stone-700 hover:text-rose-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Disconnect Token</span>
                  </button>
                ) : (
                  <GoogleSignInButton
                    onClick={handleConnectGoogle}
                    disabled={wsConnecting}
                    label={wsConnecting ? 'Connecting...' : 'Sign in with Google'}
                  />
                )}
              </div>

              {wsError && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{wsError}</span>
                </div>
              )}

              <div className="flex items-center gap-2">
                {(['gmail', 'calendar', 'contacts'] as const).map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setWsSubTab(sub)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize cursor-pointer ${
                      wsSubTab === sub ? 'bg-orange-600 text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    }`}
                  >
                    {sub === 'gmail' ? 'Gmail' : sub === 'calendar' ? 'Google Calendar' : 'Google Contacts'}
                  </button>
                ))}
              </div>

              {wsSubTab === 'gmail' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={gmailQuery}
                        onChange={(e) => setGmailQuery(e.target.value)}
                        placeholder="Search Gmail (e.g. from:alex is:unread)"
                        className="flex-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleFetchGmail}
                        disabled={gmailLoading}
                        className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                      >
                        {gmailLoading ? 'Loading...' : 'Fetch Mail'}
                      </button>
                    </div>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {gmailMessages.length === 0 ? (
                        <p className="text-xs text-stone-400 italic">Click "Fetch Mail" to load live Gmail threads.</p>
                      ) : (
                        gmailMessages.map((m) => (
                          <div key={m.id} className="p-2.5 rounded-xl bg-white border border-stone-200 text-[11px] space-y-0.5">
                            <p className="font-bold text-stone-900 truncate">{m.subject}</p>
                            <p className="text-[10px] text-stone-500 truncate">{m.from} • {m.date}</p>
                            <p className="text-stone-600 line-clamp-2">{m.snippet}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-2.5">
                    <h4 className="text-xs font-bold text-stone-900">Compose Email (Confirmation Required)</h4>
                    <input
                      type="email"
                      value={composeTo}
                      onChange={(e) => setComposeTo(e.target.value)}
                      placeholder="Recipient email"
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={composeSubject}
                      onChange={(e) => setComposeSubject(e.target.value)}
                      placeholder="Subject"
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <textarea
                      rows={4}
                      value={composeBody}
                      onChange={(e) => setComposeBody(e.target.value)}
                      placeholder="Email body..."
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onRequestWorkspaceConfirm({
                          confirmationId: `wconf-${Date.now()}`,
                          service: 'gmail',
                          action: 'send_email',
                          title: `Send Email to ${composeTo || '(recipient)'}`,
                          description: `Subject: ${composeSubject || '(No subject)'}`,
                          status: 'pending',
                          payload: { to: composeTo, subject: composeSubject, body: composeBody },
                        })
                      }
                      className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Review &amp; Confirm Send
                    </button>
                  </div>
                </div>
              )}

              {wsSubTab === 'calendar' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={calQuery}
                        onChange={(e) => setCalQuery(e.target.value)}
                        placeholder="Filter events..."
                        className="flex-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleFetchCalendar}
                        disabled={calLoading}
                        className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
                      >
                        {calLoading ? 'Loading...' : 'List Events'}
                      </button>
                    </div>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {calEvents.length === 0 ? (
                        <p className="text-xs text-stone-400 italic">Click "List Events" to view upcoming schedule.</p>
                      ) : (
                        calEvents.map((ev) => (
                          <div key={ev.id} className="p-2.5 rounded-xl bg-white border border-stone-200 text-[11px] flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-bold text-stone-900 truncate">{ev.summary}</p>
                              <p className="text-[10px] font-mono text-sky-700">{ev.start}</p>
                              {ev.location && <p className="text-[10px] text-stone-500">{ev.location}</p>}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                onRequestWorkspaceConfirm({
                                  confirmationId: `wconf-${Date.now()}`,
                                  service: 'calendar',
                                  action: 'delete_event',
                                  title: `Delete Calendar Event: ${ev.summary}`,
                                  description: `Starts: ${ev.start}`,
                                  status: 'pending',
                                  payload: { eventId: ev.id },
                                })
                              }
                              className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                              title="Confirm delete event"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-2.5">
                    <h4 className="text-xs font-bold text-stone-900">Prepare New Event (Confirmation Required)</h4>
                    <input
                      type="text"
                      value={newEventTitle}
                      onChange={(e) => setNewEventTitle(e.target.value)}
                      placeholder="Event summary"
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="datetime-local"
                        value={newEventStart}
                        onChange={(e) => setNewEventStart(e.target.value)}
                        className="rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="datetime-local"
                        value={newEventEnd}
                        onChange={(e) => setNewEventEnd(e.target.value)}
                        className="rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <input
                      type="text"
                      value={newEventLocation}
                      onChange={(e) => setNewEventLocation(e.target.value)}
                      placeholder="Location (optional)"
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const parsedStart = newEventStart ? new Date(newEventStart) : null;
                        const startMs =
                          parsedStart && !Number.isNaN(parsedStart.getTime())
                            ? parsedStart.getTime()
                            : Date.now() + 3600_000;
                        const parsedEnd = newEventEnd ? new Date(newEventEnd) : null;
                        const endMs =
                          parsedEnd && !Number.isNaN(parsedEnd.getTime()) && parsedEnd.getTime() > startMs
                            ? parsedEnd.getTime()
                            : startMs + 3600_000;
                        const startIso = new Date(startMs).toISOString();
                        const endIso = new Date(endMs).toISOString();
                        onRequestWorkspaceConfirm({
                          confirmationId: `wconf-${Date.now()}`,
                          service: 'calendar',
                          action: 'create_event',
                          title: `Create Event: ${newEventTitle || 'Inans Meeting'}`,
                          description: `${startIso} to ${endIso}`,
                          status: 'pending',
                          payload: {
                            summary: newEventTitle || 'Inans Meeting',
                            startIso,
                            endIso,
                            location: newEventLocation || undefined,
                          },
                        });
                      }}
                      className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Review &amp; Create Event
                    </button>
                  </div>
                </div>
              )}

              {wsSubTab === 'contacts' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={contactsQuery}
                        onChange={(e) => setContactsQuery(e.target.value)}
                        placeholder="Search Google Contacts..."
                        className="flex-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleFetchContacts}
                        disabled={contactsLoading}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        {contactsLoading ? 'Loading...' : 'Fetch Contacts'}
                      </button>
                    </div>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {contactsList.length === 0 ? (
                        <p className="text-xs text-stone-400 italic">Click "Fetch Contacts" to search or list people.</p>
                      ) : (
                        contactsList.map((c, idx) => (
                          <div key={c.resourceName || idx} className="p-2.5 rounded-xl bg-white border border-stone-200 text-[11px]">
                            <p className="font-bold text-stone-900">{c.name}</p>
                            {c.emails.length > 0 && <p className="text-stone-600 font-mono text-[10px]">{c.emails.join(', ')}</p>}
                            {c.phones.length > 0 && <p className="text-stone-500 font-mono text-[10px]">{c.phones.join(', ')}</p>}
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-2.5">
                    <h4 className="text-xs font-bold text-stone-900">Prepare New Contact (Confirmation Required)</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={newContactFirst}
                        onChange={(e) => setNewContactFirst(e.target.value)}
                        placeholder="First name"
                        className="rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        value={newContactLast}
                        onChange={(e) => setNewContactLast(e.target.value)}
                        placeholder="Last name"
                        className="rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                      />
                    </div>
                    <input
                      type="email"
                      value={newContactEmail}
                      onChange={(e) => setNewContactEmail(e.target.value)}
                      placeholder="Email address"
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      type="tel"
                      value={newContactPhone}
                      onChange={(e) => setNewContactPhone(e.target.value)}
                      placeholder="Phone number"
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onRequestWorkspaceConfirm({
                          confirmationId: `wconf-${Date.now()}`,
                          service: 'contacts',
                          action: 'create_contact',
                          title: `Add Contact: ${[newContactFirst, newContactLast].filter(Boolean).join(' ') || 'New Contact'}`,
                          description: [newContactEmail, newContactPhone].filter(Boolean).join(' • ') || 'Google Contact',
                          status: 'pending',
                          payload: {
                            givenName: newContactFirst,
                            familyName: newContactLast || undefined,
                            email: newContactEmail || undefined,
                            phone: newContactPhone || undefined,
                          },
                        })
                      }
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Review &amp; Add Contact
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: AUTOMATIONS & PLUGINS */}
          {activeTab === 'automations_plugins' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Automations */}
              <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-600" />
                  <h3 className="text-xs font-bold text-stone-900">Automations Scheduler ({automations.length})</h3>
                </div>

                <div className="p-3 rounded-xl bg-white border border-stone-200 space-y-2 text-xs">
                  <input
                    type="text"
                    value={autoName}
                    onChange={(e) => setAutoName(e.target.value)}
                    placeholder="Automation name (e.g. Morning Briefing)"
                    className="w-full rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={autoTrigger}
                      onChange={(e) => setAutoTrigger(e.target.value as any)}
                      className="rounded-lg border border-stone-200 px-2 py-1.5 text-xs bg-white"
                    >
                      <option value="interval">Every N Minutes</option>
                      <option value="daily_time">Daily Time (HH:MM)</option>
                      <option value="manual">Manual Trigger</option>
                    </select>
                    {autoTrigger === 'interval' ? (
                      <input
                        type="number"
                        min={1}
                        value={autoIntervalMin}
                        onChange={(e) => setAutoIntervalMin(Number(e.target.value) || 60)}
                        className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs"
                      />
                    ) : autoTrigger === 'daily_time' ? (
                      <input
                        type="time"
                        value={autoDailyTime}
                        onChange={(e) => setAutoDailyTime(e.target.value)}
                        className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs"
                      />
                    ) : (
                      <span className="text-[11px] text-stone-400 self-center px-2">On-demand only</span>
                    )}
                  </div>
                  <select
                    value={autoActionType}
                    onChange={(e) => setAutoActionType(e.target.value as any)}
                    className="w-full rounded-lg border border-stone-200 px-2 py-1.5 text-xs bg-white"
                  >
                    <option value="reminder">In-App Reminder Toast + Chime</option>
                    <option value="chat_prompt">Run Chat Prompt with Inans</option>
                    <option value="webhook">Invoke SSRF-Safe Webhook URL</option>
                  </select>
                  <input
                    type="text"
                    value={autoPayload}
                    onChange={(e) => setAutoPayload(e.target.value)}
                    placeholder={
                      autoActionType === 'webhook'
                        ? 'https://api.example.com/hook'
                        : autoActionType === 'chat_prompt'
                          ? 'Prompt to run automatically...'
                          : 'Reminder text...'
                    }
                    className="w-full rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddAutomation}
                    className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Automation</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {automations.length === 0 ? (
                    <p className="text-xs text-stone-400 italic">No automations configured yet.</p>
                  ) : (
                    automations.map((rule) => (
                      <div key={rule.id} className="p-2.5 rounded-xl bg-white border border-stone-200 text-[11px] flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-stone-900 truncate">{rule.name}</p>
                          <p className="text-[10px] text-stone-500 truncate">
                            {rule.triggerType === 'interval'
                              ? `Every ${rule.intervalMinutes || 60}m`
                              : rule.triggerType === 'daily_time'
                                ? `Daily @ ${rule.timeOfDay || '09:00'}`
                                : 'Manual'}{' '}
                            • {rule.actionType} • Runs: {rule.runCount}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onRunAutomationNow(rule)}
                            className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-[10px] cursor-pointer"
                          >
                            Run
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onSaveAutomations(
                                automations.map((r) => (r.id === rule.id ? { ...r, enabled: !r.enabled } : r))
                              )
                            }
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                              rule.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-600'
                            }`}
                          >
                            {rule.enabled ? 'ON' : 'OFF'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSaveAutomations(automations.filter((r) => r.id !== rule.id))}
                            className="p-1 text-stone-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Plugin Integrations */}
              <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                <div className="flex items-center gap-2">
                  <Plug className="w-4 h-4 text-indigo-600" />
                  <h3 className="text-xs font-bold text-stone-900">Plugin Integrations ({plugins.length})</h3>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-stone-500 block">
                    Test Template Params JSON (for {'{{lat}}'}, {'{{lon}}'}, {'{{query}}'})
                  </label>
                  <input
                    type="text"
                    value={pluginParamsText}
                    onChange={(e) => setPluginParamsText(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-mono"
                  />
                </div>

                <div className="space-y-2 max-h-52 overflow-y-auto">
                  {plugins.map((plug) => (
                    <div key={plug.id} className="p-2.5 rounded-xl bg-white border border-stone-200 text-[11px] space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-bold text-stone-900">{plug.name}</span>
                          <span className="ml-1.5 text-[9px] font-mono px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">
                            {plug.method}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleTestPlugin(plug)}
                            disabled={pluginTestingId === plug.id || !plug.enabled}
                            className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-[10px] font-bold cursor-pointer"
                          >
                            {pluginTestingId === plug.id ? 'Testing...' : 'Test'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onSavePlugins(plugins.map((p) => (p.id === plug.id ? { ...p, enabled: !p.enabled } : p)))
                            }
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                              plug.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-600'
                            }`}
                          >
                            {plug.enabled ? 'ON' : 'OFF'}
                          </button>
                          {!plug.builtInPreset && (
                            <button
                              type="button"
                              onClick={() => onSavePlugins(plugins.filter((p) => p.id !== plug.id))}
                              className="p-1 text-stone-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-[10px] text-stone-500">{plug.description}</p>
                    </div>
                  ))}
                </div>

                {pluginTestResult && (
                  <div className="rounded-xl bg-stone-950 text-stone-100 p-2.5 text-[10px] font-mono space-y-1">
                    <div className="flex justify-between text-stone-400">
                      <span>{pluginTestResult.pluginName}</span>
                      <span>
                        {pluginTestResult.success ? `HTTP ${pluginTestResult.statusCode}` : 'FAILED'}
                      </span>
                    </div>
                    <pre className="max-h-32 overflow-auto whitespace-pre-wrap text-indigo-200">
                      {pluginTestResult.error || JSON.stringify(pluginTestResult.responseData, null, 2)}
                    </pre>
                  </div>
                )}

                <div className="p-2.5 rounded-xl bg-white border border-stone-200 space-y-1.5">
                  <p className="text-[11px] font-bold text-stone-800">Register Custom REST Plugin</p>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={plugName}
                      onChange={(e) => setPlugName(e.target.value)}
                      placeholder="Plugin name"
                      className="flex-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs"
                    />
                    <select
                      value={plugMethod}
                      onChange={(e) => setPlugMethod(e.target.value as 'GET' | 'POST')}
                      className="rounded-lg border border-stone-200 px-2 py-1 text-xs bg-white"
                    >
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                    </select>
                  </div>
                  <input
                    type="url"
                    value={plugUrl}
                    onChange={(e) => setPlugUrl(e.target.value)}
                    placeholder="https://api.example.com/data?q={{query}}"
                    className="w-full rounded-lg border border-stone-200 px-2.5 py-1 text-xs"
                  />
                  <input
                    type="text"
                    value={plugDesc}
                    onChange={(e) => setPlugDesc(e.target.value)}
                    placeholder="Short description"
                    className="w-full rounded-lg border border-stone-200 px-2.5 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddPlugin}
                    className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Register Plugin
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: COMPUTER USE */}
          {activeTab === 'computer_use' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200 text-xs text-sky-950 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <Monitor className="w-4 h-4 text-sky-600" />
                  <span>Safe Browser Computer Use &amp; App Navigation</span>
                </p>
                <p className="text-[11px] text-sky-900/85 leading-relaxed">
                  For your security, browser sandboxes block silent remote clicks on external sites. Instead, Inans cleanly navigates its own panels, inspects public webpage controls (links/headings/forms), and drafts transparent step-by-step guided workflows.
                </p>
              </div>

              {/* In-App Panel Navigator */}
              <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-2.5">
                <h4 className="text-xs font-bold text-stone-900">Quick Inans App Panel Navigation</h4>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'knowledge', label: 'Knowledge & Memory' },
                    { id: 'studio3d', label: '3D Studio' },
                    { id: 'focus', label: 'Focus & Study Lab' },
                    { id: 'journal', label: 'Journal' },
                    { id: 'carelist', label: 'Care List' },
                    { id: 'settings', label: 'Profile & Voice Settings' },
                  ].map((panel) => (
                    <button
                      key={panel.id}
                      type="button"
                      onClick={() => {
                        onNavigateAppPanel(panel.id);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-orange-50 border border-stone-200 hover:border-orange-300 text-xs font-semibold text-stone-800 cursor-pointer"
                    >
                      Open {panel.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Page Inspector & Guided Workflow */}
              <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                <h4 className="text-xs font-bold text-stone-900">Inspect Live Webpage Controls or Draft Guided Workflow</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="url"
                    value={cuUrl}
                    onChange={(e) => setCuUrl(e.target.value)}
                    placeholder="https://news.ycombinator.com"
                    className="rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={cuGoal}
                    onChange={(e) => setCuGoal(e.target.value)}
                    placeholder="Workflow goal..."
                    className="rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleComputerUseRun('inspect_page')}
                    disabled={cuLoading}
                    className="px-3.5 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold cursor-pointer"
                  >
                    {cuLoading ? 'Inspecting...' : 'Inspect Public Webpage Controls'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleComputerUseRun('prepare_workflow')}
                    disabled={cuLoading}
                    className="px-3.5 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Draft Guided Step Workflow
                  </button>
                </div>

                {cuResult && (
                  <div className="p-3 rounded-xl bg-white border border-stone-200 text-xs space-y-2">
                    <p className="font-bold text-stone-900">{cuResult.title}</p>
                    {cuResult.boundaryNote && <p className="text-[11px] text-amber-800 bg-amber-50 p-2 rounded-lg">{cuResult.boundaryNote}</p>}
                    {cuResult.steps && cuResult.steps.length > 0 && (
                      <ol className="space-y-1.5 text-[11px]">
                        {cuResult.steps.map((s) => (
                          <li key={s.stepNumber} className="p-2 rounded-lg bg-stone-50 border border-stone-200/80">
                            <span className="font-bold text-orange-700">Step {s.stepNumber} ({s.action}):</span>{' '}
                            <span className="font-semibold text-stone-800">{s.target}</span> — {s.detail}
                          </li>
                        ))}
                      </ol>
                    )}
                    {cuResult.pageInspection && (
                      <div className="text-[11px] space-y-1">
                        <p className="font-semibold text-stone-700">
                          Inspected: {cuResult.pageInspection.title} ({cuResult.pageInspection.interactiveElements?.length ?? 0} controls)
                        </p>
                        {cuResult.pageInspection.interactiveElements && cuResult.pageInspection.interactiveElements.length > 0 && (
                          <div className="max-h-40 overflow-y-auto space-y-1">
                            {cuResult.pageInspection.interactiveElements.slice(0, 15).map((el, i) => (
                              <div key={i} className="text-[10px] font-mono bg-stone-50 px-2 py-1 rounded border border-stone-200/70 truncate">
                                [{el.tag}] {el.label} {el.href ? `→ ${el.href}` : ''}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
