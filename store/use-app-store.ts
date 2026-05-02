/**
 * store/use-app-store.ts
 *
 * Global Zustand store for PropDeal.
 * Holds lightweight UI-layer state that multiple screens need to share:
 *   - current user session snapshot (hydrated once on app start)
 *   - global country / currency preference
 *   - unread notification count badge
 *
 * Heavy async persistence (AsyncStorage, Firestore) stays in the existing
 * service/store layer. This store is the reactive bridge between that layer
 * and React components — it never owns the source of truth.
 *
 * Usage:
 *   const user = useAppStore(s => s.user);
 *   const { setCountry } = useAppStore();
 */

import { create } from 'zustand';
import type { User } from '@/types/user';

interface AppState {
  // ── Session ──────────────────────────────────────────────────────────────
  user:        User | null;
  setUser:     (user: User | null) => void;

  // ── Global preferences ────────────────────────────────────────────────────
  countryCode:  string;
  currencyCode: string;
  setCountry:   (code: string) => void;
  setCurrency:  (code: string) => void;

  // ── Notification badge ────────────────────────────────────────────────────
  unreadCount:    number;
  setUnreadCount: (n: number) => void;

  // ── App-level loading flag (splash / hydration) ───────────────────────────
  hydrated:    boolean;
  setHydrated: (v: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  user:        null,
  setUser:     (user) => set({ user }),

  countryCode:  'US',
  currencyCode: 'USD',
  setCountry:   (countryCode)  => set({ countryCode }),
  setCurrency:  (currencyCode) => set({ currencyCode }),

  unreadCount:    0,
  setUnreadCount: (unreadCount) => set({ unreadCount }),

  hydrated:    false,
  setHydrated: (hydrated) => set({ hydrated }),
}));
