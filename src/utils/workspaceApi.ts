import type {
  WorkspaceCalendarEventItem,
  WorkspaceContactItem,
  WorkspaceGmailItem,
  WorkspaceMeetSpaceItem,
  WorkspaceTaskItem,
} from '../types';

function decodeBase64Url(encoded?: string): string {
  if (!encoded) return '';
  try {
    const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const pad = normalized.length % 4;
    const padded = pad ? normalized + '='.repeat(4 - pad) : normalized;
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return '';
  }
}

function encodeBase64UrlUtf8(raw: string): string {
  const bytes = new TextEncoder().encode(raw);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function extractGmailBody(payload: any): string {
  if (!payload) return '';
  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  if (Array.isArray(payload.parts)) {
    for (const part of payload.parts) {
      if (part.mimeType === 'text/plain' && part.body?.data) {
        return decodeBase64Url(part.body.data);
      }
    }
    for (const part of payload.parts) {
      const nested = extractGmailBody(part);
      if (nested) return nested;
    }
  }
  if (payload.body?.data) {
    return decodeBase64Url(payload.body.data).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  return '';
}

function getHeader(headers: { name?: string; value?: string }[] | undefined, name: string): string {
  if (!Array.isArray(headers)) return '';
  const target = name.toLowerCase();
  const found = headers.find((h) => String(h.name || '').toLowerCase() === target);
  return found?.value ? String(found.value) : '';
}

async function googleFetch(url: string, accessToken: string, init?: RequestInit): Promise<any> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
  });
  const text = await res.text();
  let json: any = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    const errMsg = json?.error?.message || `Google API HTTP ${res.status}`;
    const err = new Error(errMsg);
    (err as any).status = res.status;
    throw err;
  }
  return json;
}

// ============================================================================
// GMAIL REST API
// ============================================================================

export async function listGmailMessages(
  accessToken: string,
  options: { query?: string; maxResults?: number } = {}
): Promise<WorkspaceGmailItem[]> {
  const maxResults = Math.max(1, Math.min(20, options.maxResults ?? 8));
  const params = new URLSearchParams({ maxResults: String(maxResults) });
  if (options.query?.trim()) {
    params.set('q', options.query.trim());
  }
  const listData = await googleFetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?${params.toString()}`,
    accessToken
  );
  const refs: { id: string; threadId?: string }[] = Array.isArray(listData.messages)
    ? listData.messages.slice(0, maxResults)
    : [];

  const items = await Promise.all(
    refs.map(async (ref) => {
      try {
        const msg = await googleFetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(ref.id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date`,
          accessToken
        );
        const headers = msg?.payload?.headers;
        return {
          id: msg.id || ref.id,
          threadId: msg.threadId || ref.threadId,
          subject: getHeader(headers, 'Subject') || '(No subject)',
          from: getHeader(headers, 'From') || 'Unknown sender',
          to: getHeader(headers, 'To'),
          date: getHeader(headers, 'Date'),
          snippet: msg.snippet || '',
        } as WorkspaceGmailItem;
      } catch {
        return {
          id: ref.id,
          threadId: ref.threadId,
          subject: '(Message)',
          from: 'Unknown',
          date: '',
          snippet: '',
        } as WorkspaceGmailItem;
      }
    })
  );
  return items;
}

export async function getGmailMessage(accessToken: string, messageId: string): Promise<WorkspaceGmailItem> {
  const msg = await googleFetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(messageId)}?format=full`,
    accessToken
  );
  const headers = msg?.payload?.headers;
  return {
    id: msg.id || messageId,
    threadId: msg.threadId,
    subject: getHeader(headers, 'Subject') || '(No subject)',
    from: getHeader(headers, 'From') || 'Unknown sender',
    to: getHeader(headers, 'To'),
    date: getHeader(headers, 'Date'),
    snippet: msg.snippet || '',
    bodyText: extractGmailBody(msg.payload).slice(0, 8000),
  };
}

/**
 * MUST ONLY BE CALLED AFTER EXPLICIT USER CONFIRMATION IN UI MODAL/CARD!
 */
export async function sendGmailMessageConfirmed(
  accessToken: string,
  params: { to: string; subject: string; body: string }
): Promise<{ id: string; threadId?: string }> {
  const safeTo = params.to.replace(/[\r\n]/g, '').trim();
  const safeSubject = params.subject.replace(/[\r\n]/g, ' ').trim();
  const mimeLines = [
    `To: ${safeTo}`,
    `Subject: ${safeSubject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    params.body,
  ];
  const raw = encodeBase64UrlUtf8(mimeLines.join('\r\n'));
  const res = await googleFetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', accessToken, {
    method: 'POST',
    body: JSON.stringify({ raw }),
  });
  return { id: res.id, threadId: res.threadId };
}

// ============================================================================
// GOOGLE CALENDAR REST API
// ============================================================================

