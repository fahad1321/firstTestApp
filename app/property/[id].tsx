import { TrustBadge } from '@/components/ui/trust-badge';
import { Colors, Radius, Shadow, Spacing } from '@/constants/colors';
import { PropertyStore } from '@/constants/property-store';
import type { GlobalProperty } from '@/constants/global/types';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions, FlatList,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const { width, height } = Dimensions.get('window');
const IMG_HEIGHT = height * 0.48;

// ─── Amenity icons derived from description keywords ──────────────────────────
const AMENITY_KEYWORDS: { keyword: string; icon: string; label: string }[] = [
  { keyword: 'pool',      icon: '🏊', label: 'Swimming Pool' },
  { keyword: 'gym',       icon: '🏋️', label: 'Gym'           },
  { keyword: 'security',  icon: '🔒', label: '24/7 Security'  },
  { keyword: 'garden',    icon: '🌿', label: 'Garden'         },
  { keyword: 'garage',    icon: '🚗', label: 'Garage'         },
  { keyword: 'solar',     icon: '☀️', label: 'Solar Panels'   },
  { keyword: 'ac',        icon: '🌡️', label: 'Central AC'     },
  { keyword: 'smart',     icon: '📡', label: 'Smart Home'     },
  { keyword: 'beach',     icon: '🏖️', label: 'Beach Access'   },
  { keyword: 'rooftop',   icon: '🏙️', label: 'Rooftop Terrace'},
  { keyword: 'concierge', icon: '🛎️', label: 'Concierge'      },
  { keyword: 'marble',    icon: '✨', label: 'Premium Finish'  },
  { keyword: 'terrace',   icon: '🌅', label: 'Terrace'        },
  { keyword: 'parking',   icon: '🅿️', label: 'Parking'        },
  { keyword: 'furnished', icon: '🛋️', label: 'Furnished'      },
];

function getAmenities(description: string) {
  const desc = description.toLowerCase();
  return AMENITY_KEYWORDS.filter(a => desc.includes(a.keyword)).slice(0, 8);
}

