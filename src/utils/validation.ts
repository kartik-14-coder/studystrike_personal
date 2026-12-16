import { ConfidenceLevel } from '../types/study';
import { addDaysLocal, diffDaysLocal, parseStrictISODate } from './dateUtils';

export interface SessionInputDraft {
  date: string;
  subject: string;
  topic?: string;
  minutes: string | number;
  confidence: number | null;
}

export interface ValidationResult<T> {
  valid: boolean;
  errors: Record<string, string>;
  data?: T;
}

export const MIN_VALID_DATE = '2020-01-01';
export const MAX_SESSION_MINUTES = 1440;

export function normalizeSubjectName(raw: string): string {
  const collapsed = raw.trim().replace(/\s+/g, ' ');
  if (!collapsed) return '';
  return collapsed
    .split(' ')
    .map((word) => {
      if (word.length <= 3 && word === word.toUpperCase() && /[A-Z]/.test(word)) {
        return word; // Keep acronyms like "CS", "AI", "DSA"
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

export function validateSessionInput(
  input: SessionInputDraft,
  todayISO: string
): ValidationResult<{
  date: string;
  subject: string;
  topic?: string;
  minutes: number;
  confidence: ConfidenceLevel;
}> {
  const errors: Record<string, string> = {};

  // 1. Validate Date
  const dateTrimmed = (input.date || '').trim();
  if (!dateTrimmed) {
    errors.date = 'Date is required.';
  } else {
    const parsed = parseStrictISODate(dateTrimmed);
    if (!parsed) {
      errors.date = 'Enter a valid calendar date (YYYY-MM-DD).';
    } else if (diffDaysLocal(dateTrimmed, todayISO) < 0) {
      errors.date = 'Future dates are not allowed — log completed sessions up to today.';
    } else if (diffDaysLocal(MIN_VALID_DATE, dateTrimmed) < 0) {
      errors.date = 'Please choose a realistic date (2020 or later).';
    }
  }

  // 2. Validate Subject
  const cleanedSubject = normalizeSubjectName(input.subject || '');
  if (!cleanedSubject) {
    errors.subject = 'Subject is required.';
  } else if (cleanedSubject.length < 2) {
    errors.subject = 'Subject must be at least 2 characters.';
  } else if (cleanedSubject.length > 48) {
    errors.subject = 'Subject must be 48 characters or fewer.';
  } else if (!/[a-zA-Z0-9]/.test(cleanedSubject)) {
    errors.subject = 'Subject must include letters or numbers.';
  }

  // 3. Validate Topic (optional)
  const cleanedTopic = (input.topic || '').trim().replace(/\s+/g, ' ');
  if (cleanedTopic.length > 80) {
    errors.topic = 'Topic / note must be 80 characters or fewer.';
  }

  // 4. Validate Minutes
  const rawMinutes = typeof input.minutes === 'string' ? input.minutes.trim() : String(input.minutes ?? '');
  let parsedMinutes = NaN;
  if (!rawMinutes) {
    errors.minutes = 'Minutes studied is required.';
  } else {
    parsedMinutes = Number(rawMinutes);
    if (!Number.isFinite(parsedMinutes)) {
      errors.minutes = 'Enter a valid number of minutes.';
    } else if (parsedMinutes <= 0) {
      errors.minutes = 'Minutes studied must be greater than 0.';
    } else if (parsedMinutes > MAX_SESSION_MINUTES) {
      errors.minutes = 'A single day only has 1,440 minutes (24 hours).';
    }
  }

  // 5. Validate Confidence (1 to 5)
  const conf = input.confidence;
  if (conf === null || conf === undefined || !Number.isInteger(conf) || conf < 1 || conf > 5) {
    errors.confidence = 'Pick a confidence rating from 1 to 5.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    data: {
      date: dateTrimmed,
      subject: cleanedSubject,
      topic: cleanedTopic || undefined,
      minutes: Math.round(parsedMinutes),
      confidence: conf as ConfidenceLevel,
    },
  };
}

export function validateGoalHours(raw: string | number): ValidationResult<number> {
  const str = typeof raw === 'string' ? raw.trim() : String(raw ?? '');
  if (!str) {
    return { valid: false, errors: { goal: 'Weekly goal hours cannot be blank.' } };
  }
  const num = Number(str);
  if (!Number.isFinite(num) || num <= 0) {
    return { valid: false, errors: { goal: 'Weekly goal must be greater than 0 hours.' } };
  }
  if (num > 168) {
    return { valid: false, errors: { goal: 'Weekly goal cannot exceed 168 hours (total hours in a week).' } };
  }
  return { valid: true, errors: {}, data: Number(num.toFixed(1)) };
}

export function validateExamInput(
  input: {
    title: string;
    subject: string;
    date: string;
    targetConfidence: number;
  },
  todayISO: string
): ValidationResult<{
  title: string;
  subject: string;
  date: string;
  targetConfidence: ConfidenceLevel;
}> {
  const errors: Record<string, string> = {};
  const title = (input.title || '').trim().replace(/\s+/g, ' ');
  const subject = normalizeSubjectName(input.subject || '');
  const dateTrimmed = (input.date || '').trim();
  const maxExamDate = addDaysLocal(todayISO, 730);

  if (!title || title.length < 2) {
    errors.title = 'Exam title must be at least 2 characters.';
  } else if (title.length > 60) {
    errors.title = 'Exam title must be 60 characters or fewer.';
  }

  if (!subject || subject.length < 2) {
    errors.subject = 'Subject is required.';
  }

  if (!dateTrimmed) {
    errors.date = 'Exam date is required.';
  } else if (!parseStrictISODate(dateTrimmed)) {
    errors.date = 'Enter a valid calendar date.';
  } else if (diffDaysLocal(todayISO, dateTrimmed) < 0) {
    errors.date = 'Exam date must be today or in the future.';
  } else if (diffDaysLocal(dateTrimmed, maxExamDate) < 0) {
    errors.date = 'Exam date should be within the next 2 years.';
  }

  if (!Number.isInteger(input.targetConfidence) || input.targetConfidence < 1 || input.targetConfidence > 5) {
    errors.targetConfidence = 'Target confidence must be between 1 and 5.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    data: {
      title,
      subject,
      date: dateTrimmed,
      targetConfidence: input.targetConfidence as ConfidenceLevel,
    },
  };
}
