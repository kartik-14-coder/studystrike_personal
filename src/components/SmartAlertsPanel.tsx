import React from 'react';
import {
  AlertCircle,
  BellRing,
  CheckCircle2,
  Play,
  Plus,
  Sparkles,
  Timer,
} from 'lucide-react';
import { SmartAlert } from '../types/study';

interface SmartAlertsPanelProps {
  alerts: SmartAlert[];
  onAction: (alert: SmartAlert) => void;
}

export const SmartAlertsPanel: React.FC<SmartAlertsPanelProps> = ({ alerts, onAction }) => {
  const stylesBySeverity = {
    critical: {
      border: 'border-rose-500/30',
      bg: 'bg-[var(--accent-rose-soft)]',
      badge: 'text-[var(--accent-rose)]',
      icon: AlertCircle,
    },
    warning: {
      border: 'border-amber-500/30',
      bg: 'bg-[var(--accent-amber-soft)]',
      badge: 'text-[var(--accent-amber)]',
      icon: BellRing,
    },
    info: {
      border: 'border-indigo-500/25',
      bg: 'bg-[var(--bg-subtle)]',
      badge: 'text-[var(--accent-indigo)]',
      icon: Sparkles,
    },
    success: {
      border: 'border-teal-500/30',
      bg: 'bg-[var(--accent-teal-soft)]',
      badge: 'text-[var(--accent-teal)]',
      icon: CheckCircle2,
    },
  };

  return (
    <section aria-label="Smart Study Alerts" className="studio-card p-5 sm:p-6" data-testid="smart-alerts-panel">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-vermilion-soft)] text-[var(--accent-vermilion)]">
            <BellRing className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold tracking-tight">Smart Alerts & Action Radar</h2>
          </div>
        </div>
        <span className="text-xs font-medium text-[var(--text-muted)]">
          Live date & goal intelligence · updates instantaneously
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {alerts.map((alert) => {
          const style = stylesBySeverity[alert.severity];
          const Icon = style.icon;
          return (
            <article
              key={alert.id}
              data-testid={`alert-item-${alert.category}`}
              className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition ${style.border} ${style.bg}`}
            >
              <div className="flex items-start gap-3">
                <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${style.badge}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-[11px] font-bold uppercase tracking-wider ${style.badge}`}>
                      {alert.title}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-bold leading-snug text-[var(--text-primary)]">
                    {alert.message}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {alert.detail}
                  </p>
                </div>
              </div>

              {alert.actionLabel && alert.actionType && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onAction(alert)}
                    className="focus-ring inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-xs transition hover:bg-[var(--bg-hover)]"
                  >
                    {alert.actionType === 'focus' && <Timer className="h-3.5 w-3.5 text-[var(--accent-vermilion)]" />}
                    {alert.actionType === 'log' && <Plus className="h-3.5 w-3.5 text-[var(--accent-teal)]" />}
                    {alert.actionType === 'coach' && <Play className="h-3.5 w-3.5 text-[var(--accent-indigo)]" />}
                    {alert.actionLabel}
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
