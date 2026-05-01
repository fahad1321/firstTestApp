/**
 * ChatService — single authoritative chat service for PropDeal.
 *
 * Real-time strategy:
 *   USE_FIRESTORE = true  → Firestore onSnapshot (zero polling, multi-device)
 *   USE_FIRESTORE = false → setInterval polling against ChatApiClient (mock/REST)
 *
 * Screen code and hooks import ChatService only — never DbChat or ChatStore directly.
 * Switching modes requires only flipping API_CONFIG.USE_FIRESTORE.
 */

import { API_CONFIG, api, ok, err, type ApiResponse } from './api-client';
import { ChatStore, type ChatMessage, type Conversation, type MessageRole } from '@/constants/chat-store';
import { ChatApiClient } from '@/constants/chat-api-client';
import { DbChat }        from '@/services/firestore/db-chat';
import { FIREBASE_READY } from '@/services/firebase';

// ─── Connection state ─────────────────────────────────────────────────────────

export type ConnectionState = 'online' | 'offline' | 'reconnecting';

type ConnectionListener = (state: ConnectionState) => void;

const _connectionListeners = new Set<ConnectionListener>();
let _connectionState: ConnectionState = 'online';

function _setConnectionState(state: ConnectionState) {
  if (_connectionState === state) return;
  _connectionState = state;
  _connectionListeners.forEach(fn => fn(state));
}

// ─── Polling registry (mock/REST mode only) ───────────────────────────────────

interface PollEntry {
  intervalId:  ReturnType<typeof setInterval> | null;
  timeoutId:   ReturnType<typeof setTimeout>  | null;
  failCount:   number;
  lastMsgTime: string | null;
}

const _polls = new Map<string, PollEntry>();

function _clearPoll(key: string) {
  const entry = _polls.get(key);
  if (!entry) return;
  if (entry.intervalId !== null) clearInterval(entry.intervalId);
  if (entry.timeoutId  !== null) clearTimeout(entry.timeoutId);
  _polls.delete(key);
}

function _backoffMs(failCount: number, baseMs: number): number {
  return Math.min(baseMs * Math.pow(2, failCount), 30_000);
}

// ─── Typing indicator registry ────────────────────────────────────────────────

type TypingListener = (isTyping: boolean) => void;
const _typingListeners = new Map<string, TypingListener>();
const _typingTimeouts  = new Map<string, ReturnType<typeof setTimeout>>();

// ─── Input types ──────────────────────────────────────────────────────────────

export interface SendMessageInput {
  senderId:   string;
  senderRole: MessageRole;
  senderName: string;
  receiverId: string;
  text:       string;
}

const _fs = () => API_CONFIG.USE_FIRESTORE && FIREBASE_READY;

// ─── ChatService ──────────────────────────────────────────────────────────────

