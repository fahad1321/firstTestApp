import { AdminShell } from '@/components/admin-shell';
import { Colors, Radius } from '@/constants/colors';
import { propertyService } from '@/services';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { type PropertyRecord } from '@/services/admin/admin-data';
import type { GlobalProperty } from '@/constants/global/types';

const { width: SW } = Dimensions.get('window');
const DRAWER_W = Math.min(SW * 0.88, 420);

// ── Config maps ───────────────────────────────────────────────────────────────
const STATUS_CFG: Record<string, { dot: string; bg: string; text: string; label: string }> = {
  approved: { dot: '#10B981', bg: '#ECFDF5', text: '#065F46', label: 'Approved' },
  pending:  { dot: '#F59E0B', bg: '#FFFBEB', text: '#92400E', label: 'Pending'  },
  rejected: { dot: '#EF4444', bg: '#FEF2F2', text: '#991B1B', label: 'Rejected' },
};

const CAT_CFG: Record<string, { icon: string; color: string; bg: string; label: string }> = {
  buy:        { icon: '🏠', color: '#10B981', bg: '#ECFDF5', label: 'Buy'        },
  rent:       { icon: '🔑', color: '#8B5CF6', bg: '#F5F3FF', label: 'Rent'       },
  commercial: { icon: '🏢', color: '#F59E0B', bg: '#FFFBEB', label: 'Commercial' },
  plots:      { icon: '🌿', color: '#06B6D4', bg: '#ECFEFF', label: 'Plots'      },
  new:        { icon: '🏗️', color: '#EF4444', bg: '#FEF2F2', label: 'New Build'  },
};

// ── Stat chip ─────────────────────────────────────────────────────────────────
function StatChip({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <View style={[chip.wrap, { borderColor: color + '28' }]}>
      <Text style={[chip.value, { color }]}>{value}</Text>
      <Text style={chip.label}>{label}</Text>
    </View>
  );
}
const chip = StyleSheet.create({
  wrap: {
    flex: 1, alignItems: 'center', paddingVertical: 14,
    backgroundColor: '#fff', borderRadius: 14, borderWidth: 1.5,
    shadowColor: '#0F172A', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04, shadowRadius: 8, elevation: 2,
  },
  value: { fontSize: 22, fontWeight: '900', letterSpacing: -0.5, marginBottom: 2 },
  label: { fontSize: 11, color: '#94A3B8', fontWeight: '600' },
});

// ── Table row ─────────────────────────────────────────────────────────────────
function PropertyRow({
  prop, index, isSelected, onPress,
}: {
  prop: PropertyRecord;
  index: number;
  isSelected: boolean;
  onPress: () => void;
}) {
  const sc = STATUS_CFG[prop.status];
  const cc = CAT_CFG[prop.category];

  return (
    <TouchableOpacity
      style={[row.wrap, index % 2 === 0 && row.wrapAlt, isSelected && row.wrapSelected]}
      onPress={onPress}
      activeOpacity={0.7}>

      {/* Category icon tile */}
      <View style={[row.catTile, { backgroundColor: cc.bg }]}>
        <Text style={row.catIcon}>{cc.icon}</Text>
      </View>

      {/* Title + meta */}
      <View style={row.titleCol}>
        <View style={row.titleRow}>
          <Text style={row.title} numberOfLines={1}>{prop.title}</Text>
          {prop.featured && <View style={row.featuredDot} />}
        </View>
        <Text style={row.meta} numberOfLines={1}>👤 {prop.owner}  ·  📍 {prop.location}</Text>
      </View>

      {/* Category pill */}
      <View style={[row.pill, { backgroundColor: cc.bg }]}>
        <Text style={[row.pillText, { color: cc.color }]}>{cc.label}</Text>
      </View>

      {/* Price */}
      <Text style={row.price}>{prop.price}</Text>

      {/* Status */}
      <View style={[row.pill, { backgroundColor: sc.bg }]}>
        <View style={[row.dot, { backgroundColor: sc.dot }]} />
        <Text style={[row.pillText, { color: sc.text }]}>{sc.label}</Text>
      </View>

      {/* Chevron */}
      <Text style={[row.chevron, isSelected && row.chevronActive]}>›</Text>
    </TouchableOpacity>
  );
}

