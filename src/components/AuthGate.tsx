import React, { useState } from 'react';
import { Lock, Mail, Sparkles, User } from 'lucide-react';
import { loginUser, registerUser } from '../utils/auth';

interface AuthGateProps {
  onAuthenticated: (user: { name: string; email: string }) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('Kartik');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === 'signup') {
      const res = registerUser(name, email, password);
      if (!res.ok || !res.user) {
        setError(res.error ?? 'Could not create account.');
        return;
      }
      onAuthenticated(res.user);
    } else {
      const res = loginUser(email, password);
      if (!res.ok || !res.user) {
        setError(res.error ?? 'Could not sign in.');
        return;
      }
      onAuthenticated(res.user);
    }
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

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`rounded-lg py-2 transition ${
              mode === 'login'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            className={`rounded-lg py-2 transition ${
              mode === 'signup'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)]'
            }`}
          >
            Create User
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5" noValidate>
          {mode === 'signup' && (
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Your Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Kartik"
                  className="focus-ring w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2.5 pr-3 pl-9 text-sm"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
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
                placeholder="Minimum 6 characters"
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
            {mode === 'signup' ? 'Create Account & Enter' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
};
