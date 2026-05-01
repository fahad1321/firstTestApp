import { memo, useCallback, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { Colors, Radius, Shadow, Spacing, useTheme } from '@/constants/colors';

type IconName = keyof typeof Ionicons.glyphMap;

type LocationValue = string | {
  city?: string;
  countryName?: string;
  area?: string;
  flag?: string;
};

type PriceValue = string | {
  displayPrice?: string;
  priceNote?: string;
};

export type Property = {
  id: string;
  title: string;
  location: LocationValue;
  price: PriceValue;
  priceNote?: string;
  beds: number;
  baths: number;
  sqft: number;
  image: string;
  badge?: 'verified' | 'urgent' | 'new' | 'hot' | 'rent' | 'sale' | 'reduced';
  agent?: string;
  agentAvatar?: string;
  isFeatured?: boolean;
};

const BADGE_CONFIG: Record<NonNullable<Property['badge']>, { label: string; icon: IconName; bg: string }> = {
  verified: { label: 'Verified', icon: 'shield-checkmark-outline', bg: Colors.secondary },
  urgent: { label: 'Urgent', icon: 'flash-outline', bg: Colors.danger },
  new: { label: 'New', icon: 'sparkles-outline', bg: Colors.primary },
  hot: { label: 'Hot Deal', icon: 'flame-outline', bg: Colors.gold },
  rent: { label: 'For Rent', icon: 'key-outline', bg: Colors.accent },
  sale: { label: 'For Sale', icon: 'pricetag-outline', bg: Colors.primary },
  reduced: { label: 'Price Drop', icon: 'trending-down-outline', bg: Colors.danger },
};

function getDisplayPrice(price: Property['price']): string {
  if (typeof price === 'string') return price;
  return price?.displayPrice ?? '';
}

function getPriceNote(price: Property['price'], fallback?: string): string | undefined {
  if (typeof price === 'string') return fallback;
  return price?.priceNote ?? fallback;
}

function getDisplayLocation(location: Property['location']): string {
  if (typeof location === 'string') return location;
  const parts = [location.area, location.city, location.countryName].filter(Boolean);
  return parts.join(', ');
}

function formatSqft(value: number): string {
  return value >= 1000 ? `${Math.round(value / 100) / 10}k sqft` : `${value} sqft`;
}

function SaveButton({
  saved,
  onPress,
  large = false,
}: {
  saved: boolean;
  onPress: () => void;
  large?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.saveBtn, large && styles.saveBtnLarge]}
      onPress={onPress}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      accessibilityRole="button"
      accessibilityLabel={saved ? 'Remove from saved listings' : 'Save listing'}
      accessibilityState={{ selected: saved }}>
      <Ionicons name={saved ? 'heart' : 'heart-outline'} size={large ? 22 : 19} color={saved ? Colors.danger : Colors.text} />
    </TouchableOpacity>
  );
}

function Badge({ badge, compact = false }: { badge?: Property['badge']; compact?: boolean }) {
  if (!badge) return null;
  const cfg = BADGE_CONFIG[badge];
  return (
    <View style={[compact ? styles.badgeCompact : styles.badge, { backgroundColor: cfg.bg }]}>
      <Ionicons name={cfg.icon} size={compact ? 10 : 12} color="#fff" />
      <Text style={compact ? styles.badgeTextCompact : styles.badgeText}>{cfg.label}</Text>
    </View>
  );
}

function MetaChip({ icon, label, dark = false }: { icon: IconName; label: string; dark?: boolean }) {
  return (
    <View style={dark ? styles.metaChipDark : styles.metaChip}>
      <Ionicons name={icon} size={13} color={dark ? 'rgba(255,255,255,0.88)' : Colors.textSub} />
      <Text style={dark ? styles.metaChipTextDark : styles.metaChipText}>{label}</Text>
    </View>
  );
}

