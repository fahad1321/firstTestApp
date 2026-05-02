import { StyleSheet } from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/colors';

export const chatListStyles = StyleSheet.create({
  safe:     { flex: 1, backgroundColor: Colors.bg },
  header:   { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', padding: Spacing.md, paddingBottom: 8 },
  title:    { fontSize: 22, fontWeight: '700', color: Colors.text, letterSpacing: -0.4 },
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
  quickBtnText: { fontSize: 13, fontWeight: '700' },

  broadcastBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#FEF3C7', borderRadius: Radius.lg,
    marginHorizontal: Spacing.md, marginBottom: 12,
    padding: 14, borderWidth: 1.5, borderColor: '#FDE68A',
  },
  broadcastTitle: { fontSize: 14, fontWeight: '800', color: '#92400E' },
  broadcastSub:   { fontSize: 11, color: '#B45309', marginTop: 1 },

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
  chatNameUnread: { fontWeight: '700' },
  chatTime:       { fontSize: 11, color: Colors.textLight },
  chatMsg:        { fontSize: 13, color: Colors.textSub },
  chatMsgUnread:  { fontWeight: '600' },

  unreadBadge: {
    backgroundColor: Colors.primary, borderRadius: Radius.full,
    minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6,
  },
  unreadText: { color: '#fff', fontSize: 11, fontWeight: '700' },
});
