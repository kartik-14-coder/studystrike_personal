import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Download,
  History,
  Pencil,
  RotateCcw,
  Search,
  Timer,
  Trash2,
} from 'lucide-react';
import { StudySession } from '../types/study';
import { addDaysLocal, formatCompactDuration, formatShortDate } from '../utils/dateUtils';
import { exportSessionsToCSV } from '../utils/storage';
import { getSubjectColor } from '../utils/analytics';

interface SessionHistoryProps {
  sessions: StudySession[]; // expected newest-first
  todayISO: string;
  subjectFilter: string;
  onSubjectFilterChange: (val: string) => void;
  onEdit: (session: StudySession) => void;
  onDelete: (session: StudySession) => void;
  onAddNew: () => void;
}

const CONFIDENCE_LABELS: Record<number, { text: string; bg: string; fg: string }> = {
  1: { text: '1 · Struggling', bg: 'bg-rose-500/12', fg: 'text-[var(--accent-rose)]' },
  2: { text: '2 · Shaky', bg: 'bg-orange-500/12', fg: 'text-orange-600 dark:text-orange-400' },
  3: { text: '3 · Getting it', bg: 'bg-amber-500/12', fg: 'text-[var(--accent-amber)]' },
  4: { text: '4 · Solid', bg: 'bg-teal-500/12', fg: 'text-[var(--accent-teal)]' },
  5: { text: '5 · Mastered', bg: 'bg-emerald-500/12', fg: 'text-emerald-600 dark:text-emerald-400' },
};

