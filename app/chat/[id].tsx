import { useCallback, useRef } from 'react';
import { useFocusEffect } from 'expo-router';
import { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, StatusBar, KeyboardAvoidingView,
  Platform, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Colors, Radius, Shadow, Spacing } from '@/constants/colors';
import { useChat } from '@/hooks/use-chat';
import { type ChatMessage, type MessageStatus } from '@/constants/chat-store';

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getReceiverLabel(receiverId: string): string {
  if (receiverId === 'admin')      return '🛡️ PropDeal Admin';
  if (receiverId === 'superadmin') return '⭐ Super Admin';
  if (receiverId === 'broadcast')  return '📢 Broadcast — All Users';
  return `User ${receiverId.slice(-4)}`;
}

// ─── Status tick ──────────────────────────────────────────────────────────────
function StatusTick({ status }: { status: MessageStatus }) {
  if (status === 'deleted' || status === 'edited') return null;
  if (status === 'read')      return <Text style={tick.read}>✓✓</Text>;
  if (status === 'delivered') return <Text style={tick.delivered}>✓✓</Text>;
  return <Text style={tick.sent}>✓</Text>;
}
const tick = StyleSheet.create({
  sent:      { fontSize: 10, color: 'rgba(255,255,255,0.5)' },
  delivered: { fontSize: 10, color: 'rgba(255,255,255,0.75)' },
  read:      { fontSize: 10, color: '#93C5FD' },
});

// ─── Typing bubble ────────────────────────────────────────────────────────────
function TypingBubble() {
  return (
    <View style={styles.typingRow}>
      <View style={styles.msgAvatar}>
        <Text style={{ fontSize: 14 }}>🛡️</Text>
      </View>
      <View style={[styles.bubble, styles.bubbleOther, styles.typingBubble]}>
        <Text style={styles.typingDots}>• • •</Text>
      </View>
    </View>
  );
}