export async function listCalendarEvents(
  accessToken: string,
  options: { query?: string; maxResults?: number; timeMin?: string } = {}
): Promise<WorkspaceCalendarEventItem[]> {
  const params = new URLSearchParams({
    maxResults: String(Math.max(1, Math.min(25, options.maxResults ?? 10))),
    singleEvents: 'true',
    orderBy: 'startTime',
    timeMin: options.timeMin || new Date().toISOString(),
  });
  if (options.query?.trim()) {
    params.set('q', options.query.trim());
  }
  const data = await googleFetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
    accessToken
  );
  const items = Array.isArray(data.items) ? data.items : [];
  return items.map((ev: any) => ({
    id: ev.id,
    summary: ev.summary || '(Untitled Event)',
    start: ev.start?.dateTime || ev.start?.date || '',
    end: ev.end?.dateTime || ev.end?.date || '',
    location: ev.location || '',
    description: ev.description || '',
    htmlLink: ev.htmlLink || '',
    attendees: Array.isArray(ev.attendees) ? ev.attendees.map((a: any) => a.email).filter(Boolean) : [],
  }));
}

/**
 * MUST ONLY BE CALLED AFTER EXPLICIT USER CONFIRMATION IN UI MODAL/CARD!
 */
export async function createCalendarEventConfirmed(
  accessToken: string,
  params: {
    summary: string;
    startIso: string;
    endIso?: string;
    location?: string;
    description?: string;
    attendees?: string[];
  }
): Promise<WorkspaceCalendarEventItem> {
  const startDate = new Date(params.startIso);
  const safeStart = Number.isNaN(startDate.getTime()) ? new Date(Date.now() + 3600_000) : startDate;
  const endDate = params.endIso ? new Date(params.endIso) : new Date(safeStart.getTime() + 3600_000);
  const safeEnd = Number.isNaN(endDate.getTime()) ? new Date(safeStart.getTime() + 3600_000) : endDate;

  const ev = await googleFetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', accessToken, {
    method: 'POST',
    body: JSON.stringify({
      summary: params.summary,
      location: params.location || undefined,
      description: params.description || undefined,
      start: { dateTime: safeStart.toISOString() },
      end: { dateTime: safeEnd.toISOString() },
      attendees: Array.isArray(params.attendees)
        ? params.attendees.filter(Boolean).map((email) => ({ email: email.trim() }))
        : undefined,
    }),
  });
  return {
    id: ev.id,
    summary: ev.summary || params.summary,
    start: ev.start?.dateTime || ev.start?.date || safeStart.toISOString(),
    end: ev.end?.dateTime || ev.end?.date || safeEnd.toISOString(),
    location: ev.location,
    description: ev.description,
    htmlLink: ev.htmlLink,
  };
}

/**
 * MUST ONLY BE CALLED AFTER EXPLICIT USER CONFIRMATION IN UI MODAL/CARD!
 */
export async function deleteCalendarEventConfirmed(
  accessToken: string,
  eventId: string
): Promise<void> {
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok && res.status !== 204) {
    throw new Error(`Calendar delete failed (HTTP ${res.status})`);
  }
}

// ============================================================================
// GOOGLE CONTACTS (PEOPLE API)
// ============================================================================

function formatPerson(person: any): WorkspaceContactItem {
  const names = Array.isArray(person.names) ? person.names : [];
  const emails = Array.isArray(person.emailAddresses)
    ? person.emailAddresses.map((e: any) => e.value).filter(Boolean)
    : [];
  const phones = Array.isArray(person.phoneNumbers)
    ? person.phoneNumbers.map((p: any) => p.value).filter(Boolean)
    : [];
  const orgs = Array.isArray(person.organizations) ? person.organizations : [];
  return {
    resourceName: person.resourceName || '',
    name: names[0]?.displayName || emails[0] || phones[0] || 'Unnamed Contact',
    emails,
    phones,
    organization: orgs[0]?.name || '',
  };
}

export async function listGoogleContacts(
  accessToken: string,
  options: { query?: string; pageSize?: number } = {}
): Promise<WorkspaceContactItem[]> {
  const pageSize = Math.max(1, Math.min(30, options.pageSize ?? 15));
  if (options.query?.trim()) {
    const params = new URLSearchParams({
      query: options.query.trim(),
      readMask: 'names,emailAddresses,phoneNumbers,organizations',
      pageSize: String(pageSize),
    });
    const data = await googleFetch(
      `https://people.googleapis.com/v1/people:searchContacts?${params.toString()}`,
      accessToken
    );
    const results = Array.isArray(data.results) ? data.results : [];
    return results.map((r: any) => formatPerson(r.person || {}));
  }
  const params = new URLSearchParams({
    personFields: 'names,emailAddresses,phoneNumbers,organizations',
    pageSize: String(pageSize),
    sortOrder: 'FIRST_NAME_ASCENDING',
  });
  const data = await googleFetch(
    `https://people.googleapis.com/v1/people/me/connections?${params.toString()}`,
    accessToken
  );
  const connections = Array.isArray(data.connections) ? data.connections : [];
  return connections.map(formatPerson);
}

