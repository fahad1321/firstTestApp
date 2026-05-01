/**
 * services/notification-service.ts
 *
 * Business logic owner for in-app notifications.
 *
 * USE_MOCK = true  → NotificationStore (AsyncStorage, local inbox)
 * USE_MOCK = false → REST API  (production backend push + inbox)
 *
 * AsyncStorage role: local notification inbox cache.
 * In production, the server owns the authoritative notification list;
 * AsyncStorage is used only for offline display.
 */

import { API_CONFIG, api, ok, err, type ApiResponse } from './api-client';
import {
  NotificationStore,
  type AppNotification,
  type NotifPage,
  formatRelativeTime,
  isToday,
  isYesterday,
} from '@/constants/notification-store';

export type { AppNotification, NotifPage };
export { formatRelativeTime, isToday, isYesterday };

export const notificationService = {

  // ── getPage (paginated — primary read API) ─────────────────────────────────
  async getPage(opts: {
    limit?:           number;
    before?:          string;
    includeArchived?: boolean;
  } = {}): Promise<ApiResponse<NotifPage>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        return ok(await NotificationStore.getPage(opts));
      }
      const params = new URLSearchParams();
      if (opts.limit)           params.set('limit',           String(opts.limit));
      if (opts.before)          params.set('before',          opts.before);
      if (opts.includeArchived) params.set('includeArchived', 'true');
      return await api.get<NotifPage>(`/notifications?${params}`);
    } catch (e: any) {
      return err(e.message ?? 'Failed to load notifications');
    }
  },

  // ── getUnreadCount ─────────────────────────────────────────────────────────
  async getUnreadCount(): Promise<number> {
    try {
      if (API_CONFIG.USE_MOCK) {
        return NotificationStore.getUnreadCount();
      }
      const res = await api.get<{ count: number }>('/notifications/unread-count');
      return res.data?.count ?? 0;
    } catch {
      return 0;
    }
  },

  // ── markRead ───────────────────────────────────────────────────────────────
  async markRead(id: string): Promise<ApiResponse<void>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        await NotificationStore.markRead(id);
        return ok(undefined);
      }
      return await api.patch<void>(`/notifications/${id}/read`, {});
    } catch (e: any) {
      return err(e.message ?? 'Failed to mark notification read');
    }
  },

  // ── markAllRead ────────────────────────────────────────────────────────────
  async markAllRead(): Promise<ApiResponse<void>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        await NotificationStore.markAllRead();
        return ok(undefined);
      }
      return await api.patch<void>('/notifications/read-all', {});
    } catch (e: any) {
      return err(e.message ?? 'Failed to mark all notifications read');
    }
  },

  // ── remove ─────────────────────────────────────────────────────────────────
  async remove(id: string): Promise<ApiResponse<void>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        await NotificationStore.remove(id);
        return ok(undefined);
      }
      return await api.delete<void>(`/notifications/${id}`);
    } catch (e: any) {
      return err(e.message ?? 'Failed to delete notification');
    }
  },

  // ── Trigger helpers (write path — called by other services) ───────────────
  // In production these are server-side push events; in mock mode they write
  // directly to the local NotificationStore.
  async onNewMessage(params: { senderName: string; senderId: string; text: string; isBroadcast?: boolean }): Promise<void> {
    if (API_CONFIG.USE_MOCK) await NotificationStore.onNewMessage(params);
    // REST: server sends push notification — no client action needed
  },

  async onPropertyApproved(params: { propertyId: string; propertyTitle: string }): Promise<void> {
    if (API_CONFIG.USE_MOCK) await NotificationStore.onPropertyApproved(params);
  },

  async onPropertyRejected(params: { propertyId: string; propertyTitle: string }): Promise<void> {
    if (API_CONFIG.USE_MOCK) await NotificationStore.onPropertyRejected(params);
  },

  async onPropertySubmitted(params: { propertyId: string; propertyTitle: string }): Promise<void> {
    if (API_CONFIG.USE_MOCK) await NotificationStore.onPropertySubmitted(params);
  },

  async onVerificationUpdate(params: { stepId: string; stepLabel: string; status: 'completed' | 'pending' }): Promise<void> {
    if (API_CONFIG.USE_MOCK) await NotificationStore.onVerificationUpdate(params);
  },

  async onAccountApproved(): Promise<void> {
    if (API_CONFIG.USE_MOCK) await NotificationStore.onAccountApproved();
  },

  async onAccountBlocked(): Promise<void> {
    if (API_CONFIG.USE_MOCK) await NotificationStore.onAccountBlocked();
  },
};
