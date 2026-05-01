import { AdminShell } from '@/components/admin-shell';
import { getAdminSession } from '@/services/admin/admin-auth';
import { UserStore, type AppUser } from '@/constants/user-store';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  getAdminAgents, getAdminDeals, getAdminAlerts, getSecurityAlerts,
  buildMetrics,
  type LiveMetrics, type AgentRecord, type DealRecord, type AlertRecord, type SecurityAlertRecord,
} from '@/services/admin/admin-data';

// ── Design tokens ─────────────────────────────────────────────────────────────
const T = {
  bg:          '#F7F8FA',
  surface:     '#FFFFFF',
  border:      '#EAECF0',
  borderLight: '#F2F4F7',
  text:        '#101828',
  textSub:     '#475467',
  textMuted:   '#98A2B3',
  primary:     '#2563EB',
  primaryBg:   '#EFF6FF',
  green:       '#12B76A',
  greenBg:     '#ECFDF3',
  amber:       '#F79009',
  amberBg:     '#FFFAEB',
  red:         '#F04438',
  redBg:       '#FEF3F2',
  purple:      '#7C3AED',
  purpleBg:    '#F5F3FF',
  cyan:        '#0891B2',
  cyanBg:      '#ECFEFF',
};

function SectionHead({ title, sub, route }: { title: string; sub?: string; route?: string }) {
  return (
    <View style={sh.row}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={sh.title} numberOfLines={1}>{title}</Text>
        {sub ? <Text style={sh.sub} numberOfLines={1}>{sub}</Text> : null}
      </View>
      {route ? (
        <TouchableOpacity onPress={() => router.push(route as any)} activeOpacity={0.7}>
          <Text style={sh.link}>View all →</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
const sh = StyleSheet.create({
  row:   { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16, gap: 8 },
  title: { fontSize: 15, fontWeight: '700', color: T.text, letterSpacing: -0.2 },
  sub:   { fontSize: 12, color: T.textMuted, marginTop: 2 },
  link:  { fontSize: 12, fontWeight: '600', color: T.primary, paddingTop: 2 },
});

function Card({ children, style }: { children: React.ReactNode; style?: object }) {
  return <View style={[cd.wrap, style]}>{children}</View>;
}
const cd = StyleSheet.create({
  wrap: {
    backgroundColor: T.surface, borderRadius: 16, padding: 20,
    borderWidth: 1, borderColor: T.border,
    shadowColor: '#101828', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 4, elevation: 2,
  },
});

const SC: Record<string, { bg: string; text: string; dot: string }> = {
  active:      { bg: T.greenBg,   text: '#027A48', dot: T.green   },
  pending:     { bg: T.amberBg,   text: '#B54708', dot: T.amber   },
  blocked:     { bg: T.redBg,     text: '#B42318', dot: T.red     },
  approved:    { bg: T.greenBg,   text: '#027A48', dot: T.green   },
  rejected:    { bg: T.redBg,     text: '#B42318', dot: T.red     },
  Inquiry:     { bg: T.primaryBg, text: '#1D4ED8', dot: T.primary },
  Visit:       { bg: T.amberBg,   text: '#B54708', dot: T.amber   },
  Negotiation: { bg: T.purpleBg,  text: '#5B21B6', dot: T.purple  },
  Completed:   { bg: T.greenBg,   text: '#027A48', dot: T.green   },
};
function StatusBadge({ status }: { status: string }) {
  const c = SC[status] ?? { bg: '#F2F4F7', text: T.textSub, dot: T.textMuted };
  return (
    <View style={[sb.wrap, { backgroundColor: c.bg }]}>
      <View style={[sb.dot, { backgroundColor: c.dot }]} />
      <Text style={[sb.txt, { color: c.text }]} numberOfLines={1}>{status}</Text>
    </View>
  );
}
const sb = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  dot:  { width: 6, height: 6, borderRadius: 3 },
  txt:  { fontSize: 11, fontWeight: '600' },
});

const AVC = [T.primary, T.green, T.purple, T.amber, T.red, T.cyan];
function Avatar({ name, index, size = 36 }: { name: string; index: number; size?: number }) {
  const c = AVC[index % AVC.length];
  return (
    <View style={[av.wrap, { width: size, height: size, borderRadius: size * 0.28, backgroundColor: c + '18' }]}>
      <Text style={[av.txt, { color: c, fontSize: size * 0.4 }]}>{name[0].toUpperCase()}</Text>
    </View>
  );
}
const av = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  txt:  { fontWeight: '700' },
});

