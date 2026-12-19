import { PhoneActionPayload } from '../types';

export interface ScheduledReminder {
  id: string;
  title: string;
  fireAt: number;
  createdAt: number;
}

const REMINDERS_STORAGE_KEY = 'inans_phone_reminders';

/**
 * Validates and returns a safe external or device-scheme URL.
 * Rejects javascript:, data:, vbscript:, and unknown dangerous schemes.
 */
export function sanitizeLaunchUrl(rawUrl?: string): string | undefined {
  if (!rawUrl || typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;

  if (/^(tel:|sms:|mailto:)/i.test(trimmed)) {
    return trimmed;
  }

  try {
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

/**
 * Builds the exact OS deep link or universal app link for a PhoneActionPayload.
 */
export function buildPhoneLaunchUrl(action: PhoneActionPayload, overrideRecipient?: string): string | undefined {
  const recipient = (overrideRecipient ?? action.recipient ?? '').trim();
  const body = (action.messageOrBody || '').trim();
  const query = (action.queryOrLocation || '').trim();
  const subject = (action.subject || action.title || '').trim();

  switch (action.actionType) {
    case 'call': {
      const digits = recipient.replace(/[^\d+*#]/g, '');
      return digits ? `tel:${digits}` : undefined;
    }
    case 'sms': {
      const phone = recipient.replace(/[^\d+*#]/g, '');
      const separator = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent) ? '&' : '?';
      return `sms:${phone}${body ? `${separator}body=${encodeURIComponent(body)}` : ''}`;
    }
    case 'whatsapp': {
      const digits = recipient.replace(/\D/g, '');
      const textParam = body ? `?text=${encodeURIComponent(body)}` : '';
      return digits
        ? `https://wa.me/${digits}${textParam}`
        : `https://wa.me/${textParam}`;
    }
    case 'email': {
      const params = new URLSearchParams();
      if (subject) params.set('subject', subject);
      if (body) params.set('body', body);
      const qStr = params.toString();
      return `mailto:${encodeURIComponent(recipient)}${qStr ? `?${qStr}` : ''}`;
    }
    case 'maps': {
      const dest = query || recipient;
      if (!dest) return 'https://www.google.com/maps';
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(dest)}`;
    }
    case 'calendar': {
      const start = action.startTimeIso ? new Date(action.startTimeIso) : new Date(Date.now() + 60 * 60 * 1000);
      const validStart = isNaN(start.getTime()) ? new Date(Date.now() + 60 * 60 * 1000) : start;
      const end = new Date(validStart.getTime() + 60 * 60 * 1000);
      const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
      const params = new URLSearchParams({
        action: 'TEMPLATE',
        text: subject || 'Inans Scheduled Event',
        dates: `${fmt(validStart)}/${fmt(end)}`,
      });
      if (body) params.set('details', body);
      if (query) params.set('location', query);
      return `https://calendar.google.com/calendar/render?${params.toString()}`;
    }
    case 'youtube': {
      const q = query || body || action.title;
      return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
    }
    case 'spotify': {
      const q = query || body || action.title;
      return `https://open.spotify.com/search/${encodeURIComponent(q)}`;
    }
    case 'telegram': {
      const cleanUser = recipient.replace(/^@/, '').trim();
      if (cleanUser && !cleanUser.includes(' ')) {
        return `https://t.me/${encodeURIComponent(cleanUser)}`;
      }
      return `https://t.me/share/url?url=${encodeURIComponent('https://inans.app')}&text=${encodeURIComponent(body || action.title)}`;
    }
    case 'web_url': {
      return sanitizeLaunchUrl(action.launchUrl || query || recipient);
    }
    default:
      return sanitizeLaunchUrl(action.launchUrl);
  }
}

/**
 * Generates and downloads a standard .ics calendar event file for Apple/Android native calendars.
 */
export function downloadCalendarIcs(action: PhoneActionPayload): void {
  const start = action.startTimeIso ? new Date(action.startTimeIso) : new Date(Date.now() + 60 * 60 * 1000);
  const validStart = isNaN(start.getTime()) ? new Date(Date.now() + 60 * 60 * 1000) : start;
  const end = new Date(validStart.getTime() + 60 * 60 * 1000);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

  const escapeIcs = (str: string) =>
    str.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Inans NI//Phone Action Bridge//EN',
    'BEGIN:VEVENT',
    `UID:inans-${Date.now()}@inans.local`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(validStart)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${escapeIcs(action.subject || action.title || 'Event')}`,
    action.messageOrBody ? `DESCRIPTION:${escapeIcs(action.messageOrBody)}` : '',
    action.queryOrLocation ? `LOCATION:${escapeIcs(action.queryOrLocation)}` : '',
    'END:VEVENT',
    'END:VCALENDAR'
  ].filter(Boolean);

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(action.subject || action.title || 'event').replace(/[^a-z0-9_-]/gi, '_').slice(0, 40)}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Triggers the phone's native Share Sheet (`navigator.share`) or copies as fallback.
 */
export async function shareViaPhoneSheet(payload: { title?: string; text?: string; url?: string }): Promise<'shared' | 'copied' | 'failed'> {
  const shareText = payload.text || payload.title || '';
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: payload.title || 'Inans',
        text: shareText,
        ...(payload.url ? { url: payload.url } : {})
      });
      return 'shared';
    } catch (err: any) {
      if (err?.name === 'AbortError') return 'failed';
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard && shareText) {
    try {
      await navigator.clipboard.writeText(shareText);
      return 'copied';
    } catch {}
  }
  return 'failed';
}

export interface PickedContact {
  name?: string;
  tel?: string;
  email?: string;
}

/**
 * Checks whether the Web Contact Picker API is available (e.g. Chrome on Android).
 */
export function isContactPickerSupported(): boolean {
  return typeof navigator !== 'undefined' && 'contacts' in navigator && typeof (navigator as any).contacts?.select === 'function';
}

/**
 * Prompts the user to pick a phone contact securely using the browser Contact Picker API.
 */
export async function pickPhoneContact(): Promise<PickedContact | null> {
  if (!isContactPickerSupported()) return null;
  try {
    const props = ['name', 'tel', 'email'];
    const selected = await (navigator as any).contacts.select(props, { multiple: false });
    if (Array.isArray(selected) && selected.length > 0) {
      const item = selected[0];
      return {
        name: Array.isArray(item.name) ? item.name[0] : item.name,
        tel: Array.isArray(item.tel) ? item.tel[0] : item.tel,
        email: Array.isArray(item.email) ? item.email[0] : item.email,
      };
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Plays a gentle Web Audio chime when a reminder fires.
 */
export function playReminderChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.14);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + idx * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.5);
    });
  } catch {}
}

export function loadStoredReminders(): ScheduledReminder[] {
  try {
    const raw = localStorage.getItem(REMINDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStoredReminders(reminders: ScheduledReminder[]): void {
  try {
    localStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(reminders.slice(0, 20)));
  } catch {}
}

export function scheduleDeviceReminder(
  title: string,
  delayMinutes?: number,
  startTimeIso?: string,
  onTrigger?: (reminder: ScheduledReminder) => void
): ScheduledReminder {
  const now = Date.now();
  let fireAt = now + Math.max(0.1, delayMinutes || 5) * 60 * 1000;
  if (startTimeIso) {
    const parsed = new Date(startTimeIso).getTime();
    if (!isNaN(parsed) && parsed > now) {
      fireAt = parsed;
    }
  }

  const reminder: ScheduledReminder = {
    id: `rem-${now}-${Math.random().toString(36).slice(2, 6)}`,
    title: title || 'Inans Reminder',
    fireAt,
    createdAt: now
  };

  const existing = loadStoredReminders().filter(r => r.fireAt > now);
  saveStoredReminders([...existing, reminder]);

  if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {});
  }

  const delayMs = Math.max(500, fireAt - now);
  if (delayMs <= 2147483647) {
    setTimeout(() => {
      playReminderChime();
      if (typeof window !== 'undefined' && window.navigator?.vibrate) {
        window.navigator.vibrate([180, 80, 180]);
      }
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification('Inans Reminder', {
            body: reminder.title,
            icon: '/icon-192.png'
          });
        } catch {}
      }
      const remaining = loadStoredReminders().filter(r => r.id !== reminder.id && r.fireAt > Date.now());
      saveStoredReminders(remaining);
      onTrigger?.(reminder);
    }, delayMs);
  }

  return reminder;
}
