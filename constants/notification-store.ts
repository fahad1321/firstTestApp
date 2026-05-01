import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Types ────────────────────────────────────────────────────────────────────
export type NotifType =
  | 'message'
  | 'property_approved'
  | 'property_rejected'
  | 'property_pending'
  | 'verification'
  | 'system';

export interface AppNotification {
  id:        string;
  type:      NotifType;
  title:     string;
  body:      string;
  timestamp: string;   // ISO
  read:      boolean;
  archived:  boolean;  // moved to archive — not shown in main list
  meta?: {
    propertyId?: string;
    senderId?:   string;
    senderName?: string;
    stepId?:     string;
  };
}

export interface NotifPage {
  items:   AppNotification[];
  total:   number;
  hasMore: boolean;
  nextCursor: string | null;  // ISO timestamp of last item — use as `before` param
}

// ─── Storage keys ─────────────────────────────────────────────────────────────
const KEY_ACTIVE  = 'app_notifications_v2';   // unread + recent read (≤500)
const KEY_ARCHIVE = 'app_notifications_archive'; // older read notifications

// Active list cap — when exceeded, oldest read items are moved to archive
const ACTIVE_CAP  = 500;
// Archive cap — oldest items beyond this are permanently dropped
const ARCHIVE_CAP = 2000;

// ─── Internal helpers ─────────────────────────────────────────────────────────

function makeId(): string {
  return 'notif_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

async function _readActive(): Promise<AppNotification[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY_ACTIVE);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

async function _readArchive(): Promise<AppNotification[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY_ARCHIVE);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

async function _writeActive(list: AppNotification[]): Promise<void> {
  await AsyncStorage.setItem(KEY_ACTIVE, JSON.stringify(list));
}

async function _writeArchive(list: AppNotification[]): Promise<void> {
  await AsyncStorage.setItem(KEY_ARCHIVE, JSON.stringify(list.slice(0, ARCHIVE_CAP)));
}

// Move oldest read notifications from active → archive when active list is full
async function _archiveOldIfNeeded(active: AppNotification[]): Promise<AppNotification[]> {
  if (active.length <= ACTIVE_CAP) return active;

  // Sort: newest first. Keep all unread + newest read up to cap.
  const unread = active.filter(n => !n.read);
  const read   = active.filter(n => n.read).sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const keep    = [...unread, ...read.slice(0, ACTIVE_CAP - unread.length)];
  const archive = read.slice(ACTIVE_CAP - unread.length).map(n => ({ ...n, archived: true }));

  if (archive.length > 0) {
    const existing = await _readArchive();
    await _writeArchive([...archive, ...existing]);
  }

  return keep;
}

async function _push(notif: Omit<AppNotification, 'id' | 'timestamp' | 'read' | 'archived'>): Promise<void> {
  const all = await _readActive();
  all.unshift({
    ...notif,
    id:        makeId(),
    timestamp: new Date().toISOString(),
    read:      false,
    archived:  false,
  });
  const trimmed = await _archiveOldIfNeeded(all);
  await _writeActive(trimmed);
}

// ─── Time helpers ─────────────────────────────────────────────────────────────
export function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60_000)      return 'Just now';
  if (diff < 3_600_000)   return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000)  return `${Math.floor(diff / 3_600_000)}h ago`;
  if (diff < 172_800_000) return 'Yesterday';
  if (diff < 604_800_000) return `${Math.floor(diff / 86_400_000)} days ago`;
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function isToday(iso: string): boolean {
  const d = new Date(iso), now = new Date();
  return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
}

export function isYesterday(iso: string): boolean {
  const d = new Date(iso), y = new Date(Date.now() - 86_400_000);
  return d.getDate() === y.getDate() && d.getMonth() === y.getMonth() && d.getFullYear() === y.getFullYear();
}

