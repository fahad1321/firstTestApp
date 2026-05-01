import { AdminShell } from '@/components/admin-shell';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { buildMetrics, buildCharts, type LiveMetrics, type LiveCharts } from '@/services/admin/admin-data';

const T = {
  bg: '#F7F8FA', surface: '#FFFFFF', border: '#EAECF0', borderLight: '#F2F4F7',
  text: '#101828', textSub: '#475467', textMuted: '#98A2B3',
  primary: '#2563EB', primaryBg: '#EFF6FF',
  green: '#12B76A', greenBg: '#ECFDF3', greenText: '#027A48',
  amber: '#F79009', amberBg: '#FFFAEB', amberText: '#B54708',
  red: '#F04438', redBg: '#FEF3F2', redText: '#B42318',
  purple: '#7C3AED', purpleBg: '#F5F3FF',
};

const fmt = (v: number) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v);

// ── Bar chart ─────────────────────────────────────────────────────────────────
function BarChart({ title, subtitle, data, color, icon, expanded, onPress }: {
  title: string; subtitle: string;
  data: { month: string; value: number }[];
  color: string; icon: string;
  expanded: boolean; onPress: () => void;
}) {
  if (!data || data.length === 0) return null;
  const max    = Math.max(...data.map(d => d.value), 1); // avoid div-by-zero
  const latest = data[data.length - 1].value;
  const prev   = data[data.length - 2]?.value ?? 0;
  const hasActivity = data.some(d => d.value > 0);
  const growth = prev > 0 ? (((latest - prev) / prev) * 100).toFixed(1) : '0.0';
  const isUp   = latest >= prev;

  return (
    <TouchableOpacity style={[ch.wrap, expanded && ch.wrapExpanded]} onPress={onPress} activeOpacity={0.92}>
      <View style={[ch.topAccent, { backgroundColor: color }]} />
      <View style={ch.header}>
        <View style={[ch.iconWrap, { backgroundColor: color + '15' }]}>
          <Text style={ch.iconTxt}>{icon}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={ch.title}>{title}</Text>
          <Text style={ch.sub}>{subtitle}</Text>
        </View>
        <View style={[ch.trendBadge, { backgroundColor: isUp ? T.greenBg : T.redBg }]}>
          <Text style={[ch.trendTxt, { color: isUp ? T.greenText : T.redText }]}>
            {isUp ? '▲' : '▼'} {growth}%
          </Text>
        </View>
        <Text style={[ch.chevron, expanded && { color }]}>›</Text>
      </View>

      <Text style={[ch.bigVal, { color }]}>{fmt(latest)}</Text>

      {!hasActivity ? (
        <View style={ch.emptyState}>
          <Text style={ch.emptyStateTxt}>No data yet — activity will appear here</Text>
        </View>
      ) : expanded && (
        <>
          <View style={ch.barWrap}>
            {data.map((d, i) => {
              const pct    = (d.value / max) * 100;
              const isLast = i === data.length - 1;
              return (
                <View key={d.month} style={ch.barCol}>
                  <Text style={[ch.barVal, { color: isLast ? color : T.textMuted }]}>{fmt(d.value)}</Text>
                  <View style={ch.barTrack}>
                    <View style={[ch.bar, {
                      height: `${pct}%` as any,
                      backgroundColor: isLast ? color : color + '30',
                    }]} />
                  </View>
                  <Text style={[ch.barMonth, { color: isLast ? color : T.textMuted, fontWeight: isLast ? '700' : '400' }]}>
                    {d.month}
                  </Text>
                </View>
              );
            })}
          </View>
          <View style={ch.strip}>
            {[
              { label: 'Peak',   value: fmt(max)       },
              { label: 'Latest', value: fmt(latest)    },
              { label: 'Growth', value: `+${growth}%` },
            ].map((s, i, arr) => (
              <View key={s.label} style={[ch.stripItem, i < arr.length - 1 && ch.stripBorder]}>
                <Text style={ch.stripVal}>{s.value}</Text>
                <Text style={ch.stripLbl}>{s.label}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </TouchableOpacity>
  );
}
const ch = StyleSheet.create({
  wrap:        { backgroundColor: T.surface, borderRadius: 14, marginBottom: 10, overflow: 'hidden', borderWidth: 1, borderColor: T.border },
  wrapExpanded:{ borderColor: T.primary + '40', shadowColor: '#101828', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4 },
  topAccent:   { height: 3 },
  header:      { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, paddingBottom: 4 },
  iconWrap:    { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  iconTxt:     { fontSize: 18 },
  title:       { fontSize: 14, fontWeight: '600', color: T.text },
  sub:         { fontSize: 11, color: T.textMuted, marginTop: 1 },
  trendBadge:  { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, flexShrink: 0 },
  trendTxt:    { fontSize: 11, fontWeight: '600' },
  chevron:     { fontSize: 20, color: T.textMuted, marginLeft: 4 },
  bigVal:      { fontSize: 32, fontWeight: '700', letterSpacing: -1, paddingHorizontal: 16, paddingBottom: 14 },
  barWrap:     { flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 6, paddingHorizontal: 16, marginBottom: 14 },
  barCol:      { flex: 1, alignItems: 'center', gap: 4 },
  barVal:      { fontSize: 9, fontWeight: '600' },
  barTrack:    { flex: 1, width: '70%', justifyContent: 'flex-end', backgroundColor: T.bg, borderRadius: 6, overflow: 'hidden' },
  bar:         { width: '100%', borderRadius: 6 },
  barMonth:    { fontSize: 9 },
  strip:       { flexDirection: 'row', borderTopWidth: 1, borderTopColor: T.borderLight },
  stripItem:   { flex: 1, alignItems: 'center', paddingVertical: 10 },
  stripBorder: { borderRightWidth: 1, borderRightColor: T.borderLight },
  stripVal:    { fontSize: 13, fontWeight: '700', color: T.text, marginBottom: 2 },
  stripLbl:    { fontSize: 10, color: T.textMuted, fontWeight: '500' },
  emptyState:  { paddingHorizontal: 16, paddingBottom: 16 },
  emptyStateTxt: { fontSize: 12, color: T.textMuted, fontStyle: 'italic' },
});

// ── Health bar ────────────────────────────────────────────────────────────────
function HealthBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <View style={hb.row}>
      <Text style={hb.label}>{label}</Text>
      <View style={hb.track}>
        <View style={[hb.fill, { width: `${pct}%` as any, backgroundColor: color }]} />
      </View>
      <Text style={[hb.val, { color }]}>{value.toLocaleString()}</Text>
    </View>
  );
}
const hb = StyleSheet.create({
  row:   { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '500', color: T.textSub, width: 72 },
  track: { flex: 1, height: 6, backgroundColor: T.bg, borderRadius: 3, overflow: 'hidden' },
  fill:  { height: '100%', borderRadius: 3 },
  val:   { fontSize: 12, fontWeight: '700', width: 52, textAlign: 'right' },
});

// ── Insight card ──────────────────────────────────────────────────────────────
const INSIGHT_CFG = [
  { color: T.green,   bg: T.greenBg,   severity: 'Positive', icon: '📈' },
  { color: T.primary, bg: T.primaryBg, severity: 'Info',     icon: '🏘️' },
  { color: T.amber,   bg: T.amberBg,   severity: 'Warning',  icon: '⭐' },
  { color: T.red,     bg: T.redBg,     severity: 'Critical', icon: '⚠️' },
];
function InsightCard({ text, cfg }: { text: string; cfg: typeof INSIGHT_CFG[0] }) {
  return (
    <View style={ic.wrap}>
      <View style={[ic.iconWrap, { backgroundColor: cfg.bg }]}>
        <Text style={ic.icon}>{cfg.icon}</Text>
      </View>
      <Text style={ic.text}>{text}</Text>
      <View style={[ic.badge, { backgroundColor: cfg.bg }]}>
        <Text style={[ic.badgeTxt, { color: cfg.color }]}>{cfg.severity}</Text>
      </View>
    </View>
  );
}
const ic = StyleSheet.create({
  wrap:     { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: T.surface, borderRadius: 12, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: T.border },
  iconWrap: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  icon:     { fontSize: 16 },
  text:     { flex: 1, fontSize: 13, color: T.textSub, lineHeight: 18 },
  badge:    { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, flexShrink: 0 },
  badgeTxt: { fontSize: 9, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
});

// ── Section header ────────────────────────────────────────────────────────────
function SectionHead({ title, sub }: { title: string; sub: string }) {
  return (
    <View style={sec.row}>
      <Text style={sec.title}>{title}</Text>
      <Text style={sec.sub}>{sub}</Text>
    </View>
  );
}
const sec = StyleSheet.create({
  row:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 },
  title: { fontSize: 14, fontWeight: '700', color: T.text },
  sub:   { fontSize: 11, color: T.textMuted },
});

// ── Main screen ───────────────────────────────────────────────────────────────
const DEFAULT_METRICS: LiveMetrics = {
  totalUsers: 0, totalProperties: 0, activeListings: 0,
  pendingApprovals: 0, pendingUsers: 0, blockedUsers: 0,
  premiumUsers: 0, featuredProps: 0, rejectedProps: 0,
  totalAgents: 0, countriesActive: 0,
  totalDeals: 0, completedDeals: 0,
};

export default function AdminReportsScreen() {
  const [expandedChart, setExpandedChart] = useState<string>('users');
  const [metrics,       setMetrics]       = useState<LiveMetrics>(DEFAULT_METRICS);
  const [charts,        setCharts]        = useState<LiveCharts>({ users: [], listings: [], deals: [] });

  useFocusEffect(useCallback(() => {
    buildMetrics().then(setMetrics);
    buildCharts().then(setCharts);
  }, []));

  const toggle = (key: string) => setExpandedChart(prev => prev === key ? '' : key);

  return (
    <AdminShell title="Reports & Analytics" active="reports">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.page}>

        {/* Page header */}
        <View style={styles.pageHeader}>
          <View>
            <Text style={styles.pageTitle}>Analytics Overview</Text>
            <Text style={styles.pageSub}>Platform performance metrics</Text>
          </View>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveTxt}>Live Data</Text>
          </View>
        </View>

        {/* Stats strip */}
        <View style={styles.statsRow}>
          {[
            { value: metrics.totalUsers.toLocaleString(),      label: 'Users',    color: T.primary, bg: T.primaryBg },
            { value: metrics.totalProperties.toLocaleString(),  label: 'Listings', color: T.green,   bg: T.greenBg   },
            { value: metrics.activeListings.toLocaleString(),   label: 'Active',   color: '#0891B2', bg: '#ECFEFF'   },
            { value: String(metrics.pendingApprovals),          label: 'Pending',  color: T.amber,   bg: T.amberBg   },
          ].map(s => (
            <View key={s.label} style={styles.statCard}>
              <View style={[styles.statDot, { backgroundColor: s.bg }]}>
                <View style={[styles.statDotInner, { backgroundColor: s.color }]} />
              </View>
              <Text style={[styles.statVal, { color: s.color }]}>{s.value}</Text>
              <Text style={styles.statLbl}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Growth charts */}
        <SectionHead title="Growth Charts" sub="Tap to expand" />
        <BarChart title="User Growth"     subtitle="Monthly new registrations"
          data={charts.users}    color={T.primary} icon="👥"
          expanded={expandedChart === 'users'}    onPress={() => toggle('users')} />
        <BarChart title="Listings Growth" subtitle="New property listings per month"
          data={charts.listings} color={T.green}   icon="🏘️"
          expanded={expandedChart === 'listings'} onPress={() => toggle('listings')} />
        <BarChart title="Deals Trend"     subtitle="New deals per month"
          data={charts.deals}    color={T.amber}   icon="💼"
          expanded={expandedChart === 'deals'}    onPress={() => toggle('deals')} />

        {/* Platform health */}
        <SectionHead title="Platform Health" sub="Capacity utilisation" />
        <View style={styles.healthCard}>
          <HealthBar label="Users"    value={metrics.totalUsers}       max={20000} color={T.primary} />
          <HealthBar label="Listings" value={metrics.totalProperties}  max={8000}  color={T.green}   />
          <HealthBar label="Active"   value={metrics.activeListings}   max={5000}  color={T.purple}  />
          <HealthBar label="Pending"  value={metrics.pendingApprovals} max={200}   color={T.red}     />
        </View>

        {/* Key insights */}
        <SectionHead title="Key Insights" sub="AI-generated" />
        {[
          `${metrics.totalUsers} users registered — ${metrics.premiumUsers} premium accounts active.`,
          `${metrics.activeListings} active listings across ${metrics.countriesActive} countr${metrics.countriesActive === 1 ? 'y' : 'ies'}.`,
          `${metrics.totalAgents} agents on the platform — ${metrics.totalDeals} deals tracked.`,
          metrics.pendingApprovals > 0
            ? `${metrics.pendingApprovals} listing${metrics.pendingApprovals > 1 ? 's' : ''} pending review — immediate action required.`
            : 'All listings reviewed — no pending approvals.',
        ].map((text, i) => (
          <InsightCard key={i} text={text} cfg={INSIGHT_CFG[i]} />
        ))}

        <View style={{ height: 40 }} />
      </ScrollView>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  page:       { paddingBottom: 20, gap: 0 },

  pageHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  pageTitle:  { fontSize: 18, fontWeight: '700', color: T.text, letterSpacing: -0.3 },
  pageSub:    { fontSize: 12, color: T.textMuted, marginTop: 2 },
  liveBadge:  { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: T.greenBg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: '#A7F3D0' },
  liveDot:    { width: 6, height: 6, borderRadius: 3, backgroundColor: T.green },
  liveTxt:    { fontSize: 11, fontWeight: '600', color: T.greenText },

  statsRow:    { flexDirection: 'row', gap: 10, marginBottom: 20 },
  statCard:    { flex: 1, backgroundColor: T.surface, borderRadius: 12, padding: 14, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: T.border },
  statDot:     { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  statDotInner:{ width: 10, height: 10, borderRadius: 5 },
  statVal:     { fontSize: 18, fontWeight: '700', letterSpacing: -0.4 },
  statLbl:     { fontSize: 10, color: T.textMuted, fontWeight: '500' },

  healthCard:  { backgroundColor: T.surface, borderRadius: 14, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: T.border },
});
