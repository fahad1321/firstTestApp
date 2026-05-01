/**
 * useChat — encapsulates all chat state, polling, typing, and connection logic.
 *
 * Screens import this hook and get back clean state + actions.
 * Zero polling / service calls in screen files.
 *
 * Usage:
 *   const { messages, send, deleteMsg, editMsg, isTyping, connection } = useChat(receiverId);
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { ChatService, type ConnectionState } from '@/services/chat-service';
import { UserStore } from '@/constants/user-store';
import { getAdminSession } from '@/services/admin/admin-auth';
import {
  type ChatMessage,
  type MessageRole,
  type MessageStatus,
} from '@/constants/chat-store';

// ─── Hook return type ─────────────────────────────────────────────────────────

export interface UseChatReturn {
  // State
  messages:    ChatMessage[];
  loading:     boolean;
  sending:     boolean;
  isTyping:    boolean;
  connection:  ConnectionState;

  // Identity
  myId:        string;
  myRole:      MessageRole;
  myName:      string;

  // Actions
  send:        (text: string) => Promise<void>;
  deleteMsg:   (msg: ChatMessage) => Promise<void>;
  editMsg:     (msg: ChatMessage) => void;
  markRead:    () => Promise<void>;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useChat(receiverId: string): UseChatReturn {
  const [messages,   setMessages]   = useState<ChatMessage[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [sending,    setSending]    = useState(false);
  const [isTyping,   setIsTyping]   = useState(false);
  const [connection, setConnection] = useState<ConnectionState>('online');
  const [myId,       setMyId]       = useState('');
  const [myRole,     setMyRole]     = useState<MessageRole>('user');
  const [myName,     setMyName]     = useState('User');

  const isBroadcast = receiverId === 'broadcast';
  const convId      = [myId, receiverId].sort().join('__');

  // Stable refs so callbacks don't go stale
  const myIdRef   = useRef(myId);
  const myRoleRef = useRef(myRole);
  const myNameRef = useRef(myName);
  useEffect(() => { myIdRef.current   = myId;   }, [myId]);
  useEffect(() => { myRoleRef.current = myRole; }, [myRole]);
  useEffect(() => { myNameRef.current = myName; }, [myName]);

  // ── Bootstrap: load user + messages + start polling ──────────────────────
  useEffect(() => {
    let cleanups: Array<() => void> = [];

    (async () => {
      const u = await UserStore.get();
      const id: string = u.id || 'guest';

      // MessageRole is a chat-layer concept sourced from the admin session,
      // never from isPremium or user.role. Regular app users are always 'user'.
      const adminSession = await getAdminSession();
      const role: MessageRole = adminSession
        ? (adminSession.user.role === 'superadmin' ? 'superadmin' : 'admin')
        : 'user';

      setMyId(id);
      setMyRole(role);
      setMyName(u.name);
      myIdRef.current   = id;
      myRoleRef.current = role;
      myNameRef.current = u.name;

      // Initial load
      const initial = isBroadcast
        ? await ChatService.getBroadcasts()
        : await ChatService.getConversation(id, receiverId, role);
      setMessages(initial);
      setLoading(false);

      if (!isBroadcast) {
        await ChatService.markConversationRead(convId, id, receiverId);
      }

      // Connection state listener
      cleanups.push(
        ChatService.onConnectionChange(setConnection)
      );

      if (!isBroadcast) {
        // Message polling
        cleanups.push(
          ChatService.startPolling(
            convId, id, receiverId, role,
            (updated) => setMessages(updated),
            3000,
          )
        );

        // Typing indicator simulation
        cleanups.push(
          ChatService.simulateTyping(convId, setIsTyping)
        );
      }
    })();

    return () => cleanups.forEach(fn => fn());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receiverId]);

  // ── send ──────────────────────────────────────────────────────────────────
  const send = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const id   = myIdRef.current;
    const role = myRoleRef.current;
    const name = myNameRef.current;

    if (role === 'user' && receiverId !== 'admin' && receiverId !== 'superadmin') {
      Alert.alert('Not allowed', 'You can only message Admin or Super Admin.');
      return;
    }

    setSending(true);

    const msg = await ChatService.sendMessage({
      senderId:   id,
      senderRole: role,
      senderName: name,
      receiverId,
      text:       trimmed,
    });

    if (msg) {
      // Optimistic append
      setMessages(prev => {
        const exists = prev.some(m => m.id === msg.id);
        return exists ? prev : [...prev, msg];
      });

      // Optimistic status: sent → delivered after ACK delay
      setTimeout(() => {
        setMessages(prev =>
          prev.map(m =>
            m.id === msg.id && m.status === 'sent'
              ? { ...m, status: 'delivered' as MessageStatus }
              : m
          )
        );
      }, 900);

      // Trigger typing simulation for the other side
      if (!isBroadcast) {
        ChatService.triggerTypingSimulation(convId);
      }
    }

    setSending(false);
  }, [sending, receiverId, convId, isBroadcast]);

  // ── deleteMsg ─────────────────────────────────────────────────────────────
  const deleteMsg = useCallback(async (msg: ChatMessage) => {
    const id   = myIdRef.current;
    const role = myRoleRef.current;

    const ok = await ChatService.deleteMessage(msg.id, id, role);
    if (ok) {
      setMessages(prev =>
        prev.map(m =>
          m.id === msg.id
            ? { ...m, status: 'deleted', text: 'This message was deleted.' }
            : m
        )
      );
    }
  }, []);

  // ── editMsg ───────────────────────────────────────────────────────────────
  const editMsg = useCallback((msg: ChatMessage) => {
    const id = myIdRef.current;
    if (msg.senderId !== id || msg.status === 'deleted') return;

    // Alert.prompt is iOS-only; on Android show a simple alert
    if (Platform.OS === 'ios') {
      Alert.prompt(
        'Edit Message',
        'Update your message:',
        async (newText) => {
          if (!newText?.trim()) return;
          const ok = await ChatService.editMessage(msg.id, newText, id);
          if (ok) {
            setMessages(prev =>
              prev.map(m =>
                m.id === msg.id
                  ? { ...m, text: newText.trim(), status: 'edited' as MessageStatus }
                  : m
              )
            );
          }
        },
        'plain-text',
        msg.text,
      );
    } else {
      // Android fallback: pre-fill input (caller handles UI)
      Alert.alert('Edit', 'Edit is available on iOS. Android support coming soon.');
    }
  }, []);

  // ── markRead ──────────────────────────────────────────────────────────────
  const markRead = useCallback(async () => {
    if (isBroadcast) return;
    await ChatService.markConversationRead(convId, myIdRef.current, receiverId);
  }, [convId, receiverId, isBroadcast]);

  return {
    messages, loading, sending, isTyping, connection,
    myId, myRole, myName,
    send, deleteMsg, editMsg, markRead,
  };
}
