/**
 * SocialAuthService
 *
 * Google  → expo-auth-session OAuth → Firebase signInWithCredential
 * Facebook→ expo-auth-session OAuth → Firebase signInWithCredential
 * Apple   → iOS only (expo-apple-authentication not installed; graceful fallback)
 *
 * All providers save the authenticated user into UserStore and return a
 * normalised SocialAuthResult so the screen only needs one handler shape.
 *
 * To wire up real credentials:
 *   1. Add FIREBASE_API_KEY, GOOGLE_CLIENT_ID_*, FACEBOOK_APP_ID to .env
 *   2. Enable each provider in Firebase Console → Authentication → Sign-in method
 *   3. For Google on Android add SHA-1 fingerprint in Firebase project settings
 */

import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { Platform, Alert } from 'react-native';
import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  FacebookAuthProvider,
  OAuthProvider,
  signInWithCredential,
  type UserCredential,
} from 'firebase/auth';
import { UserStore }    from '@/constants/user-store';
import { setAuthToken } from '@/services/api-client';
import type { UserRole } from '@/types/user';

// ─── Warm up browser for smoother OAuth UX ───────────────────────────────────
WebBrowser.maybeCompleteAuthSession();

// ─── Firebase init (uses shared singleton from services/firebase.ts) ─────────
// Credentials come exclusively from .env via app.config.js extra.
// No hardcoded fallback values — throws immediately if unconfigured.
const _extra = (Constants.expoConfig ?? (Constants as any).manifest)?.extra ?? {};

