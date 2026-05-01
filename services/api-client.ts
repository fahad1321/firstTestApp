// ─────────────────────────────────────────────────────────────────────────────
// API CLIENT — base HTTP layer
// To switch from local → real backend:
//   1. Set USE_MOCK = false
//   2. Set BASE_URL to your API endpoint
//   3. Set getAuthToken() to return your JWT
// ─────────────────────────────────────────────────────────────────────────────

import AsyncStorage from '@react-native-async-storage/async-storage';

// ── Config ────────────────────────────────────────────────────────────────────
export const API_CONFIG = {
  USE_MOCK:      true,                          // ← flip to false for real REST backend
  USE_FIRESTORE: true,                          // ← flip to true to use Firestore + real-time chat
  BASE_URL:      'https://api.propdeal.app/v1', // ← your REST API base URL
  TIMEOUT:       10000,                         // 10 seconds
};

// ── Standard API response wrapper ─────────────────────────────────────────────
export interface ApiResponse<T> {
  data:    T | null;
  error:   string | null;
  loading: boolean;
  status:  number;
}

export function ok<T>(data: T, status = 200): ApiResponse<T> {
  return { data, error: null, loading: false, status };
}

export function err<T>(error: string, status = 500): ApiResponse<T> {
  return { data: null, error, loading: false, status };
}

export function loading<T>(): ApiResponse<T> {
  return { data: null, error: null, loading: true, status: 0 };
}

// ── Auth token ────────────────────────────────────────────────────────────────
// ── Auth token ────────────────────────────────────────────────────────────────
// Single key used everywhere — import this instead of hardcoding 'auth_token'
export const SESSION_TOKEN_KEY = 'auth_token';

/** Persist a JWT/Firebase ID token after successful login. */
export async function setAuthToken(token: string): Promise<void> {
  await AsyncStorage.setItem(SESSION_TOKEN_KEY, token);
}

/** Remove the session token on logout. */
export async function clearAuthToken(): Promise<void> {
  await AsyncStorage.removeItem(SESSION_TOKEN_KEY);
}

async function getAuthToken(): Promise<string | null> {
  return AsyncStorage.getItem(SESSION_TOKEN_KEY);
}

// ── Base fetch wrapper ────────────────────────────────────────────────────────
export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<ApiResponse<T>> {
  try {
    const token = await getAuthToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers as Record<string, string> ?? {}),
    };

    const controller = new AbortController();
    const timeoutId  = setTimeout(() => controller.abort(), API_CONFIG.TIMEOUT);

    const res = await fetch(`${API_CONFIG.BASE_URL}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      return err<T>(body.message ?? `HTTP ${res.status}`, res.status);
    }

    const data = await res.json() as T;
    return ok<T>(data, res.status);

  } catch (e: any) {
    if (e.name === 'AbortError') return err<T>('Request timed out', 408);
    return err<T>(e.message ?? 'Network error', 0);
  }
}

// ── Convenience methods ───────────────────────────────────────────────────────
// ── In-memory GET cache (30 s TTL) ─────────────────────────────────────────────────────────────────────────────
// Avoids redundant network/AsyncStorage reads for repeated identical GET calls.
// Only GET responses are cached (safe — GET is idempotent).
// Mutations (POST/PATCH/PUT/DELETE) automatically invalidate matching cache keys.
const CACHE_TTL_MS = 30_000;
const _cache = new Map<string, { data: unknown; expiresAt: number }>();

function _cacheGet<T>(key: string): ApiResponse<T> | null {
  const entry = _cache.get(key);
  if (!entry || Date.now() > entry.expiresAt) { _cache.delete(key); return null; }
  return entry.data as ApiResponse<T>;
}

function _cacheSet(key: string, data: unknown): void {
  _cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

/** Invalidate all cache entries whose key starts with the given prefix. */
export function invalidateCache(prefix: string): void {
  for (const key of _cache.keys()) {
    if (key.startsWith(prefix)) _cache.delete(key);
  }
}

/** Clear the entire in-memory cache (call on logout). */
export function clearCache(): void { _cache.clear(); }

export const api = {
  get: <T>(url: string, useCache = false) => {
    if (useCache) {
      const hit = _cacheGet<T>(url);
      if (hit) return Promise.resolve(hit);
    }
    const result = apiFetch<T>(url, { method: 'GET' });
    if (useCache) result.then(r => { if (!r.error) _cacheSet(url, r); });
    return result;
  },
  post:   <T>(url: string, body: unknown) => { invalidateCache(url.split('?')[0]); return apiFetch<T>(url, { method: 'POST',   body: JSON.stringify(body) }); },
  put:    <T>(url: string, body: unknown) => { invalidateCache(url.split('?')[0]); return apiFetch<T>(url, { method: 'PUT',    body: JSON.stringify(body) }); },
  patch:  <T>(url: string, body: unknown) => { invalidateCache(url.split('?')[0]); return apiFetch<T>(url, { method: 'PATCH',  body: JSON.stringify(body) }); },
  delete: <T>(url: string)               => { invalidateCache(url.split('?')[0]); return apiFetch<T>(url, { method: 'DELETE' }); },
};
