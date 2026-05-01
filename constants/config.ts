/**
 * constants/config.ts
 *
 * Single source of truth for all runtime configuration.
 * Values flow: .env → app.config.js extra → Constants.expoConfig.extra → here.
 *
 * Rules:
 *   - Non-sensitive UI strings (support email/phone) have safe empty-string fallbacks.
 *   - Secret keys (JWT, passwords, API keys) have NO fallback — callers must guard
 *     against empty strings and fail loudly in development.
 *   - Never import this file in a server/backend context; it is client-bundle only.
 */

import Constants from 'expo-constants';

const extra = (Constants.expoConfig ?? (Constants as any).manifest)?.extra ?? {};

function str(key: string): string {
  return (extra[key] as string) ?? '';
}

// ─── Firebase ─────────────────────────────────────────────────────────────────
export const Config = {
  firebase: {
    apiKey:            str('firebaseApiKey'),
    projectId:         str('firebaseProjectId'),
    appId:             str('firebaseAppId'),
    messagingSenderId: str('firebaseMessagingSenderId'),
    get isConfigured() {
      return !!(this.apiKey && this.projectId && this.appId);
    },
  },

  // ─── Google OAuth ────────────────────────────────────────────────────────────
  google: {
    clientIdIos:     str('googleClientIdIos'),
    clientIdAndroid: str('googleClientIdAndroid'),
    clientIdWeb:     str('googleClientIdWeb'),
  },

  // ─── Facebook OAuth ──────────────────────────────────────────────────────────
  facebook: {
    appId: str('facebookAppId'),
  },

  // ─── Cloudinary ──────────────────────────────────────────────────────────────
  cloudinary: {
    cloudName:    str('cloudinaryCloudName'),
    uploadPreset: str('cloudinaryUploadPreset'),
    get isConfigured() {
      return !!(this.cloudName && this.uploadPreset);
    },
  },

  // ─── Admin (development only — never ship real values in a production build) ─
  admin: {
    email:     str('adminEmail'),
    username:  str('adminUsername'),
    // Passwords and secrets intentionally have no fallback.
    // An empty string means "not configured" — auth will reject it.
    password:  str('adminPassword'),
    jwtSecret: str('adminJwtSecret'),
  },

  // ─── Support contact (safe to expose in UI) ──────────────────────────────────
  support: {
    email: str('supportEmail'),
    phone: str('supportPhone'),
  },
} as const;
