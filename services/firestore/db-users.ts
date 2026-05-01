/**
 * services/firestore/db-users.ts
 *
 * Firestore-backed user data layer.
 * Collection: "users"  — one document per user, doc id = user.id
 *
 * Mirrors the UserStore interface so callers need no changes.
 * AsyncStorage is kept as an offline read-cache only.
 */

import {
  doc, getDoc, setDoc, updateDoc,
  collection, getDocs, serverTimestamp,
} from 'firebase/firestore';
import { db } from '@/services/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User, UserVerificationLevel } from '@/types/user';

const COL = 'users';
const CACHE_KEY = (id: string) => `fs_user_${id}`;

async function _cacheWrite(user: User) {
  await AsyncStorage.setItem(CACHE_KEY(user.id), JSON.stringify(user));
}

async function _cacheRead(id: string): Promise<User | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY(id));
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export const DbUsers = {

  async save(user: User): Promise<void> {
    if (!db) return;
    await setDoc(doc(db, COL, user.id), { ...user, _updatedAt: serverTimestamp() });
    await _cacheWrite(user);
  },

  async getById(id: string): Promise<User | null> {
    if (!db) return _cacheRead(id);
    try {
      const snap = await getDoc(doc(db, COL, id));
      if (!snap.exists()) return null;
      const user = snap.data() as User;
      await _cacheWrite(user);
      return user;
    } catch {
      return _cacheRead(id);
    }
  },

  async getAll(): Promise<User[]> {
    if (!db) return [];
    try {
      const snap = await getDocs(collection(db, COL));
      return snap.docs.map(d => d.data() as User);
    } catch { return []; }
  },

  async patch(id: string, patch: Partial<User>): Promise<void> {
    if (!db) return;
    await updateDoc(doc(db, COL, id), { ...patch, _updatedAt: serverTimestamp() });
    const cached = await _cacheRead(id);
    if (cached) await _cacheWrite({ ...cached, ...patch });
  },

  async approve(id: string): Promise<void> {
    await DbUsers.patch(id, { status: 'active', isBlocked: false });
  },

  async block(id: string): Promise<void> {
    await DbUsers.patch(id, { status: 'blocked', isBlocked: true });
  },

  async setVerification(id: string, level: UserVerificationLevel): Promise<void> {
    await DbUsers.patch(id, { verificationLevel: level, isPremium: level === 'premium' });
  },
};
