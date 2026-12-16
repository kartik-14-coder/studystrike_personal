import {
  AppSettings,
  ConfidenceLevel,
  DailyPoint,
  DashboardAnalytics,
  ExamEntry,
  SmartAlert,
  StudyBadge,
  StudySession,
  SubjectStats,
  SubjectStatus,
} from '../types/study';
import {
  addDaysLocal,
  diffDaysLocal,
  formatCompactDuration,
  formatDurationPhrase,
  formatShortDate,
  formatWeekdayShort,
  getLastNDaysList,
  getTodayLocalISO,
  isWithinLastNDays,
} from './dateUtils';

const SUBJECT_PALETTE = [
  '#FF5A36', // Vermilion
  '#0D9488', // Teal
  '#4F46E5', // Indigo
  '#D97706', // Amber
  '#DB2777', // Rose
  '#0284C7', // Sky
  '#65A30D', // Olive
  '#7C3AED', // Violet
];

export function getSubjectColor(subjectKey: string, indexHint?: number): string {
  if (typeof indexHint === 'number') {
    return SUBJECT_PALETTE[indexHint % SUBJECT_PALETTE.length];
  }
  let hash = 0;
  for (let i = 0; i < subjectKey.length; i++) {
    hash = (hash * 31 + subjectKey.charCodeAt(i)) >>> 0;
  }
  return SUBJECT_PALETTE[hash % SUBJECT_PALETTE.length];
}

export function sortSessionsNewestFirst(sessions: StudySession[]): StudySession[] {
  return [...sessions].sort((a, b) => {
    const dateCmp = b.date.localeCompare(a.date);
    if (dateCmp !== 0) return dateCmp;
    return b.createdAt - a.createdAt;
  });
}

