import { Colors, Radius, Shadow, Spacing } from '@/constants/colors';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
    Animated,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text, TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Role = 'Buyer' | 'Owner' | 'Agent';

const ROLES: {
  id: Role;
  emoji: string;
  title: string;
  tagline: string;
  desc: string;
  gradient: string[];
  accentColor: string;
  lightColor: string;
  perks: { icon: string; text: string }[];
  stat: { value: string; label: string };
}[] = [
  {
    id: 'Buyer',
    emoji: '🔍',
    title: 'Buyer',
    tagline: 'Find & Buy Properties',
    desc: 'Discover verified homes, apartments and plots across Pakistan.',
    gradient: ['#064E3B', '#065F46', '#10B981'],
    accentColor: '#10B981',
    lightColor: '#D1FAE5',
    perks: [
      { icon: '🏠', text: 'Browse 12K+ verified listings' },
      { icon: '❤️', text: 'Save & compare properties' },
      { icon: '🔔', text: 'Price drop alerts' },
      { icon: '💬', text: 'Direct agent messaging' },
    ],
    stat: { value: '12K+', label: 'Active Listings' },
  },
  {
    id: 'Owner',
    emoji: '🏠',
    title: 'Property Owner',
    tagline: 'Sell or Rent Your Property',
    desc: 'List your property and connect with thousands of serious buyers.',
    gradient: ['#3B0764', '#4C1D95', '#7C3AED'],
    accentColor: '#8B5CF6',
    lightColor: '#EDE9FE',
    perks: [
      { icon: '📢', text: 'Free property listing' },
      { icon: '👥', text: 'Reach 50K+ buyers' },
      { icon: '📊', text: 'Analytics dashboard' },
      { icon: '🤝', text: 'Manage all inquiries' },
    ],
    stat: { value: '50K+', label: 'Monthly Buyers' },
  },
  {
    id: 'Agent',
    emoji: '🤝',
    title: 'Real Estate Agent',
    tagline: 'Grow Your Business',
    desc: 'Get verified, list properties and manage clients professionally.',
    gradient: ['#1E3A5F', '#1E40AF', '#0A84FF'],
    accentColor: '#0A84FF',
    lightColor: '#E6F4FE',
    perks: [
      { icon: '🛡️', text: 'Verified agent badge' },
      { icon: '📌', text: 'Priority search placement' },
      { icon: '📋', text: 'Client CRM tools' },
      { icon: '💰', text: 'Commission tracking' },
    ],
    stat: { value: '3K+', label: 'Active Agents' },
  },
];

