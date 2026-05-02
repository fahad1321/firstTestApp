/**
 * hooks/use-properties.ts
 *
 * Example of the clean UI → ApplicationService → IRepository pattern.
 *
 * The hook has ZERO imports from AsyncStorage, Firestore, or api-client.
 * It only calls Container.properties() which returns the application service.
 * The service calls the repository interface.
 * The concrete implementation is decided entirely by the DI container.
 *
 * Switching from Mock → Firebase → REST requires changing ONE env variable.
 */

import { useState, useEffect, useCallback } from 'react';
import { Container } from '@/src/infrastructure/container';
import type { PropertyFilters } from '@/src/domain/repositories/IPropertyRepository';
import type { GlobalProperty } from '@/constants/global/types';

interface UsePropertiesState {
  properties: GlobalProperty[];
  loading:    boolean;
  error:      string | null;
  refetch:    () => void;
}

export function useProperties(filters?: PropertyFilters): UsePropertiesState {
  const [properties, setProperties] = useState<GlobalProperty[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await Container.properties().getApproved(filters);
    if (result.ok) {
      setProperties(result.value);
    } else {
      setError(result.error.message);
    }
    setLoading(false);
  }, [JSON.stringify(filters)]);

  useEffect(() => { fetch(); }, [fetch]);

  return { properties, loading, error, refetch: fetch };
}

export function usePropertyById(id: string) {
  const [property, setProperty] = useState<GlobalProperty | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Container.properties().getById(id).then(result => {
      if (result.ok) setProperty(result.value);
      else setError(result.error.message);
      setLoading(false);
    });
  }, [id]);

  return { property, loading, error };
}
