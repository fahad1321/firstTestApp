import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Shadow, Spacing, useTheme } from '@/constants/colors';
import { EmptyState } from '@/components/ui/empty-state';
import { ChatService, type ConnectionState } from '@/services/chat-service';
import { SafeAreaView } from 'react-native-safe-area-context';
import { type Conversation, type MessageRole } from '@/constants/chat-store';
import { UserStore } from '@/constants/user-store';
import { getAdminSession } from '@/services/admin/admin-auth';

type IconName = keyof typeof Ionicons.glyphMap;

// Role badge config
const ROLE_CFG: Record<string, { label: string; bg: string; text: string }> = {
  user:       { label: 'User',        bg: '#EFF6FF', text: '#1D4ED8' },
  admin:      { label: 'Admin',       bg: '#ECFDF5', text: '#065F46' },
  superadmin: { label: 'Super Admin', bg: '#FEF3C7', text: '#92400E' },
};

function formatTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 60000)   return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function getConvDisplayName(conv: Conversation, myId: string): string {
  const other = conv.participants.find(p => p !== myId);
  if (!other) return 'Unknown';
  if (other === 'admin')      return 'PropDeal Admin';
  if (other === 'superadmin') return 'Super Admin';
  if (other === 'broadcast')  return 'Broadcast';
  return `User ${other.slice(-4)}`;
}

function getConvAvatar(conv: Conversation, myId: string): IconName {
  const other = conv.participants.find(p => p !== myId);
  if (other === 'admin')      return 'shield-checkmark-outline';
  if (other === 'superadmin') return 'star-outline';
  if (other === 'broadcast')  return 'megaphone-outline';
  return 'person-outline';
}

