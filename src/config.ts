// ─────────────────────────────────────────────────────────────
// Single source of truth for this wedding invitation.
// Update details here and every section (and the /admin page) follows.
// ─────────────────────────────────────────────────────────────

export const WEDDING = {
  groom: {
    name: 'Zalik',
    parents: 'Mr. & Mrs. Jeinudeen',
  },
  bride: {
    name: 'Ridhmi',
    parents: 'Mr. & Mrs. Karadanaarachchi',
  },

  // Sri Lanka time (UTC+05:30) so the countdown is correct anywhere in the world
  startDateTime: '2027-01-27T09:15:00+05:30',
  dateLong: 'Wednesday, 27 January 2027',
  dateShort: '27 . 01 . 2027',
  dateFooter: 'January 27, 2027',
  dayMonth: 'Wednesday, January 27',
  yearWords: 'The Year Two Thousand Twenty Seven',

  startTime: '09:15 AM',
  registrationTime: '10:15 AM',
  endTime: '03:00 PM',

  venue: {
    name: 'Skyloft',
    city: 'Kandy',
    mapsLink: 'https://maps.app.goo.gl/L4jVPWGEgb8j78QG9?g_st=ac',
    embedQuery: 'Skyloft Kandy',
  },

  timeline: [
    { time: '09:15 AM', title: 'Celebration Begins', icon: 'heart', desc: 'A warm welcome to our family and friends' },
    { time: '10:15 AM', title: 'Registration & Ring Exchange', icon: 'rings', desc: 'We sign the register and exchange rings' },
    { time: '03:00 PM', title: 'Farewell', icon: 'party', desc: 'We bid you farewell as we begin our journey together' },
  ],
} as const;

export const COUPLE_NAMES = `${WEDDING.groom.name} & ${WEDDING.bride.name}`;

// Google Apps Script Web App URL (see code.ts / google-apps-script/SETUP.md).
// Either paste it here, or set VITE_GOOGLE_APPS_SCRIPT_URL in a .env file.
const SCRIPT_URL_FALLBACK = 'https://script.google.com/macros/s/AKfycbwiqgtI2ng1ZbIjorU2yjcN23hSQ3QeRPtU5JxIVY8IROxQBCGQysOQztiNdSq0acrdEw/exec';
export const GOOGLE_SCRIPT_URL: string =
  (import.meta.env?.VITE_GOOGLE_APPS_SCRIPT_URL as string | undefined) || SCRIPT_URL_FALLBACK;

// ─── Guest personalisation ──────────────────────────────────

export const PREFIXES = ['Mr.', 'Mrs.', 'Miss', 'Mr. & Mrs.', 'Family', 'Dear'] as const;
export type Prefix = (typeof PREFIXES)[number];

/**
 * Combine prefix + name into the name shown to the guest.
 * "Dear" is a message style, not a title, so it is NOT part of the display name
 * (the greeting adds "Dear" itself — this prevents "Dear Dear Sanjaya").
 */
export function buildDisplayName(prefix: Prefix, rawName: string): string {
  const name = rawName.trim().replace(/\s+/g, ' ');
  if (!name) return '';
  switch (prefix) {
    case 'Family':
      return `${name} and Family`;
    case 'Dear':
      return name;
    default:
      return `${prefix} ${name}`;
  }
}

export function buildGreeting(displayName: string): string {
  return `Dear ${displayName} ❤️`;
}

export function buildInviteLink(baseUrl: string, displayName: string): string {
  return `${baseUrl.replace(/\/+$/, '')}/${encodeURIComponent(displayName)}`;
}

export function buildInviteMessage(displayName: string, link: string): string {
  return `${buildGreeting(displayName)}

With joyful hearts, we warmly invite you to celebrate one of the most special days of our lives as we begin our journey together.

Please view our wedding invitation and all the event details through the link below 🌐:

${link}

Your presence would truly mean the world to us, and we would be honored to celebrate this beautiful moment together.

With love,
❤️ ${WEDDING.groom.name} & ${WEDDING.bride.name}`;
}

/** Reads the guest's display name from the URL: /{guestName} (or legacy ?prefix=&name=). */
export function getGuestNameFromUrl(): string {
  const segment = window.location.pathname.replace(/^\/+|\/+$/g, '');
  if (segment && segment.toLowerCase() !== 'admin' && segment.toLowerCase() !== 'index.html') {
    try {
      return decodeURIComponent(segment).trim();
    } catch {
      return segment.trim();
    }
  }
  const params = new URLSearchParams(window.location.search);
  const name = params.get('name')?.trim();
  if (!name) return '';
  const prefix = params.get('prefix')?.trim();
  return prefix ? `${prefix} ${name}` : name;
}

// ─── Google Sheets helpers ──────────────────────────────────

export async function submitToSheet(sheet: 'RSVP' | 'Wishes', data: Record<string, string>): Promise<void> {
  if (!GOOGLE_SCRIPT_URL) {
    throw new Error('Google Apps Script URL is not configured (src/config.ts).');
  }
  // URL-encoded body → reliably available as e.parameter in Apps Script.
  // no-cors avoids the CORS preflight; the response is opaque but the row is written.
  await fetch(GOOGLE_SCRIPT_URL, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: new URLSearchParams({ sheet, ...data }).toString(),
  });
}

export interface SheetWish {
  name: string;
  message: string;
  timestamp: string;
}

export async function fetchWishes(): Promise<SheetWish[]> {
  if (!GOOGLE_SCRIPT_URL) return [];
  const res = await fetch(`${GOOGLE_SCRIPT_URL}?action=wishes`);
  const json = await res.json();
  return Array.isArray(json?.wishes) ? json.wishes : [];
}