export default function RoleSelectScreen() {
  const [selected, setSelected] = useState<Role | null>(null);
  const scaleAnims = useRef(ROLES.map(() => new Animated.Value(1))).current;
  const checkAnims = useRef(ROLES.map(() => new Animated.Value(0))).current;
  const btnAnim = useRef(new Animated.Value(0)).current;

  const handleSelect = (role: Role, index: number) => {
    // Deselect previous
    if (selected) {
      const prevIdx = ROLES.findIndex((r) => r.id === selected);
      Animated.spring(checkAnims[prevIdx], { toValue: 0, tension: 200, friction: 10, useNativeDriver: true }).start();
    }

    setSelected(role);

    // Bounce animation
    Animated.sequence([
      Animated.timing(scaleAnims[index], { toValue: 0.95, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnims[index], { toValue: 1, tension: 300, friction: 10, useNativeDriver: true }),
    ]).start();

    // Check mark pop
    Animated.spring(checkAnims[index], { toValue: 1, tension: 200, friction: 8, useNativeDriver: true }).start();

    // Button slide up
    Animated.spring(btnAnim, { toValue: 1, tension: 100, friction: 12, useNativeDriver: true }).start();
  };

  const handleContinue = () => {
    if (!selected) return;
    router.push({ pathname: '/(auth)/signup', params: { role: selected } });
  };

  const btnTranslateY = btnAnim.interpolate({ inputRange: [0, 1], outputRange: [80, 0] });
  const btnOpacity = btnAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

  const selectedRole = ROLES.find((r) => r.id === selected);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Full-screen dark gradient background */}
      <LinearGradient colors={['#0F172A', '#1E293B']} style={StyleSheet.absoluteFillObject} />

      {/* Decorative blobs */}
      <View style={styles.blob1} />
      <View style={styles.blob2} />

      <SafeAreaView style={styles.safeArea}>

        {/* ── Header ── */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <View style={styles.progressWrap}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: '33%' }]} />
            </View>
            <Text style={styles.progressLabel}>Step 1 of 3</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/(auth)/login')} style={styles.skipBtn}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        </View>

        {/* ── Title ── */}
        <View style={styles.titleSection}>
          <View style={styles.titleBadge}>
            <Text style={styles.titleBadgeText}>👋 Welcome to PropDeal</Text>
          </View>
          <Text style={styles.title}>What brings you{'\n'}here today?</Text>
          <Text style={styles.subtitle}>
            Choose your role so we can personalize{'\n'}your experience perfectly
          </Text>
        </View>

        {/* ── Role Cards ── */}
        <ScrollView
          contentContainerStyle={styles.cardsContainer}
          showsVerticalScrollIndicator={false}>
          {ROLES.map((role, i) => {
            const isSelected = selected === role.id;
            return (
              <Animated.View
                key={role.id}
                style={[styles.cardWrap, { transform: [{ scale: scaleAnims[i] }] }]}>
                <TouchableOpacity
                  onPress={() => handleSelect(role.id, i)}
                  activeOpacity={0.92}
                  style={styles.cardTouchable}>

                  {/* Card background */}
                  <LinearGradient
                    colors={isSelected
                      ? role.gradient as [string, string, string]
                      : ['#1E293B', '#263548'] as [string, string]}
                    style={[
                      styles.card,
                      isSelected && styles.cardSelected,
                      { borderColor: isSelected ? role.accentColor : 'rgba(255,255,255,0.08)' },
                    ]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}>

                    {/* Decorative circle */}
                    <View style={[styles.cardCircle, { backgroundColor: isSelected ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)' }]} />

                    {/* Check badge */}
                    <Animated.View style={[
                      styles.checkBadge,
                      { backgroundColor: role.accentColor, transform: [{ scale: checkAnims[i] }] },
                    ]}>
                      <Text style={styles.checkIcon}>✓</Text>
                    </Animated.View>

                    {/* Card content */}
                    <View style={styles.cardContent}>
                      {/* Left: emoji + info */}
                      <View style={styles.cardLeft}>
                        <View style={[styles.emojiWrap, { backgroundColor: isSelected ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.06)' }]}>
                          <Text style={styles.emoji}>{role.emoji}</Text>
                        </View>
                        <View style={styles.cardInfo}>
                          <Text style={[styles.cardTitle, isSelected && styles.cardTitleSelected]}>
                            {role.title}
                          </Text>
                          <Text style={[styles.cardTagline, { color: isSelected ? role.accentColor : Colors.textSub }]}>
                            {role.tagline}
                          </Text>
                          <Text style={[styles.cardDesc, isSelected && styles.cardDescSelected]}>
                            {role.desc}
                          </Text>
                        </View>
                      </View>

                      {/* Stat pill */}
                      <View style={[styles.statPill, { backgroundColor: isSelected ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.05)' }]}>
                        <Text style={[styles.statValue, { color: isSelected ? '#fff' : Colors.textSub }]}>
                          {role.stat.value}
                        </Text>
                        <Text style={[styles.statLabel, { color: isSelected ? 'rgba(255,255,255,0.65)' : Colors.textLight }]}>
                          {role.stat.label}
                        </Text>
                      </View>
                    </View>

                    {/* Perks — only show when selected */}
                    {isSelected && (
                      <View style={styles.perksGrid}>
                        {role.perks.map((perk) => (
                          <View key={perk.text} style={styles.perkItem}>
                            <View style={styles.perkIconWrap}>
                              <Text style={styles.perkIcon}>{perk.icon}</Text>
                            </View>
                            <Text style={styles.perkText}>{perk.text}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>
            );
          })}

          <View style={{ height: 120 }} />
        </ScrollView>

        {/* ── Floating CTA ── */}
        <Animated.View style={[
          styles.ctaContainer,
          { transform: [{ translateY: btnTranslateY }], opacity: btnOpacity },
        ]}>
          <TouchableOpacity
            style={[
              styles.ctaBtn,
              { backgroundColor: selectedRole?.accentColor ?? Colors.primary },
              Shadow.primary,
            ]}
            onPress={handleContinue}
            activeOpacity={0.88}>
            <View style={styles.ctaBtnLeft}>
              <Text style={styles.ctaEmoji}>{selectedRole?.emoji ?? '→'}</Text>
              <View>
                <Text style={styles.ctaBtnLabel}>Continue as</Text>
                <Text style={styles.ctaBtnRole}>{selected}</Text>
              </View>
            </View>
            <View style={styles.ctaArrowWrap}>
              <Text style={styles.ctaArrow}>→</Text>
            </View>
          </TouchableOpacity>

          <Text style={styles.ctaNote}>You can change your role anytime in settings</Text>
        </Animated.View>

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  blob1: {
    position: 'absolute', width: 300, height: 300, borderRadius: 150,
    backgroundColor: 'rgba(10,132,255,0.06)', top: -80, right: -60,
  },
  blob2: {
    position: 'absolute', width: 250, height: 250, borderRadius: 125,
    backgroundColor: 'rgba(139,92,246,0.06)', bottom: 200, left: -80,
  },
  safeArea: { flex: 1 },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: Spacing.md, paddingTop: Spacing.sm, paddingBottom: Spacing.md,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  backIcon: { fontSize: 18, color: '#fff', fontWeight: '700' },
  progressWrap: { flex: 1, gap: 5 },
  progressTrack: {
    height: 3, backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 2, overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: 2 },
  progressLabel: { fontSize: 11, color: 'rgba(255,255,255,0.4)', fontWeight: '600' },
  skipBtn: { paddingHorizontal: 10, paddingVertical: 6 },
  skipText: { fontSize: 13, color: 'rgba(255,255,255,0.45)', fontWeight: '600' },

  // Title
  titleSection: { paddingHorizontal: Spacing.md, marginBottom: Spacing.lg },
  titleBadge: {
    backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: Radius.full,
    paddingHorizontal: 12, paddingVertical: 5, alignSelf: 'flex-start',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', marginBottom: 12,
  },
  titleBadgeText: { fontSize: 12, color: 'rgba(255,255,255,0.7)', fontWeight: '600' },
  title: {
    fontSize: 32, fontWeight: '900', color: '#fff',
    lineHeight: 40, marginBottom: 8, letterSpacing: -0.5,
  },
  subtitle: { fontSize: 14, color: 'rgba(255,255,255,0.5)', lineHeight: 22 },

  // Cards
  cardsContainer: { paddingHorizontal: Spacing.md, gap: 12 },
  cardWrap: {},
  cardTouchable: {},
  card: {
    borderRadius: Radius.xxl, borderWidth: 1.5,
    padding: Spacing.md, overflow: 'hidden', position: 'relative',
  },
  cardSelected: { ...Shadow.lg },
  cardCircle: {
    position: 'absolute', width: 180, height: 180, borderRadius: 90,
    top: -60, right: -40,
  },
  checkBadge: {
    position: 'absolute', top: 14, right: 14,
    width: 26, height: 26, borderRadius: 13,
    alignItems: 'center', justifyContent: 'center',
    ...Shadow.sm,
  },
  checkIcon: { color: '#fff', fontSize: 13, fontWeight: '900' },
  cardContent: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  cardLeft: { flex: 1, flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  emojiWrap: {
    width: 52, height: 52, borderRadius: Radius.lg,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  emoji: { fontSize: 26 },
  cardInfo: { flex: 1, gap: 3 },
  cardTitle: { fontSize: 17, fontWeight: '800', color: 'rgba(255,255,255,0.6)' },
  cardTitleSelected: { color: '#fff' },
  cardTagline: { fontSize: 12, fontWeight: '700' },
  cardDesc: { fontSize: 12, color: 'rgba(255,255,255,0.35)', lineHeight: 18, marginTop: 2 },
  cardDescSelected: { color: 'rgba(255,255,255,0.65)' },
  statPill: {
    borderRadius: Radius.lg, paddingHorizontal: 12, paddingVertical: 8,
    alignItems: 'center', minWidth: 70,
  },
  statValue: { fontSize: 16, fontWeight: '900' },
  statLabel: { fontSize: 9, fontWeight: '600', marginTop: 1, textAlign: 'center' },

  // Perks
  perksGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8,
    marginTop: Spacing.md, paddingTop: Spacing.md,
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)',
  },
  perkItem: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    width: '47%',
  },
  perkIconWrap: {
    width: 28, height: 28, borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
  perkIcon: { fontSize: 14 },
  perkText: { fontSize: 11, color: 'rgba(255,255,255,0.75)', fontWeight: '500', flex: 1 },

  // CTA
  ctaContainer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: Spacing.md, paddingBottom: 32, paddingTop: 12,
    backgroundColor: 'rgba(15,23,42,0.95)',
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)',
  },
  ctaBtn: {
    borderRadius: Radius.xl, paddingVertical: 14, paddingHorizontal: Spacing.md,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 10,
  },
  ctaBtnLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ctaEmoji: { fontSize: 26 },
  ctaBtnLabel: { fontSize: 11, color: 'rgba(255,255,255,0.65)', fontWeight: '500' },
  ctaBtnRole: { fontSize: 17, fontWeight: '900', color: '#fff' },
  ctaArrowWrap: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  ctaArrow: { color: '#fff', fontSize: 18, fontWeight: '800' },
  ctaNote: { textAlign: 'center', fontSize: 11, color: 'rgba(255,255,255,0.3)' },
});
