import { getSession, setSession } from './session';
import type { AuthTokenResponse, HTTPValidationError } from '../types/api';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: HTTPValidationError | unknown,
  ) {
    super(`API request failed with status ${status}`);
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH';
  body?: unknown;
  query?: Record<string, string | boolean | undefined>;
  signal?: AbortSignal;
}

const PUBLIC_AUTH = [
  '/api/v1/auth/signup',
  '/api/v1/auth/login',
  '/api/v1/auth/refresh',
  '/api/v1/auth/check-username',
  '/api/v1/auth/logout',
];

const isPublicAuth = (path: string) => PUBLIC_AUTH.some((prefix) => path.startsWith(prefix));

let refreshing: Promise<string | null> | null = null;

/** Exchanges the stored refresh token for a new access token. Single-flight. */
export function refreshSession(): Promise<string | null> {
  if (refreshing) return refreshing;
  const current = getSession();
  if (!current?.refreshToken) return Promise.resolve(null);

  refreshing = (async () => {
    try {
      const response = await fetch(`${BASE_URL}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: current.refreshToken }),
      });
      if (!response.ok) {
        if (response.status === 401) setSession(null);
        return null;
      }
      const data = (await response.json()) as AuthTokenResponse;
      setSession({
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        profile: current.profile ? { ...current.profile, ...data.user } : data.user,
      });
      return data.access_token;
    } catch {
      return null;
    } finally {
      refreshing = null;
    }
  })();

  return refreshing;
}

export async function request<T>(path: string, { method = 'GET', body, query, signal }: RequestOptions = {}): Promise<T> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) params.set(key, String(value));
  }
  const search = params.size ? `?${params}` : '';

  const send = (token: string | undefined) => {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    return fetch(`${BASE_URL}${path}${search}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  };

  let response = await send(getSession()?.accessToken);

  // An expired access token is retried once with a freshly refreshed one.
  if (response.status === 401 && !isPublicAuth(path)) {
    const token = await refreshSession();
    if (token) response = await send(token);
  }

  if (!response.ok) throw new ApiError(response.status, await response.json().catch(() => null));
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
