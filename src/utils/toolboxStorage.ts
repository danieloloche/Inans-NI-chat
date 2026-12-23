import type {
  AutomationRule,
  EnabledToolboxMap,
  FunctionCallLogEntry,
  PluginIntegration,
  ToolboxToolId,
  WorkspaceFileEntry,
} from '../types';

const STORAGE_TOOLBOX_ENABLED_KEY = 'inans_toolbox_enabled_v1';
const STORAGE_WORKSPACE_FILES_KEY = 'inans_toolbox_files_v1';
const STORAGE_AUTOMATIONS_KEY = 'inans_toolbox_automations_v1';
const STORAGE_PLUGINS_KEY = 'inans_toolbox_plugins_v1';
const STORAGE_CALL_LOGS_KEY = 'inans_toolbox_call_logs_v1';

export const DEFAULT_ENABLED_TOOLBOX: EnabledToolboxMap = {
  web_search: true,
  web_browser: true,
  image_search: true,
  image_generation: true,
  python: true,
  file_search: true,
  file_reader: true,
  personal_context: true,
  gmail: true,
  google_calendar: true,
  google_contacts: true,
  google_drive: true,
  google_docs: true,
  google_sheets: true,
  google_slides: true,
  google_tasks: true,
  google_forms: true,
  google_meet: true,
  google_classroom: true,
  automations: true,
  plugins: true,
  computer_use: true,
  function_calling: true,
  weather: true,
  finance: true,
  world_clock: true,
  calculator: true,
  file_writer: true,
  academic_search: true,
  wikipedia: true,
  code_grep: true,
  file_editor: true,
  data_transformer: true,
  link_verifier: true,
};

export const BUILT_IN_PLUGIN_PRESETS: PluginIntegration[] = [
  {
    id: 'plugin-open-meteo',
    name: 'Open-Meteo Weather',
    description: 'Fetches live meteorological temperature, wind, and weather forecast JSON for latitude/longitude.',
    endpointUrl: 'https://api.open-meteo.com/v1/forecast?latitude={{lat}}&longitude={{lon}}&current_weather=true',
    method: 'GET',
    enabled: true,
    builtInPreset: true,
  },
  {
    id: 'plugin-wikipedia-summary',
    name: 'Wikipedia Topic Summary',
    description: 'Retrieves structured encyclopedic summaries cleanly via the Wikipedia REST API.',
    endpointUrl: 'https://en.wikipedia.org/api/rest_v1/page/summary/{{query}}',
    method: 'GET',
    enabled: true,
    builtInPreset: true,
  },
  {
    id: 'plugin-hackernews-top',
    name: 'Hacker News Top Stories',
    description: 'Reads live top tech story IDs from the public Hacker News Firebase API.',
    endpointUrl: 'https://hacker-news.firebaseio.com/v0/topstories.json',
    method: 'GET',
    enabled: true,
    builtInPreset: true,
  },
];

export function loadEnabledToolbox(): EnabledToolboxMap {
  try {
    const raw = localStorage.getItem(STORAGE_TOOLBOX_ENABLED_KEY);
    if (!raw) return { ...DEFAULT_ENABLED_TOOLBOX };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_ENABLED_TOOLBOX, ...(parsed || {}) };
  } catch {
    return { ...DEFAULT_ENABLED_TOOLBOX };
  }
}

export function saveEnabledToolbox(map: EnabledToolboxMap): EnabledToolboxMap {
  const merged = { ...DEFAULT_ENABLED_TOOLBOX, ...map };
  try {
    localStorage.setItem(STORAGE_TOOLBOX_ENABLED_KEY, JSON.stringify(merged));
  } catch {}
  return merged;
}

export function setSingleToolEnabled(id: ToolboxToolId, enabled: boolean): EnabledToolboxMap {
  const current = loadEnabledToolbox();
  current[id] = enabled;
  return saveEnabledToolbox(current);
}

export function loadWorkspaceFiles(): WorkspaceFileEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_WORKSPACE_FILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWorkspaceFiles(files: WorkspaceFileEntry[]): WorkspaceFileEntry[] {
  // Keep compact bounded index up to 40 files, max 60KB content each
  const bounded = files.slice(0, 40).map((f) => ({
    ...f,
    content: String(f.content || '').slice(0, 60000),
  }));
  try {
    localStorage.setItem(STORAGE_WORKSPACE_FILES_KEY, JSON.stringify(bounded));
  } catch {}
  return bounded;
}

export function upsertWorkspaceFile(entry: WorkspaceFileEntry): WorkspaceFileEntry[] {
  const list = loadWorkspaceFiles();
  const idx = list.findIndex((f) => f.id === entry.id || f.name.toLowerCase() === entry.name.toLowerCase());
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...entry, updatedAt: new Date().toISOString() };
  } else {
    list.unshift({ ...entry, updatedAt: entry.updatedAt || new Date().toISOString() });
  }
  return saveWorkspaceFiles(list);
}

export function deleteWorkspaceFile(fileId: string): WorkspaceFileEntry[] {
  const list = loadWorkspaceFiles().filter((f) => f.id !== fileId);
  return saveWorkspaceFiles(list);
}

export function loadAutomations(): AutomationRule[] {
  try {
    const raw = localStorage.getItem(STORAGE_AUTOMATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAutomations(rules: AutomationRule[]): AutomationRule[] {
  const bounded = rules.slice(0, 30);
  try {
    localStorage.setItem(STORAGE_AUTOMATIONS_KEY, JSON.stringify(bounded));
  } catch {}
  return bounded;
}

export function loadPlugins(): PluginIntegration[] {
  try {
    const raw = localStorage.getItem(STORAGE_PLUGINS_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_PLUGINS_KEY, JSON.stringify(BUILT_IN_PLUGIN_PRESETS));
      return [...BUILT_IN_PLUGIN_PRESETS];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...BUILT_IN_PLUGIN_PRESETS];
    }
    // Ensure built-in presets are present if missing
    const existingIds = new Set(parsed.map((p: any) => p.id));
    const merged = [...parsed];
    for (const preset of BUILT_IN_PLUGIN_PRESETS) {
      if (!existingIds.has(preset.id)) merged.push(preset);
    }
    return merged;
  } catch {
    return [...BUILT_IN_PLUGIN_PRESETS];
  }
}

export function savePlugins(plugins: PluginIntegration[]): PluginIntegration[] {
  const bounded = plugins.slice(0, 30);
  try {
    localStorage.setItem(STORAGE_PLUGINS_KEY, JSON.stringify(bounded));
  } catch {}
  return bounded;
}

export function loadFunctionCallLogs(): FunctionCallLogEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_CALL_LOGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendFunctionCallLog(entry: FunctionCallLogEntry): FunctionCallLogEntry[] {
  const list = loadFunctionCallLogs().filter((item) => item.id !== entry.id);
  list.unshift(entry);
  const bounded = list.slice(0, 40);
  try {
    localStorage.setItem(STORAGE_CALL_LOGS_KEY, JSON.stringify(bounded));
  } catch {}
  return bounded;
}
