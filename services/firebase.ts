/**
 * services/firebase.ts
 *
 * Single Firebase initialisation point for the entire app.
 * Exports:
 *   firebaseApp  — the initialized FirebaseApp
 *   firebaseAuth — Firebase Auth instance (shared with auth-service.ts)
 *   db           — Firestore instance
 *
 * All Firestore service modules import { db } from here.
 * auth-service.ts can import { firebaseAuth } instead of re-initialising.
 */

import Constants from 'expo-constants';
import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

const _extra = (Constants.expoConfig ?? (Constants as any).manifest)?.extra ?? {};

function _buildConfig() {
  return {
    apiKey:            (_extra.firebaseApiKey            as string) ?? '',
    authDomain:        `${_extra.firebaseProjectId ?? 'propdeal'}.firebaseapp.com`,
    projectId:         (_extra.firebaseProjectId         as string) ?? 'propdeal',
    storageBucket:     `${_extra.firebaseProjectId ?? 'propdeal'}.appspot.com`,
    messagingSenderId: (_extra.firebaseMessagingSenderId as string) ?? '',
    appId:             (_extra.firebaseAppId             as string) ?? '',
  };
}

let _app:  FirebaseApp | null = null;
let _auth: Auth        | null = null;
let _db:   Firestore   | null = null;

function _init() {
  if (_app) return;
  const cfg = _buildConfig();
  if (!cfg.apiKey) {
    // Firebase not configured — running in mock mode
    return;
  }
  _app  = getApps().length ? getApps()[0] : initializeApp(cfg);
  _auth = getApps().length > 1
    ? getAuth(_app)
    : initializeAuth(_app, { persistence: getReactNativePersistence(AsyncStorage) });
  _db   = getFirestore(_app);
}

_init();

export const firebaseApp  = _app;
export const firebaseAuth = _auth;
export const db           = _db;

/** True only when Firebase was successfully initialised with real credentials. */
export const FIREBASE_READY = _db !== null;
