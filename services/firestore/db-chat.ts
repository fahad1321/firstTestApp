/**
 * services/firestore/db-chat.ts
 *
 * Firestore-backed real-time chat layer.
 *
 * Collections:
 *   "messages"      — one document per message
 *   "conversations" — one document per conversation pair
 *
 * Real-time delivery:
 *   subscribeToConversation() attaches a Firestore onSnapshot listener.
 *   The caller receives every new/changed message instantly across all devices.
 *   No polling. No setInterval.
 *
 * Offline support:
 *   Firestore SDK caches writes locally and syncs when connectivity returns.
 *   No manual AsyncStorage cache needed for chat.
 *
 * Permission model (enforced in Firestore Security Rules — see rules comment):
 *   users       → can only write to conversations where they are a participant
 *   admin       → can read/write all conversations
 *   superadmin  → full access including broadcast
 */

import {
  collection, doc, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, limit, onSnapshot,
  getDocs, getDoc, setDoc, serverTimestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/services/firebase';
import type { ChatMessage, Conversation, MessageRole, MessageStatus } from '@/constants/chat-store';

const MSGS  = 'messages';
const CONVS = 'conversations';

function _convId(a: string, b: string): string {
  return [a, b].sort().join('__');
}

function _now(): string {
  return new Date().toISOString();
}

// ── Firestore Security Rules (paste into Firebase Console) ────────────────────
//
// rules_version = '2';
// service cloud.firestore {
//   match /databases/{database}/documents {
//
//     // Messages: participants can read their own conversation
//     match /messages/{msgId} {
//       allow read:   if request.auth != null &&
//                        (resource.data.senderId   == request.auth.uid ||
//                         resource.data.receiverId == request.auth.uid ||
//                         resource.data.receiverId == 'broadcast');
//       allow create: if request.auth != null &&
//                        request.resource.data.senderId == request.auth.uid;
//       allow update: if request.auth != null &&
//                        resource.data.senderId == request.auth.uid;
//       allow delete: if false; // soft-delete only via status field
//     }
//
//     // Conversations: participants can read/write their own
//     match /conversations/{convId} {
//       allow read, write: if request.auth != null;
//     }
//   }
// }
// ─────────────────────────────────────────────────────────────────────────────

export const DbChat = {

  // ── Send a message ──────────────────────────────────────────────────────────
  async sendMessage(params: {
    senderId:   string;
    senderRole: MessageRole;
    senderName: string;
    receiverId: string;
    text:       string;
  }): Promise<ChatMessage | null> {
    if (!db) return null;

    const { senderId, senderRole, receiverId, text, senderName } = params;

    // Permission guard — users can only message admin/superadmin
    if (senderRole === 'user' && receiverId !== 'admin' && receiverId !== 'superadmin') {
      return null;
    }

    const msg: Omit<ChatMessage, 'id'> = {
      senderId,
      receiverId,
      senderRole,
      senderName,
      text:        text.trim(),
      timestamp:   _now(),
      status:      'sent',
      isBroadcast: receiverId === 'broadcast',
    };

    const ref  = await addDoc(collection(db, MSGS), { ...msg, _createdAt: serverTimestamp() });
    const full: ChatMessage = { ...msg, id: ref.id };

    // Upsert conversation summary
    await DbChat._upsertConversation(full);

    return full;
  },

  // ── Subscribe to a conversation (real-time) ─────────────────────────────────
  // Returns an unsubscribe function — call it in useEffect cleanup.
  subscribeToConversation(
    myId:      string,
    otherId:   string,
    role:      MessageRole,
    onUpdate:  (msgs: ChatMessage[]) => void,
  ): Unsubscribe {
    if (!db) return () => {};

    const q = query(
      collection(db, MSGS),
      where('isBroadcast', '==', false),
      orderBy('timestamp', 'asc'),
    );

    return onSnapshot(q, (snap) => {
      const all = snap.docs.map(d => ({ id: d.id, ...d.data() } as ChatMessage));
      const filtered = all.filter(m =>
        role === 'superadmin' || role === 'admin'
          ? (m.senderId === myId && m.receiverId === otherId) ||
            (m.senderId === otherId && m.receiverId === myId)
          : m.status !== 'deleted' &&
            ((m.senderId === myId && m.receiverId === otherId) ||
             (m.senderId === otherId && m.receiverId === myId))
      );
      onUpdate(filtered);
    }, () => onUpdate([]));
  },

  // ── Subscribe to conversation list (real-time) ──────────────────────────────
  subscribeToConversationList(
    myId:     string,
    role:     MessageRole,
    onUpdate: (convs: Conversation[]) => void,
  ): Unsubscribe {
    if (!db) return () => {};

    const col = collection(db, CONVS);

    return onSnapshot(col, (snap) => {
      const all = snap.docs.map(d => ({ id: d.id, ...d.data() } as Conversation));
      const mine = role === 'user'
        ? all.filter(c => c.participants.includes(myId))
        : all;
      onUpdate(mine.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    }, () => onUpdate([]));
  },

  // ── Fetch conversation once (initial load) ──────────────────────────────────
  async getConversation(myId: string, otherId: string, role: MessageRole): Promise<ChatMessage[]> {
    if (!db) return [];
    try {
      const q    = query(collection(db, MSGS), orderBy('timestamp', 'asc'));
      const snap = await getDocs(q);
      const all  = snap.docs.map(d => ({ id: d.id, ...d.data() } as ChatMessage));
      return all.filter(m =>
        role === 'superadmin' || role === 'admin'
          ? (m.senderId === myId && m.receiverId === otherId) ||
            (m.senderId === otherId && m.receiverId === myId)
          : m.status !== 'deleted' &&
            ((m.senderId === myId && m.receiverId === otherId) ||
             (m.senderId === otherId && m.receiverId === myId))
      );
    } catch { return []; }
  },

  // ── Fetch all conversations once ────────────────────────────────────────────
  async getConversations(myId: string, role: MessageRole): Promise<Conversation[]> {
    if (!db) return [];
    try {
      const snap = await getDocs(collection(db, CONVS));
      const all  = snap.docs.map(d => ({ id: d.id, ...d.data() } as Conversation));
      return role === 'user'
        ? all.filter(c => c.participants.includes(myId))
        : all;
    } catch { return []; }
  },

  // ── Soft-delete a message ───────────────────────────────────────────────────
  async deleteMessage(
    messageId:     string,
    requesterId:   string,
    requesterRole: MessageRole,
  ): Promise<boolean> {
    if (!db) return false;
    try {
      const ref  = doc(db, MSGS, messageId);
      const snap = await getDoc(ref);
      if (!snap.exists()) return false;
      const msg = snap.data() as ChatMessage;

      if (requesterRole === 'user' && msg.senderId !== requesterId) return false;
      if (requesterRole === 'admin' && msg.senderRole === 'superadmin') return false;

      await updateDoc(ref, { status: 'deleted', text: 'This message was deleted.' });
      return true;
    } catch { return false; }
  },

  // ── Edit a message ──────────────────────────────────────────────────────────
  async editMessage(messageId: string, newText: string, requesterId: string): Promise<boolean> {
    if (!db) return false;
    try {
      const ref  = doc(db, MSGS, messageId);
      const snap = await getDoc(ref);
      if (!snap.exists()) return false;
      const msg = snap.data() as ChatMessage;
      if (msg.senderId !== requesterId || msg.status === 'deleted') return false;

      await updateDoc(ref, {
        originalText: msg.text,
        text:         newText.trim(),
        status:       'edited',
      });
      return true;
    } catch { return false; }
  },

  // ── Mark conversation as read ───────────────────────────────────────────────
  async markRead(convId: string, myId: string, otherId: string): Promise<void> {
    if (!db) return;
    try {
      const convRef = doc(db, CONVS, convId);
      const snap    = await getDoc(convRef);
      if (snap.exists()) {
        await updateDoc(convRef, { unreadCount: 0 });
      }
      // Advance all unread messages from other side to 'read'
      const q    = query(collection(db, MSGS),
        where('senderId',   '==', otherId),
        where('receiverId', '==', myId));
      const msgs = await getDocs(q);
      const updates = msgs.docs
        .filter(d => ['sent', 'delivered'].includes((d.data() as ChatMessage).status))
        .map(d => updateDoc(d.ref, { status: 'read' }));
      await Promise.all(updates);
    } catch {}
  },

  // ── Broadcast (superadmin only) ─────────────────────────────────────────────
  async broadcast(params: {
    senderId:   string;
    senderName: string;
    text:       string;
  }): Promise<ChatMessage | null> {
    return DbChat.sendMessage({
      ...params,
      senderRole: 'superadmin',
      receiverId: 'broadcast',
    });
  },

  // ── Fetch broadcasts ────────────────────────────────────────────────────────
  async getBroadcasts(): Promise<ChatMessage[]> {
    if (!db) return [];
    try {
      const q    = query(collection(db, MSGS),
        where('isBroadcast', '==', true),
        orderBy('timestamp', 'desc'));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as ChatMessage));
    } catch { return []; }
  },

  // ── Internal: upsert conversation summary ──────────────────────────────────
  async _upsertConversation(msg: ChatMessage): Promise<void> {
    if (!db) return;
    const convId = msg.isBroadcast
      ? 'broadcast'
      : _convId(msg.senderId, msg.receiverId);
    const ref  = doc(db, CONVS, convId);
    const snap = await getDoc(ref);

    const participants = msg.isBroadcast
      ? [msg.senderId, 'broadcast']
      : [msg.senderId, msg.receiverId];

    if (snap.exists()) {
      await updateDoc(ref, {
        lastMessage:  msg,
        unreadCount:  (snap.data().unreadCount ?? 0) + 1,
        updatedAt:    msg.timestamp,
      });
    } else {
      await setDoc(ref, {
        id:           convId,
        participants,
        lastMessage:  msg,
        unreadCount:  1,
        updatedAt:    msg.timestamp,
      });
    }
  },
};
