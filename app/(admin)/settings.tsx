import { AdminShell } from '@/components/admin-shell';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { logoutAdmin, getAdminSession, type AdminUser } from '@/services/admin/admin-auth';

const T = {
  bg: '#F7F8FA', surface: '#FFFFFF', border: '#EAECF0', borderLight: '#F2F4F7',
  text: '#101828', textSub: '#475467', textMuted: '#98A2B3',
  primary: '#2563EB', primaryBg: '#EFF6FF',
  green: '#12B76A', greenBg: '#ECFDF3', greenText: '#027A48',
  amber: '#F79009', amberBg: '#FFFAEB',
  red: '#F04438', redBg: '#FEF3F2', redText: '#B42318',
  purple: '#7C3AED', purpleBg: '#F5F3FF',
  cyan: '#0891B2', cyanBg: '#ECFEFF',
};

const SETTINGS_KEY = 'admin_settings';

type AdminSettings = {
  enabledCats: string[];
  selectedPlan: string;
  notifications: boolean;
  maintenanceMode: boolean;
  autoApprove: boolean;
};

const DEFAULT_SETTINGS: AdminSettings = {
  enabledCats: ['buy', 'rent', 'new'],
  selectedPlan: 'premium',
  notifications: true,
  maintenanceMode: false,
  autoApprove: false,
};

const CATEGORIES = [
  { id: 'buy',        label: 'Buy',        icon: '🏠', color: T.green,   bg: T.greenBg   },
  { id: 'rent',       label: 'Rent',       icon: '🔑', color: T.purple,  bg: T.purpleBg  },
  { id: 'commercial', label: 'Commercial', icon: '🏢', color: T.amber,   bg: T.amberBg   },
  { id: 'plots',      label: 'Plots',      icon: '🌿', color: T.cyan,    bg: T.cyanBg    },
  { id: 'new',        label: 'New Build',  icon: '🏗️', color: T.red,     bg: T.redBg     },
];

const PLANS = [
  { id: 'basic',    label: 'Basic',    price: 'Free',         desc: 'Up to 5 listings, standard support',        color: T.textMuted },
  { id: 'standard', label: 'Standard', price: 'PKR 2,500/mo', desc: 'Up to 20 listings, priority support',       color: T.primary   },
  { id: 'premium',  label: 'Premium',  price: 'PKR 6,000/mo', desc: 'Unlimited listings, dedicated manager',     color: T.amber     },
];

// ── Section card ──────────────────────────────────────────────────────────────
function SectionCard({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <View style={card.wrap}>
      <View style={card.header}>
        <Text style={card.title}>{title}</Text>
        {sub && <Text style={card.sub}>{sub}</Text>}
      </View>
      {children}
    </View>
  );
}
const card = StyleSheet.create({
  wrap:   { backgroundColor: T.surface, borderRadius: 16, marginBottom: 14, borderWidth: 1, borderColor: T.border, overflow: 'hidden' },
  header: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: T.borderLight },
  title:  { fontSize: 14, fontWeight: '700', color: T.text },
  sub:    { fontSize: 12, color: T.textMuted, marginTop: 2 },
});

