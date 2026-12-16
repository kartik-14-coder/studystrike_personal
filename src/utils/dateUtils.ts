const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Returns local calendar date as YYYY-MM-DD (immune to UTC midnight shifts).
 */
export function getTodayLocalISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Strictly parses a YYYY-MM-DD date string and rejects impossible calendar dates (e.g. Feb 30).
 */
export function parseStrictISODate(iso: string): Date | null {
  if (!iso || typeof iso !== 'string') return null;
  const trimmed = iso.trim();
  if (!ISO_DATE_REGEX.test(trimmed)) return null;

  const [yStr, mStr, dStr] = trimmed.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

function toUtcDayNumber(iso: string): number | null {
  const parsed = parseStrictISODate(iso);
  if (!parsed) return null;
  return Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()) / 86_400_000;
}

/**
 * Exact integer calendar day difference: toISO - fromISO.
 * Positive means toISO is after fromISO.
 */
export function diffDaysLocal(fromISO: string, toISO: string): number {
  const a = toUtcDayNumber(fromISO);
  const b = toUtcDayNumber(toISO);
  if (a === null || b === null) return NaN;
  return Math.round(b - a);
}

/**
 * Adds deltaDays calendar days to an ISO local date string.
 */
export function addDaysLocal(iso: string, deltaDays: number): string {
  const parsed = parseStrictISODate(iso);
  if (!parsed) return iso;
  parsed.setDate(parsed.getDate() + deltaDays);
  return getTodayLocalISO(parsed);
}

/**
 * Per buildathon spec: "This week" means the last 7 days, including today and the 6 days before it.
 */
export function isWithinLastNDays(dateISO: string, todayISO: string, nDays: number = 7): boolean {
  const diff = diffDaysLocal(dateISO, todayISO);
  if (Number.isNaN(diff)) return false;
  return diff >= 0 && diff <= nDays - 1;
}

/**
 * Returns chronological list of nDays ending at todayISO.
 */
export function getLastNDaysList(todayISO: string, nDays: number): string[] {
  const days: string[] = [];
  for (let i = nDays - 1; i >= 0; i--) {
    days.push(addDaysLocal(todayISO, -i));
  }
  return days;
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatShortDate(iso: string, todayISO?: string): string {
  const parsed = parseStrictISODate(iso);
  if (!parsed) return iso;
  if (todayISO) {
    const diff = diffDaysLocal(iso, todayISO);
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Yesterday';
  }
  return `${SHORT_MONTHS[parsed.getMonth()]} ${parsed.getDate()}`;
}

export function formatWeekdayShort(iso: string): string {
  const parsed = parseStrictISODate(iso);
  if (!parsed) return '';
  return SHORT_WEEKDAYS[parsed.getDay()];
}

/**
 * Formats minutes as readable hours phrase, matching spec e.g. "7 hours" or "2.5 hours" or "45 minutes".
 */
export function formatDurationPhrase(minutes: number): string {
  const rounded = Math.round(minutes);
  if (rounded <= 0) return '0 minutes';
  if (rounded < 60) {
    return `${rounded} ${rounded === 1 ? 'minute' : 'minutes'}`;
  }
  const hrs = rounded / 60;
  if (Number.isInteger(hrs)) {
    return `${hrs} ${hrs === 1 ? 'hour' : 'hours'}`;
  }
  const oneDecimal = Number(hrs.toFixed(1));
  if (Math.abs(hrs - oneDecimal) < 0.05) {
    return `${oneDecimal} hours`;
  }
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return `${h}h ${m}m`;
}

export function formatCompactDuration(minutes: number): string {
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded}m`;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
