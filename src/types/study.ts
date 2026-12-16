export type ConfidenceLevel = 1 | 2 | 3 | 4 | 5;

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD local date
  subject: string;
  topic?: string;
  minutes: number;
  confidence: ConfidenceLevel;
  source?: 'manual' | 'timer';
  createdAt: number;
  updatedAt: number;
}

export interface ExamEntry {
  id: string;
  title: string;
  subject: string;
  date: string; // YYYY-MM-DD local date
  targetConfidence: ConfidenceLevel;
  createdAt: number;
}

export interface AppSettings {
  weeklyGoalHours: number;
  theme: 'light' | 'dark';
}

export interface AppState {
  version: 1;
  sessions: StudySession[];
  exams: ExamEntry[];
  settings: AppSettings;
}

export type AlertSeverity = 'critical' | 'warning' | 'info' | 'success';

export interface SmartAlert {
  id: string;
  severity: AlertSeverity;
  category: 'neglect' | 'goal' | 'confidence' | 'exam' | 'streak';
  title: string;
  message: string;
  detail: string;
  subject?: string;
  actionLabel?: string;
  actionType?: 'log' | 'focus' | 'coach';
}

export type SubjectStatus = 'urgent' | 'needs-review' | 'on-track' | 'mastered';

export interface SubjectStats {
  key: string;
  subject: string;
  totalMinutes: number;
  weekMinutes: number;
  sessionCount: number;
  weekSessionCount: number;
  avgConfidence: number;
  lowestConfidence: ConfidenceLevel;
  latestConfidence: ConfidenceLevel;
  lastStudiedDate: string;
  daysSinceLastStudied: number;
  sharePercent: number;
  weekSharePercent: number;
  color: string;
  status: SubjectStatus;
}

export interface DailyPoint {
  date: string;
  shortDay: string;
  label: string;
  totalMinutes: number;
  sessionCount: number;
  avgConfidence: number | null;
  bySubject: Record<string, number>;
}

export interface StudyBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressText: string;
  tone: 'vermilion' | 'teal' | 'amber' | 'indigo';
}

export interface DashboardAnalytics {
  todayISO: string;
  totalWeekMinutes: number;
  totalWeekHours: number;
  totalAllTimeMinutes: number;
  totalAllTimeHours: number;
  goalMinutes: number;
  remainingMinutes: number;
  surplusMinutes: number;
  progressPercent: number;
  activeDaysThisWeek: number;
  currentStreak: number;
  longestStreak: number;
  subjectStats: SubjectStats[];
  weakestSubject: SubjectStats | null;
  lowestSingleSession: StudySession | null;
  dailyTrend7Days: DailyPoint[];
  heatmap28Days: DailyPoint[];
  alerts: SmartAlert[];
  badges: StudyBadge[];
}

export interface CoachRecommendation {
  subject: string;
  recommendedMinutes: number;
  priorityScore: number;
  technique: string;
  reason: string;
  urgency: 'high' | 'medium' | 'low';
}

export interface CoachResponse {
  headline: string;
  summary: string;
  actionItems: string[];
  recommendedSubject?: string;
  recommendedMinutes?: number;
}
