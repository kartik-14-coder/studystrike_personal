import React, { useState } from 'react';
import {
  CheckCircle2,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Timer as TimerIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ConfidenceLevel } from '../types/study';
import { PRESET_SUBJECTS } from '../utils/sampleData';
import { soundEngine } from '../utils/soundEngine';

export interface TimerState {
  mode: 'countdown' | 'stopwatch';
  targetMinutes: number;
  running: boolean;
  elapsedSeconds: number;
  subject: string;
  topic: string;
  ambient: 'off' | 'brown' | 'rain';
  completedReadyToLog: boolean;
}

interface FocusTimerStudioProps {
  timer: TimerState;
  existingSubjects: string[];
  onChangeTimer: React.Dispatch<React.SetStateAction<TimerState>>;
  onLogCompletedSession: (data: {
    subject: string;
    topic?: string;
    minutes: number;
    confidence: ConfidenceLevel;
  }) => void;
}

const PRESET_DURATIONS = [
  { label: '1m Quick Demo', mins: 1 },
  { label: '15m Sprint', mins: 15 },
  { label: '25m Pomodoro', mins: 25 },
  { label: '45m Deep', mins: 45 },
];

export const FocusTimerStudio: React.FC<FocusTimerStudioProps> = ({
  timer,
  existingSubjects,
  onChangeTimer,
  onLogCompletedSession,
}) => {
  const [confidencePick, setConfidencePick] = useState<ConfidenceLevel>(4);
  const [customMins, setCustomMins] = useState(String(timer.targetMinutes));
  const [showLogPrompt, setShowLogPrompt] = useState(false);

  const subjectOptions = Array.from(new Set([...existingSubjects, ...PRESET_SUBJECTS]));

  const totalTargetSeconds = timer.targetMinutes * 60;
  const displaySeconds =
    timer.mode === 'countdown'
      ? Math.max(0, totalTargetSeconds - timer.elapsedSeconds)
      : timer.elapsedSeconds;

  const mins = Math.floor(displaySeconds / 60);
  const secs = displaySeconds % 60;
  const formattedClock = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const progressRatio =
    timer.mode === 'countdown' && totalTargetSeconds > 0
      ? Math.min(1, timer.elapsedSeconds / totalTargetSeconds)
      : Math.min(1, (timer.elapsedSeconds % 3600) / 3600);

  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - progressRatio * circumference;

  const togglePlay = () => {
    onChangeTimer((prev) => {
      const nextRunning = !prev.running;
      if (nextRunning && prev.ambient !== 'off') {
        soundEngine.startAmbient(prev.ambient);
      } else if (!nextRunning) {
        soundEngine.stopAmbient();
      }
      return {
        ...prev,
        running: nextRunning,
        completedReadyToLog: false,
      };
    });
  };

  const handleReset = () => {
    soundEngine.stopAmbient();
    setShowLogPrompt(false);
    onChangeTimer((prev) => ({
      ...prev,
      running: false,
      elapsedSeconds: 0,
      completedReadyToLog: false,
    }));
  };

  const handleSelectPreset = (m: number) => {
    soundEngine.stopAmbient();
    setCustomMins(String(m));
    setShowLogPrompt(false);
    onChangeTimer((prev) => ({
      ...prev,
      mode: 'countdown',
      targetMinutes: m,
      running: false,
      elapsedSeconds: 0,
      completedReadyToLog: false,
    }));
  };

  const handleAmbientChange = (mode: 'off' | 'brown' | 'rain') => {
    if (mode === 'off') {
      soundEngine.stopAmbient();
    } else if (timer.running) {
      soundEngine.startAmbient(mode);
    }
    onChangeTimer((prev) => ({ ...prev, ambient: mode }));
  };

  const elapsedMinutesLogged = Math.max(1, Math.round(timer.elapsedSeconds / 60));

  const handleConfirmSave = () => {
    const cleanSubject = timer.subject.trim() || 'Maths';
    onLogCompletedSession({
      subject: cleanSubject,
      topic: timer.topic.trim() || undefined,
      minutes: elapsedMinutesLogged,
      confidence: confidencePick,
    });
    soundEngine.stopAmbient();
    setShowLogPrompt(false);
    onChangeTimer((prev) => ({
      ...prev,
      running: false,
      elapsedSeconds: 0,
      completedReadyToLog: false,
    }));
  };

  const canLogNow = timer.elapsedSeconds >= 30 || timer.completedReadyToLog;

  return (
    <section aria-label="Focus Timer Studio" className="grid grid-cols-1 gap-4 lg:grid-cols-12" data-testid="focus-timer-studio">
      {/* Left: Main Clock & Controls (7 cols) */}
      <div className="studio-card flex flex-col items-center justify-between p-6 text-center lg:col-span-7">
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-vermilion-soft)] text-[var(--accent-vermilion)]">
              <TimerIcon className="h-4 w-4" />
            </span>
            <div className="text-left">
              <h2 className="text-base font-bold tracking-tight">Deep Work Focus Studio</h2>
              <p className="text-xs text-[var(--text-muted)]">Timer logs straight into your study history</p>
            </div>
          </div>

          {/* Countdown vs Stopwatch Toggle */}
          <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() =>
                onChangeTimer((prev) => ({
                  ...prev,
                  mode: 'countdown',
                  running: false,
                  elapsedSeconds: 0,
                  completedReadyToLog: false,
                }))
              }
              className={`focus-ring rounded-lg px-2.5 py-1 transition ${
                timer.mode === 'countdown'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Timer
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeTimer((prev) => ({
                  ...prev,
                  mode: 'stopwatch',
                  running: false,
                  elapsedSeconds: 0,
                  completedReadyToLog: false,
                }))
              }
              className={`focus-ring rounded-lg px-2.5 py-1 transition ${
                timer.mode === 'stopwatch'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Stopwatch
            </button>
          </div>
        </div>

        {/* Preset Duration Chips */}
        {timer.mode === 'countdown' && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
            {PRESET_DURATIONS.map((p) => (
              <button
                key={p.mins}
                type="button"
                onClick={() => handleSelectPreset(p.mins)}
                className={`focus-ring rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  timer.targetMinutes === p.mins
                    ? 'border-[var(--accent-vermilion)] bg-[var(--accent-vermilion)] text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {p.label}
              </button>
            ))}
            <div className="flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5">
              <input
                type="number"
                min={1}
                max={180}
                value={customMins}
                onChange={(e) => {
                  setCustomMins(e.target.value);
                  const n = Number(e.target.value);
                  if (Number.isFinite(n) && n >= 1 && n <= 180) {
                    onChangeTimer((prev) => ({
                      ...prev,
                      mode: 'countdown',
                      targetMinutes: Math.round(n),
                      running: false,
                      elapsedSeconds: 0,
                    }));
                  }
                }}
                aria-label="Custom timer minutes"
                className="font-mono-num w-11 bg-transparent text-center text-xs font-bold text-[var(--text-primary)] focus:outline-none"
              />
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">min</span>
            </div>
          </div>
        )}

        {/* Radial Clock */}
        <div className="relative my-6 flex h-52 w-52 items-center justify-center">
          <svg className="h-52 w-52 -rotate-90" viewBox="0 0 200 200" aria-hidden="true">
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke="var(--bg-subtle)"
              strokeWidth="12"
            />
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke={timer.completedReadyToLog ? 'var(--accent-teal)' : 'var(--accent-vermilion)'}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 300ms linear' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[11px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
              {timer.subject || 'Focus'}
            </span>
            <span className="font-mono-num mt-1 text-4xl font-extrabold tracking-tight" data-testid="timer-clock">
              {formattedClock}
            </span>
            <span className="mt-1 text-xs font-medium text-[var(--text-secondary)]">
              {timer.completedReadyToLog
                ? 'Sprint Complete!'
                : timer.running
                  ? 'In deep focus…'
                  : timer.elapsedSeconds > 0
                    ? 'Paused'
                    : 'Ready to start'}
            </span>
          </div>
        </div>

        {/* Transport Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={togglePlay}
            data-testid="timer-toggle-btn"
            className="focus-ring inline-flex items-center gap-2 rounded-2xl bg-[var(--accent-vermilion)] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:opacity-95"
          >
            {timer.running ? (
              <>
                <Pause className="h-4 w-4" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                {timer.elapsedSeconds > 0 ? 'Resume' : 'Start Focus'}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset focus timer"
            className="focus-ring inline-flex items-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 text-sm font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)]"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>

          {canLogNow && (
            <button
              type="button"
              onClick={() => {
                onChangeTimer((prev) => ({ ...prev, running: false }));
                soundEngine.stopAmbient();
                setShowLogPrompt(true);
              }}
              data-testid="finish-log-timer-btn"
              className="focus-ring inline-flex items-center gap-1.5 rounded-2xl bg-[var(--accent-teal)] px-5 py-3 text-sm font-bold text-white transition hover:opacity-95"
            >
              <CheckCircle2 className="h-4 w-4" />
              Log {elapsedMinutesLogged}m Session
            </button>
          )}
        </div>
      </div>

      {/* Right: Subject Assignment, Soundscape & Completion Check-In (5 cols) */}
      <div className="flex flex-col gap-4 lg:col-span-5">
        <div className="studio-card space-y-4 p-5">
          <h3 className="text-sm font-bold tracking-tight">Sprint Configuration</h3>

          <div>
            <label htmlFor="timer-subject" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Studying Subject
            </label>
            <select
              id="timer-subject"
              value={timer.subject}
              onChange={(e) => onChangeTimer((prev) => ({ ...prev, subject: e.target.value }))}
              className="focus-ring w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2.5 text-sm font-semibold text-[var(--text-primary)]"
            >
              {subjectOptions.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="timer-topic" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Session Goal / Topic
            </label>
            <input
              id="timer-topic"
              type="text"
              placeholder="e.g., Practice 15 problems on Thermodynamics"
              value={timer.topic}
              onChange={(e) => onChangeTimer((prev) => ({ ...prev, topic: e.target.value }))}
              className="focus-ring w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          {/* Ambient Soundscape */}
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              <Headphones className="h-3.5 w-3.5 text-[var(--accent-teal)]" />
              Ambient Soundscape (Web Audio)
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'off', label: 'Silent', icon: VolumeX },
                { id: 'brown', label: 'Brown Noise', icon: Volume2 },
                { id: 'rain', label: 'Warm Rain', icon: Volume2 },
              ].map((s) => {
                const Icon = s.icon;
                const active = timer.ambient === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleAmbientChange(s.id as 'off' | 'brown' | 'rain')}
                    className={`focus-ring flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition ${
                      active
                        ? 'border-[var(--accent-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Completion Confidence Check-in Card */}
        {(showLogPrompt || timer.completedReadyToLog) && (
          <div className="studio-card border-2 border-[var(--accent-teal)] p-5" data-testid="timer-log-checkin">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--accent-teal)]">
              <Sparkles className="h-4 w-4" />
              Save {elapsedMinutesLogged}m of {timer.subject} to History
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              How confident do you feel after this sprint?
            </p>
            <div className="mt-3 grid grid-cols-5 gap-1.5">
              {([1, 2, 3, 4, 5] as ConfidenceLevel[]).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setConfidencePick(val)}
                  className={`focus-ring font-mono-num rounded-xl border py-2 text-sm font-extrabold transition ${
                    confidencePick === val
                      ? 'border-transparent bg-[var(--accent-teal)] text-white'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                  }`}
                >
                  {val}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleConfirmSave}
              data-testid="confirm-timer-log-btn"
              className="focus-ring mt-3 w-full rounded-xl bg-[var(--accent-teal)] py-2.5 text-sm font-bold text-white transition hover:opacity-95"
            >
              Confirm & Update Dashboard
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
