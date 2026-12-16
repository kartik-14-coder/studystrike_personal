import React, { useEffect, useState } from 'react';
import { Check, Plus, Sparkles, X } from 'lucide-react';
import { ConfidenceLevel, StudySession } from '../types/study';
import { PRESET_SUBJECTS } from '../utils/sampleData';
import { validateSessionInput } from '../utils/validation';

interface SessionFormProps {
  todayISO: string;
  existingSubjects: string[];
  initialValues?: Partial<{
    date: string;
    subject: string;
    topic: string;
    minutes: number;
    confidence: ConfidenceLevel;
  }>;
  editingSession?: StudySession | null;
  submitLabel?: string;
  compact?: boolean;
  onSubmit: (data: {
    date: string;
    subject: string;
    topic?: string;
    minutes: number;
    confidence: ConfidenceLevel;
  }) => void;
  onCancel?: () => void;
}

const CONFIDENCE_OPTIONS: { value: ConfidenceLevel; label: string; short: string; color: string }[] = [
  { value: 1, label: 'Struggling', short: '1', color: '#e11d48' },
  { value: 2, label: 'Shaky', short: '2', color: '#f97316' },
  { value: 3, label: 'Getting it', short: '3', color: '#d97706' },
  { value: 4, label: 'Solid', short: '4', color: '#0d9488' },
  { value: 5, label: 'Mastered', short: '5', color: '#059669' },
];

const MINUTE_PRESETS = [15, 25, 45, 60];