function getFirebaseApp() {
  if (getApps().length) return getApps()[0];
  const apiKey     = _extra.firebaseApiKey     as string;
  const projectId  = _extra.firebaseProjectId  as string;
  const appId      = _extra.firebaseAppId      as string;
  if (!apiKey || !projectId || !appId) {
    throw new Error(
      'Firebase is not configured. Set FIREBASE_API_KEY, FIREBASE_PROJECT_ID, ' +
      'and FIREBASE_APP_ID in your .env file.',
    );
  }
  return initializeApp({
    apiKey,
    authDomain:        `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket:     `${projectId}.appspot.com`,
    messagingSenderId: (_extra.firebaseMessagingSenderId as string) ?? '',
    appId,
  });
}

// ─── Result type ──────────────────────────────────────────────────────────────
export type SocialProvider = 'google' | 'apple' | 'facebook';

export interface SocialAuthResult {
  success:  boolean;
  provider: SocialProvider;
  error?:   string;
}

// ─── Shared: persist Firebase user → UserStore ────────────────────────────────
async function _persistUser(
  cred: UserCredential,
  provider: SocialProvider,
): Promise<void> {
  const fu = cred.user;

  // Persist the Firebase ID token so all subsequent REST calls are authenticated
  const idToken = await fu.getIdToken();
  await setAuthToken(idToken);

  const displayName = fu.displayName ?? fu.email?.split('@')[0] ?? 'User';

  const existing = await UserStore.get();
  if (existing.id && existing.id !== '') {
    await UserStore.refresh();
    return;
  }

  await UserStore.save({
    name:  displayName,
    phone: fu.phoneNumber ?? '',
    email: fu.email ?? '',
    role:  'Buyer' as UserRole,
  });
}

// ─── Google ───────────────────────────────────────────────────────────────────
export async function signInWithGoogle(): Promise<SocialAuthResult> {
  try {
    const clientId = Platform.select({
      ios:     _extra.googleClientIdIos     as string,
      android: _extra.googleClientIdAndroid as string,
      default: _extra.googleClientIdWeb     as string,
    });

    if (!clientId) {
      return {
        success: false,
        provider: 'google',
        error: 'Google Client ID not configured. Add GOOGLE_CLIENT_ID_* to .env',
      };
    }

    const redirectUri = AuthSession.makeRedirectUri({ scheme: 'propreitydeal' });

    const discovery = {
      authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenEndpoint:         'https://oauth2.googleapis.com/token',
    };

    const request = new AuthSession.AuthRequest({
      clientId,
      redirectUri,
      scopes:       ['openid', 'profile', 'email'],
      responseType: AuthSession.ResponseType.Token,
      extraParams:  { access_type: 'online' },
    });

    const result = await request.promptAsync(discovery);

    if (result.type !== 'success') {
      return {
        success: false,
        provider: 'google',
        error: result.type === 'cancel' ? 'Cancelled' : 'Google sign-in failed',
      };
    }

    const { access_token } = result.params;
    const app  = getFirebaseApp();
    const auth = getAuth(app);
    const credential = GoogleAuthProvider.credential(null, access_token);
    const cred = await signInWithCredential(auth, credential);

    await _persistUser(cred, 'google');
    return { success: true, provider: 'google' };

  } catch (e: any) {
    return { success: false, provider: 'google', error: e.message ?? 'Google sign-in failed' };
  }
}

// ─── Apple ────────────────────────────────────────────────────────────────────
export async function signInWithApple(): Promise<SocialAuthResult> {
  // Apple Sign-In requires expo-apple-authentication (native module) on iOS.
  // On Android it is not supported by Apple at all.
  if (Platform.OS !== 'ios') {
    Alert.alert(
      'Apple Sign-In',
      'Apple Sign-In is only available on iOS devices.',
      [{ text: 'OK' }],
    );
    return { success: false, provider: 'apple', error: 'iOS only' };
  }

  try {
    // Dynamic import so the module is only required on iOS builds that have it
    const AppleAuth = await import('expo-apple-authentication').catch(() => null);

    if (!AppleAuth) {
      Alert.alert(
        'Not Available',
        'Apple Sign-In is not configured in this build. Please use another sign-in method.',
        [{ text: 'OK' }],
      );
      return { success: false, provider: 'apple', error: 'expo-apple-authentication not installed' };
    }

    const appleCredential = await AppleAuth.signInAsync({
      requestedScopes: [
        AppleAuth.AppleAuthenticationScope.FULL_NAME,
        AppleAuth.AppleAuthenticationScope.EMAIL,
      ],
    });

    const { identityToken, nonce } = appleCredential;
    if (!identityToken) {
      return { success: false, provider: 'apple', error: 'No identity token from Apple' };
    }

    const app      = getFirebaseApp();
    const auth     = getAuth(app);
    const provider = new OAuthProvider('apple.com');
    const credential = provider.credential({ idToken: identityToken, rawNonce: nonce ?? undefined });
    const cred = await signInWithCredential(auth, credential);

    await _persistUser(cred, 'apple');
    return { success: true, provider: 'apple' };

  } catch (e: any) {
    if (e.code === 'ERR_REQUEST_CANCELED') {
      return { success: false, provider: 'apple', error: 'Cancelled' };
    }
    return { success: false, provider: 'apple', error: e.message ?? 'Apple sign-in failed' };
  }
}

// ─── Facebook ─────────────────────────────────────────────────────────────────
export async function signInWithFacebook(): Promise<SocialAuthResult> {
  try {
    const appId = _extra.facebookAppId as string;

    if (!appId) {
      return {
        success: false,
        provider: 'facebook',
        error: 'Facebook App ID not configured. Add FACEBOOK_APP_ID to .env',
      };
    }

    const redirectUri = AuthSession.makeRedirectUri({ scheme: 'propreitydeal' });

    const request = new AuthSession.AuthRequest({
      clientId:     appId,
      redirectUri,
      scopes:       ['public_profile', 'email'],
      responseType: AuthSession.ResponseType.Token,
      extraParams:  { display: 'popup', auth_type: 'rerequest' },
    });

    const discovery = {
      authorizationEndpoint: 'https://www.facebook.com/dialog/oauth',
      tokenEndpoint:         'https://graph.facebook.com/oauth/access_token',
    };

    const result = await request.promptAsync(discovery);

    if (result.type !== 'success') {
      return {
        success: false,
        provider: 'facebook',
        error: result.type === 'cancel' ? 'Cancelled' : 'Facebook sign-in failed',
      };
    }

    const { access_token } = result.params;
    const app  = getFirebaseApp();
    const auth = getAuth(app);
    const credential = FacebookAuthProvider.credential(access_token);
    const cred = await signInWithCredential(auth, credential);

    await _persistUser(cred, 'facebook');
    return { success: true, provider: 'facebook' };

  } catch (e: any) {
    return { success: false, provider: 'facebook', error: e.message ?? 'Facebook sign-in failed' };
  }
}
