import { useState, useCallback, useEffect } from 'react';
import type { ApiResponse } from '@/services/api-client';

// ─────────────────────────────────────────────────────────────────────────────
// useService — wraps any service call with loading + error + data states
//
// Usage:
//   const { data, loading, error, refetch } = useService(
//     () => propertyService.getByCountry('AE'),
//     []
//   );
// ─────────────────────────────────────────────────────────────────────────────

export interface ServiceState<T> {
  data:    T | null;
  loading: boolean;
  error:   string | null;
  refetch: () => void;
}

export function useService<T>(
  fn: () => Promise<ApiResponse<T>>,
  deps: any[] = [],
): ServiceState<T> {
  const [data,    setData]    = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  const run = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fn();
    if (res.error) {
      setError(res.error);
    } else {
      setData(res.data);
    }
    setLoading(false);
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { run(); }, [run]);

  return { data, loading, error, refetch: run };
}

// ─────────────────────────────────────────────────────────────────────────────
// useMutation — for write operations (submit, approve, delete, etc.)
//
// Usage:
//   const { mutate, loading, error, success } = useMutation(
//     (id: string) => propertyService.approveProperty(id)
//   );
//   await mutate('prop_123');
// ─────────────────────────────────────────────────────────────────────────────

export interface MutationState<TInput, TResult> {
  mutate:  (input: TInput) => Promise<ApiResponse<TResult>>;
  loading: boolean;
  error:   string | null;
  success: boolean;
  reset:   () => void;
}

export function useMutation<TInput, TResult>(
  fn: (input: TInput) => Promise<ApiResponse<TResult>>,
): MutationState<TInput, TResult> {
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const mutate = useCallback(async (input: TInput): Promise<ApiResponse<TResult>> => {
    setLoading(true);
    setError(null);
    setSuccess(false);
    const res = await fn(input);
    if (res.error) {
      setError(res.error);
    } else {
      setSuccess(true);
    }
    setLoading(false);
    return res;
  }, [fn]);

  const reset = useCallback(() => {
    setError(null);
    setSuccess(false);
    setLoading(false);
  }, []);

  return { mutate, loading, error, success, reset };
}
