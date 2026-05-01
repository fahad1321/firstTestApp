/**
 * ChatApiClient — transport abstraction layer.
 *
 * ALL network calls go through here. Currently backed by ChatStore (local AsyncStorage).
 * To connect a real backend, replace each method body with fetch() / axios / socket.emit()
 * without touching ChatService, hooks, or screens.
 *
 * Future REST endpoints this maps to:
 *   POST   /api/v1/chat/messages
 *   GET    /api/v1/chat/messages?convId=&after=
 *   GET    /api/v1/chat/conversations?userId=
 *   PATCH  /api/v1/chat/messages/:id/status
 *   PATCH  /api/v1/chat/messages/:id
 *   DELETE /api/v1/chat/messages/:id
 *   POST   /api/v1/chat/broadcast
 *   GET    /api/v1/chat/broadcasts
 *
 * WebSocket events (future):
 *   EMIT   chat:send       → server
 *   ON     chat:message    ← server (new message)
 *   ON     chat:status     ← server (status update)
 *   ON     chat:typing     ← server (typing indicator)
 *   EMIT   chat:read       → server
 */

import {
  ChatStore,
  type ChatMessage,
  type Conversation,
  type MessageRole,
  type MessageStatus,
} from './chat-store';

// ─── Request / Response shapes (mirrors future REST API) ─────────────────────

export interface SendMessageRequest {
  senderId:   string;
  senderRole: MessageRole;
  senderName: string;
  receiverId: string;
  text:       string;
}

export interface PollRequest {
  myId:      string;
  otherId:   string;
  role:      MessageRole;
  /** ISO timestamp — only fetch messages newer than this (reduces payload) */
  after?:    string;
}

export interface StatusUpdateRequest {
  messageId:     string;
  status:        MessageStatus;
  requesterId:   string;
  requesterRole: MessageRole;
}

export interface ApiResponse<T> {
  ok:      boolean;
  data?:   T;
  error?:  string;
  /** Server timestamp for clock sync */
  ts:      string;
}

// ─── Client ───────────────────────────────────────────────────────────────────

export const ChatApiClient = {

  // ── POST /api/v1/chat/messages ────────────────────────────────────────────
  async sendMessage(req: SendMessageRequest): Promise<ApiResponse<ChatMessage>> {
    try {
      const msg = await ChatStore.sendMessage(req);
      if (!msg) return { ok: false, error: 'Permission denied', ts: _now() };
      return { ok: true, data: msg, ts: _now() };
    } catch (e) {
      return { ok: false, error: String(e), ts: _now() };
    }
  },

  // ── GET /api/v1/chat/messages?convId=&after= ──────────────────────────────
  async fetchMessages(req: PollRequest): Promise<ApiResponse<ChatMessage[]>> {
    try {
      const msgs = req.role === 'superadmin' || req.role === 'admin'
        ? await ChatStore.getConversationWithDeleted(req.myId, req.otherId)
        : await ChatStore.getConversation(req.myId, req.otherId);

      // If `after` is provided, only return newer messages (delta polling)
      const filtered = req.after
        ? msgs.filter(m => m.timestamp > req.after!)
        : msgs;

      return { ok: true, data: filtered, ts: _now() };
    } catch (e) {
      return { ok: false, error: String(e), ts: _now() };
    }
  },

  // ── GET /api/v1/chat/conversations?userId= ────────────────────────────────
  async fetchConversations(
    userId: string,
    role: MessageRole,
  ): Promise<ApiResponse<Conversation[]>> {
    try {
      const convs = role === 'user'
        ? await ChatStore.getMyConversations(userId)
        : await ChatStore.getAllConversations();
      return { ok: true, data: convs, ts: _now() };
    } catch (e) {
      return { ok: false, error: String(e), ts: _now() };
    }
  },

  // ── PATCH /api/v1/chat/messages/:id/status ────────────────────────────────
  async updateMessageStatus(req: StatusUpdateRequest): Promise<ApiResponse<void>> {
    try {
      const all = await ChatStore._readMessages();
      const idx = all.findIndex(m => m.id === req.messageId);
      if (idx < 0) return { ok: false, error: 'Message not found', ts: _now() };

      const order: MessageStatus[] = ['sent', 'delivered', 'read'];
      const cur  = order.indexOf(all[idx].status as MessageStatus);
      const next = order.indexOf(req.status);
      // Only advance forward
      if (next > cur) {
        all[idx] = { ...all[idx], status: req.status };
        await ChatStore._writeMessages(all);
      }
      return { ok: true, ts: _now() };
    } catch (e) {
      return { ok: false, error: String(e), ts: _now() };
    }
  },

  // ── PATCH /api/v1/chat/messages/:id (edit) ────────────────────────────────
  async editMessage(
    messageId: string,
    newText: string,
    requesterId: string,
  ): Promise<ApiResponse<void>> {
    try {
      const ok = await ChatStore.editMessage(messageId, newText, requesterId);
      return ok ? { ok: true, ts: _now() } : { ok: false, error: 'Not allowed', ts: _now() };
    } catch (e) {
      return { ok: false, error: String(e), ts: _now() };
    }
  },

  // ── DELETE /api/v1/chat/messages/:id ─────────────────────────────────────
  async deleteMessage(
    messageId: string,
    requesterId: string,
    requesterRole: MessageRole,
  ): Promise<ApiResponse<void>> {
    try {
      const ok = await ChatStore.deleteMessage(messageId, requesterId, requesterRole);
      return ok ? { ok: true, ts: _now() } : { ok: false, error: 'Not allowed', ts: _now() };
    } catch (e) {
      return { ok: false, error: String(e), ts: _now() };
    }
  },

  // ── POST /api/v1/chat/broadcast ───────────────────────────────────────────
  async broadcast(params: {
    senderId:   string;
    senderName: string;
    text:       string;
  }): Promise<ApiResponse<ChatMessage>> {
    try {
      const msg = await ChatStore.broadcast(params);
      if (!msg) return { ok: false, error: 'Permission denied', ts: _now() };
      return { ok: true, data: msg, ts: _now() };
    } catch (e) {
      return { ok: false, error: String(e), ts: _now() };
    }
  },

  // ── GET /api/v1/chat/broadcasts ───────────────────────────────────────────
  async fetchBroadcasts(): Promise<ApiResponse<ChatMessage[]>> {
    try {
      const msgs = await ChatStore.getBroadcasts();
      return { ok: true, data: msgs, ts: _now() };
    } catch (e) {
      return { ok: false, error: String(e), ts: _now() };
    }
  },

  // ── Mark conversation read ────────────────────────────────────────────────
  async markRead(convId: string, myId: string, otherId: string): Promise<ApiResponse<void>> {
    try {
      await ChatStore.markRead(convId, myId);
      // Advance all unread messages from other side to 'read'
      const all = await ChatStore._readMessages();
      let changed = false;
      const updated = all.map(m => {
        if (
          m.senderId === otherId &&
          m.receiverId === myId &&
          (m.status === 'sent' || m.status === 'delivered')
        ) {
          changed = true;
          return { ...m, status: 'read' as MessageStatus };
        }
        return m;
      });
      if (changed) await ChatStore._writeMessages(updated);
      return { ok: true, ts: _now() };
    } catch (e) {
      return { ok: false, error: String(e), ts: _now() };
    }
  },
};

function _now(): string {
  return new Date().toISOString();
}
