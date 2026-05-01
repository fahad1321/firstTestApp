import { AdminShell } from '@/components/admin-shell';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert, ScrollView, StyleSheet, Switch,
  Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import {
  SubAdminStore,
  getAdminSession,
  type SubAdmin,
  type SubAdminPermission,
} from '@/services/admin/admin-auth';

// ─── Permission config ────────────────────────────────────────────────────────
const ALL_PERMISSIONS: { key: SubAdminPermission; label: string; icon: string; color: string }[] = [
  { key: 'users',      label: 'Users',      icon: '👥', color: '#0A84FF' },
  { key: 'properties', label: 'Listings',   icon: '🏘️', color: '#10B981' },
  { key: 'agents',     label: 'Agents',     icon: '🤝', color: '#8B5CF6' },
  { key: 'deals',      label: 'Deals',      icon: '💼', color: '#F59E0B' },
  { key: 'reports',    label: 'Reports',    icon: '📈', color: '#06B6D4' },
  { key: 'messages',   label: 'Messages',   icon: '💬', color: '#EF4444' },
  { key: 'settings',   label: 'Settings',   icon: '⚙️', color: '#64748B' },
];

const AV_COLORS = ['#0A84FF', '#10B981', '#8B5CF6', '#F59E0B', '#EF4444', '#06B6D4'];

