import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  CalendarClock,
  LayoutDashboard,
  LogOut,
  Moon,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  Timer,
  Trash2,
  Undo2,
} from 'lucide-react';
import { AiStudyCoach } from './components/AiStudyCoach';
import { AuthGate } from './components/AuthGate';
import { ChartsSection } from './components/ChartsSection';
import { ExamsAndStreaks } from './components/ExamsAndStreaks';
import { FocusTimerStudio, TimerState } from './components/FocusTimerStudio';
import { SessionForm } from './components/SessionForm';
import { SessionHistory } from './components/SessionHistory';
import { SessionModal } from './components/SessionModal';
import { SmartAlertsPanel } from './components/SmartAlertsPanel';
import { WeeklyGoalBanner } from './components/WeeklyGoalBanner';
import { AppState, ConfidenceLevel, ExamEntry, SmartAlert, StudySession } from './types/study';
import { computeDashboardAnalytics, sortSessionsNewestFirst } from './utils/analytics';
import { diffDaysLocal, getTodayLocalISO } from './utils/dateUtils';
import { createEmptyState, createSampleState } from './utils/sampleData';
import { soundEngine } from './utils/soundEngine';
import { AuthSession, getCurrentUser, logoutUser } from './utils/auth';
import { fetchMongoState, loadAppState, saveAppState, saveMongoState } from './utils/storage';

type TabKey = 'overview' | 'focus' | 'exams' | 'coach';

