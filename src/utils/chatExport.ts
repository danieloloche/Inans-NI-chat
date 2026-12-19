import { Message } from '../types';

export interface ChatExportOptions {
  sessionId?: string;
  sessionTitle?: string;
  userName?: string;
  cognitiveMode?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  source?: string;
}

export interface ChatExportResult {
  filename: string;
  content: string;
  messageCount: number;
  exportedAtIso: string;
}

function extractMoodTag(raw: string): string | null {
  if (!raw) return null;
  const match = raw.match(/\[MOOD:\s*([^\]]+)\]/i);
  return match ? match[1].trim() : null;
}

function sanitizeExportText(raw: string): string {
  if (!raw) return '';

  let text = raw
    .replace(/<(?:thought|think|reasoning)>[\s\S]*?<\/(?:thought|think|reasoning)>/gi, '')
    .replace(/^<(?:thought|think|reasoning)>[\s\S]*?(?:$|(?=[A-Za-z0-9#*-]))/i, '')
    .replace(/\[MOOD:\s*[^\]]+\]/gi, '');

  text = text.replace(/<decision>([\s\S]*?)<\/decision>/gi, (_match, inner) => {
    try {
      const parsed = JSON.parse(String(inner).trim());
      const parts: string[] = [];
      if (parsed.decision) parts.push(`Decision: ${parsed.decision}`);
      if (parsed.confidence) parts.push(`Confidence: ${parsed.confidence}`);
      if (parsed.rationale) parts.push(`Rationale: ${parsed.rationale}`);
      return parts.join('\n');
    } catch {
      return String(inner).trim();
    }
  });

  return text
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseTimestamp(value: Date | string | number | undefined): Date | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatFullTimestamp(value: Date | string | number | undefined): string {
  const d = parseTimestamp(value);
  if (!d) return 'Unknown';
  const local = d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  return `${local} (${d.toISOString()})`;
}

function formatMessageTime(value: Date | string | number | undefined): string {
  const d = parseTimestamp(value);
  if (!d) return 'Unknown time';
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatDuration(start: Date | null, end: Date | null): string {
  if (!start || !end) return 'Single session';
  const diffMs = Math.max(0, end.getTime() - start.getTime());
  const totalSec = Math.floor(diffMs / 1000);
  if (totalSec < 60) return `${totalSec}s`;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins < 60) return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hours}h ${remMins}m` : `${hours}h`;
}

function formatBytes(size?: number): string {
  if (!size || size <= 0) return '';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function slugifyFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'conversation';
}

function getTimezoneLabel(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
  } catch {
    return 'Local';
  }
}

export function formatChatSessionAsTxt(
  messages: Message[],
  options: ChatExportOptions = {}
): ChatExportResult {
  const validMessages = messages.filter(
    (m) =>
      sanitizeExportText(m.text).length > 0 ||
      (m.attachments && m.attachments.length > 0) ||
      (m.generatedImages && m.generatedImages.length > 0)
  );

  const now = new Date();
  const exportedAtIso = now.toISOString();
  const participantName = options.userName?.trim() || 'You';
  const title = options.sessionTitle?.trim() || 'Inans Conversation';
  const timezone = getTimezoneLabel();

  const firstMsgDate = parseTimestamp(validMessages[0]?.timestamp) || parseTimestamp(options.createdAt);
  const lastMsgDate =
    parseTimestamp(validMessages[validMessages.length - 1]?.timestamp) ||
    parseTimestamp(options.updatedAt) ||
    firstMsgDate;

  const userCount = validMessages.filter((m) => m.role === 'user').length;
  const assistantCount = validMessages.filter((m) => m.role === 'model').length;
  const attachmentCount = validMessages.reduce((acc, m) => acc + (m.attachments?.length || 0), 0);
  const imageCount = validMessages.reduce((acc, m) => acc + (m.generatedImages?.length || 0), 0);

  const dateStamp = exportedAtIso.slice(0, 10);
  const timeStamp = exportedAtIso.slice(11, 16).replace(':', '');
  const filename = `inans-${slugifyFilename(title)}-${dateStamp}-${timeStamp}.txt`;

  const dividerHeavy = '========================================================================';
  const dividerLight = '------------------------------------------------------------------------';

  const lines: string[] = [];
  lines.push(dividerHeavy);
  lines.push('  INANS CHAT SESSION TRANSCRIPT');
  lines.push(dividerHeavy);
  lines.push('SESSION METADATA');
  lines.push(dividerLight);
  lines.push(`  Title          : ${title}`);
  if (options.sessionId) {
    lines.push(`  Session ID     : ${options.sessionId}`);
  }
  lines.push(`  Participants   : ${participantName} & Inans`);
  if (options.cognitiveMode) {
    lines.push(`  Cognitive Mode : ${options.cognitiveMode}`);
  }
  if (options.source) {
    lines.push(`  Channel        : ${options.source}`);
  }
  lines.push(`  Session Start  : ${formatFullTimestamp(options.createdAt || firstMsgDate || now)}`);
  lines.push(`  Last Activity  : ${formatFullTimestamp(options.updatedAt || lastMsgDate || now)}`);
  lines.push(`  Session Span   : ${formatDuration(firstMsgDate, lastMsgDate)}`);
  lines.push(`  Exported At    : ${formatFullTimestamp(now)}`);
  lines.push(`  Timezone       : ${timezone}`);
  lines.push(
    `  Summary        : ${validMessages.length} message(s) (${userCount} user, ${assistantCount} inans` +
      `${attachmentCount > 0 ? `, ${attachmentCount} attachment(s)` : ''}` +
      `${imageCount > 0 ? `, ${imageCount} artwork(s)` : ''})`
  );
  lines.push(dividerHeavy);
  lines.push('');

  lines.push('CONVERSATION LOG');
  lines.push(dividerLight);
  lines.push('');

  validMessages.forEach((msg, index) => {
    const turnNumber = String(index + 1).padStart(2, '0');
    const roleTag = msg.role === 'model' ? 'INANS' : msg.role === 'user' ? 'USER' : 'OTHER';
    const speaker =
      msg.role === 'model'
        ? 'Inans'
        : msg.userName?.trim() || participantName;
    const timestamp = formatMessageTime(msg.timestamp);
    const msgDate = parseTimestamp(msg.timestamp);
    const isoStamp = msgDate ? msgDate.toISOString() : '';
    const mood = msg.mood || extractMoodTag(msg.text);
    const cleanedBody = sanitizeExportText(msg.text);

    lines.push(`[#${turnNumber}] [${roleTag}] ${speaker}`);
    lines.push(`  Timestamp : ${timestamp}${isoStamp ? ` | ${isoStamp}` : ''}`);
    if (mood) {
      lines.push(`  Mood      : ${mood}`);
    }
    if (msg.isRemembered) {
      lines.push(`  Memory    : Saved to Inans Permanent Memory`);
    }

    if (msg.attachments && msg.attachments.length > 0) {
      const attachmentList = msg.attachments
        .map((att) => {
          const sizeLabel = formatBytes(att.size);
          return sizeLabel ? `${att.name} (${sizeLabel})` : att.name;
        })
        .join(', ');
      lines.push(`  Attached  : ${attachmentList}`);
    }

    lines.push('');

    if (cleanedBody) {
      const bodyLines = cleanedBody.split('\n').map((line) => `  ${line}`);
      lines.push(...bodyLines);
    }

    if (msg.generatedImages && msg.generatedImages.length > 0) {
      lines.push('');
      lines.push(`  [Generated Artwork: ${msg.generatedImages.length} image(s)]`);
    }

    if (msg.toolsUsed && msg.toolsUsed.length > 0) {
      const toolNames = msg.toolsUsed
        .map((t) => `${t.tool.replace(/_/g, ' ')} (${t.status})`)
        .join(', ');
      lines.push('');
      lines.push(`  Tools Used: ${toolNames}`);
    }

    if (msg.citations && msg.citations.length > 0) {
      lines.push('');
      lines.push('  Sources:');
      msg.citations.forEach((c) => {
        lines.push(`    - ${c.title || c.domain || 'Reference'}: ${c.url}`);
      });
    }

    lines.push('');
    lines.push(dividerLight);
    lines.push('');
  });

  lines.push(dividerHeavy);
  lines.push(`  End of Transcript — Exported ${exportedAtIso}`);
  lines.push(dividerHeavy);

  return {
    filename,
    content: lines.join('\n'),
    messageCount: validMessages.length,
    exportedAtIso,
  };
}

export function downloadChatSessionAsTxt(
  messages: Message[],
  options: ChatExportOptions = {}
): ChatExportResult {
  const result = formatChatSessionAsTxt(messages, options);
  const blob = new Blob([result.content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = result.filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return result;
}
