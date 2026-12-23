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
  FileText,
  Table,
  Presentation,
  CheckSquare,
  ExternalLink,
  Check,
  ClipboardList,
  Video,
  GraduationCap,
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
  WorkspaceClassroomAnnouncementItem,
  WorkspaceClassroomCourseItem,
  WorkspaceClassroomCourseWorkItem,
  WorkspaceContactItem,
  WorkspaceDocPreview,
  WorkspaceDriveFileItem,
  WorkspaceFileEntry,
  WorkspaceFormPreview,
  WorkspaceGmailItem,
  WorkspaceMeetSpaceItem,
  WorkspacePendingConfirmation,
  WorkspaceSheetPreview,
  WorkspaceSlidePreview,
  WorkspaceTaskItem,
  WorkspaceTaskListItem,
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
  { id: 'google_drive', functionName: 'google_drive_workspace', displayName: 'Google Drive', category: 'workspace', description: 'Lists and searches your Google Drive files, Docs, Sheets, Slides, and Forms live.', enabled: true, requiresAuth: true },
  { id: 'google_docs', functionName: 'google_docs_workspace', displayName: 'Google Docs', category: 'workspace', description: 'Reads live text and tables from Google Docs by Document ID.', enabled: true, requiresAuth: true },
  { id: 'google_sheets', functionName: 'google_sheets_workspace', displayName: 'Google Sheets', category: 'workspace', description: 'Reads live cell ranges and sheet tabs from Google Sheets by Spreadsheet ID.', enabled: true, requiresAuth: true },
  { id: 'google_slides', functionName: 'google_slides_workspace', displayName: 'Google Slides', category: 'workspace', description: 'Reads slide text and structure from Google Slides presentations.', enabled: true, requiresAuth: true },
  { id: 'google_tasks', functionName: 'google_tasks_workspace', displayName: 'Google Tasks', category: 'workspace', description: 'Lists Google Tasks; prepares user-confirmed task additions, completions, and deletions.', enabled: true, requiresAuth: true },
  { id: 'google_forms', functionName: 'google_forms_workspace', displayName: 'Google Forms', category: 'workspace', description: 'Reads Google Forms questions and recent responses by Form ID.', enabled: true, requiresAuth: true },
  { id: 'google_meet', functionName: 'google_meet_workspace', displayName: 'Google Meet', category: 'workspace', description: 'Looks up Google Meet spaces; prepares user-confirmed new meeting links.', enabled: true, requiresAuth: true },
  { id: 'google_classroom', functionName: 'google_classroom_workspace', displayName: 'Google Classroom', category: 'workspace', description: 'Lists Google Classroom courses, coursework assignments, and announcements.', enabled: true, requiresAuth: true },
  { id: 'automations', functionName: 'manage_automations', displayName: 'Automations', category: 'automation', description: 'Creates, lists, toggles, and triggers scheduled workflows.', enabled: true },
  { id: 'plugins', functionName: 'plugin_integration', displayName: 'Plugin Integrations', category: 'automation', description: 'Invokes or registers external REST/webhook JSON plugins.', enabled: true },
  { id: 'computer_use', functionName: 'computer_use_action', displayName: 'Computer Use', category: 'automation', description: 'Inspects webpage controls, opens Inans panels, and builds workflows.', enabled: true },
  { id: 'function_calling', functionName: 'inspect_function_calling', displayName: 'Function Calling', category: 'compute', description: 'Inspects active Gemini declarations and toolbox call logs.', enabled: true },
  { id: 'weather', functionName: 'get_live_weather', displayName: 'Weather & Air Quality', category: 'web', description: 'Live weather forecasts, temperature, humidity, wind, and AQI via Open-Meteo.', enabled: true },
  { id: 'finance', functionName: 'get_finance_quote', displayName: 'Finance, Currency & Crypto', category: 'web', description: 'Live FX currency exchange rates and real-time crypto market prices.', enabled: true },
  { id: 'world_clock', functionName: 'world_clock_and_timezone', displayName: 'World Clock & Timezones', category: 'compute', description: 'Exact current local times and DST-aware timezone conversions.', enabled: true },
  { id: 'calculator', functionName: 'calculate_and_convert', displayName: 'Scientific Calculator & Converter', category: 'compute', description: 'Deterministic scientific math parser, unit converter, and financial calculator.', enabled: true },
  { id: 'file_writer', functionName: 'create_and_export_file', displayName: 'Document & File Writer', category: 'files', description: 'Creates and saves workspace files across sessions.', enabled: true },
  { id: 'academic_search', functionName: 'search_academic_papers', displayName: 'Academic & Research Search', category: 'web', description: 'Searches peer preprints and scientific papers via OpenAlex, arXiv, and Crossref.', enabled: true },
  { id: 'wikipedia', functionName: 'lookup_wikipedia_knowledge', displayName: 'Wikipedia & Live Headlines', category: 'web', description: 'Retrieves Wikipedia summaries and live RSS/Hacker News headlines.', enabled: true },
  { id: 'code_grep', functionName: 'grep_workspace_files', displayName: 'Code & Line Grep', category: 'files', description: 'Exact regex and literal line-numbered search across workspace files.', enabled: true },
  { id: 'file_editor', functionName: 'edit_workspace_file', displayName: 'Surgical File Editor', category: 'files', description: 'Applies surgical search-and-replace or line-range edits on workspace files.', enabled: true },
  { id: 'data_transformer', functionName: 'extract_structured_data', displayName: 'Structured Data & Schema Engine', category: 'compute', description: 'Parses, profiles, and converts CSV, JSON, Markdown tables, and text.', enabled: true },
  { id: 'link_verifier', functionName: 'verify_web_links', displayName: 'Live Link Verifier', category: 'web', description: 'Checks public URLs for reachability, HTTP status, redirects, and titles.', enabled: true },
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
  const [wsSubTab, setWsSubTab] = useState<
    'gmail' | 'calendar' | 'contacts' | 'drive' | 'docs' | 'sheets' | 'slides' | 'tasks' | 'forms' | 'meet' | 'classroom'
  >('gmail');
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

  const [driveQuery, setDriveQuery] = useState('');
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveFiles, setDriveFiles] = useState<WorkspaceDriveFileItem[]>([]);

  const [docIdInput, setDocIdInput] = useState('');
  const [docLoading, setDocLoading] = useState(false);
  const [docPreview, setDocPreview] = useState<WorkspaceDocPreview | null>(null);

  const [sheetIdInput, setSheetIdInput] = useState('');
  const [sheetRangeInput, setSheetRangeInput] = useState('');
  const [sheetLoading, setSheetLoading] = useState(false);
  const [sheetPreview, setSheetPreview] = useState<WorkspaceSheetPreview | null>(null);

  const [slideIdInput, setSlideIdInput] = useState('');
  const [slideLoading, setSlideLoading] = useState(false);
  const [slidePreview, setSlidePreview] = useState<WorkspaceSlidePreview | null>(null);

  const [taskLists, setTaskLists] = useState<WorkspaceTaskListItem[]>([]);
  const [activeTaskListId, setActiveTaskListId] = useState('@default');
  const [showCompletedTasks, setShowCompletedTasks] = useState(false);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [tasksList, setTasksList] = useState<WorkspaceTaskItem[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskNotes, setNewTaskNotes] = useState('');
  const [newTaskDue, setNewTaskDue] = useState('');

  const [formIdInput, setFormIdInput] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [formPreview, setFormPreview] = useState<WorkspaceFormPreview | null>(null);

  const [meetCodeInput, setMeetCodeInput] = useState('');
  const [meetAccessType, setMeetAccessType] = useState<'OPEN' | 'TRUSTED' | 'RESTRICTED'>('OPEN');
  const [meetLoading, setMeetLoading] = useState(false);
  const [meetSpace, setMeetSpace] = useState<WorkspaceMeetSpaceItem | null>(null);

  const [classroomLoading, setClassroomLoading] = useState(false);
  const [classroomCourses, setClassroomCourses] = useState<WorkspaceClassroomCourseItem[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [courseWorkList, setCourseWorkList] = useState<WorkspaceClassroomCourseWorkItem[]>([]);
  const [courseAnnouncements, setCourseAnnouncements] = useState<WorkspaceClassroomAnnouncementItem[]>([]);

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

  const handleFetchDrive = async () => {
    setDriveLoading(true);
    setWsError(null);
    try {
      const res = await fetch('/api/workspace/drive', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(workspaceToken ? { Authorization: `Bearer ${workspaceToken}` } : {}),
        },
        body: JSON.stringify({
          query: driveQuery.trim() || undefined,
          maxResults: 20,
        }),
      });
      const data = await res.json();
      if (data.needsAuth) setWsError(data.authMessage || 'Google Workspace sign-in needed.');
      else if (data.error) setWsError(data.error);
      setDriveFiles(Array.isArray(data.files) ? data.files : []);
    } catch (err: any) {
      setWsError(err?.message || 'Google Drive fetch failed');
    } finally {
      setDriveLoading(false);
    }
  };

  const handleFetchDoc = async (overrideId?: string) => {
    const id = (overrideId ?? docIdInput).trim();
    if (!id) {
      setWsError('Enter a Google Doc ID or open one from Drive.');
      return;
    }
    setDocLoading(true);
    setWsError(null);
    try {
      const res = await fetch('/api/workspace/docs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(workspaceToken ? { Authorization: `Bearer ${workspaceToken}` } : {}),
        },
        body: JSON.stringify({ documentId: id }),
      });
      const data = await res.json();
      if (data.needsAuth) setWsError(data.authMessage || 'Google Workspace sign-in needed.');
      else if (data.error) setWsError(data.error);
      setDocPreview(data.document || null);
    } catch (err: any) {
      setWsError(err?.message || 'Google Docs read failed');
    } finally {
      setDocLoading(false);
    }
  };

  const handleFetchSheet = async (overrideId?: string, overrideRange?: string) => {
    const id = (overrideId ?? sheetIdInput).trim();
    if (!id) {
      setWsError('Enter a Google Sheet ID or open one from Drive.');
      return;
    }
    setSheetLoading(true);
    setWsError(null);
    try {
      const res = await fetch('/api/workspace/sheets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(workspaceToken ? { Authorization: `Bearer ${workspaceToken}` } : {}),
        },
        body: JSON.stringify({
          spreadsheetId: id,
          range: (overrideRange ?? sheetRangeInput).trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data.needsAuth) setWsError(data.authMessage || 'Google Workspace sign-in needed.');
      else if (data.error) setWsError(data.error);
      setSheetPreview(data.sheet || null);
    } catch (err: any) {
      setWsError(err?.message || 'Google Sheets read failed');
    } finally {
      setSheetLoading(false);
    }
  };

  const handleFetchSlides = async (overrideId?: string) => {
    const id = (overrideId ?? slideIdInput).trim();
    if (!id) {
      setWsError('Enter a Google Slides presentation ID or open one from Drive.');
      return;
    }
    setSlideLoading(true);
    setWsError(null);
    try {
      const res = await fetch('/api/workspace/slides', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(workspaceToken ? { Authorization: `Bearer ${workspaceToken}` } : {}),
        },
        body: JSON.stringify({ presentationId: id }),
      });
      const data = await res.json();
      if (data.needsAuth) setWsError(data.authMessage || 'Google Workspace sign-in needed.');
      else if (data.error) setWsError(data.error);
      setSlidePreview(data.presentation || null);
    } catch (err: any) {
      setWsError(err?.message || 'Google Slides read failed');
    } finally {
      setSlideLoading(false);
    }
  };

  const handleFetchTasks = async (overrideListId?: string, overrideShowCompleted?: boolean) => {
    setTasksLoading(true);
    setWsError(null);
    try {
      const res = await fetch('/api/workspace/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(workspaceToken ? { Authorization: `Bearer ${workspaceToken}` } : {}),
        },
        body: JSON.stringify({
          action: 'list',
          taskListId: (overrideListId ?? activeTaskListId) || undefined,
          showCompleted: overrideShowCompleted ?? showCompletedTasks,
        }),
      });
      const data = await res.json();
      if (data.needsAuth) setWsError(data.authMessage || 'Google Workspace sign-in needed.');
      else if (data.error) setWsError(data.error);
      if (Array.isArray(data.taskLists)) setTaskLists(data.taskLists);
      if (typeof data.activeListId === 'string' && data.activeListId) {
        setActiveTaskListId(data.activeListId);
      }
      setTasksList(Array.isArray(data.tasks) ? data.tasks : []);
    } catch (err: any) {
      setWsError(err?.message || 'Google Tasks fetch failed');
    } finally {
      setTasksLoading(false);
    }
  };

  const handleFetchForm = async (overrideId?: string) => {
    const id = (overrideId ?? formIdInput).trim();
    if (!id) {
      setWsError('Enter a Google Form ID or open one from Drive.');
      return;
    }
    setFormLoading(true);
    setWsError(null);
    try {
      const res = await fetch('/api/workspace/forms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(workspaceToken ? { Authorization: `Bearer ${workspaceToken}` } : {}),
        },
        body: JSON.stringify({ formId: id }),
      });
      const data = await res.json();
      if (data.needsAuth) setWsError(data.authMessage || 'Google Workspace sign-in needed.');
      else if (data.error) setWsError(data.error);
      setFormPreview(data.form || null);
    } catch (err: any) {
      setWsError(err?.message || 'Google Forms read failed');
    } finally {
      setFormLoading(false);
    }
  };

  const handleLookupMeet = async () => {
    if (!meetCodeInput.trim()) {
      setWsError('Enter a Google Meet link or meeting code.');
      return;
    }
    setMeetLoading(true);
    setWsError(null);
    try {
      const res = await fetch('/api/workspace/meet', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(workspaceToken ? { Authorization: `Bearer ${workspaceToken}` } : {}),
        },
        body: JSON.stringify({ action: 'lookup', meetingCode: meetCodeInput.trim() }),
      });
      const data = await res.json();
      if (data.needsAuth) setWsError(data.authMessage || 'Google Workspace sign-in needed.');
      else if (data.error) setWsError(data.error);
      setMeetSpace(data.space || null);
    } catch (err: any) {
      setWsError(err?.message || 'Google Meet lookup failed');
    } finally {
      setMeetLoading(false);
    }
  };

  const handleFetchClassroomCourses = async () => {
    setClassroomLoading(true);
    setWsError(null);
    try {
      const res = await fetch('/api/workspace/classroom', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(workspaceToken ? { Authorization: `Bearer ${workspaceToken}` } : {}),
        },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (data.needsAuth) setWsError(data.authMessage || 'Google Workspace sign-in needed.');
      else if (data.error) setWsError(data.error);
      setClassroomCourses(Array.isArray(data.courses) ? data.courses : []);
      setSelectedCourseId(null);
      setCourseWorkList([]);
      setCourseAnnouncements([]);
    } catch (err: any) {
      setWsError(err?.message || 'Google Classroom fetch failed');
    } finally {
      setClassroomLoading(false);
    }
  };

  const handleFetchClassroomDetails = async (courseId: string) => {
    setSelectedCourseId(courseId);
    setClassroomLoading(true);
    setWsError(null);
    try {
      const res = await fetch('/api/workspace/classroom', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(workspaceToken ? { Authorization: `Bearer ${workspaceToken}` } : {}),
        },
        body: JSON.stringify({ courseId }),
      });
      const data = await res.json();
      if (data.needsAuth) setWsError(data.authMessage || 'Google Workspace sign-in needed.');
      else if (data.error) setWsError(data.error);
      setCourseWorkList(Array.isArray(data.courseWork) ? data.courseWork : []);
      setCourseAnnouncements(Array.isArray(data.announcements) ? data.announcements : []);
    } catch (err: any) {
      setWsError(err?.message || 'Google Classroom details failed');
    } finally {
      setClassroomLoading(false);
    }
  };

  const handleOpenDriveFile = (file: WorkspaceDriveFileItem) => {
    if (file.mimeType === 'application/vnd.google-apps.document') {
      setDocIdInput(file.id);
      setWsSubTab('docs');
      void handleFetchDoc(file.id);
    } else if (file.mimeType === 'application/vnd.google-apps.spreadsheet') {
      setSheetIdInput(file.id);
      setSheetRangeInput('');
      setWsSubTab('sheets');
      void handleFetchSheet(file.id, '');
    } else if (file.mimeType === 'application/vnd.google-apps.presentation') {
      setSlideIdInput(file.id);
      setWsSubTab('slides');
      void handleFetchSlides(file.id);
    } else if (file.mimeType === 'application/vnd.google-apps.form') {
      setFormIdInput(file.id);
      setWsSubTab('forms');
      void handleFetchForm(file.id);
    }
  };

  const formatDriveMimeLabel = (mimeType: string) => {
    if (mimeType === 'application/vnd.google-apps.document') return 'Google Doc';
    if (mimeType === 'application/vnd.google-apps.spreadsheet') return 'Google Sheet';
    if (mimeType === 'application/vnd.google-apps.presentation') return 'Google Slides';
    if (mimeType === 'application/vnd.google-apps.form') return 'Google Form';
    if (mimeType === 'application/vnd.google-apps.folder') return 'Folder';
    if (mimeType === 'application/pdf') return 'PDF';
    return mimeType.split('/').pop() || 'File';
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
    { id: 'functions', label: `Functions (${activeDeclarationCount}/${catalog.length})`, icon: <Code2 className="w-3.5 h-3.5" /> },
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
                {catalog.length} live capabilities • Gemini tool declarations • SSRF-protected web/plugins • Isolated Python 3.11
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
                    {activeDeclarationCount} of {catalog.length} Gemini Function Declarations Active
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
                  Enable All {catalog.length}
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

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'gmail', label: 'Gmail' },
                    { id: 'calendar', label: 'Calendar' },
                    { id: 'contacts', label: 'Contacts' },
                    { id: 'drive', label: 'Drive' },
                    { id: 'docs', label: 'Docs' },
                    { id: 'sheets', label: 'Sheets' },
                    { id: 'slides', label: 'Slides' },
                    { id: 'tasks', label: 'Tasks' },
                    { id: 'forms', label: 'Forms' },
                    { id: 'meet', label: 'Meet' },
                    { id: 'classroom', label: 'Classroom' },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      setWsSubTab(sub.id);
                      setWsError(null);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      wsSubTab === sub.id ? 'bg-orange-600 text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    }`}
                  >
                    {sub.label}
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

              {wsSubTab === 'drive' && (
                <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                  <div className="flex items-center gap-2">
                    <FolderOpen className="w-4 h-4 text-amber-600" />
                    <h4 className="text-xs font-bold text-stone-900">Google Drive (Read-Only)</h4>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={driveQuery}
                      onChange={(e) => setDriveQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleFetchDrive();
                      }}
                      placeholder="Search file names in Google Drive..."
                      className="flex-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleFetchDrive}
                      disabled={driveLoading}
                      className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                    >
                      {driveLoading ? 'Loading...' : 'List Files'}
                    </button>
                  </div>
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {driveFiles.length === 0 ? (
                      <p className="text-xs text-stone-400 italic">Click "List Files" to browse your live Google Drive.</p>
                    ) : (
                      driveFiles.map((f) => {
                        const isReadableWorkspaceFile =
                          f.mimeType === 'application/vnd.google-apps.document' ||
                          f.mimeType === 'application/vnd.google-apps.spreadsheet' ||
                          f.mimeType === 'application/vnd.google-apps.presentation' ||
                          f.mimeType === 'application/vnd.google-apps.form';
                        return (
                          <div
                            key={f.id}
                            className="p-2.5 rounded-xl bg-white border border-stone-200 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="font-bold text-stone-900 truncate">{f.name}</p>
                              <p className="text-[10px] text-stone-500">
                                {formatDriveMimeLabel(f.mimeType)}
                                {f.modifiedTime ? ` • ${new Date(f.modifiedTime).toLocaleDateString()}` : ''}
                                {f.size ? ` • ${Math.max(1, Math.round(Number(f.size) / 1024))} KB` : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {isReadableWorkspaceFile && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenDriveFile(f)}
                                  className="px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold text-[10px] cursor-pointer"
                                >
                                  Open
                                </button>
                              )}
                              {f.webViewLink && (
                                <a
                                  href={f.webViewLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-600"
                                  title="Open in Google Drive"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {wsSubTab === 'docs' && (
                <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <h4 className="text-xs font-bold text-stone-900">Google Docs Reader (Read-Only)</h4>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={docIdInput}
                      onChange={(e) => setDocIdInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleFetchDoc();
                      }}
                      placeholder="Paste Google Doc ID (or click Open in Drive)"
                      className="flex-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => void handleFetchDoc()}
                      disabled={docLoading}
                      className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                    >
                      {docLoading ? 'Reading...' : 'Read Doc'}
                    </button>
                  </div>
                  {docPreview ? (
                    <div className="p-3.5 rounded-xl bg-white border border-stone-200 space-y-2">
                      <p className="text-xs font-bold text-stone-900">{docPreview.title}</p>
                      <div className="text-xs text-stone-700 whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto bg-stone-50 p-3 rounded-lg border border-stone-200/70">
                        {docPreview.text || '(This document appears empty.)'}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-stone-400 italic">Enter a Document ID or open a Google Doc from the Drive tab.</p>
                  )}
                </div>
              )}

              {wsSubTab === 'sheets' && (
                <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                  <div className="flex items-center gap-2">
                    <Table className="w-4 h-4 text-emerald-600" />
                    <h4 className="text-xs font-bold text-stone-900">Google Sheets Reader (Read-Only)</h4>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={sheetIdInput}
                      onChange={(e) => setSheetIdInput(e.target.value)}
                      placeholder="Spreadsheet ID"
                      className="flex-1 min-w-[200px] rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-mono"
                    />
                    <input
                      type="text"
                      value={sheetRangeInput}
                      onChange={(e) => setSheetRangeInput(e.target.value)}
                      placeholder="Range (optional, e.g. Sheet1!A1:F20)"
                      className="w-56 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => void handleFetchSheet()}
                      disabled={sheetLoading}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                    >
                      {sheetLoading ? 'Reading...' : 'Read Sheet'}
                    </button>
                  </div>
                  {sheetPreview ? (
                    <div className="p-3.5 rounded-xl bg-white border border-stone-200 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold text-stone-900">{sheetPreview.title}</p>
                        <span className="text-[10px] font-mono text-stone-500">{sheetPreview.activeSheet}</span>
                      </div>
                      {sheetPreview.sheetTitles.length > 1 && (
                        <div className="flex flex-wrap gap-1.5">
                          {sheetPreview.sheetTitles.map((st) => {
                            const range = `'${st.replace(/'/g, "''")}'!A1:Z50`;
                            const isActive = sheetPreview.activeSheet.startsWith(`'${st.replace(/'/g, "''")}'`) || sheetPreview.activeSheet.startsWith(`${st}!`);
                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={() => {
                                  setSheetRangeInput(range);
                                  void handleFetchSheet(sheetPreview.spreadsheetId, range);
                                }}
                                className={`px-2 py-1 rounded-lg text-[10px] font-semibold cursor-pointer ${
                                  isActive ? 'bg-emerald-600 text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                                }`}
                              >
                                {st}
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {sheetPreview.values.length === 0 ? (
                        <p className="text-xs text-stone-400 italic">No cell values found in this range.</p>
                      ) : (
                        <div className="overflow-x-auto max-h-72 border border-stone-200 rounded-lg">
                          <table className="min-w-full text-[11px] border-collapse">
                            <tbody>
                              {sheetPreview.values.map((row, rIdx) => (
                                <tr key={rIdx} className={rIdx === 0 ? 'bg-stone-100 font-semibold text-stone-900' : 'border-t border-stone-200/70 bg-white'}>
                                  {row.map((cell, cIdx) => (
                                    <td key={cIdx} className="px-2.5 py-1.5 border-r border-stone-200/60 last:border-r-0 whitespace-nowrap max-w-[220px] truncate">
                                      {cell}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-stone-400 italic">Enter a Spreadsheet ID or open a Google Sheet from the Drive tab.</p>
                  )}
                </div>
              )}

              {wsSubTab === 'slides' && (
                <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                  <div className="flex items-center gap-2">
                    <Presentation className="w-4 h-4 text-orange-600" />
                    <h4 className="text-xs font-bold text-stone-900">Google Slides Reader (Read-Only)</h4>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={slideIdInput}
                      onChange={(e) => setSlideIdInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleFetchSlides();
                      }}
                      placeholder="Paste Google Slides Presentation ID (or click Open in Drive)"
                      className="flex-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => void handleFetchSlides()}
                      disabled={slideLoading}
                      className="px-3.5 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                    >
                      {slideLoading ? 'Reading...' : 'Read Slides'}
                    </button>
                  </div>
                  {slidePreview ? (
                    <div className="space-y-2.5">
                      <p className="text-xs font-bold text-stone-900">
                        {slidePreview.title} ({slidePreview.slides.length} slide{slidePreview.slides.length === 1 ? '' : 's'})
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto">
                        {slidePreview.slides.map((slide) => (
                          <div key={slide.objectId} className="p-3 rounded-xl bg-white border border-stone-200 space-y-1">
                            <span className="text-[10px] font-bold text-orange-700">Slide {slide.index}</span>
                            <p className="text-[11px] text-stone-700 whitespace-pre-wrap leading-relaxed">
                              {slide.text || '(No text content on this slide)'}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-stone-400 italic">Enter a Presentation ID or open Google Slides from the Drive tab.</p>
                  )}
                </div>
              )}

              {wsSubTab === 'tasks' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CheckSquare className="w-4 h-4 text-amber-600" />
                        <h4 className="text-xs font-bold text-stone-900">Google Tasks</h4>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="inline-flex items-center gap-1 text-[11px] text-stone-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={showCompletedTasks}
                            onChange={(e) => {
                              const next = e.target.checked;
                              setShowCompletedTasks(next);
                              if (workspaceToken) void handleFetchTasks(activeTaskListId, next);
                            }}
                          />
                          <span>Show completed</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => void handleFetchTasks()}
                          disabled={tasksLoading}
                          className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                        >
                          {tasksLoading ? 'Loading...' : 'Load Tasks'}
                        </button>
                      </div>
                    </div>

                    {taskLists.length > 1 && (
                      <select
                        value={activeTaskListId}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          setActiveTaskListId(nextId);
                          void handleFetchTasks(nextId, showCompletedTasks);
                        }}
                        className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                      >
                        {taskLists.map((list) => (
                          <option key={list.id} value={list.id}>
                            {list.title}
                          </option>
                        ))}
                      </select>
                    )}

                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {tasksList.length === 0 ? (
                        <p className="text-xs text-stone-400 italic">Click "Load Tasks" to view your Google Tasks list.</p>
                      ) : (
                        tasksList.map((t) => {
                          const isDone = t.status === 'completed';
                          return (
                            <div
                              key={t.id}
                              className="p-2.5 rounded-xl bg-white border border-stone-200 flex items-start justify-between gap-2 text-[11px]"
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`font-bold ${isDone ? 'line-through text-stone-400' : 'text-stone-900'}`}>
                                  {t.title}
                                </p>
                                {t.notes && <p className="text-[10px] text-stone-500 mt-0.5 line-clamp-2">{t.notes}</p>}
                                {t.due && (
                                  <p className="text-[10px] font-mono text-amber-700 mt-0.5">
                                    Due: {new Date(t.due).toLocaleDateString()}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onRequestWorkspaceConfirm({
                                      confirmationId: `wconf-${Date.now()}`,
                                      service: 'tasks',
                                      action: 'update_task_status',
                                      title: isDone ? `Reopen Task: ${t.title}` : `Complete Task: ${t.title}`,
                                      description: isDone
                                        ? 'Mark this Google Task as active again.'
                                        : 'Mark this Google Task as completed.',
                                      status: 'pending',
                                      payload: {
                                        taskListId: t.taskListId,
                                        taskId: t.id,
                                        title: t.title,
                                        status: isDone ? 'needsAction' : 'completed',
                                      },
                                    })
                                  }
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                                    isDone
                                      ? 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                                  }`}
                                  title={isDone ? 'Confirm reopen task' : 'Confirm complete task'}
                                >
                                  <Check className="w-3 h-3" />
                                  <span>{isDone ? 'Reopen' : 'Done'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onRequestWorkspaceConfirm({
                                      confirmationId: `wconf-${Date.now()}`,
                                      service: 'tasks',
                                      action: 'delete_task',
                                      title: `Delete Task: ${t.title}`,
                                      description: 'Remove this task from your Google Tasks list.',
                                      status: 'pending',
                                      payload: {
                                        taskListId: t.taskListId,
                                        taskId: t.id,
                                        title: t.title,
                                      },
                                    })
                                  }
                                  className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                  title="Confirm delete task"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-2.5">
                    <h4 className="text-xs font-bold text-stone-900">Add Task (Confirmation Required)</h4>
                    <input
                      type="text"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      placeholder="Task title"
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <textarea
                      rows={3}
                      value={newTaskNotes}
                      onChange={(e) => setNewTaskNotes(e.target.value)}
                      placeholder="Notes (optional)"
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      type="date"
                      value={newTaskDue}
                      onChange={(e) => setNewTaskDue(e.target.value)}
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const dueIso = newTaskDue ? new Date(`${newTaskDue}T12:00:00Z`).toISOString() : undefined;
                        onRequestWorkspaceConfirm({
                          confirmationId: `wconf-${Date.now()}`,
                          service: 'tasks',
                          action: 'create_task',
                          title: `Add Task: ${newTaskTitle.trim() || 'New Task'}`,
                          description: dueIso ? `Due: ${newTaskDue}` : 'Will be added to your Google Tasks list.',
                          status: 'pending',
                          payload: {
                            taskListId: activeTaskListId || '@default',
                            title: newTaskTitle.trim(),
                            notes: newTaskNotes.trim() || undefined,
                            dueIso,
                          },
                        });
                      }}
                      className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Review &amp; Confirm Add
                    </button>
                  </div>
                </div>
              )}

              {wsSubTab === 'forms' && (
                <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                  <div className="flex items-center gap-2">
                    <ClipboardList className="w-4 h-4 text-purple-600" />
                    <h4 className="text-xs font-bold text-stone-900">Google Forms &amp; Responses (Read-Only)</h4>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={formIdInput}
                      onChange={(e) => setFormIdInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleFetchForm();
                      }}
                      placeholder="Paste Google Form ID (or click Open in Drive)"
                      className="flex-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => void handleFetchForm()}
                      disabled={formLoading}
                      className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                    >
                      {formLoading ? 'Reading...' : 'Read Form'}
                    </button>
                  </div>
                  {formPreview ? (
                    <div className="space-y-3">
                      <div className="p-3 rounded-xl bg-white border border-stone-200 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-bold text-stone-900">{formPreview.title}</p>
                          {formPreview.responderUri && (
                            <a
                              href={formPreview.responderUri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-700 hover:underline"
                            >
                              <span>Open Form</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        {formPreview.description && <p className="text-[11px] text-stone-600">{formPreview.description}</p>}
                        <p className="text-[10px] text-stone-500">
                          {formPreview.questions.length} question{formPreview.questions.length === 1 ? '' : 's'} • {formPreview.responseCount} response{formPreview.responseCount === 1 ? '' : 's'} loaded
                        </p>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                        <div className="p-3 rounded-xl bg-white border border-stone-200 space-y-2 max-h-64 overflow-y-auto">
                          <p className="text-[11px] font-bold text-stone-800">Questions</p>
                          {formPreview.questions.length === 0 ? (
                            <p className="text-xs text-stone-400 italic">No questions found in this form.</p>
                          ) : (
                            formPreview.questions.map((q) => (
                              <div key={q.itemId} className="p-2 rounded-lg bg-stone-50 border border-stone-200/70 text-[11px]">
                                <p className="font-semibold text-stone-900">
                                  {q.title} {q.required && <span className="text-rose-600">*</span>}
                                </p>
                                <p className="text-[10px] font-mono text-stone-500">{q.kind}</p>
                              </div>
                            ))
                          )}
                        </div>

                        <div className="p-3 rounded-xl bg-white border border-stone-200 space-y-2 max-h-64 overflow-y-auto">
                          <p className="text-[11px] font-bold text-stone-800">Recent Responses</p>
                          {formPreview.responses.length === 0 ? (
                            <p className="text-xs text-stone-400 italic">No responses recorded yet.</p>
                          ) : (
                            formPreview.responses.map((r) => (
                              <div key={r.responseId} className="p-2 rounded-lg bg-stone-50 border border-stone-200/70 text-[11px] space-y-1">
                                <p className="text-[10px] text-stone-500">
                                  {r.respondentEmail || 'Respondent'}
                                  {r.submittedAt ? ` • ${new Date(r.submittedAt).toLocaleString()}` : ''}
                                </p>
                                {r.answers.map((a, idx) => (
                                  <p key={`${r.responseId}-${idx}`} className="text-stone-800 truncate">
                                    {a.value || '(empty)'}
                                  </p>
                                ))}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-stone-400 italic">Enter a Form ID or open a Google Form from the Drive tab.</p>
                  )}
                </div>
              )}

              {wsSubTab === 'meet' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                    <div className="flex items-center gap-2">
                      <Video className="w-4 h-4 text-teal-600" />
                      <h4 className="text-xs font-bold text-stone-900">Look Up Google Meet Space</h4>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={meetCodeInput}
                        onChange={(e) => setMeetCodeInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void handleLookupMeet();
                        }}
                        placeholder="Meeting code or meet.google.com link"
                        className="flex-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => void handleLookupMeet()}
                        disabled={meetLoading}
                        className="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                      >
                        {meetLoading ? 'Checking...' : 'Check'}
                      </button>
                    </div>
                    {meetSpace ? (
                      <div className="p-3 rounded-xl bg-white border border-stone-200 space-y-1.5 text-xs">
                        <p className="font-bold text-stone-900">Code: <span className="font-mono">{meetSpace.meetingCode}</span></p>
                        {meetSpace.accessType && (
                          <p className="text-[11px] text-stone-600">Access: <span className="font-mono">{meetSpace.accessType}</span></p>
                        )}
                        <a
                          href={meetSpace.meetingUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-teal-700 font-bold hover:underline"
                        >
                          <span>{meetSpace.meetingUri}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    ) : (
                      <p className="text-xs text-stone-400 italic">Enter a meeting code to check its live Google Meet details.</p>
                    )}
                  </div>

                  <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                    <h4 className="text-xs font-bold text-stone-900">Create New Meeting Link (Confirmation Required)</h4>
                    <select
                      value={meetAccessType}
                      onChange={(e) => setMeetAccessType(e.target.value as 'OPEN' | 'TRUSTED' | 'RESTRICTED')}
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                    >
                      <option value="OPEN">Open (anyone with the link can join)</option>
                      <option value="TRUSTED">Trusted (domain / invited guests)</option>
                      <option value="RESTRICTED">Restricted (host approval required)</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        onRequestWorkspaceConfirm({
                          confirmationId: `wconf-${Date.now()}`,
                          service: 'meet',
                          action: 'create_meet_space',
                          title: 'Create New Google Meet Space',
                          description: `Access setting: ${meetAccessType}`,
                          status: 'pending',
                          payload: { accessType: meetAccessType },
                        })
                      }
                      className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Review &amp; Create Meet Link
                    </button>
                  </div>
                </div>
              )}

              {wsSubTab === 'classroom' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-green-700" />
                        <h4 className="text-xs font-bold text-stone-900">Google Classroom Courses</h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleFetchClassroomCourses()}
                        disabled={classroomLoading}
                        className="px-3 py-1.5 rounded-xl bg-green-700 hover:bg-green-800 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                      >
                        {classroomLoading ? 'Loading...' : 'Load Courses'}
                      </button>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {classroomCourses.length === 0 ? (
                        <p className="text-xs text-stone-400 italic">Click "Load Courses" to view your Google Classroom classes.</p>
                      ) : (
                        classroomCourses.map((c) => (
                          <div
                            key={c.id}
                            className={`p-2.5 rounded-xl border text-[11px] flex items-center justify-between gap-2 ${
                              selectedCourseId === c.id ? 'bg-green-50 border-green-300' : 'bg-white border-stone-200'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <p className="font-bold text-stone-900 truncate">{c.name}</p>
                              <p className="text-[10px] text-stone-500 truncate">
                                {[c.section, c.courseState].filter(Boolean).join(' • ') || 'Course'}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handleFetchClassroomDetails(c.id)}
                                className="px-2.5 py-1 rounded-lg bg-green-700 text-white font-bold text-[10px] cursor-pointer"
                              >
                                View
                              </button>
                              {c.alternateLink && (
                                <a
                                  href={c.alternateLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-600"
                                  title="Open in Google Classroom"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                    <h4 className="text-xs font-bold text-stone-900">Assignments &amp; Announcements</h4>
                    {!selectedCourseId ? (
                      <p className="text-xs text-stone-400 italic">Select a course on the left to load coursework and announcements.</p>
                    ) : (
                      <div className="space-y-3 max-h-64 overflow-y-auto">
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-bold text-stone-700">Coursework ({courseWorkList.length})</p>
                          {courseWorkList.length === 0 ? (
                            <p className="text-[11px] text-stone-400 italic">No assignments found.</p>
                          ) : (
                            courseWorkList.map((w) => (
                              <div key={w.id} className="p-2 rounded-lg bg-white border border-stone-200 text-[11px] space-y-0.5">
                                <p className="font-bold text-stone-900">{w.title}</p>
                                <p className="text-[10px] text-stone-500">
                                  {w.dueDate ? `Due ${w.dueDate}` : 'No due date'}
                                  {typeof w.maxPoints === 'number' ? ` • ${w.maxPoints} pts` : ''}
                                </p>
                              </div>
                            ))
                          )}
                        </div>
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-bold text-stone-700">Announcements ({courseAnnouncements.length})</p>
                          {courseAnnouncements.length === 0 ? (
                            <p className="text-[11px] text-stone-400 italic">No announcements found.</p>
                          ) : (
                            courseAnnouncements.map((a) => (
                              <div key={a.id} className="p-2 rounded-lg bg-white border border-stone-200 text-[11px] space-y-0.5">
                                <p className="text-stone-800 whitespace-pre-wrap line-clamp-3">{a.text || '(Announcement)'}</p>
                                {a.creationTime && (
                                  <p className="text-[10px] text-stone-400">{new Date(a.creationTime).toLocaleString()}</p>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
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