// ─── NotificationStore ────────────────────────────────────────────────────────
export const NotificationStore = {

  // ── Paginated read (primary API) ──────────────────────────────────────────
  // limit:  how many items per page (default 20)
  // before: ISO timestamp cursor — return items older than this
  // includeArchived: also search the archive store
  async getPage(opts: {
    limit?:           number;
    before?:          string;
    includeArchived?: boolean;
  } = {}): Promise<NotifPage> {
    const { limit = 20, before, includeArchived = false } = opts;

    let items = await _readActive();
    if (includeArchived) {
      const arch = await _readArchive();
      items = [...items, ...arch];
    }

    // Sort newest first
    items = items.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    // Apply cursor
    if (before) {
      items = items.filter(n => n.timestamp < before);
    }

    const total   = items.length;
    const page    = items.slice(0, limit);
    const hasMore = total > limit;
    const nextCursor = hasMore ? page[page.length - 1].timestamp : null;

    return { items: page, total, hasMore, nextCursor };
  },

  // ── getAll — returns active list only (kept for backward compat) ──────────
  async getAll(): Promise<AppNotification[]> {
    return _readActive();
  },

  async getUnreadCount(): Promise<number> {
    const all = await _readActive();
    return all.filter(n => !n.read).length;
  },

  // ── Mark read ─────────────────────────────────────────────────────────────
  async markRead(id: string): Promise<void> {
    const all = await _readActive();
    const idx = all.findIndex(n => n.id === id);
    if (idx < 0) return;
    all[idx] = { ...all[idx], read: true };
    await _writeActive(all);
  },

  async markAllRead(): Promise<void> {
    const all = await _readActive();
    await _writeActive(all.map(n => ({ ...n, read: true })));
  },

  // ── Delete (active list only) ─────────────────────────────────────────────
  async remove(id: string): Promise<void> {
    const all = await _readActive();
    await _writeActive(all.filter(n => n.id !== id));
  },

  async clearAll(): Promise<void> {
    await AsyncStorage.multiRemove([KEY_ACTIVE, KEY_ARCHIVE]);
  },

  // ── Archive management ────────────────────────────────────────────────────
  async getArchivePage(opts: { limit?: number; before?: string } = {}): Promise<NotifPage> {
    return NotificationStore.getPage({ ...opts, includeArchived: true });
  },

  async clearArchive(): Promise<void> {
    await AsyncStorage.removeItem(KEY_ARCHIVE);
  },

  // ── Trigger: new message received ─────────────────────────────────────────
  async onNewMessage(params: {
    senderName: string;
    senderId:   string;
    text:       string;
    isBroadcast?: boolean;
  }): Promise<void> {
    await _push({
      type:  'message',
      title: params.isBroadcast ? '📢 Broadcast Message' : '💬 New Message',
      body:  `${params.senderName}: ${params.text.slice(0, 80)}${params.text.length > 80 ? '…' : ''}`,
      meta:  { senderId: params.senderId, senderName: params.senderName },
    });
  },

  async onPropertyApproved(params: { propertyId: string; propertyTitle: string }): Promise<void> {
    await _push({
      type:  'property_approved',
      title: '✅ Listing Approved',
      body:  `Your property "${params.propertyTitle}" is now live on PropDeal.`,
      meta:  { propertyId: params.propertyId },
    });
  },

  async onPropertyRejected(params: { propertyId: string; propertyTitle: string }): Promise<void> {
    await _push({
      type:  'property_rejected',
      title: '❌ Listing Rejected',
      body:  `Your property "${params.propertyTitle}" was not approved. Contact support for details.`,
      meta:  { propertyId: params.propertyId },
    });
  },

  async onPropertySubmitted(params: { propertyId: string; propertyTitle: string }): Promise<void> {
    await _push({
      type:  'property_pending',
      title: '🕒 Listing Under Review',
      body:  `"${params.propertyTitle}" has been submitted and is awaiting admin approval.`,
      meta:  { propertyId: params.propertyId },
    });
  },

  async onVerificationUpdate(params: {
    stepId:    string;
    stepLabel: string;
    status:    'completed' | 'pending';
  }): Promise<void> {
    const done = params.status === 'completed';
    await _push({
      type:  'verification',
      title: done ? '🛡️ Verification Complete' : '🕒 Verification Submitted',
      body:  done
        ? `Your ${params.stepLabel} has been verified successfully.`
        : `Your ${params.stepLabel} has been submitted and is under review.`,
      meta:  { stepId: params.stepId },
    });
  },

  async onAccountApproved(): Promise<void> {
    await _push({
      type:  'system',
      title: '🎉 Account Activated',
      body:  'Your PropDeal account has been approved. You can now list properties and contact agents.',
    });
  },

  async onAccountBlocked(): Promise<void> {
    await _push({
      type:  'system',
      title: '⛔ Account Suspended',
      body:  'Your account has been suspended. Please contact support for assistance.',
    });
  },
};
