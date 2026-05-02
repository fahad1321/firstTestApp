/**
 * services/auth/session-service.ts
 *
 * Centralized session management for PropDeal.
 *
 * All sign-out paths (profile screen, token expiry, admin logout) must go
 * through SessionService.signOut() so every storage layer is cleared atomically.
 *
 * Storage cleared on sign-out:
 *   - UserStore session (AsyncStorage 'app_user')
 *   - Auth token (AsyncStorage 'auth_token')
 *   - Admin session token + user (AsyncStorage admin keys)
 *   - Firebase Auth current user (if Firebase is initialised)
 *
 * Navigation is NOT performed here — the caller decides where to redirect.
 */

import { UserStore } from '@/constants/user-store';
import { logoutAdmin } from '@/services/admin/admin-auth';
import { clearAuthToken, setAuthToken, SESSION_TOKEN_KEY } from '@/services/api-client';
import type { Auth } from 'firebase/auth';
import { firebaseAuth as _firebaseAuth } from '@/services/firebase';
const firebaseAuth = _firebaseAuth as Auth | null;
import AsyncStorage from '@react-native-async-storage/async-storage';

// Token expiry threshold — refresh if fewer than this many seconds remain
const REFRESH_THRESHOLD_S = 5 * 60; // 5 minutes

/** Read the exp claim from a JWT without verifying the signature. */
function _tokenExpiresAt(token: string): number | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' ? payload.exp : null;
  } catch { return null; }
}

/** Returns true when the token is expired or will expire within the threshold. */
function _tokenNeedsRefresh(token: string): boolean {
  const exp = _tokenExpiresAt(token);
  if (exp === null) return false; // non-JWT (e.g. mock token) — never refresh
  return Date.now() / 1000 > exp - REFRESH_THRESHOLD_S;
}

export const SessionService = {

  /**
   * Restore session on app start.
   * 1. Reads the stored auth token.
   * 2. If it is a Firebase JWT that is near expiry, refreshes it silently.
   * 3. Returns the current user if a valid session exists, null otherwise.
   *
   * Call this from app/index.tsx before deciding which route to show.
   */
  async restoreSession(): Promise<{ valid: boolean; expired: boolean }> {
    try {
      const token = await AsyncStorage.getItem(SESSION_TOKEN_KEY);
      if (!token) return { valid: false, expired: false };

      const user = await UserStore.get();
      if (!user.id) return { valid: false, expired: false };

      // If the token needs a refresh and Firebase is available, refresh it
      if (_tokenNeedsRefresh(token) && firebaseAuth !== null && firebaseAuth.currentUser) {
        try {
          const fresh = await firebaseAuth.currentUser.getIdToken(/* forceRefresh */ true);
          await setAuthToken(fresh);
        } catch {
          // Refresh failed — token may still be valid for a few more minutes;
          // let the next API call surface the 401 and trigger sign-out.
        }
      }

      // Check hard expiry (token is already past exp)
      const exp = _tokenExpiresAt(token);
      if (exp !== null && Date.now() / 1000 > exp) {
        await SessionService.signOut();
        return { valid: false, expired: true };
      }

      return { valid: true, expired: false };
    } catch {
      return { valid: false, expired: false };
    }
  },

  /**
   * Full sign-out: clears every session layer in parallel, then returns.
   * Call this before any navigation to the login screen.
   */
  async signOut(): Promise<void> {
    await Promise.all([
      // 1. Clear the local user session from AsyncStorage
      UserStore.clear(),

      // 2. Remove the JWT / Firebase ID token used by REST calls
      clearAuthToken(),

      // 3. Clear the admin JWT session (no-op if not an admin session)
      logoutAdmin(),

      // 4. Sign out of Firebase Auth so the Firebase SDK clears its own cache
      //    Wrapped in catch so a missing Firebase config never blocks sign-out
      (firebaseAuth as any)?.signOut().catch(() => {}),
    ]);
  },

  /**
   * Check whether a user session exists locally.
   * Returns true if a non-empty user id is stored — does NOT validate the token
   * against the server (use userService.getCurrentUser() for that).
   */
  async hasSession(): Promise<boolean> {
    const user = await UserStore.get();
    return !!user.id;
  },
};
