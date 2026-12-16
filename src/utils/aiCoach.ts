import { CoachRecommendation, CoachResponse, DashboardAnalytics, ExamEntry } from '../types/study';
import { diffDaysLocal, formatCompactDuration, formatDurationPhrase } from './dateUtils';

function recommendTechnique(avgConfidence: number): string {
  if (avgConfidence <= 2.2) {
    return 'Feynman Breakdown + 5 Foundational Solved Examples (no timer pressure)';
  }
  if (avgConfidence <= 3.3) {
    return 'Active Recall Blurting + Targeted Past-Mistake Drills';
  }
  return 'Timed Mixed Practice + Spaced Repetition Flashcards';
}

export function buildDailyStudyPlan(
  analytics: DashboardAnalytics,
  exams: ExamEntry[]
): CoachRecommendation[] {
  if (analytics.subjectStats.length === 0) return [];

  const targetDailyMinutes =
    analytics.remainingMinutes > 0
      ? Math.min(180, Math.max(45, Math.ceil(analytics.remainingMinutes / 3)))
      : 60;

  const examBoostBySubject = new Map<string, { boost: number; note: string }>();
  for (const exam of exams) {
    const daysLeft = diffDaysLocal(analytics.todayISO, exam.date);
    if (daysLeft >= 0 && daysLeft <= 14) {
      const key = exam.subject.trim().toLowerCase();
      const boost = Math.max(1.5, (15 - daysLeft) * 0.55);
      const prev = examBoostBySubject.get(key);
      if (!prev || boost > prev.boost) {
        examBoostBySubject.set(key, {
          boost,
          note: `${exam.title} in ${daysLeft === 0 ? 'today' : `${daysLeft}d`}`,
        });
      }
    }
  }

  const scored = analytics.subjectStats.map((stat) => {
    const confidenceDeficit = Math.max(0.5, 5.5 - stat.avgConfidence) * 2.1;
    const neglectFactor = Math.min(10, stat.daysSinceLastStudied) * 1.45;
    const examInfo = examBoostBySubject.get(stat.key);
    const examBoost = examInfo ? examInfo.boost : 0;
    const priorityScore = Number((confidenceDeficit + neglectFactor + examBoost).toFixed(2));

    const reasons: string[] = [];
    if (stat.daysSinceLastStudied >= 3) {
      reasons.push(`untouched for ${stat.daysSinceLastStudied} days`);
    }
    if (stat.avgConfidence <= 3) {
      reasons.push(`low confidence (${stat.avgConfidence.toFixed(1)}/5)`);
    }
    if (examInfo) {
      reasons.push(examInfo.note);
    }
    if (reasons.length === 0) {
      reasons.push(`steady confidence (${stat.avgConfidence.toFixed(1)}/5)`);
    }

    const urgency: 'high' | 'medium' | 'low' =
      stat.daysSinceLastStudied >= 3 || stat.avgConfidence <= 2.3 || examBoost >= 4
        ? 'high'
        : stat.daysSinceLastStudied >= 2 || stat.avgConfidence < 3.5
          ? 'medium'
          : 'low';

    return {
      stat,
      priorityScore,
      urgency,
      reason: reasons.join(' · '),
      technique: recommendTechnique(stat.avgConfidence),
    };
  });

  scored.sort((a, b) => b.priorityScore - a.priorityScore);
  const topSubjects = scored.slice(0, 3);
  const totalScore = topSubjects.reduce((sum, item) => sum + item.priorityScore, 0) || 1;

  return topSubjects.map((item) => {
    const rawMins = Math.round(((item.priorityScore / totalScore) * targetDailyMinutes) / 5) * 5;
    const recommendedMinutes = Math.max(15, Math.min(90, rawMins));
    return {
      subject: item.stat.subject,
      recommendedMinutes,
      priorityScore: item.priorityScore,
      technique: item.technique,
      reason: item.reason,
      urgency: item.urgency,
    };
  });
}

