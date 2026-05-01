import { useState, useRef, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, ScrollView,
  StatusBar, TextInput, Modal, Animated,
  ActivityIndicator, useWindowDimensions,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Radius, Shadow, Spacing, useTheme } from '@/constants/colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PropertyCard } from '@/components/property-card';
import { Chip } from '@/components/ui/chip';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PropertyCardSkeleton } from '@/components/ui/skeleton';
import { propertyService } from '@/services';
import { COUNTRIES } from '@/constants/global/countries';
import type { GlobalProperty } from '@/constants/global/types';
import type { Category } from '@/constants/properties';

const PAGE_SIZE  = 20;

// ── Filter options ────────────────────────────────────────────────────────────
const CATEGORIES: { id: Category | 'all'; label: string }[] = [
  { id: 'all',        label: 'All Types'   },
  { id: 'buy',        label: 'Buy'         },
  { id: 'rent',       label: 'Rent'        },
  { id: 'commercial', label: 'Commercial'  },
  { id: 'plots',      label: 'Plots'       },
  { id: 'new',        label: 'New Build'   },
];

const BEDS         = ['Any', '1', '2', '3', '4', '5+'];
const SORT_OPTIONS = ['Newest', 'Price: Low–High', 'Price: High–Low', 'Most Popular', 'Trust Score'];
const BED_MAP: Record<string, number> = { '1': 1, '2': 2, '3': 3, '4': 4, '5+': 5 };

const FILTER_COUNTRIES = [
  { code: 'all', name: 'All Countries', flag: '🌍' },
  ...COUNTRIES.map(c => ({ code: c.code, name: c.name, flag: c.flag })),
];

// ── Client-side sort (applied after fetch) ────────────────────────────────────
function applySort(items: GlobalProperty[], sort: string): GlobalProperty[] {
  if (sort === 'Price: Low–High')  return [...items].sort((a, b) => a.price.priceUSD - b.price.priceUSD);
  if (sort === 'Price: High–Low')  return [...items].sort((a, b) => b.price.priceUSD - a.price.priceUSD);
  if (sort === 'Trust Score')      return [...items].sort((a, b) => b.trustScore - a.trustScore);
  if (sort === 'Most Popular')     return [...items].sort((a, b) => b.views - a.views);
  return items; // 'Newest' — already sorted by service
}