interface DeletedToast {
  session: StudySession;
  timerId: number;
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function App() {
  const [user, setUser] = useState<AuthSession | null>(() => getCurrentUser());
  const todayISO = getTodayLocalISO();
  const [appState, setAppState] = useState<AppState>(() => loadAppState(todayISO));
  const [syncStatus, setSyncStatus] = useState<'checking' | 'synced' | 'unconfigured' | 'offline'>('checking');
  const remoteLoadedRef = useRef(false);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');

  // Filter shared across Chart -> History click
  const [historySubjectFilter, setHistorySubjectFilter] = useState<string>('all');
  const historyRef = useRef<HTMLDivElement | null>(null);

  // Add / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [modalPrefill, setModalPrefill] = useState<
    Partial<{ date: string; subject: string; topic: string; minutes: number; confidence: ConfidenceLevel }>
  >();

  // Confirm reset / clear bar
  const [confirmMode, setConfirmMode] = useState<'sample' | 'clear' | null>(null);

  // Undo toast on delete
  const [deletedToast, setDeletedToast] = useState<DeletedToast | null>(null);

  // Live Focus Timer State (persists across tabs)
  const [timer, setTimer] = useState<TimerState>({
    mode: 'countdown',
    targetMinutes: 25,
    running: false,
    elapsedSeconds: 0,
    subject: 'Science',
    topic: '',
    ambient: 'off',
    completedReadyToLog: false,
  });

  // Initial load from MongoDB when logged in
  useEffect(() => {
    if (!user) return;
    let active = true;
    setSyncStatus('checking');
    fetchMongoState(user.authHash, todayISO).then((res) => {
      if (!active) return;
      setSyncStatus(res.status);
      if (res.state) {
        setAppState(res.state);
        saveAppState(res.state);
      }
      remoteLoadedRef.current = true;
    });
    return () => {
      active = false;
    };
  }, [user, todayISO]);

  // Persist app state locally + sync to MongoDB (debounced)
  useEffect(() => {
    saveAppState(appState);
    if (!user || !remoteLoadedRef.current) return;
    const t = window.setTimeout(() => {
      saveMongoState(user.authHash, appState).then((status) => {
        setSyncStatus(status);
      });
    }, 500);
    return () => window.clearTimeout(t);
  }, [appState, user]);

  // Apply theme attribute to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', appState.settings.theme);
  }, [appState.settings.theme]);

  // Accurate wall-clock tick for focus timer
  useEffect(() => {
    if (!timer.running) return;
    let lastTick = Date.now();
    const interval = window.setInterval(() => {
      const now = Date.now();
      const deltaSec = Math.max(1, Math.floor((now - lastTick) / 1000));
      lastTick = now;
      setTimer((prev) => {
        if (!prev.running) return prev;
        const nextElapsed = prev.elapsedSeconds + deltaSec;
        if (prev.mode === 'countdown' && nextElapsed >= prev.targetMinutes * 60) {
          soundEngine.stopAmbient();
          soundEngine.playCompletionChime();
          return {
            ...prev,
            running: false,
            elapsedSeconds: prev.targetMinutes * 60,
            completedReadyToLog: true,
          };
        }
        return {
          ...prev,
          elapsedSeconds: nextElapsed,
        };
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [timer.running]);

  const sortedSessions = useMemo(
    () => sortSessionsNewestFirst(appState.sessions),
    [appState.sessions]
  );

  const analytics = useMemo(
    () => computeDashboardAnalytics(sortedSessions, appState.exams, appState.settings, todayISO),
    [sortedSessions, appState.exams, appState.settings, todayISO]
  );

  const existingSubjects = useMemo(
    () => analytics.subjectStats.map((s) => s.subject),
    [analytics.subjectStats]
  );

  // CRUD Handlers
  const handleAddSession = (
    data: {
      date: string;
      subject: string;
      topic?: string;
      minutes: number;
      confidence: ConfidenceLevel;
    },
    source: 'manual' | 'timer' = 'manual'
  ) => {
    const now = Date.now();
    const newSession: StudySession = {
      id: makeId('sess'),
      date: data.date,
      subject: data.subject,
      topic: data.topic,
      minutes: data.minutes,
      confidence: data.confidence,
      source,
      createdAt: now,
      updatedAt: now,
    };
    setAppState((prev) => ({
      ...prev,
      sessions: [newSession, ...prev.sessions],
    }));
  };

  const handleUpdateSession = (data: {
    date: string;
    subject: string;
    topic?: string;
    minutes: number;
    confidence: ConfidenceLevel;
  }) => {
    if (!editingSession) return;
    setAppState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === editingSession.id
          ? {
              ...s,
              date: data.date,
              subject: data.subject,
              topic: data.topic,
              minutes: data.minutes,
              confidence: data.confidence,
              updatedAt: Date.now(),
            }
          : s
      ),
    }));
    setEditingSession(null);
  };

  const handleDeleteSession = (session: StudySession) => {
    if (deletedToast) {
      window.clearTimeout(deletedToast.timerId);
    }
    setAppState((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== session.id),
    }));
    const timerId = window.setTimeout(() => {
      setDeletedToast(null);
    }, 5500);
    setDeletedToast({ session, timerId });
  };

  const handleUndoDelete = () => {
    if (!deletedToast) return;
    window.clearTimeout(deletedToast.timerId);
    const restored = deletedToast.session;
    setDeletedToast(null);
    setAppState((prev) => ({
      ...prev,
      sessions: [restored, ...prev.sessions],
    }));
  };

  const handleUpdateGoal = (newHours: number) => {
    setAppState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        weeklyGoalHours: newHours,
      },
    }));
  };

  const toggleTheme = () => {
    setAppState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'light' ? 'dark' : 'light',
      },
    }));
  };

  const handleAddExam = (data: {
    title: string;
    subject: string;
    date: string;
    targetConfidence: ConfidenceLevel;
  }) => {
    const newExam: ExamEntry = {
      id: makeId('exam'),
      title: data.title,
      subject: data.subject,
      date: data.date,
      targetConfidence: data.targetConfidence,
      createdAt: Date.now(),
    };
    setAppState((prev) => ({
      ...prev,
      exams: [...prev.exams, newExam],
    }));
  };

  const handleDeleteExam = (id: string) => {
    setAppState((prev) => ({
      ...prev,
      exams: prev.exams.filter((e) => e.id !== id),
    }));
  };

  const launchFocusSprint = (subject: string, minutes: number = 25) => {
    soundEngine.stopAmbient();
    setTimer((prev) => ({
      ...prev,
      mode: 'countdown',
      targetMinutes: minutes,
      running: false,
      elapsedSeconds: 0,
      subject,
      completedReadyToLog: false,
    }));
    setActiveTab('focus');
  };

  const handleAlertAction = (alert: SmartAlert) => {
    if (alert.actionType === 'focus') {
      launchFocusSprint(alert.subject || analytics.weakestSubject?.subject || 'Science', 25);
    } else if (alert.actionType === 'log') {
      setEditingSession(null);
      setModalPrefill(alert.subject ? { subject: alert.subject, date: todayISO } : { date: todayISO });
      setModalOpen(true);
    } else if (alert.actionType === 'coach') {
      setActiveTab('coach');
    }
  };

  const handleFilterFromChart = (subject: string) => {
    setHistorySubjectFilter(subject);
    if (activeTab !== 'overview') {
      setActiveTab('overview');
    }
    setTimeout(() => {
      historyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  // Next upcoming exam pill for header/overview
  const nextExam = useMemo(() => {
    return appState.exams
      .map((e) => ({ exam: e, daysLeft: diffDaysLocal(todayISO, e.date) }))
      .filter((x) => x.daysLeft >= 0)
      .sort((a, b) => a.daysLeft - b.daysLeft)[0];
  }, [appState.exams, todayISO]);

  // Mini floating timer readout
  const timerRemainingSec =
    timer.mode === 'countdown'
      ? Math.max(0, timer.targetMinutes * 60 - timer.elapsedSeconds)
      : timer.elapsedSeconds;
  const miniTimerClock = `${String(Math.floor(timerRemainingSec / 60)).padStart(2, '0')}:${String(
    timerRemainingSec % 60
  ).padStart(2, '0')}`;

  const navItems: { id: TabKey; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Dashboard & Log', shortLabel: 'Dashboard', icon: LayoutDashboard },
    { id: 'focus', label: 'Focus Studio', shortLabel: 'Focus', icon: Timer },
    { id: 'exams', label: 'Exams & Streaks', shortLabel: 'Exams', icon: CalendarClock },
    { id: 'coach', label: 'AI Study Coach', shortLabel: 'Coach', icon: Bot },
  ];

  if (!user) {
    return <AuthGate onAuthenticated={setUser} />;
  }

  return (
    <div className="studio-backdrop min-h-screen pb-24 md:pb-12">
      {/* Top Studio Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <div className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#12151c] text-white shadow-sm">
              <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden="true">
                <path
                  d="M5 22L12 10L18 17L26 7"
                  stroke="#FF5A36"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <circle cx="26" cy="7" r="2.6" fill="#14B8A6" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="whitespace-nowrap text-base font-extrabold tracking-tight sm:text-lg">
                  {user.name}&apos;s StudySprint
                </span>
                <span className="hidden whitespace-nowrap rounded-full bg-[var(--accent-teal-soft)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-teal)] xl:inline-block">
                  Personal
                </span>
              </div>
              <p className="hidden whitespace-nowrap text-[11px] text-[var(--text-muted)] xl:block">
                {syncStatus === 'synced'
                  ? 'Synced with MongoDB · auto-saved'
                  : syncStatus === 'unconfigured'
                    ? 'Local cache active · add MONGODB_URI for cloud sync'
                    : 'Auto-saved locally in browser'}
              </p>
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav
            aria-label="Primary sections"
            className="hidden shrink-0 items-center gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 lg:flex"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  data-testid={`nav-tab-${item.id}`}
                  className={`focus-ring inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Header Utility Controls */}
          <div className="flex shrink-0 items-center gap-2">
            {(timer.running || timer.elapsedSeconds > 0) && activeTab !== 'focus' && (
              <button
                type="button"
                onClick={() => setActiveTab('focus')}
                className="focus-ring font-mono-num hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--accent-vermilion)]/30 bg-[var(--accent-vermilion-soft)] px-2.5 py-1.5 text-xs font-bold text-[var(--accent-vermilion)] sm:inline-flex"
              >
                <span className="animate-pulse-dot h-2 w-2 rounded-full bg-[var(--accent-vermilion)]" />
                {miniTimerClock} · {timer.subject}
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${appState.settings.theme === 'light' ? 'dark' : 'light'} theme`}
              data-testid="theme-toggle-btn"
              className="focus-ring inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)]"
            >
              {appState.settings.theme === 'light' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                logoutUser();
                setUser(null);
              }}
              aria-label="Sign out"
              title="Sign out"
              className="focus-ring inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)]"
            >
              <LogOut className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingSession(null);
                setModalPrefill({ date: todayISO });
                setModalOpen(true);
              }}
              data-testid="header-log-btn"
              className="focus-ring inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--accent-vermilion)] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-95 sm:px-4"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Log Session</span>
            </button>
          </div>
        </div>

        {/* Tablet/Mobile secondary top pill nav */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-[var(--border-subtle)] px-4 py-2 lg:hidden">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.shortLabel}
              </button>
            );
          })}
        </div>
      </header>

      {/* Sample / Clear Data Strip */}
      {confirmMode && (
        <div className="mx-auto mt-3 max-w-7xl px-4 sm:px-6">
          <div className="studio-card flex flex-wrap items-center justify-between gap-3 border-[var(--accent-amber)]/40 bg-[var(--accent-amber-soft)] px-4 py-3">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Workspace Data Controls: Load fictional sample study sessions (to test alerts & charts) or clear everything to start blank.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="load-sample-btn"
                onClick={() => {
                  const sample = createSampleState(todayISO);
                  sample.settings.theme = appState.settings.theme;
                  setAppState(sample);
                  setConfirmMode(null);
                }}
                className="focus-ring inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-teal)] px-3 py-1.5 text-xs font-bold text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore Sample Data
              </button>
              <button
                type="button"
                data-testid="clear-all-btn"
                onClick={() => {
                  setAppState(createEmptyState(appState.settings.theme));
                  setConfirmMode(null);
                }}
                className="focus-ring inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-rose)] px-3 py-1.5 text-xs font-bold text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All Logs
              </button>
              <button
                type="button"
                onClick={() => setConfirmMode(null)}
                className="focus-ring rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-5 px-4 pt-5 sm:px-6">
        {activeTab === 'overview' && (
          <>
            {/* Hero Intro + Quick Bonus Jump Strip */}
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
              <div>
                <h1 className="font-serif-display text-3xl leading-tight tracking-tight sm:text-4xl">
                  Turn daily study logs into <span className="italic text-[var(--accent-vermilion)]">clarity & mastery</span>.
                </h1>
                <p className="mt-1 text-xs text-[var(--text-muted)] sm:text-sm">
                  Log sessions in seconds · spot neglected subjects · hit your weekly study goal
                </p>
              </div>

              {/* Compact Bonus Discovery Pills */}
              <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('focus')}
                  className="focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-xs transition hover:bg-[var(--bg-hover)]"
                >
                  <Timer className="h-3.5 w-3.5 text-[var(--accent-vermilion)]" />
                  Focus Timer
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('exams')}
                  className="focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-xs transition hover:bg-[var(--bg-hover)]"
                >
                  <CalendarClock className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
                  {nextExam
                    ? `${nextExam.exam.subject} Exam in ${nextExam.daysLeft}d`
                    : 'Exam Countdown'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('coach')}
                  className="focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-xs transition hover:bg-[var(--bg-hover)]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent-teal)]" />
                  AI Study Coach
                </button>
              </div>
            </div>

            {/* 1. Weekly Goal & Key KPIs (F5) */}
            <WeeklyGoalBanner
              analytics={analytics}
              weeklyGoalHours={appState.settings.weeklyGoalHours}
              onUpdateGoal={handleUpdateGoal}
              onQuickRevise={(subj) => launchFocusSprint(subj, 25)}
            />

            {/* 2. Smart Alerts & Action Radar (F6) */}
            <SmartAlertsPanel alerts={analytics.alerts} onAction={handleAlertAction} />

            {/* 3. Quick Log Form (F1) + Interactive Charts (F5) */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              <div className="studio-card p-5 sm:p-6 xl:col-span-4" data-testid="inline-log-card">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold tracking-tight">Quick Log Session</h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      Instant validation · updates all metrics live
                    </p>
                  </div>
                </div>
                <SessionForm
                  todayISO={todayISO}
                  existingSubjects={existingSubjects}
                  onSubmit={(data) => handleAddSession(data, 'manual')}
                />
              </div>

              <div className="xl:col-span-8">
                <ChartsSection
                  analytics={analytics}
                  onFilterBySubject={handleFilterFromChart}
                />
              </div>
            </div>

            {/* 4. Saved History with Filter/Search + Edit/Delete (F2, F3, F4) */}
            <div ref={historyRef}>
              <SessionHistory
                sessions={sortedSessions}
                todayISO={todayISO}
                subjectFilter={historySubjectFilter}
                onSubjectFilterChange={setHistorySubjectFilter}
                onEdit={(sess) => {
                  setEditingSession(sess);
                  setModalPrefill(undefined);
                  setModalOpen(true);
                }}
                onDelete={handleDeleteSession}
                onAddNew={() => {
                  setEditingSession(null);
                  setModalPrefill({ date: todayISO });
                  setModalOpen(true);
                }}
              />
            </div>
          </>
        )}

        {activeTab === 'focus' && (
          <FocusTimerStudio
            timer={timer}
            existingSubjects={existingSubjects}
            onChangeTimer={setTimer}
            onLogCompletedSession={(data) => {
              handleAddSession(
                {
                  date: todayISO,
                  subject: data.subject,
                  topic: data.topic,
                  minutes: data.minutes,
                  confidence: data.confidence,
                },
                'timer'
              );
              setActiveTab('overview');
            }}
          />
        )}

        {activeTab === 'exams' && (
          <ExamsAndStreaks
            analytics={analytics}
            exams={appState.exams}
            onAddExam={handleAddExam}
            onDeleteExam={handleDeleteExam}
            onStartExamPrep={(subj) => launchFocusSprint(subj, 30)}
          />
        )}

        {activeTab === 'coach' && (
          <AiStudyCoach
            analytics={analytics}
            exams={appState.exams}
            onStartRecommendedSprint={(subj, mins) => launchFocusSprint(subj, mins)}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-2 py-1.5 backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 items-center gap-1">
          {navItems.slice(0, 2).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-bold ${
                  active ? 'text-[var(--accent-vermilion)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="mt-0.5">{item.shortLabel}</span>
              </button>
            );
          })}

          {/* Centered Quick Add FAB */}
          <button
            type="button"
            onClick={() => {
              setEditingSession(null);
              setModalPrefill({ date: todayISO });
              setModalOpen(true);
            }}
            aria-label="Log study session"
            className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-vermilion)] text-white shadow-md"
          >
            <Plus className="h-5 w-5" />
          </button>

          {navItems.slice(2).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-bold ${
                  active ? 'text-[var(--accent-vermilion)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="mt-0.5">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Undo Delete Toast */}
      {deletedToast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="undo-delete-toast"
          className="fixed right-4 bottom-20 z-50 flex items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--text-primary)] px-4 py-3 text-xs font-semibold text-[var(--bg-surface)] shadow-xl md:bottom-6"
        >
          <span>
            Removed {deletedToast.session.subject} ({deletedToast.session.minutes}m)
          </span>
          <button
            type="button"
            onClick={handleUndoDelete}
            data-testid="undo-delete-btn"
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-vermilion)] px-2.5 py-1 text-xs font-bold text-white"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </button>
        </div>
      )}

      {/* Add / Edit Session Modal */}
      <SessionModal
        open={modalOpen}
        todayISO={todayISO}
        existingSubjects={existingSubjects}
        editingSession={editingSession}
        prefill={modalPrefill}
        onClose={() => {
          setModalOpen(false);
          setEditingSession(null);
        }}
        onSubmit={(data) => {
          if (editingSession) {
            handleUpdateSession(data);
          } else {
            handleAddSession(data, 'manual');
          }
        }}
      />
    </div>
  );
}

export default App;
