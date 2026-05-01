import { AdminShell } from '@/components/admin-shell';
import { UserStore } from '@/constants/user-store';
import { VerificationStore, type VerificationStep } from '@/constants/verification-store';
import { useEffect, useMemo, useState } from 'react';
import { Dimensions, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { getAdminUsers, type UserRecord } from '@/services/admin/admin-data';

const { width: SW } = Dimensions.get('window');
const IS_MOBILE = Platform.OS !== 'web';
const DRAWER_W  = IS_MOBILE ? SW : Math.min(SW * 0.88, 420);

// ── Design tokens ─────────────────────────────────────────────────────────────
const T = {
  bg: '#F7F8FA', surface: '#FFFFFF', border: '#EAECF0', borderLight: '#F2F4F7',
  text: '#101828', textSub: '#475467', textMuted: '#98A2B3',
  primary: '#2563EB', primaryBg: '#EFF6FF',
  green: '#12B76A', greenBg: '#ECFDF3', greenText: '#027A48',
  amber: '#F79009', amberBg: '#FFFAEB', amberText: '#B54708',
  red: '#F04438', redBg: '#FEF3F2', redText: '#B42318',
  purple: '#7C3AED', purpleBg: '#F5F3FF',
};

const STATUS_CFG: Record<string, { label: string; dot: string; bg: string; text: string }> = {
  active:  { label: 'Active',  dot: T.green, bg: T.greenBg, text: T.greenText },
  pending: { label: 'Pending', dot: T.amber, bg: T.amberBg, text: T.amberText },
  blocked: { label: 'Blocked', dot: T.red,   bg: T.redBg,   text: T.redText   },
};
const ROLE_CFG: Record<string, { bg: string; text: string; icon: string }> = {
  Buyer: { bg: T.primaryBg, text: T.primary, icon: '🛒' },
  Owner: { bg: T.purpleBg,  text: T.purple,  icon: '🏠' },
  Agent: { bg: T.greenBg,   text: T.greenText, icon: '🤝' },
};
const VERIFY_CFG: Record<string, { color: string; bg: string; icon: string }> = {
  basic:    { color: T.textMuted, bg: T.borderLight, icon: '○' },
  advanced: { color: T.primary,  bg: T.primaryBg,   icon: '◑' },
  premium:  { color: T.amber,    bg: T.amberBg,      icon: '●' },
};
const AV_PALETTE = [T.primary, T.green, T.purple, T.amber, T.red, '#0891B2'];

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ value, label, color, bg }: { value: number; label: string; color: string; bg: string }) {
  return (
    <View style={[sc.wrap, { borderColor: T.border }]}>
      <View style={[sc.dot, { backgroundColor: bg }]}>
        <View style={[sc.dotInner, { backgroundColor: color }]} />
      </View>
      <Text style={[sc.val, { color }]}>{value}</Text>
      <Text style={sc.lbl}>{label}</Text>
    </View>
  );
}
const sc = StyleSheet.create({
  wrap:     { flex: 1, alignItems: 'center', paddingVertical: 14, backgroundColor: T.surface, borderRadius: 12, borderWidth: 1, gap: 4 },
  dot:      { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  dotInner: { width: 10, height: 10, borderRadius: 5 },
  val:      { fontSize: 20, fontWeight: '700', letterSpacing: -0.5 },
  lbl:      { fontSize: 11, color: T.textMuted, fontWeight: '500' },
});

// ── User row ──────────────────────────────────────────────────────────────────
function UserRow({ user, index, isSelected, onPress }: {
  user: UserRecord; index: number; isSelected: boolean; onPress: () => void;
}) {
  const sc2 = STATUS_CFG[user.status];
  const avc = AV_PALETTE[index % AV_PALETTE.length];
  return (
    <TouchableOpacity
      style={[row.wrap, isSelected && row.wrapSel]}
      onPress={onPress} activeOpacity={0.7}>
      <View style={[row.av, { backgroundColor: avc + '18' }]}>
        <Text style={[row.avTxt, { color: avc }]}>{user.name[0].toUpperCase()}</Text>
      </View>
      <View style={row.nameCol}>
        <Text style={row.name} numberOfLines={1}>{user.name}</Text>
        <Text style={row.email} numberOfLines={1}>{user.email}</Text>
      </View>
      <View style={[row.badge, { backgroundColor: sc2.bg }]}>
        <View style={[row.dot, { backgroundColor: sc2.dot }]} />
        <Text style={[row.badgeTxt, { color: sc2.text }]}>{sc2.label}</Text>
      </View>
      <Text style={[row.chevron, isSelected && { color: T.primary }]}>›</Text>
    </TouchableOpacity>
  );
}
const row = StyleSheet.create({
  wrap:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 10, borderBottomWidth: 1, borderBottomColor: T.borderLight },
  wrapSel:  { backgroundColor: T.primaryBg },
  av:       { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avTxt:    { fontSize: 14, fontWeight: '700' },
  nameCol:  { flex: 1, minWidth: 0 },
  name:     { fontSize: 13, fontWeight: '600', color: T.text, marginBottom: 1 },
  email:    { fontSize: 11, color: T.textMuted },
  badge:    { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, flexShrink: 0 },
  dot:      { width: 5, height: 5, borderRadius: 3 },
  badgeTxt: { fontSize: 11, fontWeight: '600' },
  chevron:  { fontSize: 18, color: T.borderLight, flexShrink: 0 },
});

// ── Detail drawer ─────────────────────────────────────────────────────────────
function DetailDrawer({ user, onClose, onUpdate }: {
  user: UserRecord; onClose: () => void; onUpdate: (p: Partial<UserRecord>) => void;
}) {
  const sc2 = STATUS_CFG[user.status];
  const rc  = ROLE_CFG[user.role] ?? ROLE_CFG.Buyer;
  const [verSteps, setVerSteps] = useState<VerificationStep[]>([]);

  useEffect(() => {
    VerificationStore.get(user.id).then(s => setVerSteps(s.steps));
  }, [user.id]);

  const handleVerAction = async (stepId: VerificationStep['id'], action: 'approve' | 'reject') => {
    if (action === 'approve') {
      const s = await VerificationStore.approveStep(stepId, user.id);
      setVerSteps(s.steps);
      const levelMap: Record<string, UserRecord['verification']> = { trusted: 'premium', advanced: 'advanced', basic: 'basic' };
      onUpdate({ verification: levelMap[s.trustLevel] ?? 'basic' });
    } else {
      const s = await VerificationStore.rejectStep(stepId, 'Does not meet requirements', user.id);
      setVerSteps(s.steps);
    }
  };

  const reviewableSteps = verSteps.filter(s =>
    (s.id === 'cnic' || s.id === 'premium') &&
    (s.status === 'reviewing' || s.status === 'completed' || s.status === 'rejected')
  );

  return (
    <View style={dr.root}>
      {!IS_MOBILE && <TouchableOpacity style={dr.backdrop} activeOpacity={1} onPress={onClose} />}
      <View style={dr.panel}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={dr.scroll}>

          {/* Header */}
          <View style={dr.header}>
            <TouchableOpacity style={dr.closeBtn} onPress={onClose}>
              <Text style={dr.closeTxt}>✕</Text>
            </TouchableOpacity>
            <View style={dr.avatarWrap}>
              <Text style={dr.avatarTxt}>{user.name[0].toUpperCase()}</Text>
            </View>
            <Text style={dr.name}>{user.name}</Text>
            <Text style={dr.email}>{user.email}</Text>
            <View style={dr.badges}>
              <View style={[dr.badge, { backgroundColor: rc.bg }]}>
                <Text style={[dr.badgeTxt, { color: rc.text }]}>{rc.icon} {user.role}</Text>
              </View>
              <View style={[dr.badge, { backgroundColor: sc2.bg }]}>
                <View style={[dr.badgeDot, { backgroundColor: sc2.dot }]} />
                <Text style={[dr.badgeTxt, { color: sc2.text }]}>{sc2.label}</Text>
              </View>
            </View>
          </View>

          {/* Info tiles */}
          <View style={dr.section}>
            <Text style={dr.sectionTitle}>ACCOUNT INFO</Text>
            <View style={dr.tileGrid}>
              {[
                { label: 'User ID',      value: user.id,           icon: '🔑' },
                { label: 'Joined',       value: user.joined,       icon: '📅' },
                { label: 'Role',         value: user.role,         icon: '👤' },
                { label: 'Verification', value: user.verification, icon: '🛡️' },
              ].map(t => (
                <View key={t.label} style={dr.tile}>
                  <Text style={dr.tileIcon}>{t.icon}</Text>
                  <Text style={dr.tileLbl}>{t.label}</Text>
                  <Text style={dr.tileVal} numberOfLines={1}>{t.value}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Status control */}
          <View style={dr.section}>
            <Text style={dr.sectionTitle}>ACCOUNT STATUS</Text>
            <View style={dr.ctrlRow}>
              <TouchableOpacity style={[dr.ctrlBtn, { backgroundColor: T.greenBg, borderColor: '#A7F3D0' }]} onPress={() => onUpdate({ status: 'active' })} activeOpacity={0.85}>
                <Text style={[dr.ctrlTxt, { color: T.greenText }]}>✓ Approve</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[dr.ctrlBtn, user.status === 'blocked'
                  ? { backgroundColor: T.amberBg, borderColor: '#FDE68A' }
                  : { backgroundColor: T.redBg, borderColor: '#FECACA' }]}
                onPress={() => onUpdate({ status: user.status === 'blocked' ? 'active' : 'blocked' })}
                activeOpacity={0.85}>
                <Text style={[dr.ctrlTxt, { color: user.status === 'blocked' ? T.amberText : T.redText }]}>
                  {user.status === 'blocked' ? '↩ Unblock' : '⊘ Block'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Verification tier */}
          <View style={dr.section}>
            <Text style={dr.sectionTitle}>VERIFICATION TIER</Text>
            <View style={dr.tierRow}>
              {(['basic', 'advanced', 'premium'] as const).map(level => {
                const cfg = VERIFY_CFG[level];
                const on  = user.verification === level;
                return (
                  <TouchableOpacity key={level}
                    style={[dr.tierBtn, { backgroundColor: on ? cfg.color : T.bg, borderColor: on ? cfg.color : T.border }]}
                    onPress={() => onUpdate({ verification: level })} activeOpacity={0.85}>
                    <Text style={[dr.tierLbl, { color: on ? '#fff' : cfg.color }]}>
                      {cfg.icon} {level.charAt(0).toUpperCase() + level.slice(1)}
                    </Text>
                    {on && <Text style={dr.tierCheck}>✓</Text>}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Document review */}
          {reviewableSteps.length > 0 && (
            <View style={dr.section}>
              <Text style={dr.sectionTitle}>DOCUMENT REVIEW</Text>
              {reviewableSteps.map(step => (
                <View key={step.id} style={dr.docRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={dr.docLabel}>{step.label}</Text>
                    <Text style={[dr.docStatus,
                      step.status === 'reviewing' && { color: T.primary },
                      step.status === 'rejected'  && { color: T.red },
                      step.status === 'completed' && { color: T.green },
                    ]}>{step.sublabel}</Text>
                  </View>
                  {step.status === 'reviewing' ? (
                    <View style={dr.docActions}>
                      <TouchableOpacity style={[dr.docBtn, { backgroundColor: T.greenBg, borderColor: '#A7F3D0' }]}
                        onPress={() => handleVerAction(step.id, 'approve')} activeOpacity={0.85}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: T.greenText }}>✓ Approve</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[dr.docBtn, { backgroundColor: T.redBg, borderColor: '#FECACA' }]}
                        onPress={() => handleVerAction(step.id, 'reject')} activeOpacity={0.85}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: T.redText }}>✕ Reject</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <Text style={{ fontSize: 18 }}>{step.status === 'completed' ? '✅' : '❌'}</Text>
                  )}
                </View>
              ))}
            </View>
          )}

          {IS_MOBILE && (
            <View style={dr.section}>
              <TouchableOpacity style={dr.backBtn} onPress={onClose} activeOpacity={0.85}>
                <Text style={dr.backBtnTxt}>← Back to Users</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const dr = StyleSheet.create({
  root:     { ...StyleSheet.absoluteFillObject, flexDirection: IS_MOBILE ? 'column' : 'row', zIndex: 100 },
  backdrop: { flex: 1, backgroundColor: 'rgba(16,24,40,0.4)' },
  panel:    { width: DRAWER_W, backgroundColor: T.bg, shadowColor: '#101828', shadowOffset: IS_MOBILE ? { width: 0, height: -4 } : { width: -4, height: 0 }, shadowOpacity: 0.12, shadowRadius: 24, elevation: 20 },
  scroll:   { paddingBottom: 48 },
  header:   { backgroundColor: T.surface, padding: 24, paddingTop: IS_MOBILE ? 52 : 48, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: T.border },
  closeBtn: { position: 'absolute', top: 16, right: 16, width: 32, height: 32, borderRadius: 8, backgroundColor: T.bg, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: T.border },
  closeTxt: { color: T.textSub, fontSize: 13, fontWeight: '700' },
  avatarWrap:{ width: 64, height: 64, borderRadius: 20, backgroundColor: T.primaryBg, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  avatarTxt: { fontSize: 26, fontWeight: '700', color: T.primary },
  name:     { fontSize: 18, fontWeight: '700', color: T.text, marginBottom: 4 },
  email:    { fontSize: 13, color: T.textMuted, marginBottom: 12 },
  badges:   { flexDirection: 'row', gap: 8 },
  badge:    { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  badgeTxt: { fontSize: 12, fontWeight: '600' },
  section:  { paddingHorizontal: 20, paddingTop: 20 },
  sectionTitle: { fontSize: 10, fontWeight: '700', color: T.textMuted, letterSpacing: 1.2, marginBottom: 12, textTransform: 'uppercase' },
  tileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile:     { flex: 1, minWidth: 130, backgroundColor: T.surface, borderRadius: 12, padding: 12, gap: 3, borderWidth: 1, borderColor: T.border },
  tileIcon: { fontSize: 16, marginBottom: 2 },
  tileLbl:  { fontSize: 10, color: T.textMuted, fontWeight: '600', textTransform: 'uppercase' },
  tileVal:  { fontSize: 13, fontWeight: '600', color: T.text },
  ctrlRow:  { flexDirection: 'row', gap: 8 },
  ctrlBtn:  { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 10, paddingVertical: 12, borderWidth: 1.5 },
  ctrlTxt:  { fontSize: 13, fontWeight: '700' },
  tierRow:  { flexDirection: 'row', gap: 8 },
  tierBtn:  { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 10, borderRadius: 10, borderWidth: 1.5 },
  tierLbl:  { fontSize: 12, fontWeight: '600' },
  tierCheck:{ fontSize: 11, color: '#fff', fontWeight: '700' },
  backBtn:  { backgroundColor: T.bg, borderRadius: 10, paddingVertical: 13, alignItems: 'center', borderWidth: 1, borderColor: T.border },
  backBtnTxt:{ fontSize: 14, fontWeight: '600', color: T.textSub },
  docRow:   { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: T.surface, borderRadius: 10, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: T.border },
  docLabel: { fontSize: 13, fontWeight: '600', color: T.text, marginBottom: 2 },
  docStatus:{ fontSize: 11, fontWeight: '500', color: T.textMuted },
  docActions:{ flexDirection: 'row', gap: 6 },
  docBtn:   { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 1.5 },
});

// ── Main screen ───────────────────────────────────────────────────────────────
export default function AdminUsersScreen() {
  const [users, setUsers]           = useState<UserRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filterStatus, setFilter]   = useState('all');

  useEffect(() => {
    getAdminUsers().then(converted => {
      setUsers(converted);
    });
  }, []);

  const selectedUser = useMemo(() => users.find(u => u.id === selectedId) ?? null, [users, selectedId]);
  const filtered     = useMemo(() => filterStatus === 'all' ? users : users.filter(u => u.status === filterStatus), [users, filterStatus]);
  const stats        = useMemo(() => ({
    total:   users.length,
    active:  users.filter(u => u.status === 'active').length,
    pending: users.filter(u => u.status === 'pending').length,
    blocked: users.filter(u => u.status === 'blocked').length,
  }), [users]);

  const update = async (id: string, patch: Partial<UserRecord>) => {
    setUsers(prev => prev.map(u => u.id === id ? { ...u, ...patch } : u));
    if (patch.status === 'active')  await UserStore.approveUser(id);
    if (patch.status === 'blocked') await UserStore.blockUser(id);
    if (patch.verification)         await UserStore.setVerification(id, patch.verification as any);
  };

  return (
    <AdminShell title="User Management" active="users">
      <View style={styles.root}>

        {/* Stats */}
        <View style={styles.statsRow}>
          <StatCard value={stats.total}   label="Total"   color={T.primary} bg={T.primaryBg} />
          <StatCard value={stats.active}  label="Active"  color={T.green}   bg={T.greenBg}   />
          <StatCard value={stats.pending} label="Pending" color={T.amber}   bg={T.amberBg}   />
          <StatCard value={stats.blocked} label="Blocked" color={T.red}     bg={T.redBg}     />
        </View>

        {/* Table */}
        <View style={styles.tableCard}>
          <View style={styles.toolbar}>
            <View style={styles.toolbarLeft}>
              <Text style={styles.toolbarTitle}>All Users</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeTxt}>{filtered.length}</Text>
              </View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
              {['all', 'active', 'pending', 'blocked'].map(f => (
                <TouchableOpacity key={f}
                  style={[styles.filterPill, filterStatus === f && styles.filterPillOn]}
                  onPress={() => setFilter(f)} activeOpacity={0.8}>
                  <Text style={[styles.filterTxt, filterStatus === f && styles.filterTxtOn]}>
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.colHeader}>
            <View style={{ width: 46 }} />
            <Text style={[styles.colTxt, { flex: 1 }]}>USER</Text>
            <Text style={styles.colTxt}>STATUS</Text>
            <View style={{ width: 20 }} />
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {filtered.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyIcon}>🔍</Text>
                <Text style={styles.emptyTxt}>No users match this filter</Text>
              </View>
            ) : (
              filtered.map((user, i) => (
                <UserRow key={user.id} user={user} index={i}
                  isSelected={selectedId === user.id}
                  onPress={() => setSelectedId(p => p === user.id ? null : user.id)} />
              ))
            )}
          </ScrollView>
        </View>
      </View>

      {selectedUser && (
        <DetailDrawer
          user={selectedUser}
          onClose={() => setSelectedId(null)}
          onUpdate={patch => update(selectedUser.id, patch)}
        />
      )}
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  root:         { flex: 1, gap: 12 },
  statsRow:     { flexDirection: 'row', gap: 8 },
  tableCard:    { flex: 1, backgroundColor: T.surface, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: T.border, shadowColor: '#101828', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  toolbar:      { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: T.borderLight, gap: 10 },
  toolbarLeft:  { flexDirection: 'row', alignItems: 'center', gap: 8 },
  toolbarTitle: { fontSize: 14, fontWeight: '700', color: T.text },
  countBadge:   { backgroundColor: T.primaryBg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  countBadgeTxt:{ fontSize: 12, fontWeight: '700', color: T.primary },
  filters:      { gap: 6, paddingRight: 4 },
  filterPill:   { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: T.bg, borderWidth: 1, borderColor: T.border },
  filterPillOn: { backgroundColor: T.primary, borderColor: T.primary },
  filterTxt:    { fontSize: 12, fontWeight: '500', color: T.textSub },
  filterTxtOn:  { color: '#fff', fontWeight: '600' },
  colHeader:    { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, backgroundColor: T.bg, borderBottomWidth: 1, borderBottomColor: T.borderLight, gap: 10 },
  colTxt:       { fontSize: 10, fontWeight: '700', color: T.textMuted, letterSpacing: 0.6, textTransform: 'uppercase' },
  empty:        { alignItems: 'center', paddingVertical: 48, gap: 8 },
  emptyIcon:    { fontSize: 28 },
  emptyTxt:     { fontSize: 13, color: T.textMuted, fontWeight: '500' },
});
