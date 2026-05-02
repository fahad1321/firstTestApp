import { useCallback, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, SafeAreaView, StatusBar, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import { Colors, Radius, Shadow, Spacing, useTheme } from '@/constants/colors';
import { EmptyState } from '@/components/ui/empty-state';
import { NotificationItemSkeleton } from '@/components/ui/skeleton';
import {
  NotificationStore,
  formatRelativeTime,
  isToday,
  isYesterday,
  type AppNotification,
} from '@/constants/notification-store';

// ─── Type config ──────────────────────────────────────────────────────────────
type IconName = keyof typeof Ionicons.glyphMap;

const TYPE_CONFIG: Record<AppNotification['type'], { icon: IconName; bg: string; color: string }> = {
  message:             { icon: 'chatbubble-ellipses-outline', bg: Colors.primaryLight,   color: Colors.primary   },
  property_approved:   { icon: 'checkmark-circle-outline',    bg: Colors.secondaryLight, color: Colors.secondary },
  property_rejected:   { icon: 'close-circle-outline',        bg: '#FEE2E2',             color: Colors.danger    },
  property_pending:    { icon: 'time-outline',                bg: '#FEF3C7',             color: Colors.warning   },
  verification:        { icon: 'shield-checkmark-outline',    bg: '#EDE9FE',             color: '#7C3AED'        },
  system:              { icon: 'settings-outline',            bg: Colors.borderLight,    color: Colors.textSub   },
};

export default function NotificationsScreen() {
  const theme = useTheme();
  const [notifs, setNotifs] = useState<AppNotification[]>([]);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Reload every time screen is focused
  useFocusEffect(useCallback(() => {
    setLoading(true);
    NotificationStore.getAll().then(n => { setNotifs(n); setLoading(false); });
  }, []));

  const unreadCount = notifs.filter(n => !n.read).length;

  const handleMarkRead = async (id: string) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await NotificationStore.markRead(id);
    setNotifs(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const handleMarkAllRead = async () => {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await NotificationStore.markAllRead();
    setNotifs(prev => prev.map(n => ({ ...n, read: true })));
  };

  const handleDeleteRequest = (id: string) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setPendingDelete(id);
  };

  const handleDeleteConfirm = async (id: string) => {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await NotificationStore.remove(id);
    setNotifs(prev => prev.filter(n => n.id !== id));
    setPendingDelete(null);
  };

  // ── Group by date ─────────────────────────────────────────────────────────
  const todayNotifs     = notifs.filter(n => isToday(n.timestamp));
  const yesterdayNotifs = notifs.filter(n => isYesterday(n.timestamp));
  const earlierNotifs   = notifs.filter(n => !isToday(n.timestamp) && !isYesterday(n.timestamp));

  const renderNotif = (notif: AppNotification) => {
    const cfg = TYPE_CONFIG[notif.type];
    const isConfirming = pendingDelete === notif.id;
    return (
      <View key={notif.id}>
        <TouchableOpacity
          style={[styles.notifItem, { backgroundColor: theme.bgCard, borderColor: theme.border }, !notif.read && styles.notifUnread, Shadow.sm]}
          onPress={() => handleMarkRead(notif.id)}
          onLongPress={() => handleDeleteRequest(notif.id)}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={`${notif.title}. ${notif.body}`}
          accessibilityState={{ selected: !notif.read }}>

          {/* Icon */}
          <View style={[styles.notifIcon, { backgroundColor: cfg.bg }]}>
            <Ionicons name={cfg.icon} size={21} color={cfg.color} />
          </View>

          {/* Content */}
          <View style={styles.notifContent}>
            <View style={styles.notifTop}>
              <Text style={[styles.notifTitle, { color: theme.text }, !notif.read && styles.notifTitleUnread]} numberOfLines={1}>
                {notif.title}
              </Text>
              <Text style={[styles.notifTime, { color: theme.textLight }]}>{formatRelativeTime(notif.timestamp)}</Text>
            </View>
            <Text style={[styles.notifBody, { color: theme.textSub }]} numberOfLines={2}>{notif.body}</Text>
          </View>

          {/* Unread dot */}
          {!notif.read && <View style={[styles.unreadDot, { backgroundColor: cfg.color }]} />}
        </TouchableOpacity>

        {/* Inline delete confirm — replaces Alert.alert */}
        {isConfirming && (
          <View style={[styles.deleteConfirm, { backgroundColor: Colors.dangerLight, borderColor: Colors.danger + '30' }]}>
            <Text style={styles.deleteConfirmText}>Remove this notification?</Text>
            <View style={styles.deleteConfirmBtns}>
              <TouchableOpacity
                style={[styles.deleteConfirmBtn, { backgroundColor: theme.bgCard }]}
                onPress={() => setPendingDelete(null)}
                accessibilityRole="button"
                accessibilityLabel="Cancel delete">
                <Text style={[styles.deleteConfirmBtnText, { color: theme.textSub }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.deleteConfirmBtn, { backgroundColor: Colors.danger }]}
                onPress={() => handleDeleteConfirm(notif.id)}
                accessibilityRole="button"
                accessibilityLabel="Confirm delete">
                <Ionicons name="trash-outline" size={14} color="#fff" />
                <Text style={[styles.deleteConfirmBtnText, { color: '#fff' }]}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    );
  };

  const renderGroup = (label: string, items: AppNotification[]) => {
    if (!items.length) return null;
    return (
      <>
        <Text style={styles.groupLabel}>{label}</Text>
        {items.map(renderNotif)}
      </>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={theme.statusBar} backgroundColor={theme.bg} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={22} color={theme.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.text }]}>Notifications</Text>
          {unreadCount > 0 && (
            <Text style={[styles.unreadCount, { color: theme.textSub }]}>{unreadCount} unread</Text>
          )}
        </View>
        {unreadCount > 0 && (
          <TouchableOpacity onPress={handleMarkAllRead}>
            <Text style={styles.markAllText}>Mark all read</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {[1, 2, 3, 4, 5].map(i => <NotificationItemSkeleton key={i} />)}
        </ScrollView>
      ) : notifs.length === 0 ? (
        <EmptyState
          icon="notifications-outline"
          title="No notifications yet"
          message="Messages, listing decisions, and verification updates will appear here."
          style={{ flex: 1 }}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}>
          {renderGroup('Today',     todayNotifs)}
          {renderGroup('Yesterday', yesterdayNotifs)}
          {renderGroup('Earlier',   earlierNotifs)}
          <Text style={styles.hint}>Long press a notification to delete it</Text>
          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },

  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: Spacing.md, paddingBottom: 8,
  },
  backBtn:      { padding: 4 },
  backIcon:     { fontSize: 22, color: Colors.text },
  title:        { fontSize: 22, fontWeight: '800', color: Colors.text },
  unreadCount:  { fontSize: 12, color: Colors.textSub, marginTop: 1 },
  markAllText:  { fontSize: 13, color: Colors.primary, fontWeight: '600' },

  scroll:     { padding: Spacing.md, paddingBottom: 20 },
  groupLabel: {
    fontSize: 11, fontWeight: '800', color: Colors.textLight,
    textTransform: 'uppercase', letterSpacing: 0.8,
    marginBottom: 8, marginTop: 4,
  },

  notifItem: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md, marginBottom: 8, position: 'relative',
  },
  notifUnread: { backgroundColor: Colors.primaryLight + '55' },

  notifIcon: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  notifIconText: { fontSize: 20 },

  notifContent: { flex: 1, minWidth: 0 },
  notifTop: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'flex-start', marginBottom: 3,
  },
  notifTitle:        { fontSize: 14, fontWeight: '600', color: Colors.text, flex: 1, marginRight: 8 },
  notifTitleUnread:  { fontWeight: '800' },
  notifTime:         { fontSize: 11, color: Colors.textLight, flexShrink: 0 },
  notifBody:         { fontSize: 13, color: Colors.textSub, lineHeight: 18 },

  unreadDot: {
    position: 'absolute', top: 16, right: 16,
    width: 8, height: 8, borderRadius: 4,
  },

  hint: {
    textAlign: 'center', fontSize: 11,
    color: Colors.textLight, marginTop: 8,
  },

  deleteConfirm: {
    borderRadius: Radius.md, borderWidth: 1,
    padding: 10, marginBottom: 8, marginTop: -4,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  deleteConfirmText: { fontSize: 13, color: Colors.danger, fontWeight: '600', flex: 1 },
  deleteConfirmBtns: { flexDirection: 'row', gap: 8 },
  deleteConfirmBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: Radius.sm, paddingHorizontal: 12, paddingVertical: 6,
  },
  deleteConfirmBtnText: { fontSize: 13, fontWeight: '700' },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  emptyIcon:  { fontSize: 56, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Colors.text, marginBottom: 6 },
  emptySub:   { fontSize: 14, color: Colors.textSub, textAlign: 'center', lineHeight: 22 },
});
