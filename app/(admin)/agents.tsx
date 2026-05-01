import { AdminShell } from '@/components/admin-shell';
import { Colors, Radius, Shadow, Spacing } from '@/constants/colors';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState, useRef } from 'react';
import {
  Animated, Dimensions, ScrollView, StyleSheet,
  Text, TouchableOpacity, View,
} from 'react-native';
import { getAdminAgents, type AgentRecord } from '@/services/admin/admin-data';

const { width: SW } = Dimensions.get('window');

// ─── Design tokens ────────────────────────────────────────────────────────────
const AV_PALETTE = [
  ['#1D4ED8', '#0A84FF'],
  ['#059669', '#10B981'],
  ['#7C3AED', '#8B5CF6'],
  ['#D97706', '#F59E0B'],
  ['#DC2626', '#EF4444'],
  ['#0891B2', '#06B6D4'],
];

const STATUS_CFG: Record<string, {
  label: string; dot: string; bg: string; text: string;
  gradFrom: string; gradTo: string;
}> = {
  approved: { label: 'Approved', dot: '#10B981', bg: '#ECFDF5', text: '#065F46', gradFrom: '#10B981', gradTo: '#059669' },
  pending:  { label: 'Pending',  dot: '#F59E0B', bg: '#FFFBEB', text: '#92400E', gradFrom: '#F59E0B', gradTo: '#D97706' },
  blocked:  { label: 'Blocked',  dot: '#EF4444', bg: '#FEF2F2', text: '#991B1B', gradFrom: '#EF4444', gradTo: '#DC2626' },
};

// ─── Sparkline (used in AgentCard deal trend) ────────────────────────────────
function Sparkline({ data, color }: { data: number[]; color: string }) {
  const max = Math.max(...data);
  return (
    <View style={sp.row}>
      {data.map((v, i) => (
        <View key={i} style={[sp.bar, {
          height: Math.max(3, (v / max) * 20),
          backgroundColor: i === data.length - 1 ? color : color + '40',
        }]} />
      ))}
    </View>
  );
}
const sp = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 20, marginTop: 8 },
  bar: { flex: 1, borderRadius: 3 },
});