export default function AdminSettingsScreen() {
  const [enabledCats,     setEnabledCats]     = useState(DEFAULT_SETTINGS.enabledCats);
  const [selectedPlan,    setSelectedPlan]    = useState(DEFAULT_SETTINGS.selectedPlan);
  const [notifications,   setNotifications]   = useState(DEFAULT_SETTINGS.notifications);
  const [maintenanceMode, setMaintenanceMode] = useState(DEFAULT_SETTINGS.maintenanceMode);
  const [autoApprove,     setAutoApprove]     = useState(DEFAULT_SETTINGS.autoApprove);
  const [adminUser,       setAdminUser]       = useState<AdminUser | null>(null);

  useEffect(() => {
    getAdminSession().then(s => setAdminUser(s?.user ?? null));
    AsyncStorage.getItem(SETTINGS_KEY).then(raw => {
      if (!raw) return;
      const s: AdminSettings = JSON.parse(raw);
      setEnabledCats(s.enabledCats);
      setSelectedPlan(s.selectedPlan);
      setNotifications(s.notifications);
      setMaintenanceMode(s.maintenanceMode);
      setAutoApprove(s.autoApprove);
    });
  }, []);

  const persist = (patch: Partial<AdminSettings>) => {
    const next = { enabledCats, selectedPlan, notifications, maintenanceMode, autoApprove, ...patch };
    AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  };

  const toggleCat = (id: string) => {
    const next = enabledCats.includes(id) ? enabledCats.filter(c => c !== id) : [...enabledCats, id];
    setEnabledCats(next);
    persist({ enabledCats: next });
  };

  const handleLogout = async () => {
    await logoutAdmin();
    router.replace('/(admin)/login');
  };

  return (
    <AdminShell title="Settings" active="settings">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.page}>

        {/* App Settings */}
        <SectionCard title="App Settings">
          {[
            { label: 'Push Notifications',    sub: 'Send alerts to users',    value: notifications,   set: (v: boolean) => { setNotifications(v);   persist({ notifications: v });   } },
            { label: 'Maintenance Mode',       sub: 'Disable app for users',   value: maintenanceMode, set: (v: boolean) => { setMaintenanceMode(v); persist({ maintenanceMode: v }); } },
            { label: 'Auto-Approve Listings',  sub: 'Skip manual review',      value: autoApprove,     set: (v: boolean) => { setAutoApprove(v);     persist({ autoApprove: v });     } },
          ].map((s, i, arr) => (
            <View key={s.label} style={[styles.settingRow, i < arr.length - 1 && styles.settingRowBorder]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.settingLabel}>{s.label}</Text>
                <Text style={styles.settingSub}>{s.sub}</Text>
              </View>
              <Switch
                value={s.value}
                onValueChange={s.set}
                trackColor={{ false: T.border, true: T.primary }}
                thumbColor="#fff"
              />
            </View>
          ))}
        </SectionCard>

        {/* Categories */}
        <SectionCard title="Manage Categories" sub="Enable or disable property categories">
          <View style={styles.catGrid}>
            {CATEGORIES.map(cat => {
              const enabled = enabledCats.includes(cat.id);
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.catCard, enabled
                    ? { borderColor: cat.color, backgroundColor: cat.bg }
                    : { borderColor: T.border, backgroundColor: T.bg }]}
                  onPress={() => toggleCat(cat.id)}
                  activeOpacity={0.8}>
                  <View style={[styles.catIconWrap, { backgroundColor: enabled ? cat.color + '20' : T.borderLight }]}>
                    <Text style={styles.catIcon}>{cat.icon}</Text>
                  </View>
                  <Text style={[styles.catLabel, { color: enabled ? cat.color : T.textMuted }]}>{cat.label}</Text>
                  <View style={[styles.catToggle, { backgroundColor: enabled ? cat.color : T.border }]}>
                    <Text style={styles.catToggleTxt}>{enabled ? 'ON' : 'OFF'}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </SectionCard>

        {/* Pricing Plans */}
        <SectionCard title="Pricing Plans" sub="Set the active pricing tier for premium agents">
          <View style={styles.planList}>
            {PLANS.map(plan => {
              const isSelected = selectedPlan === plan.id;
              return (
                <TouchableOpacity
                  key={plan.id}
                  style={[styles.planCard, isSelected && { borderColor: plan.color, backgroundColor: plan.color + '06' }]}
                  onPress={() => { setSelectedPlan(plan.id); persist({ selectedPlan: plan.id }); }}
                  activeOpacity={0.8}>
                  <View style={[styles.planRadio, { borderColor: isSelected ? plan.color : T.border }]}>
                    {isSelected && <View style={[styles.planRadioDot, { backgroundColor: plan.color }]} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.planTitleRow}>
                      <Text style={styles.planLabel}>{plan.label}</Text>
                      <Text style={[styles.planPrice, { color: plan.color }]}>{plan.price}</Text>
                    </View>
                    <Text style={styles.planDesc}>{plan.desc}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </SectionCard>

        {/* Admin Account */}
        <SectionCard title="Admin Account">
          <View style={styles.adminInfo}>
            <View style={styles.adminAvatar}>
              <Text style={styles.adminAvatarTxt}>
                {adminUser?.name?.[0]?.toUpperCase() ?? 'A'}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.adminName}>{adminUser?.name ?? 'Admin'}</Text>
              <Text style={styles.adminEmail}>{adminUser?.email ?? ''}</Text>
              <View style={styles.roleBadge}>
                <Text style={styles.roleBadgeTxt}>
                  {adminUser?.role === 'superadmin' ? 'Super Admin' : 'Admin'}
                </Text>
              </View>
            </View>
          </View>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.85}>
            <Text style={styles.logoutTxt}>🚪 Sign Out</Text>
          </TouchableOpacity>
        </SectionCard>

      </ScrollView>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  page: { paddingBottom: 40 },

  settingRow:       { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14 },
  settingRowBorder: { borderBottomWidth: 1, borderBottomColor: T.borderLight },
  settingLabel:     { fontSize: 14, fontWeight: '600', color: T.text, marginBottom: 2 },
  settingSub:       { fontSize: 12, color: T.textMuted },

  catGrid:    { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 16 },
  catCard:    { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9 },
  catIconWrap:{ width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  catIcon:    { fontSize: 14 },
  catLabel:   { fontSize: 12, fontWeight: '600', flex: 1 },
  catToggle:  { borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 },
  catToggleTxt:{ fontSize: 9, fontWeight: '700', color: '#fff' },

  planList:     { gap: 8, padding: 16 },
  planCard:     { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderColor: T.border, borderRadius: 12, padding: 14 },
  planRadio:    { width: 18, height: 18, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  planRadioDot: { width: 8, height: 8, borderRadius: 4 },
  planTitleRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 },
  planLabel:    { fontSize: 14, fontWeight: '700', color: T.text },
  planPrice:    { fontSize: 13, fontWeight: '600' },
  planDesc:     { fontSize: 11, color: T.textMuted },

  adminInfo:      { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 20, paddingBottom: 16 },
  adminAvatar:    { width: 48, height: 48, borderRadius: 14, backgroundColor: T.primaryBg, alignItems: 'center', justifyContent: 'center' },
  adminAvatarTxt: { fontSize: 20, fontWeight: '700', color: T.primary },
  adminName:      { fontSize: 15, fontWeight: '700', color: T.text, marginBottom: 2 },
  adminEmail:     { fontSize: 12, color: T.textMuted, marginBottom: 6 },
  roleBadge:      { backgroundColor: T.greenBg, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, alignSelf: 'flex-start' },
  roleBadgeTxt:   { fontSize: 11, fontWeight: '600', color: T.greenText },
  logoutBtn:      { marginHorizontal: 16, marginBottom: 16, backgroundColor: T.redBg, borderRadius: 10, paddingVertical: 12, alignItems: 'center', borderWidth: 1.5, borderColor: '#FECACA' },
  logoutTxt:      { fontSize: 14, fontWeight: '600', color: T.redText },
});
