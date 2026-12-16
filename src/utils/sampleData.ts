import { AppState } from '../types/study';
import { addDaysLocal, getTodayLocalISO } from './dateUtils';

export const PRESET_SUBJECTS = [
  'Maths',
  'Science',
  'Computer Science',
  'English',
  'History',
  'Physics',
  'Chemistry',
];

/**
 * Generates clean fictional sample data anchored dynamically to todayISO so:
 * - Weekly goal = 10 hours (600m)
 * - Last 7 days total = 3 hours (180m) -> Smart alert reads: "You're 7 hours short of this week's target."
 * - Science was last studied 3 days ago -> Smart alert reads: "You haven't studied Science for 3 days. Time to revise it!"
 * - Science has lowest recorded confidence (2/5) -> Weakest subject is immediately visible and actionable.
 */
export function createSampleState(todayISO: string = getTodayLocalISO()): AppState {
  const now = Date.now();
  return {
    version: 1,
    settings: {
      weeklyGoalHours: 10,
      theme: 'light',
    },
    sessions: [
      {
        id: 'sample-1',
        date: todayISO,
        subject: 'English',
        topic: 'Analytical Essay Structure',
        minutes: 30,
        confidence: 4,
        source: 'manual',
        createdAt: now - 1000 * 60 * 60 * 2,
        updatedAt: now - 1000 * 60 * 60 * 2,
      },
      {
        id: 'sample-2',
        date: addDaysLocal(todayISO, -1),
        subject: 'Maths',
        topic: 'Quadratic Equations & Roots',
        minutes: 55,
        confidence: 3,
        source: 'manual',
        createdAt: now - 1000 * 60 * 60 * 26,
        updatedAt: now - 1000 * 60 * 60 * 26,
      },
      {
        id: 'sample-3',
        date: addDaysLocal(todayISO, -2),
        subject: 'Computer Science',
        topic: 'Recursion & Binary Trees',
        minutes: 50,
        confidence: 5,
        source: 'timer',
        createdAt: now - 1000 * 60 * 60 * 50,
        updatedAt: now - 1000 * 60 * 60 * 50,
      },
      {
        id: 'sample-4',
        date: addDaysLocal(todayISO, -3),
        subject: 'Science',
        topic: 'Chemical Bonding & Reactions',
        minutes: 45,
        confidence: 2,
        source: 'manual',
        createdAt: now - 1000 * 60 * 60 * 74,
        updatedAt: now - 1000 * 60 * 60 * 74,
      },
      {
        id: 'sample-5',
        date: addDaysLocal(todayISO, -8),
        subject: 'Maths',
        topic: 'Trigonometric Identities',
        minutes: 50,
        confidence: 3,
        source: 'manual',
        createdAt: now - 1000 * 60 * 60 * 194,
        updatedAt: now - 1000 * 60 * 60 * 194,
      },
      {
        id: 'sample-6',
        date: addDaysLocal(todayISO, -9),
        subject: 'Science',
        topic: 'Light Reflection & Lenses',
        minutes: 40,
        confidence: 2,
        source: 'manual',
        createdAt: now - 1000 * 60 * 60 * 218,
        updatedAt: now - 1000 * 60 * 60 * 218,
      },
    ],
    exams: [
      {
        id: 'exam-1',
        title: 'Science Unit Test',
        subject: 'Science',
        date: addDaysLocal(todayISO, 5),
        targetConfidence: 4,
        createdAt: now - 1000 * 60 * 60 * 72,
      },
      {
        id: 'exam-2',
        title: 'Maths Problem Solving Quiz',
        subject: 'Maths',
        date: addDaysLocal(todayISO, 11),
        targetConfidence: 4,
        createdAt: now - 1000 * 60 * 60 * 48,
      },
    ],
  };
}

export function createEmptyState(theme: 'light' | 'dark' = 'light'): AppState {
  return {
    version: 1,
    settings: {
      weeklyGoalHours: 10,
      theme,
    },
    sessions: [],
    exams: [],
  };
}
