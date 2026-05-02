/**
 * hooks/use-unread-count.ts
 *
 * Streams the live unread notification count for the current user.
 *
 * Strategy:
 *   Firebase configured → Firestore onSnapshot on notifications/{userId}/items
 *                         where read == false  (real-time, zero polling)
 *   Firebase not ready  → one-shot read from NotificationStore (AsyncStorage),
 *                         re-fetched on every screen focus via useFocusEffect
 *
 * Returns { count, loading } — count is 0 while loading.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '@/services/firebase';
import { UserStore } from '@/constants/user-store';
import { NotificationStore } from '@/constants/notification-store';

export function useUnreadCount(): { count: number; loading: boolean } {
  const [count,   setCount]   = useState(0);
  const [loading, setLoading] = useState(true);
  const [userId,  setUserId]  = useState('');
  const unsubRef = useRef<(() => void) | null>(null);

  // Resolve the current user's ID once on mount
  useEffect(() => {
    UserStore.get().then(u => setUserId(u.id ?? ''));
  }, []);

  useEffect(() => {
    if (!userId) return;

    // ── Firestore real-time path ──────────────────────────────────────────────
    if (db) {
      const q = query(
        collection(db, 'notifications', userId, 'items'),
        where('read', '==', false),
      );

      unsubRef.current = onSnapshot(
        q,
        (snap) => { setCount(snap.size); setLoading(false); },
        () => {
          // Firestore error — fall back to local count silently
          NotificationStore.getUnreadCount().then(n => { setCount(n); setLoading(false); });
        },
      );

      return () => { unsubRef.current?.(); };
    }

    // ── AsyncStorage fallback (Firebase not configured) ───────────────────────
    NotificationStore.getUnreadCount().then(n => { setCount(n); setLoading(false); });
  }, [userId]);

  // Re-read from AsyncStorage on focus when Firestore is not available
  // (Firestore path self-updates via onSnapshot — no focus refresh needed there)
  useFocusEffect(useCallback(() => {
    if (db || !userId) return;
    NotificationStore.getUnreadCount().then(n => setCount(n));
  }, [userId]));

  return { count, loading };
}
