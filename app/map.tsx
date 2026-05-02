import { PropertyCard } from '@/components/property-card';
import { PropertyStore } from '@/constants/property-store';
import { GlobalStore } from '@/constants/global/global-store';
import { COUNTRIES } from '@/constants/global/countries';
import type { GlobalProperty } from '@/constants/global/types';
import { Colors, Radius, Shadow, Spacing } from '@/constants/colors';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Image, Platform,
  SafeAreaView, ScrollView, StyleSheet,
  Text, TouchableOpacity, View,
} from 'react-native';

// ─── Conditional map imports (native only) ────────────────────────────────────
// Evaluated once at module scope — never inside a component or render function.
// This avoids the crash that occurs when require() runs during React Navigation's
// descriptor/layout phase before the native module bridge is ready.
const _maps = Platform.OS !== 'web' ? (() => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  try { return require('react-native-maps'); } catch { return null; }
})() : null;

const MapView:        any = _maps?.MapView        ?? null;
const Marker:         any = _maps?.Marker         ?? null;
const PROVIDER_GOOGLE:any = _maps?.PROVIDER_GOOGLE ?? null;
const MAP_AVAILABLE       = MapView !== null;

// ─── Types ────────────────────────────────────────────────────────────────────
type Region = {
  latitude: number; longitude: number;
  latitudeDelta: number; longitudeDelta: number;
};

type MapProperty = GlobalProperty & { latitude: number; longitude: number };

// ─── World-view default — recentres to user/country on load ──────────────────
const WORLD_REGION: Region = {
  latitude: 20, longitude: 0,
  latitudeDelta: 120, longitudeDelta: 120,
};

// ─── Derive a region that fits all properties of a country ───────────────────
function regionForProperties(props: MapProperty[]): Region {
  if (!props.length) return WORLD_REGION;
  const lats = props.map(p => p.latitude);
  const lngs = props.map(p => p.longitude);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const pad = 0.5;
  return {
    latitude:      (minLat + maxLat) / 2,
    longitude:     (minLng + maxLng) / 2,
    latitudeDelta:  Math.max(0.1, maxLat - minLat + pad),
    longitudeDelta: Math.max(0.1, maxLng - minLng + pad),
  };
}

