import { Colors } from '@/constants/colors';
import { useRouter } from 'expo-router';
import { ReactNode } from 'react';
import { Platform, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const NAV = [
  { key: 'dashboard',  label: 'Home',     emoji: '📊' },
  { key: 'users',      label: 'Users',    emoji: '👥' },
  { key: 'properties', label: 'Listings', emoji: '🏘️' },
  { key: 'agents',     label: 'Agents',   emoji: '🤝' },
  { key: 'deals',      label: 'Deals',    emoji: '💼' },
  { key: 'messages',   label: 'Messages', emoji: '💬' },
  { key: 'reports',    label: 'Reports',  emoji: '📈' },
  { key: 'admins',     label: 'Admins',   emoji: '🛡️' },
  { key: 'settings',   label: 'Settings', emoji: '⚙️' },
];

export function AdminShell({ title, children, active }: {
  title: string; children: ReactNode; active: string;
}) {
  const router = useRouter();
  const isWeb  = Platform.OS === 'web';

  return (
    <View style={s.root}>

      {/* ── Sidebar — web only ── */}
      {isWeb && (
        <View style={s.sidebar}>
          <View style={s.brand}>
            <View style={s.brandIcon}><Text style={s.brandIconText}>P</Text></View>
            <View>
              <Text style={s.brandName}>PropDeal</Text>
              <Text style={s.brandSub}>Admin Panel</Text>
            </View>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
            <Text style={s.navSection}>MAIN MENU</Text>
            {NAV.map(item => {
              const on = active === item.key;
              return (
                <TouchableOpacity key={item.key}
                  style={[s.navItem, on && s.navItemOn]}
                  onPress={() => router.replace(`/(admin)/${item.key}` as any)}
                  activeOpacity={0.8}>
                  <Text style={s.navEmoji}>{item.emoji}</Text>
                  <Text style={[s.navLabel, on && s.navLabelOn]}>{item.label}</Text>
                  {on && <View style={s.navDot} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <View style={s.adminBadge}>
            <View style={s.adminAv}><Text style={s.adminAvText}>A</Text></View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={s.adminName} numberOfLines={1}>PropDeal Admin</Text>
              <Text style={s.adminRole}>Super Admin</Text>
            </View>
            <TouchableOpacity onPress={() => router.replace('/(admin)/login' as any)}>
              <Text style={{ fontSize: 18 }}>🚪</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ── Main ── */}
      <View style={s.main}>
        {/* Top bar */}
        <SafeAreaView style={s.topSafe}>
          <View style={s.topBar}>
            {!isWeb && (
              <TouchableOpacity style={s.backBtn} onPress={() => router.replace('/(admin)/dashboard' as any)}>
                <Text style={s.backTxt}>←</Text>
              </TouchableOpacity>
            )}
            <Text style={s.pageTitle} numberOfLines={1}>{title}</Text>
            <View style={s.topRight}>
              <View style={s.livePill}>
                <View style={s.liveDot} />
                <Text style={s.liveTxt}>Live</Text>
              </View>

            </View>
          </View>
        </SafeAreaView>

        {/* Content */}
        <View style={s.content}>{children}</View>
      </View>

      {/* ── Bottom tab bar — mobile only ── */}
      {!isWeb && (
        <SafeAreaView style={s.tabSafe}>
          <View style={s.tabBar}>
            {NAV.map(item => {
              const on = active === item.key;
              return (
                <TouchableOpacity key={item.key} style={s.tab}
                  onPress={() => router.replace(`/(admin)/${item.key}` as any)}
                  activeOpacity={0.7}>
                  <View style={[s.tabIndicator, on && s.tabIndicatorOn]} />
                  <Text style={[s.tabEmoji, on && s.tabEmojiOn]}>{item.emoji}</Text>
                  <Text style={[s.tabLabel, on && s.tabLabelOn]} numberOfLines={1}>{item.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </SafeAreaView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, flexDirection: Platform.OS === 'web' ? 'row' : 'column', backgroundColor: '#F0F4FF' },

  // sidebar
  sidebar: { width: 256, backgroundColor: '#0F172A', paddingTop: 24, paddingHorizontal: 16, paddingBottom: 16 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 28, paddingBottom: 20, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  brandIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  brandIconText: { color: '#fff', fontSize: 20, fontWeight: '900' },
  brandName: { fontSize: 16, fontWeight: '800', color: '#fff' },
  brandSub: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 1 },
  navSection: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.3)', letterSpacing: 1.2, marginBottom: 8, marginLeft: 4 },
  navItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 12, borderRadius: 10, marginBottom: 2 },
  navItemOn: { backgroundColor: 'rgba(10,132,255,0.18)', borderWidth: 1, borderColor: 'rgba(10,132,255,0.3)' },
  navEmoji: { fontSize: 18, width: 24, textAlign: 'center' },
  navLabel: { flex: 1, fontSize: 14, fontWeight: '600', color: 'rgba(255,255,255,0.55)' },
  navLabelOn: { color: '#fff', fontWeight: '700' },
  navDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.primary },
  adminBadge: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 16, marginTop: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
  adminAv: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  adminAvText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  adminName: { fontSize: 13, fontWeight: '700', color: '#fff' },
  adminRole: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 1 },

  // main
  main: { flex: 1, flexDirection: 'column', minWidth: 0 },
  topSafe: { backgroundColor: '#fff' },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E8EDF5', gap: 10, backgroundColor: '#fff', shadowColor: '#0F172A', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 2 },
  backBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#F0F4FF', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  backTxt: { fontSize: 18, color: '#0F172A', fontWeight: '700' },
  pageTitle: { flex: 1, fontSize: 17, fontWeight: '700', color: '#0F172A', letterSpacing: -0.3, minWidth: 0 },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 0 },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#ECFDF5', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981' },
  liveTxt: { fontSize: 11, fontWeight: '700', color: '#10B981' },
  content: { flex: 1, padding: 16, minWidth: 0 },

  // bottom tab bar
  tabSafe: { backgroundColor: '#0F172A' },
  tabBar: { flexDirection: 'row', backgroundColor: '#0F172A', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)', paddingTop: 8, paddingBottom: 6, paddingHorizontal: 4 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 4, borderRadius: 10, gap: 3 },
  tabIndicator: { width: 20, height: 3, borderRadius: 2, backgroundColor: 'transparent', marginBottom: 1 },
  tabIndicatorOn: { backgroundColor: Colors.primary },
  tabEmoji: { fontSize: 19, opacity: 0.35 },
  tabEmojiOn: { opacity: 1 },
  tabLabel: { fontSize: 9, fontWeight: '500', color: 'rgba(255,255,255,0.3)', textAlign: 'center' },
  tabLabelOn: { color: '#fff', fontWeight: '700' },
});
