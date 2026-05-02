/**
 * src/domain/result.ts
 *
 * Discriminated-union Result<T>.  No exceptions cross layer boundaries —
 * every repository and service method returns Result<T> so callers always
 * pattern-match on a typed value instead of catching thrown errors.
 */

export type Result<T> =
  | { ok: true;  value: T }
  | { ok: false; error: DomainError };

export interface DomainError {
  code:    ErrorCode;
  message: string;
  /** Original thrown value — kept for logging, never shown to users. */
  cause?:  unknown;
}

export type ErrorCode =
  | 'NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'VALIDATION'
  | 'CONFLICT'
  | 'NETWORK'
  | 'TIMEOUT'
  | 'UNKNOWN';

export function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

export function fail<T>(code: ErrorCode, message: string, cause?: unknown): Result<T> {
  return { ok: false, error: { code, message, cause } };
}

export function fromThrown<T>(e: unknown, fallback = 'An unexpected error occurred'): Result<T> {
  if (e instanceof Error) return fail('UNKNOWN', e.message, e);
  return fail('UNKNOWN', fallback, e);
}