const row = StyleSheet.create({
  wrap: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 13,
    gap: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9',
  },
  wrapAlt:      { backgroundColor: '#FAFBFF' },
  wrapSelected: { backgroundColor: '#EFF6FF', borderBottomColor: '#BFDBFE' },

  catTile: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  catIcon: { fontSize: 20 },

  titleCol: { flex: 1, minWidth: 0 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
  title:    { fontSize: 14, fontWeight: '700', color: '#0F172A', flexShrink: 1 },
  featuredDot: {
    width: 7, height: 7, borderRadius: 4,
    backgroundColor: '#F59E0B',
  },
  meta: { fontSize: 12, color: '#94A3B8' },

  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4,
  },
  dot:      { width: 6, height: 6, borderRadius: 3 },
  pillText: { fontSize: 11, fontWeight: '700' },

  price:   { fontSize: 13, fontWeight: '800', color: '#0F172A', minWidth: 90, textAlign: 'right' },
  chevron: { fontSize: 20, color: '#CBD5E1' },
  chevronActive: { color: '#0A84FF' },
});

// ── Detail drawer ─────────────────────────────────────────────────────────────
function DetailDrawer({
  prop, onClose, onUpdate, onDelete,
}: {
  prop: PropertyRecord;
  onClose: () => void;
  onUpdate: (patch: Partial<PropertyRecord>) => void;
  onDelete: () => void;
}) {
  const sc = STATUS_CFG[prop.status];
  const cc = CAT_CFG[prop.category];

  return (
    <View style={drawer.root}>
      <TouchableOpacity style={drawer.backdrop} activeOpacity={1} onPress={onClose} />

      <View style={drawer.panel}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={drawer.scroll}>

          {/* ── Dark hero ── */}
          <LinearGradient
            colors={['#0F172A', '#1A2E4A']}
            style={drawer.hero}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>

            <TouchableOpacity style={drawer.closeBtn} onPress={onClose}>
              <Text style={drawer.closeBtnText}>✕</Text>
            </TouchableOpacity>

            {/* Category badge */}
            <View style={[drawer.heroCatBadge, { backgroundColor: cc.color + '22', borderColor: cc.color + '44' }]}>
              <Text style={{ fontSize: 28 }}>{cc.icon}</Text>
            </View>

            <Text style={drawer.heroTitle}>{prop.title}</Text>

            <View style={drawer.heroMeta}>
              <Text style={drawer.heroMetaText}>📍 {prop.location}</Text>
              <View style={drawer.heroMetaDivider} />
              <Text style={drawer.heroMetaText}>👤 {prop.owner}</Text>
            </View>

            {/* Price + status row */}
            <View style={drawer.heroPriceRow}>
              <Text style={drawer.heroPrice}>{prop.price}</Text>
              <View style={[drawer.heroStatusPill, { backgroundColor: sc.bg }]}>
                <View style={[drawer.heroStatusDot, { backgroundColor: sc.dot }]} />
                <Text style={[drawer.heroStatusText, { color: sc.text }]}>{sc.label}</Text>
              </View>
            </View>

            {/* Featured ribbon */}
            {prop.featured && (
              <View style={drawer.featuredRibbon}>
                <Text style={drawer.featuredRibbonText}>⭐ Featured Listing</Text>
              </View>
            )}
          </LinearGradient>

          {/* ── Info tiles ── */}
          <View style={drawer.section}>
            <Text style={drawer.sectionTitle}>PROPERTY DETAILS</Text>
            <View style={drawer.tileGrid}>
              {[
                { icon: '🆔', label: 'Property ID', value: prop.id },
                { icon: cc.icon, label: 'Category',    value: cc.label },
                { icon: '📍', label: 'Location',    value: prop.location },
                { icon: '👤', label: 'Owner',        value: prop.owner },
              ].map(t => (
                <View key={t.label} style={drawer.tile}>
                  <Text style={drawer.tileIcon}>{t.icon}</Text>
                  <Text style={drawer.tileLabel}>{t.label}</Text>
                  <Text style={drawer.tileValue} numberOfLines={1}>{t.value}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* ── Approval control ── */}
          <View style={drawer.section}>
            <Text style={drawer.sectionTitle}>LISTING STATUS</Text>
            <View style={drawer.statusSegment}>
              {(['approved', 'pending', 'rejected'] as const).map(s => {
                const cfg = STATUS_CFG[s];
                const isActive = prop.status === s;
                return (
                  <TouchableOpacity
                    key={s}
                    style={[
                      drawer.segBtn,
                      isActive
                        ? { backgroundColor: cfg.dot, borderColor: cfg.dot }
                        : { backgroundColor: cfg.bg, borderColor: cfg.bg },
                    ]}
                    onPress={() => onUpdate({ status: s })}
                    activeOpacity={0.85}>
                    <View style={[drawer.segDot, { backgroundColor: isActive ? '#fff' : cfg.dot }]} />
                    <Text style={[drawer.segText, { color: isActive ? '#fff' : cfg.text }]}>
                      {cfg.label}
                    </Text>
                    {isActive && <Text style={drawer.segCheck}>✓</Text>}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* ── Feature toggle ── */}
          <View style={drawer.section}>
            <Text style={drawer.sectionTitle}>FEATURED LISTING</Text>
            <TouchableOpacity
              style={[drawer.featureToggle, prop.featured && drawer.featureToggleActive]}
              onPress={() => onUpdate({ featured: !prop.featured })}
              activeOpacity={0.85}>
              <View style={drawer.featureToggleLeft}>
                <Text style={{ fontSize: 22 }}>⭐</Text>
                <View>
                  <Text style={[drawer.featureToggleTitle, prop.featured && { color: '#fff' }]}>
                    {prop.featured ? 'Remove from Featured' : 'Mark as Featured'}
                  </Text>
                  <Text style={[drawer.featureToggleSub, prop.featured && { color: 'rgba(255,255,255,0.65)' }]}>
                    {prop.featured ? 'Currently shown on home screen' : 'Boost visibility on home screen'}
                  </Text>
                </View>
              </View>
              <View style={[drawer.featureToggleSwitch, prop.featured && drawer.featureToggleSwitchActive]}>
                <View style={[drawer.featureToggleThumb, prop.featured && drawer.featureToggleThumbActive]} />
              </View>
            </TouchableOpacity>
          </View>

          {/* ── Danger zone ── */}
          <View style={drawer.section}>
            <Text style={drawer.sectionTitle}>DANGER ZONE</Text>
            <TouchableOpacity
              style={drawer.deleteBtn}
              onPress={() => { onDelete(); onClose(); }}
              activeOpacity={0.85}>
              <Text style={drawer.deleteBtnIcon}>🗑</Text>
              <Text style={drawer.deleteBtnText}>Delete this listing permanently</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </View>
    </View>
  );
}

const drawer = StyleSheet.create({
  root: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', zIndex: 100 },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)' },
  panel: {
    width: DRAWER_W, backgroundColor: '#F8FAFC',
    shadowColor: '#0F172A', shadowOffset: { width: -8, height: 0 },
    shadowOpacity: 0.18, shadowRadius: 32, elevation: 20,
  },
  scroll: { paddingBottom: 48 },

  // Hero
  hero: { padding: 24, paddingTop: 52 },
  closeBtn: {
    position: 'absolute', top: 16, right: 16,
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  closeBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  heroCatBadge: {
    width: 64, height: 64, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, marginBottom: 14,
  },
  heroTitle: { fontSize: 20, fontWeight: '900', color: '#fff', marginBottom: 8, lineHeight: 26 },
  heroMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  heroMetaText: { fontSize: 13, color: 'rgba(255,255,255,0.6)' },
  heroMetaDivider: { width: 1, height: 12, backgroundColor: 'rgba(255,255,255,0.2)' },

  heroPriceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroPrice: { fontSize: 24, fontWeight: '900', color: '#fff', letterSpacing: -0.5 },
  heroStatusPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5,
  },
  heroStatusDot: { width: 6, height: 6, borderRadius: 3 },
  heroStatusText: { fontSize: 12, fontWeight: '700' },

  featuredRibbon: {
    marginTop: 14, alignSelf: 'flex-start',
    backgroundColor: 'rgba(245,158,11,0.2)',
    borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5,
    borderWidth: 1, borderColor: 'rgba(245,158,11,0.35)',
  },
  featuredRibbonText: { fontSize: 12, fontWeight: '700', color: '#FCD34D' },

  // Sections
  section: { paddingHorizontal: 20, paddingTop: 24 },
  sectionTitle: {
    fontSize: 10, fontWeight: '800', color: '#94A3B8',
    letterSpacing: 1.4, marginBottom: 12,
  },

  // Info tiles
  tileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    flex: 1, minWidth: 130,
    backgroundColor: '#fff', borderRadius: 14, padding: 14, gap: 4,
    borderWidth: 1, borderColor: '#F1F5F9',
    shadowColor: '#0F172A', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03, shadowRadius: 4, elevation: 1,
  },
  tileIcon:  { fontSize: 18, marginBottom: 2 },
  tileLabel: { fontSize: 10, color: '#94A3B8', fontWeight: '700', textTransform: 'uppercase' },
  tileValue: { fontSize: 13, fontWeight: '800', color: '#0F172A' },

  // Status segment
  statusSegment: { flexDirection: 'row', gap: 8 },
  segBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 5, borderRadius: 12, paddingVertical: 11, borderWidth: 2,
  },
  segDot:   { width: 6, height: 6, borderRadius: 3 },
  segText:  { fontSize: 12, fontWeight: '800' },
  segCheck: { fontSize: 11, color: '#fff', fontWeight: '900' },

  // Feature toggle
  featureToggle: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#fff', borderRadius: 14, padding: 16,
    borderWidth: 1.5, borderColor: '#F1F5F9',
    shadowColor: '#0F172A', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03, shadowRadius: 4, elevation: 1,
  },
  featureToggleActive: {
    backgroundColor: '#F59E0B', borderColor: '#F59E0B',
  },
  featureToggleLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  featureToggleTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A', marginBottom: 2 },
  featureToggleSub:   { fontSize: 12, color: '#94A3B8' },
  featureToggleSwitch: {
    width: 44, height: 26, borderRadius: 13,
    backgroundColor: '#E2E8F0', justifyContent: 'center', paddingHorizontal: 3,
  },
  featureToggleSwitchActive: { backgroundColor: 'rgba(255,255,255,0.35)' },
  featureToggleThumb: {
    width: 20, height: 20, borderRadius: 10, backgroundColor: '#94A3B8',
  },
  featureToggleThumbActive: {
    backgroundColor: '#fff', alignSelf: 'flex-end',
  },

  // Delete
  deleteBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#FEF2F2', borderRadius: 14, padding: 16,
    borderWidth: 1.5, borderColor: '#FECACA',
  },
  deleteBtnIcon: { fontSize: 20 },
  deleteBtnText: { fontSize: 14, fontWeight: '700', color: '#991B1B' },
});