// ─── Connection banner ────────────────────────────────────────────────────────
function ConnectionBanner({ state }: { state: string }) {
  if (state === 'online') return null;
  const cfg = state === 'reconnecting'
    ? { bg: '#FEF3C7', text: '#92400E', label: '⟳ Reconnecting...' }
    : { bg: '#FEF2F2', text: '#991B1B', label: '⚠ No connection' };
  return (
    <View style={[styles.connBanner, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.connBannerText, { color: cfg.text }]}>{cfg.label}</Text>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function ChatScreen() {
  const { id: receiverId } = useLocalSearchParams<{ id: string }>();
  const [input, setInput] = useState('');
  const scrollRef = useRef<ScrollView>(null);

  const {
    messages, loading, sending, isTyping, connection,
    myId, myRole,
    send, deleteMsg, editMsg,
  } = useChat(receiverId);

  const isBroadcast = receiverId === 'broadcast';

  // Scroll to bottom when messages change
  useFocusEffect(useCallback(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 120);
  }, []));

  const handleSend = async () => {
    if (!input.trim() || sending) return;
    const text = input.trim();
    setInput('');
    await send(text);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const handleLongPress = (msg: ChatMessage) => {
    const canDelete =
      myRole === 'superadmin' ||
      (myRole === 'admin' && msg.senderRole !== 'superadmin') ||
      (myRole === 'user' && msg.senderId === myId);

    if (!canDelete) return;

    const options: any[] = [];

    if (msg.senderId === myId && msg.status !== 'deleted') {
      options.push({
        text: '✏️ Edit Message',
        onPress: () => editMsg(msg),
      });
    }

    if (canDelete && msg.status !== 'deleted') {
      options.push({
        text: '🗑 Delete Message',
        style: 'destructive',
        onPress: () => deleteMsg(msg),
      });
    }

    if (options.length === 0) return;
    options.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert('Message Options', undefined, options);
  };

  const isMe = (msg: ChatMessage) => msg.senderId === myId;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>

        {/* ── Header ── */}
        <View style={[styles.header, Shadow.sm]}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <View style={styles.headerAvatar}>
            <Text style={{ fontSize: 22 }}>
              {receiverId === 'admin' ? '🛡️'
               : receiverId === 'superadmin' ? '⭐'
               : receiverId === 'broadcast' ? '📢'
               : '👤'}
            </Text>
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.headerName}>{getReceiverLabel(receiverId)}</Text>
            <Text style={styles.headerSub}>
              {isBroadcast ? 'Broadcast to all users'
               : receiverId === 'admin' ? 'PropDeal Support'
               : receiverId === 'superadmin' ? 'Platform Administrator'
               : 'User'}
            </Text>
          </View>

          {/* Online dot — green when polling is active */}
          {!isBroadcast && !loading && connection === 'online' && (
            <View style={styles.onlineDot} />
          )}

          <View style={[styles.myRolePill, {
            backgroundColor: myRole === 'superadmin' ? '#FEF3C7'
                           : myRole === 'admin' ? '#ECFDF5' : '#EFF6FF',
          }]}>
            <Text style={[styles.myRoleText, {
              color: myRole === 'superadmin' ? '#92400E'
                   : myRole === 'admin' ? '#065F46' : '#1D4ED8',
            }]}>
              {myRole === 'superadmin' ? '⭐ Super Admin'
               : myRole === 'admin' ? '🛡️ Admin'
               : '👤 User'}
            </Text>
          </View>
        </View>

        {/* ── Connection banner ── */}
        <ConnectionBanner state={connection} />

        {/* ── Broadcast notice ── */}
        {isBroadcast && (
          <View style={styles.broadcastNotice}>
            <Text style={styles.broadcastNoticeText}>
              📢 This message will be sent to ALL users on the platform
            </Text>
          </View>
        )}

        {/* ── Messages ── */}
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color={Colors.primary} size="large" />
          </View>
        ) : (
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.messages}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}>

            {messages.length === 0 && (
              <View style={styles.emptyChat}>
                <Text style={styles.emptyChatIcon}>💬</Text>
                <Text style={styles.emptyChatText}>No messages yet</Text>
                <Text style={styles.emptyChatSub}>Send a message to start the conversation</Text>
              </View>
            )}

            {messages.map((msg) => {
              const mine    = isMe(msg);
              const deleted = msg.status === 'deleted';
              const edited  = msg.status === 'edited';

              return (
                <TouchableOpacity
                  key={msg.id}
                  activeOpacity={0.85}
                  onLongPress={() => handleLongPress(msg)}
                  style={[styles.msgRow, mine && styles.msgRowMe]}>

                  {!mine && (
                    <View style={styles.msgAvatar}>
                      <Text style={{ fontSize: 16 }}>
                        {msg.senderRole === 'superadmin' ? '⭐'
                         : msg.senderRole === 'admin' ? '🛡️'
                         : '👤'}
                      </Text>
                    </View>
                  )}

                  <View style={styles.bubbleWrap}>
                    {!mine && (
                      <Text style={styles.senderName}>{msg.senderName}</Text>
                    )}

                    <View style={[
                      styles.bubble,
                      mine ? styles.bubbleMe : styles.bubbleOther,
                      deleted && styles.bubbleDeleted,
                      msg.isBroadcast && styles.bubbleBroadcast,
                    ]}>
                      {msg.isBroadcast && !mine && (
                        <Text style={styles.broadcastLabel}>📢 Broadcast</Text>
                      )}
                      <Text style={[
                        styles.bubbleText,
                        mine && styles.bubbleTextMe,
                        deleted && styles.bubbleTextDeleted,
                      ]}>
                        {msg.text}
                      </Text>

                      <View style={styles.bubbleMeta}>
                        <Text style={[styles.bubbleTime, mine && styles.bubbleTimeMe]}>
                          {formatTime(msg.timestamp)}
                        </Text>
                        {edited && !deleted && (
                          <Text style={[styles.editedLabel, mine && { color: 'rgba(255,255,255,0.6)' }]}>
                            edited
                          </Text>
                        )}
                        {mine && !deleted && <StatusTick status={msg.status} />}
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}

            {/* Typing indicator */}
            {isTyping && <TypingBubble />}
          </ScrollView>
        )}

        {/* ── Input bar ── */}
        <View style={[styles.inputBar, Shadow.lg]}>
          <TextInput
            style={styles.textInput}
            placeholder={
              isBroadcast ? 'Type broadcast message...'
              : myRole === 'user' ? 'Message Admin...'
              : 'Type a message...'
            }
            placeholderTextColor={Colors.textLight}
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={1000}
          />
          <TouchableOpacity
            style={[styles.sendBtn, input.trim() && styles.sendBtnActive]}
            onPress={handleSend}
            disabled={!input.trim() || sending}
            activeOpacity={0.85}>
            {sending
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={styles.sendIcon}>➤</Text>
            }
          </TouchableOpacity>
        </View>

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },

  header: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#fff', paddingHorizontal: Spacing.md, paddingVertical: 12,
  },
  backBtn:  { padding: 4 },
  backIcon: { fontSize: 22, color: Colors.text, fontWeight: '700' },
  headerAvatar: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: Colors.borderLight,
    alignItems: 'center', justifyContent: 'center',
  },
  headerInfo: { flex: 1, minWidth: 0 },
  headerName: { fontSize: 15, fontWeight: '800', color: Colors.text },
  headerSub:  { fontSize: 11, color: Colors.textSub, marginTop: 1 },

  onlineDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: '#10B981', flexShrink: 0,
  },

  myRolePill: { borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 3 },
  myRoleText: { fontSize: 10, fontWeight: '800' },

  // Connection banner
  connBanner: {
    paddingHorizontal: Spacing.md, paddingVertical: 6,
    alignItems: 'center',
  },
  connBannerText: { fontSize: 12, fontWeight: '700' },

  broadcastNotice: {
    backgroundColor: '#FEF3C7', paddingHorizontal: Spacing.md, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: '#FDE68A',
  },
  broadcastNoticeText: { fontSize: 12, color: '#92400E', fontWeight: '600', textAlign: 'center' },

  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  messages: { padding: Spacing.md, paddingBottom: 8, gap: 4 },

  emptyChat:     { alignItems: 'center', paddingTop: 60, gap: 8 },
  emptyChatIcon: { fontSize: 48 },
  emptyChatText: { fontSize: 16, fontWeight: '700', color: Colors.text },
  emptyChatSub:  { fontSize: 13, color: Colors.textSub, textAlign: 'center' },

  msgRow:   { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 8 },
  msgRowMe: { flexDirection: 'row-reverse' },

  msgAvatar: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: Colors.borderLight,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 4, flexShrink: 0,
  },

  bubbleWrap: { maxWidth: '75%' },
  senderName: { fontSize: 11, color: Colors.textSub, fontWeight: '600', marginBottom: 3, marginLeft: 4 },

  bubble:          { borderRadius: 18, padding: 12, paddingBottom: 8 },
  bubbleOther: {
    backgroundColor: '#fff', borderBottomLeftRadius: 4,
    shadowColor: '#0F172A', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  bubbleMe:        { backgroundColor: Colors.primary, borderBottomRightRadius: 4 },
  bubbleDeleted:   { backgroundColor: Colors.borderLight, borderWidth: 1, borderColor: Colors.border },
  bubbleBroadcast: { backgroundColor: '#FFFBEB', borderWidth: 1.5, borderColor: '#FDE68A' },

  broadcastLabel: { fontSize: 10, fontWeight: '800', color: '#D97706', marginBottom: 4 },

  bubbleText:        { fontSize: 14, color: Colors.text, lineHeight: 20 },
  bubbleTextMe:      { color: '#fff' },
  bubbleTextDeleted: { color: Colors.textLight, fontStyle: 'italic' },

  bubbleMeta:   { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, justifyContent: 'flex-end' },
  bubbleTime:   { fontSize: 10, color: Colors.textLight },
  bubbleTimeMe: { color: 'rgba(255,255,255,0.65)' },
  editedLabel:  { fontSize: 10, color: Colors.textLight, fontStyle: 'italic' },

  // Typing bubble
  typingRow:   { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 8 },
  typingBubble:{ paddingVertical: 10, paddingHorizontal: 14 },
  typingDots:  { fontSize: 16, color: Colors.textSub, letterSpacing: 2 },

  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 10,
    backgroundColor: '#fff', paddingHorizontal: Spacing.md, paddingVertical: 10,
    paddingBottom: Platform.OS === 'android' ? 10 : 20,
  },
  textInput: {
    flex: 1, backgroundColor: Colors.borderLight, borderRadius: 22,
    paddingHorizontal: 16, paddingVertical: 10, fontSize: 14,
    color: Colors.text, maxHeight: 100,
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: Colors.border, alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  sendBtnActive: { backgroundColor: Colors.primary },
  sendIcon:      { color: '#fff', fontSize: 16 },
});
