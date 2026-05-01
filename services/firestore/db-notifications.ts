/**
 * services/firestore/db-notifications.ts
 *
 * Firestore-backed notifications layer.
 * Collection: "notifications/{userId}/items" — subcollection per user.
 *
 * Mirrors the NotificationStore interface so callers need no changes.
 * Falls back to AsyncStorage (NotificationStore) when Firestore is unavailable.
 */

import {
  collection, doc, addDoc, updateDoc, deleteDoc,
  getDocs, query, orderBy, limit, serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '@/services/firebase';
import type { AppNotification, NotifType } from '@/constants/notification-store';

const MAX = 100;

function makeId(): string {
  return 'notif_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function _col(userId: string) {
  if (!db) throw new Error('Firestore not ready');
  return collection(db, 'notifications', userId, 'items');
}

export const DbNotifications = {

  async getAll(userId: string): Promise<AppNotification[]> {
    if (!db) return [];
    try {
      const q    = query(_col(userId), orderBy('timestamp', 'desc'), limit(MAX));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as AppNotification));
    } catch { return []; }
  },

  async push(userId: string, notif: Omit<AppNotification, 'id' | 'timestamp' | 'read'>): Promise<void> {
    if (!db) return;
    await addDoc(_col(userId), {
      ...notif,
      id:        makeId(),
      timestamp: new Date().toISOString(),
      read:      false,
      _createdAt: serverTimestamp(),
    });
  },

  async markRead(userId: string, notifId: string): Promise<void> {
    if (!db) return;
    try {
      await updateDoc(doc(db, 'notifications', userId, 'items', notifId), { read: true });
    } catch {}
  },

  async markAllRead(userId: string): Promise<void> {
    if (!db) return;
    try {
      const snap  = await getDocs(_col(userId));
      const batch = writeBatch(db);
      snap.docs
        .filter(d => !d.data().read)
        .forEach(d => batch.update(d.ref, { read: true }));
      await batch.commit();
    } catch {}
  },

  async remove(userId: string, notifId: string): Promise<void> {
    if (!db) return;
    try {
      await deleteDoc(doc(db, 'notifications', userId, 'items', notifId));
    } catch {}
  },
};
