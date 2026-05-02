/**
 * hooks/use-current-user.ts
 *
 * Reactive hook for the current authenticated user and their verification state.
 * Refreshes on every screen focus so profile data stays in sync after edits,
 * admin changes, or sign-in from another screen.
 *
 * Usage:
 *   const { user, verifyState, loading } = useCurrentUser();
 */

import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { UserStore } from '@/constants/user-store';
import { VerificationStore } from '@/constants/verification-store';
import type { User } from '@/types/user';
import type { VerificationState } from '@/constants/verification-store';

export interface CurrentUserState {
  user:        User | null;
  verifyState: VerificationState | null;
  loading:     boolean;
  refresh:     () => Promise<void>;
}

export function useCurrentUser(): CurrentUserState {
  const [user,        setUser]        = useState<User | null>(null);
  const [verifyState, setVerifyState] = useState<VerificationState | null>(null);
  const [loading,     setLoading]     = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const u  = await UserStore.get();
    const vs = await VerificationStore.get(u.id || undefined);
    setUser(u.id ? u : null);
    setVerifyState(vs);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => {
    refresh();
  }, [refresh]));

  return { user, verifyState, loading, refresh };
}
