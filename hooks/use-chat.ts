/**
 * hooks/use-chat.ts
 *
 * Production Firestore real-time chat hooks.
 * Uses onSnapshot — zero polling, instant cross-device delivery.
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import {
  collection, query, where, orderBy,
  onSnapshot, addDoc, updateDoc, doc,
  serverTimestamp, getDoc,
} from 'firebase/firestore';
import { db } from '@/services/firebase';
import { UserStore } from '@/constants/user-store';
import { getAdminSession } from '@/services/admin/admin-auth';
import type { ChatMessage, MessageRole, MessageStatus, Conversation } from '@/constants/chat-store';

// ── useChat — drop-in replacement for the hook used by app/chat/[id].tsx ──────

interface UseChatResult {
  messages:   ChatMessage[];
  loading:    boolean;
  sending:    boolean;
  isTyping:   boolean;
  connection: 'online' | 'offline' | 'reconnecting';
  myId:       string;
  myRole:     MessageRole;
  send:       (text: string) => Promise<void>;
  deleteMsg:  (msg: ChatMessage) => Promise<void>;
  editMsg:    (msg: ChatMessage) => void;
}

export function useChat(receiverId: string): UseChatResult {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [sending,  setSending]  = useState(false);
  const [myId,     setMyId]     = useState('');
  const [myRole,   setMyRole]   = useState<MessageRole>('user');
  const [myName,   setMyName]   = useState('');
  const unsubRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    (async () => {
      const user         = await UserStore.get();
      const adminSession = await getAdminSession();
      const role: MessageRole = adminSession
        ? (adminSession.user.role === 'superadmin' ? 'superadmin' : 'admin')
        : 'user';
      setMyId(user.id || 'guest');
      setMyRole(role);
      setMyName(user.name || 'User');
    })();
  }, []);

  useEffect(() => {
    if (!db || !myId || !receiverId) { setLoading(false); return; }
    setLoading(true);

    const q = query(
      collection(db, 'messages'),
      where('isBroadcast', '==', false),
      orderBy('timestamp', 'asc'),
    );

    unsubRef.current = onSnapshot(q, (snap) => {
      const all = snap.docs.map(d => ({ id: d.id, ...d.data() } as ChatMessage));
      setMessages(all.filter(m =>
        (m.senderId === myId && m.receiverId === receiverId) ||
        (m.senderId === receiverId && m.receiverId === myId),
      ));
      setLoading(false);
    }, () => setLoading(false));

    return () => { unsubRef.current?.(); };
  }, [myId, receiverId]);

  const send = useCallback(async (text: string) => {
    if (!db || !text.trim() || !myId) return;
    setSending(true);
    try {
      const msg = {
        senderId:    myId,
        receiverId,
        senderRole:  myRole,
        senderName:  myName,
        text:        text.trim(),
        status:      'sent' as MessageStatus,
        isBroadcast: receiverId === 'broadcast',
        timestamp:   new Date().toISOString(),
      };
      const ref      = await addDoc(collection(db, 'messages'), { ...msg, _createdAt: serverTimestamp() });
      const convId   = receiverId === 'broadcast' ? 'broadcast' : [myId, receiverId].sort().join('__');
      const convRef  = doc(db, 'conversations', convId);
      const convSnap = await getDoc(convRef);
      const full     = { ...msg, id: ref.id };
      if (convSnap.exists()) {
        await updateDoc(convRef, { lastMessage: full, unreadCount: (convSnap.data().unreadCount ?? 0) + 1, updatedAt: full.timestamp });
      } else {
        const { setDoc } = await import('firebase/firestore');
        await setDoc(convRef, { id: convId, participants: [myId, receiverId], lastMessage: full, unreadCount: 1, updatedAt: full.timestamp });
      }
    } finally {
      setSending(false);
    }
  }, [myId, receiverId, myRole, myName]);

  const deleteMsg = useCallback(async (msg: ChatMessage) => {
    if (!db) return;
    await updateDoc(doc(db, 'messages', msg.id), { status: 'deleted', text: 'This message was deleted.' });
  }, []);

  const editMsg = useCallback((msg: ChatMessage) => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { Alert } = require('react-native');
    Alert.prompt?.('Edit Message', undefined, async (newText: string) => {
      if (!newText?.trim() || !db) return;
      await updateDoc(doc(db, 'messages', msg.id), { text: newText.trim(), status: 'edited', originalText: msg.text });
    }, 'plain-text', msg.text);
  }, []);

  return { messages, loading, sending, isTyping: false, connection: 'online', myId, myRole, send, deleteMsg, editMsg };
}

// ── useConversation — lower-level hook ────────────────────────────────────────

export function useConversation(myId: string, otherId: string, myRole: MessageRole, myName: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    if (!db || !myId || !otherId) { setLoading(false); return; }
    setLoading(true);
    const q = query(collection(db, 'messages'), where('isBroadcast', '==', false), orderBy('timestamp', 'asc'));
    const unsub = onSnapshot(q, (snap) => {
      const all = snap.docs.map(d => ({ id: d.id, ...d.data() } as ChatMessage));
      setMessages(all.filter(m =>
        (m.senderId === myId && m.receiverId === otherId) ||
        (m.senderId === otherId && m.receiverId === myId),
      ));
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
  }, [myId, otherId]);

  const sendMessage = useCallback(async (text: string) => {
    if (!db || !text.trim()) return;
    const msg = { senderId: myId, receiverId: otherId, senderRole: myRole, senderName: myName, text: text.trim(), status: 'sent' as MessageStatus, isBroadcast: false, timestamp: new Date().toISOString() };
    await addDoc(collection(db, 'messages'), { ...msg, _createdAt: serverTimestamp() });
  }, [myId, otherId, myRole, myName]);

  const markRead = useCallback(async () => {
    if (!db) return;
    const convId = [myId, otherId].sort().join('__');
    const snap   = await getDoc(doc(db, 'conversations', convId));
    if (snap.exists()) await updateDoc(doc(db, 'conversations', convId), { unreadCount: 0 });
  }, [myId, otherId]);

  return { messages, loading, sendMessage, markRead };
}

// ── useConversationList ───────────────────────────────────────────────────────

export function useConversationList(myId: string, myRole: MessageRole) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading,       setLoading]       = useState(true);

  useEffect(() => {
    if (!db || !myId) { setLoading(false); return; }
    const q = query(collection(db, 'conversations'), orderBy('updatedAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      const all  = snap.docs.map(d => ({ id: d.id, ...d.data() } as Conversation));
      const mine = myRole === 'user' ? all.filter(c => c.participants.includes(myId)) : all;
      setConversations(mine);
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
  }, [myId, myRole]);

  return { conversations, loading };
}
