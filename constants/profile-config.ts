/**
 * constants/profile-config.ts
 *
 * Static UI configuration for the profile screen.
 * Extracted from app/(tabs)/profile.tsx and constants/profile-menu.ts
 * to remove hardcoded data from screen files.
 *
 * STAT VALUES are placeholders — replace with real API calls when a
 * user-stats endpoint is available. The icon, label, and color are
 * stable UI config; only `value` is a placeholder.
 *
 * MENU BADGE COUNTS are placeholders — replace with live counts from
 * the relevant service (NotificationStore, DealStore, etc.) when wired.
 */

import { Colors } from '@/constants/colors';

// ─── Profile stat card definitions ───────────────────────────────────────────
// `value` is a display placeholder shown until real data loads.
// Screens should replace these with values fetched from the relevant service.

export interface ProfileStat {
  icon:  string;
  label: string;
  color: string;
  /** Placeholder shown before real data loads. Replace with live value. */
  placeholder: string;
}

export const PROFILE_STATS: ProfileStat[] = [
  { icon: '🏠', label: 'Listings', color: Colors.primary,   placeholder: '—' },
  { icon: '🤝', label: 'Deals',    color: '#8B5CF6',        placeholder: '—' },
  { icon: '⭐', label: 'Rating',   color: Colors.gold,      placeholder: '—' },
  { icon: '❤️', label: 'Saved',    color: Colors.danger,    placeholder: '—' },
];

// ─── Menu badge placeholder counts ───────────────────────────────────────────
// These are static placeholders. Wire to live stores when available.

export const MENU_BADGE_COUNTS = {
  /** Replace with propertyService.getByOwner(userId).length */
  myListings:      null as string | null,
  /** Replace with a saved-properties store count */
  savedProperties: null as string | null,
  /** Replace with an applications store count */
  myApplications:  null as string | null,
  /** Replace with NotificationStore.getUnreadCount() */
  notifications:   null as string | null,
} as const;