export function answerCoachQuestion(
  query: string,
  analytics: DashboardAnalytics,
  exams: ExamEntry[]
): CoachResponse {
  const q = query.trim().toLowerCase();
  const plan = buildDailyStudyPlan(analytics, exams);

  if (analytics.subjectStats.length === 0) {
    return {
      headline: 'Start your baseline today',
      summary:
        'You have not logged any sessions yet, so I need 1–2 study logs to calibrate your confidence curve and neglect radar.',
      actionItems: [
        'Log your first 25–45 minute session in any core subject.',
        'Rate your true confidence honestly (1–5) — low ratings help me prioritize revision.',
        `Aim for ~${formatCompactDuration(Math.ceil(analytics.goalMinutes / 7))} daily to stay on track for your ${Math.round(analytics.goalMinutes / 60)}h weekly goal.`,
      ],
      recommendedSubject: 'Science',
      recommendedMinutes: 25,
    };
  }

  const weakest = analytics.weakestSubject;
  const neglected = analytics.subjectStats
    .filter((s) => s.daysSinceLastStudied >= 3)
    .sort((a, b) => b.daysSinceLastStudied - a.daysSinceLastStudied);

  if (q.includes('weak') || q.includes('confiden') || q.includes('boost') || q.includes('improve')) {
    if (!weakest) {
      return {
        headline: 'All subjects look balanced',
        summary: 'No weak subject detected yet.',
        actionItems: ['Keep logging confidence ratings after each session.'],
      };
    }
    return {
      headline: `Priority Repair: ${weakest.subject} (${weakest.avgConfidence.toFixed(1)}/5 confidence)`,
      summary: `${weakest.subject} currently holds your lowest recorded confidence (avg ${weakest.avgConfidence.toFixed(1)}/5, lowest ${weakest.lowestConfidence}/5) with ${formatCompactDuration(weakest.weekMinutes)} studied in the last 7 days.`,
      actionItems: [
        `Technique: ${recommendTechnique(weakest.avgConfidence)}.`,
        `Spend 10 minutes writing down everything you recall from memory, then check your notes for gaps.`,
        `Run a dedicated 35-minute focus sprint on ${weakest.subject} and re-rate confidence afterward.`,
      ],
      recommendedSubject: weakest.subject,
      recommendedMinutes: 35,
    };
  }

  if (q.includes('exam') || q.includes('test') || q.includes('ready') || q.includes('countdown')) {
    const upcoming = exams
      .map((e) => ({ exam: e, daysLeft: diffDaysLocal(analytics.todayISO, e.date) }))
      .filter((x) => x.daysLeft >= 0)
      .sort((a, b) => a.daysLeft - b.daysLeft);

    if (upcoming.length === 0) {
      return {
        headline: 'No upcoming exams tracked',
        summary: 'Add an upcoming test or exam in the Exam Countdown panel so I can align your revision sprints with exam dates.',
        actionItems: [
          'Open Exam Radar and add your next quiz, midterm, or assignment deadline.',
          plan[0]
            ? `Meanwhile, focus ${plan[0].recommendedMinutes}m on ${plan[0].subject} (${plan[0].reason}).`
            : 'Keep building daily study consistency.',
        ],
        recommendedSubject: plan[0]?.subject,
        recommendedMinutes: plan[0]?.recommendedMinutes,
      };
    }

    const next = upcoming[0];
    const stat = analytics.subjectStats.find(
      (s) => s.key === next.exam.subject.trim().toLowerCase()
    );
    const currentConf = stat ? stat.avgConfidence.toFixed(1) : '0.0';
    const gap = stat ? next.exam.targetConfidence - stat.avgConfidence : next.exam.targetConfidence;

    return {
      headline: `${next.exam.title} in ${next.daysLeft === 0 ? '0 days (Today)' : `${next.daysLeft} days`}`,
      summary: `${next.exam.subject} confidence is currently ${currentConf}/5 against your ${next.exam.targetConfidence}/5 exam target (${gap > 0 ? `${gap.toFixed(1)} pts gap` : 'target met!'}).`,
      actionItems: [
        gap > 0
          ? `Allocate ${Math.min(60, Math.max(30, Math.round(gap * 25)))} minutes daily to ${next.exam.subject} until ${next.exam.date}.`
          : `Maintain ${next.exam.subject} with short 20m mixed mock questions to keep recall sharp.`,
        stat && stat.daysSinceLastStudied >= 2
          ? `You haven't touched ${next.exam.subject} for ${stat.daysSinceLastStudied} days — review key formulas today.`
          : `Recent practice is active — shift to timed mock questions under exam conditions.`,
        upcoming[1]
          ? `Next on radar: ${upcoming[1].exam.title} (${upcoming[1].exam.subject}) in ${upcoming[1].daysLeft} days.`
          : 'Review past mistakes the evening before exam day instead of cramming new topics.',
      ],
      recommendedSubject: next.exam.subject,
      recommendedMinutes: 40,
    };
  }

  if (q.includes('goal') || q.includes('target') || q.includes('catch') || q.includes('plan') || q.includes('week')) {
    if (analytics.remainingMinutes === 0) {
      return {
        headline: `Weekly Goal Complete (${formatCompactDuration(analytics.totalWeekMinutes)})`,
        summary: `You've already achieved 100% of your weekly target with a ${analytics.currentStreak}-day active streak! Shift focus from volume to boosting your weakest subject.`,
        actionItems: [
          weakest
            ? `Channel bonus minutes into ${weakest.subject} (currently ${weakest.avgConfidence.toFixed(1)}/5).`
            : 'Do light spaced repetition across top subjects.',
          'Take deliberate breaks between sprints to lock in long-term retention.',
        ],
        recommendedSubject: weakest?.subject ?? plan[0]?.subject,
        recommendedMinutes: 25,
      };
    }

    const perDay3 = Math.ceil(analytics.remainingMinutes / 3);
    return {
      headline: `Catch-Up Blueprint: ${formatDurationPhrase(analytics.remainingMinutes)} remaining`,
      summary: `You have logged ${formatCompactDuration(analytics.totalWeekMinutes)} out of ${Math.round(analytics.goalMinutes / 60)}h in the last 7 days. Completing ~${formatCompactDuration(perDay3)}/day over the next 3 days closes the gap cleanly.`,
      actionItems: plan.map(
        (p) => `${p.subject} (${p.recommendedMinutes}m): ${p.technique} — ${p.reason}.`
      ),
      recommendedSubject: plan[0]?.subject,
      recommendedMinutes: plan[0]?.recommendedMinutes,
    };
  }

  // Default: "What should I study right now?"
  const top = plan[0];
  return {
    headline: top
      ? `Study ${top.subject} right now for ${top.recommendedMinutes} min`
      : 'Keep your study momentum rolling',
    summary:
      neglected.length > 0
        ? `${neglected[0].subject} has been idle for ${neglected[0].daysSinceLastStudied} days and ${weakest ? `${weakest.subject} is at ${weakest.avgConfidence.toFixed(1)}/5 confidence` : 'needs review'}. Tackling this first gives the biggest mastery gain per minute.`
        : `You're on a ${analytics.currentStreak}-day streak with ${analytics.progressPercent}% of your weekly target complete. Here is your highest-leverage next block:`,
    actionItems: plan.map(
      (p) => `${p.subject} — ${p.recommendedMinutes}m (${p.reason}) · ${p.technique}`
    ),
    recommendedSubject: top?.subject,
    recommendedMinutes: top?.recommendedMinutes,
  };
}
