const SESSION_KEY = 'studysprint_personal_session_v1';

const VALID_USERNAME = 'kartik';
const VALID_PASSWORD_HASH = '87252b6d'; // FNV-1a hash of 'Kartikpatel'

export interface AuthSession {
  name: string;
  email: string;
  authHash: string;
}

function simpleHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

export function getCurrentUser(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (!parsed.name || !parsed.email) return null;
    return {
      name: parsed.name,
      email: parsed.email,
      authHash: parsed.authHash || VALID_PASSWORD_HASH,
    };
  } catch {
    return null;
  }
}

export function loginUser(
  username: string,
  password: string
): { ok: boolean; error?: string; user?: AuthSession } {
  const cleanUser = username.trim().toLowerCase();
  const hash = simpleHash(password);
  if (cleanUser !== VALID_USERNAME || hash !== VALID_PASSWORD_HASH) {
    return { ok: false, error: 'Invalid username or password.' };
  }
  const session: AuthSession = { name: 'Kartik', email: 'kartik', authHash: hash };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return { ok: true, user: session };
}

export function logoutUser(): void {
  localStorage.removeItem(SESSION_KEY);
}