// ─── Loading skeleton ─────────────────────────────────────────────────────────
function LoadingSkeleton() {
  const anim = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.4, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <Animated.View style={[sk.wrap, { opacity: anim }]}>
      <View style={sk.img} />
      <View style={sk.body}>
        <View style={sk.titleLine} />
        <View style={sk.subLine} />
        <View style={sk.grid}>
          {[1,2,3,4,5,6].map(i => <View key={i} style={sk.cell} />)}
        </View>
      </View>
    </Animated.View>
  );
}
const sk = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: Colors.bg },
  img:  { height: IMG_HEIGHT, backgroundColor: Colors.borderLight },
  body: { padding: Spacing.md, gap: 12 },
  titleLine: { height: 24, borderRadius: 8, backgroundColor: Colors.borderLight, width: '70%' },
  subLine:   { height: 16, borderRadius: 6, backgroundColor: Colors.borderLight, width: '50%' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  cell: { width: '30%', height: 72, borderRadius: 12, backgroundColor: Colors.borderLight },
});

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function PropertyDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [property, setProperty] = useState<GlobalProperty | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [saved,     setSaved]     = useState(false);
  const [expanded,  setExpanded]  = useState(false);

  const scrollY   = useRef(new Animated.Value(0)).current;
  const heartAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!id) { setLoading(false); return; }
    PropertyStore.getById(id).then(p => {
      setProperty(p);
      setLoading(false);
    });
  }, [id]);

  const headerOpacity = scrollY.interpolate({
    inputRange: [IMG_HEIGHT - 80, IMG_HEIGHT - 40],
    outputRange: [0, 1], extrapolate: 'clamp',
  });
  const headerBg = scrollY.interpolate({
    inputRange: [IMG_HEIGHT - 80, IMG_HEIGHT - 40],
    outputRange: ['transparent', '#fff'], extrapolate: 'clamp',
  });

  const handleSave = () => {
    setSaved(s => !s);
    Animated.sequence([
      Animated.spring(heartAnim, { toValue: 1.5, tension: 200, friction: 5, useNativeDriver: true }),
      Animated.spring(heartAnim, { toValue: 1,   tension: 200, friction: 8, useNativeDriver: true }),
    ]).start();
  };

  // ── Loading ──
  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
        <LoadingSkeleton />
      </View>
    );
  }

  // ── Not found ──
  if (!property) {
    return (
      <View style={[styles.container, styles.notFound]}>
        <StatusBar barStyle="dark-content" />
        <Text style={styles.notFoundIcon}>🏚️</Text>
        <Text style={styles.notFoundTitle}>Property Not Found</Text>
        <Text style={styles.notFoundSub}>This listing may have been removed or is no longer available.</Text>
        <TouchableOpacity style={styles.notFoundBtn} onPress={() => router.back()}>
          <Text style={styles.notFoundBtnTxt}>← Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Derived values ──
  const images    = property.images?.length ? property.images : [property.image];
  const location  = `${property.location.area}, ${property.location.city}, ${property.location.countryName}`;
  const amenities = getAmenities(property.description ?? '');
  const priceUSD  = property.price.priceUSD
    ? `≈ $${property.price.priceUSD.toLocaleString()}`
    : '';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* ── Animated sticky header ── */}
      <Animated.View style={[styles.stickyHeader, { backgroundColor: headerBg as any }]}>
        <TouchableOpacity style={styles.stickyBack} onPress={() => router.back()}>
          <Text style={styles.stickyBackIcon}>←</Text>
        </TouchableOpacity>
        <Animated.Text style={[styles.stickyTitle, { opacity: headerOpacity }]} numberOfLines={1}>
          {property.title}
        </Animated.Text>
        <Animated.View style={{ transform: [{ scale: heartAnim }] }}>
          <TouchableOpacity style={styles.stickyAction} onPress={handleSave}>
            <Text style={{ fontSize: 20 }}>{saved ? '❤️' : '🤍'}</Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>

      <Animated.ScrollView
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}>

        {/* ── Image slider ── */}
        <View style={styles.sliderWrap}>
          <FlatList
            data={images}
            horizontal pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={e =>
              setActiveImg(Math.round(e.nativeEvent.contentOffset.x / width))
            }
            renderItem={({ item }) => (
              <Image source={{ uri: item }} style={styles.sliderImg} resizeMode="cover" />
            )}
            keyExtractor={(_, i) => String(i)}
          />
          <LinearGradient colors={['rgba(0,0,0,0.35)', 'transparent']} style={styles.sliderTopGrad} />
          <LinearGradient colors={['transparent', 'rgba(15,23,42,0.6)']} style={styles.sliderBottomGrad} />

          {/* Dots */}
          {images.length > 1 && (
            <View style={styles.dots}>
              {images.map((_, i) => (
                <View key={i} style={[styles.dot, i === activeImg && styles.dotActive]} />
              ))}
            </View>
          )}

          {/* Counter */}
          <View style={styles.imgCounter}>
            <Text style={styles.imgCounterText}>📷 {activeImg + 1} / {images.length}</Text>
          </View>

          {/* Price overlay */}
          <View style={styles.priceOverlay}>
            <Text style={styles.priceOverlayText}>{property.price.displayPrice}</Text>
            {!!priceUSD && <Text style={styles.priceOverlaySub}>{priceUSD}</Text>}
          </View>
        </View>

        {/* ── Content ── */}
        <View style={styles.content}>

          {/* Title + badge */}
          <View style={styles.titleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{property.title}</Text>
              <View style={styles.locationRow}>
                <Text style={styles.locationPin}>📍</Text>
                <Text style={styles.location}>{location}</Text>
              </View>
            </View>
            {property.isVerified && <TrustBadge level="trusted" size="md" />}
          </View>

          {/* Stats grid */}
          <View style={[styles.statsGrid, Shadow.sm]}>
            {[
              { icon: '🛏',  val: String(property.beds),  lbl: 'Bedrooms'  },
              { icon: '🚿',  val: String(property.baths), lbl: 'Bathrooms' },
              { icon: '📐',  val: property.sqft ? `${property.sqft.toLocaleString()}` : '—', lbl: 'Sq. Ft.' },
              { icon: '🏷️', val: property.category.charAt(0).toUpperCase() + property.category.slice(1), lbl: 'Type' },
              { icon: '🌍',  val: property.location.flag, lbl: property.location.countryCode },
              { icon: '⭐',  val: String(property.trustScore), lbl: 'Trust Score' },
            ].map((s, i, arr) => (
              <View
                key={s.lbl}
                style={[
                  styles.statCell,
                  i % 3 !== 2 && styles.statCellBorderR,
                  i < 3       && styles.statCellBorderB,
                ]}>
                <Text style={styles.statCellIcon}>{s.icon}</Text>
                <Text style={styles.statCellVal}>{s.val}</Text>
                <Text style={styles.statCellLbl}>{s.lbl}</Text>
              </View>
            ))}
          </View>

          {/* Description */}
          {!!property.description && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={styles.description} numberOfLines={expanded ? undefined : 3}>
                {property.description}
              </Text>
              <TouchableOpacity onPress={() => setExpanded(e => !e)} style={styles.readMoreBtn}>
                <Text style={styles.readMore}>{expanded ? 'Show less ↑' : 'Read more ↓'}</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Amenities — derived from description */}
          {amenities.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Amenities</Text>
              <View style={styles.amenitiesGrid}>
                {amenities.map(a => (
                  <View key={a.label} style={[styles.amenityItem, Shadow.xs]}>
                    <Text style={styles.amenityIcon}>{a.icon}</Text>
                    <Text style={styles.amenityLabel}>{a.label}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Location details */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Location</Text>
            <View style={[styles.locationCard, Shadow.sm]}>
              {[
                { icon: '🌍', label: 'Country',  value: `${property.location.flag} ${property.location.countryName}` },
                { icon: '🏙️', label: 'City',     value: property.location.city    },
                { icon: '📍', label: 'Area',     value: property.location.area    },
                { icon: '📮', label: 'Postcode', value: property.location.postalCode || '—' },
              ].map((row, i, arr) => (
                <View key={row.label} style={[styles.locationRow2, i < arr.length - 1 && styles.locationRowBorder]}>
                  <Text style={styles.locationRowIcon}>{row.icon}</Text>
                  <Text style={styles.locationRowLabel}>{row.label}</Text>
                  <Text style={styles.locationRowValue}>{row.value}</Text>
                </View>
              ))}
            </View>

            {/* Map preview — tappable */}
            <TouchableOpacity
              style={[styles.mapPreview, Shadow.sm]}
              onPress={() => router.push('/map')}
              activeOpacity={0.9}>
              <LinearGradient colors={['#E8F0E8', '#D4E8D4']} style={styles.mapPreviewBg}>
                {[...Array(6)].map((_, i) => (
                  <View key={`h${i}`} style={[styles.mapGridH, { top: `${i * 20}%` as any }]} />
                ))}
                {[...Array(5)].map((_, i) => (
                  <View key={`v${i}`} style={[styles.mapGridV, { left: `${i * 25}%` as any }]} />
                ))}
                <View style={styles.mapPin}>
                  <Text style={styles.mapPinText}>📍</Text>
                  <View style={styles.mapPinLabel}>
                    <Text style={styles.mapPinLabelText}>{property.price.displayPrice}</Text>
                  </View>
                </View>
                <View style={styles.mapOpenBtn}>
                  <Text style={styles.mapOpenBtnText}>Open Full Map →</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Listed by — owner ID as placeholder */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Listed By</Text>
            <View style={[styles.agentCard, Shadow.md]}>
              <View style={styles.agentAvatar}>
                <Text style={styles.agentAvatarTxt}>
                  {property.ownerId.slice(-2).toUpperCase()}
                </Text>
              </View>
              <View style={styles.agentInfo}>
                <Text style={styles.agentName}>Property Owner</Text>
                <Text style={styles.agentRole}>Verified Seller · {property.location.city}</Text>
                <View style={styles.agentStats}>
                  <Text style={styles.agentStat}>⭐ Trust Score: {property.trustScore}</Text>
                </View>
              </View>
              <View style={styles.agentActions}>
                <TouchableOpacity
                  style={styles.agentMsgBtn}
                  onPress={() => router.push(`/chat/${property.ownerId}` as any)}>
                  <Text style={{ fontSize: 18 }}>💬</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.agentCallBtn}>
                  <Text style={{ fontSize: 18 }}>📞</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={{ height: 120 }} />
        </View>
      </Animated.ScrollView>

      {/* ── Sticky footer CTA ── */}
      <View style={[styles.footer, Shadow.xl]}>
        <View style={styles.footerPrice}>
          <Text style={styles.footerPriceLabel}>Price</Text>
          <Text style={styles.footerPriceVal}>{property.price.displayPrice}</Text>
        </View>
        <View style={styles.footerActions}>
          <TouchableOpacity
            style={styles.footerSecBtn}
            onPress={() => router.push(`/chat/${property.ownerId}` as any)}>
            <Text style={{ fontSize: 20 }}>💬</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.footerSecBtn}>
            <Text style={{ fontSize: 20 }}>📞</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.footerPrimaryBtn, Shadow.primary]}>
            <Text style={styles.footerPrimaryBtnText}>Schedule Viewing</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: {},

  // Not found
  notFound: { alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  notFoundIcon:  { fontSize: 56, marginBottom: 12 },
  notFoundTitle: { fontSize: 20, fontWeight: '800', color: Colors.text, marginBottom: 8 },
  notFoundSub:   { fontSize: 14, color: Colors.textSub, textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  notFoundBtn:   { backgroundColor: Colors.primary, borderRadius: Radius.lg, paddingVertical: 12, paddingHorizontal: 24 },
  notFoundBtnTxt:{ color: '#fff', fontSize: 14, fontWeight: '700' },

  // Sticky header
  stickyHeader: {
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100,
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingTop: 44, paddingHorizontal: Spacing.md, paddingBottom: 10,
  },
  stickyBack: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center',
    ...Shadow.sm,
  },
  stickyBackIcon: { fontSize: 18, fontWeight: '700', color: Colors.text },
  stickyTitle:    { flex: 1, fontSize: 15, fontWeight: '700', color: Colors.text },
  stickyAction: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center',
    ...Shadow.sm,
  },

  // Image slider
  sliderWrap:       { height: IMG_HEIGHT, position: 'relative' },
  sliderImg:        { width, height: IMG_HEIGHT },
  sliderTopGrad:    { position: 'absolute', top: 0, left: 0, right: 0, height: 120 },
  sliderBottomGrad: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 160 },
  dots:             { position: 'absolute', bottom: 60, alignSelf: 'center', flexDirection: 'row', gap: 5 },
  dot:              { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotActive:        { width: 20, backgroundColor: '#fff' },
  imgCounter: {
    position: 'absolute', bottom: 56, right: 16,
    backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: Radius.full,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  imgCounterText:   { color: '#fff', fontSize: 11, fontWeight: '600' },
  priceOverlay:     { position: 'absolute', bottom: 16, left: 16 },
  priceOverlayText: { fontSize: 28, fontWeight: '900', color: '#fff' },
  priceOverlaySub:  { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 1 },

  // Content
  content:  { padding: Spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: Spacing.md },
  title:    { fontSize: 20, fontWeight: '800', color: Colors.text, marginBottom: 4 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  locationPin: { fontSize: 13 },
  location:    { fontSize: 13, color: Colors.textSub, flex: 1 },

  // Stats grid
  statsGrid: {
    backgroundColor: '#fff', borderRadius: Radius.xl,
    flexDirection: 'row', flexWrap: 'wrap', marginBottom: Spacing.lg, overflow: 'hidden',
  },
  statCell:        { width: '33.33%', alignItems: 'center', paddingVertical: 14, gap: 3 },
  statCellBorderR: { borderRightWidth: 1, borderRightColor: Colors.borderLight },
  statCellBorderB: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  statCellIcon:    { fontSize: 20 },
  statCellVal:     { fontSize: 15, fontWeight: '800', color: Colors.text },
  statCellLbl:     { fontSize: 10, color: Colors.textSub },

  // Section
  section:      { marginBottom: Spacing.lg },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: Colors.text, marginBottom: 12 },
  description:  { fontSize: 14, color: Colors.textSub, lineHeight: 23 },
  readMoreBtn:  { marginTop: 8 },
  readMore:     { color: Colors.primary, fontSize: 13, fontWeight: '700' },

  // Amenities
  amenitiesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  amenityItem: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    backgroundColor: '#fff', borderRadius: Radius.lg,
    paddingHorizontal: 12, paddingVertical: 9,
  },
  amenityIcon:  { fontSize: 18 },
  amenityLabel: { fontSize: 13, color: Colors.text, fontWeight: '500' },

  // Location card
  locationCard:      { backgroundColor: '#fff', borderRadius: Radius.xl, overflow: 'hidden', marginBottom: 12 },
  locationRow2:      { flexDirection: 'row', alignItems: 'center', padding: Spacing.md, gap: 10 },
  locationRowBorder: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  locationRowIcon:   { fontSize: 18, width: 28 },
  locationRowLabel:  { fontSize: 13, color: Colors.textSub, width: 72 },
  locationRowValue:  { flex: 1, fontSize: 13, fontWeight: '600', color: Colors.text },

  // Map preview
  mapPreview:   { borderRadius: Radius.xl, overflow: 'hidden', height: 160 },
  mapPreviewBg: { flex: 1, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  mapGridH:     { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: '#C8D8C8' },
  mapGridV:     { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: '#C8D8C8' },
  mapPin:       { alignItems: 'center' },
  mapPinText:   { fontSize: 32 },
  mapPinLabel:  { backgroundColor: Colors.primary, borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 4, marginTop: 4 },
  mapPinLabelText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  mapOpenBtn: {
    position: 'absolute', bottom: 12, right: 12,
    backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: Radius.full,
    paddingHorizontal: 12, paddingVertical: 6, ...Shadow.sm,
  },
  mapOpenBtnText: { fontSize: 12, color: Colors.primary, fontWeight: '700' },

  // Agent card
  agentCard: {
    backgroundColor: '#fff', borderRadius: Radius.xl,
    padding: Spacing.md, flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  agentAvatar: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: Colors.primary + '30',
  },
  agentAvatarTxt: { fontSize: 16, fontWeight: '900', color: Colors.primary },
  agentInfo:      { flex: 1, gap: 3 },
  agentNameRow:   { flexDirection: 'row', alignItems: 'center', gap: 6 },
  agentName:      { fontSize: 15, fontWeight: '800', color: Colors.text },
  agentRole:      { fontSize: 12, color: Colors.textSub },
  agentStats:     { flexDirection: 'row', alignItems: 'center', gap: 5 },
  agentStat:      { fontSize: 12, color: Colors.textSub },
  agentActions:   { flexDirection: 'row', gap: 8 },
  agentMsgBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center',
  },
  agentCallBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: Colors.secondaryLight, alignItems: 'center', justifyContent: 'center',
  },

  // Footer
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#fff', paddingHorizontal: Spacing.md,
    paddingTop: 12, paddingBottom: 28,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  footerPrice:      { flex: 1 },
  footerPriceLabel: { fontSize: 11, color: Colors.textSub },
  footerPriceVal:   { fontSize: 17, fontWeight: '900', color: Colors.primary },
  footerActions:    { flexDirection: 'row', gap: 8, alignItems: 'center' },
  footerSecBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: Colors.borderLight, alignItems: 'center', justifyContent: 'center',
  },
  footerPrimaryBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.lg,
    paddingVertical: 12, paddingHorizontal: 18,
  },
  footerPrimaryBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
