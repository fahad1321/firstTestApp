/**
 * src/infrastructure/api/HttpClient.ts
 *
 * Typed HTTP client used by all REST repository implementations.
 * Reads the auth token from AsyncStorage and attaches it as a Bearer header.
 * Returns Result<T> — never throws.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Result } from '@/src/domain/result';
import { ok, fail, fromThrown } from '@/src/domain/result';

const SESSION_TOKEN_KEY = 'auth_token';
const TIMEOUT_MS        = 10_000;

export class HttpClient {
  constructor(private readonly baseUrl: string) {}

  async get<T>(path: string): Promise<Result<T>> {
    return this._request<T>(path, { method: 'GET' });
  }

  async post<T>(path: string, body: unknown): Promise<Result<T>> {
    return this._request<T>(path, { method: 'POST', body: JSON.stringify(body) });
  }

  async patch<T>(path: string, body: unknown): Promise<Result<T>> {
    return this._request<T>(path, { method: 'PATCH', body: JSON.stringify(body) });
  }

  async put<T>(path: string, body: unknown): Promise<Result<T>> {
    return this._request<T>(path, { method: 'PUT', body: JSON.stringify(body) });
  }

  async delete<T>(path: string): Promise<Result<T>> {
    return this._request<T>(path, { method: 'DELETE' });
  }

  private async _request<T>(path: string, init: RequestInit): Promise<Result<T>> {
    try {
      const token = await AsyncStorage.getItem(SESSION_TOKEN_KEY);
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const controller = new AbortController();
      const timeoutId  = setTimeout(() => controller.abort(), TIMEOUT_MS);

      const res = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const code = res.status === 401 ? 'UNAUTHORIZED'
                   : res.status === 403 ? 'FORBIDDEN'
                   : res.status === 404 ? 'NOT_FOUND'
                   : 'UNKNOWN';
        return fail(code, body.message ?? `HTTP ${res.status}`);
      }

      // 204 No Content
      if (res.status === 204) return ok(undefined as unknown as T);

      const data = await res.json() as T;
      return ok(data);
    } catch (e: any) {
      if (e?.name === 'AbortError') return fail('TIMEOUT', 'Request timed out');
      return fromThrown(e, 'Network error');
    }
  }
}
