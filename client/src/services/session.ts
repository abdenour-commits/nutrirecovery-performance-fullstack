/**
 * The current auth session. Tokens come from POST /api/v1/auth/login or /signup.
 * Kept for this browser tab only; logout has no server-side effect, so the client discards them.
 */
import type { AuthUser } from '../types/api';

export interface Session {
  accessToken: string;
  refreshToken?: string;
  profile?: AuthUser;
}

const KEY = 'nrp.session';

function restore(): Session | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Session | null;
  } catch {
    return null;
  }
}

let session: Session | null = restore();
const listeners = new Set<() => void>();

export const getSession = () => session;

export function setSession(next: Session | null) {
  session = next;
  try {
    if (next) sessionStorage.setItem(KEY, JSON.stringify(next));
    else sessionStorage.removeItem(KEY);
  } catch {
    /* storage unavailable: the session lives in memory only */
  }
  listeners.forEach((listener) => listener());
}

export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
