import { execFile } from 'node:child_process';
import dns from 'node:dns/promises';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import type {
  AcademicPaperResult,
  CalculatorResult,
  CodeGrepMatchLine,
  CodeGrepResult,
  ComputerUseResult,
  DataTransformerColumnStats,
  DataTransformerResult,
  FileEditorResult,
  FileReaderResult,
  FileSearchMatch,
  FileSearchResult,
  FileWriterResult,
  FinanceQuoteResult,
  FunctionCallingToolMeta,
  LinkVerifierEntry,
  LinkVerifierResult,
  PluginIntegration,
  PluginInvocationResult,
  PythonExecutionResult,
  WeatherToolResult,
  WebBrowserResult,
  WikipediaKnowledgeResult,
  WorldClockResult,
  WorkspaceCalendarEventItem,
  WorkspaceCalendarResult,
  WorkspaceContactItem,
  WorkspaceContactsResult,
  WorkspaceFileEntry,
  WorkspaceGmailItem,
  WorkspaceGmailResult,
} from '../src/types';

export const TOOLBOX_FUNCTION_CATALOG: FunctionCallingToolMeta[] = [
  {
    id: 'web_search',
    functionName: 'search_live_web',
    displayName: 'Web Search',
    category: 'web',
    description: 'Live global search grounding for current events, news, prices, and real-time facts.',
    enabled: true,
  },
  {
    id: 'web_browser',
    functionName: 'browse_webpage',
    displayName: 'Web Browser',
    category: 'web',
    description: 'SSRF-safe live webpage reader that fetches titles, headings, clean text, links, and page controls.',
    enabled: true,
  },
  {
    id: 'image_search',
    functionName: 'retrieve_real_photo',
    displayName: 'Image Search',
    category: 'media',
    description: 'Retrieves real-world photographs from Wikimedia Commons / Wikipedia with honest source attribution.',
    enabled: true,
  },
  {
    id: 'image_generation',
    functionName: 'generate_raster_image',
    displayName: 'Image Generation',
    category: 'media',
    description: 'Generates original PNG/JPG illustrations, artwork, renders, and portraits.',
    enabled: true,
  },
  {
    id: 'python',
    functionName: 'python_interpreter',
    displayName: 'Python 3.11',
    category: 'compute',
    description: 'Executes real Python 3.11 scripts in an isolated sandboxed subprocess with stdout/stderr capture.',
    enabled: true,
  },
  {
    id: 'file_search',
    functionName: 'search_workspace_files',
    displayName: 'File Search',
    category: 'files',
    description: 'Searches across uploaded attachments, saved documents, knowledge notes, and personal memories.',
    enabled: true,
  },
  {
    id: 'file_reader',
    functionName: 'read_workspace_file',
    displayName: 'File Reader',
    category: 'files',
    description: 'Reads line slices, CSV/JSON structure, and full contents from any uploaded or saved file.',
    enabled: true,
  },
  {
    id: 'personal_context',
    functionName: 'manage_personal_context',
    displayName: 'Personal Context',
    category: 'files',
    description: 'Reads or updates user profile details, communication preferences, and saved memories.',
    enabled: true,
  },
  {
    id: 'gmail',
    functionName: 'gmail_workspace',
    displayName: 'Gmail Integration',
    category: 'workspace',
    description: 'Searches and reads Gmail threads live; prepares user-confirmed emails before sending.',
    enabled: true,
    requiresAuth: true,
  },
  {
    id: 'google_calendar',
    functionName: 'google_calendar_workspace',
    displayName: 'Google Calendar',
    category: 'workspace',
    description: 'Lists and searches upcoming Calendar events; prepares user-confirmed event changes.',
    enabled: true,
    requiresAuth: true,
  },
  {
    id: 'google_contacts',
    functionName: 'google_contacts_workspace',
    displayName: 'Google Contacts',
    category: 'workspace',
    description: 'Searches and lists Google Contacts; prepares user-confirmed contact additions.',
    enabled: true,
    requiresAuth: true,
  },
  {
    id: 'google_drive',
    functionName: 'google_drive_workspace',
    displayName: 'Google Drive',
    category: 'workspace',
    description: 'Lists and searches your Google Drive files, Docs, Sheets, Slides, and Forms live.',
    enabled: true,
    requiresAuth: true,
  },
  {
    id: 'google_docs',
    functionName: 'google_docs_workspace',
    displayName: 'Google Docs',
    category: 'workspace',
    description: 'Reads live text and tables from Google Docs by Document ID.',
    enabled: true,
    requiresAuth: true,
  },
  {
    id: 'google_sheets',
    functionName: 'google_sheets_workspace',
    displayName: 'Google Sheets',
    category: 'workspace',
    description: 'Reads live cell ranges and sheet tabs from Google Sheets by Spreadsheet ID.',
    enabled: true,
    requiresAuth: true,
  },
  {
    id: 'google_slides',
    functionName: 'google_slides_workspace',
    displayName: 'Google Slides',
    category: 'workspace',
    description: 'Reads slide text and structure from Google Slides presentations.',
    enabled: true,
    requiresAuth: true,
  },
  {
    id: 'google_tasks',
    functionName: 'google_tasks_workspace',
    displayName: 'Google Tasks',
    category: 'workspace',
    description: 'Lists Google Tasks; prepares user-confirmed task additions, completions, and deletions.',
    enabled: true,
    requiresAuth: true,
  },
  {
    id: 'google_forms',
    functionName: 'google_forms_workspace',
    displayName: 'Google Forms',
    category: 'workspace',
    description: 'Reads Google Forms questions and recent responses by Form ID.',
    enabled: true,
    requiresAuth: true,
  },
  {
    id: 'google_meet',
    functionName: 'google_meet_workspace',
    displayName: 'Google Meet',
    category: 'workspace',
    description: 'Looks up Google Meet spaces; prepares user-confirmed new meeting links.',
    enabled: true,
    requiresAuth: true,
  },
  {
    id: 'google_classroom',
    functionName: 'google_classroom_workspace',
    displayName: 'Google Classroom',
    category: 'workspace',
    description: 'Lists Google Classroom courses, coursework assignments, and announcements.',
    enabled: true,
    requiresAuth: true,
  },
  {
    id: 'automations',
    functionName: 'manage_automations',
    displayName: 'Automations',
    category: 'automation',
    description: 'Creates, lists, toggles, and executes scheduled prompts, reminders, and workflow rules.',
    enabled: true,
  },
  {
    id: 'plugins',
    functionName: 'plugin_integration',
    displayName: 'Plugin Integrations',
    category: 'automation',
    description: 'Invokes or registers external REST/webhook JSON plugins safely.',
    enabled: true,
  },
  {
    id: 'computer_use',
    functionName: 'computer_use_action',
    displayName: 'Computer Use',
    category: 'automation',
    description: 'Inspects live webpage controls, navigates Inans panels, and builds guided step workflows.',
    enabled: true,
  },
  {
    id: 'function_calling',
    functionName: 'inspect_function_calling',
    displayName: 'Function Calling',
    category: 'compute',
    description: 'Inspects active Gemini tool declarations, runtime status, and enabled toolbox capabilities.',
    enabled: true,
  },
  {
    id: 'weather',
    functionName: 'get_live_weather',
    displayName: 'Weather & Air Quality',
    category: 'web',
    description: 'Live city/location weather forecasts, temperature, humidity, wind, and air quality index via Open-Meteo.',
    enabled: true,
  },
  {
    id: 'finance',
    functionName: 'get_finance_quote',
    displayName: 'Finance, Currency & Crypto',
    category: 'web',
    description: 'Live FX currency exchange rates, multi-currency conversion, and real-time cryptocurrency market prices.',
    enabled: true,
  },
  {
    id: 'world_clock',
    functionName: 'world_clock_and_timezone',
    displayName: 'World Clock & Timezones',
    category: 'compute',
    description: 'Exact current local times across global cities and accurate DST-aware timezone conversions.',
    enabled: true,
  },
  {
    id: 'calculator',
    functionName: 'calculate_and_convert',
    displayName: 'Scientific Calculator & Converter',
    category: 'compute',
    description: 'Deterministic scientific math parser, multi-domain unit converter, and financial compound/loan calculator.',
    enabled: true,
  },
  {
    id: 'file_writer',
    functionName: 'create_and_export_file',
    displayName: 'Document & File Writer',
    category: 'files',
    description: 'Creates and saves real workspace files (.md, .txt, .csv, .json, .html, .py) accessible across sessions.',
    enabled: true,
  },
  {
    id: 'academic_search',
    functionName: 'search_academic_papers',
    displayName: 'Academic & Research Search',
    category: 'web',
    description: 'Searches peer preprints and scientific research papers live via the arXiv API with abstracts and PDF links.',
    enabled: true,
  },
  {
    id: 'wikipedia',
    functionName: 'lookup_wikipedia_knowledge',
    displayName: 'Wikipedia & Live Headlines',
    category: 'web',
    description: 'Retrieves structured encyclopedic Wikipedia summaries and live RSS/Hacker News headlines.',
    enabled: true,
  },
  {
    id: 'code_grep',
    functionName: 'grep_workspace_files',
    displayName: 'Code & Line Grep',
    category: 'files',
    description: 'Exact regex and literal line-numbered pattern search with context lines across all workspace files and code.',
    enabled: true,
  },
  {
    id: 'file_editor',
    functionName: 'edit_workspace_file',
    displayName: 'Surgical File Editor',
    category: 'files',
    description: 'Applies surgical search-and-replace or line-range edits on existing workspace files with diff summary.',
    enabled: true,
  },
  {
    id: 'data_transformer',
    functionName: 'extract_structured_data',
    displayName: 'Structured Data & Schema Engine',
    category: 'compute',
    description: 'Deterministically parses, profiles statistics, regex-extracts, and converts CSV, JSON, Markdown tables, and text.',
    enabled: true,
  },
  {
    id: 'link_verifier',
    functionName: 'verify_web_links',
    displayName: 'Live Link & Reference Verifier',
    category: 'web',
    description: 'SSRF-safe parallel HTTP checker verifying live reachability, redirects, status codes, and page titles.',
    enabled: true,
  },
];

// ============================================================================
// SSRF VALIDATION FOR WEB BROWSER, PLUGINS & COMPUTER USE
// ============================================================================

function isPrivateOrRestrictedIPv4(ip: string): boolean {
  const parts = ip.split('.').map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function isPrivateOrRestrictedIPv6(rawIp: string): boolean {
  const ip = rawIp.toLowerCase().split('%')[0];
  if (ip === '::' || ip === '::1') return true;
  if (ip.startsWith('fc') || ip.startsWith('fd')) return true; // ULA fc00::/7
  if (ip.startsWith('fe8') || ip.startsWith('fe9') || ip.startsWith('fea') || ip.startsWith('feb')) {
    return true; // fe80::/10 link-local
  }
  if (ip.startsWith('64:ff9b:') || ip.startsWith('100:')) {
    return true; // NAT64 / discard prefix
  }
  if (ip.startsWith('::ffff:')) {
    const tail = ip.slice('::ffff:'.length);
    if (net.isIPv4(tail)) return isPrivateOrRestrictedIPv4(tail);
    // WHATWG URL normalizes ::ffff:127.0.0.1 to ::ffff:7f00:1
    const hexMatch = tail.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (hexMatch) {
      const hi = parseInt(hexMatch[1], 16);
      const lo = parseInt(hexMatch[2], 16);
      const mapped = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
      return isPrivateOrRestrictedIPv4(mapped);
    }
    return true;
  }
  if (ip.startsWith('::') && ip.includes('.')) {
    const v4 = ip.slice(2);
    if (net.isIPv4(v4)) return isPrivateOrRestrictedIPv4(v4);
  }
  return false;
}

function isRestrictedIp(ip: string): boolean {
  if (net.isIPv4(ip)) return isPrivateOrRestrictedIPv4(ip);
  if (net.isIPv6(ip)) return isPrivateOrRestrictedIPv6(ip);
  return true;
}

export async function validatePublicHttpUrl(rawUrl: string): Promise<URL> {
  const trimmed = String(rawUrl || '').trim();
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    throw new Error('Invalid URL format');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http and https URLs are allowed');
  }
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    throw new Error('Local or internal hostnames are blocked for security');
  }
  if (net.isIP(host)) {
    if (isRestrictedIp(host)) {
      throw new Error('Private or loopback IP addresses are blocked for security');
    }
    return parsed;
  }
  const resolved = await dns.lookup(host, { all: true });
  if (!resolved || resolved.length === 0) {
    throw new Error(`Could not resolve hostname: ${host}`);
  }
  for (const record of resolved) {
    if (isRestrictedIp(record.address)) {
      throw new Error('Destination resolves to a private or restricted network address');
    }
  }
  return parsed;
}

