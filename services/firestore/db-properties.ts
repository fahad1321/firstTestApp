/**
 * services/firestore/db-properties.ts
 *
 * Firestore-backed property data layer.
 * Collection: "properties" — one document per listing, doc id = property.id
 *
 * Mirrors the PropertyStore interface so callers need no changes.
 * AsyncStorage is kept as an offline read-cache only.
 */

import {
  doc, getDoc, setDoc, updateDoc, deleteDoc,
  collection, getDocs, query, where, serverTimestamp,
} from 'firebase/firestore';
import { db } from '@/services/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GlobalProperty } from '@/constants/global/types';

const COL       = 'properties';
const CACHE_ALL = 'fs_properties_all';

async function _cacheWriteAll(props: GlobalProperty[]) {
  await AsyncStorage.setItem(CACHE_ALL, JSON.stringify(props));
}

async function _cacheReadAll(): Promise<GlobalProperty[]> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_ALL);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export const DbProperties = {

  async save(property: GlobalProperty): Promise<void> {
    if (!db) return;
    await setDoc(doc(db, COL, property.id), { ...property, _updatedAt: serverTimestamp() });
  },

  async getById(id: string): Promise<GlobalProperty | null> {
    if (!db) return null;
    try {
      const snap = await getDoc(doc(db, COL, id));
      return snap.exists() ? (snap.data() as GlobalProperty) : null;
    } catch { return null; }
  },

  /** All properties regardless of status (admin use). */
  async getAll(): Promise<GlobalProperty[]> {
    if (!db) return _cacheReadAll();
    try {
      const snap = await getDocs(collection(db, COL));
      const props = snap.docs.map(d => d.data() as GlobalProperty);
      await _cacheWriteAll(props);
      return props;
    } catch {
      return _cacheReadAll();
    }
  },

  /** Active properties for a specific country (home screen). */
  async getByCountry(countryCode: string): Promise<GlobalProperty[]> {
    if (!db) {
      const all = await _cacheReadAll();
      return all.filter(p => p.status === 'active' && p.location.countryCode === countryCode);
    }
    try {
      const q    = query(collection(db, COL),
        where('status', '==', 'active'),
        where('location.countryCode', '==', countryCode));
      const snap = await getDocs(q);
      return snap.docs.map(d => d.data() as GlobalProperty);
    } catch { return []; }
  },

  /** All active properties across all countries (search). */
  async getApproved(): Promise<GlobalProperty[]> {
    if (!db) {
      const all = await _cacheReadAll();
      return all.filter(p => p.status === 'active');
    }
    try {
      const q    = query(collection(db, COL), where('status', '==', 'active'));
      const snap = await getDocs(q);
      return snap.docs.map(d => d.data() as GlobalProperty);
    } catch { return []; }
  },

  /** Pending properties (admin dashboard). */
  async getPending(): Promise<GlobalProperty[]> {
    if (!db) return [];
    try {
      const q    = query(collection(db, COL), where('status', '==', 'pending'));
      const snap = await getDocs(q);
      return snap.docs.map(d => d.data() as GlobalProperty);
    } catch { return []; }
  },

  async patch(id: string, patch: Partial<GlobalProperty>): Promise<void> {
    if (!db) return;
    await updateDoc(doc(db, COL, id), { ...patch, _updatedAt: serverTimestamp() });
  },

  async approve(id: string): Promise<void> {
    await DbProperties.patch(id, { status: 'active', updatedAt: new Date().toISOString() });
  },

  async reject(id: string): Promise<void> {
    await DbProperties.patch(id, { status: 'rejected', updatedAt: new Date().toISOString() });
  },

  async toggleFeatured(id: string, featured: boolean): Promise<void> {
    await DbProperties.patch(id, { isFeatured: featured, updatedAt: new Date().toISOString() });
  },

  async remove(id: string): Promise<void> {
    if (!db) return;
    await deleteDoc(doc(db, COL, id));
  },
};
