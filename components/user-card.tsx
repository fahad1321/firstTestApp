import { useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Colors, Radius, Shadow, Spacing } from '@/constants/colors';
import { TrustBadge, type VerificationLevel } from '@/components/ui/trust-badge';

export type UserCardData = {
  id: string;
  name: string;
  role: 'Buyer' | 'Owner' | 'Agent';
  avatar: string;
  rating: number;
  reviews: number;
  listings: number;
  location: string;
  verification: VerificationLevel;
  online: boolean;
  responseTime?: string;
  dealsClosed?: number;
};

export function UserCard({ user, compact = false }: { user: UserCardData; compact?: boolean }) {
  const [saved, setSaved] = useState(false);

  const roleColor = user.role === 'Agent' ? Colors.primary : user.role === 'Owner' ? '#7C3AED' : Colors.secondary;
  const roleBg = user.role === 'Agent' ? Colors.primaryLight : user.role === 'Owner' ? '#EDE9FE' : Colors.secondaryLight;

  if (compact) {
    return (
      <TouchableOpacity style={[styles.compact, Shadow.sm]} onPress={() => router.push(`/user/${user.id}`)} activeOpacity={0.85}>
        <View style={styles.compactAvatarWrap}>
          <Image source={{ uri: user.avatar }} style={styles.compactAvatar} />
          {user.online && <View style={styles.onlineDot} />}
        </View>
        <View style={styles.compactInfo}>
          <Text style={styles.compactName} numberOfLines={1}>{user.name}</Text>
          <View style={[styles.roleTag, { backgroundColor: roleBg }]}>
            <Text style={[styles.roleText, { color: roleColor }]}>{user.role}</Text>
          </View>
        </View>
        <TrustBadge level={user.verification} size="sm" showLabel={false} />
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity style={[styles.card, Shadow.md]} onPress={() => router.push(`/user/${user.id}`)} activeOpacity={0.88}>
      {/* Top row */}
      <View style={styles.topRow}>
        <View style={styles.avatarWrap}>
          <Image source={{ uri: user.avatar }} style={styles.avatar} />
          {user.online && <View style={styles.onlineDotLg} />}
        </View>
        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{user.name}</Text>
            <TrustBadge level={user.verification} size="sm" />
          </View>
          <View style={[styles.roleTag, { backgroundColor: roleBg, alignSelf: 'flex-start' }]}>
            <Text style={[styles.roleText, { color: roleColor }]}>{user.role}</Text>
          </View>
          <Text style={styles.location}>📍 {user.location}</Text>
        </View>
        <TouchableOpacity style={styles.saveBtn} onPress={() => setSaved(!saved)}>
          <Text style={{ fontSize: 20 }}>{saved ? '❤️' : '🤍'}</Text>
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statVal}>⭐ {user.rating}</Text>
          <Text style={styles.statLbl}>{user.reviews} reviews</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statVal}>🏠 {user.listings}</Text>
          <Text style={styles.statLbl}>Listings</Text>
        </View>
        {user.dealsClosed !== undefined && (
          <>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statVal}>🤝 {user.dealsClosed}</Text>
              <Text style={styles.statLbl}>Deals</Text>
            </View>
          </>
        )}
        {user.responseTime && (
          <>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statVal}>⚡ {user.responseTime}</Text>
              <Text style={styles.statLbl}>Response</Text>
            </View>
          </>
        )}
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionChat} onPress={() => router.push('/chat/1')}>
          <Text style={styles.actionChatIcon}>💬</Text>
          <Text style={styles.actionChatText}>Message</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionCall}>
          <Text style={styles.actionCallIcon}>📞</Text>
          <Text style={styles.actionCallText}>Call</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff', borderRadius: Radius.lg,
    padding: Spacing.md, marginBottom: Spacing.md,
  },
  topRow: { flexDirection: 'row', gap: 12, marginBottom: Spacing.md },
  avatarWrap: { position: 'relative' },
  avatar: { width: 60, height: 60, borderRadius: 30 },
  onlineDotLg: {
    position: 'absolute', bottom: 2, right: 2,
    width: 14, height: 14, borderRadius: 7,
    backgroundColor: Colors.secondary, borderWidth: 2, borderColor: '#fff',
  },
  info: { flex: 1, gap: 4 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  name: { fontSize: 16, fontWeight: '700', color: Colors.text },
  roleTag: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: Radius.full },
  roleText: { fontSize: 11, fontWeight: '700' },
  location: { fontSize: 12, color: Colors.textSub },
  saveBtn: { padding: 4 },
  statsRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.borderLight, borderRadius: Radius.md,
    paddingVertical: 10, marginBottom: Spacing.md,
  },
  stat: { flex: 1, alignItems: 'center' },
  statVal: { fontSize: 13, fontWeight: '700', color: Colors.text },
  statLbl: { fontSize: 10, color: Colors.textSub, marginTop: 1 },
  statDivider: { width: 1, height: 28, backgroundColor: Colors.border },
  actions: { flexDirection: 'row', gap: 10 },
  actionChat: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, backgroundColor: Colors.primary, borderRadius: Radius.md, paddingVertical: 11,
  },
  actionChatIcon: { fontSize: 16 },
  actionChatText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  actionCall: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, backgroundColor: Colors.primaryLight, borderRadius: Radius.md, paddingVertical: 11,
    borderWidth: 1, borderColor: Colors.primary + '30',
  },
  actionCallIcon: { fontSize: 16 },
  actionCallText: { color: Colors.primary, fontSize: 14, fontWeight: '600' },

  // Compact
  compact: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#fff', borderRadius: Radius.md,
    padding: 10, marginRight: 10, width: 180,
  },
  compactAvatarWrap: { position: 'relative' },
  compactAvatar: { width: 40, height: 40, borderRadius: 20 },
  onlineDot: {
    position: 'absolute', bottom: 0, right: 0,
    width: 10, height: 10, borderRadius: 5,
    backgroundColor: Colors.secondary, borderWidth: 1.5, borderColor: '#fff',
  },
  compactInfo: { flex: 1, gap: 3 },
  compactName: { fontSize: 13, fontWeight: '700', color: Colors.text },
});