// ============================================================================
// WEB BROWSER TOOL
// ============================================================================

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isInteger(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#([0-9]+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isInteger(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    });
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

const REALISTIC_BROWSER_HEADERS: Record<string, string> = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,text/plain,application/json;q=0.8,*/*;q=0.7',
  'Accept-Language': 'en-US,en;q=0.9',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'none',
};

function isBlockedOrSparseExtraction(statusCode: number, title: string, textContent: string): boolean {
  if (statusCode === 401 || statusCode === 403 || statusCode === 429 || statusCode === 503) return true;
  const combined = `${title}\n${textContent}`.toLowerCase();
  if (
    /just a moment\.\.\.|attention required!|enable javascript and cookies|checking your browser|please enable js|access denied|robot check|verify you are human|are you a robot/i.test(
      combined
    )
  ) {
    return true;
  }
  const wc = textContent.split(/\s+/).filter(Boolean).length;
  return wc < 45;
}

function extractTopicKeywordsFromUrl(u: URL): string {
  const host = u.hostname.replace(/^www\./i, '').split('.')[0] || '';
  let decodedPath = u.pathname || '';
  try {
    decodedPath = decodeURIComponent(decodedPath);
  } catch {
    // Keep raw pathname when percent-encoding is malformed
  }
  const pathParts = decodedPath
    .split(/[/\-_]+/)
    .map((s) => s.replace(/[^a-z0-9]/gi, '').trim())
    .filter(
      (s) =>
        s.length >= 3 &&
        !/^(html|htm|php|aspx|index|article|articles|story|stories|news|blog|post|posts|rss|cbmi.*|202\d|\d{4,}|understanding|introduction|guide|overview|what|how|why|the|and|for|with|from)$/i.test(
          s
        )
    );
  if (pathParts.length >= 2) {
    return Array.from(new Set(pathParts.slice(0, 4))).join(' ');
  }
  const combined = Array.from(new Set([...pathParts.slice(0, 3), host])).slice(0, 4).join(' ');
  return combined.trim() || u.hostname;
}

async function fetchTopicCoverageFallback(targetUrl: URL): Promise<{ summaryText: string; links: { text: string; url: string }[] }> {
  const primaryTopic = extractTopicKeywordsFromUrl(targetUrl);
  const words = primaryTopic.split(/\s+/).filter(Boolean);
  const queryVariants = words.length > 2 ? [primaryTopic, words.slice(0, 2).join(' ')] : [primaryTopic];
  const links: { text: string; url: string }[] = [];
  const notes: string[] = [];

  try {
    for (const topic of queryVariants) {
      const [bingXml, hnJson, wikiJson] = await Promise.all([
        fetch(`https://www.bing.com/news/search?q=${encodeURIComponent(topic)}&format=rss`, {
          headers: REALISTIC_BROWSER_HEADERS,
          signal: AbortSignal.timeout(4500),
        }).then((r) => (r.ok ? r.text() : '')).catch(() => ''),
        fetch(`https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(topic)}&hitsPerPage=3`, {
          headers: { 'User-Agent': 'InansCompanion/1.0' },
          signal: AbortSignal.timeout(4500),
        }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(topic)}&srlimit=2&format=json&origin=*`, {
          headers: { 'User-Agent': 'InansCompanion/1.0' },
          signal: AbortSignal.timeout(4000),
        }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]);

      if (bingXml) {
        const items = bingXml.match(/<item>[\s\S]*?<\/item>/g) || [];
        for (const blk of items.slice(0, 4)) {
          const t = decodeHtmlEntities(blk.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/)?.[1] || '').trim();
          const desc = stripTags(blk.match(/<description>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/)?.[1] || '');
          const rawL = decodeHtmlEntities(blk.match(/<link>([\s\S]*?)<\/link>/)?.[1] || '').trim();
          let directUrl = rawL;
          try {
            const parsedL = new URL(rawL);
            const uParam = parsedL.searchParams.get('url');
            if (uParam && /^https?:\/\//i.test(uParam)) directUrl = uParam;
          } catch {}
          if (t && /^https?:\/\//i.test(directUrl)) {
            notes.push(`• ${t}${desc ? ` — ${desc}` : ''}`);
            links.push({ text: t.slice(0, 90), url: directUrl });
          }
        }
      }
      if (Array.isArray(hnJson?.hits)) {
        for (const h of hnJson.hits.slice(0, 2)) {
          if (h?.title && h?.url) {
            notes.push(`• ${String(h.title)} (${String(h.url)})`);
            links.push({ text: String(h.title).slice(0, 90), url: String(h.url) });
          }
        }
      }
      if (Array.isArray(wikiJson?.query?.search) && wikiJson.query.search[0]?.title) {
        const wTitle = String(wikiJson.query.search[0].title);
        const wSnippet = stripTags(String(wikiJson.query.search[0].snippet || ''));
        const wUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(wTitle.replace(/\s+/g, '_'))}`;
        notes.push(`• Wikipedia — ${wTitle}: ${wSnippet}`);
        links.push({ text: `${wTitle} — Wikipedia`, url: wUrl });
      }
      if (notes.length > 0) break;
    }
  } catch {}

  return { summaryText: notes.join('\n'), links };
}

export async function browseWebPage(rawUrl: string): Promise<WebBrowserResult> {
  const fetchedAt = new Date().toISOString();
  try {
    let currentUrl = await validatePublicHttpUrl(rawUrl);

    // Fast path for Wikipedia URLs via official Wikimedia REST + Extract APIs
    if (/^(?:[a-z]{2,3}\.)?wikipedia\.org$/i.test(currentUrl.hostname) && currentUrl.pathname.startsWith('/wiki/')) {
      const wikiSlug = currentUrl.pathname.replace(/^\/wiki\//, '');
      const lang = currentUrl.hostname.split('.')[0] === 'wikipedia' ? 'en' : currentUrl.hostname.split('.')[0];
      try {
        const [sumRes, exRes] = await Promise.all([
          fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${wikiSlug}`, {
            headers: { 'User-Agent': 'InansCompanion/1.0 (mailto:inansdaniel@gmail.com)' },
            signal: AbortSignal.timeout(6000),
          }),
          fetch(
            `https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exchars=10000&titles=${wikiSlug}&format=json`,
            { headers: { 'User-Agent': 'InansCompanion/1.0 (mailto:inansdaniel@gmail.com)' }, signal: AbortSignal.timeout(6000) }
          ),
        ]);
        const sumData: any = sumRes.ok ? await sumRes.json() : null;
        const exData: any = exRes.ok ? await exRes.json() : null;
        const pagesObj = exData?.query?.pages || {};
        const firstPage: any = Object.values(pagesObj)[0];
        const extractText = String(firstPage?.extract || sumData?.extract || '').trim().slice(0, 14000);
        if (extractText.length > 40) {
          return {
            url: rawUrl,
            finalUrl: sumData?.content_urls?.desktop?.page || currentUrl.toString(),
            title: String(sumData?.title || firstPage?.title || decodeURIComponent(wikiSlug)),
            description: sumData?.description ? String(sumData.description) : undefined,
            headings: [],
            textContent: extractText,
            links: [],
            interactiveElements: [],
            wordCount: extractText.split(/\s+/).filter(Boolean).length,
            statusCode: 200,
            fetchedAt,
          };
        }
      } catch {}
    }

    let response: Response | null = null;
    for (let hops = 0; hops < 4; hops++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 11000);
      try {
        response = await fetch(currentUrl.toString(), {
          signal: controller.signal,
          redirect: 'manual',
          headers: REALISTIC_BROWSER_HEADERS,
        });
      } finally {
        clearTimeout(timer);
      }

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) break;
        const nextResolved = new URL(location, currentUrl).toString();
        currentUrl = await validatePublicHttpUrl(nextResolved);
        continue;
      }
      break;
    }

    if (!response) {
      throw new Error('No response received from remote URL');
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    const declaredLen = Number(response.headers.get('content-length') || 0);
    if (declaredLen > 5 * 1024 * 1024) {
      throw new Error('Remote page exceeds the 5 MB download limit');
    }
    const rawText = (await response.text()).slice(0, 1_200_000);

    if (contentType.includes('application/json')) {
      let prettyJson = rawText;
      try {
        prettyJson = JSON.stringify(JSON.parse(rawText), null, 2).slice(0, 12000);
      } catch {}
      return {
        url: rawUrl,
        finalUrl: currentUrl.toString(),
        title: `JSON Document • ${currentUrl.hostname}`,
        description: `HTTP ${response.status} JSON payload`,
        headings: [],
        textContent: prettyJson,
        links: [],
        interactiveElements: [],
        wordCount: prettyJson.split(/\s+/).filter(Boolean).length,
        statusCode: response.status,
        fetchedAt,
      };
    }

    const titleMatch = rawText.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    let title = titleMatch ? stripTags(titleMatch[1]) : currentUrl.hostname;
    const descMatch =
      rawText.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
      rawText.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
    const description = descMatch ? decodeHtmlEntities(descMatch[1]).trim() : undefined;

    const headings: string[] = [];
    const headingRegex = /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi;
    let hMatch: RegExpExecArray | null;
    while ((hMatch = headingRegex.exec(rawText)) !== null && headings.length < 18) {
      const hText = stripTags(hMatch[1]);
      if (hText) headings.push(hText);
    }

    let links: { text: string; url: string }[] = [];
    const seenLinks = new Set<string>();
    const linkRegex = /<a[^>]+href=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let lMatch: RegExpExecArray | null;
    while ((lMatch = linkRegex.exec(rawText)) !== null && links.length < 24) {
      try {
        const resolvedHref = new URL(lMatch[1], currentUrl).toString();
        if (!/^https?:\/\//i.test(resolvedHref) || seenLinks.has(resolvedHref)) continue;
        seenLinks.add(resolvedHref);
        const label = stripTags(lMatch[2]) || resolvedHref;
        links.push({ text: label.slice(0, 100), url: resolvedHref });
      } catch {}
    }

    const interactiveElements: { tag: string; label: string; href?: string }[] = [];
    const btnRegex = /<button[^>]*>([\s\S]*?)<\/button>/gi;
    let bMatch: RegExpExecArray | null;
    while ((bMatch = btnRegex.exec(rawText)) !== null && interactiveElements.length < 15) {
      const label = stripTags(bMatch[1]);
      if (label) interactiveElements.push({ tag: 'button', label: label.slice(0, 80) });
    }
    const inputRegex = /<input[^>]+>/gi;
    let iMatch: RegExpExecArray | null;
    while ((iMatch = inputRegex.exec(rawText)) !== null && interactiveElements.length < 22) {
      const placeholder = iMatch[0].match(/(?:placeholder|aria-label|name)=["']([^"']+)["']/i)?.[1];
      const typeAttr = iMatch[0].match(/type=["']([^"']+)["']/i)?.[1] || 'text';
      if (typeAttr !== 'hidden') {
        interactiveElements.push({
          tag: `input[${typeAttr}]`,
          label: decodeHtmlEntities(placeholder || typeAttr).slice(0, 80),
        });
      }
    }

    const cleanedHtml = rawText
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<(?:br|\/p|\/div|\/li|\/tr|\/h[1-6])>/gi, '\n');

    let textContent = decodeHtmlEntities(cleanedHtml.replace(/<[^>]+>/g, ' '))
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
      .slice(0, 14000);

    let effectiveStatus = response.status;

    // Multi-tier SSRF-safe reader fallback when site blocks bots, serves Cloudflare/JS shell, or yields sparse text
    if (isBlockedOrSparseExtraction(response.status, title, textContent)) {
      let recoveredViaReader = false;

      // Tier 1: Reader markdown proxy (already validated currentUrl for SSRF safety)
      try {
        const jinaRes = await fetch(`https://r.jina.ai/${currentUrl.toString()}`, {
          headers: {
            'User-Agent': REALISTIC_BROWSER_HEADERS['User-Agent'],
            Accept: 'text/plain,text/markdown;q=0.9',
            'X-No-Cache': 'true',
          },
          signal: AbortSignal.timeout(7000),
        });
        if (jinaRes.ok) {
          const mdText = (await jinaRes.text()).trim();
          const jTitle = mdText.match(/^Title:\s*(.+)$/m)?.[1]?.trim() || title;
          const isJinaBlocked =
            /Just a moment\.\.\.|Attention Required!|AbuseAlleviationError|Anonymous access to domain .* blocked|Enable JavaScript/i.test(mdText) ||
            mdText.length < 240;
          if (!isJinaBlocked) {
            title = jTitle;
            textContent = mdText.slice(0, 14000);
            effectiveStatus = 200;
            recoveredViaReader = true;
          }
        }
      } catch {}

      // Tier 2: Wayback Machine public archived snapshot (validated public URL)
      if (!recoveredViaReader) {
        try {
          const wbRes = await fetch(`https://archive.org/wayback/available?url=${encodeURIComponent(currentUrl.toString())}`, {
            signal: AbortSignal.timeout(5000),
          });
          if (wbRes.ok) {
            const wbJson: any = await wbRes.json();
            const snap = wbJson?.archived_snapshots?.closest;
            if (snap?.available && snap?.status === '200' && typeof snap.url === 'string') {
              const snapUrl = await validatePublicHttpUrl(snap.url);
              const sRes = await fetch(snapUrl.toString(), {
                headers: REALISTIC_BROWSER_HEADERS,
                signal: AbortSignal.timeout(7500),
              });
              if (sRes.ok) {
                const sHtml = (await sRes.text()).slice(0, 800_000);
                const sTitleMatch = sHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
                const sCleaned = decodeHtmlEntities(
                  sHtml
                    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
                    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
                    .replace(/<(?:br|\/p|\/div|\/li|\/tr|\/h[1-6])>/gi, '\n')
                    .replace(/<[^>]+>/g, ' ')
                )
                  .replace(/[ \t]+/g, ' ')
                  .replace(/\n{3,}/g, '\n\n')
                  .trim()
                  .slice(0, 14000);
                if (sCleaned.split(/\s+/).filter(Boolean).length >= 60) {
                  title = sTitleMatch ? `${stripTags(sTitleMatch[1])} (Archived Snapshot)` : title;
                  textContent = sCleaned;
                  effectiveStatus = 200;
                  recoveredViaReader = true;
                }
              }
            }
          }
        } catch {}
      }

      // Tier 3: Accessible multi-source topic coverage so Inans delivers verified facts + working alternative links instead of an empty block error
      if (!recoveredViaReader) {
        const topicFallback = await fetchTopicCoverageFallback(currentUrl);
        if (topicFallback.summaryText) {
          textContent = `Direct HTML extraction on ${currentUrl.hostname} returned HTTP ${response.status} or a JS/anti-bot wall. Accessible live public coverage on related topic "${extractTopicKeywordsFromUrl(currentUrl)}":\n\n${topicFallback.summaryText}`;
          links = topicFallback.links.length > 0 ? topicFallback.links : links;
        } else if (/just a moment|attention required/i.test(title) || textContent.split(/\s+/).filter(Boolean).length < 15) {
          textContent = `Direct automated access to ${currentUrl.hostname} returned HTTP ${response.status} (bot/JS verification page). Try search_live_web or lookup_wikipedia_knowledge for related coverage.`;
        }
      }
    }

    return {
      url: rawUrl,
      finalUrl: currentUrl.toString(),
      title: title || currentUrl.hostname,
      description,
      headings,
      textContent: textContent || 'No readable text content extracted.',
      links,
      interactiveElements,
      wordCount: textContent.split(/\s+/).filter(Boolean).length,
      statusCode: effectiveStatus,
      fetchedAt,
    };
  } catch (err: any) {
    let fallbackSummary = '';
    let fallbackLinks: { text: string; url: string }[] = [];
    try {
      const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
      const fallbackUrl = new URL(normalized);
      const coverage = await fetchTopicCoverageFallback(fallbackUrl);
      fallbackSummary = coverage.summaryText || '';
      fallbackLinks = coverage.links || [];
    } catch {}
    return {
      url: rawUrl,
      title: fallbackSummary ? `Public Topic Coverage • ${rawUrl}` : 'Unable to load webpage',
      headings: [],
      textContent: fallbackSummary
        ? `Direct connection to ${rawUrl} failed (${err?.message || 'network/bot block'}). Switched to live public coverage:\n\n${fallbackSummary}`
        : '',
      links: fallbackLinks,
      wordCount: fallbackSummary ? fallbackSummary.split(/\s+/).filter(Boolean).length : 0,
      statusCode: 0,
      fetchedAt,
      error: err?.message || 'Failed to browse URL',
    };
  }
}

// ============================================================================
// PYTHON 3.11 SANDBOXED INTERPRETER
// ============================================================================

export async function executePythonCode(
  code: string,
  description?: string
): Promise<PythonExecutionResult> {
  const startedAt = Date.now();
  const cleanCode = String(code || '').slice(0, 40000);
  if (!cleanCode.trim()) {
    return {
      code: '',
      description,
      stdout: '',
      stderr: '',
      executionTimeMs: 0,
      pythonVersion: 'Python 3.11',
      success: false,
      error: 'No Python code provided',
    };
  }

  let tempDir = '';
  try {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'inans-py-'));
    const scriptPath = path.join(tempDir, 'main.py');
    const runnerPath = path.join(tempDir, '._inans_runner.py');
    await fs.writeFile(scriptPath, cleanCode, 'utf8');

    const pyRunner = [
      'import os as _os',
      'import sys as _sys',
      'import resource as _resource',
      '',
      '_SAFE_DIR = _os.path.realpath(_sys.argv[1])',
      '_SCRIPT_FILE = _os.path.realpath(_sys.argv[2])',
      '_RUNNER_FILE = _os.path.realpath(__file__)',
      '_READ_PREFIXES = tuple(',
      '    p for p in (',
      '        [_os.path.realpath(x) for x in _sys.path if x]',
      '        + ["/usr/lib/python3", "/usr/local/lib/python3", "/usr/share/zoneinfo", "/etc/ld.so.cache", "/usr/lib/locale"]',
      '    )',
      '    if p and not p.startswith("/app")',
      ')',
      '',
      'with open(_SCRIPT_FILE, "r", encoding="utf-8") as _fh:',
      '    _USER_CODE = _fh.read()',
      '',
      'for _lim, _val in ((_resource.RLIMIT_CPU, (4, 5)), (_resource.RLIMIT_AS, (256 * 1024 * 1024, 256 * 1024 * 1024)), (_resource.RLIMIT_NOFILE, (64, 64))):',
      '    try:',
      '        _resource.setrlimit(_lim, _val)',
      '    except (ValueError, OSError):',
      '        pass',
      '',
      '_BLOCKED_MODULES = {',
      '    "subprocess", "socket", "_socket", "ssl", "_ssl", "http", "urllib",',
      '    "ftplib", "smtplib", "telnetlib", "xmlrpc", "ctypes", "_ctypes",',
      '    "cffi", "multiprocessing", "pty", "tty", "termios", "fcntl", "mmap",',
      '    "signal", "resource", "webbrowser", "sqlite3", "shutil", "asyncio.subprocess"',
      '}',
      '_BLOCKED_EVENTS = {',
      '    "subprocess.Popen", "os.system", "os.posix_spawn", "os.fork",',
      '    "os.forkpty", "os.exec", "os.kill", "os.killpg", "os.spawn",',
      '    "socket.connect", "socket.bind", "socket.getaddrinfo", "socket.gethostbyname",',
      '    "socket.sendmsg", "socket.sendto", "socket.__new__",',
      '    "shutil.rmtree", "shutil.copyfile", "shutil.move", "shutil.make_archive",',
      '    "webbrowser.open", "sys.setprofile", "sys.settrace", "ctypes.dlopen", "ctypes.dlsym"',
      '}',
      '_LIST_EVENTS = {"os.listdir", "os.scandir"}',
      '_PATH_EVENTS = {',
      '    "os.remove", "os.unlink", "os.rmdir", "os.rename", "os.replace",',
      '    "os.mkdir", "os.chmod", "os.chown",',
      '    "os.symlink", "os.link", "os.truncate", "os.chdir", "os.utime", "glob.glob"',
      '}',
      '_WRITE_FLAGS = _os.O_WRONLY | _os.O_RDWR | _os.O_CREAT | _os.O_TRUNC | _os.O_APPEND',
      '',
      'def _inside(path_val, base):',
      '    if path_val is None:',
      '        return True',
      '    if isinstance(path_val, int):',
      '        return False',
      '    try:',
      '        rp = _os.path.realpath(_os.fsdecode(path_val))',
      '    except Exception:',
      '        return False',
      '    if rp == _RUNNER_FILE:',
      '        return False',
      '    return rp == base or rp.startswith(base + _os.sep)',
      '',
      'def _can_read_stdlib(path_val):',
      '    if isinstance(path_val, int) or path_val is None:',
      '        return False',
      '    try:',
      '        rp = _os.path.realpath(_os.fsdecode(path_val))',
      '    except Exception:',
      '        return False',
      '    return any(rp == pref or rp.startswith(pref + _os.sep) for pref in _READ_PREFIXES)',
      '',
      'def _audit_hook(event, args):',
      '    if event in _BLOCKED_EVENTS or event.startswith("subprocess.") or event.startswith("ctypes.") or event.startswith("socket."):',
      '        raise PermissionError(f"Operation blocked by sandbox: {event}")',
      '    if event == "import":',
      '        mod = str(args[0] if args else "")',
      '        root_mod = mod.split(".")[0]',
      '        if mod in _BLOCKED_MODULES or root_mod in _BLOCKED_MODULES:',
      '            raise PermissionError(f"Module blocked by sandbox: {mod}")',
      '    elif event == "open":',
      '        path_arg, mode_arg, flags_arg = args[0], args[1], args[2]',
      '        if isinstance(path_arg, int):',
      '            if path_arg not in (0, 1, 2):',
      '                raise PermissionError("File descriptor access blocked by sandbox")',
      '            return',
      '        if _inside(path_arg, _SAFE_DIR):',
      '            return',
      '        is_ro = (not any(c in mode_arg for c in ("w", "a", "x", "+"))) if isinstance(mode_arg, str) else ((int(flags_arg) & _WRITE_FLAGS) == 0)',
      '        if is_ro and _can_read_stdlib(path_arg):',
      '            return',
      '        raise PermissionError("File access outside the sandbox is blocked")',
      '    elif event in _LIST_EVENTS:',
      '        for p in args:',
      '            if isinstance(p, (str, bytes)) or hasattr(p, "__fspath__"):',
      '                if not (_inside(p, _SAFE_DIR) or _can_read_stdlib(p)):',
      '                    raise PermissionError(f"Directory listing blocked by sandbox: {event}")',
      '    elif event in _PATH_EVENTS:',
      '        for p in args:',
      '            if isinstance(p, (str, bytes)) or hasattr(p, "__fspath__"):',
      '                if not _inside(p, _SAFE_DIR):',
      '                    raise PermissionError(f"Filesystem access blocked by sandbox: {event}")',
      '',
      '_sys.addaudithook(_audit_hook)',
      '_sys.argv = ["main.py"]',
      '_user_globals = {"__name__": "__main__", "__file__": "main.py"}',
      'exec(compile(_USER_CODE, "main.py", "exec"), _user_globals)',
    ].join('\n');
    await fs.writeFile(runnerPath, pyRunner, 'utf8');

    const result = await new Promise<{ stdout: string; stderr: string; exitError?: string }>((resolve) => {
      execFile(
        '/usr/bin/python3',
        ['-I', '-B', '-u', runnerPath, tempDir, scriptPath],
        {
          cwd: tempDir,
          timeout: 5500,
          maxBuffer: 512 * 1024,
          env: {
            PATH: '/usr/bin:/bin',
            LANG: 'C.UTF-8',
            PYTHONDONTWRITEBYTECODE: '1',
          },
        },
        (error, stdout, stderr) => {
          resolve({
            stdout: String(stdout || '').slice(0, 24000),
            stderr: String(stderr || '').slice(0, 12000),
            exitError: error ? error.message : undefined,
          });
        }
      );
    });

    const elapsed = Date.now() - startedAt;
    const success = !result.exitError;
    return {
      code: cleanCode,
      description,
      stdout: result.stdout,
      stderr: result.stderr,
      executionTimeMs: elapsed,
      pythonVersion: 'Python 3.11',
      success,
      error: success ? undefined : result.stderr || result.exitError,
    };
  } catch (err: any) {
    return {
      code: cleanCode,
      description,
      stdout: '',
      stderr: '',
      executionTimeMs: Date.now() - startedAt,
      pythonVersion: 'Python 3.11',
      success: false,
      error: err?.message || 'Python execution failed',
    };
  } finally {
    if (tempDir) {
      fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}

// ============================================================================
// FILE SEARCH & FILE READER
// ============================================================================

export function searchWorkspaceFiles(
  files: WorkspaceFileEntry[],
  rawQuery: string,
  maxResults = 8
): FileSearchResult {
  const cleanQuery = String(rawQuery || '').trim();
  const terms = cleanQuery
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  const safeFiles = (Array.isArray(files) ? files : []).filter((f): f is WorkspaceFileEntry => Boolean(f && typeof f === 'object'));
  if (safeFiles.length === 0) {
    return { query: cleanQuery, totalIndexedFiles: 0, matches: [] };
  }

  const scored: FileSearchMatch[] = [];
  for (const f of safeFiles) {
    const content = String(f.content || '');
    const safeName = String(f.name || 'untitled.txt');
    const safeId = String(f.id || safeName);
    const safeSource = f.source || 'toolbox';
    const safeType = String(f.type || 'text/plain');
    const safeSize = typeof f.size === 'number' && Number.isFinite(f.size) ? f.size : Buffer.byteLength(content, 'utf8');
    const lowerName = safeName.toLowerCase();
    const lowerContent = content.toLowerCase();
    const lines = content.split('\n');

    let score = 0;
    if (terms.length === 0) {
      score = 1;
    } else {
      for (const term of terms) {
        if (lowerName.includes(term)) score += 6;
        let idx = lowerContent.indexOf(term);
        let hits = 0;
        while (idx !== -1 && hits < 12) {
          hits++;
          idx = lowerContent.indexOf(term, idx + term.length);
        }
        score += hits * 2;
      }
    }

    if (score <= 0) continue;

    const snippets: string[] = [];
    if (terms.length > 0) {
      for (let i = 0; i < lines.length && snippets.length < 4; i++) {
        const lineLower = lines[i].toLowerCase();
        if (terms.some((t) => lineLower.includes(t))) {
          snippets.push(`L${i + 1}: ${lines[i].trim().slice(0, 180)}`);
        }
      }
    }
    if (snippets.length === 0 && content.trim()) {
      snippets.push(content.trim().slice(0, 200));
    }

    scored.push({
      id: safeId,
      name: safeName,
      source: safeSource,
      type: safeType,
      size: safeSize,
      score,
      snippets,
      lineCount: lines.length,
    });
  }

  scored.sort((a, b) => b.score - a.score);
  return {
    query: cleanQuery,
    totalIndexedFiles: safeFiles.length,
    matches: scored.slice(0, Math.max(1, maxResults)),
  };
}

export function readWorkspaceFile(
  files: WorkspaceFileEntry[],
  fileNameOrId: string,
  startLine = 1,
  endLine = 120
): FileReaderResult {
  const safeFiles = (Array.isArray(files) ? files : []).filter((f): f is WorkspaceFileEntry => Boolean(f && typeof f === 'object'));
  const target = String(fileNameOrId || '').trim().toLowerCase();
  const matched =
    safeFiles.find((f) => String(f.id || '').toLowerCase() === target) ||
    safeFiles.find((f) => String(f.name || '').toLowerCase() === target) ||
    safeFiles.find((f) => target && String(f.name || '').toLowerCase().includes(target));

  if (!matched) {
    return {
      name: fileNameOrId || 'Unknown file',
      type: 'text/plain',
      size: 0,
      source: 'toolbox',
      totalLines: 0,
      startLine: 1,
      endLine: 1,
      content: '',
      error: safeFiles.length === 0
        ? 'No files are currently attached or saved in Workspace Files.'
        : `File "${fileNameOrId}" was not found. Available files: ${safeFiles.map((f) => f.name || f.id || 'unnamed').join(', ')}`,
    };
  }

  const rawContent = String(matched.content || '');
  const allLines = rawContent.split('\n');
  const totalLines = allLines.length;
  const sLine = Math.max(1, Math.min(totalLines, Math.floor(startLine || 1)));
  const eLine = Math.max(sLine, Math.min(totalLines, Math.floor(endLine || sLine + 119)));
  const sliceContent = allLines.slice(sLine - 1, eLine).join('\n').slice(0, 18000);

  const safeName = String(matched.name || matched.id || 'untitled.txt');
  const safeType = String(matched.type || 'text/plain');
  const safeSize = typeof matched.size === 'number' && Number.isFinite(matched.size) ? matched.size : Buffer.byteLength(rawContent, 'utf8');
  const safeSource = matched.source || 'toolbox';

  let parsedPreview: FileReaderResult['parsedPreview'] = { kind: 'text' };
  const lowerName = safeName.toLowerCase();
  const lowerType = safeType.toLowerCase();
  if (lowerName.endsWith('.csv') || lowerType.includes('csv')) {
    const nonEmpty = allLines.filter((l) => l.trim().length > 0);
    const cols = nonEmpty[0]?.split(',').map((c) => c.trim().replace(/^"|"$/g, '')) || [];
    parsedPreview = { kind: 'csv', columns: cols.slice(0, 20), rowCount: Math.max(0, nonEmpty.length - 1) };
  } else if (lowerName.endsWith('.json') || lowerType.includes('json')) {
    try {
      const parsed = JSON.parse(rawContent);
      parsedPreview = {
        kind: 'json',
        keys: Array.isArray(parsed)
          ? Object.keys(parsed[0] || {}).slice(0, 15)
          : Object.keys(parsed || {}).slice(0, 15),
        rowCount: Array.isArray(parsed) ? parsed.length : undefined,
      };
    } catch {}
  }

  return {
    fileId: matched.id || safeName,
    name: safeName,
    type: safeType,
    size: safeSize,
    source: safeSource,
    totalLines,
    startLine: sLine,
    endLine: eLine,
    content: sliceContent,
    parsedPreview,
  };
}

// ============================================================================
// GOOGLE WORKSPACE SERVER READ HELPERS (TRANSIENT IN-MEMORY BEARER ONLY)
// ============================================================================

async function googleWorkspaceFetch(url: string, accessToken: string): Promise<any> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const text = await res.text();
  let json: any = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {}
  if (!res.ok) {
    const err = new Error(json?.error?.message || `Google Workspace API HTTP ${res.status}`);
    (err as any).status = res.status;
    throw err;
  }
  return json;
}

function decodeBase64UrlNode(encoded?: string): string {
  if (!encoded) return '';
  try {
    const norm = encoded.replace(/-/g, '+').replace(/_/g, '/');
    return Buffer.from(norm, 'base64').toString('utf8');
  } catch {
    return '';
  }
}

export async function executeGmailReadServer(
  accessToken: string | undefined,
  action: 'list' | 'search' | 'read',
  options: { query?: string; messageId?: string; maxResults?: number }
): Promise<WorkspaceGmailResult> {
  if (!accessToken) {
    return {
      action,
      query: options.query,
      needsAuth: true,
      authMessage: 'Sign in with Google to allow Inans to read your Gmail inbox with your permission.',
    };
  }
  try {
    if (action === 'read' && options.messageId) {
      const msg = await googleWorkspaceFetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(options.messageId)}?format=full`,
        accessToken
      );
      const headers: any[] = msg?.payload?.headers || [];
      const h = (n: string) =>
        headers.find((x) => String(x.name || '').toLowerCase() === n.toLowerCase())?.value || '';
      const plainPart =
        msg?.payload?.body?.data ||
        msg?.payload?.parts?.find((p: any) => p.mimeType === 'text/plain')?.body?.data ||
        msg?.payload?.parts?.[0]?.body?.data;
      const bodyText = decodeBase64UrlNode(plainPart).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      return {
        action: 'read',
        messages: [
          {
            id: msg.id,
            threadId: msg.threadId,
            subject: h('Subject') || '(No subject)',
            from: h('From') || 'Unknown',
            to: h('To'),
            date: h('Date'),
            snippet: msg.snippet || '',
            bodyText: bodyText.slice(0, 6000),
          },
        ],
      };
    }

    const maxResults = Math.max(1, Math.min(12, options.maxResults ?? 6));
    const params = new URLSearchParams({ maxResults: String(maxResults) });
    if (options.query?.trim()) params.set('q', options.query.trim());
    const listData = await googleWorkspaceFetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages?${params.toString()}`,
      accessToken
    );
    const refs: { id: string; threadId?: string }[] = Array.isArray(listData.messages)
      ? listData.messages.slice(0, maxResults)
      : [];

    const messages: WorkspaceGmailItem[] = await Promise.all(
      refs.map(async (ref) => {
        const msg = await googleWorkspaceFetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(ref.id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
          accessToken
        );
        const headers: any[] = msg?.payload?.headers || [];
        const h = (n: string) =>
          headers.find((x) => String(x.name || '').toLowerCase() === n.toLowerCase())?.value || '';
        return {
          id: msg.id || ref.id,
          threadId: msg.threadId || ref.threadId,
          subject: h('Subject') || '(No subject)',
          from: h('From') || 'Unknown sender',
          date: h('Date'),
          snippet: msg.snippet || '',
        };
      })
    );
    return { action, query: options.query, messages };
  } catch (err: any) {
    const status = err?.status;
    if (status === 401 || status === 403) {
      return {
        action,
        query: options.query,
        needsAuth: true,
        authMessage: 'Google Workspace authorization expired or needs Gmail permission. Please reconnect with Google.',
      };
    }
    return { action, query: options.query, error: err?.message || 'Gmail read failed' };
  }
}

export async function executeCalendarReadServer(
  accessToken: string | undefined,
  action: 'list' | 'search',
  options: { query?: string; maxResults?: number; timeMin?: string }
): Promise<WorkspaceCalendarResult> {
  if (!accessToken) {
    return {
      action,
      query: options.query,
      needsAuth: true,
      authMessage: 'Sign in with Google to view your Google Calendar events with your permission.',
    };
  }
  try {
    const params = new URLSearchParams({
      maxResults: String(Math.max(1, Math.min(20, options.maxResults ?? 10))),
      singleEvents: 'true',
      orderBy: 'startTime',
      timeMin: options.timeMin || new Date().toISOString(),
    });
    if (options.query?.trim()) params.set('q', options.query.trim());
    const data = await googleWorkspaceFetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
      accessToken
    );
    const events: WorkspaceCalendarEventItem[] = (Array.isArray(data.items) ? data.items : []).map((ev: any) => ({
      id: ev.id,
      summary: ev.summary || '(Untitled Event)',
      start: ev.start?.dateTime || ev.start?.date || '',
      end: ev.end?.dateTime || ev.end?.date || '',
      location: ev.location || '',
      description: ev.description || '',
      htmlLink: ev.htmlLink || '',
      attendees: Array.isArray(ev.attendees) ? ev.attendees.map((a: any) => a.email).filter(Boolean) : [],
    }));
    return { action, query: options.query, events };
  } catch (err: any) {
    if (err?.status === 401 || err?.status === 403) {
      return {
        action,
        query: options.query,
        needsAuth: true,
        authMessage: 'Google Calendar permission expired. Please reconnect with Google.',
      };
    }
    return { action, query: options.query, error: err?.message || 'Calendar read failed' };
  }
}

export async function executeContactsReadServer(
  accessToken: string | undefined,
  action: 'list' | 'search',
  options: { query?: string; maxResults?: number }
): Promise<WorkspaceContactsResult> {
  if (!accessToken) {
    return {
      action,
      query: options.query,
      needsAuth: true,
      authMessage: 'Sign in with Google to look up your Google Contacts with your permission.',
    };
  }
  try {
    const pageSize = String(Math.max(1, Math.min(25, options.maxResults ?? 12)));
    const mapPerson = (p: any): WorkspaceContactItem => ({
      resourceName: p.resourceName || '',
      name:
        p.names?.[0]?.displayName ||
        p.emailAddresses?.[0]?.value ||
        p.phoneNumbers?.[0]?.value ||
        'Unnamed Contact',
      emails: Array.isArray(p.emailAddresses) ? p.emailAddresses.map((e: any) => e.value).filter(Boolean) : [],
      phones: Array.isArray(p.phoneNumbers) ? p.phoneNumbers.map((ph: any) => ph.value).filter(Boolean) : [],
      organization: p.organizations?.[0]?.name || '',
    });

    if (options.query?.trim()) {
      const params = new URLSearchParams({
        query: options.query.trim(),
        readMask: 'names,emailAddresses,phoneNumbers,organizations',
        pageSize,
      });
      const data = await googleWorkspaceFetch(
        `https://people.googleapis.com/v1/people:searchContacts?${params.toString()}`,
        accessToken
      );
      const contacts = (Array.isArray(data.results) ? data.results : []).map((r: any) =>
        mapPerson(r.person || {})
      );
      return { action, query: options.query, contacts };
    }

    const params = new URLSearchParams({
      personFields: 'names,emailAddresses,phoneNumbers,organizations',
      pageSize,
      sortOrder: 'FIRST_NAME_ASCENDING',
    });
    const data = await googleWorkspaceFetch(
      `https://people.googleapis.com/v1/people/me/connections?${params.toString()}`,
      accessToken
    );
    const contacts = (Array.isArray(data.connections) ? data.connections : []).map(mapPerson);
    return { action, contacts };
  } catch (err: any) {
    if (err?.status === 401 || err?.status === 403) {
      return {
        action,
        query: options.query,
        needsAuth: true,
        authMessage: 'Google Contacts permission expired. Please reconnect with Google.',
      };
    }
    return { action, query: options.query, error: err?.message || 'Contacts read failed' };
  }
}

function escapeDriveQueryValue(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function isSafeGoogleId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{4,160}$/.test(id.trim());
}

export async function executeDriveListServer(
  accessToken: string | undefined,
  options: { query?: string; mimeType?: string; maxResults?: number } = {}
): Promise<{
  files?: Array<{ id: string; name: string; mimeType: string; modifiedTime?: string; webViewLink?: string; size?: string }>;
  needsAuth?: boolean;
  authMessage?: string;
  error?: string;
}> {
  if (!accessToken) {
    return {
      needsAuth: true,
      authMessage: 'Sign in with Google to browse your Google Drive files with your permission.',
    };
  }
  try {
    const pageSize = String(Math.max(1, Math.min(30, options.maxResults ?? 15)));
    const clauses: string[] = ['trashed = false'];
    if (options.query?.trim()) {
      clauses.push(`name contains '${escapeDriveQueryValue(options.query.trim())}'`);
    }
    if (options.mimeType?.trim()) {
      clauses.push(`mimeType = '${escapeDriveQueryValue(options.mimeType.trim())}'`);
    }
    const params = new URLSearchParams({
      q: clauses.join(' and '),
      pageSize,
      orderBy: 'modifiedTime desc',
      fields: 'files(id,name,mimeType,modifiedTime,webViewLink,size)',
    });
    const data = await googleWorkspaceFetch(
      `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
      accessToken
    );
    const files = Array.isArray(data.files)
      ? data.files.map((f: any) => ({
          id: String(f.id || ''),
          name: String(f.name || 'Untitled file'),
          mimeType: String(f.mimeType || ''),
          modifiedTime: f.modifiedTime ? String(f.modifiedTime) : undefined,
          webViewLink: f.webViewLink ? String(f.webViewLink) : undefined,
          size: f.size ? String(f.size) : undefined,
        }))
      : [];
    return { files };
  } catch (err: any) {
    if (err?.status === 401 || err?.status === 403) {
      return {
        needsAuth: true,
        authMessage: 'Google Drive permission expired or missing. Please reconnect with Google.',
      };
    }
    return { error: err?.message || 'Google Drive list failed' };
  }
}

export async function executeDocReadServer(
  accessToken: string | undefined,
  documentId: string
): Promise<{
  document?: { documentId: string; title: string; text: string };
  needsAuth?: boolean;
  authMessage?: string;
  error?: string;
}> {
  if (!accessToken) {
    return {
      needsAuth: true,
      authMessage: 'Sign in with Google to read Google Docs with your permission.',
    };
  }
  const cleanId = String(documentId || '').trim();
  if (!isSafeGoogleId(cleanId)) {
    return { error: 'Please provide a valid Google Doc ID.' };
  }
  try {
    const doc = await googleWorkspaceFetch(
      `https://docs.googleapis.com/v1/documents/${encodeURIComponent(cleanId)}`,
      accessToken
    );
    const chunks: string[] = [];
    const extractElements = (content: any[]) => {
      for (const el of content) {
        if (el?.paragraph?.elements && Array.isArray(el.paragraph.elements)) {
          const line = el.paragraph.elements
            .map((pe: any) => pe?.textRun?.content || '')
            .join('');
          if (line.trim()) chunks.push(line.replace(/\r?\n/g, ' ').trim());
        } else if (el?.table?.tableRows && Array.isArray(el.table.tableRows)) {
          for (const row of el.table.tableRows) {
            const cells = (row.tableCells || []).map((cell: any) => {
              const inner: string[] = [];
              for (const ce of cell.content || []) {
                if (ce?.paragraph?.elements) {
                  inner.push(ce.paragraph.elements.map((pe: any) => pe?.textRun?.content || '').join('').trim());
                }
              }
              return inner.filter(Boolean).join(' ');
            });
            if (cells.some(Boolean)) chunks.push(cells.join(' | '));
          }
        }
      }
    };
    if (Array.isArray(doc?.body?.content)) extractElements(doc.body.content);
    return {
      document: {
        documentId: cleanId,
        title: String(doc?.title || 'Untitled Document'),
        text: chunks.join('\n\n').slice(0, 12000),
      },
    };
  } catch (err: any) {
    if (err?.status === 401 || err?.status === 403) {
      return {
        needsAuth: true,
        authMessage: 'Google Docs permission expired or missing. Please reconnect with Google.',
      };
    }
    return { error: err?.message || 'Google Docs read failed' };
  }
}

export async function executeSheetReadServer(
  accessToken: string | undefined,
  spreadsheetId: string,
  range?: string
): Promise<{
  sheet?: { spreadsheetId: string; title: string; sheetTitles: string[]; activeSheet: string; values: string[][] };
  needsAuth?: boolean;
  authMessage?: string;
  error?: string;
}> {
  if (!accessToken) {
    return {
      needsAuth: true,
      authMessage: 'Sign in with Google to read Google Sheets with your permission.',
    };
  }
  const cleanId = String(spreadsheetId || '').trim();
  if (!isSafeGoogleId(cleanId)) {
    return { error: 'Please provide a valid Google Sheet ID.' };
  }
  try {
    const meta = await googleWorkspaceFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cleanId)}?fields=properties.title,sheets.properties.title`,
      accessToken
    );
    const sheetTitles: string[] = Array.isArray(meta?.sheets)
      ? meta.sheets.map((s: any) => String(s?.properties?.title || '')).filter(Boolean)
      : [];
    const activeSheet = range?.trim() || (sheetTitles[0] ? `'${sheetTitles[0].replace(/'/g, "''")}'!A1:Z50` : 'A1:Z50');
    const valuesData = await googleWorkspaceFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cleanId)}/values/${encodeURIComponent(activeSheet)}`,
      accessToken
    );
    const values: string[][] = Array.isArray(valuesData?.values)
      ? valuesData.values.slice(0, 50).map((r: any) => (Array.isArray(r) ? r.slice(0, 20).map(String) : []))
      : [];
    return {
      sheet: {
        spreadsheetId: cleanId,
        title: String(meta?.properties?.title || 'Untitled Spreadsheet'),
        sheetTitles,
        activeSheet,
        values,
      },
    };
  } catch (err: any) {
    if (err?.status === 401 || err?.status === 403) {
      return {
        needsAuth: true,
        authMessage: 'Google Sheets permission expired or missing. Please reconnect with Google.',
      };
    }
    return { error: err?.message || 'Google Sheets read failed' };
  }
}

export async function executeSlidesReadServer(
  accessToken: string | undefined,
  presentationId: string
): Promise<{
  presentation?: { presentationId: string; title: string; slides: Array<{ index: number; objectId: string; text: string }> };
  needsAuth?: boolean;
  authMessage?: string;
  error?: string;
}> {
  if (!accessToken) {
    return {
      needsAuth: true,
      authMessage: 'Sign in with Google to read Google Slides with your permission.',
    };
  }
  const cleanId = String(presentationId || '').trim();
  if (!isSafeGoogleId(cleanId)) {
    return { error: 'Please provide a valid Google Slides presentation ID.' };
  }
  try {
    const pres = await googleWorkspaceFetch(
      `https://slides.googleapis.com/v1/presentations/${encodeURIComponent(cleanId)}`,
      accessToken
    );
    const rawSlides: any[] = Array.isArray(pres?.slides) ? pres.slides.slice(0, 40) : [];
    const slides = rawSlides.map((slide, idx) => {
      const parts: string[] = [];
      for (const el of slide?.pageElements || []) {
        const textEls = el?.shape?.text?.textElements;
        if (Array.isArray(textEls)) {
          const t = textEls.map((te: any) => te?.textRun?.content || '').join('').trim();
          if (t) parts.push(t);
        }
      }
      return {
        index: idx + 1,
        objectId: String(slide?.objectId || `slide-${idx + 1}`),
        text: parts.join('\n').slice(0, 2000),
      };
    });
    return {
      presentation: {
        presentationId: cleanId,
        title: String(pres?.title || 'Untitled Presentation'),
        slides,
      },
    };
  } catch (err: any) {
    if (err?.status === 401 || err?.status === 403) {
      return {
        needsAuth: true,
        authMessage: 'Google Slides permission expired or missing. Please reconnect with Google.',
      };
    }
    return { error: err?.message || 'Google Slides read failed' };
  }
}

export async function executeTasksReadServer(
  accessToken: string | undefined,
  options: { taskListId?: string; showCompleted?: boolean } = {}
): Promise<{
  taskLists?: Array<{ id: string; title: string }>;
  activeListId?: string;
  tasks?: Array<{ id: string; taskListId: string; title: string; notes?: string; due?: string; status: 'needsAction' | 'completed' }>;
  needsAuth?: boolean;
  authMessage?: string;
  error?: string;
}> {
  if (!accessToken) {
    return {
      needsAuth: true,
      authMessage: 'Sign in with Google to view your Google Tasks with your permission.',
    };
  }
  try {
    const listsData = await googleWorkspaceFetch(
      'https://tasks.googleapis.com/tasks/v1/users/@me/lists?maxResults=20',
      accessToken
    );
    const taskLists = Array.isArray(listsData?.items)
      ? listsData.items.map((l: any) => ({
          id: String(l.id || ''),
          title: String(l.title || 'My Tasks'),
        }))
      : [];
    const activeListId = options.taskListId?.trim() || taskLists[0]?.id || '@default';
    const params = new URLSearchParams({
      maxResults: '40',
      showCompleted: options.showCompleted ? 'true' : 'false',
      showHidden: 'false',
    });
    const tasksData = await googleWorkspaceFetch(
      `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(activeListId)}/tasks?${params.toString()}`,
      accessToken
    );
    const tasks = Array.isArray(tasksData?.items)
      ? tasksData.items
          .filter((t: any) => t && t.id && !t.deleted)
          .map((t: any) => ({
            id: String(t.id),
            taskListId: activeListId,
            title: String(t.title || '(Untitled task)'),
            notes: t.notes ? String(t.notes) : '',
            due: t.due ? String(t.due) : '',
            status: t.status === 'completed' ? 'completed' as const : 'needsAction' as const,
          }))
      : [];
    return { taskLists, activeListId, tasks };
  } catch (err: any) {
    if (err?.status === 401 || err?.status === 403) {
      return {
        needsAuth: true,
        authMessage: 'Google Tasks permission expired or missing. Please reconnect with Google.',
      };
    }
    return { error: err?.message || 'Google Tasks read failed' };
  }
}

export async function executeFormReadServer(
  accessToken: string | undefined,
  formId: string
): Promise<{
  form?: {
    formId: string;
    title: string;
    description?: string;
    responderUri?: string;
    questions: Array<{ itemId: string; title: string; kind: string; required?: boolean }>;
    responses: Array<{
      responseId: string;
      submittedAt?: string;
      respondentEmail?: string;
      answers: Array<{ questionId: string; value: string }>;
    }>;
    responseCount: number;
  };
  needsAuth?: boolean;
  authMessage?: string;
  error?: string;
}> {
  if (!accessToken) {
    return {
      needsAuth: true,
      authMessage: 'Sign in with Google to view Google Forms and responses with your permission.',
    };
  }
  const cleanId = String(formId || '').trim();
  if (!isSafeGoogleId(cleanId)) {
    return { error: 'Please provide a valid Google Form ID.' };
  }
  try {
    const formData = await googleWorkspaceFetch(
      `https://forms.googleapis.com/v1/forms/${encodeURIComponent(cleanId)}`,
      accessToken
    );
    const items: any[] = Array.isArray(formData?.items) ? formData.items : [];
    const questions = items
      .filter((it) => it && it.questionItem?.question)
      .slice(0, 50)
      .map((it: any) => {
        const q = it.questionItem.question;
        const kind = q.choiceQuestion
          ? `choice (${q.choiceQuestion.type || 'MULTIPLE_CHOICE'})`
          : q.textQuestion
            ? q.textQuestion.paragraph
              ? 'paragraph'
              : 'short_text'
            : q.scaleQuestion
              ? 'scale'
              : q.dateQuestion
                ? 'date'
                : q.timeQuestion
                  ? 'time'
                  : q.fileUploadQuestion
                    ? 'file_upload'
                    : 'question';
        return {
          itemId: String(it.itemId || q.questionId || ''),
          title: String(it.title || 'Untitled question'),
          kind,
          required: Boolean(q.required),
        };
      });

    let rawResponses: any[] = [];
    try {
      const respData = await googleWorkspaceFetch(
        `https://forms.googleapis.com/v1/forms/${encodeURIComponent(cleanId)}/responses?pageSize=25`,
        accessToken
      );
      if (Array.isArray(respData?.responses)) rawResponses = respData.responses;
    } catch {
      // Responses may be unavailable if the user can view structure only
    }

    const responses = rawResponses.map((r: any) => {
      const answersObj = r?.answers && typeof r.answers === 'object' ? r.answers : {};
      const answers = Object.entries(answersObj).map(([qId, val]: [string, any]) => {
        const values = Array.isArray(val?.textAnswers?.answers)
          ? val.textAnswers.answers.map((a: any) => String(a?.value || '')).filter(Boolean)
          : [];
        return { questionId: qId, value: values.join(', ') };
      });
      return {
        responseId: String(r?.responseId || ''),
        submittedAt: r?.lastSubmittedTime || r?.createTime ? String(r.lastSubmittedTime || r.createTime) : undefined,
        respondentEmail: r?.respondentEmail ? String(r.respondentEmail) : undefined,
        answers,
      };
    });

    return {
      form: {
        formId: cleanId,
        title: String(formData?.info?.title || formData?.info?.documentTitle || 'Untitled Form'),
        description: formData?.info?.description ? String(formData.info.description) : undefined,
        responderUri: formData?.responderUri ? String(formData.responderUri) : undefined,
        questions,
        responses,
        responseCount: responses.length,
      },
    };
  } catch (err: any) {
    if (err?.status === 401 || err?.status === 403) {
      return {
        needsAuth: true,
        authMessage: 'Google Forms permission expired or missing. Please reconnect with Google.',
      };
    }
    return { error: err?.message || 'Google Forms read failed' };
  }
}

export async function executeMeetLookupServer(
  accessToken: string | undefined,
  meetingCodeOrName: string
): Promise<{
  space?: { name: string; meetingUri: string; meetingCode: string; accessType?: string };
  needsAuth?: boolean;
  authMessage?: string;
  error?: string;
}> {
  if (!accessToken) {
    return {
      needsAuth: true,
      authMessage: 'Sign in with Google to view or create Google Meet spaces with your permission.',
    };
  }
  const cleaned = String(meetingCodeOrName || '')
    .trim()
    .replace(/^https?:\/\/meet\.google\.com\//i, '')
    .replace(/^spaces\//i, '')
    .split(/[?#]/)[0]
    .trim();
  if (!/^[a-zA-Z0-9_-]{3,80}$/.test(cleaned)) {
    return { error: 'Enter a valid Google Meet code (e.g. abc-defg-hij) or space ID.' };
  }
  try {
    const space = await googleWorkspaceFetch(
      `https://meet.googleapis.com/v2/spaces/${encodeURIComponent(cleaned)}`,
      accessToken
    );
    return {
      space: {
        name: String(space?.name || `spaces/${cleaned}`),
        meetingUri: String(space?.meetingUri || `https://meet.google.com/${cleaned}`),
        meetingCode: String(space?.meetingCode || cleaned),
        accessType: space?.config?.accessType ? String(space.config.accessType) : undefined,
      },
    };
  } catch (err: any) {
    if (err?.status === 401 || err?.status === 403) {
      return {
        needsAuth: true,
        authMessage: 'Google Meet permission expired or missing. Please reconnect with Google.',
      };
    }
    return { error: err?.message || 'Google Meet lookup failed' };
  }
}

export async function executeClassroomReadServer(
  accessToken: string | undefined,
  options: { courseId?: string } = {}
): Promise<{
  courses?: Array<{
    id: string;
    name: string;
    section?: string;
    descriptionHeading?: string;
    alternateLink?: string;
    courseState?: string;
  }>;
  courseWork?: Array<{
    id: string;
    title: string;
    description?: string;
    dueDate?: string;
    maxPoints?: number;
    alternateLink?: string;
    state?: string;
  }>;
  announcements?: Array<{
    id: string;
    text: string;
    creationTime?: string;
    alternateLink?: string;
  }>;
  needsAuth?: boolean;
  authMessage?: string;
  error?: string;
}> {
  if (!accessToken) {
    return {
      needsAuth: true,
      authMessage: 'Sign in with Google to view your Google Classroom courses with your permission.',
    };
  }
  try {
    const cleanCourseId = options.courseId?.trim();
    if (cleanCourseId) {
      if (!isSafeGoogleId(cleanCourseId)) {
        return { error: 'Please provide a valid Classroom course ID.' };
      }
      const [workRes, annRes] = await Promise.allSettled([
        googleWorkspaceFetch(
          `https://classroom.googleapis.com/v1/courses/${encodeURIComponent(cleanCourseId)}/courseWork?pageSize=20`,
          accessToken
        ),
        googleWorkspaceFetch(
          `https://classroom.googleapis.com/v1/courses/${encodeURIComponent(cleanCourseId)}/announcements?pageSize=15`,
          accessToken
        ),
      ]);
      const courseWork =
        workRes.status === 'fulfilled' && Array.isArray(workRes.value?.courseWork)
          ? workRes.value.courseWork.map((w: any) => ({
              id: String(w.id || ''),
              title: String(w.title || 'Untitled assignment'),
              description: w.description ? String(w.description).slice(0, 400) : undefined,
              dueDate: w.dueDate
                ? `${w.dueDate.year}-${String(w.dueDate.month).padStart(2, '0')}-${String(w.dueDate.day).padStart(2, '0')}`
                : undefined,
              maxPoints: typeof w.maxPoints === 'number' ? w.maxPoints : undefined,
              alternateLink: w.alternateLink ? String(w.alternateLink) : undefined,
              state: w.state ? String(w.state) : undefined,
            }))
          : [];
      const announcements =
        annRes.status === 'fulfilled' && Array.isArray(annRes.value?.announcements)
          ? annRes.value.announcements.map((a: any) => ({
              id: String(a.id || ''),
              text: String(a.text || '').slice(0, 600),
              creationTime: a.creationTime ? String(a.creationTime) : undefined,
              alternateLink: a.alternateLink ? String(a.alternateLink) : undefined,
            }))
          : [];
      return { courseWork, announcements };
    }

    const data = await googleWorkspaceFetch(
      'https://classroom.googleapis.com/v1/courses?pageSize=20',
      accessToken
    );
    const courses = Array.isArray(data?.courses)
      ? data.courses.map((c: any) => ({
          id: String(c.id || ''),
          name: String(c.name || 'Untitled course'),
          section: c.section ? String(c.section) : undefined,
          descriptionHeading: c.descriptionHeading ? String(c.descriptionHeading) : undefined,
          alternateLink: c.alternateLink ? String(c.alternateLink) : undefined,
          courseState: c.courseState ? String(c.courseState) : undefined,
        }))
      : [];
    return { courses };
  } catch (err: any) {
    if (err?.status === 401 || err?.status === 403) {
      return {
        needsAuth: true,
        authMessage: 'Google Classroom permission expired or missing. Please reconnect with Google.',
      };
    }
    return { error: err?.message || 'Google Classroom read failed' };
  }
}

// ============================================================================
// PLUGIN INTEGRATIONS (SSRF-SAFE EXTERNAL HTTP JSON RUNNER)
// ============================================================================

export async function invokePluginEndpoint(
  plugin: Pick<PluginIntegration, 'name' | 'endpointUrl' | 'method' | 'headersJson' | 'bodyTemplate'>,
  params?: Record<string, string>
): Promise<PluginInvocationResult> {
  let targetUrlStr = plugin.endpointUrl;
  if (params) {
    for (const [key, val] of Object.entries(params)) {
      targetUrlStr = targetUrlStr.replaceAll(`{{${key}}}`, encodeURIComponent(String(val ?? '')));
    }
  }
  // Default fallbacks for built-in presets if placeholders remained
  targetUrlStr = targetUrlStr
    .replaceAll('{{lat}}', '40.7128')
    .replaceAll('{{lon}}', '-74.0060')
    .replaceAll('{{query}}', 'Artificial_intelligence');

  try {
    const validatedUrl = await validatePublicHttpUrl(targetUrlStr);
    let headers: Record<string, string> = { Accept: 'application/json, text/plain' };
    if (plugin.headersJson?.trim()) {
      try {
        const parsedH = JSON.parse(plugin.headersJson);
        if (parsedH && typeof parsedH === 'object' && !Array.isArray(parsedH)) {
          const FORBIDDEN_HEADERS = new Set(['host', 'cookie', 'content-length', 'connection', 'transfer-encoding', 'upgrade']);
          for (const [k, v] of Object.entries(parsedH)) {
            if (typeof v === 'string' && !FORBIDDEN_HEADERS.has(k.toLowerCase()) && !/[\r\n]/.test(k) && !/[\r\n]/.test(v)) {
              headers[k] = v;
            }
          }
        }
      } catch {}
    }

    let bodyStr: string | undefined = undefined;
    if (plugin.method === 'POST' && plugin.bodyTemplate) {
      bodyStr = plugin.bodyTemplate;
      if (params) {
        for (const [key, val] of Object.entries(params)) {
          bodyStr = bodyStr.replaceAll(`{{${key}}}`, String(val ?? '').replace(/"/g, '\\"'));
        }
      }
      if (!headers['Content-Type']) headers['Content-Type'] = 'application/json';
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    let res: Response;
    try {
      res = await fetch(validatedUrl.toString(), {
        method: plugin.method || 'GET',
        headers,
        body: bodyStr,
        signal: controller.signal,
        redirect: 'manual',
      });
    } finally {
      clearTimeout(timer);
    }

    const text = (await res.text()).slice(0, 24000);
    let responseData: any = text;
    try {
      responseData = JSON.parse(text);
    } catch {}

    return {
      operation: 'invoke',
      pluginName: plugin.name,
      endpointUrl: validatedUrl.toString(),
      statusCode: res.status,
      success: res.ok,
      responseData,
      error: res.ok ? undefined : `Plugin HTTP ${res.status}`,
    };
  } catch (err: any) {
    return {
      operation: 'invoke',
      pluginName: plugin.name,
      endpointUrl: targetUrlStr,
      success: false,
      error: err?.message || 'Plugin request blocked or failed',
    };
  }
}

// ============================================================================
// COMPUTER USE ACTION PLANNER / INSPECTOR
// ============================================================================

export async function executeComputerUseAction(params: {
  actionType: 'inspect_page' | 'navigate_app' | 'prepare_workflow';
  title: string;
  targetUrl?: string;
  appPanel?: string;
  goal?: string;
  steps?: { action: string; target: string; detail: string }[];
}): Promise<ComputerUseResult> {
  if (params.actionType === 'inspect_page' && params.targetUrl) {
    const pageInspection = await browseWebPage(params.targetUrl);
    return {
      actionType: 'inspect_page',
      title: params.title || `Inspect ${pageInspection.title}`,
      targetUrl: params.targetUrl,
      pageInspection,
      steps: [
        {
          stepNumber: 1,
          action: 'Fetch & Inspect DOM',
          target: pageInspection.finalUrl || params.targetUrl,
          detail: `Loaded "${pageInspection.title}" (${pageInspection.interactiveElements?.length || 0} controls, ${pageInspection.links.length} links)`,
          status: pageInspection.error ? 'requires_user' : 'executed',
        },
      ],
      boundaryNote:
        'Live page structure inspected through Inans Web Browser. Direct clicking on external third-party tabs requires user interaction due to browser sandbox isolation.',
    };
  }

  if (params.actionType === 'navigate_app') {
    return {
      actionType: 'navigate_app',
      title: params.title || `Open ${params.appPanel || 'Toolbox'}`,
      appPanel: params.appPanel || 'toolbox',
      steps: [
        {
          stepNumber: 1,
          action: 'Navigate Inans Workspace',
          target: params.appPanel || 'toolbox',
          detail: `Activated the "${params.appPanel || 'toolbox'}" interface directly inside Inans.`,
          status: 'executed',
        },
      ],
    };
  }

  const normalizedSteps = Array.isArray(params.steps) && params.steps.length > 0
    ? params.steps.map((s, idx) => ({
        stepNumber: idx + 1,
        action: String(s.action || 'Action'),
        target: String(s.target || 'Browser / Workspace'),
        detail: String(s.detail || ''),
        status: 'ready' as const,
      }))
    : [
        {
          stepNumber: 1,
          action: 'Open Target',
          target: params.targetUrl || 'Application Workspace',
          detail: params.goal || 'Launch the destination view and verify state.',
          status: 'ready' as const,
        },
      ];

  return {
    actionType: 'prepare_workflow',
    title: params.title || 'Guided Computer Workflow',
    targetUrl: params.targetUrl,
    steps: normalizedSteps,
    boundaryNote:
      'Step-by-step computer workflow prepared cleanly. Inans executes in-app navigation natively and asks for explicit confirmation before external actions.',
  };
}

// ============================================================================
// WEATHER & AIR QUALITY TOOL (OPEN-METEO PUBLIC API)
// ============================================================================

const WMO_CODE_LABELS: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  56: 'Light freezing drizzle',
  57: 'Dense freezing drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  66: 'Light freezing rain',
  67: 'Heavy freezing rain',
  71: 'Slight snowfall',
  73: 'Moderate snowfall',
  75: 'Heavy snowfall',
  77: 'Snow grains',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  85: 'Slight snow showers',
  86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with slight hail',
  99: 'Thunderstorm with heavy hail',
};

export async function fetchLiveWeather(location: string): Promise<WeatherToolResult> {
  const cleanLocation = String(location || '').trim();
  if (!cleanLocation) {
    return {
      locationName: 'Unknown',
      latitude: 0,
      longitude: 0,
      current: { temperatureC: 0, temperatureF: 32, condition: 'Unavailable' },
      dailyForecast: [],
      error: 'Location name is required.',
    };
  }

  try {
    const geocode = async (query: string) => {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`;
      const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) return null;
      const d: any = await r.json();
      return Array.isArray(d?.results) && d.results.length > 0 ? d.results[0] : null;
    };

    let place = await geocode(cleanLocation);
    if (!place && cleanLocation.includes(',')) {
      place = await geocode(cleanLocation.split(',')[0].trim());
    }
    if (!place) {
      return {
        locationName: cleanLocation,
        latitude: 0,
        longitude: 0,
        current: { temperatureC: 0, temperatureF: 32, condition: 'Location not found' },
        dailyForecast: [],
        error: `Could not geocode "${cleanLocation}". Try a nearby major city name.`,
      };
    }

    const lat = Number(place.latitude);
    const lon = Number(place.longitude);
    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=5`;
    const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi,pm2_5`;

    const [forecastRes, aqiRes] = await Promise.allSettled([
      fetch(forecastUrl, { signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.json() : null)),
      fetch(aqiUrl, { signal: AbortSignal.timeout(6000) }).then((r) => (r.ok ? r.json() : null)),
    ]);

    const forecastData: any = forecastRes.status === 'fulfilled' ? forecastRes.value : null;
    const aqiData: any = aqiRes.status === 'fulfilled' ? aqiRes.value : null;

    if (!forecastData?.current) {
      return {
        locationName: place.name || cleanLocation,
        country: place.country,
        latitude: lat,
        longitude: lon,
        current: { temperatureC: 0, temperatureF: 32, condition: 'Forecast unavailable' },
        dailyForecast: [],
        error: 'Live weather forecast service did not return data.',
      };
    }

    const tempC = Number(forecastData.current.temperature_2m ?? 0);
    const tempF = Math.round(((tempC * 9) / 5 + 32) * 10) / 10;
    const code = Number(forecastData.current.weather_code ?? 0);

    const daily = forecastData.daily || {};
    const dates: string[] = Array.isArray(daily.time) ? daily.time : [];
    const dailyForecast = dates.map((dStr, idx) => ({
      date: dStr,
      condition: WMO_CODE_LABELS[Number(daily.weather_code?.[idx] ?? 0)] || 'Fair',
      tempMaxC: Number(daily.temperature_2m_max?.[idx] ?? tempC),
      tempMinC: Number(daily.temperature_2m_min?.[idx] ?? tempC),
      precipitationChancePct:
        typeof daily.precipitation_probability_max?.[idx] === 'number'
          ? daily.precipitation_probability_max[idx]
          : undefined,
    }));

    return {
      locationName: [place.name, place.admin1].filter(Boolean).join(', '),
      country: place.country,
      latitude: lat,
      longitude: lon,
      timezone: forecastData.timezone || place.timezone,
      current: {
        temperatureC: tempC,
        temperatureF: tempF,
        apparentTemperatureC:
          typeof forecastData.current.apparent_temperature === 'number'
            ? forecastData.current.apparent_temperature
            : undefined,
        humidityPct:
          typeof forecastData.current.relative_humidity_2m === 'number'
            ? forecastData.current.relative_humidity_2m
            : undefined,
        windKmh:
          typeof forecastData.current.wind_speed_10m === 'number'
            ? forecastData.current.wind_speed_10m
            : undefined,
        condition: WMO_CODE_LABELS[code] || 'Clear / Fair',
        usAqi: typeof aqiData?.current?.us_aqi === 'number' ? aqiData.current.us_aqi : undefined,
        pm25: typeof aqiData?.current?.pm2_5 === 'number' ? aqiData.current.pm2_5 : undefined,
      },
      dailyForecast,
    };
  } catch (err: any) {
    return {
      locationName: cleanLocation,
      latitude: 0,
      longitude: 0,
      current: { temperatureC: 0, temperatureF: 32, condition: 'Error' },
      dailyForecast: [],
      error: err?.message || 'Weather fetch failed.',
    };
  }
}

// ============================================================================
// FINANCE, FX CURRENCY & CRYPTO LIVE QUOTES
// ============================================================================

const CRYPTO_SYMBOL_TO_CG_ID: Record<string, string> = {
  BTC: 'bitcoin',
  BITCOIN: 'bitcoin',
  ETH: 'ethereum',
  ETHEREUM: 'ethereum',
  SOL: 'solana',
  SOLANA: 'solana',
  BNB: 'binancecoin',
  XRP: 'ripple',
  RIPPLE: 'ripple',
  ADA: 'cardano',
  CARDANO: 'cardano',
  DOGE: 'dogecoin',
  DOGECOIN: 'dogecoin',
  TON: 'the-open-network',
  AVAX: 'avalanche-2',
  DOT: 'polkadot',
  LINK: 'chainlink',
  LTC: 'litecoin',
  TRX: 'tron',
  SUI: 'sui',
  MATIC: 'matic-network',
  POL: 'polygon-ecosystem-token',
  USDT: 'tether',
  USDC: 'usd-coin',
  SHIB: 'shiba-inu',
  PEPE: 'pepe',
};

export async function fetchFinanceQuote(params: {
  queryType: 'currency' | 'crypto';
  fromSymbol: string;
  toSymbol?: string;
  amount?: number;
}): Promise<FinanceQuoteResult> {
  const queryType = params.queryType === 'crypto' ? 'crypto' : 'currency';
  const fromSym = String(params.fromSymbol || (queryType === 'crypto' ? 'BTC' : 'USD')).toUpperCase().trim();
  const toSym = String(params.toSymbol || 'USD').toUpperCase().trim();
  const amount = typeof params.amount === 'number' && Number.isFinite(params.amount) && params.amount > 0 ? params.amount : 1;

  if (queryType === 'currency') {
    try {
      const r = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(fromSym)}`, {
        signal: AbortSignal.timeout(8000),
      });
      if (r.ok) {
        const data: any = await r.json();
        const rate = data?.rates?.[toSym];
        if (typeof rate === 'number' && Number.isFinite(rate)) {
          return {
            queryType: 'currency',
            fromSymbol: fromSym,
            toSymbol: toSym,
            amount,
            rate,
            convertedAmount: Math.round(amount * rate * 10000) / 10000,
            source: 'ExchangeRate-API (open.er-api.com)',
            updatedAt: data.time_last_update_utc,
          };
        }
      }
    } catch {}

    try {
      const r2 = await fetch(
        `https://api.frankfurter.app/latest?from=${encodeURIComponent(fromSym)}&to=${encodeURIComponent(toSym)}`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (r2.ok) {
        const d2: any = await r2.json();
        const rate = d2?.rates?.[toSym];
        if (typeof rate === 'number' && Number.isFinite(rate)) {
          return {
            queryType: 'currency',
            fromSymbol: fromSym,
            toSymbol: toSym,
            amount,
            rate,
            convertedAmount: Math.round(amount * rate * 10000) / 10000,
            source: 'European Central Bank (Frankfurter)',
            updatedAt: d2.date,
          };
        }
      }
    } catch {}

    return {
      queryType: 'currency',
      fromSymbol: fromSym,
      toSymbol: toSym,
      amount,
      source: 'FX Provider',
      error: `Could not find live exchange rate for ${fromSym} -> ${toSym}. Verify ISO currency codes.`,
    };
  }

  // Crypto quote
  try {
    let cgId = CRYPTO_SYMBOL_TO_CG_ID[fromSym] || fromSym.toLowerCase();
    if (!CRYPTO_SYMBOL_TO_CG_ID[fromSym] && fromSym.length <= 6) {
      const searchRes = await fetch(
        `https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(fromSym)}`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (searchRes.ok) {
        const sd: any = await searchRes.json();
        if (Array.isArray(sd?.coins) && sd.coins.length > 0) {
          cgId = sd.coins[0].id;
        }
      }
    }

    const vs = toSym.toLowerCase();
    const cgUrl = `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(cgId)}&vs_currencies=${encodeURIComponent(vs)}&include_24hr_change=true&include_market_cap=true&include_last_updated_at=true`;
    const r = await fetch(cgUrl, { signal: AbortSignal.timeout(8000) });
    if (r.ok) {
      const d: any = await r.json();
      const entry = d?.[cgId];
      if (entry && typeof entry[vs] === 'number') {
        const rate = entry[vs];
        return {
          queryType: 'crypto',
          fromSymbol: fromSym,
          toSymbol: toSym,
          amount,
          rate,
          convertedAmount: Math.round(amount * rate * 10000) / 10000,
          change24hPct:
            typeof entry[`${vs}_24h_change`] === 'number'
              ? Math.round(entry[`${vs}_24h_change`] * 100) / 100
              : undefined,
          marketCapUsd: typeof entry[`${vs}_market_cap`] === 'number' ? entry[`${vs}_market_cap`] : undefined,
          source: 'CoinGecko Live Market API',
          updatedAt:
            typeof entry.last_updated_at === 'number' && Number.isFinite(entry.last_updated_at) && entry.last_updated_at > 0
              ? new Date(entry.last_updated_at * 1000).toISOString()
              : undefined,
        };
      }
    }
  } catch {}

  // Fallback to Coinbase public spot price endpoint
  try {
    const cbRes = await fetch(`https://api.coinbase.com/v2/prices/${encodeURIComponent(fromSym)}-${encodeURIComponent(toSym)}/spot`, {
      signal: AbortSignal.timeout(7000),
    });
    if (cbRes.ok) {
      const cb: any = await cbRes.json();
      const rate = Number(cb?.data?.amount);
      if (Number.isFinite(rate)) {
        return {
          queryType: 'crypto',
          fromSymbol: fromSym,
          toSymbol: toSym,
          amount,
          rate,
          convertedAmount: Math.round(amount * rate * 10000) / 10000,
          source: 'Coinbase Public Spot API',
          updatedAt: new Date().toISOString(),
        };
      }
    }
  } catch {}

  return {
    queryType: 'crypto',
    fromSymbol: fromSym,
    toSymbol: toSym,
    amount,
    source: 'Crypto Market API',
    error: `Unable to fetch live market price for ${fromSym}/${toSym}.`,
  };
}

// ============================================================================
// WORLD CLOCK & DST-AWARE TIMEZONE CONVERTER
// ============================================================================

const CITY_TIMEZONE_MAP: Record<string, string> = {
  utc: 'UTC',
  gmt: 'UTC',
  lagos: 'Africa/Lagos',
  abuja: 'Africa/Lagos',
  nigeria: 'Africa/Lagos',
  wat: 'Africa/Lagos',
  london: 'Europe/London',
  uk: 'Europe/London',
  manchester: 'Europe/London',
  edinburgh: 'Europe/London',
  dublin: 'Europe/Dublin',
  paris: 'Europe/Paris',
  france: 'Europe/Paris',
  berlin: 'Europe/Berlin',
  germany: 'Europe/Berlin',
  cet: 'Europe/Berlin',
  amsterdam: 'Europe/Amsterdam',
  madrid: 'Europe/Madrid',
  rome: 'Europe/Rome',
  zurich: 'Europe/Zurich',
  athens: 'Europe/Athens',
  istanbul: 'Europe/Istanbul',
  cairo: 'Africa/Cairo',
  nairobi: 'Africa/Nairobi',
  kenya: 'Africa/Nairobi',
  accra: 'Africa/Accra',
  ghana: 'Africa/Accra',
  johannesburg: 'Africa/Johannesburg',
  capetown: 'Africa/Johannesburg',
  'cape town': 'Africa/Johannesburg',
  dubai: 'Asia/Dubai',
  uae: 'Asia/Dubai',
  riyadh: 'Asia/Riyadh',
  mumbai: 'Asia/Kolkata',
  delhi: 'Asia/Kolkata',
  bangalore: 'Asia/Kolkata',
  india: 'Asia/Kolkata',
  ist: 'Asia/Kolkata',
  bangkok: 'Asia/Bangkok',
  jakarta: 'Asia/Jakarta',
  singapore: 'Asia/Singapore',
  hongkong: 'Asia/Hong_Kong',
  'hong kong': 'Asia/Hong_Kong',
  beijing: 'Asia/Shanghai',
  shanghai: 'Asia/Shanghai',
  china: 'Asia/Shanghai',
  tokyo: 'Asia/Tokyo',
  japan: 'Asia/Tokyo',
  jst: 'Asia/Tokyo',
  seoul: 'Asia/Seoul',
  korea: 'Asia/Seoul',
  manila: 'Asia/Manila',
  sydney: 'Australia/Sydney',
  melbourne: 'Australia/Melbourne',
  aest: 'Australia/Sydney',
  auckland: 'Pacific/Auckland',
  'new york': 'America/New_York',
  nyc: 'America/New_York',
  boston: 'America/New_York',
  miami: 'America/New_York',
  atlanta: 'America/New_York',
  est: 'America/New_York',
  edt: 'America/New_York',
  toronto: 'America/Toronto',
  montreal: 'America/Toronto',
  chicago: 'America/Chicago',
  dallas: 'America/Chicago',
  houston: 'America/Chicago',
  cst: 'America/Chicago',
  denver: 'America/Denver',
  mst: 'America/Denver',
  'los angeles': 'America/Los_Angeles',
  la: 'America/Los_Angeles',
  'san francisco': 'America/Los_Angeles',
  sf: 'America/Los_Angeles',
  seattle: 'America/Los_Angeles',
  pst: 'America/Los_Angeles',
  pdt: 'America/Los_Angeles',
  vancouver: 'America/Vancouver',
  'mexico city': 'America/Mexico_City',
  'sao paulo': 'America/Sao_Paulo',
  brazil: 'America/Sao_Paulo',
  buenosaires: 'America/Argentina/Buenos_Aires',
  'buenos aires': 'America/Argentina/Buenos_Aires',
};

function resolveIanaTimezone(input: string): string | null {
  const raw = String(input || '').trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();
  if (CITY_TIMEZONE_MAP[lower]) return CITY_TIMEZONE_MAP[lower];
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: raw }).format(new Date());
    return raw;
  } catch {}
  for (const [k, tz] of Object.entries(CITY_TIMEZONE_MAP)) {
    if (lower.includes(k)) return tz;
  }
  return null;
}

function getTimezoneOffsetMinutes(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const map: Record<string, number> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = Number(p.value);
  }
  const hour = map.hour === 24 ? 0 : map.hour;
  const tzAsUtc = Date.UTC(map.year, map.month - 1, map.day, hour, map.minute, map.second);
  return Math.round((tzAsUtc - date.getTime()) / 60000);
}

function formatOffsetLabel(offsetMinutes: number): string {
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const hh = String(Math.floor(abs / 60)).padStart(2, '0');
  const mm = String(abs % 60).padStart(2, '0');
  return `UTC${sign}${hh}:${mm}`;
}

export function computeWorldClockAndTimezone(params: {
  locations: string[];
  sourceTime?: string;
  sourceLocation?: string;
}): WorldClockResult {
  let targetInstant = new Date();

  if (params.sourceTime && params.sourceTime.trim()) {
    const srcText = params.sourceTime.trim();
    const srcTz = (params.sourceLocation ? resolveIanaTimezone(params.sourceLocation) : null) || 'UTC';
    const timeOnlyMatch = srcText.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
    if (timeOnlyMatch) {
      let hh = Number(timeOnlyMatch[1]);
      const mm = Number(timeOnlyMatch[2]);
      const ampm = timeOnlyMatch[3]?.toUpperCase();
      if (ampm === 'PM' && hh < 12) hh += 12;
      if (ampm === 'AM' && hh === 12) hh = 0;

      const nowParts = new Intl.DateTimeFormat('en-CA', {
        timeZone: srcTz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date());
      const [y, m, d] = nowParts.split('-').map(Number);
      const naiveUtc = Date.UTC(y, m - 1, d, hh, mm, 0);
      const off1 = getTimezoneOffsetMinutes(new Date(naiveUtc), srcTz);
      const refined = new Date(naiveUtc - off1 * 60000);
      const off2 = getTimezoneOffsetMinutes(refined, srcTz);
      targetInstant = new Date(naiveUtc - off2 * 60000);
    } else {
      const dateMatch = srcText.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s](\d{1,2}):(\d{2})(?:\s*(AM|PM))?)?$/i);
      if (dateMatch) {
        const y = Number(dateMatch[1]);
        const m = Number(dateMatch[2]);
        const d = Number(dateMatch[3]);
        let hh = Number(dateMatch[4] ?? 12);
        const mm = Number(dateMatch[5] ?? 0);
        const ampm = dateMatch[6]?.toUpperCase();
        if (ampm === 'PM' && hh < 12) hh += 12;
        if (ampm === 'AM' && hh === 12) hh = 0;
        const naiveUtc = Date.UTC(y, m - 1, d, hh, mm, 0);
        const off = getTimezoneOffsetMinutes(new Date(naiveUtc), srcTz);
        targetInstant = new Date(naiveUtc - off * 60000);
      } else {
        const parsed = new Date(srcText);
        if (!Number.isNaN(parsed.getTime())) targetInstant = parsed;
      }
    }
  }

  const rawLocs = Array.isArray(params.locations) && params.locations.length > 0 ? params.locations : ['UTC'];
  const entries = rawLocs.slice(0, 12).map((loc) => {
    const tz = resolveIanaTimezone(loc);
    if (!tz) {
      return {
        query: loc,
        timeZone: 'Unknown',
        localDateTime: 'Unrecognized city or IANA timezone',
        localTimeOnly: '--:--',
        weekday: 'Unknown',
        utcOffset: '',
        valid: false,
      };
    }
    const localDateTime = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(targetInstant);
    const localTimeOnly = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(targetInstant);
    const weekday = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long' }).format(targetInstant);
    const offset = formatOffsetLabel(getTimezoneOffsetMinutes(targetInstant, tz));
    return {
      query: loc,
      timeZone: tz,
      localDateTime,
      localTimeOnly,
      weekday,
      utcOffset: offset,
      valid: true,
    };
  });

  return {
    referenceUtcIso: targetInstant.toISOString(),
    entries,
  };
}

// ============================================================================
// SAFE SCIENTIFIC CALCULATOR, UNIT CONVERTER & FINANCIAL MATH
// ============================================================================

function evaluateSafeMathExpression(expr: string): number {
  const tokens: Array<{ type: 'num' | 'id' | 'op' | 'lparen' | 'rparen' | 'comma'; val: string }> = [];
  let i = 0;
  const s = String(expr || '').trim();
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < s.length && /[0-9.]/.test(s[i])) numStr += s[i++];
      if (s[i] === 'e' || s[i] === 'E') {
        numStr += s[i++];
        if (s[i] === '+' || s[i] === '-') numStr += s[i++];
        while (i < s.length && /[0-9]/.test(s[i])) numStr += s[i++];
      }
      const n = Number(numStr);
      if (!Number.isFinite(n)) throw new Error(`Invalid number "${numStr}"`);
      tokens.push({ type: 'num', val: numStr });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < s.length && /[a-zA-Z0-9_]/.test(s[i])) id += s[i++];
      tokens.push({ type: 'id', val: id.toLowerCase() });
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen', val: '(' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen', val: ')' });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma', val: ',' });
      i++;
      continue;
    }
    if (s.slice(i, i + 2) === '**') {
      tokens.push({ type: 'op', val: '^' });
      i += 2;
      continue;
    }
    if ('+-*/%^!'.includes(ch)) {
      tokens.push({ type: 'op', val: ch });
      i++;
      continue;
    }
    throw new Error(`Unsupported character "${ch}"`);
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseExpr = (): number => parseAddSub();

  const parseAddSub = (): number => {
    let left = parseMulDiv();
    while (peek()?.type === 'op' && (peek()!.val === '+' || peek()!.val === '-')) {
      const op = consume()!.val;
      const right = parseMulDiv();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseMulDiv = (): number => {
    let left = parsePow();
    while (peek()?.type === 'op' && (peek()!.val === '*' || peek()!.val === '/' || peek()!.val === '%')) {
      const op = consume()!.val;
      const right = parsePow();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) throw new Error('Division by zero');
        left /= right;
      } else {
        left %= right;
      }
    }
    return left;
  };

  const parsePow = (): number => {
    const base = parseUnary();
    if (peek()?.type === 'op' && peek()!.val === '^') {
      consume();
      const exp = parsePow();
      return Math.pow(base, exp);
    }
    return base;
  };

  const parseUnary = (): number => {
    if (peek()?.type === 'op' && (peek()!.val === '+' || peek()!.val === '-')) {
      const op = consume()!.val;
      const v = parseUnary();
      return op === '-' ? -v : v;
    }
    return parsePostfix();
  };

  const factorial = (n: number): number => {
    if (!Number.isInteger(n) || n < 0 || n > 170) throw new Error('Factorial requires integer 0..170');
    let res = 1;
    for (let k = 2; k <= n; k++) res *= k;
    return res;
  };

  const parsePostfix = (): number => {
    let val = parsePrimary();
    while (peek()?.type === 'op' && peek()!.val === '!') {
      consume();
      val = factorial(val);
    }
    return val;
  };

  const MATH_FUNCS: Record<string, (...args: number[]) => number> = {
    sqrt: Math.sqrt,
    cbrt: Math.cbrt,
    abs: Math.abs,
    round: Math.round,
    floor: Math.floor,
    ceil: Math.ceil,
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    asin: Math.asin,
    acos: Math.acos,
    atan: Math.atan,
    log: Math.log10,
    log10: Math.log10,
    ln: Math.log,
    exp: Math.exp,
    pow: Math.pow,
    min: Math.min,
    max: Math.max,
  };

  const parsePrimary = (): number => {
    const tok = peek();
    if (!tok) throw new Error('Unexpected end of expression');
    if (tok.type === 'num') {
      consume();
      return Number(tok.val);
    }
    if (tok.type === 'lparen') {
      consume();
      const v = parseExpr();
      if (peek()?.type !== 'rparen') throw new Error('Missing closing parenthesis');
      consume();
      return v;
    }
    if (tok.type === 'id') {
      consume();
      if (peek()?.type === 'lparen') {
        consume();
        const args: number[] = [];
        if (peek()?.type !== 'rparen') {
          args.push(parseExpr());
          while (peek()?.type === 'comma') {
            consume();
            args.push(parseExpr());
          }
        }
        if (peek()?.type !== 'rparen') throw new Error(`Missing closing parenthesis in ${tok.val}()`);
        consume();
        const fn = MATH_FUNCS[tok.val];
        if (!fn) throw new Error(`Unknown function "${tok.val}"`);
        return fn(...args);
      }
      if (tok.val === 'pi') return Math.PI;
      if (tok.val === 'e') return Math.E;
      if (tok.val === 'tau') return Math.PI * 2;
      throw new Error(`Unknown constant "${tok.val}"`);
    }
    throw new Error(`Unexpected token "${tok.val}"`);
  };

  const out = parseExpr();
  if (pos < tokens.length) throw new Error(`Unexpected trailing token "${tokens[pos].val}"`);
  if (!Number.isFinite(out)) throw new Error('Result is not a finite number');
  return out;
}

