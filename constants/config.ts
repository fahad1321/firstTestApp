/**
 * constants/config.ts
 *
 * Single source of truth for all non-secret runtime configuration.
 * Values flow: .env → app.config.js extra → Constants.expoConfig.extra → here.
 *
 * Admin credentials and JWT secrets are NOT here — they belong on a backend.
 */

import Constants from 'expo-constants';

const extra = (Constants.expoConfig ?? (Constants as any).manifest)?.extra ?? {};

function str(key: string): string {
  return (extra[key] as string) ?? '';
}

function bool(key: string, defaultVal: boolean): boolean {
  const v = extra[key];
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string')  return v !== 'false';
  return defaultVal;
}

export const Config = {
  // ─── API ─────────────────────────────────────────────────────────────────────
  api: {
    /** REST API base URL — set API_BASE_URL in .env to override. */
    baseUrl:      str('apiBaseUrl') || 'https://api.propdeal.app/v1',
    /** true = use local AsyncStorage mock; false = call real REST backend. */
    useMock:      bool('useMock',      true),
    /** true = use Firestore for real-time data when Firebase is configured. */
    useFirestore: bool('useFirestore', false),
  },

  // ─── Firebase ────────────────────────────────────────────────────────────────
  firebase: {
    apiKey:            str('firebaseApiKey'),
    projectId:         str('firebaseProjectId'),
    appId:             str('firebaseAppId'),
    messagingSenderId: str('firebaseMessagingSenderId'),
    get isConfigured() {
      return !!(this.apiKey && this.projectId && this.appId);
    },
  },

  // ─── Google OAuth ─────────────────────────────────────────────────────────────
  google: {
    clientIdIos:     str('googleClientIdIos'),
    clientIdAndroid: str('googleClientIdAndroid'),
    clientIdWeb:     str('googleClientIdWeb'),
  },

  // ─── Facebook OAuth ───────────────────────────────────────────────────────────
  facebook: {
    appId: str('facebookAppId'),
  },

  // ─── Cloudinary ───────────────────────────────────────────────────────────────
  cloudinary: {
    cloudName:    str('cloudinaryCloudName'),
    uploadPreset: str('cloudinaryUploadPreset'),
    get isConfigured() {
      return !!(this.cloudName && this.uploadPreset);
    },
  },

  // ─── Support contact (safe to expose in UI) ───────────────────────────────────
  support: {
    email: str('supportEmail'),
    phone: str('supportPhone'),
  },

  // ─── Admin credentials (dev/testing only) ────────────────────────────────────
  admin: {
    email:    str('adminEmail'),
    password: str('adminPassword'),
    username: str('adminUsername'),
  },
} as const;
