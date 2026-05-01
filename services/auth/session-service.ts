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

import { UserStore }    from '@/constants/user-store';
import { clearAuthToken, SESSION_TOKEN_KEY } from '@/services/api-client';
import { logoutAdmin }  from '@/services/admin/admin-auth';
import { firebaseAuth } from '@/services/firebase';

export const SessionService = {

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
      firebaseAuth?.signOut().catch(() => {}),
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