/**
 * MUST ONLY BE CALLED AFTER EXPLICIT USER CONFIRMATION IN UI MODAL/CARD!
 */
export async function createGoogleContactConfirmed(
  accessToken: string,
  params: { givenName: string; familyName?: string; email?: string; phone?: string; organization?: string }
): Promise<WorkspaceContactItem> {
  const body: Record<string, any> = {
    names: [{ givenName: params.givenName.trim(), familyName: params.familyName?.trim() || undefined }],
  };
  if (params.email?.trim()) {
    body.emailAddresses = [{ value: params.email.trim() }];
  }
  if (params.phone?.trim()) {
    body.phoneNumbers = [{ value: params.phone.trim() }];
  }
  if (params.organization?.trim()) {
    body.organizations = [{ name: params.organization.trim() }];
  }
  const person = await googleFetch('https://people.googleapis.com/v1/people:createContact', accessToken, {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return formatPerson(person);
}

// ============================================================================
// GOOGLE TASKS REST API (MUTATIONS — CONFIRMATION REQUIRED)
// ============================================================================

/**
 * MUST ONLY BE CALLED AFTER EXPLICIT USER CONFIRMATION IN UI MODAL/CARD!
 */
export async function createGoogleTaskConfirmed(
  accessToken: string,
  params: { taskListId?: string; title: string; notes?: string; dueIso?: string }
): Promise<WorkspaceTaskItem> {
  const listId = encodeURIComponent(params.taskListId || '@default');
  const body: Record<string, any> = { title: params.title.trim() };
  if (params.notes?.trim()) body.notes = params.notes.trim();
  if (params.dueIso?.trim()) {
    const dt = new Date(params.dueIso.trim());
    if (!Number.isNaN(dt.getTime())) body.due = dt.toISOString();
  }
  const task = await googleFetch(
    `https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify(body),
    }
  );
  return {
    id: task.id,
    taskListId: params.taskListId || '@default',
    title: task.title || params.title,
    notes: task.notes || '',
    due: task.due || '',
    status: task.status === 'completed' ? 'completed' : 'needsAction',
  };
}

/**
 * MUST ONLY BE CALLED AFTER EXPLICIT USER CONFIRMATION IN UI MODAL/CARD!
 */
export async function updateGoogleTaskStatusConfirmed(
  accessToken: string,
  params: { taskListId?: string; taskId: string; status: 'needsAction' | 'completed' }
): Promise<WorkspaceTaskItem> {
  const listId = encodeURIComponent(params.taskListId || '@default');
  const taskId = encodeURIComponent(params.taskId);
  const task = await googleFetch(
    `https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks/${taskId}`,
    accessToken,
    {
      method: 'PATCH',
      body: JSON.stringify({
        status: params.status,
        completed: params.status === 'completed' ? new Date().toISOString() : null,
      }),
    }
  );
  return {
    id: task.id || params.taskId,
    taskListId: params.taskListId || '@default',
    title: task.title || '',
    notes: task.notes || '',
    due: task.due || '',
    status: task.status === 'completed' ? 'completed' : 'needsAction',
  };
}

/**
 * MUST ONLY BE CALLED AFTER EXPLICIT USER CONFIRMATION IN UI MODAL/CARD!
 */
export async function deleteGoogleTaskConfirmed(
  accessToken: string,
  params: { taskListId?: string; taskId: string }
): Promise<void> {
  const listId = encodeURIComponent(params.taskListId || '@default');
  const taskId = encodeURIComponent(params.taskId);
  const res = await fetch(
    `https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks/${taskId}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok && res.status !== 204) {
    throw new Error(`Task delete failed (HTTP ${res.status})`);
  }
}

// ============================================================================
// GOOGLE MEET REST API (MUTATIONS — CONFIRMATION REQUIRED)
// ============================================================================

/**
 * MUST ONLY BE CALLED AFTER EXPLICIT USER CONFIRMATION IN UI MODAL/CARD!
 */
export async function createGoogleMeetSpaceConfirmed(
  accessToken: string,
  params: { accessType?: 'OPEN' | 'TRUSTED' | 'RESTRICTED' } = {}
): Promise<WorkspaceMeetSpaceItem> {
  const body = params.accessType
    ? { config: { accessType: params.accessType } }
    : {};
  const space = await googleFetch('https://meet.googleapis.com/v2/spaces', accessToken, {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return {
    name: String(space?.name || ''),
    meetingUri: String(space?.meetingUri || ''),
    meetingCode: String(space?.meetingCode || ''),
    accessType: space?.config?.accessType ? String(space.config.accessType) : undefined,
  };
}