export const PropertyCard = memo(function PropertyCard({ item }: { item: Property }) {
  const theme = useTheme();
  const [saved, setSaved] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const heartAnim = useRef(new Animated.Value(1)).current;
  const pendingRoute = useRef<string | null>(null);
  const note = getPriceNote(item.price, item.priceNote);

  const handlePress = useCallback(() => {
    pendingRoute.current = `/property/${item.id}`;
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.98, duration: 90, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 220, friction: 10, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (finished && pendingRoute.current) {
        const route = pendingRoute.current;
        pendingRoute.current = null;
        router.push(route as any);
      }
    });
  }, [item.id, scaleAnim]);

  const handleSave = useCallback(() => {
    setSaved(value => !value);
    Animated.sequence([
      Animated.spring(heartAnim, { toValue: 1.3, tension: 200, friction: 5, useNativeDriver: true }),
      Animated.spring(heartAnim, { toValue: 1, tension: 200, friction: 8, useNativeDriver: true }),
    ]).start();
  }, [heartAnim]);

  return (
    <Animated.View style={[styles.card, { backgroundColor: theme.bgCard, borderColor: theme.border }, Shadow.md, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        activeOpacity={0.92}
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}, ${getDisplayPrice(item.price)}, ${getDisplayLocation(item.location)}`}>
        <View style={styles.imageContainer}>
          <Image source={{ uri: item.image }} style={styles.image} contentFit="cover" transition={160} />
          <LinearGradient colors={['transparent', 'rgba(10,15,30,0.84)']} style={StyleSheet.absoluteFill} />

          <View style={styles.imageTop}>
            <Badge badge={item.badge} />
            <Animated.View style={{ transform: [{ scale: heartAnim }] }}>
              <SaveButton saved={saved} onPress={handleSave} />
            </Animated.View>
          </View>

          <View style={styles.imageBottom}>
            <Text style={styles.overlayPrice} numberOfLines={1}>{getDisplayPrice(item.price)}</Text>
            {note ? <View style={styles.priceNotePill}><Text style={styles.priceNoteText}>{note}</Text></View> : null}
          </View>
        </View>

        <View style={styles.body}>
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>{item.title}</Text>
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={14} color={theme.textSub} />
            <Text style={[styles.location, { color: theme.textSub }]} numberOfLines={1}>{getDisplayLocation(item.location)}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
          <View style={styles.metaRow}>
            {item.beds > 0 ? <MetaChip icon="bed-outline" label={`${item.beds} Beds`} dark={theme.isDark} /> : null}
            {item.baths > 0 ? <MetaChip icon="water-outline" label={`${item.baths} Baths`} dark={theme.isDark} /> : null}
            <MetaChip icon="resize-outline" label={formatSqft(item.sqft)} dark={theme.isDark} />
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

export const PropertyCardHorizontal = memo(function PropertyCardHorizontal({ item }: { item: Property }) {
  const theme = useTheme();
  const [saved, setSaved] = useState(false);

  const handlePress = useCallback(() => router.push(`/property/${item.id}` as any), [item.id]);
  const handleSave = useCallback(() => setSaved(value => !value), []);

  return (
    <TouchableOpacity
      style={[styles.hCard, { backgroundColor: theme.bgCard, borderColor: theme.border }, Shadow.sm]}
      activeOpacity={0.88}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${getDisplayPrice(item.price)}`}>
      <View style={styles.hImageWrap}>
        <Image source={{ uri: item.image }} style={styles.hImage} contentFit="cover" transition={140} />
        <Badge badge={item.badge} compact />
      </View>
      <View style={styles.hBody}>
        <Text style={styles.hPrice} numberOfLines={1}>{getDisplayPrice(item.price)}</Text>
        <Text style={[styles.hTitle, { color: theme.text }]} numberOfLines={1}>{item.title}</Text>
        <View style={styles.hLocationRow}>
          <Ionicons name="location-outline" size={12} color={theme.textSub} />
          <Text style={[styles.hLocation, { color: theme.textSub }]} numberOfLines={1}>{getDisplayLocation(item.location)}</Text>
        </View>
        <View style={styles.hMeta}>
          {item.beds > 0 ? <Text style={[styles.hMetaText, { color: theme.textSub }]}>{item.beds} bd</Text> : null}
          {item.baths > 0 ? <Text style={[styles.hMetaText, { color: theme.textSub }]}>{item.baths} ba</Text> : null}
          <Text style={[styles.hMetaText, { color: theme.textSub }]}>{formatSqft(item.sqft)}</Text>
        </View>
      </View>
      <SaveButton saved={saved} onPress={handleSave} />
    </TouchableOpacity>
  );
});

