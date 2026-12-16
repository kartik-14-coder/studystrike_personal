import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { ConfidenceLevel, StudySession } from '../types/study';
import { SessionForm } from './SessionForm';

interface SessionModalProps {
  open: boolean;
  todayISO: string;
  existingSubjects: string[];
  editingSession: StudySession | null;
  prefill?: Partial<{
    date: string;
    subject: string;
    topic: string;
    minutes: number;
    confidence: ConfidenceLevel;
  }>;
  onClose: () => void;
  onSubmit: (data: {
    date: string;
    subject: string;
    topic?: string;
    minutes: number;
    confidence: ConfidenceLevel;
  }) => void;
}

export const SessionModal: React.FC<SessionModalProps> = ({
  open,
  todayISO,
  existingSubjects,
  editingSession,
  prefill,
  onClose,
  onSubmit,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="studio-card max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl rounded-b-none p-5 sm:rounded-3xl sm:p-6"
        style={{ boxShadow: 'var(--shadow-float)' }}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 id="session-modal-title" className="text-lg font-extrabold tracking-tight">
              {editingSession ? 'Edit Study Session' : 'Log Study Session'}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {editingSession
                ? 'Changes immediately update charts, progress & smart alerts.'
                : 'Track date, subject, minutes studied, and confidence (1–5).'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="focus-ring rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <SessionForm
          todayISO={todayISO}
          existingSubjects={existingSubjects}
          editingSession={editingSession}
          initialValues={prefill}
          onSubmit={(data) => {
            onSubmit(data);
            onClose();
          }}
          onCancel={onClose}
        />
      </div>
    </div>
  );
};
