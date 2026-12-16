import React, { useMemo, useState } from 'react';
import { Bot, Play, Send, Sparkles } from 'lucide-react';
import { DashboardAnalytics, ExamEntry } from '../types/study';
import { answerCoachQuestion, buildDailyStudyPlan } from '../utils/aiCoach';

interface AiStudyCoachProps {
  analytics: DashboardAnalytics;
  exams: ExamEntry[];
  onStartRecommendedSprint: (subject: string, minutes: number) => void;
}

const QUICK_PROMPTS = [
  'What should I study right now?',
  'How do I raise my weakest subject?',
  'Build my weekly catch-up plan',
  'Am I ready for my upcoming exams?',
];

export const AiStudyCoach: React.FC<AiStudyCoachProps> = ({
  analytics,
  exams,
  onStartRecommendedSprint,
}) => {
  const [question, setQuestion] = useState(QUICK_PROMPTS[0]);
  const [customInput, setCustomInput] = useState('');

  const dailyPlan = useMemo(
    () => buildDailyStudyPlan(analytics, exams),
    [analytics, exams]
  );

  const coachAnswer = useMemo(
    () => answerCoachQuestion(question, analytics, exams),
    [question, analytics, exams]
  );

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customInput.trim()) return;
    setQuestion(customInput.trim());
    setCustomInput('');
  };

  return (
    <section aria-label="AI Study Coach" className="grid grid-cols-1 gap-4 lg:grid-cols-12" data-testid="ai-coach-section">
      {/* Left: Smart Today's Blueprint (6 cols) */}
      <div className="studio-card p-5 sm:p-6 lg:col-span-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-vermilion-soft)] text-[var(--accent-vermilion)]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight">AI Study Blueprint for Today</h2>
              <p className="text-xs text-[var(--text-muted)]">
                100% local intelligence using your confidence, neglect & exam data
              </p>
            </div>
          </div>
        </div>

        {dailyPlan.length === 0 ? (
          <div className="studio-inset mt-4 p-6 text-center text-xs text-[var(--text-muted)]">
            Log at least one session to generate a priority-weighted daily blueprint.
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {dailyPlan.map((rec, index) => {
              const badgeClass =
                rec.urgency === 'high'
                  ? 'bg-[var(--accent-rose-soft)] text-[var(--accent-rose)]'
                  : rec.urgency === 'medium'
                    ? 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                    : 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]';

              return (
                <div
                  key={rec.subject}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-xs font-extrabold">
                        #{index + 1}
                      </span>
                      <h3 className="text-sm font-bold">{rec.subject}</h3>
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${badgeClass}`}>
                        {rec.urgency} priority
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onStartRecommendedSprint(rec.subject, rec.recommendedMinutes)}
                      className="focus-ring inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-vermilion)] px-3 py-1.5 text-xs font-bold text-white transition hover:opacity-95"
                    >
                      <Play className="h-3 w-3" />
                      Start {rec.recommendedMinutes}m
                    </button>
                  </div>

                  <p className="mt-2 text-xs font-medium text-[var(--text-secondary)]">
                    <strong className="text-[var(--text-primary)]">Why now:</strong> {rec.reason}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    <strong className="text-[var(--text-secondary)]">Method:</strong> {rec.technique}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: Interactive Coach Advisor (6 cols) */}
      <div className="studio-card flex flex-col justify-between p-5 sm:p-6 lg:col-span-6">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
              <Bot className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight">Ask Your AI Study Coach</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Private, instant, zero API keys — cites your live metrics
              </p>
            </div>
          </div>

          {/* Prompt Pills */}
          <div className="mt-4 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setQuestion(p)}
                className={`focus-ring rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  question === p
                    ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Live Response Box */}
          <div className="studio-inset mt-4 p-4" data-testid="ai-coach-response">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              Coach Diagnosis · "{question}"
            </div>
            <h3 className="mt-1.5 text-base font-extrabold text-[var(--text-primary)]">
              {coachAnswer.headline}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              {coachAnswer.summary}
            </p>
            <ul className="mt-3 space-y-1.5">
              {coachAnswer.actionItems.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-[var(--text-primary)]">
                  <span className="font-mono-num mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--accent-teal-soft)] text-[10px] font-bold text-[var(--accent-teal)]">
                    {idx + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {coachAnswer.recommendedSubject && coachAnswer.recommendedMinutes && (
              <button
                type="button"
                onClick={() =>
                  onStartRecommendedSprint(
                    coachAnswer.recommendedSubject!,
                    coachAnswer.recommendedMinutes!
                  )
                }
                className="focus-ring mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--text-primary)] px-3.5 py-2 text-xs font-bold text-[var(--bg-surface)] transition hover:opacity-90"
              >
                <Play className="h-3.5 w-3.5" />
                Launch {coachAnswer.recommendedMinutes}m {coachAnswer.recommendedSubject} Sprint
              </button>
            )}
          </div>
        </div>

        {/* Custom Question Input */}
        <form onSubmit={handleAsk} className="mt-4 flex gap-2">
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Ask about exams, weak subjects, or weekly goal..."
            aria-label="Ask AI Study Coach"
            className="focus-ring flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          <button
            type="submit"
            aria-label="Send question to coach"
            className="focus-ring inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-teal)] px-4 py-2.5 text-xs font-bold text-white transition hover:opacity-95"
          >
            <Send className="h-3.5 w-3.5" />
            Ask
          </button>
        </form>
      </div>
    </section>
  );
};
