import React, { useState } from 'react';
import { Award, CalendarClock, Flame, Plus, Trash2 } from 'lucide-react';
import { ConfidenceLevel, DashboardAnalytics, ExamEntry } from '../types/study';
import { diffDaysLocal, formatCompactDuration, formatShortDate } from '../utils/dateUtils';
import { PRESET_SUBJECTS } from '../utils/sampleData';
import { validateExamInput } from '../utils/validation';

interface ExamsAndStreaksProps {
  analytics: DashboardAnalytics;
  exams: ExamEntry[];
  onAddExam: (exam: {
    title: string;
    subject: string;
    date: string;
    targetConfidence: ConfidenceLevel;
  }) => void;
  onDeleteExam: (id: string) => void;
  onStartExamPrep: (subject: string) => void;
}

export const ExamsAndStreaks: React.FC<ExamsAndStreaksProps> = ({
  analytics,
  exams,
  onAddExam,
  onDeleteExam,
  onStartExamPrep,
}) => {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Science');
  const [date, setDate] = useState('');
  const [targetConfidence, setTargetConfidence] = useState<ConfidenceLevel>(4);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const subjectMap = new Map(analytics.subjectStats.map((s) => [s.key, s]));
  const subjectOptions = Array.from(
    new Set([...analytics.subjectStats.map((s) => s.subject), ...PRESET_SUBJECTS])
  );

  const sortedExams = [...exams].sort((a, b) => a.date.localeCompare(b.date));

  const handleSubmitExam = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateExamInput(
      { title, subject, date, targetConfidence },
      analytics.todayISO
    );
    if (!res.valid || !res.data) {
      setErrors(res.errors);
      return;
    }
    setErrors({});
    onAddExam(res.data);
    setTitle('');
    setDate('');
  };

  return (
    <section aria-label="Exam Countdowns, Consistency Heatmap, and Milestones" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left: Exam Countdown Radar (6 cols) */}
      <div className="studio-card p-5 sm:p-6 lg:col-span-6" data-testid="exam-countdown-panel">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-rose-soft)] text-[var(--accent-rose)]">
            <CalendarClock className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold tracking-tight">Exam Countdown & Readiness</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Connects upcoming tests with your current subject confidence
            </p>
          </div>
        </div>

        {/* Add Exam Form */}
        <form onSubmit={handleSubmitExam} noValidate className="studio-inset mt-4 space-y-2.5 p-3.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <input
                type="text"
                data-testid="exam-title-input"
                placeholder="Exam title (e.g., Physics Midterm)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="focus-ring w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
              />
              {errors.title && <p className="mt-1 text-[11px] font-semibold text-[var(--accent-rose)]">{errors.title}</p>}
            </div>

            <div className="flex gap-2">
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                aria-label="Exam subject"
                className="focus-ring flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                {subjectOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={targetConfidence}
                onChange={(e) => setTargetConfidence(Number(e.target.value) as ConfidenceLevel)}
                aria-label="Target confidence"
                className="focus-ring font-mono-num rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-2 text-xs font-bold text-[var(--text-primary)]"
              >
                <option value={3}>Goal 3/5</option>
                <option value={4}>Goal 4/5</option>
                <option value={5}>Goal 5/5</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex-1">
              <input
                type="date"
                data-testid="exam-date-input"
                min={analytics.todayISO}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-label="Exam date"
                className="focus-ring font-mono-num w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
              />
              {errors.date && <p className="mt-1 text-[11px] font-semibold text-[var(--accent-rose)]">{errors.date}</p>}
            </div>
            <button
              type="submit"
              data-testid="add-exam-btn"
              className="focus-ring inline-flex items-center gap-1.5 rounded-xl bg-[var(--text-primary)] px-4 py-2 text-xs font-bold text-[var(--bg-surface)] transition hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Exam
            </button>
          </div>
        </form>

        {/* Exam List */}
        <div className="mt-4 space-y-2.5">
          {sortedExams.length === 0 ? (
            <p className="py-4 text-center text-xs text-[var(--text-muted)]">
              No exams scheduled yet. Add an upcoming quiz or exam above.
            </p>
          ) : (
            sortedExams.map((exam) => {
              const daysLeft = diffDaysLocal(analytics.todayISO, exam.date);
              const stat = subjectMap.get(exam.subject.trim().toLowerCase());
              const currentConf = stat?.avgConfidence ?? 0;
              const readinessPct = Math.min(
                100,
                Math.round((currentConf / exam.targetConfidence) * 100)
              );
              const isPast = daysLeft < 0;
              const urgent = !isPast && daysLeft <= 7 && currentConf < exam.targetConfidence;

              return (
                <div
                  key={exam.id}
                  className="flex flex-col justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-mono-num rounded-lg px-2 py-0.5 text-xs font-extrabold ${
                          isPast
                            ? 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                            : urgent
                              ? 'bg-[var(--accent-rose-soft)] text-[var(--accent-rose)]'
                              : 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                        }`}
                      >
                        {isPast ? 'Passed' : daysLeft === 0 ? 'TODAY' : `D-${daysLeft}`}
                      </span>
                      <h3 className="truncate text-sm font-bold">{exam.title}</h3>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {exam.subject} · {formatShortDate(exam.date, analytics.todayISO)} · Current conf:{' '}
                      <span className="font-mono-num font-bold text-[var(--text-primary)]">
                        {stat ? `${currentConf.toFixed(1)}/5` : 'No logs yet'}
                      </span>{' '}
                      (target {exam.targetConfidence}/5 · {readinessPct}% ready)
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {!isPast && (
                      <button
                        type="button"
                        onClick={() => onStartExamPrep(exam.subject)}
                        className="focus-ring rounded-xl bg-[var(--accent-vermilion-soft)] px-2.5 py-1.5 text-xs font-bold text-[var(--accent-vermilion)] transition hover:opacity-85"
                      >
                        Prep Now
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteExam(exam.id)}
                      aria-label={`Delete exam ${exam.title}`}
                      className="focus-ring rounded-xl p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--accent-rose-soft)] hover:text-[var(--accent-rose)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right: 28-Day Heatmap + Milestone Badges (6 cols) */}
      <div className="flex flex-col gap-4 lg:col-span-6">
        <div className="studio-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
                <Flame className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-bold tracking-tight">28-Day Consistency Heatmap</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Current streak: {analytics.currentStreak}d · Best: {analytics.longestStreak}d
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1.5" role="grid" aria-label="28 day study heatmap">
            {analytics.heatmap28Days.map((day) => {
              const intensity =
                day.totalMinutes === 0
                  ? 0
                  : day.totalMinutes < 30
                    ? 1
                    : day.totalMinutes < 60
                      ? 2
                      : 3;

              const bgMap = [
                'var(--bg-subtle)',
                'rgba(13, 148, 136, 0.32)',
                'rgba(13, 148, 136, 0.65)',
                'var(--accent-teal)',
              ];

              return (
                <div
                  key={day.date}
                  title={`${day.label} (${day.date}): ${formatCompactDuration(day.totalMinutes)}`}
                  className="flex h-9 flex-col items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[10px] font-bold transition"
                  style={{
                    backgroundColor: bgMap[intensity],
                    color: intensity >= 2 ? '#ffffff' : 'var(--text-muted)',
                  }}
                >
                  <span className="font-mono-num">{day.date.slice(8)}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-2.5 flex items-center justify-end gap-1.5 text-[10px] text-[var(--text-muted)]">
            <span>Less</span>
            <span className="h-2.5 w-2.5 rounded-xs bg-[var(--bg-subtle)]" />
            <span className="h-2.5 w-2.5 rounded-xs bg-teal-500/35" />
            <span className="h-2.5 w-2.5 rounded-xs bg-teal-500/70" />
            <span className="h-2.5 w-2.5 rounded-xs bg-[var(--accent-teal)]" />
            <span>More</span>
          </div>
        </div>

        {/* Milestone Badges */}
        <div className="studio-card p-5 sm:p-6">
          <div className="mb-3 flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
              <Award className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight">Study Milestones</h2>
              <p className="text-xs text-[var(--text-muted)]">
                {analytics.badges.filter((b) => b.unlocked).length} of {analytics.badges.length} unlocked
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {analytics.badges.map((badge) => (
              <div
                key={badge.id}
                className={`rounded-2xl border p-3 transition ${
                  badge.unlocked
                    ? 'border-[var(--accent-teal)]/40 bg-[var(--accent-teal-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--text-primary)]">{badge.title}</span>
                  <span
                    className={`font-mono-num rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                      badge.unlocked
                        ? 'bg-[var(--accent-teal)] text-white'
                        : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                    }`}
                  >
                    {badge.unlocked ? 'Unlocked' : badge.progressText}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">{badge.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
