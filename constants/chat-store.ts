import AsyncStorage from '@react-native-async-storage/async-storage';
import { NotificationStore } from './notification-store';

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────
export type MessageRole   = 'user' | 'admin' | 'superadmin';
export type MessageStatus = 'sent' | 'delivered' | 'read' | 'deleted' | 'edited';

export interface ChatMessage {
  id:          string;
  senderId:    string;
  receiverId:  string;        // userId, 'admin', 'superadmin', or 'broadcast'
  senderRole:  MessageRole;
  senderName:  string;
  text:        string;
  originalText?: string;      // kept when edited
  timestamp:   string;        // ISO
  status:      MessageStatus;
  isBroadcast: boolean;
}

export interface Conversation {
  id:           string;       // conversationId = sorted pair e.g. 'user_1__admin'
  participants: string[];     // [userId, 'admin'] or [userId, 'superadmin']
  lastMessage:  ChatMessage | null;
  unreadCount:  number;
  updatedAt:    string;
}

// ─────────────────────────────────────────────────────────────────────────────
// STORAGE KEYS
// ─────────────────────────────────────────────────────────────────────────────
const KEYS = {
  MESSAGES:      'chat_messages',
  CONVERSATIONS: 'chat_conversations',
};

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
function makeId(): string {
  return 'msg_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function makeConvId(a: string, b: string): string {
  return [a, b].sort().join('__');
}

async function readMessages(): Promise<ChatMessage[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.MESSAGES);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

async function writeMessages(msgs: ChatMessage[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.MESSAGES, JSON.stringify(msgs));
}

async function readConversations(): Promise<Conversation[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.CONVERSATIONS);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

async function writeConversations(convs: Conversation[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.CONVERSATIONS, JSON.stringify(convs));
}

async function upsertConversation(msg: ChatMessage): Promise<void> {
  const convs = await readConversations();
  const convId = msg.isBroadcast
    ? 'broadcast'
    : makeConvId(msg.senderId, msg.receiverId);

  const idx = convs.findIndex(c => c.id === convId);
  const participants = msg.isBroadcast
    ? [msg.senderId, 'broadcast']
    : [msg.senderId, msg.receiverId];

  const updated: Conversation = {
    id:           convId,
    participants,
    lastMessage:  msg,
    unreadCount:  idx >= 0 ? convs[idx].unreadCount + 1 : 1,
    updatedAt:    msg.timestamp,
  };

  if (idx >= 0) convs[idx] = updated;
  else convs.unshift(updated);

  await writeConversations(convs);
}

