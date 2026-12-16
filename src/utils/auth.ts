export interface LocalUser {
  name: string;
  email: string;
  passwordHash: string;
  createdAt: number;
}

const USERS_KEY = 'studysprint_personal_users_v1';
const SESSION_KEY = 'studysprint_personal_session_v1';

function simpleHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function loadUsers(): LocalUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? (JSON.parse(raw) as LocalUser[]) : [];
  } catch {
    return [];
  }
}

function saveUsers(users: LocalUser[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getCurrentUser(): { name: string; email: string } | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as { name: string; email: string }) : null;
  } catch {
    return null;
  }
}

export function registerUser(
  name: string,
  email: string,
  password: string
): { ok: boolean; error?: string; user?: { name: string; email: string } } {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  if (cleanName.length < 2) return { ok: false, error: 'Name must be at least 2 characters.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Enter a valid email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }

  const users = loadUsers();
  if (users.some((u) => u.email === cleanEmail)) {
    return { ok: false, error: 'An account with this email already exists.' };
  }

  const newUser: LocalUser = {
    name: cleanName,
    email: cleanEmail,
    passwordHash: simpleHash(password),
    createdAt: Date.now(),
  };
  saveUsers([...users, newUser]);

  const session = { name: cleanName, email: cleanEmail };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return { ok: true, user: session };
}

export function loginUser(
  email: string,
  password: string
): { ok: boolean; error?: string; user?: { name: string; email: string } } {
  const cleanEmail = email.trim().toLowerCase();
  const users = loadUsers();
  const found = users.find((u) => u.email === cleanEmail);
  if (!found || found.passwordHash !== simpleHash(password)) {
    return { ok: false, error: 'Invalid email or password.' };
  }
  const session = { name: found.name, email: found.email };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return { ok: true, user: session };
}

export function logoutUser(): void {
  localStorage.removeItem(SESSION_KEY);
}