function StatCard({ icon, label, value, color, bg }: {
  icon: string; label: string; value: string; color: string; bg: string;
}) {
  return (
    <View style={sc2.wrap}>
      <View style={[sc2.iconWrap, { backgroundColor: bg }]}>
        <Text style={sc2.icon}>{icon}</Text>
      </View>
      <Text style={sc2.value}>{value}</Text>
      <Text style={sc2.label}>{label}</Text>
    </View>
  );
}
const sc2 = StyleSheet.create({
  wrap:     { flex: 1, backgroundColor: T.surface, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: T.border, alignItems: 'flex-start', gap: 8, shadowColor: '#101828', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.03, shadowRadius: 3, elevation: 1 },
  iconWrap: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  icon:     { fontSize: 18 },
  value:    { fontSize: 22, fontWeight: '700', color: T.text, letterSpacing: -0.5 },
  label:    { fontSize: 12, color: T.textMuted, fontWeight: '500' },
});

// Alert severity styling — keyed by severity
const SEVERITY_CFG: Record<string, { icon: string; bg: string; border: string; text: string; dot: string; label: string }> = {
  critical: { icon: '🚨', bg: T.redBg,     border: '#FDA29B', text: '#B42318', dot: T.red,     label: 'Critical' },
  warning:  { icon: '⚠️', bg: T.amberBg,   border: '#FEC84B', text: '#B54708', dot: T.amber,   label: 'Warning'  },
  info:     { icon: '👤', bg: T.primaryBg, border: '#93C5FD', text: '#1D4ED8', dot: T.primary, label: 'Info'     },
};

// System alert styling — indexed by position (no severity field)
const ALERT_CFG = [
  { icon: '🕒', bg: T.amberBg,   border: '#FEC84B', text: '#B54708', dot: T.amber,   label: 'Warning'  },
  { icon: '⚠️', bg: T.redBg,     border: '#FDA29B', text: '#B42318', dot: T.red,     label: 'Critical' },
  { icon: '👤', bg: T.primaryBg, border: '#93C5FD', text: '#1D4ED8', dot: T.primary, label: 'Info'     },
];

const QUICK = [
  { label: 'Review Users',     icon: '👥', color: T.primary, bg: T.primaryBg, route: '/(admin)/users'      },
  { label: 'Approve Listings', icon: '🏘️', color: T.green,   bg: T.greenBg,   route: '/(admin)/properties' },
  { label: 'Manage Agents',    icon: '🤝', color: T.purple,  bg: T.purpleBg,  route: '/(admin)/agents'     },
  { label: 'Track Deals',      icon: '💼', color: T.amber,   bg: T.amberBg,   route: '/(admin)/deals'      },
  { label: 'Analytics',        icon: '📈', color: T.cyan,    bg: T.cyanBg,    route: '/(admin)/reports'    },
  { label: 'Manage Admins',    icon: '🛡️', color: T.red,     bg: T.redBg,     route: '/(admin)/admins'     },
];

const DEFAULT_METRICS: LiveMetrics = {
  totalUsers: 0, totalProperties: 0, activeListings: 0,
  pendingApprovals: 0, pendingUsers: 0, blockedUsers: 0,
  premiumUsers: 0, featuredProps: 0, rejectedProps: 0,
  totalAgents: 0, countriesActive: 0,
  totalDeals: 0, completedDeals: 0,
};