// ── Main screen ───────────────────────────────────────────────────────────────
export default function AdminPropertiesScreen() {
  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('pending'); // default to pending
  const [filterCat, setFilterCat] = useState<string>('all');

  useFocusEffect(useCallback(() => {
    propertyService.getAll().then(res => {
      if (!res.data) return;
      const converted: PropertyRecord[] = res.data.map(p => ({
        id:       p.id,
        title:    p.title,
        owner:    p.ownerId,
        location: p.location.city + ', ' + p.location.countryName,
        price:    p.price.displayPrice,
        status:   p.status === 'active' ? 'approved' : p.status === 'pending' ? 'pending' : 'rejected',
        featured: p.isFeatured,
        category: p.category,
      }));
      setProperties(converted);
    });
  }, []));

  const selectedProp = useMemo(
    () => properties.find(p => p.id === selectedId) ?? null,
    [properties, selectedId],
  );

  const filtered = useMemo(() => properties.filter(p => {
    const statusOk = filterStatus === 'all' || p.status === filterStatus;
    const catOk    = filterCat    === 'all' || p.category === filterCat;
    return statusOk && catOk;
  }), [properties, filterStatus, filterCat]);

  const stats = useMemo(() => ({
    total:    properties.length,
    approved: properties.filter(p => p.status === 'approved').length,
    pending:  properties.filter(p => p.status === 'pending').length,
    featured: properties.filter(p => p.featured).length,
  }), [properties]);

  const update = async (id: string, patch: Partial<PropertyRecord>) => {
    setProperties(prev => prev.map(p => p.id === id ? { ...p, ...patch } : p));
    if (patch.status === 'approved') await propertyService.approveProperty(id);
    if (patch.status === 'rejected') await propertyService.rejectProperty(id);
    if (patch.featured !== undefined) await propertyService.toggleFeatured(id, patch.featured);
  };

  const remove = async (id: string) => {
    setProperties(prev => prev.filter(p => p.id !== id));
    await propertyService.remove(id);
    setSelectedId(null);
  };

  return (
    <AdminShell title="Property Management" active="properties">
      <View style={styles.root}>

        {/* ── Stat chips ── */}
        <View style={styles.statsRow}>
          <StatChip value={stats.total}    label="Total"    color="#0A84FF" />
          <StatChip value={stats.approved} label="Approved" color="#10B981" />
          <StatChip value={stats.pending}  label="Pending"  color="#F59E0B" />
          <StatChip value={stats.featured} label="Featured" color="#8B5CF6" />
        </View>

        {/* ── Table card ── */}
        <View style={styles.tableCard}>

          {/* Toolbar */}
          <View style={styles.toolbar}>
            <View style={styles.toolbarLeft}>
              <Text style={styles.toolbarTitle}>All Properties</Text>
              <View style={styles.toolbarCount}>
                <Text style={styles.toolbarCountText}>{filtered.length}</Text>
              </View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
              {/* Status filters */}
              {['all', 'approved', 'pending', 'rejected'].map(f => (
                <TouchableOpacity
                  key={f}
                  style={[styles.filterPill, filterStatus === f && styles.filterPillActive]}
                  onPress={() => setFilterStatus(f)}
                  activeOpacity={0.8}>
                  <Text style={[styles.filterText, filterStatus === f && styles.filterTextActive]}>
                    {f === 'all' ? 'All Status' : STATUS_CFG[f].label}
                  </Text>
                </TouchableOpacity>
              ))}
              <View style={styles.filterDivider} />
              {/* Category filters */}
              {Object.entries(CAT_CFG).map(([key, cfg]) => (
                <TouchableOpacity
                  key={key}
                  style={[styles.filterPill, filterCat === key && { backgroundColor: cfg.color, borderColor: cfg.color }]}
                  onPress={() => setFilterCat(prev => prev === key ? 'all' : key)}
                  activeOpacity={0.8}>
                  <Text style={{ fontSize: 12 }}>{cfg.icon}</Text>
                  <Text style={[styles.filterText, filterCat === key && { color: '#fff', fontWeight: '700' }]}>
                    {cfg.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Column headers */}
          <View style={styles.colHeader}>
            <View style={{ width: 40 + 12 }} />
            <Text style={[styles.colText, { flex: 1 }]}>PROPERTY</Text>
            <Text style={styles.colText}>CATEGORY</Text>
            <Text style={[styles.colText, { minWidth: 90, textAlign: 'right' }]}>PRICE</Text>
            <Text style={styles.colText}>STATUS</Text>
            <View style={{ width: 20 }} />
          </View>

          {/* Rows */}
          <ScrollView showsVerticalScrollIndicator={false}>
            {filtered.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyIcon}>🏚️</Text>
                <Text style={styles.emptyText}>No properties match this filter</Text>
                <TouchableOpacity
                  style={styles.emptyReset}
                  onPress={() => { setFilterStatus('all'); setFilterCat('all'); }}>
                  <Text style={styles.emptyResetText}>Clear filters</Text>
                </TouchableOpacity>
              </View>
            ) : (
              filtered.map((prop, i) => (
                <PropertyRow
                  key={prop.id}
                  prop={prop}
                  index={i}
                  isSelected={selectedId === prop.id}
                  onPress={() => setSelectedId(prev => prev === prop.id ? null : prop.id)}
                />
              ))
            )}
          </ScrollView>
        </View>
      </View>

      {/* ── Slide-in detail drawer ── */}
      {selectedProp && (
        <DetailDrawer
          prop={selectedProp}
          onClose={() => setSelectedId(null)}
          onUpdate={(patch) => update(selectedProp.id, patch)}
          onDelete={() => remove(selectedProp.id)}
        />
      )}
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, gap: 16 },

  statsRow: { flexDirection: 'row', gap: 10 },

  tableCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#0F172A', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06, shadowRadius: 16, elevation: 4,
  },

  toolbar: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: '#F1F5F9', gap: 12,
  },
  toolbarLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  toolbarTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  toolbarCount: {
    backgroundColor: '#EFF6FF', borderRadius: 999,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  toolbarCountText: { fontSize: 12, fontWeight: '800', color: '#0A84FF' },

  filters: { gap: 6, paddingRight: 4 },
  filterPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5,
    backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E2E8F0',
  },
  filterPillActive: { backgroundColor: '#0A84FF', borderColor: '#0A84FF' },
  filterText: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  filterTextActive: { color: '#fff', fontWeight: '700' },
  filterDivider: { width: 1, backgroundColor: '#E2E8F0', marginHorizontal: 4 },

  colHeader: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 10,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1, borderBottomColor: '#F1F5F9', gap: 12,
  },
  colText: {
    fontSize: 10, fontWeight: '800', color: '#94A3B8',
    letterSpacing: 0.8, textTransform: 'uppercase',
  },

  empty: { alignItems: 'center', paddingVertical: 52, gap: 10 },
  emptyIcon: { fontSize: 36 },
  emptyText: { fontSize: 14, color: '#94A3B8', fontWeight: '500' },
  emptyReset: {
    backgroundColor: '#EFF6FF', borderRadius: 999,
    paddingHorizontal: 16, paddingVertical: 7,
    borderWidth: 1, borderColor: '#BFDBFE',
  },
  emptyResetText: { fontSize: 13, fontWeight: '700', color: '#0A84FF' },
});