function computeStreaks(sessions: StudySession[], todayISO: string): { currentStreak: number; longestStreak: number } {
  const uniqueDates = Array.from(
    new Set(sessions.filter((s) => s.minutes > 0 && diffDaysLocal(s.date, todayISO) >= 0).map((s) => s.date))
  ).sort();

  if (uniqueDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const dateSet = new Set(uniqueDates);

  // Longest streak across all history
  let longestStreak = 1;
  let running = 1;
  for (let i = 1; i < uniqueDates.length; i++) {
    const gap = diffDaysLocal(uniqueDates[i - 1], uniqueDates[i]);
    if (gap === 1) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else if (gap > 1) {
      running = 1;
    }
  }

  // Current streak (counts up to today, or yesterday if today not logged yet)
  const yesterdayISO = addDaysLocal(todayISO, -1);
  let cursor = dateSet.has(todayISO) ? todayISO : dateSet.has(yesterdayISO) ? yesterdayISO : '';
  let currentStreak = 0;
  while (cursor && dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysLocal(cursor, -1);
  }

  return { currentStreak, longestStreak };
}

function classifySubjectStatus(avgConfidence: number, daysSinceLastStudied: number): SubjectStatus {
  if (daysSinceLastStudied >= 3 || avgConfidence <= 2.3) return 'urgent';
  if (daysSinceLastStudied === 2 || avgConfidence < 3.5) return 'needs-review';
  if (avgConfidence >= 4.2 && daysSinceLastStudied <= 2) return 'mastered';
  return 'on-track';
}

export function computeDashboardAnalytics(
  sessions: StudySession[],
  exams: ExamEntry[],
  settings: AppSettings,
  todayISO: string = getTodayLocalISO()
): DashboardAnalytics {
  const sorted = sortSessionsNewestFirst(sessions);
  const weekSessions = sorted.filter((s) => isWithinLastNDays(s.date, todayISO, 7));

  const totalWeekMinutes = weekSessions.reduce((acc, s) => acc + s.minutes, 0);
  const totalAllTimeMinutes = sorted.reduce((acc, s) => acc + s.minutes, 0);
  const totalWeekHours = Number((totalWeekMinutes / 60).toFixed(2));
  const totalAllTimeHours = Number((totalAllTimeMinutes / 60).toFixed(2));

  const goalMinutes = Math.max(30, Math.round(settings.weeklyGoalHours * 60));
  const remainingMinutes = Math.max(0, goalMinutes - totalWeekMinutes);
  const surplusMinutes = Math.max(0, totalWeekMinutes - goalMinutes);
  const progressPercent = goalMinutes > 0 ? Math.min(100, Math.round((totalWeekMinutes / goalMinutes) * 100)) : 0;

  const activeDaysSetWeek = new Set(weekSessions.map((s) => s.date));
  const activeDaysThisWeek = activeDaysSetWeek.size;

  const { currentStreak, longestStreak } = computeStreaks(sorted, todayISO);

  // Group by normalized subject key
  const subjectBuckets = new Map<
    string,
    {
      displaySubject: string;
      sessions: StudySession[];
      weekMinutes: number;
      weekSessionCount: number;
      totalMinutes: number;
    }
  >();

  for (const session of sorted) {
    const key = session.subject.trim().toLowerCase();
    const existing = subjectBuckets.get(key);
    const inWeek = isWithinLastNDays(session.date, todayISO, 7);

    if (!existing) {
      subjectBuckets.set(key, {
        displaySubject: session.subject.trim(),
        sessions: [session],
        weekMinutes: inWeek ? session.minutes : 0,
        weekSessionCount: inWeek ? 1 : 0,
        totalMinutes: session.minutes,
      });
    } else {
      existing.sessions.push(session);
      existing.totalMinutes += session.minutes;
      if (inWeek) {
        existing.weekMinutes += session.minutes;
        existing.weekSessionCount += 1;
      }
    }
  }

  const rawSubjects = Array.from(subjectBuckets.entries()).map(([key, bucket], idx) => {
    const avgConfidence =
      bucket.sessions.reduce((sum, s) => sum + s.confidence, 0) / bucket.sessions.length;
    const lowestConfidence = bucket.sessions.reduce(
      (min, s) => (s.confidence < min ? s.confidence : min),
      5 as ConfidenceLevel
    );
    const latestConfidence = bucket.sessions[0].confidence;
    const lastStudiedDate = bucket.sessions[0].date;
    const daysSinceLastStudied = Math.max(0, diffDaysLocal(lastStudiedDate, todayISO));
    const sharePercent =
      totalAllTimeMinutes > 0 ? Math.round((bucket.totalMinutes / totalAllTimeMinutes) * 100) : 0;
    const weekSharePercent =
      totalWeekMinutes > 0 ? Math.round((bucket.weekMinutes / totalWeekMinutes) * 100) : 0;

    return {
      key,
      subject: bucket.displaySubject,
      totalMinutes: bucket.totalMinutes,
      weekMinutes: bucket.weekMinutes,
      sessionCount: bucket.sessions.length,
      weekSessionCount: bucket.weekSessionCount,
      avgConfidence: Number(avgConfidence.toFixed(2)),
      lowestConfidence,
      latestConfidence,
      lastStudiedDate,
      daysSinceLastStudied,
      sharePercent,
      weekSharePercent,
      color: getSubjectColor(key, idx),
      status: classifySubjectStatus(avgConfidence, daysSinceLastStudied),
    } satisfies SubjectStats;
  });

  // Sort subjectStats by weekMinutes DESC, then totalMinutes DESC for charts
  const subjectStats = [...rawSubjects].sort((a, b) => {
    if (b.weekMinutes !== a.weekMinutes) return b.weekMinutes - a.weekMinutes;
    if (b.totalMinutes !== a.totalMinutes) return b.totalMinutes - a.totalMinutes;
    return a.subject.localeCompare(b.subject);
  });

  // Weakest subject based on lowest recorded confidence (avgConfidence primary, lowestConfidence secondary, neglect tertiary)
  const weakestSubject =
    subjectStats.length === 0
      ? null
      : [...subjectStats].sort((a, b) => {
          if (a.avgConfidence !== b.avgConfidence) return a.avgConfidence - b.avgConfidence;
          if (a.lowestConfidence !== b.lowestConfidence) return a.lowestConfidence - b.lowestConfidence;
          if (b.daysSinceLastStudied !== a.daysSinceLastStudied) {
            return b.daysSinceLastStudied - a.daysSinceLastStudied;
          }
          return a.totalMinutes - b.totalMinutes;
        })[0];

  const lowestSingleSession =
    sorted.length === 0
      ? null
      : [...sorted].sort((a, b) => {
          if (a.confidence !== b.confidence) return a.confidence - b.confidence;
          return b.date.localeCompare(a.date);
        })[0];

  // Build 7-day trend and 28-day heatmap
  const buildDailyPoints = (dates: string[]): DailyPoint[] => {
    const byDate = new Map<string, StudySession[]>();
    for (const s of sorted) {
      const arr = byDate.get(s.date);
      if (arr) arr.push(s);
      else byDate.set(s.date, [s]);
    }
    return dates.map((d) => {
      const list = byDate.get(d) ?? [];
      const totalMinutes = list.reduce((sum, s) => sum + s.minutes, 0);
      const bySubject: Record<string, number> = {};
      for (const s of list) {
        const name = s.subject.trim();
        bySubject[name] = (bySubject[name] || 0) + s.minutes;
      }
      const avgConfidence =
        list.length > 0
          ? Number((list.reduce((sum, s) => sum + s.confidence, 0) / list.length).toFixed(1))
          : null;
      return {
        date: d,
        shortDay: d === todayISO ? 'Today' : formatWeekdayShort(d),
        label: formatShortDate(d, todayISO),
        totalMinutes,
        sessionCount: list.length,
        avgConfidence,
        bySubject,
      };
    });
  };

  const dailyTrend7Days = buildDailyPoints(getLastNDaysList(todayISO, 7));
  const heatmap28Days = buildDailyPoints(getLastNDaysList(todayISO, 28));

  // Smart Alerts Engine (always at least 2 live, date/goal-reactive messages)
  const alerts: SmartAlert[] = [];

  if (sorted.length === 0) {
    alerts.push({
      id: 'empty-neglect',
      severity: 'info',
      category: 'neglect',
      title: 'Ready for your first study log',
      message: 'No study sessions logged yet today. Log a session to start neglect & mastery tracking.',
      detail: 'Once you log subjects, StudySprint detects 3+ day gaps automatically.',
      actionLabel: 'Log First Session',
      actionType: 'log',
    });
    alerts.push({
      id: 'goal-deficit-empty',
      severity: 'warning',
      category: 'goal',
      title: 'Weekly Target Pace',
      message: `You're ${formatDurationPhrase(remainingMinutes)} short of this week's target.`,
      detail: `Goal is ${settings.weeklyGoalHours} hours per 7-day rolling window (~${formatCompactDuration(Math.ceil(goalMinutes / 7))}/day).`,
      actionLabel: 'Start 25m Timer',
      actionType: 'focus',
    });
  } else {
    // 1. Subject neglect alerts (3+ days since last studied)
    const neglected = [...subjectStats]
      .filter((s) => s.daysSinceLastStudied >= 3)
      .sort((a, b) => b.daysSinceLastStudied - a.daysSinceLastStudied);

    for (const stat of neglected.slice(0, 3)) {
      alerts.push({
        id: `neglect-${stat.key}`,
        severity: stat.daysSinceLastStudied >= 5 || stat.avgConfidence <= 2.5 ? 'critical' : 'warning',
        category: 'neglect',
        title: `${stat.subject} Revision Due`,
        message: `You haven't studied ${stat.subject} for ${stat.daysSinceLastStudied} days. Time to revise it!`,
        detail: `Last session: ${formatShortDate(stat.lastStudiedDate, todayISO)} · Avg confidence ${stat.avgConfidence.toFixed(1)}/5`,
        subject: stat.subject,
        actionLabel: `Revise ${stat.subject}`,
        actionType: 'focus',
      });
    }

    if (neglected.length === 0) {
      const maxGap = subjectStats.reduce((max, s) => Math.max(max, s.daysSinceLastStudied), 0);
      alerts.push({
        id: 'neglect-clear',
        severity: 'success',
        category: 'neglect',
        title: 'Balanced Subject Coverage',
        message: `All ${subjectStats.length} active subjects were studied within the last ${maxGap <= 1 ? '24 hours' : `${maxGap} days`}.`,
        detail: 'Zero 3-day neglect gaps detected across your active subjects.',
        actionLabel: 'Open AI Coach',
        actionType: 'coach',
      });
    }

    // 2. Weekly Target deficit or completion alert
    if (remainingMinutes > 0) {
      const pace3Days = Math.ceil(remainingMinutes / 3);
      alerts.push({
        id: 'goal-deficit',
        severity: progressPercent < 45 ? 'warning' : 'info',
        category: 'goal',
        title: 'Weekly Study Goal Pace',
        message: `You're ${formatDurationPhrase(remainingMinutes)} short of this week's target.`,
        detail: `${formatCompactDuration(totalWeekMinutes)} logged of ${settings.weeklyGoalHours}h in the last 7 days. Aim for ~${formatCompactDuration(pace3Days)}/day over the next 3 days.`,
        actionLabel: 'Start Focus Sprint',
        actionType: 'focus',
      });
    } else {
      alerts.push({
        id: 'goal-complete',
        severity: 'success',
        category: 'goal',
        title: 'Weekly Goal Achieved',
        message: `Weekly target reached! ${formatDurationPhrase(totalWeekMinutes)} studied in the last 7 days.`,
        detail:
          surplusMinutes > 0
            ? `You're ${formatDurationPhrase(surplusMinutes)} ahead of your ${settings.weeklyGoalHours}h weekly goal.`
            : `Exact hit on your ${settings.weeklyGoalHours}h target across ${activeDaysThisWeek} active days.`,
      });
    }

    // 3. Exam countdown urgency alert (if upcoming exam within 7 days and confidence < target)
    const subjectMap = new Map(subjectStats.map((s) => [s.key, s]));
    const upcomingAlerts = exams
      .map((exam) => ({ exam, daysUntil: diffDaysLocal(todayISO, exam.date) }))
      .filter(({ daysUntil }) => daysUntil >= 0 && daysUntil <= 10)
      .sort((a, b) => a.daysUntil - b.daysUntil);

    for (const { exam, daysUntil } of upcomingAlerts.slice(0, 2)) {
      const stat = subjectMap.get(exam.subject.trim().toLowerCase());
      const currentConf = stat?.avgConfidence ?? 0;
      if (!stat || currentConf < exam.targetConfidence) {
        const dayText =
          daysUntil === 0 ? 'today' : daysUntil === 1 ? 'tomorrow' : `in ${daysUntil} days`;
        alerts.push({
          id: `exam-${exam.id}`,
          severity: daysUntil <= 3 ? 'critical' : 'warning',
          category: 'exam',
          title: 'Exam Readiness Alert',
          message: `${exam.title} (${exam.subject}) is ${dayText} — confidence is ${stat ? `${currentConf.toFixed(1)}/5` : 'unlogged'} vs ${exam.targetConfidence}/5 target.`,
          detail: `Schedule a focused ${exam.subject} practice sprint today to close the confidence gap.`,
          subject: exam.subject,
          actionLabel: `Prep ${exam.subject}`,
          actionType: 'focus',
        });
      }
    }

    // 4. Confidence warning if weakest subject is critically low (<= 2.5) and not already covered above
    if (weakestSubject && weakestSubject.avgConfidence <= 2.5) {
      const alreadyMentioned = alerts.some(
        (a) => a.category === 'neglect' && a.subject?.toLowerCase() === weakestSubject.key
      );
      if (!alreadyMentioned) {
        alerts.push({
          id: `confidence-${weakestSubject.key}`,
          severity: 'warning',
          category: 'confidence',
          title: 'Low-Confidence Subject',
          message: `${weakestSubject.subject} is your weakest subject at ${weakestSubject.avgConfidence.toFixed(1)}/5 confidence.`,
          detail: `Try Feynman recall + worked problems before increasing speed.`,
          subject: weakestSubject.subject,
          actionLabel: `Boost ${weakestSubject.subject}`,
          actionType: 'coach',
        });
      }
    }
  }

  // Unlockable Milestone Badges (Optional Bonus)
  const highConfidenceSessions = sorted.filter((s) => s.confidence >= 4).length;
  const badges: StudyBadge[] = [
    {
      id: 'first-step',
      title: 'First Spark',
      description: 'Log your first study session',
      unlocked: sorted.length >= 1,
      progressText: `${Math.min(1, sorted.length)}/1 sessions`,
      tone: 'vermilion',
    },
    {
      id: 'streak-3',
      title: 'Momentum Builder',
      description: 'Maintain a 3-day study streak',
      unlocked: longestStreak >= 3,
      progressText: `${Math.min(3, longestStreak)}/3 days`,
      tone: 'amber',
    },
    {
      id: 'streak-7',
      title: '7-Day Iron Habit',
      description: 'Study every day for a full week',
      unlocked: longestStreak >= 7,
      progressText: `${Math.min(7, longestStreak)}/7 days`,
      tone: 'teal',
    },
    {
      id: 'goal-crusher',
      title: 'Target Crusher',
      description: 'Reach 100% of your weekly goal',
      unlocked: progressPercent >= 100 && sorted.length > 0,
      progressText: `${progressPercent}% of weekly goal`,
      tone: 'indigo',
    },
    {
      id: 'confidence-4',
      title: 'Mastery Climber',
      description: 'Record 3+ sessions with confidence 4 or 5',
      unlocked: highConfidenceSessions >= 3,
      progressText: `${Math.min(3, highConfidenceSessions)}/3 high-confidence`,
      tone: 'teal',
    },
    {
      id: 'balanced-scholar',
      title: 'All-Rounder',
      description: 'Study at least 3 distinct subjects this week',
      unlocked: subjectStats.filter((s) => s.weekMinutes > 0).length >= 3,
      progressText: `${subjectStats.filter((s) => s.weekMinutes > 0).length}/3 subjects`,
      tone: 'amber',
    },
  ];

  return {
    todayISO,
    totalWeekMinutes,
    totalWeekHours,
    totalAllTimeMinutes,
    totalAllTimeHours,
    goalMinutes,
    remainingMinutes,
    surplusMinutes,
    progressPercent,
    activeDaysThisWeek,
    currentStreak,
    longestStreak,
    subjectStats,
    weakestSubject,
    lowestSingleSession,
    dailyTrend7Days,
    heatmap28Days,
    alerts,
    badges,
  };
}
