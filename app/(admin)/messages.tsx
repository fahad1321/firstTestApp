import { AdminShell } from '@/components/admin-shell';
import { ChatStore, type Conversation, type ChatMessage } from '@/constants/chat-store';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, TextInput, Alert, ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';

const T = {
  bg: '#F7F8FA', surface: '#FFFFFF', border: '#EAECF0', borderLight: '#F2F4F7',
  text: '#101828', textSub: '#475467', textMuted: '#98A2B3',
  primary: '#2563EB', primaryBg: '#EFF6FF',
  green: '#12B76A', greenBg: '#ECFDF3', greenText: '#027A48',
  amber: '#F79009', amberBg: '#FFFAEB', amberText: '#B54708',
  red: '#F04438', redBg: '#FEF3F2',
};

function formatTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 60000)    return 'Just now';
  if (diff < 3600000)  return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

const ROLE_COLOR: Record<string, string> = { user: '#1D4ED8', admin: '#027A48', superadmin: '#B54708' };
const ROLE_BG:    Record<string, string> = { user: T.primaryBg, admin: T.greenBg, superadmin: T.amberBg };

export default function AdminMessagesScreen() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected,      setSelected]      = useState<Conversation | null>(null);
  const [messages,      setMessages]      = useState<ChatMessage[]>([]);
  const [input,         setInput]         = useState('');
  const [loading,       setLoading]       = useState(true);
  const [sending,       setSending]       = useState(false);
  const [broadcastText, setBroadcastText] = useState('');
  const [showBroadcast, setShowBroadcast] = useState(false);

  const ADMIN_ID   = 'admin';
  const ADMIN_ROLE = 'admin' as const;
  const ADMIN_NAME = 'PropDeal Admin';

  useFocusEffect(useCallback(() => {
    ChatStore.getAllConversations().then(convs => {
      setConversations(convs);
      setLoading(false);
    });
  }, []));

  const openConversation = async (conv: Conversation) => {
    setSelected(conv);
    const other = conv.participants.find(p => p !== ADMIN_ID) ?? '';
    const msgs  = await ChatStore.getConversationWithDeleted(ADMIN_ID, other);
    setMessages(msgs);
    await ChatStore.markRead(conv.id, ADMIN_ID);
  };

  const sendReply = async () => {
    if (!input.trim() || !selected || sending) return;
    const other = selected.participants.find(p => p !== ADMIN_ID) ?? '';
    setSending(true);
    const msg = await ChatStore.sendMessage({
      senderId: ADMIN_ID, senderRole: ADMIN_ROLE, senderName: ADMIN_NAME,
      receiverId: other, text: input.trim(),
    });
    if (msg) {
      setMessages(prev => [...prev, msg]);
      setInput('');
      const convs = await ChatStore.getAllConversations();
      setConversations(convs);
    }
    setSending(false);
  };

  const deleteMsg = async (msg: ChatMessage) => {
    Alert.alert('Delete Message', 'Remove this message?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await ChatStore.deleteMessage(msg.id, ADMIN_ID, ADMIN_ROLE);
        setMessages(prev => prev.map(m => m.id === msg.id
          ? { ...m, status: 'deleted', text: 'This message was deleted.' } : m));
      }},
    ]);
  };

  const sendBroadcast = async () => {
    if (!broadcastText.trim()) return;
    Alert.alert('Send Broadcast', `Send "${broadcastText}" to ALL users?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Send to All', onPress: async () => {
        await ChatStore.broadcast({ senderId: ADMIN_ID, senderName: ADMIN_NAME, text: broadcastText.trim() });
        setBroadcastText('');
        setShowBroadcast(false);
        Alert.alert('✅ Broadcast Sent', 'Your message has been sent to all users.');
        const convs = await ChatStore.getAllConversations();
        setConversations(convs);
      }},
    ]);
  };

  const stats = {
    total:     conversations.length,
    unread:    conversations.reduce((s, c) => s + c.unreadCount, 0),
    broadcast: conversations.filter(c => c.id === 'broadcast').length,
  };

  return (
    <AdminShell title="Messages" active="messages">
      <View style={styles.root}>

        {/* Stats */}
        <View style={styles.statsRow}>
          {[
            { label: 'Conversations', value: stats.total,     color: T.primary, bg: T.primaryBg },
            { label: 'Unread',        value: stats.unread,    color: T.red,     bg: '#FEF3F2'   },
            { label: 'Broadcasts',    value: stats.broadcast, color: T.amber,   bg: T.amberBg   },
          ].map(s => (
            <View key={s.label} style={styles.statCard}>
              <View style={[styles.statDotWrap, { backgroundColor: s.bg }]}>
                <View style={[styles.statDot, { backgroundColor: s.color }]} />
              </View>
              <Text style={[styles.statVal, { color: s.color }]}>{s.value}</Text>
              <Text style={styles.statLbl}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Broadcast */}
        {showBroadcast ? (
          <View style={styles.broadcastPanel}>
            <Text style={styles.broadcastTitle}>📢 Broadcast to All Users</Text>
            <TextInput
              style={styles.broadcastInput}
              placeholder="Type your broadcast message..."
              placeholderTextColor={T.textMuted}
              value={broadcastText}
              onChangeText={setBroadcastText}
              multiline maxLength={500}
            />
            <View style={styles.broadcastActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowBroadcast(false)}>
                <Text style={styles.cancelBtnTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.sendBroadcastBtn, !broadcastText.trim() && { opacity: 0.5 }]}
                onPress={sendBroadcast} disabled={!broadcastText.trim()}>
                <Text style={styles.sendBroadcastBtnTxt}>📢 Send to All</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity style={styles.broadcastTrigger} onPress={() => setShowBroadcast(true)}>
            <View style={styles.broadcastTriggerIcon}>
              <Text style={{ fontSize: 16 }}>📢</Text>
            </View>
            <Text style={styles.broadcastTriggerTxt}>Send Broadcast to All Users</Text>
            <Text style={styles.broadcastTriggerArrow}>→</Text>
          </TouchableOpacity>
        )}

        {/* Main panel */}
        <View style={styles.panel}>

          {/* Conversation list */}
          <View style={styles.convList}>
            <Text style={styles.panelTitle}>Conversations</Text>
            {loading ? (
              <ActivityIndicator color={T.primary} style={{ marginTop: 20 }} />
            ) : conversations.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyIcon}>💬</Text>
                <Text style={styles.emptyTxt}>No conversations yet</Text>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {conversations.map(conv => {
                  const isSelected = selected?.id === conv.id;
                  const lastMsg    = conv.lastMessage;
                  const other      = conv.participants.find(p => p !== ADMIN_ID) ?? '';
                  const label      = other === 'broadcast' ? '📢 Broadcast'
                                   : other === 'superadmin' ? '⭐ Super Admin'
                                   : other === 'admin' ? '🛡️ Admin'
                                   : `👤 User ${other.slice(-4)}`;
                  return (
                    <TouchableOpacity
                      key={conv.id}
                      style={[styles.convItem, isSelected && styles.convItemActive]}
                      onPress={() => openConversation(conv)}
                      activeOpacity={0.8}>
                      <View style={[styles.convAvatar, isSelected && { backgroundColor: T.primaryBg }]}>
                        <Text style={{ fontSize: 16 }}>
                          {other === 'broadcast' ? '📢' : other === 'superadmin' ? '⭐' : '👤'}
                        </Text>
                      </View>
                      <View style={styles.convInfo}>
                        <Text style={[styles.convName, isSelected && { color: T.primary, fontWeight: '700' }]} numberOfLines={1}>
                          {label}
                        </Text>
                        {lastMsg && (
                          <Text style={styles.convLast} numberOfLines={1}>
                            {lastMsg.status === 'deleted' ? '🚫 Deleted' : lastMsg.text}
                          </Text>
                        )}
                      </View>
                      <View style={styles.convRight}>
                        {lastMsg && <Text style={styles.convTime}>{formatTime(lastMsg.timestamp)}</Text>}
                        {conv.unreadCount > 0 && (
                          <View style={styles.unreadBadge}>
                            <Text style={styles.unreadBadgeTxt}>{conv.unreadCount}</Text>
                          </View>
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
          </View>

          {/* Thread */}
          <View style={styles.thread}>
            {!selected ? (
              <View style={styles.noConv}>
                <View style={styles.noConvIconWrap}>
                  <Text style={{ fontSize: 28 }}>💬</Text>
                </View>
                <Text style={styles.noConvTxt}>Select a conversation</Text>
                <Text style={styles.noConvSub}>Choose from the list to view messages</Text>
              </View>
            ) : (
              <>
                <View style={styles.threadHeader}>
                  <Text style={styles.threadTitle}>
                    {selected.participants.find(p => p !== ADMIN_ID) === 'broadcast'
                      ? '📢 Broadcast Messages'
                      : `Chat · User ${(selected.participants.find(p => p !== ADMIN_ID) ?? '').slice(-4)}`}
                  </Text>
                </View>
                <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.threadMessages}>
                  {messages.map(msg => {
                    const mine    = msg.senderId === ADMIN_ID;
                    const deleted = msg.status === 'deleted';
                    return (
                      <TouchableOpacity
                        key={msg.id}
                        activeOpacity={0.85}
                        onLongPress={() => !deleted && deleteMsg(msg)}
                        style={[styles.msgRow, mine && styles.msgRowMe]}>
                        <View style={[styles.rolePill, { backgroundColor: ROLE_BG[msg.senderRole] }]}>
                          <Text style={[styles.rolePillTxt, { color: ROLE_COLOR[msg.senderRole] }]}>
                            {msg.senderRole}
                          </Text>
                        </View>
                        <View style={[
                          styles.bubble,
                          mine ? styles.bubbleMe : styles.bubbleOther,
                          deleted && styles.bubbleDeleted,
                        ]}>
                          <Text style={[styles.bubbleTxt, mine && styles.bubbleTxtMe, deleted && styles.bubbleTxtDeleted]}>
                            {msg.text}
                          </Text>
                          <Text style={[styles.bubbleTime, mine && styles.bubbleTimeMe]}>
                            {formatTime(msg.timestamp)}{msg.status === 'edited' ? ' · edited' : ''}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {selected.id !== 'broadcast' && (
                  <View style={styles.replyBar}>
                    <TextInput
                      style={styles.replyInput}
                      placeholder="Reply as Admin..."
                      placeholderTextColor={T.textMuted}
                      value={input}
                      onChangeText={setInput}
                      multiline maxLength={500}
                    />
                    <TouchableOpacity
                      style={[styles.replyBtn, input.trim() && styles.replyBtnActive]}
                      onPress={sendReply}
                      disabled={!input.trim() || sending}>
                      {sending
                        ? <ActivityIndicator color="#fff" size="small" />
                        : <Text style={styles.replyBtnTxt}>➤</Text>
                      }
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}
          </View>
        </View>
      </View>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  root:     { flex: 1, gap: 12 },

  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: { flex: 1, backgroundColor: T.surface, borderRadius: 12, padding: 14, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: T.border },
  statDotWrap: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  statDot:  { width: 10, height: 10, borderRadius: 5 },
  statVal:  { fontSize: 20, fontWeight: '700', letterSpacing: -0.5 },
  statLbl:  { fontSize: 10, color: T.textMuted, fontWeight: '500' },

  broadcastPanel:   { backgroundColor: T.amberBg, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#FEC84B' },
  broadcastTitle:   { fontSize: 14, fontWeight: '700', color: T.amberText, marginBottom: 10 },
  broadcastInput:   { backgroundColor: T.surface, borderRadius: 10, padding: 12, fontSize: 14, color: T.text, minHeight: 72, borderWidth: 1, borderColor: '#FEC84B', textAlignVertical: 'top' },
  broadcastActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  cancelBtn:        { flex: 1, borderRadius: 10, paddingVertical: 10, backgroundColor: T.surface, alignItems: 'center', borderWidth: 1, borderColor: T.border },
  cancelBtnTxt:     { fontSize: 13, fontWeight: '600', color: T.textSub },
  sendBroadcastBtn: { flex: 2, borderRadius: 10, paddingVertical: 10, backgroundColor: T.amber, alignItems: 'center' },
  sendBroadcastBtnTxt: { fontSize: 13, fontWeight: '700', color: '#fff' },

  broadcastTrigger:     { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: T.amberBg, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#FEC84B' },
  broadcastTriggerIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: T.surface, alignItems: 'center', justifyContent: 'center' },
  broadcastTriggerTxt:  { flex: 1, fontSize: 13, fontWeight: '600', color: T.amberText },
  broadcastTriggerArrow:{ fontSize: 16, color: T.amber },

  panel:    { flex: 1, flexDirection: 'row', backgroundColor: T.surface, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: T.border },

  convList: { width: 220, borderRightWidth: 1, borderRightColor: T.borderLight, padding: 12 },
  panelTitle:{ fontSize: 13, fontWeight: '700', color: T.text, marginBottom: 10 },

  empty:    { alignItems: 'center', paddingTop: 30, gap: 8 },
  emptyIcon:{ fontSize: 28 },
  emptyTxt: { fontSize: 12, color: T.textMuted },

  convItem:       { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 9, borderRadius: 10, marginBottom: 2 },
  convItemActive: { backgroundColor: T.primaryBg },
  convAvatar:     { width: 34, height: 34, borderRadius: 10, backgroundColor: T.bg, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  convInfo:       { flex: 1, minWidth: 0 },
  convName:       { fontSize: 12, fontWeight: '600', color: T.text },
  convLast:       { fontSize: 11, color: T.textMuted, marginTop: 1 },
  convRight:      { alignItems: 'flex-end', gap: 3, flexShrink: 0 },
  convTime:       { fontSize: 10, color: T.textMuted },
  unreadBadge:    { backgroundColor: T.primary, borderRadius: 999, minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  unreadBadgeTxt: { color: '#fff', fontSize: 10, fontWeight: '700' },

  thread:         { flex: 1, padding: 12 },
  threadHeader:   { paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: T.borderLight, marginBottom: 10 },
  threadTitle:    { fontSize: 13, fontWeight: '700', color: T.text },
  threadMessages: { gap: 8, paddingBottom: 8 },

  noConv:        { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  noConvIconWrap:{ width: 64, height: 64, borderRadius: 20, backgroundColor: T.bg, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: T.border },
  noConvTxt:     { fontSize: 14, fontWeight: '600', color: T.textSub },
  noConvSub:     { fontSize: 12, color: T.textMuted },

  msgRow:   { flexDirection: 'column', alignItems: 'flex-start', gap: 3 },
  msgRowMe: { alignItems: 'flex-end' },

  rolePill:    { borderRadius: 999, paddingHorizontal: 6, paddingVertical: 2 },
  rolePillTxt: { fontSize: 9, fontWeight: '700' },

  bubble:        { maxWidth: '72%', borderRadius: 12, padding: 10, paddingBottom: 6 },
  bubbleOther:   { backgroundColor: T.bg, borderWidth: 1, borderColor: T.borderLight },
  bubbleMe:      { backgroundColor: T.primary },
  bubbleDeleted: { backgroundColor: T.bg, borderWidth: 1, borderColor: T.border },

  bubbleTxt:        { fontSize: 13, color: T.text, lineHeight: 18 },
  bubbleTxtMe:      { color: '#fff' },
  bubbleTxtDeleted: { color: T.textMuted, fontStyle: 'italic' },
  bubbleTime:       { fontSize: 9, color: T.textMuted, marginTop: 3, textAlign: 'right' },
  bubbleTimeMe:     { color: 'rgba(255,255,255,0.6)' },

  replyBar:      { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: T.borderLight },
  replyInput:    { flex: 1, backgroundColor: T.bg, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, fontSize: 13, color: T.text, maxHeight: 80, borderWidth: 1, borderColor: T.border },
  replyBtn:      { width: 36, height: 36, borderRadius: 10, backgroundColor: T.border, alignItems: 'center', justifyContent: 'center' },
  replyBtnActive:{ backgroundColor: T.primary },
  replyBtnTxt:   { color: '#fff', fontSize: 14 },
});
