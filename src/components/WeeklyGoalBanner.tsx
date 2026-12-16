import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  Flame,
  Pencil,
  Target,
  TrendingDown,
  X,
} from 'lucide-react';
import { DashboardAnalytics } from '../types/study';
import { formatCompactDuration } from '../utils/dateUtils';
import { validateGoalHours } from '../utils/validation';

interface WeeklyGoalBannerProps {
  analytics: DashboardAnalytics;
  weeklyGoalHours: number;
  onUpdateGoal: (newHours: number) => void;
  onQuickRevise: (subject: string) => void;
}

export const WeeklyGoalBanner: React.FC<WeeklyGoalBannerProps> = ({
  analytics,
  weeklyGoalHours,
  onUpdateGoal,
  onQuickRevise,
}) => {
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(weeklyGoalHours));
  const [goalError, setGoalError] = useState<string | null>(null);

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateGoalHours(goalDraft);
    if (!res.valid || res.data === undefined) {
      setGoalError(res.errors.goal ?? 'Invalid weekly goal');
      return;
    }
    setGoalError(null);
    onUpdateGoal(res.data);
    setEditingGoal(false);
  };

  const startEditing = () => {
    setGoalDraft(String(weeklyGoalHours));
    setGoalError(null);
    setEditingGoal(true);
  };

  // SVG radial ring math
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (analytics.progressPercent / 100) * circumference;

  const weakest = analytics.weakestSubject;

  return (
    <section aria-label="Weekly Study Goal and Key Metrics" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Primary Goal & Progress Card (spans 7 cols on desktop) */}
      <div className="studio-card relative overflow-hidden p-5 sm:p-6 lg:col-span-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 sm:gap-5">
            {/* Radial Progress Ring */}
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
              <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  stroke="var(--bg-subtle)"
                  strokeWidth="9"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  stroke={analytics.progressPercent >= 100 ? 'var(--accent-teal)' : 'var(--accent-vermilion)'}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  style={{ transition: 'stroke-dashoffset 500ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono-num text-lg font-bold leading-none" data-testid="goal-percent">
                  {analytics.progressPercent}%
                </span>
                <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Goal
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-vermilion-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-vermilion)]">
                  <Target className="h-3.5 w-3.5" />
                  Last 7 Days
                </span>
                {!editingGoal ? (
                  <button
                    type="button"
                    onClick={startEditing}
                    data-testid="edit-goal-btn"
                    className="focus-ring inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)]"
                  >
                    <Pencil className="h-3 w-3" />
                    Target: {weeklyGoalHours}h/wk
                  </button>
                ) : null}
              </div>

              <div className="mt-2 flex items-baseline gap-2">
                <h2 className="font-mono-num text-2xl font-extrabold tracking-tight sm:text-3xl" data-testid="week-hours-total">
                  {analytics.totalWeekHours.toFixed(1)}
                  <span className="ml-1 text-base font-semibold text-[var(--text-muted)]">hrs</span>
                </h2>
                <span className="text-sm text-[var(--text-muted)]">
                  of {weeklyGoalHours}h ({formatCompactDuration(analytics.totalWeekMinutes)})
                </span>
              </div>

              <p className="mt-1 text-xs font-medium text-[var(--text-secondary)]">
                {analytics.remainingMinutes > 0
                  ? `${formatCompactDuration(analytics.remainingMinutes)} remaining to hit your weekly target`
                  : `Weekly target achieved${analytics.surplusMinutes > 0 ? ` (+${formatCompactDuration(analytics.surplusMinutes)} bonus)` : ''}!`}
              </p>
            </div>
          </div>

          {/* Inline Goal Editor Form */}
          {editingGoal && (
            <form
              onSubmit={handleSaveGoal}
              className="studio-inset flex flex-col gap-2 p-3 sm:min-w-[220px]"
              aria-label="Update weekly study goal"
            >
              <label htmlFor="weekly-goal-input" className="text-xs font-semibold text-[var(--text-secondary)]">
                Weekly target (hours)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="weekly-goal-input"
                  data-testid="weekly-goal-input"
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="168"
                  value={goalDraft}
                  onChange={(e) => setGoalDraft(e.target.value)}
                  className="focus-ring font-mono-num w-24 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm font-semibold text-[var(--text-primary)]"
                />
                <button
                  type="submit"
                  data-testid="save-goal-btn"
                  aria-label="Save weekly goal"
                  className="focus-ring inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-teal)] text-white transition hover:opacity-90"
                >
                  <Check className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingGoal(false)}
                  aria-label="Cancel editing goal"
                  className="focus-ring inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {goalError && (
                <p className="text-xs font-medium text-[var(--accent-rose)]" role="alert">
                  {goalError}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Mandatory Linear Progress Bar */}
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>Weekly Progress Bar</span>
            <span className="font-mono-num font-semibold text-[var(--text-primary)]">
              {formatCompactDuration(analytics.totalWeekMinutes)} / {weeklyGoalHours}h ({analytics.progressPercent}%)
            </span>
          </div>
          <div
            className="h-3 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]"
            role="progressbar"
            aria-valuenow={analytics.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progress towards weekly study-hours goal"
          >
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${analytics.progressPercent}%`,
                background:
                  analytics.progressPercent >= 100
                    ? 'linear-gradient(90deg, #0d9488, #14b8a6)'
                    : 'linear-gradient(90deg, #ff5a36, #f59e0b)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Right KPI Pair: Weakest Subject + Active Streak (spans 5 cols) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5">
        {/* Weakest Subject Card */}
        <div className="studio-card flex flex-col justify-between p-5" data-testid="weakest-subject-card">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <TrendingDown className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
                Weakest Subject
              </span>
              {weakest && weakest.avgConfidence <= 2.5 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-rose-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-rose)]">
                  <AlertTriangle className="h-3 w-3" />
                  Priority
                </span>
              )}
            </div>

            {weakest ? (
              <>
                <h3 className="mt-2.5 truncate text-xl font-bold tracking-tight" data-testid="weakest-subject-name">
                  {weakest.subject}
                </h3>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="font-mono-num text-sm font-bold text-[var(--accent-rose)]">
                    {weakest.avgConfidence.toFixed(1)}/5
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    avg confidence · lowest {weakest.lowestConfidence}/5
                  </span>
                </div>
                <div className="mt-2 flex gap-1" aria-label={`Confidence ${weakest.avgConfidence} out of 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span
                      key={n}
                      className="h-1.5 flex-1 rounded-full"
                      style={{
                        backgroundColor:
                          n <= Math.round(weakest.avgConfidence)
                            ? weakest.avgConfidence <= 2.5
                              ? 'var(--accent-rose)'
                              : 'var(--accent-amber)'
                            : 'var(--bg-subtle)',
                      }}
                    />
                  ))}
                </div>
              </>
            ) : (
              <p className="mt-3 text-sm text-[var(--text-muted)]">
                Log sessions with confidence ratings to spot your weakest subject.
              </p>
            )}
          </div>

          {weakest && (
            <button
              type="button"
              onClick={() => onQuickRevise(weakest.subject)}
              className="focus-ring mt-4 inline-flex w-full items-center justify-between rounded-xl bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
            >
              <span>Focus sprint on {weakest.subject}</span>
              <ArrowRight className="h-3.5 w-3.5 text-[var(--accent-vermilion)]" />
            </button>
          )}
        </div>

        {/* Streak & Active Days Card */}
        <div className="studio-card flex flex-col justify-between p-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <Flame className="h-3.5 w-3.5 text-[var(--accent-amber)]" />
                Study Streak
              </span>
              <span className="font-mono-num rounded-full bg-[var(--accent-teal-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-teal)]">
                {analytics.activeDaysThisWeek}/7d week
              </span>
            </div>

            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono-num text-3xl font-extrabold tracking-tight" data-testid="current-streak">
                {analytics.currentStreak}
              </span>
              <span className="text-sm font-semibold text-[var(--text-muted)]">
                {analytics.currentStreak === 1 ? 'day' : 'days'} active
              </span>
            </div>

            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Best streak: <span className="font-mono-num font-semibold text-[var(--text-secondary)]">{analytics.longestStreak}d</span> · Total logged:{' '}
              <span className="font-mono-num font-semibold text-[var(--text-secondary)]">
                {formatCompactDuration(analytics.totalAllTimeMinutes)}
              </span>
            </p>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl bg-[var(--bg-subtle)] px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
              <Clock className="h-3.5 w-3.5 text-[var(--accent-teal)]" />
              7-day avg
            </span>
            <span className="font-mono-num font-bold text-[var(--text-primary)]">
              {formatCompactDuration(Math.round(analytics.totalWeekMinutes / 7))}/day
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
