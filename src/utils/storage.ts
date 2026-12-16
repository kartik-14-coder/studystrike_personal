import { AppState, ConfidenceLevel, ExamEntry, StudySession } from '../types/study';
import { getTodayLocalISO, parseStrictISODate } from './dateUtils';
import { createSampleState } from './sampleData';

export const STORAGE_KEY = 'studysprint_iaib2026_v1';

function sanitizeSession(raw: unknown): StudySession | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.date !== 'string' || typeof r.subject !== 'string') {
    return null;
  }
  if (!parseStrictISODate(r.date)) return null;
  const subject = r.subject.trim();
  const minutes = Number(r.minutes);
  const conf = Number(r.confidence);
  if (!subject || !Number.isFinite(minutes) || minutes <= 0 || minutes > 1440) return null;
  if (!Number.isInteger(conf) || conf < 1 || conf > 5) return null;

  return {
    id: r.id,
    date: r.date,
    subject,
    topic: typeof r.topic === 'string' && r.topic.trim() ? r.topic.trim() : undefined,
    minutes: Math.round(minutes),
    confidence: conf as ConfidenceLevel,
    source: r.source === 'timer' ? 'timer' : 'manual',
    createdAt: typeof r.createdAt === 'number' ? r.createdAt : Date.now(),
    updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : Date.now(),
  };
}

function sanitizeExam(raw: unknown): ExamEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.title !== 'string' || typeof r.subject !== 'string' || typeof r.date !== 'string') {
    return null;
  }
  if (!parseStrictISODate(r.date)) return null;
  const conf = Number(r.targetConfidence);
  return {
    id: r.id,
    title: r.title.trim(),
    subject: r.subject.trim(),
    date: r.date,
    targetConfidence: (Number.isInteger(conf) && conf >= 1 && conf <= 5 ? conf : 4) as ConfidenceLevel,
    createdAt: typeof r.createdAt === 'number' ? r.createdAt : Date.now(),
  };
}

export function sanitizeAppState(raw: unknown, todayISO: string = getTodayLocalISO()): AppState {
  if (!raw || typeof raw !== 'object') return createSampleState(todayISO);
  const parsed = raw as Partial<AppState>;
  const sessions = Array.isArray(parsed.sessions)
    ? parsed.sessions.map(sanitizeSession).filter((s): s is StudySession => s !== null)
    : [];
  const exams = Array.isArray(parsed.exams)
    ? parsed.exams.map(sanitizeExam).filter((e): e is ExamEntry => e !== null)
    : [];

  const goalHours = Number(parsed.settings?.weeklyGoalHours);
  const weeklyGoalHours =
    Number.isFinite(goalHours) && goalHours >= 0.5 && goalHours <= 168 ? goalHours : 10;
  const theme = parsed.settings?.theme === 'dark' ? 'dark' : 'light';

  return {
    version: 1,
    sessions,
    exams,
    settings: {
      weeklyGoalHours,
      theme,
    },
  };
}

export function loadAppState(todayISO: string = getTodayLocalISO()): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createSampleState(todayISO);
      saveAppState(initial);
      return initial;
    }
    return sanitizeAppState(JSON.parse(raw), todayISO);
  } catch {
    return createSampleState(todayISO);
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export async function fetchMongoState(
  authHash: string,
  todayISO: string
): Promise<{ status: 'synced' | 'unconfigured' | 'offline'; state?: AppState }> {
  try {
    const res = await fetch('/api/state', {
      method: 'GET',
      headers: { 'x-study-auth': authHash },
    });
    if (res.status === 503) return { status: 'unconfigured' };
    if (!res.ok) return { status: 'offline' };
    const json = (await res.json()) as { ok?: boolean; state?: unknown };
    if (!json.ok) return { status: 'offline' };
    if (!json.state) return { status: 'synced' };
    return { status: 'synced', state: sanitizeAppState(json.state, todayISO) };
  } catch {
    return { status: 'offline' };
  }
}

export async function saveMongoState(
  authHash: string,
  state: AppState
): Promise<'synced' | 'unconfigured' | 'offline'> {
  try {
    const res = await fetch('/api/state', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-study-auth': authHash,
      },
      body: JSON.stringify(state),
    });
    if (res.status === 503) return 'unconfigured';
    return res.ok ? 'synced' : 'offline';
  } catch {
    return 'offline';
  }
}

export function exportSessionsToCSV(sessions: StudySession[]): string {
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const header = ['Date', 'Subject', 'Topic', 'Minutes', 'Confidence (1-5)', 'Source'].join(',');
  const rows = sessions.map((s) =>
    [
      escape(s.date),
      escape(s.subject),
      escape(s.topic ?? ''),
      String(s.minutes),
      String(s.confidence),
      escape(s.source ?? 'manual'),
    ].join(',')
  );
  return [header, ...rows].join('\n');
}
