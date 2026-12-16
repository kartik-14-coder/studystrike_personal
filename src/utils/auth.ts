const SESSION_KEY = 'studysprint_personal_session_v1';

const VALID_USERNAME = 'kartik';
const VALID_PASSWORD_HASH = '4f39756d'; // FNV-1a hash of 'Kartikpatel'

function simpleHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

export function getCurrentUser(): { name: string; email: string } | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as { name: string; email: string }) : null;
  } catch {
    return null;
  }
}

export function loginUser(
  username: string,
  password: string
): { ok: boolean; error?: string; user?: { name: string; email: string } } {
  const cleanUser = username.trim().toLowerCase();
  if (cleanUser !== VALID_USERNAME || simpleHash(password) !== VALID_PASSWORD_HASH) {
    return { ok: false, error: 'Invalid username or password.' };
  }
  const session = { name: 'Kartik', email: 'kartik' };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return { ok: true, user: session };
}

export function logoutUser(): void {
  localStorage.removeItem(SESSION_KEY);
}