export default function AdminDashboardScreen() {
  const [metrics,      setMetrics]      = useState<LiveMetrics>(DEFAULT_METRICS);
  const [liveUsers,    setLiveUsers]    = useState<AppUser[]>([]);
  const [liveAgents,   setLiveAgents]   = useState<AgentRecord[]>([]);
  const [liveDeals,    setLiveDeals]    = useState<DealRecord[]>([]);
  const [liveAlerts,      setLiveAlerts]      = useState<AlertRecord[]>([]);
  const [securityAlerts,  setSecurityAlerts]  = useState<SecurityAlertRecord[]>([]);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useFocusEffect(useCallback(() => {
    buildMetrics().then(setMetrics);
    UserStore.getAllUsers().then(setLiveUsers);
    getAdminAgents().then(setLiveAgents);
    getAdminDeals().then(setLiveDeals);
    getAdminAlerts().then(setLiveAlerts);
    getSecurityAlerts().then(setSecurityAlerts);
    getAdminSession().then(s => setIsSuperAdmin(s?.user.role === 'superadmin'));
  }, []));

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <AdminShell title="Dashboard" active="dashboard">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.page}>

        {/* ── Page header ── */}
        <View style={styles.pageHeader}>
          <View>
            <Text style={styles.pageGreeting}>{greeting} 👋</Text>
            <Text style={styles.pageTitle}>PropDeal Dashboard</Text>
          </View>
          {(metrics.pendingApprovals + metrics.pendingUsers) > 0 && (
            <View style={styles.attentionBadge}>
              <View style={styles.attentionDot} />
              <Text style={styles.attentionTxt}>{metrics.pendingApprovals + metrics.pendingUsers} pending</Text>
            </View>
          )}
        </View>

        {/* ── Stats row ── */}
        <View style={styles.statsRow}>
          <StatCard icon="👥" label="Total Users"   value={metrics.totalUsers.toLocaleString()}      color={T.primary} bg={T.primaryBg} />
          <StatCard icon="🏘️" label="Listings"      value={metrics.totalProperties.toLocaleString()} color={T.green}   bg={T.greenBg}   />
          <StatCard icon="✅" label="Active"         value={metrics.activeListings.toLocaleString()}  color={T.cyan}    bg={T.cyanBg}    />
          <StatCard icon="🕒" label="Pending Review" value={String(metrics.pendingApprovals + metrics.pendingUsers)} color={T.amber} bg={T.amberBg} />
        </View>

        {/* ── Project Summary — superadmin only ── */}
        {isSuperAdmin && (
          <Card>
            <SectionHead title="📋 Project Summary" sub="Super Admin only" />
            <View style={styles.summaryGrid}>
              {[
                { icon: '🌍', label: 'Countries',     value: String(metrics.countriesActive || 0),        color: T.primary, bg: T.primaryBg },
                { icon: '👥', label: 'Total Users',    value: metrics.totalUsers.toLocaleString(),          color: T.amber,   bg: T.amberBg   },
                { icon: '🏘️', label: 'Listings',       value: metrics.totalProperties.toLocaleString(),     color: T.cyan,    bg: T.cyanBg    },
                { icon: '✅', label: 'Active',          value: metrics.activeListings.toLocaleString(),      color: T.green,   bg: T.greenBg   },
                { icon: '🕒', label: 'Pending',         value: String(metrics.pendingApprovals),             color: T.amber,   bg: T.amberBg   },
                { icon: '🤝', label: 'Agents',          value: String(metrics.totalAgents),                  color: T.purple,  bg: T.purpleBg  },
                { icon: '💼', label: 'Total Deals',     value: String(metrics.totalDeals),                   color: T.cyan,    bg: T.cyanBg    },
                { icon: '🏆', label: 'Deals Closed',    value: String(metrics.completedDeals),               color: T.green,   bg: T.greenBg   },
                { icon: '⭐', label: 'Premium',         value: String(metrics.premiumUsers),                 color: T.amber,   bg: T.amberBg   },
                { icon: '🚫', label: 'Blocked',         value: String(metrics.blockedUsers),                 color: T.red,     bg: T.redBg     },
              ].map(s => (
                <View key={s.label} style={styles.summaryTile}>
                  <View style={[styles.summaryIconWrap, { backgroundColor: s.bg }]}>
                    <Text style={styles.summaryIcon}>{s.icon}</Text>
                  </View>
                  <Text style={[styles.summaryValue, { color: s.color }]}>{s.value}</Text>
                  <Text style={styles.summaryLabel}>{s.label}</Text>
                </View>
              ))}
            </View>
            <View style={styles.summaryFooter}>
              <View style={styles.summaryFooterDot} />
              <Text style={styles.summaryFooterTxt}>EAS Project ID: 6b5e9cb4-06ec-43ae-8a16-e97e02437f86</Text>
            </View>
          </Card>
        )}

        {/* ── Security Alerts ── */}
        {securityAlerts.length > 0 && (
          <Card>
            <SectionHead title="🔐 Security Alerts" sub="Real-time authentication events" />
            <View style={styles.alertList}>
              {securityAlerts.map((a) => {
                const cfg = SEVERITY_CFG[a.severity] ?? SEVERITY_CFG.info;
                return (
                  <View key={a.id} style={[styles.alertRow, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
                    <View style={[styles.alertIconWrap, { backgroundColor: cfg.dot + '20' }]}>
                      <Text style={styles.alertIconTxt}>{cfg.icon}</Text>
                    </View>
                    <View style={styles.alertBody}>
                      <Text style={[styles.alertLabel, { color: cfg.text }]} numberOfLines={2}>{a.label}</Text>
                      <View style={[styles.alertSeverityBadge, { backgroundColor: cfg.dot + '18' }]}>
                        <Text style={[styles.alertSeverityTxt, { color: cfg.dot }]}>{cfg.label}</Text>
                      </View>
                    </View>
                    <View style={[styles.alertCount, { backgroundColor: cfg.dot }]}>
                      <Text style={styles.alertCountTxt}>{a.count}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </Card>
        )}

        {/* ── System Alerts ── */}
        <Card>
          <SectionHead title="System Alerts" sub="Requires immediate attention" />
          <View style={styles.alertList}>
            {liveAlerts.map((a, i) => {
              const cfg = ALERT_CFG[Math.min(i, ALERT_CFG.length - 1)];
              return (
                <View key={a.id} style={[styles.alertRow, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
                  <View style={[styles.alertIconWrap, { backgroundColor: cfg.dot + '20' }]}>
                    <Text style={styles.alertIconTxt}>{cfg.icon}</Text>
                  </View>
                  <View style={styles.alertBody}>
                    <Text style={[styles.alertLabel, { color: cfg.text }]} numberOfLines={2}>{a.label}</Text>
                    <View style={[styles.alertSeverityBadge, { backgroundColor: cfg.dot + '18' }]}>
                      <Text style={[styles.alertSeverityTxt, { color: cfg.dot }]}>{cfg.label}</Text>
                    </View>
                  </View>
                  {a.count > 0 && (
                    <View style={[styles.alertCount, { backgroundColor: cfg.dot }]}>
                      <Text style={styles.alertCountTxt}>{a.count}</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </Card>

        {/* ── Quick Actions ── */}
        <Card>
          <SectionHead title="Quick Actions" sub="Navigate to any section" />
          <View style={styles.quickGrid}>
            {QUICK.map(q => {
              const cnt = q.route === '/(admin)/users'
                ? metrics.pendingUsers
                : q.route === '/(admin)/properties'
                ? metrics.pendingApprovals
                : 0;
              return (
                <TouchableOpacity
                  key={q.label}
                  style={styles.quickTile}
                  onPress={() => router.push(q.route as any)}
                  activeOpacity={0.75}>
                  <View style={[styles.quickIconWrap, { backgroundColor: q.bg }]}>
                    <Text style={styles.quickIconTxt}>{q.icon}</Text>
                  </View>
                  <Text style={styles.quickLabel} numberOfLines={2}>{q.label}</Text>
                  {cnt > 0 && (
                    <View style={[styles.quickBadge, { backgroundColor: q.color }]}>
                      <Text style={styles.quickBadgeTxt}>{cnt}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        {/* ── Recent Deals ── */}
        <Card>
          <SectionHead title="Recent Deals" sub="Latest transactions" route="/(admin)/deals" />
          {liveDeals.length === 0 ? (
            <View style={styles.empty}>
              <View style={styles.emptyIconWrap}><Text style={styles.emptyIcon}>💼</Text></View>
              <Text style={styles.emptyTxt}>No deals yet</Text>
              <Text style={styles.emptySub}>Completed listings appear here</Text>
            </View>
          ) : liveDeals.slice(0, 5).map((deal, i) => (
            <TouchableOpacity
              key={deal.id}
              style={[styles.listRow, i < Math.min(liveDeals.length, 5) - 1 && styles.listRowBorder]}
              onPress={() => router.push('/(admin)/deals' as any)}
              activeOpacity={0.7}>
              <View style={styles.dealIconWrap}>
                <Text style={styles.dealIconTxt}>🏠</Text>
              </View>
              <View style={styles.listInfo}>
                <Text style={styles.listPrimary} numberOfLines={1}>{deal.property}</Text>
                <Text style={styles.listSecondary} numberOfLines={1}>{deal.agent} · {deal.buyer}</Text>
              </View>
              <View style={styles.listRight}>
                <Text style={styles.dealAmt}>{deal.amount}</Text>
                <StatusBadge status={deal.status} />
              </View>
            </TouchableOpacity>
          ))}
        </Card>

        {/* ── Recent Signups ── */}
        <Card>
          <SectionHead
            title="Recent Signups"
            sub={liveUsers.length === 0 ? 'No signups yet' : `${metrics.totalUsers} total`}
            route="/(admin)/users"
          />
          {liveUsers.length === 0 ? (
            <View style={styles.empty}>
              <View style={styles.emptyIconWrap}><Text style={styles.emptyIcon}>👤</Text></View>
              <Text style={styles.emptyTxt}>No users signed up yet</Text>
              <Text style={styles.emptySub}>New signups appear here in real time</Text>
            </View>
          ) : (
            liveUsers.slice(-5).reverse().map((u, i, arr) => (
              <View key={u.id} style={[styles.listRow, i < arr.length - 1 && styles.listRowBorder]}>
                <Avatar name={u.name} index={i} size={38} />
                <View style={styles.listInfo}>
                  <Text style={styles.listPrimary} numberOfLines={1}>{u.name}</Text>
                  <Text style={styles.listSecondary} numberOfLines={1}>{u.role} · {u.phone}</Text>
                </View>
                <StatusBadge status={u.status} />
              </View>
            ))
          )}
        </Card>

        {/* ── Top Agents ── */}
        <Card>
          <SectionHead title="Top Agents" sub="Highest performing" route="/(admin)/agents" />
          {liveAgents.length === 0 ? (
            <View style={styles.empty}>
              <View style={styles.emptyIconWrap}><Text style={styles.emptyIcon}>🤝</Text></View>
              <Text style={styles.emptyTxt}>No agents yet</Text>
              <Text style={styles.emptySub}>Agents appear here after signup</Text>
            </View>
          ) : liveAgents.slice(0, 5).map((agent, i) => (
            <View key={agent.id} style={[styles.listRow, i < Math.min(liveAgents.length, 5) - 1 && styles.listRowBorder]}>
              <Avatar name={agent.name} index={i + 4} size={38} />
              <View style={styles.listInfo}>
                <Text style={styles.listPrimary} numberOfLines={1}>{agent.name}</Text>
                <Text style={styles.listSecondary} numberOfLines={1}>{agent.city} · {agent.deals} deals</Text>
              </View>
              <View style={styles.ratingChip}>
                <Text style={styles.ratingStar}>★</Text>
                <Text style={styles.ratingVal}>{agent.rating.toFixed(1)}</Text>
              </View>
            </View>
          ))}
        </Card>

        <View style={{ height: 32 }} />
      </ScrollView>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  page: { gap: 16, paddingBottom: 40, backgroundColor: T.bg },
  pageHeader:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 },
  pageGreeting:   { fontSize: 12, color: T.textMuted, fontWeight: '500', marginBottom: 2 },
  pageTitle:      { fontSize: 22, fontWeight: '700', color: T.text, letterSpacing: -0.5 },
  attentionBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: T.amberBg, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: '#FEC84B' },
  attentionDot:   { width: 6, height: 6, borderRadius: 3, backgroundColor: T.amber },
  attentionTxt:   { fontSize: 12, fontWeight: '600', color: '#B54708' },
  statsRow: { flexDirection: 'row', gap: 10 },
  summaryGrid:       { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  summaryTile:       { width: '22%', flexGrow: 1, alignItems: 'center', gap: 6, backgroundColor: T.bg, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: T.border },
  summaryIconWrap:   { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  summaryIcon:       { fontSize: 16 },
  summaryValue:      { fontSize: 15, fontWeight: '700', letterSpacing: -0.3 },
  summaryLabel:      { fontSize: 10, fontWeight: '500', color: T.textMuted, textAlign: 'center' },
  summaryFooter:     { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: T.borderLight },
  summaryFooterDot:  { width: 6, height: 6, borderRadius: 3, backgroundColor: T.green },
  summaryFooterTxt:  { fontSize: 11, color: T.textMuted, fontWeight: '500' },
  alertList:         { gap: 10 },
  alertRow:          { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 12, padding: 14, borderWidth: 1 },
  alertIconWrap:     { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  alertIconTxt:      { fontSize: 17 },
  alertBody:         { flex: 1, gap: 4 },
  alertLabel:        { fontSize: 13, fontWeight: '600', lineHeight: 18 },
  alertSeverityBadge:{ alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 },
  alertSeverityTxt:  { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  alertCount:        { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, minWidth: 28, alignItems: 'center', flexShrink: 0 },
  alertCountTxt:     { color: '#fff', fontSize: 12, fontWeight: '700' },
  quickGrid:    { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickTile:    { width: '30%', flexGrow: 1, alignItems: 'center', gap: 8, backgroundColor: T.bg, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: T.border, position: 'relative' },
  quickIconWrap:{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  quickIconTxt: { fontSize: 20 },
  quickLabel:   { fontSize: 11, fontWeight: '600', color: T.textSub, textAlign: 'center' },
  quickBadge:   { position: 'absolute', top: 8, right: 8, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 2, minWidth: 20, alignItems: 'center' },
  quickBadgeTxt:{ color: '#fff', fontSize: 10, fontWeight: '700' },
  listRow:       { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 },
  listRowBorder: { borderBottomWidth: 1, borderBottomColor: T.borderLight },
  listInfo:      { flex: 1, minWidth: 0 },
  listPrimary:   { fontSize: 13, fontWeight: '600', color: T.text, marginBottom: 2 },
  listSecondary: { fontSize: 11, color: T.textMuted },
  listRight:     { alignItems: 'flex-end', gap: 4, flexShrink: 0 },
  dealIconWrap:  { width: 38, height: 38, borderRadius: 10, backgroundColor: T.primaryBg, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  dealIconTxt:   { fontSize: 17 },
  dealAmt:       { fontSize: 12, fontWeight: '700', color: T.text },
  ratingChip:    { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: T.amberBg, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, borderWidth: 1, borderColor: '#FEC84B', flexShrink: 0 },
  ratingStar:    { fontSize: 11, color: T.amber },
  ratingVal:     { fontSize: 12, fontWeight: '700', color: '#B54708' },
  empty:         { alignItems: 'center', paddingVertical: 32, gap: 8 },
  emptyIconWrap: { width: 56, height: 56, borderRadius: 16, backgroundColor: T.bg, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: T.border },
  emptyIcon:     { fontSize: 26 },
  emptyTxt:      { fontSize: 14, fontWeight: '600', color: T.textSub },
  emptySub:      { fontSize: 12, color: T.textMuted },
});
