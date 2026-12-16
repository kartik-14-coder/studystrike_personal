import React, { useState } from 'react';
import { Lock, Sparkles, User } from 'lucide-react';
import { loginUser } from '../utils/auth';

interface AuthGateProps {
  onAuthenticated: (user: { name: string; email: string }) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onAuthenticated }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = loginUser(username, password);
    if (!res.ok || !res.user) {
      setError(res.error ?? 'Could not sign in.');
      return;
    }
    onAuthenticated(res.user);
  };

  return (
    <div className="studio-backdrop flex min-h-screen items-center justify-center p-4">
      <div className="studio-card w-full max-w-md p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#12151c] text-white shadow-sm">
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
            <h1 className="text-lg font-extrabold tracking-tight">StudySprint Personal</h1>
            <p className="text-xs text-[var(--text-muted)]">Private study workspace</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3.5" noValidate>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Username
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                className="focus-ring w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2.5 pr-3 pl-9 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="focus-ring w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2.5 pr-3 pl-9 text-sm"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-[var(--accent-rose-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-rose)]" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="focus-ring inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-vermilion)] py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95"
          >
            <Sparkles className="h-4 w-4" />
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
};