const UNIT_GROUPS: Array<{
  group: string;
  units: Record<string, number>;
  aliases: Record<string, string>;
}> = [
  {
    group: 'length',
    units: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254, nmi: 1852 },
    aliases: { meter: 'm', meters: 'm', metre: 'm', metres: 'm', kilometer: 'km', kilometers: 'km', kilometre: 'km', kilometres: 'km', centimeter: 'cm', centimeters: 'cm', millimeter: 'mm', millimeters: 'mm', mile: 'mi', miles: 'mi', yard: 'yd', yards: 'yd', foot: 'ft', feet: 'ft', inch: 'in', inches: 'in' },
  },
  {
    group: 'mass',
    units: { kg: 1, g: 0.001, mg: 0.000001, lb: 0.45359237, oz: 0.028349523125, ton: 1000 },
    aliases: { kilogram: 'kg', kilograms: 'kg', gram: 'g', grams: 'g', milligram: 'mg', milligrams: 'mg', pound: 'lb', pounds: 'lb', lbs: 'lb', ounce: 'oz', ounces: 'oz', tonne: 'ton', tonnes: 'ton', metric_ton: 'ton' },
  },
  {
    group: 'speed',
    units: { mps: 1, kmh: 1 / 3.6, mph: 0.44704, knots: 0.514444 },
    aliases: { 'm/s': 'mps', 'km/h': 'kmh', kph: 'kmh', knot: 'knots', kt: 'knots' },
  },
  {
    group: 'volume',
    units: { l: 1, ml: 0.001, gal: 3.785411784, qt: 0.946352946, pt: 0.473176473, cup: 0.2365882365, floz: 0.0295735296 },
    aliases: { liter: 'l', liters: 'l', litre: 'l', litres: 'l', milliliter: 'ml', milliliters: 'ml', gallon: 'gal', gallons: 'gal', quart: 'qt', quarts: 'qt', pint: 'pt', pints: 'pt', cups: 'cup' },
  },
  {
    group: 'area',
    units: { sqm: 1, sqkm: 1_000_000, sqft: 0.09290304, acre: 4046.8564224, hectare: 10000 },
    aliases: { m2: 'sqm', 'sq m': 'sqm', km2: 'sqkm', ft2: 'sqft', 'sq ft': 'sqft', acres: 'acre', hectares: 'hectare', ha: 'hectare' },
  },
  {
    group: 'data',
    units: { b: 1, kb: 1000, mb: 1_000_000, gb: 1_000_000_000, tb: 1_000_000_000_000, kib: 1024, mib: 1048576, gib: 1073741824 },
    aliases: { byte: 'b', bytes: 'b', kilobyte: 'kb', megabyte: 'mb', gigabyte: 'gb', terabyte: 'tb' },
  },
  {
    group: 'time',
    units: { s: 1, ms: 0.001, min: 60, hr: 3600, day: 86400, week: 604800, year: 31557600 },
    aliases: { sec: 's', second: 's', seconds: 's', minute: 'min', minutes: 'min', mins: 'min', hour: 'hr', hours: 'hr', hrs: 'hr', days: 'day', weeks: 'week', years: 'year' },
  },
];