// ─── Agent Card ───────────────────────────────────────────────────────────────
function AgentCard({ agent, index, onUpdate }: {
  agent: AgentRecord;
  index: number;
  onUpdate: (patch: Partial<AgentRecord>) => void;
}) {
  const sc = STATUS_CFG[agent.status];
  const [grad1, grad2] = AV_PALETTE[index % AV_PALETTE.length];
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const pressIn  = () => Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true, tension: 300, friction: 10 }).start();
  const pressOut = () => Animated.spring(scaleAnim, { toValue: 1,    useNativeDriver: true, tension: 300, friction: 10 }).start();

  const dealSparkData = [
    Math.max(1, agent.deals - 18),
    Math.max(1, agent.deals - 12),
    Math.max(1, agent.deals - 7),
    Math.max(1, agent.deals - 3),
    agent.deals,
  ];

  return (
    <Animated.View style={[card.wrap, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        activeOpacity={1}
        onPressIn={pressIn}
        onPressOut={pressOut}
        style={card.touchable}>

        {/* ── Top accent bar ── */}
        <LinearGradient
          colors={[grad1, grad2]}
          style={card.topBar}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        />

        {/* ── Header ── */}
        <View style={card.header}>
          {/* Avatar with gradient ring */}
          <View style={card.avatarWrap}>
            <LinearGradient colors={[grad1, grad2]} style={card.avatarRing} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              <View style={card.avatarInner}>
                <Text style={card.avatarText}>{agent.name[0].toUpperCase()}</Text>
              </View>
            </LinearGradient>
            {/* Online dot */}
            {agent.status === 'approved' && <View style={card.onlineDot} />}
          </View>

          {/* Name + meta */}
          <View style={card.nameBlock}>
            <View style={card.nameRow}>
              <Text style={card.name} numberOfLines={1}>{agent.name}</Text>
              {agent.premium && (
                <LinearGradient colors={['#F59E0B', '#D97706']} style={card.premiumBadge} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                  <Text style={card.premiumText}>⭐ Premium</Text>
                </LinearGradient>
              )}
            </View>
            <Text style={card.speciality}>{agent.speciality}</Text>
            <View style={card.metaRow}>
              <Text style={card.metaItem}>📍 {agent.city}</Text>
              <View style={card.metaDot} />
              <Text style={card.metaItem}>📅 {agent.joined.slice(0, 7)}</Text>
            </View>
          </View>

          {/* Status pill */}
          <View style={[card.statusPill, { backgroundColor: sc.bg }]}>
            <View style={[card.statusDot, { backgroundColor: sc.dot }]} />
            <Text style={[card.statusText, { color: sc.text }]}>{sc.label}</Text>
          </View>
        </View>

        {/* ── Stats row ── */}
        <View style={card.statsRow}>
          {[
            { icon: '🤝', value: String(agent.deals), label: 'Deals',   color: Colors.primary  },
            { icon: '⭐', value: agent.rating.toFixed(1), label: 'Rating', color: Colors.gold    },
            { icon: '💰', value: agent.revenue, label: 'Revenue', color: Colors.secondary },
          ].map((s, i, arr) => (
            <View key={s.label} style={[card.statCell, i < arr.length - 1 && card.statCellBorder]}>
              <View style={[card.statIconWrap, { backgroundColor: s.color + '15' }]}>
                <Text style={card.statIcon}>{s.icon}</Text>
              </View>
              <Text style={[card.statValue, { color: s.color }]}>{s.value}</Text>
              <Text style={card.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* ── Sparkline strip ── */}
        <View style={card.sparkRow}>
          <Text style={card.sparkLabel}>Deal trend</Text>
          <View style={card.sparkWrap}>
            <Sparkline data={dealSparkData} color={grad1} />
          </View>
        </View>

        {/* ── Contact row ── */}
        <View style={card.contactRow}>
          <View style={card.contactItem}>
            <Text style={card.contactIcon}>✉️</Text>
            <Text style={card.contactText} numberOfLines={1}>{agent.email}</Text>
          </View>
          <View style={card.contactDivider} />
          <View style={card.contactItem}>
            <Text style={card.contactIcon}>📱</Text>
            <Text style={card.contactText}>{agent.phone}</Text>
          </View>
        </View>

        {/* ── Action buttons ── */}
        <View style={card.actions}>
          {/* Approve */}
          <TouchableOpacity
            style={card.actionBtnApprove}
            onPress={() => onUpdate({ status: 'approved' })}
            activeOpacity={0.85}>
            <LinearGradient colors={['#10B981', '#059669']} style={card.actionGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Text style={card.actionIcon}>✓</Text>
              <Text style={card.actionTextLight}>Approve</Text>
            </LinearGradient>
          </TouchableOpacity>

          {/* Premium toggle */}
          <TouchableOpacity
            style={card.actionBtnPremium}
            onPress={() => onUpdate({ premium: !agent.premium })}
            activeOpacity={0.85}>
            <LinearGradient
              colors={agent.premium ? ['#D97706', '#B45309'] : ['#7C3AED', '#6D28D9']}
              style={card.actionGradient}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Text style={card.actionIcon}>{agent.premium ? '↓' : '⭐'}</Text>
              <Text style={card.actionTextLight}>{agent.premium ? 'Demote' : 'Premium'}</Text>
            </LinearGradient>
          </TouchableOpacity>

          {/* Block / Unblock */}
          <TouchableOpacity
            style={card.actionBtnBlock}
            onPress={() => onUpdate({ status: agent.status === 'blocked' ? 'approved' : 'blocked' })}
            activeOpacity={0.85}>
            <View style={[card.actionOutline, {
              borderColor: agent.status === 'blocked' ? '#F59E0B' : '#EF4444',
              backgroundColor: agent.status === 'blocked' ? '#FFFBEB' : '#FEF2F2',
            }]}>
              <Text style={[card.actionIcon, { color: agent.status === 'blocked' ? '#D97706' : '#DC2626' }]}>
                {agent.status === 'blocked' ? '↩' : '⊘'}
              </Text>
              <Text style={[card.actionTextDark, { color: agent.status === 'blocked' ? '#D97706' : '#DC2626' }]}>
                {agent.status === 'blocked' ? 'Unblock' : 'Block'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const card = StyleSheet.create({
  wrap: {
    backgroundColor: '#fff',
    borderRadius: 22,
    marginBottom: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...Shadow.md,
  },
  touchable: {},
  topBar: { height: 4, width: '100%' },

  // Header
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 16, paddingBottom: 12 },
  avatarWrap: { position: 'relative', flexShrink: 0 },
  avatarRing: { width: 56, height: 56, borderRadius: 28, padding: 2.5, alignItems: 'center', justifyContent: 'center' },
  avatarInner: { width: '100%', height: '100%', borderRadius: 25, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 22, fontWeight: '900', color: Colors.text },
  onlineDot: {
    position: 'absolute', bottom: 1, right: 1,
    width: 13, height: 13, borderRadius: 7,
    backgroundColor: Colors.secondary, borderWidth: 2, borderColor: '#fff',
  },

  nameBlock: { flex: 1, minWidth: 0 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 3, flexWrap: 'wrap' },
  name: { fontSize: 15, fontWeight: '800', color: Colors.text },
  premiumBadge: { borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 3 },
  premiumText: { fontSize: 10, fontWeight: '800', color: '#fff' },
  speciality: { fontSize: 12, color: Colors.primary, fontWeight: '600', marginBottom: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaItem: { fontSize: 11, color: Colors.textSub },
  metaDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: Colors.textLight },

  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 5, flexShrink: 0 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: '700' },

  // Stats
  statsRow: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 12, backgroundColor: Colors.bg, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: Colors.borderLight },
  statCell: { flex: 1, alignItems: 'center', paddingVertical: 12, gap: 4 },
  statCellBorder: { borderRightWidth: 1, borderRightColor: Colors.borderLight },
  statIconWrap: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  statIcon: { fontSize: 15 },
  statValue: { fontSize: 15, fontWeight: '900' },
  statLabel: { fontSize: 10, color: Colors.textSub, fontWeight: '600' },

  // Sparkline
  sparkRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 12, gap: 10 },
  sparkLabel: { fontSize: 10, color: Colors.textLight, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  sparkWrap: { flex: 1 },

  // Contact
  contactRow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginBottom: 14, backgroundColor: Colors.bg, borderRadius: 12, padding: 10, borderWidth: 1, borderColor: Colors.borderLight },
  contactItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  contactDivider: { width: 1, height: 20, backgroundColor: Colors.border, marginHorizontal: 8 },
  contactIcon: { fontSize: 13 },
  contactText: { fontSize: 11, color: Colors.textSub, flex: 1 },

  // Actions
  actions: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 16 },
  actionBtnApprove: { flex: 1, borderRadius: 12, overflow: 'hidden' },
  actionBtnPremium: { flex: 1, borderRadius: 12, overflow: 'hidden' },
  actionBtnBlock: { flex: 1, borderRadius: 12, overflow: 'hidden' },
  actionGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 10 },
  actionOutline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 10, borderWidth: 1.5, borderRadius: 12 },
  actionIcon: { fontSize: 13, color: '#fff', fontWeight: '800' },
  actionTextLight: { fontSize: 12, fontWeight: '800', color: '#fff' },
  actionTextDark: { fontSize: 12, fontWeight: '800' },
});

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function AdminAgentsScreen() {
  const [agents, setAgents] = useState<AgentRecord[]>([]);
  const [filter, setFilter] = useState<'all' | 'approved' | 'pending' | 'blocked'>('all');

  useFocusEffect(useCallback(() => {
    getAdminAgents().then(setAgents);
  }, []));

  const update = (id: string, patch: Partial<AgentRecord>) =>
    setAgents(prev => prev.map(a => a.id === id ? { ...a, ...patch } : a));

  const stats = {
    total:    agents.length,
    approved: agents.filter(a => a.status === 'approved').length,
    premium:  agents.filter(a => a.premium).length,
    pending:  agents.filter(a => a.status === 'pending').length,
  };

  const filtered = filter === 'all' ? agents : agents.filter(a => a.status === filter);

  const totalDeals   = agents.reduce((s, a) => s + a.deals, 0);
  const avgRating    = (agents.reduce((s, a) => s + a.rating, 0) / agents.length).toFixed(1);

  return (
    <AdminShell title="Agent Management" active="agents">

      {/* ── Hero Banner ── */}
      <LinearGradient
        colors={['#0D1B2E', '#0F2D50', '#0A4A8F']}
        style={styles.hero}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <View style={styles.heroCircle1} />
        <View style={styles.heroCircle2} />
        <View style={styles.heroTop}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.heroEyebrow}>AGENT MANAGEMENT</Text>
            <Text style={styles.heroTitle} numberOfLines={1}>Agent Control Center</Text>
          </View>
          <View style={styles.heroBadge}>
            <View style={styles.heroBadgeDot} />
            <Text style={styles.heroBadgeTxt}>{stats.total} Agents</Text>
          </View>
        </View>
        <View style={styles.heroStrip}>
          {[
            { value: String(stats.total),    label: 'Total'    },
            { value: String(stats.approved), label: 'Active'   },
            { value: String(stats.premium),  label: 'Premium'  },
            { value: String(totalDeals),     label: 'Deals'    },
          ].map((s, i, arr) => (
            <View key={s.label} style={styles.heroStripItem}>
              <Text style={styles.heroStripVal}>{s.value}</Text>
              <Text style={styles.heroStripLbl}>{s.label}</Text>
              {i < arr.length - 1 && <View style={styles.heroStripDiv} />}
            </View>
          ))}
        </View>
      </LinearGradient>

      {/* ── Filter Tabs ── */}
      <View style={styles.filterRow}>
        {(['all', 'approved', 'pending', 'blocked'] as const).map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterTab, filter === f && styles.filterTabActive]}
            onPress={() => setFilter(f)}
            activeOpacity={0.8}>
            {filter === f ? (
              <LinearGradient colors={['#1D4ED8', '#0A84FF']} style={styles.filterTabGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Text style={styles.filterTabTextActive}>
                  {f === 'all' ? `All (${agents.length})` : `${STATUS_CFG[f].label} (${agents.filter(a => a.status === f).length})`}
                </Text>
              </LinearGradient>
            ) : (
              <Text style={styles.filterTabText}>
                {f === 'all' ? `All (${agents.length})` : `${STATUS_CFG[f].label} (${agents.filter(a => a.status === f).length})`}
              </Text>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Agent Cards ── */}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
        {filtered.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🤝</Text>
            <Text style={styles.emptyTitle}>No agents in this category</Text>
            <Text style={styles.emptySub}>Try a different filter</Text>
          </View>
        ) : (
          filtered.map((agent, i) => (
            <AgentCard
              key={agent.id}
              agent={agent}
              index={i}
              onUpdate={patch => update(agent.id, patch)}
            />
          ))
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </AdminShell>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  // Hero
  hero: {
    borderRadius: 20, padding: 20, marginBottom: 14,
    overflow: 'hidden',
    ...Shadow.lg,
  },
  heroCircle1: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: '#fff', opacity: 0.04, top: -60, right: -40 },
  heroCircle2: { position: 'absolute', width: 100, height: 100, borderRadius: 50,  backgroundColor: '#fff', opacity: 0.06, bottom: -20, right: 60 },
  heroTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 14, gap: 10 },
  heroEyebrow: { fontSize: 9, fontWeight: '800', color: 'rgba(255,255,255,0.45)', letterSpacing: 1.5, marginBottom: 3 },
  heroTitle: { fontSize: 18, fontWeight: '900', color: '#fff', letterSpacing: -0.4 },
  heroBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(16,185,129,0.22)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: 'rgba(16,185,129,0.35)' },
  heroBadgeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981' },
  heroBadgeTxt: { fontSize: 11, fontWeight: '800', color: '#6EE7B7' },
  heroStrip: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 14, paddingVertical: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  heroStripItem: { flex: 1, alignItems: 'center', position: 'relative' },
  heroStripVal: { fontSize: 16, fontWeight: '900', color: '#fff', letterSpacing: -0.4 },
  heroStripLbl: { fontSize: 9, color: 'rgba(255,255,255,0.45)', marginTop: 2, fontWeight: '600' },
  heroStripDiv: { position: 'absolute', right: 0, top: '15%' as any, width: 1, height: '70%' as any, backgroundColor: 'rgba(255,255,255,0.12)' },

  // Filter tabs
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  filterTab: {
    flex: 1, borderRadius: 12, overflow: 'hidden',
    backgroundColor: '#fff', borderWidth: 1.5, borderColor: Colors.borderLight,
    ...Shadow.xs,
  },
  filterTabActive: { borderColor: 'transparent' },
  filterTabGradient: { paddingVertical: 9, alignItems: 'center' },
  filterTabText: { fontSize: 11, fontWeight: '700', color: Colors.textSub, paddingVertical: 9, textAlign: 'center' },
  filterTabTextActive: { fontSize: 11, fontWeight: '800', color: '#fff' },

  // List
  list: { paddingBottom: 20 },

  // Empty
  empty: { alignItems: 'center', paddingVertical: 60, gap: 8 },
  emptyIcon: { fontSize: 40 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: Colors.text },
  emptySub: { fontSize: 13, color: Colors.textSub },
});