// ─── Sub-admin card ───────────────────────────────────────────────────────────
function AdminCard({ admin, index, onToggle, onDelete, onEditPerms }: {
  admin: SubAdmin;
  index: number;
  onToggle: () => void;
  onDelete: () => void;
  onEditPerms: () => void;
}) {
  const color = AV_COLORS[index % AV_COLORS.length];
  const joined = admin.createdAt.slice(0, 10);
  const lastLogin = admin.lastLogin
    ? new Date(admin.lastLogin).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    : 'Never';

  return (
    <View style={[ac.wrap, !admin.isActive && ac.wrapInactive]}>
      {/* Gradient top bar */}
      <LinearGradient
        colors={admin.isActive ? [color, color + 'CC'] : ['#94A3B8', '#CBD5E1']}
        style={ac.topBar}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
      />

      <View style={ac.body}>
        {/* Avatar + info */}
        <View style={ac.header}>
          <LinearGradient
            colors={admin.isActive ? [color, color + 'CC'] : ['#94A3B8', '#CBD5E1']}
            style={ac.avatarRing}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <View style={ac.avatarInner}>
              <Text style={ac.avatarTxt}>{admin.name[0].toUpperCase()}</Text>
            </View>
          </LinearGradient>

          <View style={ac.info}>
            <View style={ac.nameRow}>
              <Text style={ac.name} numberOfLines={1}>{admin.name}</Text>
              <View style={[ac.roleBadge, { backgroundColor: color + '18' }]}>
                <Text style={[ac.roleTxt, { color }]}>Admin</Text>
              </View>
            </View>
            <Text style={ac.email} numberOfLines={1}>{admin.email}</Text>
            <View style={ac.metaRow}>
              <Text style={ac.meta}>📅 {joined}</Text>
              <View style={ac.metaDot} />
              <Text style={ac.meta}>🕐 {lastLogin}</Text>
            </View>
          </View>

          {/* Active toggle */}
          <Switch
            value={admin.isActive}
            onValueChange={onToggle}
            trackColor={{ false: '#E2E8F0', true: color }}
            thumbColor="#fff"
          />
        </View>

        {/* Permissions */}
        <View style={ac.permsSection}>
          <Text style={ac.permsLabel}>PERMISSIONS ({admin.permissions.length}/{ALL_PERMISSIONS.length})</Text>
          <View style={ac.permsRow}>
            {ALL_PERMISSIONS.map(p => {
              const has = admin.permissions.includes(p.key);
              return (
                <View
                  key={p.key}
                  style={[ac.permChip, has
                    ? { backgroundColor: p.color + '18', borderColor: p.color + '40' }
                    : { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' }
                  ]}>
                  <Text style={ac.permIcon}>{p.icon}</Text>
                  <Text style={[ac.permTxt, { color: has ? p.color : '#94A3B8' }]}>{p.label}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Actions */}
        <View style={ac.actions}>
          <TouchableOpacity style={ac.editBtn} onPress={onEditPerms} activeOpacity={0.85}>
            <LinearGradient colors={[color, color + 'CC']} style={ac.editGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Text style={ac.editIcon}>⚙️</Text>
              <Text style={ac.editTxt}>Edit Permissions</Text>
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity style={ac.deleteBtn} onPress={onDelete} activeOpacity={0.85}>
            <Text style={ac.deleteTxt}>🗑 Remove</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const ac = StyleSheet.create({
  wrap: {
    backgroundColor: '#fff', borderRadius: 16, marginBottom: 12,
    overflow: 'hidden', borderWidth: 1, borderColor: '#EAECF0',
    shadowColor: '#101828', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  wrapInactive: { opacity: 0.55 },
  topBar: { height: 3 },
  body: { padding: 16 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 14 },
  avatarRing: { width: 48, height: 48, borderRadius: 14, padding: 2, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarInner: { width: '100%', height: '100%', borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { fontSize: 18, fontWeight: '700', color: '#101828' },
  info: { flex: 1, minWidth: 0 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 3, flexWrap: 'wrap' },
  name: { fontSize: 14, fontWeight: '700', color: '#101828' },
  roleBadge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  roleTxt: { fontSize: 10, fontWeight: '700' },
  email: { fontSize: 12, color: '#475467', marginBottom: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meta: { fontSize: 11, color: '#98A2B3' },
  metaDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: '#EAECF0' },
  permsSection: { marginBottom: 14 },
  permsLabel: { fontSize: 9, fontWeight: '700', color: '#98A2B3', letterSpacing: 1.2, marginBottom: 8, textTransform: 'uppercase' },
  permsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  permChip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, borderWidth: 1 },
  permIcon: { fontSize: 11 },
  permTxt: { fontSize: 11, fontWeight: '500' },
  actions: { flexDirection: 'row', gap: 8 },
  editBtn: { flex: 2, borderRadius: 10, overflow: 'hidden' },
  editGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10 },
  editIcon: { fontSize: 13 },
  editTxt: { fontSize: 12, fontWeight: '700', color: '#fff' },
  deleteBtn: { flex: 1, borderRadius: 10, backgroundColor: '#FEF3F2', borderWidth: 1.5, borderColor: '#FECACA', alignItems: 'center', justifyContent: 'center', paddingVertical: 10 },
  deleteTxt: { fontSize: 12, fontWeight: '600', color: '#B42318' },
});

// ─── Create Admin Form ────────────────────────────────────────────────────────
function CreateAdminForm({ onCreated }: { onCreated: () => void }) {
  const [name,     setName]     = useState('');
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  const handleCreate = async () => {
    if (!name.trim())  { setError('Name is required.'); return; }
    if (!email.trim()) { setError('Email is required.'); return; }
    if (!/\S+@\S+\.\S+/.test(email)) { setError('Enter a valid email.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setError('');
    setLoading(true);
    try {
      // Sub-admins always get full access to all sections
      const allPerms = ALL_PERMISSIONS.map(p => p.key);
      await SubAdminStore.create({ name, email, password, permissions: allPerms });
      setName(''); setEmail(''); setPassword('');
      onCreated();
    } catch (e: any) {
      setError(e.message ?? 'Failed to create admin.');
    }
    setLoading(false);
  };

  return (
    <View style={cf.wrap}>
      <LinearGradient colors={['#0D1B2E', '#0F2D50']} style={cf.header} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <View style={cf.headerDecor} />
        <Text style={cf.headerEyebrow}>SUPER ADMIN</Text>
        <Text style={cf.headerTitle}>Create New Admin</Text>
        <Text style={cf.headerSub}>New admin will have full access to all sections</Text>
      </LinearGradient>

      <View style={cf.body}>
        {!!error && (
          <View style={cf.errorBox}>
            <Text style={cf.errorIcon}>⚠️</Text>
            <Text style={cf.errorTxt}>{error}</Text>
          </View>
        )}

        <Text style={cf.label}>Full Name</Text>
        <View style={cf.inputWrap}>
          <Text style={cf.inputIcon}>👤</Text>
          <TextInput style={cf.input} placeholder="e.g. Fahad Khan" placeholderTextColor="#94A3B8"
            value={name} onChangeText={t => { setName(t); setError(''); }} autoCapitalize="words" />
        </View>

        <Text style={cf.label}>Email Address</Text>
        <View style={cf.inputWrap}>
          <Text style={cf.inputIcon}>✉️</Text>
          <TextInput style={cf.input} placeholder="admin@propdeal.com" placeholderTextColor="#94A3B8"
            value={email} onChangeText={t => { setEmail(t); setError(''); }}
            keyboardType="email-address" autoCapitalize="none" />
        </View>

        <Text style={cf.label}>Password</Text>
        <View style={cf.inputWrap}>
          <Text style={cf.inputIcon}>🔒</Text>
          <TextInput style={[cf.input, { flex: 1 }]} placeholder="Min. 6 characters" placeholderTextColor="#94A3B8"
            value={password} onChangeText={t => { setPassword(t); setError(''); }} secureTextEntry={!showPass} />
          <TouchableOpacity onPress={() => setShowPass(v => !v)} style={{ padding: 4 }}>
            <Text style={{ fontSize: 16 }}>{showPass ? '🙈' : '👁️'}</Text>
          </TouchableOpacity>
        </View>

        {/* Full access notice */}
        <View style={cf.accessNote}>
          <Text style={cf.accessNoteIcon}>🛡️</Text>
          <View style={{ flex: 1 }}>
            <Text style={cf.accessNoteTitle}>Full Access Granted</Text>
            <Text style={cf.accessNoteSub}>Sub-admins have access to all sections except Admin Management</Text>
          </View>
        </View>

        <TouchableOpacity style={[cf.submitBtn, loading && { opacity: 0.7 }]}
          onPress={handleCreate} disabled={loading} activeOpacity={0.88}>
          <LinearGradient colors={['#1D4ED8', '#0A84FF']} style={cf.submitGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Text style={cf.submitTxt}>{loading ? 'Creating...' : '+ Create Admin Account'}</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const cf = StyleSheet.create({
  wrap: { backgroundColor: '#fff', borderRadius: 16, marginBottom: 12, overflow: 'hidden', borderWidth: 1, borderColor: '#EAECF0' },
  header: { padding: 20, position: 'relative', overflow: 'hidden', backgroundColor: '#1D2939' },
  headerDecor: { position: 'absolute', width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.04)', top: -40, right: -40 },
  headerEyebrow: { fontSize: 9, fontWeight: '700', color: 'rgba(255,255,255,0.4)', letterSpacing: 1.5, marginBottom: 4, textTransform: 'uppercase' },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 4 },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.5)' },
  body: { padding: 16 },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FEF3F2', borderRadius: 10, padding: 12, marginBottom: 14, borderWidth: 1, borderColor: '#FECACA' },
  errorIcon: { fontSize: 14 },
  errorTxt: { flex: 1, fontSize: 13, color: '#B42318', fontWeight: '500' },
  label: { fontSize: 12, fontWeight: '600', color: '#344054', marginBottom: 6, marginTop: 4 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: '#EAECF0', borderRadius: 10, paddingHorizontal: 12, backgroundColor: '#F9FAFB', gap: 8, marginBottom: 12 },
  inputIcon: { fontSize: 15 },
  input: { flex: 1, paddingVertical: 11, fontSize: 14, color: '#101828' },
  accessNote: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#ECFDF3', borderRadius: 10, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: '#A7F3D0' },
  accessNoteIcon: { fontSize: 18 },
  accessNoteTitle: { fontSize: 13, fontWeight: '700', color: '#027A48', marginBottom: 2 },
  accessNoteSub: { fontSize: 11, color: '#047857', lineHeight: 16 },
  submitBtn: { borderRadius: 12, overflow: 'hidden' },
  submitGrad: { paddingVertical: 13, alignItems: 'center' },
  submitTxt: { fontSize: 14, fontWeight: '700', color: '#fff' },
});

// ─── Edit Permissions Modal ───────────────────────────────────────────────────
function EditPermsSheet({ admin, onClose, onSaved }: {
  admin: SubAdmin; onClose: () => void; onSaved: () => void;
}) {
  const [perms, setPerms] = useState<SubAdminPermission[]>([...admin.permissions]);
  const [saving, setSaving] = useState(false);

  const toggle = (key: SubAdminPermission) =>
    setPerms(prev => prev.includes(key) ? prev.filter(p => p !== key) : [...prev, key]);

  const save = async () => {
    setSaving(true);
    await SubAdminStore.updatePermissions(admin.id, perms);
    setSaving(false);
    onSaved();
    onClose();
  };

  return (
    <View style={ep.overlay}>
      <TouchableOpacity style={ep.backdrop} activeOpacity={1} onPress={onClose} />
      <View style={ep.sheet}>
        <View style={ep.handle} />
        <Text style={ep.title}>Edit Permissions</Text>
        <Text style={ep.sub}>{admin.name} · {admin.email}</Text>

        <View style={ep.grid}>
          {ALL_PERMISSIONS.map(p => {
            const active = perms.includes(p.key);
            return (
              <TouchableOpacity
                key={p.key}
                style={[ep.tile, active
                  ? { backgroundColor: p.color + '15', borderColor: p.color }
                  : { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' }
                ]}
                onPress={() => toggle(p.key)}
                activeOpacity={0.8}>
                <Text style={ep.tileIcon}>{p.icon}</Text>
                <Text style={[ep.tileTxt, { color: active ? p.color : '#94A3B8' }]}>{p.label}</Text>
                {active && <Text style={[ep.check, { color: p.color }]}>✓</Text>}
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={ep.footer}>
          <TouchableOpacity style={ep.cancelBtn} onPress={onClose} activeOpacity={0.8}>
            <Text style={ep.cancelTxt}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[ep.saveBtn, saving && { opacity: 0.7 }]}
            onPress={save} disabled={saving} activeOpacity={0.88}>
            <LinearGradient colors={['#1D4ED8', '#0A84FF']} style={ep.saveGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Text style={ep.saveTxt}>{saving ? 'Saving...' : 'Save Changes'}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const ep = StyleSheet.create({
  overlay:  { ...StyleSheet.absoluteFillObject, zIndex: 200 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(16,24,40,0.5)' },
  sheet:    { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 36, shadowColor: '#101828', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.12, shadowRadius: 24, elevation: 20 },
  handle:   { width: 36, height: 4, borderRadius: 2, backgroundColor: '#EAECF0', alignSelf: 'center', marginBottom: 16 },
  title:    { fontSize: 16, fontWeight: '700', color: '#101828', marginBottom: 4 },
  sub:      { fontSize: 12, color: '#98A2B3', marginBottom: 16 },
  grid:     { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  tile:     { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9 },
  tileIcon: { fontSize: 14 },
  tileTxt:  { fontSize: 12, fontWeight: '600' },
  check:    { fontSize: 12, fontWeight: '700' },
  footer:   { flexDirection: 'row', gap: 10 },
  cancelBtn:{ flex: 1, borderRadius: 10, backgroundColor: '#F9FAFB', paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: '#EAECF0' },
  cancelTxt:{ fontSize: 14, fontWeight: '600', color: '#475467' },
  saveBtn:  { flex: 2, borderRadius: 10, overflow: 'hidden' },
  saveGrad: { paddingVertical: 12, alignItems: 'center' },
  saveTxt:  { fontSize: 14, fontWeight: '700', color: '#fff' },
});

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function AdminAdminsScreen() {
  const [admins,       setAdmins]       = useState<SubAdmin[]>([]);
  const [editAdmin,    setEditAdmin]    = useState<SubAdmin | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean | null>(null);

  const load = useCallback(() => {
    SubAdminStore.getAll().then(setAdmins);
  }, []);

  useFocusEffect(useCallback(() => {
    load();
    getAdminSession().then(s => setIsSuperAdmin(s?.user.role === 'superadmin'));
  }, [load]));

  const handleToggle = async (id: string) => {
    await SubAdminStore.toggleActive(id);
    load();
  };

  const handleDelete = (admin: SubAdmin) => {
    Alert.alert(
      'Remove Admin',
      `Remove "${admin.name}" from the admin panel? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: async () => { await SubAdminStore.remove(admin.id); load(); } },
      ]
    );
  };

  const stats = {
    total:    admins.length,
    active:   admins.filter(a => a.isActive).length,
    inactive: admins.filter(a => !a.isActive).length,
  };

  return (
    <AdminShell title="Admin Management" active="admins">

      {/* ── Access wall — sub-admins cannot see this screen ── */}
      {isSuperAdmin === false && (
        <View style={styles.wall}>
          <Text style={styles.wallIcon}>🔒</Text>
          <Text style={styles.wallTitle}>Super Admin Only</Text>
          <Text style={styles.wallSub}>Only the Super Admin can create or manage admin accounts.</Text>
        </View>
      )}

      {/* ── Full screen — superadmin only ── */}
      {isSuperAdmin === true && (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.page}>

          {/* Stats row */}
          <View style={styles.statsRow}>
            {[
              { label: 'Total Admins', value: stats.total,    gc: ['#0A84FF', '#0055CC'] as [string, string] },
              { label: 'Active',       value: stats.active,   gc: ['#10B981', '#047857'] as [string, string] },
              { label: 'Inactive',     value: stats.inactive, gc: ['#94A3B8', '#64748B'] as [string, string] },
            ].map(s => (
              <View key={s.label} style={styles.statCard}>
                <LinearGradient colors={s.gc} style={styles.statGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                  <Text style={styles.statVal}>{s.value}</Text>
                  <Text style={styles.statLbl}>{s.label}</Text>
                </LinearGradient>
              </View>
            ))}
          </View>

          {/* Create form */}
          <CreateAdminForm onCreated={load} />

          {/* Existing sub-admins */}
          {admins.length > 0 && (
            <>
              <View style={styles.sectionHead}>
                <Text style={styles.sectionTitle}>Admin Accounts</Text>
                <Text style={styles.sectionSub}>{admins.length} account{admins.length !== 1 ? 's' : ''}</Text>
              </View>
              {admins.map((admin, i) => (
                <AdminCard
                  key={admin.id}
                  admin={admin}
                  index={i}
                  onToggle={() => handleToggle(admin.id)}
                  onDelete={() => handleDelete(admin)}
                  onEditPerms={() => setEditAdmin(admin)}
                />
              ))}
            </>
          )}

          {admins.length === 0 && (
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>🛡️</Text>
              <Text style={styles.emptyTitle}>No sub-admins yet</Text>
              <Text style={styles.emptySub}>Create your first admin account above</Text>
            </View>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      )}

      {/* Edit permissions sheet */}
      {editAdmin && (
        <EditPermsSheet
          admin={editAdmin}
          onClose={() => setEditAdmin(null)}
          onSaved={load}
        />
      )}
    </AdminShell>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  page: { paddingBottom: 20 },

  // access wall
  wall:      { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, gap: 12 },
  wallIcon:  { fontSize: 48 },
  wallTitle: { fontSize: 18, fontWeight: '700', color: '#101828' },
  wallSub:   { fontSize: 14, color: '#98A2B3', textAlign: 'center', lineHeight: 22 },

  statsRow:  { flexDirection: 'row', gap: 10, marginBottom: 14 },
  statCard:  { flex: 1, borderRadius: 14, overflow: 'hidden', shadowColor: '#101828', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  statGrad:  { padding: 14, alignItems: 'center' },
  statVal:   { fontSize: 20, fontWeight: '700', color: '#fff', letterSpacing: -0.5 },
  statLbl:   { fontSize: 10, color: 'rgba(255,255,255,0.7)', fontWeight: '500', marginTop: 2 },

  sectionHead:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 10 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#101828' },
  sectionSub:   { fontSize: 11, color: '#98A2B3' },

  empty:      { alignItems: 'center', paddingVertical: 48, gap: 8 },
  emptyIcon:  { fontSize: 40 },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: '#101828' },
  emptySub:   { fontSize: 13, color: '#98A2B3' },
});