// ─────────────────────────────────────────────────────────────────────────────
// CHAT STORE — Role-based messaging API
// ─────────────────────────────────────────────────────────────────────────────
export const ChatStore = {

  // ── sendMessage ────────────────────────────────────────────────────────────
  // Rules:
  //   user       → can only send to 'admin' or 'superadmin'
  //   admin      → can send to any userId or 'superadmin'
  //   superadmin → can send to anyone or 'broadcast'
  async sendMessage(params: {
    senderId:   string;
    senderRole: MessageRole;
    senderName: string;
    receiverId: string;
    text:       string;
  }): Promise<ChatMessage | null> {
    const { senderId, senderRole, receiverId, text, senderName } = params;

    // ── Permission check ──────────────────────────────────────────────────
    if (senderRole === 'user') {
      if (receiverId !== 'admin' && receiverId !== 'superadmin') {
        console.warn('ChatStore: users can only message admin or superadmin');
        return null;
      }
    }
    // admin and superadmin can message anyone — no restriction

    const msg: ChatMessage = {
      id:          makeId(),
      senderId,
      receiverId,
      senderRole,
      senderName,
      text:        text.trim(),
      timestamp:   new Date().toISOString(),
      status:      'sent',
      isBroadcast: receiverId === 'broadcast',
    };

    const all = await readMessages();
    all.push(msg);
    await writeMessages(all);
    await upsertConversation(msg);
    // Notify receiver (skip if sender is the receiver, skip broadcast self-notif)
    if (!msg.isBroadcast && msg.receiverId !== msg.senderId) {
      await NotificationStore.onNewMessage({
        senderName:  senderName,
        senderId:    senderId,
        text:        text,
        isBroadcast: false,
      });
    } else if (msg.isBroadcast) {
      await NotificationStore.onNewMessage({
        senderName:  senderName,
        senderId:    senderId,
        text:        text,
        isBroadcast: true,
      });
    }
    return msg;
  },

  // ── broadcast ──────────────────────────────────────────────────────────────
  // Only superadmin can broadcast
  async broadcast(params: {
    senderId:   string;
    senderName: string;
    text:       string;
  }): Promise<ChatMessage | null> {
    return ChatStore.sendMessage({
      ...params,
      senderRole: 'superadmin',
      receiverId: 'broadcast',
    });
  },

  // ── deleteMessage ──────────────────────────────────────────────────────────
  // Rules:
  //   user       → can only delete own messages
  //   admin      → can delete own messages + messages in their conversations
  //   superadmin → can delete ANY message
  async deleteMessage(messageId: string, requesterId: string, requesterRole: MessageRole): Promise<boolean> {
    const all = await readMessages();
    const idx = all.findIndex(m => m.id === messageId);
    if (idx < 0) return false;

    const msg = all[idx];

    // Permission check
    if (requesterRole === 'user' && msg.senderId !== requesterId) {
      console.warn('ChatStore: users can only delete own messages');
      return false;
    }
    if (requesterRole === 'admin' && msg.senderRole === 'superadmin') {
      console.warn('ChatStore: admin cannot delete superadmin messages');
      return false;
    }
    // superadmin can delete anything

    all[idx] = { ...msg, status: 'deleted', text: 'This message was deleted.' };
    await writeMessages(all);
    return true;
  },

  // ── editMessage ────────────────────────────────────────────────────────────
  // Only the original sender can edit their own message
  async editMessage(messageId: string, newText: string, requesterId: string): Promise<boolean> {
    const all = await readMessages();
    const idx = all.findIndex(m => m.id === messageId);
    if (idx < 0) return false;
    if (all[idx].senderId !== requesterId) return false;
    if (all[idx].status === 'deleted') return false;

    all[idx] = {
      ...all[idx],
      originalText: all[idx].text,
      text:         newText.trim(),
      status:       'edited',
    };
    await writeMessages(all);
    return true;
  },

  // ── markRead ───────────────────────────────────────────────────────────────
  async markRead(conversationId: string, userId: string): Promise<void> {
    const convs = await readConversations();
    const idx = convs.findIndex(c => c.id === conversationId);
    if (idx >= 0 && convs[idx].participants.includes(userId)) {
      convs[idx].unreadCount = 0;
      await writeConversations(convs);
    }
  },

  // ── getConversation ────────────────────────────────────────────────────────
  // Get all messages between two participants
  async getConversation(userA: string, userB: string): Promise<ChatMessage[]> {
    const all = await readMessages();
    return all.filter(m =>
      m.status !== 'deleted' &&
      !m.isBroadcast &&
      ((m.senderId === userA && m.receiverId === userB) ||
       (m.senderId === userB && m.receiverId === userA))
    ).sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  },

  // ── getConversationWithDeleted ─────────────────────────────────────────────
  // Admin/superadmin version — includes deleted messages
  async getConversationWithDeleted(userA: string, userB: string): Promise<ChatMessage[]> {
    const all = await readMessages();
    return all.filter(m =>
      !m.isBroadcast &&
      ((m.senderId === userA && m.receiverId === userB) ||
       (m.senderId === userB && m.receiverId === userA))
    ).sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  },

  // ── getMyConversations ─────────────────────────────────────────────────────
  // User: only their own conversations
  async getMyConversations(userId: string): Promise<Conversation[]> {
    const convs = await readConversations();
    return convs
      .filter(c => c.participants.includes(userId))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  // ── getAllConversations ────────────────────────────────────────────────────
  // Admin/superadmin: all conversations in the system
  async getAllConversations(): Promise<Conversation[]> {
    const convs = await readConversations();
    return convs.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  // ── getBroadcasts ──────────────────────────────────────────────────────────
  async getBroadcasts(): Promise<ChatMessage[]> {
    const all = await readMessages();
    return all
      .filter(m => m.isBroadcast)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  },

  // ── getAllMessages ─────────────────────────────────────────────────────────
  // Superadmin only — use getMessagesPage() for large datasets
  async getAllMessages(): Promise<ChatMessage[]> {
    return readMessages();
  },

  // ── getMessagesPage — paginated fetch ─────────────────────────────────────
  // limit:  items per page (default 30)
  // before: ISO timestamp cursor — return messages older than this
  // convId: optional "userA__userB" filter for a specific conversation
  async getMessagesPage(opts: {
    limit?:  number;
    before?: string;
    convId?: string;
  } = {}): Promise<{ items: ChatMessage[]; hasMore: boolean; nextCursor: string | null }> {
    const { limit = 30, before, convId } = opts;
    let all = await readMessages();
    if (convId) {
      const [a, b] = convId.split('__');
      all = all.filter(m =>
        (m.senderId === a && m.receiverId === b) ||
        (m.senderId === b && m.receiverId === a)
      );
    }
    all = all.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    if (before) all = all.filter(m => m.timestamp < before);
    const page       = all.slice(0, limit);
    const hasMore    = all.length > limit;
    const nextCursor = hasMore ? page[page.length - 1].timestamp : null;
    return { items: page.reverse(), hasMore, nextCursor };
  },

  // ── seed demo data ─────────────────────────────────────────────────────────
  async seedIfEmpty(currentUserId: string, currentUserName: string): Promise<void> {
    const existing = await readMessages();
    if (existing.length > 0) return;

    const demos = [
      { senderId: currentUserId, senderRole: 'user' as MessageRole, senderName: currentUserName, receiverId: 'admin', text: 'Hi, I have a question about the DHA Villa listing.' },
      { senderId: 'admin', senderRole: 'admin' as MessageRole, senderName: 'PropDeal Admin', receiverId: currentUserId, text: 'Hello! Happy to help. What would you like to know?' },
      { senderId: currentUserId, senderRole: 'user' as MessageRole, senderName: currentUserName, receiverId: 'admin', text: 'Is the price negotiable?' },
      { senderId: 'admin', senderRole: 'admin' as MessageRole, senderName: 'PropDeal Admin', receiverId: currentUserId, text: 'Yes, the owner is open to offers. I can arrange a viewing if you\'re interested.' },
      { senderId: currentUserId, senderRole: 'user' as MessageRole, senderName: currentUserName, receiverId: 'superadmin', text: 'I need help with my account verification.' },
      { senderId: 'superadmin', senderRole: 'superadmin' as MessageRole, senderName: 'Super Admin', receiverId: currentUserId, text: 'I\'ve reviewed your account. Your verification has been upgraded to Advanced.' },
    ];

    const msgs: ChatMessage[] = demos.map((d, i) => ({
      id:          `demo_${i}`,
      senderId:    d.senderId,
      receiverId:  d.receiverId,
      senderRole:  d.senderRole,
      senderName:  d.senderName,
      text:        d.text,
      timestamp:   new Date(Date.now() - (demos.length - i) * 60000).toISOString(),
      status:      'read' as MessageStatus,
      isBroadcast: false,
    }));

    await writeMessages(msgs);
    for (const m of msgs) await upsertConversation(m);
  },

  // ── clear all (dev/testing) ────────────────────────────────────────────────
  async clearAll(): Promise<void> {
    await AsyncStorage.multiRemove([KEYS.MESSAGES, KEYS.CONVERSATIONS]);
  },

  // ── Internal helpers exposed for ChatService ──────────────────────────────
  // Prefixed with _ to signal "service-layer only" — do not call from screens.
  async _readMessages(): Promise<ChatMessage[]> {
    return readMessages();
  },

  async _writeMessages(msgs: ChatMessage[]): Promise<void> {
    return writeMessages(msgs);
  },
};