export const ChatService = {

  // ── Connection state ───────────────────────────────────────────────────────

  getConnectionState(): ConnectionState { return _connectionState; },

  onConnectionChange(listener: ConnectionListener): () => void {
    _connectionListeners.add(listener);
    return () => _connectionListeners.delete(listener);
  },

  // ── Send message ──────────────────────────────────────────────────────────

  async sendMessage(params: SendMessageInput): Promise<ChatMessage | null> {
    if (_fs()) {
      const msg = await DbChat.sendMessage(params);
      _setConnectionState('online');
      return msg;
    }
    if (API_CONFIG.USE_MOCK) {
      const res = await ChatApiClient.sendMessage(params);
      if (!res.ok || !res.data) return null;
      const msg = res.data;
      setTimeout(async () => {
        await ChatApiClient.updateMessageStatus({
          messageId:     msg.id,
          status:        'delivered',
          requesterId:   params.senderId,
          requesterRole: params.senderRole,
        });
      }, 800);
      return msg;
    }
    const res = await api.post<ChatMessage>('/messages', params);
    return res.data ?? null;
  },

  // ── Broadcast ─────────────────────────────────────────────────────────────

  async broadcast(params: { senderId: string; senderName: string; text: string }): Promise<ChatMessage | null> {
    if (_fs())              return DbChat.broadcast(params);
    if (API_CONFIG.USE_MOCK) {
      const res = await ChatApiClient.broadcast(params);
      return res.ok ? (res.data ?? null) : null;
    }
    const res = await api.post<ChatMessage>('/messages/broadcast', params);
    return res.data ?? null;
  },

  // ── Get conversation messages (one-shot) ──────────────────────────────────

  async getConversation(
    myId:           string,
    otherId:        string,
    role:           MessageRole,
    includeDeleted = false,
  ): Promise<ChatMessage[]> {
    if (_fs())              return DbChat.getConversation(myId, otherId, role);
    if (API_CONFIG.USE_MOCK) {
      const res = await ChatApiClient.fetchMessages({ myId, otherId, role });
      return res.ok ? (res.data ?? []) : [];
    }
    const url = `/messages/conversation?userA=${myId}&userB=${otherId}${includeDeleted ? '&includeDeleted=true' : ''}`;
    const res = await api.get<ChatMessage[]>(url);
    return res.data ?? [];
  },

  // ── Get conversations list (one-shot) ─────────────────────────────────────

  async getConversations(myId: string, role: MessageRole): Promise<Conversation[]> {
    if (_fs())              return DbChat.getConversations(myId, role);
    if (API_CONFIG.USE_MOCK) {
      const res = await ChatApiClient.fetchConversations(myId, role);
      return res.ok ? (res.data ?? []) : [];
    }
    const res = await api.get<Conversation[]>(`/conversations?userId=${myId}`);
    return res.data ?? [];
  },

  async getAllConversations(): Promise<ApiResponse<Conversation[]>> {
    if (_fs())              return ok(await DbChat.getConversations('', 'admin'));
    if (API_CONFIG.USE_MOCK) return ok(await ChatStore.getAllConversations());
    return api.get<Conversation[]>('/admin/conversations');
  },

  // ── Mark conversation read ────────────────────────────────────────────────

  async markConversationRead(convId: string, myId: string, otherId: string): Promise<void> {
    if (_fs()) { await DbChat.markRead(convId, myId, otherId); return; }
    if (API_CONFIG.USE_MOCK) { await ChatApiClient.markRead(convId, myId, otherId); return; }
    await api.patch(`/conversations/${convId}/read`, { userId: myId });
  },

  // ── Delete message ────────────────────────────────────────────────────────

  async deleteMessage(messageId: string, requesterId: string, requesterRole: MessageRole): Promise<boolean> {
    if (_fs())              return DbChat.deleteMessage(messageId, requesterId, requesterRole);
    if (API_CONFIG.USE_MOCK) {
      const res = await ChatApiClient.deleteMessage(messageId, requesterId, requesterRole);
      return res.ok;
    }
    const res = await api.delete<void>(`/messages/${messageId}`);
    return res.error === null;
  },

  // ── Edit message ──────────────────────────────────────────────────────────

  async editMessage(messageId: string, newText: string, requesterId: string): Promise<boolean> {
    if (_fs())              return DbChat.editMessage(messageId, newText, requesterId);
    if (API_CONFIG.USE_MOCK) {
      const res = await ChatApiClient.editMessage(messageId, newText, requesterId);
      return res.ok;
    }
    const res = await api.patch<void>(`/messages/${messageId}`, { text: newText });
    return res.error === null;
  },

  // ── Get broadcasts ────────────────────────────────────────────────────────

  async getBroadcasts(): Promise<ChatMessage[]> {
    if (_fs())              return DbChat.getBroadcasts();
    if (API_CONFIG.USE_MOCK) {
      const res = await ChatApiClient.fetchBroadcasts();
      return res.ok ? (res.data ?? []) : [];
    }
    const res = await api.get<ChatMessage[]>('/messages/broadcasts');
    return res.data ?? [];
  },

  // ── Seed demo data ────────────────────────────────────────────────────────

  async seedIfEmpty(userId: string, userName: string): Promise<void> {
    if (API_CONFIG.USE_MOCK && !_fs()) {
      await ChatStore.seedIfEmpty(userId, userName);
    }
  },

  // ─── Real-time subscription ───────────────────────────────────────────────
  //
  // Firestore mode  → onSnapshot (instant, multi-device, no polling)
  // Mock/REST mode  → setInterval (3 s, single-device only)
  //
  // The onUpdate signature is identical in both modes.
  // Returns a cleanup function — call it in useEffect's return.

  startPolling(
    convId:    string,
    myId:      string,
    otherId:   string,
    role:      MessageRole,
    onUpdate:  (msgs: ChatMessage[]) => void,
    intervalMs = 3000,
  ): () => void {
    // ── Firestore real-time path ──────────────────────────────────────────
    if (_fs()) {
      _setConnectionState('online');
      const unsub = DbChat.subscribeToConversation(myId, otherId, role, (msgs) => {
        _setConnectionState('online');
        onUpdate(msgs);
      });
      return () => { unsub(); _setConnectionState('online'); };
    }

    // ── Polling path (mock / REST) ────────────────────────────────────────
    _clearPoll(convId);

    const entry: PollEntry = {
      intervalId: null, timeoutId: null, failCount: 0, lastMsgTime: null,
    };
    _polls.set(convId, entry);

    const seenIds = new Set<string>();
    // Local message cache — merged incrementally, never re-fetched in full
    let localMsgs: ChatMessage[] = [];

    const tick = async () => {
      try {
        // Fetch only the delta: messages newer than lastMsgTime.
        // First tick: lastMsgTime is null → returns full initial load (once only).
        // Every subsequent tick: returns only new/changed messages.
        const res = await ChatApiClient.fetchMessages({
          myId, otherId, role,
          after: entry.lastMsgTime ?? undefined,
        });

        if (!res.ok) throw new Error(res.error ?? 'poll failed');

        const incoming = res.data ?? [];

        if (incoming.length > 0) {
          // Advance cursor to the newest message timestamp
          entry.lastMsgTime = incoming[incoming.length - 1].timestamp;

          const fresh = incoming.filter(m => !seenIds.has(m.id));
          if (fresh.length > 0) {
            fresh.forEach(m => seenIds.add(m.id));
            if (localMsgs.length === 0) {
              // First tick: replace entire list
              localMsgs = [...incoming];
            } else {
              // Subsequent ticks: merge — update in-place or append
              for (const m of fresh) {
                const idx = localMsgs.findIndex(x => x.id === m.id);
                if (idx >= 0) localMsgs[idx] = m;  // edited / deleted update
                else localMsgs.push(m);             // new message
              }
            }
            onUpdate([...localMsgs]);
          }
        } else if (localMsgs.length === 0) {
          // First tick returned empty — conversation has no messages yet
          onUpdate([]);
        }
        // Empty delta + existing messages → nothing changed, skip re-render

        if (entry.failCount > 0) {
          entry.failCount = 0;
          _setConnectionState('online');
        }
      } catch {
        entry.failCount += 1;
        if (entry.failCount === 1) _setConnectionState('reconnecting');
        if (entry.failCount >= 5)  _setConnectionState('offline');

        if (entry.intervalId !== null) {
          clearInterval(entry.intervalId);
          entry.intervalId = null;
        }
        const delay = _backoffMs(entry.failCount, intervalMs);
        entry.timeoutId = setTimeout(() => {
          entry.failCount = Math.max(0, entry.failCount - 1);
          entry.intervalId = setInterval(tick, intervalMs);
        }, delay);
      }
    };

    tick();
    entry.intervalId = setInterval(tick, intervalMs);

    return () => { _clearPoll(convId); _setConnectionState('online'); };
  },

  stopPolling(convId: string): void { _clearPoll(convId); },

  // ─── Conversation list real-time subscription ─────────────────────────────

  startConversationListPolling(
    myId:      string,
    role:      MessageRole,
    onUpdate:  (convs: Conversation[]) => void,
    intervalMs = 5000,
  ): () => void {
    // ── Firestore real-time path ──────────────────────────────────────────
    if (_fs()) {
      const unsub = DbChat.subscribeToConversationList(myId, role, onUpdate);
      return () => unsub();
    }

    // ── Polling path ──────────────────────────────────────────────────────
    const key = `convlist_${myId}`;
    _clearPoll(key);

    const entry: PollEntry = {
      intervalId: null, timeoutId: null, failCount: 0, lastMsgTime: null,
    };
    _polls.set(key, entry);

    const tick = async () => {
      try {
        const convs = await ChatService.getConversations(myId, role);
        onUpdate(convs);
        if (entry.failCount > 0) {
          entry.failCount = 0;
          _setConnectionState('online');
        }
      } catch {
        entry.failCount += 1;
      }
    };

    tick();
    entry.intervalId = setInterval(tick, intervalMs);
    return () => _clearPoll(key);
  },

  // ─── Typing indicator ─────────────────────────────────────────────────────

  simulateTyping(convId: string, onTyping: TypingListener): () => void {
    _typingListeners.set(convId, onTyping);
    return () => {
      _typingListeners.delete(convId);
      const t = _typingTimeouts.get(convId);
      if (t) { clearTimeout(t); _typingTimeouts.delete(convId); }
    };
  },

  triggerTypingSimulation(convId: string, delayMs = 1200): void {
    const listener = _typingListeners.get(convId);
    if (!listener) return;
    const existing = _typingTimeouts.get(convId);
    if (existing) clearTimeout(existing);
    const startT = setTimeout(() => {
      listener(true);
      const stopT = setTimeout(() => {
        listener(false);
        _typingTimeouts.delete(convId);
      }, 2000 + Math.random() * 1000);
      _typingTimeouts.set(convId, stopT);
    }, delayMs);
    _typingTimeouts.set(convId, startT);
  },

  stopTypingSimulation(convId: string): void {
    const t = _typingTimeouts.get(convId);
    if (t) { clearTimeout(t); _typingTimeouts.delete(convId); }
    _typingListeners.get(convId)?.(false);
  },
};