export default function SearchScreen() {
  const theme = useTheme();
  const { height, width } = useWindowDimensions();

  const [query,           setQuery]           = useState('');
  const [viewMode,        setViewMode]        = useState<'list' | 'grid'>('list');
  const [showFilters,     setShowFilters]     = useState(false);
  const [showSort,        setShowSort]        = useState(false);
  const [selectedCat,     setSelectedCat]     = useState<Category | 'all'>('all');
  const [selectedBeds,    setSelectedBeds]    = useState('Any');
  const [selectedSort,    setSelectedSort]    = useState('Newest');
  const [selectedCountry, setSelectedCountry] = useState('all');
  const gridColumns = viewMode === 'grid' && width >= 720 ? 2 : 1;

  // Paginated result state
  const [results,     setResults]     = useState<GlobalProperty[]>([]);
  const [loading,     setLoading]     = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore,     setHasMore]     = useState(false);
  const [totalCount,  setTotalCount]  = useState(0);
  const cursorRef = useRef<string | null>(null);

  const filterAnim = useRef(new Animated.Value(0)).current;
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Build filter params from current state ────────────────────────────────
  const buildFilters = useCallback((cursor?: string | null) => ({
    query:       query.trim() || undefined,
    countryCode: selectedCountry !== 'all' ? selectedCountry : undefined,
    category:    selectedCat    !== 'all' ? selectedCat as Category : undefined,
    minBeds:     selectedBeds   !== 'Any' ? (selectedBeds === '5+' ? 5 : BED_MAP[selectedBeds]) : undefined,
    limit:       PAGE_SIZE,
    // cursor-based: pass the last createdAt as a page token
    ...(cursor ? { page: undefined } : {}),
  }), [query, selectedCountry, selectedCat, selectedBeds]);

  // ── Fresh fetch (resets list) ─────────────────────────────────────────────
  const fetchFresh = useCallback(async () => {
    setLoading(true);
    cursorRef.current = null;
    try {
      const res = await propertyService.getApproved(buildFilters());
      const items = applySort(res.data ?? [], selectedSort);
      setResults(items);
      setTotalCount(items.length);
      // hasMore: if we got a full page, assume there may be more
      setHasMore(items.length === PAGE_SIZE);
      cursorRef.current = items.length > 0 ? items[items.length - 1].createdAt : null;
    } finally {
      setLoading(false);
    }
  }, [buildFilters, selectedSort]);

  // ── Load next page ────────────────────────────────────────────────────────
  const fetchMore = useCallback(async () => {
    if (loadingMore || !hasMore || !cursorRef.current) return;
    setLoadingMore(true);
    try {
      const res = await propertyService.getApproved({
        ...buildFilters(cursorRef.current),
        // Pass cursor as a filter hint — service filters by createdAt < cursor
        query: query.trim() || undefined,
      });
      const newItems = applySort(res.data ?? [], selectedSort);
      // Deduplicate by id before appending
      setResults(prev => {
        const existingIds = new Set(prev.map(p => p.id));
        const fresh = newItems.filter(p => !existingIds.has(p.id));
        const merged = [...prev, ...fresh];
        setTotalCount(merged.length);
        setHasMore(fresh.length === PAGE_SIZE);
        cursorRef.current = fresh.length > 0 ? fresh[fresh.length - 1].createdAt : null;
        return merged;
      });
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, buildFilters, query, selectedSort]);

  // ── Debounced re-fetch on filter/query change ─────────────────────────────
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(fetchFresh, query ? 350 : 0);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [fetchFresh, query]);

  const activeFiltersCount = [
    selectedCat     !== 'all',
    selectedBeds    !== 'Any',
    selectedCountry !== 'all',
  ].filter(Boolean).length;

  const resetFilters = () => {
    setSelectedCat('all');
    setSelectedBeds('Any');
    setSelectedCountry('all');
  };

  const openFilters = () => {
    setShowFilters(true);
    Animated.spring(filterAnim, { toValue: 1, tension: 80, friction: 12, useNativeDriver: true }).start();
  };
  const closeFilters = () => {
    Animated.timing(filterAnim, { toValue: 0, duration: 250, useNativeDriver: true })
      .start(() => setShowFilters(false));
  };

  // ── Render item ───────────────────────────────────────────────────────────
  const renderItem = useCallback(({ item }: { item: GlobalProperty }) =>
    gridColumns === 1
      ? <PropertyCard key={item.id} item={item} />
      : <View style={styles.gridItem}><PropertyCard key={item.id} item={item} /></View>
  , [gridColumns]);

  const keyExtractor = useCallback((item: GlobalProperty) => item.id, []);

  const ListFooter = loadingMore
    ? <ActivityIndicator color={Colors.primary} style={{ paddingVertical: 16 }} />
    : null;

  const ListEmpty = loading ? (
    <View style={styles.skeletons}>
      {[1, 2, 3].map(i => <PropertyCardSkeleton key={i} />)}
    </View>
  ) : (
    <EmptyState
      icon="business-outline"
      title="No approved listings found"
      message="Try a different city, country, property type, or bedroom filter."
      actionLabel="Clear filters"
      onAction={() => { setQuery(''); resetFilters(); }}
    />
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={theme.statusBar} backgroundColor={theme.bg} />

      {/* ── Search Header ── */}
      <View style={styles.searchHeader}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={22} color={theme.text} />
        </TouchableOpacity>
        <View style={[styles.searchBar, { backgroundColor: theme.bgCard }, Shadow.sm]}>
          <Ionicons name="search-outline" size={18} color={theme.textSub} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="City, country, property name..."
            placeholderTextColor={theme.textLight}
            value={query}
            onChangeText={setQuery}
            autoFocus
            accessibilityLabel="Search listings"
          />
          {query.length > 0 && (
            <TouchableOpacity
              onPress={() => setQuery('')}
              style={styles.clearBtn}
              accessibilityRole="button"
              accessibilityLabel="Clear search">
              <Ionicons name="close" size={17} color={theme.textSub} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={[styles.filterBtn, { backgroundColor: theme.bgCard }, Shadow.sm, activeFiltersCount > 0 && styles.filterBtnActive]}
          accessibilityRole="button"
          accessibilityLabel={`Open filters${activeFiltersCount > 0 ? `, ${activeFiltersCount} active` : ''}`}
          onPress={openFilters}>
          <Ionicons name="options-outline" size={21} color={activeFiltersCount > 0 ? Colors.primary : theme.text} />
          {activeFiltersCount > 0 && (
            <View style={styles.filterCount}>
              <Text style={styles.filterCountText}>{activeFiltersCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* ── Active filter chips ── */}
      {activeFiltersCount > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.activeFilters}>
          {selectedCountry !== 'all' && (
            <Chip
              label={FILTER_COUNTRIES.find(c => c.code === selectedCountry)?.name ?? selectedCountry}
              active size="sm" onPress={() => setSelectedCountry('all')} icon="✕" />
          )}
          {selectedCat !== 'all' && (
            <Chip label={CATEGORIES.find(c => c.id === selectedCat)?.label ?? selectedCat}
              active size="sm" onPress={() => setSelectedCat('all')} icon="✕" />
          )}
          {selectedBeds !== 'Any' && (
            <Chip label={`${selectedBeds} Beds`} active size="sm" onPress={() => setSelectedBeds('Any')} icon="✕" />
          )}
          <TouchableOpacity onPress={resetFilters}>
            <Text style={styles.clearAll}>Clear all</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* ── Toolbar ── */}
      <View style={styles.toolbar}>
        <Text style={[styles.resultCount, { color: theme.textSub }]}>
          <Text style={[styles.resultCountNum, { color: theme.text }]}>{totalCount}</Text>
          {hasMore ? '+' : ''} approved listings
        </Text>
        <View style={styles.toolbarRight}>
          <TouchableOpacity
            style={styles.sortBtn}
            onPress={() => setShowSort(!showSort)}
            accessibilityRole="button"
            accessibilityLabel="Change sort order">
            <Ionicons name="swap-vertical-outline" size={15} color={Colors.primary} />
            <Text style={styles.sortText}>{selectedSort}</Text>
          </TouchableOpacity>
          <View style={[styles.viewToggle, { backgroundColor: theme.borderLight }]}>
            <TouchableOpacity
              style={[styles.toggleBtn, viewMode === 'list' && [styles.toggleBtnActive, { backgroundColor: theme.bgCard }]]}
              onPress={() => setViewMode('list')}
              accessibilityRole="button"
              accessibilityLabel="Show list view"
              accessibilityState={{ selected: viewMode === 'list' }}>
              <Ionicons name="list-outline" size={18} color={viewMode === 'list' ? Colors.primary : theme.textSub} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleBtn, viewMode === 'grid' && [styles.toggleBtnActive, { backgroundColor: theme.bgCard }]]}
              onPress={() => setViewMode('grid')}
              accessibilityRole="button"
              accessibilityLabel="Show grid view"
              accessibilityState={{ selected: viewMode === 'grid' }}>
              <Ionicons name="grid-outline" size={17} color={viewMode === 'grid' ? Colors.primary : theme.textSub} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Sort dropdown */}
      {showSort && (
        <View style={[styles.sortDropdown, { backgroundColor: theme.bgCard, borderColor: theme.border }, Shadow.lg]}>
          {SORT_OPTIONS.map(opt => (
            <TouchableOpacity
              key={opt}
              style={[styles.sortOption, selectedSort === opt && styles.sortOptionActive]}
              onPress={() => { setSelectedSort(opt); setShowSort(false); }}>
              <Text style={[styles.sortOptionText, { color: theme.text }, selectedSort === opt && styles.sortOptionTextActive]}>{opt}</Text>
              {selectedSort === opt && <Ionicons name="checkmark" size={18} color={Colors.primary} />}
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* ── Map toggle ── */}
      <TouchableOpacity style={[styles.mapToggle, Shadow.sm]} onPress={() => router.push('/map')} activeOpacity={0.88}>
        <LinearGradient colors={['#0A84FF', '#0060CC']} style={styles.mapToggleGradient}>
          <Ionicons name="map-outline" size={18} color="#fff" />
          <Text style={styles.mapToggleText}>Switch to Map View</Text>
          <Ionicons name="arrow-forward" size={16} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>

      {/* ── Results — FlatList with incremental rendering ── */}
      <FlatList
        data={results}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        numColumns={gridColumns}
        key={`${viewMode}-${gridColumns}`}
        contentContainerStyle={[
          styles.results,
          gridColumns > 1 && styles.resultsGrid,
        ]}
        showsVerticalScrollIndicator={false}
        onEndReached={fetchMore}
        onEndReachedThreshold={0.4}
        ListFooterComponent={ListFooter}
        ListEmptyComponent={ListEmpty}
        removeClippedSubviews
      />

      {/* ── Filter Modal ── */}
      <Modal visible={showFilters} transparent animationType="none">
        <TouchableOpacity
          style={[styles.modalOverlay, { backgroundColor: theme.bgOverlay }]}
          activeOpacity={1}
          onPress={closeFilters}
          accessibilityRole="button"
          accessibilityLabel="Close filters" />
        <Animated.View style={[styles.filterSheet, {
          backgroundColor: theme.bgCard,
          maxHeight: height * 0.85,
          transform: [{ translateY: filterAnim.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }],
        }]}>
          <View style={[styles.filterSheetHandle, { backgroundColor: theme.border }]} />
          <View style={[styles.filterSheetHeader, { borderBottomColor: theme.borderLight }]}>
            <Text style={[styles.filterSheetTitle, { color: theme.text }]}>Filters</Text>
            <TouchableOpacity
              onPress={closeFilters}
              style={[styles.filterSheetClose, { backgroundColor: theme.borderLight }]}
              accessibilityRole="button"
              accessibilityLabel="Close filters">
              <Ionicons name="close" size={18} color={theme.textSub} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.filterBody} showsVerticalScrollIndicator={false}>
            <Text style={[styles.filterGroupLabel, { color: theme.text }]}>Country</Text>
            <View style={styles.chipRow}>
              {FILTER_COUNTRIES.map(c => (
                <Chip key={c.code}
                  label={`${c.flag} ${c.name}`}
                  active={selectedCountry === c.code}
                  onPress={() => setSelectedCountry(c.code)}
                  size="sm" />
              ))}
            </View>

            <Text style={[styles.filterGroupLabel, { color: theme.text }]}>Property Type</Text>
            <View style={styles.chipRow}>
              {CATEGORIES.map(c => (
                <Chip key={c.id} label={c.label}
                  active={selectedCat === c.id}
                  onPress={() => setSelectedCat(c.id)}
                  size="sm" />
              ))}
            </View>

            <Text style={[styles.filterGroupLabel, { color: theme.text }]}>Bedrooms</Text>
            <View style={styles.chipRow}>
              {BEDS.map(b => (
                <Chip key={b}
                  label={b === 'Any' ? 'Any' : `${b} bed`}
                  active={selectedBeds === b}
                  onPress={() => setSelectedBeds(b)}
                  size="sm" />
              ))}
            </View>
          </ScrollView>

          <View style={[styles.filterFooter, { borderTopColor: theme.borderLight }]}>
            <Button label="Reset" variant="outline" fullWidth={false} style={{ flex: 1 }} onPress={resetFilters} />
            <Button label={`Show ${totalCount}${hasMore ? '+' : ''} Results`} fullWidth={false} style={{ flex: 2 }} onPress={closeFilters} />
          </View>
        </Animated.View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  searchHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: Spacing.md, paddingBottom: 8 },
  backBtn: { padding: 4 },
  backIcon: { fontSize: 22, color: Colors.text, fontWeight: '700' },
  searchBar: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: Radius.xl,
    paddingHorizontal: Spacing.md, paddingVertical: 12, gap: 10,
  },
  searchIcon: { fontSize: 18 },
  searchInput: { flex: 1, fontSize: 15, color: Colors.text },
  clearBtn: { padding: 4 },
  clearIcon: { fontSize: 13, color: Colors.textSub },
  filterBtn: {
    backgroundColor: '#fff', borderRadius: Radius.lg,
    width: 48, height: 48, alignItems: 'center', justifyContent: 'center', position: 'relative',
  },
  filterBtnActive: { backgroundColor: Colors.primaryGhost, borderWidth: 1.5, borderColor: Colors.primary },
  filterBtnIcon: { fontSize: 20 },
  filterCount: {
    position: 'absolute', top: -4, right: -4,
    backgroundColor: Colors.danger, borderRadius: 10,
    width: 18, height: 18, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: Colors.bg,
  },
  filterCountText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  activeFilters: { paddingHorizontal: Spacing.md, gap: 8, paddingBottom: 8 },
  clearAll: { fontSize: 12, color: Colors.danger, fontWeight: '700', paddingVertical: 5, paddingHorizontal: 4 },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.md, marginBottom: 8 },
  resultCount: { fontSize: 13, color: Colors.textSub },
  resultCountNum: { fontWeight: '800', color: Colors.text },
  toolbarRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sortBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sortIcon: { fontSize: 14, color: Colors.primary },
  sortText: { fontSize: 12, color: Colors.primary, fontWeight: '600' },
  viewToggle: { flexDirection: 'row', backgroundColor: Colors.borderLight, borderRadius: Radius.sm, padding: 3 },
  toggleBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.xs },
  toggleBtnActive: { backgroundColor: '#fff', ...Shadow.xs },
  toggleIcon: { fontSize: 15, color: Colors.textSub },
  toggleIconActive: { color: Colors.primary },
  sortDropdown: {
    position: 'absolute', top: 130, right: Spacing.md, zIndex: 100,
    backgroundColor: '#fff', borderRadius: Radius.lg, overflow: 'hidden', minWidth: 200,
  },
  sortOption: { paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between' },
  sortOptionActive: { backgroundColor: Colors.primaryGhost },
  sortOptionText: { fontSize: 14, color: Colors.text },
  sortOptionTextActive: { color: Colors.primary, fontWeight: '700' },
  sortOptionCheck: { color: Colors.primary, fontWeight: '800' },
  mapToggle: { marginHorizontal: Spacing.md, borderRadius: Radius.lg, overflow: 'hidden', marginBottom: 12 },
  mapToggleGradient: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 11, gap: 8 },
  mapToggleIcon: { fontSize: 18 },
  mapToggleText: { flex: 1, color: '#fff', fontSize: 13, fontWeight: '700' },
  mapToggleArrow: { color: '#fff', fontSize: 16, fontWeight: '700' },
  results:     { paddingHorizontal: Spacing.md, paddingBottom: 100 },
  resultsGrid: { gap: 10 },
  gridItem:    { flex: 1 },
  skeletons:   { paddingTop: 8 },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyIconWrap: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: Colors.borderLight, alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: Colors.text, marginBottom: 6 },
  emptySub: { fontSize: 14, color: Colors.textSub, textAlign: 'center', lineHeight: 22 },
  modalOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: Colors.bgOverlay },
  filterSheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#fff', borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl,
    ...Shadow.xl,
  },
  filterSheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.border, alignSelf: 'center', marginTop: 12 },
  filterSheetHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
  },
  filterSheetTitle: { fontSize: 18, fontWeight: '800', color: Colors.text },
  filterSheetClose: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.borderLight, alignItems: 'center', justifyContent: 'center' },
  filterSheetCloseText: { fontSize: 14, color: Colors.textSub, fontWeight: '700' },
  filterBody: { padding: Spacing.md, paddingBottom: 20 },
  filterGroupLabel: { fontSize: 13, fontWeight: '800', color: Colors.text, marginBottom: 10, marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: Spacing.md },
  filterFooter: { flexDirection: 'row', gap: 12, padding: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.borderLight },
});
