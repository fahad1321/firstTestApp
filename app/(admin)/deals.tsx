import { AdminShell } from '@/components/admin-shell';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { getAdminDeals, type DealRecord } from '@/services/admin/admin-data';
import { DealStore, DEAL_TRANSITIONS } from '@/constants/deal-store';

const T = {
  bg: '#F7F8FA', surface: '#FFFFFF', border: '#EAECF0', borderLight: '#F2F4F7',
  text: '#101828', textSub: '#475467', textMuted: '#98A2B3',
  primary: '#2563EB', primaryBg: '#EFF6FF',
  green: '#12B76A', greenBg: '#ECFDF3', greenText: '#027A48',
  amber: '#F79009', amberBg: '#FFFAEB', amberText: '#B54708',
  red: '#F04438', redBg: '#FEF3F2',
  purple: '#7C3AED', purpleBg: '#F5F3FF',
};

const STAGES: DealRecord['status'][] = ['Inquiry', 'Visit', 'Negotiation', 'Completed'];

const STAGE_CFG: Record<string, { color: string; bg: string; icon: string; text: string }> = {
  Inquiry:     { color: T.primary, bg: T.primaryBg, icon: '💬', text: '#1D4ED8' },
  Visit:       { color: T.amber,   bg: T.amberBg,   icon: '🏠', text: T.amberText },
  Negotiation: { color: '#D97706', bg: '#FEF3C7',   icon: '🤝', text: '#92400E' },
  Completed:   { color: T.green,   bg: T.greenBg,   icon: '✅', text: T.greenText },
};