export default function ChatListScreen() {
  const theme = useTheme();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [myId,   setMyId]   = useState('');
  const [myRole, setMyRole] = useState<MessageRole>('user');
  const [totalUnread,  setTotalUnread]  = useState(0);
  const [connection,   setConnection]   = useState<ConnectionState>('online');

  useFocusEffect(useCallback(() => {
    let cleanups: (() => void)[] = [];

    UserStore.get().then(async u => {
      const id = u.id || 'guest';

      // MessageRole is a chat-layer concept sourced from the admin session,
      // never from isPremium or user.role. Regular app users are always 'user'.
      const adminSession = await getAdminSession();
      const role: MessageRole = adminSession
        ? (adminSession.user.role === 'superadmin' ? 'superadmin' : 'admin')
        : 'user';

      setMyId(id);
      setMyRole(role);

      await ChatService.seedIfEmpty(id, u.name);

      const convs = await ChatService.getConversations(id, role);
      setConversations(convs);
      setTotalUnread(convs.reduce((sum, c) => sum + c.unreadCount, 0));

      // Connection state
      cleanups.push(ChatService.onConnectionChange(setConnection));

      // Poll conversation list for live unread badge updates
      cleanups.push(
        ChatService.startConversationListPolling(
          id, role,
          (updated) => {
            setConversations(updated);
            setTotalUnread(updated.reduce((sum, c) => sum + c.unreadCount, 0));
          },
          5000,
        )
      );
    });

    return () => cleanups.forEach(fn => fn());
  }, []));

  const openChat = (conv: Conversation) => {
    const other = conv.participants.find(p => p !== myId) ?? 'admin';
    router.push(`/chat/${other}` as any);
  };

  const startNewChat = (target: 'admin' | 'superadmin') => {
    router.push(`/chat/${target}` as any);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={theme.statusBar} backgroundColor={theme.bg} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: theme.text }]}>Messages</Text>
          <Text style={[styles.subtitle, { color: theme.textSub }]}>
            {myRole === 'user' ? 'Your conversations' : 'All conversations'}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {connection !== 'online' && (
            <View style={[styles.connDot, { backgroundColor: connection === 'reconnecting' ? '#F59E0B' : '#EF4444' }]} />
          )}
          {totalUnread > 0 && (
            <View style={styles.unreadTotal}>
              <Text style={styles.unreadTotalText}>{totalUnread} new</Text>
            </View>
          )}
        </View>
      </View>

      {/* Role badge */}
      <View style={styles.roleBadgeRow}>
        <View style={[styles.roleBadge, { backgroundColor: ROLE_CFG[myRole].bg }]}>
          <Text style={[styles.roleBadgeText, { color: ROLE_CFG[myRole].text }]}>
            {ROLE_CFG[myRole].label}
          </Text>
        </View>
        <Text style={[styles.roleHint, { color: theme.textSub }]}>
          {myRole === 'user'       && 'You can message Admin or Super Admin'}
          {myRole === 'admin'      && 'You can see and reply to all user chats'}
          {myRole === 'superadmin' && 'Full access — all chats + broadcast'}
        </Text>
      </View>

      {/* Quick contact buttons for users */}
      {myRole === 'user' && (
        <View style={styles.quickContacts}>
          <TouchableOpacity
            style={[styles.quickBtn, { backgroundColor: theme.bgCard, borderColor: '#10B981' }]}
            onPress={() => startNewChat('admin')}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Message admin">
            <Ionicons name="shield-checkmark-outline" size={19} color="#065F46" />
            <Text style={[styles.quickBtnText, { color: '#065F46' }]}>Message Admin</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.quickBtn, { backgroundColor: theme.bgCard, borderColor: '#F59E0B' }]}
            onPress={() => startNewChat('superadmin')}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Message super admin">
            <Ionicons name="star-outline" size={19} color="#92400E" />
            <Text style={[styles.quickBtnText, { color: '#92400E' }]}>Super Admin</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Broadcast button for superadmin */}
      {myRole === 'superadmin' && (
        <TouchableOpacity
          style={styles.broadcastBtn}
          onPress={() => router.push('/chat/broadcast' as any)}
          activeOpacity={0.85}>
          <Ionicons name="megaphone-outline" size={22} color="#92400E" />
          <View style={{ flex: 1 }}>
            <Text style={styles.broadcastTitle}>Send Broadcast</Text>
            <Text style={styles.broadcastSub}>Message all users at once</Text>
          </View>
          <Ionicons name="arrow-forward" size={18} color="#D97706" />
        </TouchableOpacity>
      )}

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {conversations.length === 0 ? (
          <EmptyState
            icon="chatbubbles-outline"
            title="No conversations yet"
            message={myRole === 'user'
              ? 'Start with Admin or Super Admin when you need help with a listing.'
              : 'User conversations will appear here as soon as messages arrive.'}
          />
        ) : (
          conversations.map(conv => {
            const displayName = getConvDisplayName(conv, myId);
            const avatar      = getConvAvatar(conv, myId);
            const lastMsg     = conv.lastMessage;
            const isUnread    = conv.unreadCount > 0;

            return (
              <TouchableOpacity
                key={conv.id}
              style={[styles.chatItem, { backgroundColor: theme.bgCard, borderColor: theme.border }, Shadow.sm, isUnread && styles.chatItemUnread]}
              onPress={() => openChat(conv)}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={`${displayName}. ${lastMsg?.text ?? 'No messages yet'}`}
              accessibilityState={{ selected: isUnread }}>

                {/* Avatar */}
                <View style={[styles.avatarCircle, { backgroundColor: theme.borderLight }]}>
                  <Ionicons name={avatar} size={24} color={Colors.primary} />
                </View>

                {/* Info */}
                <View style={styles.chatInfo}>
                  <View style={styles.chatTop}>
                    <Text style={[styles.chatName, { color: theme.text }, isUnread && styles.chatNameUnread]}>
                      {displayName}
                    </Text>
                    <Text style={[styles.chatTime, { color: theme.textLight }]}>
                      {lastMsg ? formatTime(lastMsg.timestamp) : ''}
                    </Text>
                  </View>
                  {lastMsg && (
                    <Text style={[styles.chatMsg, { color: theme.textSub }, isUnread && { color: theme.text }, isUnread && styles.chatMsgUnread]} numberOfLines={1}>
                      {lastMsg.status === 'deleted'
                        ? '🚫 Message deleted'
                        : lastMsg.isBroadcast
                        ? `📢 ${lastMsg.text}`
                        : lastMsg.senderId === myId
                        ? `${
                            lastMsg.status === 'read'      ? '✓✓ ' :
                            lastMsg.status === 'delivered' ? '✓✓ ' : '✓ '
                          }${lastMsg.text}`
                        : lastMsg.text}
                    </Text>
                  )}
                </View>

                {/* Unread badge */}
                {conv.unreadCount > 0 && (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadText}>{conv.unreadCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })
        )}
        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:     { flex: 1, backgroundColor: Colors.bg },
  header:   { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', padding: Spacing.md, paddingBottom: 8 },
  title:    { fontSize: 24, fontWeight: '900', color: Colors.text, letterSpacing: -0.5 },
  subtitle: { fontSize: 12, color: Colors.textSub, marginTop: 2 },
  unreadTotal: { backgroundColor: Colors.danger, borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 4 },
  unreadTotalText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  connDot: { width: 8, height: 8, borderRadius: 4 },

  roleBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: Spacing.md, marginBottom: 12 },
  roleBadge:    { borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 4 },
  roleBadgeText:{ fontSize: 11, fontWeight: '800' },
  roleHint:     { flex: 1, fontSize: 11, color: Colors.textSub },

  quickContacts: { flexDirection: 'row', gap: 10, paddingHorizontal: Spacing.md, marginBottom: 12 },
  quickBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#fff', borderRadius: Radius.lg,
    padding: 12, borderWidth: 1.5,
  },
  quickBtnIcon: { fontSize: 18 },
  quickBtnText: { fontSize: 13, fontWeight: '700' },

  broadcastBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#FEF3C7', borderRadius: Radius.lg,
    marginHorizontal: Spacing.md, marginBottom: 12,
    padding: 14, borderWidth: 1.5, borderColor: '#FDE68A',
  },
  broadcastIcon:  { fontSize: 22 },
  broadcastTitle: { fontSize: 14, fontWeight: '800', color: '#92400E' },
  broadcastSub:   { fontSize: 11, color: '#B45309', marginTop: 1 },
  broadcastArrow: { fontSize: 18, color: '#D97706', fontWeight: '700' },

  scroll: { paddingHorizontal: Spacing.md },

  chatItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.md, marginBottom: 10,
  },
  chatItemUnread: { borderLeftWidth: 3, borderLeftColor: Colors.primary },

  avatarCircle: {
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: Colors.borderLight,
    alignItems: 'center', justifyContent: 'center',
  },
  chatInfo:       { flex: 1, minWidth: 0 },
  chatTop:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  chatName:       { fontSize: 15, fontWeight: '600', color: Colors.text },
  chatNameUnread: { fontWeight: '800' },
  chatTime:       { fontSize: 11, color: Colors.textLight },
  chatMsg:        { fontSize: 13, color: Colors.textSub },
  chatMsgUnread:  { fontWeight: '600' },

  unreadBadge: {
    backgroundColor: Colors.primary, borderRadius: Radius.full,
    minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6,
  },
  unreadText: { color: '#fff', fontSize: 11, fontWeight: '800' },

  empty:      { alignItems: 'center', paddingTop: 60, gap: 10 },
  emptyIcon:  { fontSize: 48 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: Colors.text },
  emptySub:   { fontSize: 14, color: Colors.textSub, textAlign: 'center', lineHeight: 20 },
});