export const SessionForm: React.FC<SessionFormProps> = ({
  todayISO,
  existingSubjects,
  initialValues,
  editingSession,
  submitLabel,
  compact = false,
  onSubmit,
  onCancel,
}) => {
  const [date, setDate] = useState(editingSession?.date ?? initialValues?.date ?? todayISO);
  const [subject, setSubject] = useState(editingSession?.subject ?? initialValues?.subject ?? '');
  const [topic, setTopic] = useState(editingSession?.topic ?? initialValues?.topic ?? '');
  const [minutes, setMinutes] = useState(
    editingSession ? String(editingSession.minutes) : initialValues?.minutes ? String(initialValues.minutes) : ''
  );
  const [confidence, setConfidence] = useState<number | null>(
    editingSession?.confidence ?? initialValues?.confidence ?? null
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    if (editingSession) {
      setDate(editingSession.date);
      setSubject(editingSession.subject);
      setTopic(editingSession.topic ?? '');
      setMinutes(String(editingSession.minutes));
      setConfidence(editingSession.confidence);
      setErrors({});
    }
  }, [editingSession]);

  useEffect(() => {
    if (!editingSession && initialValues) {
      if (initialValues.date !== undefined) setDate(initialValues.date);
      if (initialValues.subject !== undefined) setSubject(initialValues.subject);
      if (initialValues.topic !== undefined) setTopic(initialValues.topic);
      if (initialValues.minutes !== undefined) setMinutes(String(initialValues.minutes));
      if (initialValues.confidence !== undefined) setConfidence(initialValues.confidence);
    }
  }, [editingSession, initialValues]);

  const subjectChips = Array.from(
    new Set([...existingSubjects, ...PRESET_SUBJECTS])
  ).slice(0, 7);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateSessionInput(
      { date, subject, topic, minutes, confidence },
      todayISO
    );

    if (!res.valid || !res.data) {
      setErrors(res.errors);
      return;
    }

    setErrors({});
    onSubmit(res.data);

    if (!editingSession) {
      setSubject('');
      setTopic('');
      setMinutes('');
      setConfidence(null);
      setDate(todayISO);
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 1800);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4" data-testid="session-form">
      {/* Subject */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="session-subject" className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Subject *
          </label>
          <span className="text-[11px] text-[var(--text-muted)]">Tap pill or type custom</span>
        </div>
        <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto pb-1">
          {subjectChips.map((chip) => {
            const active = subject.trim().toLowerCase() === chip.toLowerCase();
            return (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setSubject(chip);
                  setErrors((prev) => ({ ...prev, subject: '' }));
                }}
                className={`focus-ring shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? 'border-[var(--accent-vermilion)] bg-[var(--accent-vermilion)] text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>
        <input
          id="session-subject"
          data-testid="input-subject"
          type="text"
          placeholder="e.g., Maths, Science, Computer Science"
          value={subject}
          onChange={(e) => {
            setSubject(e.target.value);
            if (errors.subject) setErrors((prev) => ({ ...prev, subject: '' }));
          }}
          className={`focus-ring w-full rounded-xl border bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] ${
            errors.subject ? 'border-[var(--accent-rose)]' : 'border-[var(--border-strong)]'
          }`}
        />
        {errors.subject && (
          <p className="mt-1 text-xs font-semibold text-[var(--accent-rose)]" role="alert" data-testid="error-subject">
            {errors.subject}
          </p>
        )}
      </div>

      {/* Date + Minutes Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="session-date" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Date *
          </label>
          <input
            id="session-date"
            data-testid="input-date"
            type="date"
            max={todayISO}
            min="2020-01-01"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              if (errors.date) setErrors((prev) => ({ ...prev, date: '' }));
            }}
            className={`focus-ring font-mono-num w-full rounded-xl border bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] ${
              errors.date ? 'border-[var(--accent-rose)]' : 'border-[var(--border-strong)]'
            }`}
          />
          {errors.date && (
            <p className="mt-1 text-xs font-semibold text-[var(--accent-rose)]" role="alert" data-testid="error-date">
              {errors.date}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="session-minutes" className="mb-1.5 block whitespace-nowrap text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Minutes *
          </label>
          <input
            id="session-minutes"
            data-testid="input-minutes"
            type="number"
            inputMode="numeric"
            placeholder="e.g., 45"
            value={minutes}
            onChange={(e) => {
              setMinutes(e.target.value);
              if (errors.minutes) setErrors((prev) => ({ ...prev, minutes: '' }));
            }}
            className={`focus-ring font-mono-num w-full rounded-xl border bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] ${
              errors.minutes ? 'border-[var(--accent-rose)]' : 'border-[var(--border-strong)]'
            }`}
          />
          <div className="mt-1.5 flex gap-1">
            {MINUTE_PRESETS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMinutes(String(m));
                  setErrors((prev) => ({ ...prev, minutes: '' }));
                }}
                className={`font-mono-num flex-1 rounded-lg py-1 text-[11px] font-bold transition ${
                  minutes === String(m)
                    ? 'bg-[var(--accent-teal)] text-white'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {m}m
              </button>
            ))}
          </div>
          {errors.minutes && (
            <p className="mt-1 text-xs font-semibold text-[var(--accent-rose)]" role="alert" data-testid="error-minutes">
              {errors.minutes}
            </p>
          )}
        </div>
      </div>

      {/* Topic (Optional, e.g. "Algebra") */}
      {!compact && (
        <div>
          <label htmlFor="session-topic" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Topic / Chapter <span className="font-normal text-[var(--text-muted)]">(optional)</span>
          </label>
          <input
            id="session-topic"
            data-testid="input-topic"
            type="text"
            placeholder="e.g., Algebra, Chemical Bonding, Dynamic Programming"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="focus-ring w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>
      )}

      {/* Confidence Rating 1-5 */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Confidence (1–5) *
          </span>
          {confidence && (
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              {CONFIDENCE_OPTIONS.find((c) => c.value === confidence)?.label}
            </span>
          )}
        </div>
        <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Confidence rating 1 to 5">
          {CONFIDENCE_OPTIONS.map((opt) => {
            const selected = confidence === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={selected}
                data-testid={`confidence-${opt.value}`}
                onClick={() => {
                  setConfidence(opt.value);
                  if (errors.confidence) setErrors((prev) => ({ ...prev, confidence: '' }));
                }}
                className={`focus-ring flex flex-col items-center justify-center rounded-xl border py-2 transition ${
                  selected
                    ? 'border-transparent text-white shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
                style={selected ? { backgroundColor: opt.color } : undefined}
              >
                <span className="font-mono-num text-sm font-extrabold leading-none">{opt.short}</span>
                <span className={`mt-1 hidden text-[10px] font-semibold sm:block ${selected ? 'text-white/95' : 'text-[var(--text-muted)]'}`}>
                  {opt.label}
                </span>
              </button>
            );
          })}
        </div>
        {errors.confidence && (
          <p className="mt-1 text-xs font-semibold text-[var(--accent-rose)]" role="alert" data-testid="error-confidence">
            {errors.confidence}
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="focus-ring inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)]"
          >
            <X className="h-4 w-4" />
            Cancel
          </button>
        )}
        <button
          type="submit"
          data-testid="submit-session-btn"
          className="focus-ring inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent-vermilion)] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95 sm:flex-initial"
        >
          {justSaved ? (
            <>
              <Check className="h-4 w-4" />
              Saved!
            </>
          ) : editingSession ? (
            <>
              <Check className="h-4 w-4" />
              {submitLabel ?? 'Update Session'}
            </>
          ) : (
            <>
              {compact ? <Plus className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
              {submitLabel ?? 'Save Study Session'}
            </>
          )}
        </button>
      </div>
    </form>
  );
};
