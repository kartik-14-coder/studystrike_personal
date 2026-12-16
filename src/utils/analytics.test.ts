import { describe, expect, it } from 'vitest';
import { answerCoachQuestion, buildDailyStudyPlan } from './aiCoach';
import { computeDashboardAnalytics, sortSessionsNewestFirst } from './analytics';
import { addDaysLocal, diffDaysLocal, isWithinLastNDays, parseStrictISODate } from './dateUtils';
import { createSampleState } from './sampleData';
import { validateGoalHours, validateSessionInput } from './validation';

describe('Date boundary & validation rules', () => {
  const today = '2026-12-16';

  it('defines "this week" strictly as today and the 6 days before it (7 days total)', () => {
    expect(isWithinLastNDays('2026-12-16', today, 7)).toBe(true); // today
    expect(isWithinLastNDays('2026-12-10', today, 7)).toBe(true); // 6 days ago
    expect(isWithinLastNDays('2026-12-09', today, 7)).toBe(false); // 7 days ago
    expect(isWithinLastNDays('2026-12-17', today, 7)).toBe(false); // future
  });

  it('rejects impossible calendar dates like Feb 30', () => {
    expect(parseStrictISODate('2026-02-30')).toBeNull();
    expect(parseStrictISODate('2026-04-31')).toBeNull();
    expect(parseStrictISODate('2024-02-29')).not.toBeNull(); // leap year
    expect(parseStrictISODate('2026-02-29')).toBeNull(); // non-leap year
  });

  it('rejects invalid session inputs (blank, negative, impossible dates, bad confidence)', () => {
    const blankRes = validateSessionInput(
      { date: '', subject: '   ', minutes: '', confidence: null },
      today
    );
    expect(blankRes.valid).toBe(false);
    expect(blankRes.errors.date).toBeTruthy();
    expect(blankRes.errors.subject).toBeTruthy();
    expect(blankRes.errors.minutes).toBeTruthy();
    expect(blankRes.errors.confidence).toBeTruthy();

    const badNums = validateSessionInput(
      { date: '2026-12-20', subject: 'Maths', minutes: -15, confidence: 6 },
      today
    );
    expect(badNums.valid).toBe(false);
    expect(badNums.errors.date).toContain('Future');
    expect(badNums.errors.minutes).toContain('greater than 0');
    expect(badNums.errors.confidence).toBeTruthy();

    const impossibleMins = validateSessionInput(
      { date: today, subject: 'Maths', minutes: 1500, confidence: 3 },
      today
    );
    expect(impossibleMins.valid).toBe(false);
    expect(impossibleMins.errors.minutes).toContain('1,440');
  });

  it('accepts Riya example input cleanly', () => {
    const valid = validateSessionInput(
      { date: today, subject: 'maths', topic: 'Algebra', minutes: '45', confidence: 3 },
      today
    );
    expect(valid.valid).toBe(true);
    expect(valid.data?.subject).toBe('Maths');
    expect(valid.data?.minutes).toBe(45);
    expect(valid.data?.confidence).toBe(3);
  });

  it('validates weekly goal hours boundaries', () => {
    expect(validateGoalHours(0).valid).toBe(false);
    expect(validateGoalHours(-5).valid).toBe(false);
    expect(validateGoalHours(200).valid).toBe(false);
    expect(validateGoalHours('10').valid).toBe(true);
  });
});

describe('Analytics & Smart Alerts reactivity', () => {
  const today = '2026-12-16';

  it('produces exact required Science 3-day neglect and 7-hour deficit alerts on sample state', () => {
    const state = createSampleState(today);
    const analytics = computeDashboardAnalytics(state.sessions, state.exams, state.settings, today);

    expect(analytics.totalWeekMinutes).toBe(180); // 3 hours
    expect(analytics.remainingMinutes).toBe(420); // 7 hours
    expect(analytics.weakestSubject?.subject).toBe('Science');

    const messages = analytics.alerts.map((a) => a.message);
    expect(messages).toContain("You haven't studied Science for 3 days. Time to revise it!");
    expect(messages).toContain("You're 7 hours short of this week's target.");
  });

  it('removes Science neglect alert and updates deficit immediately when Science session is added', () => {
    const state = createSampleState(today);
    state.sessions.unshift({
      id: 'new-sci',
      date: today,
      subject: 'Science',
      topic: 'Acids & Bases',
      minutes: 60,
      confidence: 4,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    const analytics = computeDashboardAnalytics(state.sessions, state.exams, state.settings, today);
    const messages = analytics.alerts.map((a) => a.message);

    expect(messages.some((m) => m.includes("haven't studied Science"))).toBe(false);
    expect(analytics.totalWeekMinutes).toBe(240);
    expect(messages).toContain("You're 6 hours short of this week's target.");
  });

  it('sorts saved history newest-first with createdAt tie-breaker', () => {
    const sorted = sortSessionsNewestFirst([
      { id: '1', date: addDaysLocal(today, -1), subject: 'A', minutes: 20, confidence: 3, createdAt: 100, updatedAt: 100 },
      { id: '2', date: today, subject: 'B', minutes: 20, confidence: 4, createdAt: 100, updatedAt: 100 },
      { id: '3', date: today, subject: 'C', minutes: 30, confidence: 5, createdAt: 200, updatedAt: 200 },
    ]);
    expect(sorted.map((s) => s.id)).toEqual(['3', '2', '1']);
    expect(diffDaysLocal(addDaysLocal(today, -3), today)).toBe(3);
  });

  it('generates grounded AI Coach plan and exam responses', () => {
    const state = createSampleState(today);
    const analytics = computeDashboardAnalytics(state.sessions, state.exams, state.settings, today);
    const plan = buildDailyStudyPlan(analytics, state.exams);
    expect(plan.length).toBeGreaterThan(0);
    expect(plan[0].subject).toBe('Science');

    const answer = answerCoachQuestion('Am I ready for my exams?', analytics, state.exams);
    expect(answer.headline).toContain('Science Unit Test');
    expect(answer.actionItems.length).toBeGreaterThan(0);
  });
});