function Pipeline({ current }: { current: DealRecord['status'] }) {
  const idx = STAGES.indexOf(current);
  return (
    <View style={pipe.row}>
      {STAGES.map((stage, i) => {
        const cfg  = STAGE_CFG[stage];
        const done = i <= idx;
        return (
          <View key={stage} style={pipe.step}>
            <View style={[pipe.dot, { backgroundColor: done ? cfg.color : T.border }]}>
              <Text style={pipe.dotTxt}>{done ? '✓' : `${i + 1}`}</Text>
            </View>
            <Text style={[pipe.lbl, { color: done ? cfg.color : T.textMuted }]}>{stage}</Text>
            {i < STAGES.length - 1 && (
              <View style={[pipe.line, { backgroundColor: i < idx ? cfg.color : T.border }]} />
            )}
          </View>
        );
      })}
    </View>
  );
}
const pipe = StyleSheet.create({
  row:    { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16 },
  step:   { flex: 1, alignItems: 'center', position: 'relative' },
  dot:    { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  dotTxt: { fontSize: 10, fontWeight: '700', color: '#fff' },
  lbl:    { fontSize: 10, fontWeight: '500', textAlign: 'center' },
  line:   { position: 'absolute', top: 13, left: '50%' as any, width: '100%' as any, height: 2 },
});

export default function AdminDealsScreen() {
  const [deals, setDeals] = useState<DealRecord[]>([]);

  useFocusEffect(useCallback(() => {
    getAdminDeals().then(setDeals);
  }, []));

  const updateStatus = async (id: string, status: DealRecord['status']) => {
    setDeals(prev => prev.map(d => d.id === id ? { ...d, status } : d));
    await DealStore.updateStatus(id, status);
  };

  const totalValue = deals.reduce((sum, d) => {
    const num = parseFloat(d.amount.replace(/[^0-9.]/g, ''));
    return sum + (isNaN(num) ? 0 : num);
  }, 0);

  return (
    <AdminShell title="Deals & Transactions" active="deals">

      {/* Stats */}
      <View style={styles.statsRow}>
        {[
          { label: 'Total Deals',  value: deals.length,                                      color: T.primary, bg: T.primaryBg },
          { label: 'Completed',    value: deals.filter(d => d.status === 'Completed').length, color: T.green,   bg: T.greenBg   },
          { label: 'In Progress',  value: deals.filter(d => d.status !== 'Completed').length, color: T.amber,   bg: T.amberBg   },
          { label: 'Inquiries',    value: deals.filter(d => d.status === 'Inquiry').length,   color: T.purple,  bg: T.purpleBg  },
        ].map(s => (
          <View key={s.label} style={styles.statCard}>
            <View style={[styles.statIconWrap, { backgroundColor: s.bg }]}>
              <View style={[styles.statDot, { backgroundColor: s.color }]} />
            </View>
            <Text style={[styles.statVal, { color: s.color }]}>{s.value}</Text>
            <Text style={styles.statLbl}>{s.label}</Text>
          </View>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.page}>
        {deals.map(deal => {
          const cfg = STAGE_CFG[deal.status];
          return (
            <View key={deal.id} style={styles.card}>

              {/* Card header */}
              <View style={styles.cardHeader}>
                <View style={[styles.stageIconWrap, { backgroundColor: cfg.bg }]}>
                  <Text style={{ fontSize: 18 }}>{cfg.icon}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.propTitle} numberOfLines={1}>{deal.property}</Text>
                  <Text style={styles.dealMeta}>{deal.buyer} · {deal.agent}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
                  <View style={[styles.statusDot, { backgroundColor: cfg.color }]} />
                  <Text style={[styles.statusTxt, { color: cfg.text }]}>{deal.status}</Text>
                </View>
              </View>

              {/* Pipeline */}
              <Pipeline current={deal.status} />

              {/* Financial */}
              <View style={styles.financialRow}>
                <View style={styles.financialItem}>
                  <Text style={styles.financialLbl}>Deal Value</Text>
                  <Text style={styles.financialVal}>{deal.amount}</Text>
                </View>
                <View style={styles.financialDivider} />
                <View style={styles.financialItem}>
                  <Text style={styles.financialLbl}>Commission</Text>
                  <Text style={[styles.financialVal, { color: T.green }]}>{deal.commission}</Text>
                </View>
              </View>

              {/* Stage buttons — only valid next/prev transitions are enabled */}
              <View style={styles.stageRow}>
                {STAGES.map(stage => {
                  const active  = deal.status === stage;
                  const allowed = DEAL_TRANSITIONS[deal.status]?.includes(stage) ?? false;
                  const scfg    = STAGE_CFG[stage];
                  return (
                    <TouchableOpacity
                      key={stage}
                      style={[styles.stageBtn, active
                        ? { backgroundColor: scfg.color, borderColor: scfg.color }
                        : allowed
                        ? { backgroundColor: T.bg, borderColor: scfg.color }
                        : { backgroundColor: T.bg, borderColor: T.border, opacity: 0.4 }]}
                      onPress={() => allowed ? updateStatus(deal.id, stage) : undefined}
                      disabled={!allowed && !active}
                      activeOpacity={0.8}>
                      <Text style={[styles.stageBtnTxt, { color: active ? '#fff' : allowed ? scfg.color : T.textMuted }]}>
                        {stage}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  statsRow:      { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statCard:      { flex: 1, backgroundColor: T.surface, borderRadius: 12, padding: 14, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: T.border },
  statIconWrap:  { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  statDot:       { width: 10, height: 10, borderRadius: 5 },
  statVal:       { fontSize: 20, fontWeight: '700', letterSpacing: -0.5 },
  statLbl:       { fontSize: 10, color: T.textMuted, fontWeight: '500', textAlign: 'center' },

  page:          { paddingBottom: 40, gap: 12 },
  card:          { backgroundColor: T.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: T.border, shadowColor: '#101828', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  cardHeader:    { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  stageIconWrap: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  propTitle:     { fontSize: 14, fontWeight: '600', color: T.text, marginBottom: 2 },
  dealMeta:      { fontSize: 11, color: T.textMuted },
  statusBadge:   { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, flexShrink: 0 },
  statusDot:     { width: 5, height: 5, borderRadius: 3 },
  statusTxt:     { fontSize: 11, fontWeight: '600' },

  financialRow:  { flexDirection: 'row', backgroundColor: T.bg, borderRadius: 10, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: T.borderLight },
  financialItem: { flex: 1, alignItems: 'center' },
  financialLbl:  { fontSize: 10, color: T.textMuted, fontWeight: '500', marginBottom: 3, textTransform: 'uppercase', letterSpacing: 0.4 },
  financialVal:  { fontSize: 15, fontWeight: '700', color: T.text },
  financialDivider: { width: 1, backgroundColor: T.border, marginHorizontal: 8 },

  stageRow:      { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  stageBtn:      { borderRadius: 8, paddingVertical: 6, paddingHorizontal: 12, borderWidth: 1.5 },
  stageBtnTxt:   { fontSize: 11, fontWeight: '600' },
});
