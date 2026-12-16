import React, { useMemo, useState } from 'react';
import { BarChart3, CalendarDays, Compass, Filter } from 'lucide-react';
import { DashboardAnalytics } from '../types/study';
import { formatCompactDuration } from '../utils/dateUtils';

interface ChartsSectionProps {
  analytics: DashboardAnalytics;
  onFilterBySubject: (subject: string) => void;
}

export const ChartsSection: React.FC<ChartsSectionProps> = ({
  analytics,
  onFilterBySubject,
}) => {
  const [scope, setScope] = useState<'week' | 'all'>('week');
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [hoveredSubject, setHoveredSubject] = useState<string | null>(null);

  const subjectChartItems = useMemo(() => {
    const items = analytics.subjectStats.map((s) => ({
      ...s,
      displayMinutes: scope === 'week' ? s.weekMinutes : s.totalMinutes,
      displayShare: scope === 'week' ? s.weekSharePercent : s.sharePercent,
    }));
    const sorted = [...items].sort((a, b) => b.displayMinutes - a.displayMinutes);
    const maxMins = Math.max(30, ...sorted.map((i) => i.displayMinutes));
    return { items: sorted, maxMins };
  }, [analytics.subjectStats, scope]);

  const dailyGoalTarget = Math.max(15, Math.round(analytics.goalMinutes / 7));
  const maxDailyMinutes = Math.max(
    Math.ceil(dailyGoalTarget * 1.15),
    60,
    ...analytics.dailyTrend7Days.map((d) => d.totalMinutes)
  );

  // Scatter / Mastery Matrix data
  const maxSubjectTotalHours = Math.max(
    1.5,
    ...analytics.subjectStats.map((s) => s.totalMinutes / 60)
  );

  return (
    <section aria-label="Study Analytics Charts" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Chart 1: Study Time per Subject (spans 7 cols) */}
      <div className="studio-card p-5 sm:p-6 lg:col-span-7" data-testid="subject-chart-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
              <BarChart3 className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight">Study Time per Subject</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Click any subject bar to filter history · confidence shown on right
              </p>
            </div>
          </div>

          <div
            className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5 text-xs font-semibold"
            role="group"
            aria-label="Chart time range"
          >
            <button
              type="button"
              onClick={() => setScope('week')}
              className={`focus-ring rounded-lg px-2.5 py-1 transition ${
                scope === 'week'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Last 7 Days
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`focus-ring rounded-lg px-2.5 py-1 transition ${
                scope === 'all'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              All Time
            </button>
          </div>
        </div>

        {subjectChartItems.items.length === 0 ? (
          <div className="studio-inset mt-5 flex h-48 flex-col items-center justify-center p-6 text-center">
            <p className="text-sm font-semibold text-[var(--text-secondary)]">No subject study data yet</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Add a study session to see time distribution and confidence bars per subject.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {subjectChartItems.items.map((item) => {
              const barPct =
                item.displayMinutes > 0
                  ? Math.max(4, Math.round((item.displayMinutes / subjectChartItems.maxMins) * 100))
                  : 0;
              const confColor =
                item.avgConfidence <= 2.3
                  ? 'text-[var(--accent-rose)] bg-[var(--accent-rose-soft)]'
                  : item.avgConfidence < 3.6
                    ? 'text-[var(--accent-amber)] bg-[var(--accent-amber-soft)]'
                    : 'text-[var(--accent-teal)] bg-[var(--accent-teal-soft)]';

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onFilterBySubject(item.subject)}
                  className="focus-ring group block w-full rounded-xl p-2 text-left transition hover:bg-[var(--bg-subtle)]"
                  title={`Filter history by ${item.subject}`}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-vermilion)]">
                        {item.subject}
                      </span>
                      {item.daysSinceLastStudied >= 3 && (
                        <span className="shrink-0 rounded-md bg-[var(--accent-rose-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-rose)]">
                          {item.daysSinceLastStudied}d idle
                        </span>
                      )}
                      <Filter className="h-3 w-3 shrink-0 opacity-0 transition group-hover:opacity-60" />
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-mono-num font-bold text-[var(--text-primary)]">
                        {formatCompactDuration(item.displayMinutes)}
                      </span>
                      <span className="font-mono-num hidden text-[11px] text-[var(--text-muted)] sm:inline">
                        ({item.displayShare}%)
                      </span>
                      <span className={`font-mono-num rounded-md px-1.5 py-0.5 text-[11px] font-bold ${confColor}`}>
                        {item.avgConfidence.toFixed(1)}/5
                      </span>
                    </div>
                  </div>

                  <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${barPct}%`,
                        backgroundColor: item.color,
                        opacity: item.displayMinutes === 0 ? 0.25 : 0.92,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Column: 7-Day Daily Pulse + Mastery Quadrant (spans 5 cols) */}
      <div className="flex flex-col gap-4 lg:col-span-5">
        {/* Chart 2: 7-Day Daily Momentum */}
        <div className="studio-card p-5" data-testid="daily-pulse-chart">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
                <CalendarDays className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold tracking-tight">7-Day Daily Momentum</h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Dashed line = daily pace ({formatCompactDuration(dailyGoalTarget)}/day)
                </p>
              </div>
            </div>
          </div>

          <div className="relative mt-4">
            <div className="grid grid-cols-7 items-end gap-1.5 pt-2">
              {analytics.dailyTrend7Days.map((day, idx) => {
                const heightPx =
                  day.totalMinutes > 0
                    ? Math.max(10, Math.round((day.totalMinutes / maxDailyMinutes) * 112))
                    : 4;
                const targetLineBottomPx = Math.min(
                  110,
                  Math.max(4, Math.round((dailyGoalTarget / maxDailyMinutes) * 112))
                );
                const isHovered = hoveredDay === day.date;
                const hitPace = day.totalMinutes >= dailyGoalTarget;

                return (
                  <div
                    key={day.date}
                    onMouseEnter={() => setHoveredDay(day.date)}
                    onMouseLeave={() => setHoveredDay(null)}
                    className="relative flex flex-col items-center"
                  >
                    {isHovered && (
                      <div
                        className="pointer-events-none absolute -top-9 z-20 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-1 text-[10px] font-bold shadow-md"
                      >
                        {day.label}: {formatCompactDuration(day.totalMinutes)}
                      </div>
                    )}
                    <span className="font-mono-num mb-1 text-[10px] font-semibold text-[var(--text-muted)]">
                      {day.totalMinutes > 0 ? formatCompactDuration(day.totalMinutes) : '·'}
                    </span>
                    <div className="relative flex h-28 w-full items-end justify-center px-1">
                      {idx === 0 && (
                        <div
                          className="pointer-events-none absolute left-0 z-10 w-[calc(700%+36px)] border-t border-dashed border-[var(--accent-vermilion)]/55"
                          style={{ bottom: `${targetLineBottomPx}px` }}
                        />
                      )}
                      <div
                        className="relative z-10 w-full max-w-[26px] rounded-t-lg transition-all duration-300"
                        style={{
                          height: `${heightPx}px`,
                          backgroundColor:
                            day.totalMinutes === 0
                              ? 'var(--bg-subtle)'
                              : hitPace
                                ? 'var(--accent-teal)'
                                : 'var(--accent-vermilion)',
                        }}
                      />
                    </div>
                    <span
                      className={`mt-1.5 text-[10px] font-semibold ${
                        day.shortDay === 'Today'
                          ? 'text-[var(--accent-vermilion)]'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {day.shortDay}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Chart 3: Confidence vs Hours Mastery Map */}
        <div className="studio-card p-5" data-testid="mastery-quadrant-chart">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-vermilion-soft)] text-[var(--accent-vermilion)]">
                <Compass className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold tracking-tight">Confidence vs. Time Map</h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Spot low-confidence subjects before exams
                </p>
              </div>
            </div>
          </div>

          {analytics.subjectStats.length === 0 ? (
            <div className="studio-inset mt-3 py-6 text-center text-xs text-[var(--text-muted)]">
              Log subjects to map confidence against total hours.
            </div>
          ) : (
            <div className="mt-3">
              <svg viewBox="0 0 320 148" className="h-36 w-full overflow-visible" role="img" aria-label="Confidence versus study hours scatter plot">
                {/* Quadrant background */}
                <rect x="28" y="8" width="140" height="58" rx="6" fill="var(--accent-teal)" fillOpacity="0.06" />
                <rect x="168" y="8" width="140" height="58" rx="6" fill="var(--accent-teal)" fillOpacity="0.12" />
                <rect x="28" y="66" width="140" height="58" rx="6" fill="var(--accent-rose)" fillOpacity="0.1" />
                <rect x="168" y="66" width="140" height="58" rx="6" fill="var(--accent-amber)" fillOpacity="0.1" />

                {/* Midlines */}
                <line x1="168" y1="8" x2="168" y2="124" stroke="var(--border-strong)" strokeDasharray="3 3" />
                <line x1="28" y1="66" x2="308" y2="66" stroke="var(--border-strong)" strokeDasharray="3 3" />

                {/* Quadrant labels */}
                <text x="34" y="20" fontSize="8.5" fontWeight="700" fill="var(--accent-teal)" opacity="0.85">
                  QUICK WINS
                </text>
                <text x="255" y="20" fontSize="8.5" fontWeight="700" fill="var(--accent-teal)">
                  MASTERED
                </text>
                <text x="34" y="118" fontSize="8.5" fontWeight="700" fill="var(--accent-rose)">
                  URGENT RESCUE
                </text>
                <text x="242" y="118" fontSize="8.5" fontWeight="700" fill="var(--accent-amber)">
                  NEEDS STRATEGY
                </text>

                {/* Y axis labels */}
                <text x="22" y="16" fontSize="9" textAnchor="end" fill="var(--text-muted)">5</text>
                <text x="22" y="69" fontSize="9" textAnchor="end" fill="var(--text-muted)">3</text>
                <text x="22" y="122" fontSize="9" textAnchor="end" fill="var(--text-muted)">1</text>

                {/* X axis caption */}
                <text x="168" y="140" fontSize="9" textAnchor="middle" fill="var(--text-muted)">
                  Total Hours Logged →
                </text>

                {/* Subject bubbles */}
                {analytics.subjectStats.map((s) => {
                  const hrs = s.totalMinutes / 60;
                  const cx = 38 + Math.min(1, hrs / maxSubjectTotalHours) * 256;
                  const cy = 118 - ((s.avgConfidence - 1) / 4) * 102;
                  const isActive = hoveredSubject === s.key;
                  return (
                    <g
                      key={s.key}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredSubject(s.key)}
                      onMouseLeave={() => setHoveredSubject(null)}
                      onClick={() => onFilterBySubject(s.subject)}
                    >
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isActive ? 9 : 7}
                        fill={s.color}
                        stroke="var(--bg-surface)"
                        strokeWidth="2"
                      />
                      <text
                        x={cx}
                        y={cy - 11}
                        fontSize="9.5"
                        fontWeight="700"
                        textAnchor="middle"
                        fill="var(--text-primary)"
                      >
                        {s.subject.length > 10 ? `${s.subject.slice(0, 9)}…` : s.subject}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