export function calculateAndConvert(params: {
  mode: 'math' | 'unit_convert' | 'finance_calc';
  expression?: string;
  value?: number;
  fromUnit?: string;
  toUnit?: string;
  principal?: number;
  annualRatePct?: number;
  years?: number;
  calcType?: 'compound_interest' | 'loan_payment';
}): CalculatorResult {
  const mode = params.mode || 'math';

  if (mode === 'math') {
    const expr = String(params.expression || '').trim();
    if (!expr) {
      return { mode, inputSummary: '', formattedResult: '', error: 'Math expression is required.' };
    }
    try {
      const resultValue = evaluateSafeMathExpression(expr);
      const rounded = Number.isInteger(resultValue) ? resultValue : Number(resultValue.toPrecision(12));
      return {
        mode,
        inputSummary: expr,
        resultValue: rounded,
        formattedResult: String(rounded),
      };
    } catch (err: any) {
      return { mode, inputSummary: expr, formattedResult: '', error: err?.message || 'Invalid math expression.' };
    }
  }

  if (mode === 'unit_convert') {
    const val = Number(params.value);
    const rawFrom = String(params.fromUnit || '').toLowerCase().trim();
    const rawTo = String(params.toUnit || '').toLowerCase().trim();
    if (!Number.isFinite(val) || !rawFrom || !rawTo) {
      return { mode, inputSummary: `${params.value} ${params.fromUnit} -> ${params.toUnit}`, formattedResult: '', error: 'Valid numeric value, fromUnit, and toUnit are required.' };
    }

    const tempMap: Record<string, 'c' | 'f' | 'k'> = { c: 'c', celsius: 'c', f: 'f', fahrenheit: 'f', k: 'k', kelvin: 'k' };
    if (tempMap[rawFrom] && tempMap[rawTo]) {
      const fType = tempMap[rawFrom];
      const tType = tempMap[rawTo];
      let cVal = val;
      if (fType === 'f') cVal = ((val - 32) * 5) / 9;
      else if (fType === 'k') cVal = val - 273.15;
      let out = cVal;
      if (tType === 'f') out = (cVal * 9) / 5 + 32;
      else if (tType === 'k') out = cVal + 273.15;
      const rounded = Math.round(out * 10000) / 10000;
      return {
        mode,
        inputSummary: `${val} ${rawFrom} to ${rawTo}`,
        resultValue: rounded,
        unit: tType.toUpperCase(),
        formattedResult: `${rounded} °${tType.toUpperCase()}`,
      };
    }

    for (const grp of UNIT_GROUPS) {
      const u1 = grp.aliases[rawFrom] || rawFrom;
      const u2 = grp.aliases[rawTo] || rawTo;
      if (grp.units[u1] !== undefined && grp.units[u2] !== undefined) {
        const base = val * grp.units[u1];
        const out = base / grp.units[u2];
        const rounded = Math.round(out * 1_000_000) / 1_000_000;
        return {
          mode,
          inputSummary: `${val} ${u1} to ${u2}`,
          resultValue: rounded,
          unit: u2,
          formattedResult: `${rounded} ${u2}`,
        };
      }
    }

    return {
      mode,
      inputSummary: `${val} ${rawFrom} -> ${rawTo}`,
      formattedResult: '',
      error: `Cannot convert between "${rawFrom}" and "${rawTo}".`,
    };
  }

  // finance_calc
  const P = Number(params.principal ?? 0);
  const rPct = Number(params.annualRatePct ?? 0);
  const yrs = Number(params.years ?? 1);
  if (!Number.isFinite(P) || P <= 0 || !Number.isFinite(rPct) || !Number.isFinite(yrs) || yrs <= 0) {
    return { mode, inputSummary: 'Finance calculation', formattedResult: '', error: 'Positive principal and years are required.' };
  }

  if (params.calcType === 'loan_payment') {
    const monthlyRate = rPct / 100 / 12;
    const n = Math.round(yrs * 12);
    const monthlyPayment =
      monthlyRate === 0
        ? P / n
        : (P * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -n));
    const totalPaid = monthlyPayment * n;
    const totalInterest = totalPaid - P;
    const roundedMonthly = Math.round(monthlyPayment * 100) / 100;
    return {
      mode,
      inputSummary: `Loan P=${P}, rate=${rPct}%, years=${yrs}`,
      resultValue: roundedMonthly,
      formattedResult: `${roundedMonthly.toFixed(2)} / month`,
      details: {
        monthlyPayment: roundedMonthly,
        totalMonths: n,
        totalPaid: Math.round(totalPaid * 100) / 100,
        totalInterest: Math.round(totalInterest * 100) / 100,
      },
    };
  }

  // compound interest (monthly compounding)
  const r = rPct / 100;
  const futureValue = P * Math.pow(1 + r / 12, 12 * yrs);
  const totalInterest = futureValue - P;
  const roundedFv = Math.round(futureValue * 100) / 100;
  return {
    mode,
    inputSummary: `Compound Interest P=${P}, rate=${rPct}%, years=${yrs}`,
    resultValue: roundedFv,
    formattedResult: `${roundedFv.toFixed(2)} future value`,
    details: {
      principal: P,
      annualRatePct: rPct,
      years: yrs,
      futureValue: roundedFv,
      totalInterestEarned: Math.round(totalInterest * 100) / 100,
    },
  };
}

