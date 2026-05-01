/**
 * AuthService — Firebase Phone Authentication
 *
 * sendOTP(phone)   → triggers Firebase SMS via signInWithPhoneNumber
 * verifyOTP(code)  → confirms the code, persists user to UserStore
 *
 * Uses the shared Firebase Auth instance from services/firebase.ts
 * to prevent double-initialisation when Firestore is also active.
 */

import { signInWithPhoneNumber, type ConfirmationResult, type Auth } from 'firebase/auth';
import { firebaseAuth } from '@/services/firebase';
import { UserStore } from '@/constants/user-store';
import { setAuthToken } from '@/services/api-client';
import type { UserRole } from '@/types/user';

// ─── Shared Auth instance ─────────────────────────────────────────────────────
function getFirebaseAuth(): Auth {
  if (firebaseAuth) return firebaseAuth;
  throw new Error('Firebase Auth is not initialised. Set FIREBASE_API_KEY in .env');
}

// ─── Confirmation result singleton ────────────────────────────────────────────
// Stored here so otp.tsx can call verifyOTP() without route params
let _confirmation: ConfirmationResult | null = null;

// ─── Result types ─────────────────────────────────────────────────────────────
export interface OtpSendResult {
  success: boolean;
  error?:  string;
}

export interface OtpVerifyResult {
  success: boolean;
  error?:  string;
}

// ─── sendOTP ──────────────────────────────────────────────────────────────────
export async function sendOTP(phone: string): Promise<OtpSendResult> {
  try {
    _confirmation = null;
    const auth = getFirebaseAuth();
    _confirmation = await signInWithPhoneNumber(auth, phone, undefined as any);
    return { success: true };
  } catch (e: any) {
    return { success: false, error: _mapFirebaseError(e.code, e.message) };
  }
}

// ─── verifyOTP ────────────────────────────────────────────────────────────────
export async function verifyOTP(code: string): Promise<OtpVerifyResult> {
  if (!_confirmation) {
    return { success: false, error: 'No OTP session found. Please request a new code.' };
  }
  try {
    const cred = await _confirmation.confirm(code);
    _confirmation = null;

    if (!cred?.user) {
      return { success: false, error: 'Verification failed. Please try again.' };
    }

    const fu       = cred.user;
    // Persist Firebase ID token so REST API calls are authenticated
    const idToken = await fu.getIdToken();
    await setAuthToken(idToken);

    const existing = await UserStore.get();

    if (existing.id && existing.id !== '') {
      await UserStore.refresh();
    } else {
      await UserStore.save({
        name:  fu.displayName ?? 'User',
        phone: fu.phoneNumber ?? '',
        email: fu.email ?? '',
        role:  'Buyer' as UserRole,
      });
    }

    return { success: true };
  } catch (e: any) {
    return { success: false, error: _mapFirebaseError(e.code, e.message) };
  }
}

// ─── resendOTP ────────────────────────────────────────────────────────────────
export async function resendOTP(phone: string): Promise<OtpSendResult> {
  return sendOTP(phone);
}

// ─── hasActiveOtpSession ──────────────────────────────────────────────────────
export function hasActiveOtpSession(): boolean {
  return _confirmation !== null;
}

// ─── Error mapping ────────────────────────────────────────────────────────────
function _mapFirebaseError(code: string, fallback: string): string {
  switch (code) {
    case 'auth/invalid-phone-number':       return 'Invalid phone number. Use E.164 format e.g. +923001234567';
    case 'auth/too-many-requests':          return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/invalid-verification-code':  return 'Incorrect OTP. Please check and try again.';
    case 'auth/code-expired':               return 'OTP has expired. Please request a new one.';
    case 'auth/session-expired':            return 'Session expired. Please request a new OTP.';
    case 'auth/missing-phone-number':       return 'Phone number is required.';
    case 'auth/quota-exceeded':             return 'SMS quota exceeded. Please try again later.';
    case 'auth/network-request-failed':     return 'Network error. Check your connection and try again.';
    default:                                return fallback ?? 'Something went wrong. Please try again.';
  }
}