export const PropertyCardFeatured = memo(function PropertyCardFeatured({ item }: { item: Property }) {
  const [saved, setSaved] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const heartAnim = useRef(new Animated.Value(1)).current;
  const pendingRoute = useRef<string | null>(null);
  const note = getPriceNote(item.price, item.priceNote);

  const handlePress = useCallback(() => {
    pendingRoute.current = `/property/${item.id}`;
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.985, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 220, friction: 10, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (finished && pendingRoute.current) {
        const route = pendingRoute.current;
        pendingRoute.current = null;
        router.push(route as any);
      }
    });
  }, [item.id, scaleAnim]);

  const handleSave = useCallback(() => {
    setSaved(value => !value);
    Animated.sequence([
      Animated.spring(heartAnim, { toValue: 1.3, tension: 200, friction: 5, useNativeDriver: true }),
      Animated.spring(heartAnim, { toValue: 1, tension: 200, friction: 8, useNativeDriver: true }),
    ]).start();
  }, [heartAnim]);

  return (
    <Animated.View style={[styles.featCard, Shadow.xl, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        activeOpacity={0.94}
        onPress={handlePress}
        style={{ flex: 1 }}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}, featured listing, ${getDisplayPrice(item.price)}`}>
        <Image source={{ uri: item.image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={180} />
        <LinearGradient
          colors={['rgba(10,15,30,0.18)', 'transparent', 'rgba(10,15,30,0.94)']}
          locations={[0, 0.34, 1]}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.featTop}>
          <Badge badge={item.badge} />
          <Animated.View style={{ transform: [{ scale: heartAnim }] }}>
            <SaveButton saved={saved} onPress={handleSave} large />
          </Animated.View>
        </View>

        <View style={styles.featBottom}>
          <View style={styles.featPriceRow}>
            <Text style={styles.featPrice} numberOfLines={1}>{getDisplayPrice(item.price)}</Text>
            {note ? <View style={styles.featPriceNotePill}><Text style={styles.featPriceNoteText}>{note}</Text></View> : null}
          </View>
          <Text style={styles.featTitle} numberOfLines={1}>{item.title}</Text>
          <View style={styles.featLocationRow}>
            <Ionicons name="location-outline" size={14} color="rgba(255,255,255,0.84)" />
            <Text style={styles.featLocation} numberOfLines={1}>{getDisplayLocation(item.location)}</Text>
          </View>
          <View style={styles.featMetaRow}>
            {item.beds > 0 ? <MetaChip icon="bed-outline" label={`${item.beds} Beds`} dark /> : null}
            {item.baths > 0 ? <MetaChip icon="water-outline" label={`${item.baths} Baths`} dark /> : null}
            <MetaChip icon="resize-outline" label={formatSqft(item.sqft)} dark />
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    overflow: 'hidden',
    marginBottom: Spacing.md,
    borderWidth: 1,
  },
  imageContainer: { position: 'relative', height: 218 },
  image: { width: '100%', height: '100%' },
  imageTop: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  badgeText: { fontSize: 11, fontWeight: '800', color: '#fff' },
  badgeCompact: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  badgeTextCompact: { fontSize: 9, fontWeight: '800', color: '#fff' },
  saveBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 4,
  },
  saveBtnLarge: {
    width: 42,
    height: 42,
    borderRadius: 21,
  },
  imageBottom: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  overlayPrice: { fontSize: 24, fontWeight: '900', color: '#fff', flexShrink: 1 },
  priceNotePill: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: Radius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  priceNoteText: { fontSize: 11, color: 'rgba(255,255,255,0.92)', fontWeight: '700' },
  body: { padding: 16 },
  title: { fontSize: 16, fontWeight: '800', marginBottom: 6 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  location: { fontSize: 13, flex: 1 },
  divider: { height: 1, marginVertical: 12 },
  metaRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.borderLight,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  metaChipText: { fontSize: 12, color: Colors.textSub, fontWeight: '700' },
  metaChipDark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  metaChipTextDark: { fontSize: 12, color: 'rgba(255,255,255,0.9)', fontWeight: '700' },

  hCard: {
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: Spacing.sm,
    width: 290,
    marginRight: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  hImageWrap: { position: 'relative', width: 108 },
  hImage: { width: 108, height: 120 },
  hBody: { flex: 1, padding: 12, gap: 4, minWidth: 0 },
  hPrice: { fontSize: 16, fontWeight: '900', color: Colors.primary },
  hTitle: { fontSize: 13, fontWeight: '800' },
  hLocationRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  hLocation: { fontSize: 11, flex: 1 },
  hMeta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 3 },
  hMetaText: { fontSize: 11, fontWeight: '700' },

  featCard: {
    borderRadius: Radius.xl,
    overflow: 'hidden',
    height: 336,
    marginBottom: Spacing.md,
    position: 'relative',
  },
  featTop: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  featBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    zIndex: 2,
  },
  featPriceRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 5 },
  featPrice: { fontSize: 30, fontWeight: '900', color: '#fff', flexShrink: 1 },
  featPriceNotePill: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  featPriceNoteText: { fontSize: 12, color: 'rgba(255,255,255,0.92)', fontWeight: '700' },
  featTitle: { fontSize: 18, fontWeight: '900', color: '#fff', marginBottom: 6 },
  featLocationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 14 },
  featLocation: { fontSize: 13, color: 'rgba(255,255,255,0.84)', flex: 1 },
  featMetaRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
});