// ─── Shorten price label for marker ──────────────────────────────────────────
function shortPrice(p: GlobalProperty): string {
  const d = p.price.displayPrice;
  // Keep currency symbol + first number group, max 9 chars
  return d.length > 9 ? d.slice(0, 9) : d;
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function MapScreen() {
  const mapRef = useRef<any>(null);

  const [region,          setRegion]          = useState<Region>(WORLD_REGION);
  const [selectedId,      setSelectedId]      = useState<string | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [permissionDenied,setPermissionDenied]= useState(false);
  const [allProperties,   setAllProperties]   = useState<MapProperty[]>([]);
  const [selectedCountry, setSelectedCountry] = useState<string>('all');
  const [loading,         setLoading]         = useState(true);

  // ── Load all active properties with coordinates ───────────────────────────
  useEffect(() => {
    Promise.all([
      PropertyStore.getWithCoords(),
      GlobalStore.getCountryCode(),
    ]).then(([props, countryCode]) => {
      setAllProperties(props);
      // Default to user's preferred country if it has listings
      const hasCountry = props.some(p => p.location.countryCode === countryCode);
      if (hasCountry) {
        setSelectedCountry(countryCode);
        const countryProps = props.filter(p => p.location.countryCode === countryCode);
        const r = regionForProperties(countryProps);
        setRegion(r);
        mapRef.current?.animateToRegion(r, 800);
      }
      setLoading(false);
    });
  }, []);

  // ── Filtered markers for selected country ─────────────────────────────────
  const visibleProperties = useMemo(() =>
    selectedCountry === 'all'
      ? allProperties
      : allProperties.filter(p => p.location.countryCode === selectedCountry),
    [allProperties, selectedCountry]
  );

  // ── Countries that have map-visible listings ──────────────────────────────
  const availableCountries = useMemo(() => {
    const codes = [...new Set(allProperties.map(p => p.location.countryCode))];
    return codes.map(code => {
      const c = COUNTRIES.find(c => c.code === code);
      return { code, flag: c?.flag ?? '🌍', name: c?.name ?? code };
    });
  }, [allProperties]);

  const selectedProperty = visibleProperties.find(p => p.id === selectedId);

  // ── Country filter handler ────────────────────────────────────────────────
  const handleCountrySelect = (code: string) => {
    setSelectedCountry(code);
    setSelectedId(null);
    const props = code === 'all' ? allProperties : allProperties.filter(p => p.location.countryCode === code);
    const r = regionForProperties(props);
    setRegion(r);
    mapRef.current?.animateToRegion(r, 600);
  };

  // ── Location permission ───────────────────────────────────────────────────
  const requestLocation = async () => {
    setLocationLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { setPermissionDenied(true); setLocationLoading(false); return; }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const r: Region = {
        latitude: loc.coords.latitude, longitude: loc.coords.longitude,
        latitudeDelta: 0.08, longitudeDelta: 0.08,
      };
      setRegion(r);
      mapRef.current?.animateToRegion(r, 800);
    } catch {}
    setLocationLoading(false);
  };

  useEffect(() => {
    if (Platform.OS !== 'web') requestLocation();
  }, []);

  const goToMyLocation = async () => {
    setLocationLoading(true);
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const r: Region = {
        latitude: loc.coords.latitude, longitude: loc.coords.longitude,
        latitudeDelta: 0.05, longitudeDelta: 0.05,
      };
      mapRef.current?.animateToRegion(r, 600);
    } catch {}
    setLocationLoading(false);
  };

  // ─── Web / map-unavailable fallback ────────────────────────────────────────
  if (Platform.OS === 'web' || !MAP_AVAILABLE) {
    return (
      <SafeAreaView style={styles.webContainer}>
        <View style={styles.webHeader}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()} activeOpacity={0.85}>
            <Text style={styles.iconBtnText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.webTitle}>Property Map</Text>
          <View style={{ width: 44 }} />
        </View>

        {/* Country filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.countryScroll}>
          <TouchableOpacity
            style={[styles.countryChip, selectedCountry === 'all' && styles.countryChipActive]}
            onPress={() => handleCountrySelect('all')}>
            <Text style={styles.countryChipFlag}>🌍</Text>
            <Text style={[styles.countryChipText, selectedCountry === 'all' && styles.countryChipTextActive]}>All</Text>
          </TouchableOpacity>
          {availableCountries.map(c => (
            <TouchableOpacity
              key={c.code}
              style={[styles.countryChip, selectedCountry === c.code && styles.countryChipActive]}
              onPress={() => handleCountrySelect(c.code)}>
              <Text style={styles.countryChipFlag}>{c.flag}</Text>
              <Text style={[styles.countryChipText, selectedCountry === c.code && styles.countryChipTextActive]}>{c.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.webMessage}>
          <Text style={styles.webMessageIcon}>🗺️</Text>
          <Text style={styles.webMessageTitle}>Interactive Map</Text>
          <Text style={styles.webMessageText}>
            {visibleProperties.length} properties {selectedCountry === 'all' ? 'worldwide' : `in ${availableCountries.find(c => c.code === selectedCountry)?.name}`}
          </Text>
        </View>

        <ScrollView style={styles.webList} showsVerticalScrollIndicator={false}>
          {loading ? (
            <ActivityIndicator color={Colors.primary} style={{ marginTop: 40 }} />
          ) : visibleProperties.length === 0 ? (
            <View style={styles.webEmpty}>
              <Text style={styles.webEmptyIcon}>🏚️</Text>
              <Text style={styles.webEmptyText}>No properties with map data in this region</Text>
            </View>
          ) : (
            visibleProperties.map(property => (
              <TouchableOpacity
                key={property.id}
                style={styles.webPropertyCard}
                onPress={() => router.push(`/property/${property.id}`)}
                activeOpacity={0.9}>
                <Image source={{ uri: property.image }} style={styles.webPropertyImage} />
                <View style={styles.webPropertyInfo}>
                  <Text style={styles.webPropertyTitle} numberOfLines={1}>{property.title}</Text>
                  <Text style={styles.webPropertyLocation}>
                    {property.location.flag} {property.location.city}, {property.location.countryName}
                  </Text>
                  <Text style={styles.webPropertyPrice}>{property.price.displayPrice}</Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ─── Native map ───────────────────────────────────────────────────────────
  return (
    <View style={styles.root}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={WORLD_REGION}
        region={region}
        onRegionChangeComplete={setRegion}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass={false}
        mapType="standard">

        {visibleProperties.map(p => (
          <Marker
            key={p.id}
            coordinate={{ latitude: p.latitude, longitude: p.longitude }}
            onPress={() => setSelectedId(id => id === p.id ? null : p.id)}
            tracksViewChanges={false}>
            <View style={[styles.marker, selectedId === p.id && styles.markerActive]}>
              <Text style={[styles.markerText, selectedId === p.id && styles.markerTextActive]}>
                {shortPrice(p)}
              </Text>
            </View>
            <View style={[styles.markerTail, selectedId === p.id && styles.markerTailActive]} />
          </Marker>
        ))}
      </MapView>

      {/* ── Top overlay ── */}
      <SafeAreaView style={styles.topOverlay} pointerEvents="box-none">
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()} activeOpacity={0.85}>
            <Text style={styles.iconBtnText}>←</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.searchPill} onPress={() => router.push('/(tabs)/search')} activeOpacity={0.9}>
            <Text style={styles.searchPillIcon}>🔍</Text>
            <Text style={styles.searchPillText}>Search properties...</Text>
          </TouchableOpacity>
        </View>

        {/* Country filter chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.countryScroll}
          pointerEvents="box-none">
          <TouchableOpacity
            style={[styles.countryChip, selectedCountry === 'all' && styles.countryChipActive]}
            onPress={() => handleCountrySelect('all')}>
            <Text style={styles.countryChipFlag}>🌍</Text>
            <Text style={[styles.countryChipText, selectedCountry === 'all' && styles.countryChipTextActive]}>All</Text>
          </TouchableOpacity>
          {availableCountries.map(c => (
            <TouchableOpacity
              key={c.code}
              style={[styles.countryChip, selectedCountry === c.code && styles.countryChipActive]}
              onPress={() => handleCountrySelect(c.code)}>
              <Text style={styles.countryChipFlag}>{c.flag}</Text>
              <Text style={[styles.countryChipText, selectedCountry === c.code && styles.countryChipTextActive]}>{c.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Count pill */}
        <View style={styles.countPill}>
          <Text style={styles.countPillText}>
            🏠 {visibleProperties.length} {selectedCountry === 'all' ? 'global' : ''} properties
          </Text>
        </View>
      </SafeAreaView>

      {/* ── Right controls ── */}
      <View style={styles.rightControls}>
        <TouchableOpacity style={styles.controlBtn} onPress={goToMyLocation} activeOpacity={0.85}>
          {locationLoading
            ? <ActivityIndicator size="small" color={Colors.primary} />
            : <Text style={styles.controlBtnIcon}>📍</Text>}
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.controlBtn}
          onPress={() => {
            const r = { ...region, latitudeDelta: region.latitudeDelta / 2, longitudeDelta: region.longitudeDelta / 2 };
            mapRef.current?.animateToRegion(r, 300);
          }}
          activeOpacity={0.85}>
          <Text style={styles.controlBtnIcon}>+</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.controlBtn}
          onPress={() => {
            const r = { ...region, latitudeDelta: Math.min(region.latitudeDelta * 2, 120), longitudeDelta: Math.min(region.longitudeDelta * 2, 120) };
            mapRef.current?.animateToRegion(r, 300);
          }}
          activeOpacity={0.85}>
          <Text style={styles.controlBtnIcon}>−</Text>
        </TouchableOpacity>
      </View>

      {/* ── Permission denied banner ── */}
      {permissionDenied && (
        <View style={styles.permissionBanner}>
          <Text style={styles.permissionText}>📍 Location access denied — showing world view</Text>
          <TouchableOpacity onPress={requestLocation}>
            <Text style={styles.permissionRetry}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── Bottom sheet ── */}
      <View style={styles.bottomSheet}>
        <View style={styles.sheetHandle} />

        {selectedProperty ? (
          <View style={styles.selectedCard}>
            <View style={styles.selectedCardHeader}>
              <Text style={styles.selectedCardTitle}>
                {selectedProperty.location.flag} {selectedProperty.location.city}
              </Text>
              <TouchableOpacity onPress={() => setSelectedId(null)}>
                <Text style={styles.selectedCardClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <PropertyCard item={selectedProperty} />
          </View>
        ) : (
          <>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {visibleProperties.length} Propert{visibleProperties.length === 1 ? 'y' : 'ies'}
                {selectedCountry !== 'all' && ` · ${availableCountries.find(c => c.code === selectedCountry)?.flag}`}
              </Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/search')}>
                <Text style={styles.sheetSeeAll}>See all →</Text>
              </TouchableOpacity>
            </View>

            {loading ? (
              <ActivityIndicator color={Colors.primary} style={{ marginVertical: 20 }} />
            ) : visibleProperties.length === 0 ? (
              <View style={styles.sheetEmpty}>
                <Text style={styles.sheetEmptyText}>No properties with map data in this region</Text>
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sheetScroll}>
                {visibleProperties.map(item => (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.sheetCardWrap}
                    onPress={() => {
                      setSelectedId(item.id);
                      mapRef.current?.animateToRegion({
                        latitude: item.latitude, longitude: item.longitude,
                        latitudeDelta: 0.04, longitudeDelta: 0.04,
                      }, 500);
                    }}
                    activeOpacity={0.9}>
                    <View style={styles.sheetMiniCard}>
                      <View style={styles.sheetMiniFlag}>
                        <Text style={styles.sheetMiniFlagText}>{item.location.flag}</Text>
                      </View>
                      <Text style={styles.sheetMiniPrice}>{item.price.displayPrice}</Text>
                      <Text style={styles.sheetMiniTitle} numberOfLines={1}>{item.title}</Text>
                      <Text style={styles.sheetMiniLocation} numberOfLines={1}>
                        📍 {item.location.city}
                      </Text>
                      <View style={styles.sheetMiniMeta}>
                        {item.beds > 0 && <Text style={styles.sheetMiniMetaText}>🛏 {item.beds}</Text>}
                        {item.baths > 0 && <Text style={styles.sheetMiniMetaText}>🚿 {item.baths}</Text>}
                        <Text style={styles.sheetMiniMetaText}>📐 {item.sqft}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </>
        )}
      </View>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1 },
  map:  { flex: 1 },

  // Marker
  marker: {
    backgroundColor: Colors.primary, borderRadius: Radius.full,
    paddingHorizontal: 10, paddingVertical: 6,
    elevation: 4, shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4,
  },
  markerActive:     { backgroundColor: Colors.primaryDark, transform: [{ scale: 1.12 }], elevation: 8 },
  markerText:       { color: '#fff', fontSize: 10, fontWeight: '800' },
  markerTextActive: { color: '#fff' },
  markerTail: {
    width: 0, height: 0, alignSelf: 'center',
    borderLeftWidth: 5, borderRightWidth: 5, borderTopWidth: 7,
    borderLeftColor: 'transparent', borderRightColor: 'transparent',
    borderTopColor: Colors.primary,
  },
  markerTailActive: { borderTopColor: Colors.primaryDark },

  // Top overlay
  topOverlay: { position: 'absolute', top: 0, left: 0, right: 0 },
  topBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: Spacing.md, paddingTop: Spacing.sm,
  },
  iconBtn: {
    backgroundColor: '#fff', borderRadius: Radius.md,
    width: 44, height: 44, alignItems: 'center', justifyContent: 'center',
    elevation: 4, shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.12, shadowRadius: 6,
  },
  iconBtnText: { fontSize: 18, color: Colors.text },
  searchPill: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#fff', borderRadius: Radius.full,
    paddingHorizontal: 16, paddingVertical: 11,
    elevation: 4, shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.12, shadowRadius: 6,
  },
  searchPillIcon: { fontSize: 16 },
  searchPillText: { fontSize: 14, color: Colors.textSub },

  // Country filter chips
  countryScroll: { paddingHorizontal: Spacing.md, paddingVertical: 8, gap: 8 },
  countryChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: Radius.full,
    paddingHorizontal: 12, paddingVertical: 6,
    elevation: 3, shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3,
    borderWidth: 1.5, borderColor: 'transparent',
  },
  countryChipActive:    { backgroundColor: Colors.primary, borderColor: Colors.primaryDark },
  countryChipFlag:      { fontSize: 14 },
  countryChipText:      { fontSize: 12, fontWeight: '600', color: Colors.text },
  countryChipTextActive:{ color: '#fff', fontWeight: '800' },

  // Count pill
  countPill: {
    alignSelf: 'center', marginTop: 4,
    backgroundColor: 'rgba(15,23,42,0.75)',
    borderRadius: Radius.full, paddingHorizontal: 14, paddingVertical: 6,
  },
  countPillText: { fontSize: 12, color: '#fff', fontWeight: '600' },

  // Right controls
  rightControls: { position: 'absolute', right: Spacing.md, bottom: 280, gap: 8 },
  controlBtn: {
    backgroundColor: '#fff', borderRadius: Radius.md,
    width: 42, height: 42, alignItems: 'center', justifyContent: 'center',
    elevation: 3, shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4,
  },
  controlBtnIcon: { fontSize: 18, color: Colors.text, fontWeight: '700' },

  // Permission banner
  permissionBanner: {
    position: 'absolute', bottom: 280, left: Spacing.md, right: Spacing.md,
    backgroundColor: Colors.warningLight, borderRadius: Radius.lg,
    padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10, elevation: 4,
  },
  permissionText:  { flex: 1, fontSize: 12, color: Colors.text },
  permissionRetry: { fontSize: 12, color: Colors.primary, fontWeight: '700' },

  // Bottom sheet
  bottomSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingTop: 12, paddingBottom: 24,
    elevation: 16, shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.1, shadowRadius: 16,
  },
  sheetHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: Colors.border, alignSelf: 'center', marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.md, marginBottom: 12,
  },
  sheetTitle:   { fontSize: 16, fontWeight: '700', color: Colors.text },
  sheetSeeAll:  { fontSize: 13, color: Colors.primary, fontWeight: '600' },
  sheetScroll:  { paddingHorizontal: Spacing.md, gap: 12 },
  sheetEmpty:   { alignItems: 'center', paddingVertical: 20 },
  sheetEmptyText: { fontSize: 13, color: Colors.textSub },

  // Mini card
  sheetCardWrap: {},
  sheetMiniCard: {
    backgroundColor: Colors.bg, borderRadius: Radius.lg,
    padding: 12, width: 200, gap: 3,
    borderWidth: 1, borderColor: Colors.border,
  },
  sheetMiniFlag:     { marginBottom: 4 },
  sheetMiniFlagText: { fontSize: 18 },
  sheetMiniPrice:    { fontSize: 15, fontWeight: '800', color: Colors.primary },
  sheetMiniTitle:    { fontSize: 13, fontWeight: '600', color: Colors.text },
  sheetMiniLocation: { fontSize: 11, color: Colors.textSub },
  sheetMiniMeta:     { flexDirection: 'row', gap: 8, marginTop: 4 },
  sheetMiniMetaText: { fontSize: 11, color: Colors.textSub },

  // Selected card
  selectedCard: { paddingHorizontal: Spacing.md },
  selectedCardHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 8,
  },
  selectedCardTitle: { fontSize: 14, fontWeight: '700', color: Colors.text },
  selectedCardClose: { fontSize: 18, color: Colors.textSub, padding: 4 },

  // Web fallback
  webContainer: { flex: 1, backgroundColor: Colors.bg },
  webHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.md, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  webTitle:        { fontSize: 18, fontWeight: '700', color: Colors.text },
  webMessage:      { alignItems: 'center', padding: Spacing.lg, gap: 6 },
  webMessageIcon:  { fontSize: 40 },
  webMessageTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  webMessageText:  { fontSize: 13, color: Colors.textSub, textAlign: 'center' },
  webList:         { flex: 1, padding: Spacing.md },
  webEmpty:        { alignItems: 'center', paddingTop: 40, gap: 10 },
  webEmptyIcon:    { fontSize: 40 },
  webEmptyText:    { fontSize: 14, color: Colors.textSub, textAlign: 'center' },
  webPropertyCard: {
    flexDirection: 'row', backgroundColor: '#fff', borderRadius: Radius.lg,
    padding: 12, marginBottom: 12, elevation: 2, shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2,
  },
  webPropertyImage:    { width: 80, height: 60, borderRadius: Radius.md },
  webPropertyInfo:     { flex: 1, marginLeft: 12, justifyContent: 'center' },
  webPropertyTitle:    { fontSize: 15, fontWeight: '600', color: Colors.text, marginBottom: 2 },
  webPropertyLocation: { fontSize: 12, color: Colors.textSub, marginBottom: 4 },
  webPropertyPrice:    { fontSize: 14, fontWeight: '700', color: Colors.primary },
});