// ============================================================================
// WORKSPACE DOCUMENT & FILE WRITER
// ============================================================================

export function buildWorkspaceFileEntry(params: {
  fileName: string;
  content: string;
  mimeType?: string;
}): FileWriterResult {
  const rawName = String(params.fileName || 'inans-note.md')
    .replace(/[\\/]+/g, '_')
    .replace(/\.\./g, '')
    .trim()
    .slice(0, 96);
  const safeName = rawName || `inans-document-${Date.now()}.md`;
  const textContent = String(params.content || '').slice(0, 120_000);
  const ext = path.extname(safeName).toLowerCase();
  const inferredMime =
    params.mimeType ||
    (ext === '.csv'
      ? 'text/csv'
      : ext === '.json'
        ? 'application/json'
        : ext === '.html'
          ? 'text/html'
          : ext === '.py'
            ? 'text/x-python'
            : ext === '.md'
              ? 'text/markdown'
              : 'text/plain');

  const file: WorkspaceFileEntry = {
    id: `wsfile-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: safeName,
    type: inferredMime,
    size: Buffer.byteLength(textContent, 'utf8'),
    source: 'toolbox',
    content: textContent,
    updatedAt: new Date().toISOString(),
  };

  return {
    file,
    saved: true,
    note: `Created and saved "${safeName}" (${file.size} bytes) into your Inans workspace files.`,
  };
}

// ============================================================================
// ACADEMIC & RESEARCH PAPERS (OFFICIAL ARXIV API)
// ============================================================================

function reconstructOpenAlexAbstract(inverted?: Record<string, number[]> | null): string {
  if (!inverted || typeof inverted !== 'object') return '';
  const words: Array<{ pos: number; word: string }> = [];
  for (const [word, positions] of Object.entries(inverted)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      words.push({ pos, word });
    }
  }
  words.sort((a, b) => a.pos - b.pos);
  return words.map((w) => w.word).join(' ').slice(0, 480);
}

export async function searchAcademicPapers(params: {
  query: string;
  maxResults?: number;
  sortBy?: 'relevance' | 'lastUpdatedDate' | 'submittedDate';
}): Promise<AcademicPaperResult> {
  const q = String(params.query || '').trim();
  const maxResults = Math.min(8, Math.max(1, Number(params.maxResults || 5)));
  const sortBy =
    params.sortBy === 'lastUpdatedDate' || params.sortBy === 'submittedDate' ? params.sortBy : 'relevance';

  if (!q) {
    return { query: q, papers: [], error: 'Research query is required.' };
  }

  // Race fast scholarly providers and return immediately when the first returns papers
  const oaSort = sortBy === 'relevance' ? '' : '&sort=publication_date:desc';
  const oaUrl = `https://api.openalex.org/works?search=${encodeURIComponent(q)}&per-page=${maxResults}${oaSort}&mailto=inansdaniel@gmail.com`;
  const crUrl = `https://api.crossref.org/works?query=${encodeURIComponent(q)}&rows=${maxResults}&mailto=inansdaniel@gmail.com`;
  const arxivUrl = `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(q)}&start=0&max_results=${maxResults}&sortBy=${sortBy}&sortOrder=descending`;
  const europePmcUrl = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(q)}&format=json&pageSize=${maxResults}`;
  const doajUrl = `https://doaj.org/api/search/articles/${encodeURIComponent(q)}?pageSize=${maxResults}`;

  const fetchArxiv = async () => {
    const res = await fetch(arxivUrl, {
      headers: { 'User-Agent': 'InansCompanion/1.0 (mailto:inansdaniel@gmail.com)' },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) throw new Error(`arXiv ${res.status}`);
    const xml = await res.text();
    const entryMatches = xml.match(/<entry>[\s\S]*?<\/entry>/gi) || [];
    const extractTag = (block: string, tag: string) => {
      const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
      return m ? decodeHtmlEntities(m[1].replace(/\s+/g, ' ').trim()) : '';
    };
    const papers = entryMatches.slice(0, maxResults).map((entry) => {
      const rawId = extractTag(entry, 'id');
      const shortId = rawId.split('/abs/').pop() || rawId;
      const title = extractTag(entry, 'title');
      const published = extractTag(entry, 'published').slice(0, 10);
      const summary = extractTag(entry, 'summary').slice(0, 480);
      const authorMatches = entry.match(/<author>\s*<name>([\s\S]*?)<\/name>[\s\S]*?<\/author>/gi) || [];
      const authors = authorMatches
        .slice(0, 5)
        .map((a) => decodeHtmlEntities(a.replace(/<\/?[^>]+>/g, '').trim()));
      const pdfMatch = entry.match(/<link[^>]*title=["']pdf["'][^>]*href=["']([^"']+)["']/i);
      const pdfUrl = pdfMatch ? pdfMatch[1] : rawId.replace('/abs/', '/pdf/');
      return { id: shortId, title, authors, published, summary, abstractUrl: rawId, pdfUrl };
    }).filter((p) => p.title);
    if (papers.length === 0) throw new Error('arXiv empty');
    return papers;
  };

  const fetchEuropePmc = async () => {
    const res = await fetch(europePmcUrl, {
      headers: { 'User-Agent': 'InansCompanion/1.0 (mailto:inansdaniel@gmail.com)' },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) throw new Error(`EuropePMC ${res.status}`);
    const data: any = await res.json();
    const list = Array.isArray(data?.resultList?.result) ? data.resultList.result : [];
    const papers = list.slice(0, maxResults).map((it: any) => {
      const pmid = String(it.pmid || it.id || '');
      const doi = it.doi ? String(it.doi) : '';
      const abstractUrl = doi
        ? `https://doi.org/${doi}`
        : (it.source && pmid ? `https://europepmc.org/article/${it.source}/${pmid}` : 'https://europepmc.org');
      const authorList = typeof it.authorString === 'string'
        ? it.authorString.split(',').map((a: string) => a.trim()).filter(Boolean).slice(0, 5)
        : [];
      return {
        id: doi || pmid,
        title: stripTags(String(it.title || 'Untitled Research Work')),
        authors: authorList,
        published: String(it.firstPublicationDate || it.pubYear || ''),
        summary: stripTags(String(it.abstractText || '')).slice(0, 480) ||
          `Published in ${it.journalTitle || 'Europe PMC'}${it.pubYear ? ` (${it.pubYear})` : ''}`,
        abstractUrl,
        pdfUrl: it.pmcid ? `https://europepmc.org/articles/${it.pmcid}?pdf=render` : undefined,
      };
    }).filter((p: any) => p.title);
    if (papers.length === 0) throw new Error('EuropePMC empty');
    return papers;
  };

  const fetchDoaj = async () => {
    const res = await fetch(doajUrl, {
      headers: { 'User-Agent': 'InansCompanion/1.0 (mailto:inansdaniel@gmail.com)' },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) throw new Error(`DOAJ ${res.status}`);
    const data: any = await res.json();
    const list = Array.isArray(data?.results) ? data.results : [];
    const papers = list.slice(0, maxResults).map((r: any) => {
      const b = r?.bibjson || {};
      const authors = Array.isArray(b.author)
        ? b.author.slice(0, 5).map((a: any) => String(a?.name || '').trim()).filter(Boolean)
        : [];
      const doiObj = Array.isArray(b.identifier) ? b.identifier.find((id: any) => id?.type === 'doi') : null;
      const fulltextLink = Array.isArray(b.link) ? b.link.find((l: any) => l?.type === 'fulltext')?.url : '';
      const landingUrl = fulltextLink || (doiObj?.id ? `https://doi.org/${doiObj.id}` : '');
      return {
        id: String(doiObj?.id || r?.id || ''),
        title: stripTags(String(b.title || 'Open-Access Article')),
        authors,
        published: String(b.year || ''),
        summary: stripTags(String(b.abstract || '')).slice(0, 480) ||
          `Published in ${b.journal?.title || 'Open-Access Journal'}${b.year ? ` (${b.year})` : ''}`,
        abstractUrl: String(landingUrl || 'https://doaj.org'),
      };
    }).filter((p: any) => p.title);
    if (papers.length === 0) throw new Error('DOAJ empty');
    return papers;
  };

  const fetchOpenAlex = async () => {
    const res = await fetch(oaUrl, {
      headers: { 'User-Agent': 'InansCompanion/1.0 (mailto:inansdaniel@gmail.com)' },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) throw new Error(`OpenAlex ${res.status}`);
    const data: any = await res.json();
    const results = Array.isArray(data?.results) ? data.results : [];
    const papers = results.slice(0, maxResults).map((w: any) => {
      const abstract = reconstructOpenAlexAbstract(w.abstract_inverted_index);
      const authors = Array.isArray(w.authorships)
        ? w.authorships.slice(0, 5).map((a: any) => a?.author?.display_name).filter(Boolean)
        : [];
      const landingUrl = w.primary_location?.landing_page_url || w.doi || w.id || '';
      const pdfUrl = w.open_access?.oa_url || w.primary_location?.pdf_url || undefined;
      return {
        id: String(w.doi || w.id || '').replace('https://doi.org/', '').replace('https://openalex.org/', ''),
        title: String(w.title || 'Untitled Research Work'),
        authors,
        published: String(w.publication_date || w.publication_year || ''),
        summary: abstract || `Published ${w.publication_year || ''}${w.cited_by_count ? ` • Cited ${w.cited_by_count} times` : ''}`.trim(),
        abstractUrl: String(landingUrl),
        pdfUrl: pdfUrl ? String(pdfUrl) : undefined,
      };
    }).filter((p: any) => p.title);
    if (papers.length === 0) throw new Error('OpenAlex empty');
    return papers;
  };

  const fetchCrossref = async () => {
    const res = await fetch(crUrl, {
      headers: { 'User-Agent': 'InansCompanion/1.0 (mailto:inansdaniel@gmail.com)' },
      signal: AbortSignal.timeout(3800),
    });
    if (!res.ok) throw new Error(`Crossref ${res.status}`);
    const data: any = await res.json();
    const items = Array.isArray(data?.message?.items) ? data.message.items : [];
    const papers = items.slice(0, maxResults).map((it: any) => ({
      id: String(it.DOI || ''),
      title: Array.isArray(it.title) && it.title[0] ? String(it.title[0]) : 'Research Publication',
      authors: Array.isArray(it.author)
        ? it.author.slice(0, 5).map((a: any) => [a.given, a.family].filter(Boolean).join(' '))
        : [],
      published: Array.isArray(it.issued?.['date-parts']?.[0])
        ? it.issued['date-parts'][0].join('-')
        : '',
      summary: stripTags(String(it.abstract || '')).slice(0, 480) || `Published in ${it['container-title']?.[0] || 'Journal'}`,
      abstractUrl: String(it.URL || (it.DOI ? `https://doi.org/${it.DOI}` : '')),
    })).filter((p: any) => p.title);
    if (papers.length === 0) throw new Error('Crossref empty');
    return papers;
  };

  try {
    const papers = await Promise.any([
      fetchArxiv(),
      fetchEuropePmc(),
      fetchDoaj(),
      fetchOpenAlex(),
      fetchCrossref(),
    ]);
    return { query: q, papers };
  } catch {
    return { query: q, papers: [], error: 'Academic search providers are temporarily unreachable.' };
  }
}

// ============================================================================
// WIKIPEDIA ENCYCLOPEDIA & LIVE NEWS HEADLINES
// ============================================================================

export async function lookupWikipediaOrHeadlines(params: {
  mode: 'wikipedia' | 'news_headlines';
  query?: string;
  topic?: 'world' | 'tech' | 'science' | 'business';
  maxResults?: number;
}): Promise<WikipediaKnowledgeResult> {
  const mode = params.mode === 'news_headlines' ? 'news_headlines' : 'wikipedia';
  const maxResults = Math.min(10, Math.max(1, Number(params.maxResults || 6)));

  if (mode === 'wikipedia') {
    const q = String(params.query || '').trim();
    if (!q) {
      return { mode, query: q, error: 'Wikipedia search query is required.' };
    }
    try {
      const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&utf8=&format=json&srlimit=4`;
      const sRes = await fetch(searchUrl, {
        headers: { 'User-Agent': 'InansCompanion/1.0' },
        signal: AbortSignal.timeout(8000),
      });
      const sData: any = sRes.ok ? await sRes.json() : null;
      const results = Array.isArray(sData?.query?.search) ? sData.query.search : [];
      if (results.length === 0) {
        return { mode, query: q, error: `No Wikipedia article found for "${q}".` };
      }

      const topTitle = String(results[0].title || q);
      const slug = encodeURIComponent(topTitle.replace(/ /g, '_'));
      const sumRes = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`, {
        headers: { 'User-Agent': 'InansCompanion/1.0' },
        signal: AbortSignal.timeout(8000),
      });
      const sumData: any = sumRes.ok ? await sumRes.json() : null;

      return {
        mode,
        query: q,
        title: sumData?.title || topTitle,
        summary: sumData?.extract || stripTags(String(results[0].snippet || '')),
        url: sumData?.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${slug}`,
        relatedTopics: results.slice(1, 4).map((r: any) => ({
          title: String(r.title || ''),
          snippet: stripTags(String(r.snippet || '')),
        })),
      };
    } catch (err: any) {
      return { mode, query: q, error: err?.message || 'Wikipedia lookup failed.' };
    }
  }

  // news_headlines
  const rawTopic = String(params.topic || params.query || 'world').trim().toLowerCase();
  const normalizedTopic: 'world' | 'tech' | 'science' | 'business' =
    /\b(tech|technology|software|ai|computing|cyber|startup|dev)\b/i.test(rawTopic)
      ? 'tech'
      : /\b(science|scientific|health|medicine|climate|space|physics|biology|environment)\b/i.test(rawTopic)
        ? 'science'
        : /\b(business|finance|economy|market|markets|stock|stocks|crypto)\b/i.test(rawTopic)
          ? 'business'
          : 'world';
  try {
    if (normalizedTopic === 'tech') {
      const topIdsRes = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json', {
        signal: AbortSignal.timeout(7000),
      });
      if (topIdsRes.ok) {
        const ids: any[] = await topIdsRes.json();
        const topSlice = Array.isArray(ids) ? ids.slice(0, maxResults) : [];
        const items = await Promise.all(
          topSlice.map((id) =>
            fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, {
              signal: AbortSignal.timeout(5000),
            })
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null)
          )
        );
        const headlines = items
          .filter((it: any) => it && it.title)
          .map((it: any) => ({
            title: String(it.title),
            url: String(it.url || `https://news.ycombinator.com/item?id=${it.id}`),
            publishedAt:
              typeof it.time === 'number' && Number.isFinite(it.time) && it.time > 0
                ? new Date(it.time * 1000).toISOString()
                : undefined,
            source: 'Hacker News',
          }));
        if (headlines.length > 0) {
          return { mode, query: normalizedTopic, headlines };
        }
      }
    }

    const bbcSection =
      normalizedTopic === 'science'
        ? 'science_and_environment'
        : normalizedTopic === 'business'
          ? 'business'
          : normalizedTopic === 'tech'
            ? 'technology'
            : 'world';
    const rssRes = await fetch(`https://feeds.bbci.co.uk/news/${bbcSection}/rss.xml`, {
      headers: { 'User-Agent': 'InansCompanion/1.0' },
      signal: AbortSignal.timeout(8000),
    });
    if (!rssRes.ok) {
      return { mode, query: normalizedTopic, error: `News feed returned HTTP ${rssRes.status}` };
    }
    const xml = await rssRes.text();
    const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
    const extractRss = (block: string, tag: string) => {
      const m = block.match(new RegExp(`<${tag}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?<\\/${tag}>`, 'i'));
      return m ? decodeHtmlEntities(m[1].trim()) : '';
    };
    const headlines = itemMatches.slice(0, maxResults).map((it) => ({
      title: extractRss(it, 'title'),
      url: extractRss(it, 'link'),
      publishedAt: extractRss(it, 'pubDate'),
      source: `BBC News (${normalizedTopic})`,
    }));
    return { mode, query: normalizedTopic, headlines };
  } catch (err: any) {
    return { mode, query: normalizedTopic, error: err?.message || 'Headlines fetch failed.' };
  }
}

// ============================================================================
// CODE & LINE-NUMBERED WORKSPACE GREP
// ============================================================================

export function grepWorkspaceFiles(
  files: WorkspaceFileEntry[],
  rawPattern: string,
  options?: {
    isRegex?: boolean;
    caseSensitive?: boolean;
    contextLines?: number;
    fileFilter?: string;
    maxMatches?: number;
  }
): CodeGrepResult {
  const pattern = String(rawPattern || '').trim().slice(0, 200);
  const isRegex = Boolean(options?.isRegex);
  const caseSensitive = Boolean(options?.caseSensitive);
  const contextLines = Math.max(0, Math.min(3, Math.floor(Number(options?.contextLines ?? 1))));
  const fileFilter = String(options?.fileFilter || '').trim().toLowerCase();
  const maxMatches = Math.max(1, Math.min(50, Math.floor(Number(options?.maxMatches ?? 30))));

  const safeFiles = (Array.isArray(files) ? files : []).filter((f): f is WorkspaceFileEntry => {
    if (!f || typeof f !== 'object') return false;
    if (!fileFilter) return true;
    const name = String(f.name || '').toLowerCase();
    return name.includes(fileFilter);
  });

  if (!pattern) {
    return {
      pattern,
      isRegex,
      totalFilesSearched: safeFiles.length,
      totalMatches: 0,
      matches: [],
      error: 'Search pattern is required.',
    };
  }

  let regex: RegExp | null = null;
  if (isRegex) {
    try {
      regex = new RegExp(pattern, caseSensitive ? '' : 'i');
    } catch (err: any) {
      return {
        pattern,
        isRegex,
        totalFilesSearched: safeFiles.length,
        totalMatches: 0,
        matches: [],
        error: `Invalid regex pattern: ${err?.message || 'Syntax error'}`,
      };
    }
  }

  const needle = caseSensitive ? pattern : pattern.toLowerCase();
  const matches: CodeGrepMatchLine[] = [];
  let totalMatches = 0;

  for (const f of safeFiles) {
    const fileName = String(f.name || f.id || 'untitled.txt');
    const fileId = String(f.id || fileName);
    const lines = String(f.content || '').split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const matched = regex
        ? regex.test(line)
        : (caseSensitive ? line.includes(needle) : line.toLowerCase().includes(needle));

      if (!matched) continue;
      totalMatches++;
      if (matches.length < maxMatches) {
        const before = contextLines > 0
          ? lines.slice(Math.max(0, i - contextLines), i).map((l, idx) => `L${Math.max(1, i - contextLines + 1 + idx)}: ${l.slice(0, 180)}`)
          : undefined;
        const after = contextLines > 0
          ? lines.slice(i + 1, Math.min(lines.length, i + 1 + contextLines)).map((l, idx) => `L${i + 2 + idx}: ${l.slice(0, 180)}`)
          : undefined;
        matches.push({
          fileId,
          fileName,
          lineNumber: i + 1,
          lineText: line.slice(0, 260),
          contextBefore: before && before.length > 0 ? before : undefined,
          contextAfter: after && after.length > 0 ? after : undefined,
        });
      }
    }
  }

  return {
    pattern,
    isRegex,
    totalFilesSearched: safeFiles.length,
    totalMatches,
    matches,
  };
}

// ============================================================================
// SURGICAL WORKSPACE FILE EDITOR
// ============================================================================

export function editWorkspaceFile(
  files: WorkspaceFileEntry[],
  params: {
    fileNameOrId: string;
    searchText?: string;
    replaceText?: string;
    replaceAll?: boolean;
    startLine?: number;
    endLine?: number;
    newContentForLines?: string;
  }
): FileEditorResult {
  const safeFiles = (Array.isArray(files) ? files : []).filter((f): f is WorkspaceFileEntry => Boolean(f && typeof f === 'object'));
  const target = String(params.fileNameOrId || '').trim().toLowerCase();
  const matched =
    safeFiles.find((f) => String(f.id || '').toLowerCase() === target) ||
    safeFiles.find((f) => String(f.name || '').toLowerCase() === target) ||
    safeFiles.find((f) => target && String(f.name || '').toLowerCase().includes(target));

  if (!matched) {
    return {
      updated: false,
      replacementsCount: 0,
      linesAdded: 0,
      linesRemoved: 0,
      note: `Could not locate workspace file "${params.fileNameOrId}".`,
      error: safeFiles.length === 0
        ? 'No workspace files are currently loaded.'
        : `File "${params.fileNameOrId}" not found. Available: ${safeFiles.map((f) => f.name).join(', ')}`,
    };
  }

  const original = String(matched.content || '');
  let updatedContent = original;
  let replacementsCount = 0;

  if (typeof params.searchText === 'string' && params.searchText.length > 0) {
    const search = params.searchText;
    const replacement = String(params.replaceText ?? '');
    if (!original.includes(search)) {
      return {
        updated: false,
        replacementsCount: 0,
        linesAdded: 0,
        linesRemoved: 0,
        note: `Target snippet was not found in "${matched.name}".`,
        error: `Exact text "${search.slice(0, 80)}" not found in ${matched.name}. Inspect exact lines with grep_workspace_files or read_workspace_file first.`,
      };
    }
    if (params.replaceAll) {
      const parts = original.split(search);
      replacementsCount = parts.length - 1;
      updatedContent = parts.join(replacement);
    } else {
      const idx = original.indexOf(search);
      replacementsCount = 1;
      updatedContent = original.slice(0, idx) + replacement + original.slice(idx + search.length);
    }
  } else if (typeof params.startLine === 'number' && typeof params.newContentForLines === 'string') {
    const oldLines = original.split('\n');
    const sLine = Math.max(1, Math.min(oldLines.length + 1, Math.floor(params.startLine)));
    const eLine = Math.max(sLine, Math.min(oldLines.length, Math.floor(params.endLine ?? sLine)));
    const inserted = params.newContentForLines.split('\n');
    const nextLines = [
      ...oldLines.slice(0, sLine - 1),
      ...inserted,
      ...oldLines.slice(eLine),
    ];
    updatedContent = nextLines.join('\n');
    replacementsCount = 1;
  } else {
    return {
      updated: false,
      replacementsCount: 0,
      linesAdded: 0,
      linesRemoved: 0,
      note: 'Provide either searchText + replaceText or startLine + newContentForLines.',
      error: 'Missing edit instructions (searchText or startLine).',
    };
  }

  updatedContent = updatedContent.slice(0, 120_000);
  const oldLinesCount = original.split('\n').length;
  const newLinesCount = updatedContent.split('\n').length;
  const linesAdded = Math.max(0, newLinesCount - oldLinesCount);
  const linesRemoved = Math.max(0, oldLinesCount - newLinesCount);

  const editedFile: WorkspaceFileEntry = {
    ...matched,
    content: updatedContent,
    size: Buffer.byteLength(updatedContent, 'utf8'),
    updatedAt: new Date().toISOString(),
  };

  const diffLines: string[] = [];
  if (params.searchText) {
    for (const l of params.searchText.split('\n').slice(0, 8)) diffLines.push(`- ${l}`);
    for (const l of String(params.replaceText ?? '').split('\n').slice(0, 8)) diffLines.push(`+ ${l}`);
  } else {
    diffLines.push(`@ Lines ${params.startLine}–${params.endLine ?? params.startLine} replaced`);
    for (const l of String(params.newContentForLines ?? '').split('\n').slice(0, 10)) diffLines.push(`+ ${l}`);
  }

  return {
    file: editedFile,
    updated: true,
    replacementsCount,
    linesAdded,
    linesRemoved,
    diffPreview: diffLines.join('\n').slice(0, 1800),
    note: `Updated "${editedFile.name}" (${replacementsCount} replacement${replacementsCount === 1 ? '' : 's'}, ${newLinesCount} total lines).`,
  };
}

// ============================================================================
// DETERMINISTIC STRUCTURED DATA TRANSFORMER & PROFILER
// ============================================================================

function parseCsvRows(rawCsv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < rawCsv.length; i++) {
    const ch = rawCsv[i];
    if (inQuotes) {
      if (ch === '"' && rawCsv[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && rawCsv[i + 1] === '\n') i++;
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

function escapeCsvCell(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function transformStructuredData(params: {
  rawData: string;
  inputFormat?: 'auto' | 'csv' | 'json' | 'markdown_table' | 'text';
  outputFormat?: 'json' | 'csv' | 'markdown_table' | 'stats';
  regexExtract?: string;
}): DataTransformerResult {
  const raw = String(params.rawData || '').trim().slice(0, 120_000);
  const outputFormat = params.outputFormat || 'stats';
  if (!raw) {
    return {
      inputFormat: 'text',
      outputFormat,
      rowCount: 0,
      columns: [],
      columnStats: [],
      formattedOutput: '',
      error: 'rawData input is required.',
    };
  }

  let regexMatches: string[] | undefined;
  if (params.regexExtract && params.regexExtract.trim()) {
    try {
      const re = new RegExp(params.regexExtract.trim().slice(0, 160), 'g');
      const found = raw.match(re) || [];
      regexMatches = found.slice(0, 100);
    } catch (err: any) {
      return {
        inputFormat: 'text',
        outputFormat,
        rowCount: 0,
        columns: [],
        columnStats: [],
        formattedOutput: '',
        error: `Invalid regexExtract pattern: ${err?.message || 'Syntax error'}`,
      };
    }
  }

  let detectedFormat: DataTransformerResult['inputFormat'] =
    params.inputFormat && params.inputFormat !== 'auto' ? params.inputFormat : 'text';
  if (detectedFormat === 'text' && (!params.inputFormat || params.inputFormat === 'auto')) {
    if (raw.startsWith('{') || raw.startsWith('[')) {
      detectedFormat = 'json';
    } else if (/^\|.+\|\s*\n\|[\s:|-]+\|/m.test(raw)) {
      detectedFormat = 'markdown_table';
    } else if (raw.includes(',') && raw.split('\n').length >= 2) {
      detectedFormat = 'csv';
    }
  }

  let records: Record<string, any>[] = [];
  let columns: string[] = [];

  try {
    if (detectedFormat === 'json') {
      const parsed = JSON.parse(raw);
      const arr = Array.isArray(parsed)
        ? parsed
        : (parsed && typeof parsed === 'object' ? [parsed] : [{ value: parsed }]);
      const colSet = new Set<string>();
      for (const item of arr.slice(0, 1000)) {
        if (item && typeof item === 'object' && !Array.isArray(item)) {
          Object.keys(item).forEach((k) => colSet.add(k));
          records.push(item);
        } else {
          colSet.add('value');
          records.push({ value: item });
        }
      }
      columns = Array.from(colSet).slice(0, 40);
    } else if (detectedFormat === 'markdown_table') {
      const lines = raw.split('\n').map((l) => l.trim()).filter((l) => l.startsWith('|'));
      if (lines.length >= 2) {
        const splitRow = (line: string) =>
          line.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
        columns = splitRow(lines[0]).slice(0, 40);
        const startIdx = /^[\s|:-]+$/.test(lines[1]) ? 2 : 1;
        for (const line of lines.slice(startIdx, startIdx + 1000)) {
          const cells = splitRow(line);
          const rec: Record<string, any> = {};
          columns.forEach((col, i) => {
            rec[col] = cells[i] ?? '';
          });
          records.push(rec);
        }
      }
    } else if (detectedFormat === 'csv') {
      const matrix = parseCsvRows(raw);
      if (matrix.length >= 1) {
        columns = matrix[0].slice(0, 40);
        for (const row of matrix.slice(1, 1001)) {
          const rec: Record<string, any> = {};
          columns.forEach((col, i) => {
            const v = row[i] ?? '';
            const num = v !== '' && !Number.isNaN(Number(v)) ? Number(v) : v;
            rec[col] = num;
          });
          records.push(rec);
        }
      }
    } else {
      const nonEmptyLines = raw.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 1000);
      columns = ['line', 'text'];
      records = nonEmptyLines.map((text, idx) => ({ line: idx + 1, text }));
    }
  } catch (err: any) {
    return {
      inputFormat: detectedFormat,
      outputFormat,
      rowCount: 0,
      columns: [],
      columnStats: [],
      formattedOutput: '',
      regexMatches,
      error: `Failed to parse as ${detectedFormat}: ${err?.message || 'Invalid structure'}`,
    };
  }

  const columnStats: DataTransformerColumnStats[] = columns.map((col) => {
    let numCount = 0;
    let strCount = 0;
    let boolCount = 0;
    let nullCount = 0;
    const nums: number[] = [];

    for (const r of records) {
      const v = r[col];
      if (v === null || v === undefined || v === '') {
        nullCount++;
      } else if (typeof v === 'number' && Number.isFinite(v)) {
        numCount++;
        nums.push(v);
      } else if (typeof v === 'boolean' || v === 'true' || v === 'false') {
        boolCount++;
      } else if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) {
        numCount++;
        nums.push(Number(v));
      } else {
        strCount++;
      }
    }

    const inferredType: DataTransformerColumnStats['inferredType'] =
      numCount > 0 && strCount === 0 && boolCount === 0
        ? 'number'
        : boolCount > 0 && strCount === 0 && numCount === 0
          ? 'boolean'
          : strCount > 0 && numCount === 0 && boolCount === 0
            ? 'string'
            : numCount + strCount + boolCount === 0
              ? 'string'
              : 'mixed';

    const stats: DataTransformerColumnStats = {
      column: col,
      inferredType,
      nonNullCount: records.length - nullCount,
      nullCount,
    };
    if (nums.length > 0) {
      const min = Math.min(...nums);
      const max = Math.max(...nums);
      const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
      stats.numericMin = Math.round(min * 10000) / 10000;
      stats.numericMax = Math.round(max * 10000) / 10000;
      stats.numericMean = Math.round(mean * 10000) / 10000;
    }
    return stats;
  });

  let formattedOutput = '';
  if (outputFormat === 'json') {
    formattedOutput = JSON.stringify(records.slice(0, 200), null, 2).slice(0, 16_000);
  } else if (outputFormat === 'csv') {
    const header = columns.map(escapeCsvCell).join(',');
    const body = records.slice(0, 250).map((r) => columns.map((c) => escapeCsvCell(r[c])).join(','));
    formattedOutput = [header, ...body].join('\n').slice(0, 16_000);
  } else if (outputFormat === 'markdown_table') {
    const safeCell = (v: unknown) => String(v ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ').slice(0, 80);
    const header = `| ${columns.map(safeCell).join(' | ')} |`;
    const sep = `| ${columns.map(() => '---').join(' | ')} |`;
    const rowsMd = records.slice(0, 80).map((r) => `| ${columns.map((c) => safeCell(r[c])).join(' | ')} |`);
    formattedOutput = [header, sep, ...rowsMd].join('\n').slice(0, 16_000);
  } else {
    formattedOutput = columnStats
      .map((s) => {
        const rangeStr = s.numericMean !== undefined
          ? ` | min=${s.numericMin}, max=${s.numericMax}, mean=${s.numericMean}`
          : '';
        return `${s.column} (${s.inferredType}): ${s.nonNullCount} non-null, ${s.nullCount} empty${rangeStr}`;
      })
      .join('\n')
      .slice(0, 12_000);
  }

  return {
    inputFormat: detectedFormat,
    outputFormat,
    rowCount: records.length,
    columns,
    columnStats,
    formattedOutput,
    regexMatches,
  };
}

// ============================================================================
// SSRF-SAFE LIVE WEB LINK & REFERENCE VERIFIER
// ============================================================================

async function verifySingleLink(rawUrl: string): Promise<LinkVerifierEntry> {
  const startedAt = Date.now();
  try {
    let currentUrl = await validatePublicHttpUrl(rawUrl);
    let response: Response | null = null;
    let redirected = false;

    for (let hops = 0; hops < 4; hops++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7500);
      try {
        response = await fetch(currentUrl.toString(), {
          method: 'GET',
          signal: controller.signal,
          redirect: 'manual',
          headers: REALISTIC_BROWSER_HEADERS,
        });
      } finally {
        clearTimeout(timer);
      }

      if (response.status >= 300 && response.status < 400) {
        const loc = response.headers.get('location');
        if (!loc) break;
        redirected = true;
        const resolved = new URL(loc, currentUrl).toString();
        currentUrl = await validatePublicHttpUrl(resolved);
        continue;
      }
      break;
    }

    if (!response) {
      return {
        url: rawUrl,
        reachable: false,
        latencyMs: Date.now() - startedAt,
        error: 'No HTTP response received',
      };
    }

    const contentType = response.headers.get('content-type') || '';
    let title: string | undefined;
    if (contentType.includes('html')) {
      const snippet = (await response.text().catch(() => '')).slice(0, 24_000);
      const tMatch = snippet.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      if (tMatch?.[1]) {
        title = decodeHtmlEntities(tMatch[1].replace(/\s+/g, ' ').trim()).slice(0, 140);
      }
    }

    return {
      url: rawUrl,
      finalUrl: currentUrl.toString(),
      reachable: response.status >= 200 && response.status < 400,
      statusCode: response.status,
      title,
      contentType: contentType.split(';')[0].trim() || undefined,
      redirected,
      latencyMs: Date.now() - startedAt,
    };
  } catch (err: any) {
    return {
      url: rawUrl,
      reachable: false,
      latencyMs: Date.now() - startedAt,
      error: err?.message || 'Link verification failed',
    };
  }
}

export async function verifyWebLinks(urls: string[]): Promise<LinkVerifierResult> {
  const uniqueUrls = Array.from(
    new Set(
      (Array.isArray(urls) ? urls : [])
        .map((u) => String(u || '').trim())
        .filter((u) => u.length > 0)
    )
  ).slice(0, 6);

  const results = await Promise.all(uniqueUrls.map((u) => verifySingleLink(u)));
  return {
    checkedCount: results.length,
    reachableCount: results.filter((r) => r.reachable).length,
    results,
  };
}