export const SessionHistory: React.FC<SessionHistoryProps> = ({
  sessions,
  todayISO,
  subjectFilter,
  onSubjectFilterChange,
  onEdit,
  onDelete,
  onAddNew,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [confidenceFilter, setConfidenceFilter] = useState<'all' | 'low' | 'mid' | 'high'>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const availableSubjects = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of sessions) {
      const k = s.subject.trim().toLowerCase();
      if (!map.has(k)) map.set(k, s.subject.trim());
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      if (subjectFilter !== 'all' && s.subject.trim().toLowerCase() !== subjectFilter.toLowerCase()) {
        return false;
      }
      if (confidenceFilter === 'low' && s.confidence > 2) return false;
      if (confidenceFilter === 'mid' && s.confidence !== 3) return false;
      if (confidenceFilter === 'high' && s.confidence < 4) return false;
      if (fromDate && s.date < fromDate) return false;
      if (toDate && s.date > toDate) return false;
      if (q) {
        const hay = `${s.subject} ${s.topic ?? ''} ${s.date} ${s.confidence}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sessions, searchQuery, subjectFilter, confidenceFilter, fromDate, toDate]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    subjectFilter !== 'all' ||
    confidenceFilter !== 'all' ||
    fromDate !== '' ||
    toDate !== '';

  const clearFilters = () => {
    setSearchQuery('');
    onSubjectFilterChange('all');
    setConfidenceFilter('all');
    setFromDate('');
    setToDate('');
  };

  const applyQuickRange = (preset: 'all' | 'week' | 'today' | 'month') => {
    if (preset === 'all') {
      setFromDate('');
      setToDate('');
    } else if (preset === 'today') {
      setFromDate(todayISO);
      setToDate(todayISO);
    } else if (preset === 'week') {
      setFromDate(addDaysLocal(todayISO, -6));
      setToDate(todayISO);
    } else {
      setFromDate(addDaysLocal(todayISO, -29));
      setToDate(todayISO);
    }
  };

  const handleExportCSV = () => {
    const csv = exportSessionsToCSV(filteredSessions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `studysprint-sessions-${todayISO}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const filteredMinutesTotal = filteredSessions.reduce((acc, s) => acc + s.minutes, 0);

  return (
    <section aria-label="Saved Study History" className="studio-card p-5 sm:p-6" data-testid="session-history-section">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--text-primary)]">
            <History className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold tracking-tight">Saved Study History</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Newest first · saved automatically in your browser ·{' '}
              <span className="font-mono-num font-semibold text-[var(--text-secondary)]">
                {filteredSessions.length} of {sessions.length}
              </span>{' '}
              sessions ({formatCompactDuration(filteredMinutesTotal)})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {filteredSessions.length > 0 && (
            <button
              type="button"
              onClick={handleExportCSV}
              className="focus-ring inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)]"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          )}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              data-testid="clear-filters-btn"
              className="focus-ring inline-flex items-center gap-1 rounded-xl bg-[var(--accent-vermilion-soft)] px-3 py-1.5 text-xs font-bold text-[var(--accent-vermilion)] transition hover:opacity-85"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Filter & Search Toolbar (F4) */}
      <div className="studio-inset mt-4 space-y-3 p-3.5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {/* Search box */}
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              data-testid="history-search-input"
              placeholder="Search subject or topic..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search study sessions"
              className="focus-ring w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pr-3 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          {/* Subject category filter */}
          <select
            data-testid="history-subject-filter"
            value={subjectFilter}
            onChange={(e) => onSubjectFilterChange(e.target.value)}
            aria-label="Filter by subject"
            className="focus-ring rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-medium text-[var(--text-primary)]"
          >
            <option value="all">All Subjects ({availableSubjects.length})</option>
            {availableSubjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>

          {/* From date */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase text-[var(--text-muted)]">From</span>
            <input
              type="date"
              data-testid="filter-from-date"
              value={fromDate}
              max={toDate || todayISO}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label="Filter from date"
              className="focus-ring font-mono-num w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-medium text-[var(--text-primary)]"
            />
          </div>

          {/* To date */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase text-[var(--text-muted)]">To</span>
            <input
              type="date"
              data-testid="filter-to-date"
              value={toDate}
              min={fromDate || undefined}
              max={todayISO}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="Filter to date"
              className="focus-ring font-mono-num w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-medium text-[var(--text-primary)]"
            />
          </div>
        </div>

        {/* Quick range + confidence pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
            {[
              { id: 'all', label: 'All Time' },
              { id: 'week', label: 'This Week (7d)' },
              { id: 'today', label: 'Today' },
              { id: 'month', label: 'Last 30d' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => applyQuickRange(pill.id as 'all' | 'week' | 'today' | 'month')}
                className="focus-ring shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)]"
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
            {[
              { id: 'all', label: 'Any Confidence' },
              { id: 'low', label: 'Weak (1–2)' },
              { id: 'mid', label: 'Mid (3)' },
              { id: 'high', label: 'Strong (4–5)' },
            ].map((cf) => (
              <button
                key={cf.id}
                type="button"
                onClick={() => setConfidenceFilter(cf.id as 'all' | 'low' | 'mid' | 'high')}
                className={`focus-ring shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  confidenceFilter === cf.id
                    ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {cf.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* History List */}
      {filteredSessions.length === 0 ? (
        <div className="studio-inset mt-4 flex flex-col items-center justify-center p-8 text-center">
          <p className="text-sm font-bold text-[var(--text-secondary)]">
            {sessions.length === 0 ? 'No study sessions saved yet' : 'No sessions match your filters'}
          </p>
          <p className="mt-1 max-w-sm text-xs text-[var(--text-muted)]">
            {sessions.length === 0
              ? 'Log your first study session to start tracking progress, weakest subjects, and smart reminders.'
              : 'Try clearing your search or broadening the date or subject filter.'}
          </p>
          <button
            type="button"
            onClick={sessions.length === 0 ? onAddNew : clearFilters}
            className="focus-ring mt-4 rounded-xl bg-[var(--accent-vermilion)] px-4 py-2 text-xs font-bold text-white"
          >
            {sessions.length === 0 ? 'Log First Session' : 'Clear All Filters'}
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-2.5" data-testid="history-list">
          {filteredSessions.map((session) => {
            const conf = CONFIDENCE_LABELS[session.confidence] ?? CONFIDENCE_LABELS[3];
            const color = getSubjectColor(session.subject.trim().toLowerCase());
            return (
              <article
                key={session.id}
                data-testid={`history-row-${session.id}`}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 transition hover:border-[var(--border-strong)] sm:flex-row sm:items-center sm:p-4"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className="mt-1 h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-[var(--text-primary)]">{session.subject}</h3>
                      {session.topic && (
                        <span className="truncate rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                          {session.topic}
                        </span>
                      )}
                      {session.source === 'timer' && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-teal-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-teal)]">
                          <Timer className="h-2.5 w-2.5" />
                          Timer
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
                      <span className="font-mono-num font-medium">
                        {formatShortDate(session.date, todayISO)} ({session.date})
                      </span>
                      <span className="font-mono-num font-bold text-[var(--text-primary)]">
                        {session.minutes} min
                      </span>
                      <span className={`font-mono-num rounded-md px-1.5 py-0.5 text-[11px] font-bold ${conf.bg} ${conf.fg}`}>
                        Conf {conf.text}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Edit & Delete controls (F3) */}
                <div className="flex shrink-0 items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(session)}
                    data-testid={`edit-session-${session.id}`}
                    aria-label={`Edit ${session.subject} session from ${session.date}`}
                    className="focus-ring inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(session)}
                    data-testid={`delete-session-${session.id}`}
                    aria-label={`Delete ${session.subject} session from ${session.date}`}
                    className="focus-ring inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-500/20 bg-[var(--accent-rose-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-rose)] transition hover:opacity-85"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
