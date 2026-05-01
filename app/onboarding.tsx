import { Colors, Radius, Shadow, Spacing } from '@/constants/colors';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Animated, Dimensions, FlatList,
  SafeAreaView, StatusBar, StyleSheet,
  Text, TouchableOpacity, View,
} from 'react-native';

const { width, height } = Dimensions.get('window');

type FloatingCardData = {
  top?: string;
  left?: string;
  right?: string;
  price: string;
  label: string;
  emoji: string;
};

type SlideData = {
  id: string;
  gradient: [string, string, string];
  accentColor: string;
  accentGrad: [string, string];
  emoji: string;
  title: string;
  subtitle: string;
  floatingCards: FloatingCardData[];
  stats: { value: string; label: string }[];
  pills: { icon: string; label: string; color: string; bg: string }[];
};

// ─── Slide data — every stat, card and pill is per-slide ─────────────────────
const SLIDES: SlideData[] = [
  {
    id: '1',
    gradient: ['#0A0F1E', '#0F2D50', '#0A4A8F'] as [string, string, string],
    accentColor: Colors.primary,
    accentGrad:  ['#1D4ED8', '#0A84FF'] as [string, string],
    emoji: '🏠',
    title: 'Discover Your\nDream Property',
    subtitle: 'Browse 50,000+ verified listings across 50+ countries. Houses, apartments, plots and commercial spaces.',
    floatingCards: [
      { top: '12%', left: '6%',  price: 'PKR 3.5 Cr',  label: 'DHA Villa',    emoji: '🏡' },
      { top: '28%', right: '5%', price: 'AED 1.2M',    label: 'Dubai Apt',    emoji: '🏢' },
      { top: '48%', left: '8%',  price: '$450K',        label: 'NY Condo',     emoji: '🏙️' },
    ],
    stats: [
      { value: '50K+', label: 'Listings'  },
      { value: '50+',  label: 'Countries' },
      { value: '4.9★', label: 'Rating'    },
    ],
    pills: [
      { icon: '✓',   label: 'Verified listings',   color: Colors.secondary, bg: 'rgba(16,185,129,0.18)' },
      { icon: '📸',  label: 'Real photos',          color: Colors.primary,   bg: 'rgba(10,132,255,0.18)' },
      { icon: '🚫',  label: 'No fake listings',     color: '#F59E0B',        bg: 'rgba(245,158,11,0.18)' },
    ],
  },
  {
    id: '2',
    gradient: ['#0A0F1E', '#0A2218', '#064E3B'] as [string, string, string],
    accentColor: Colors.secondary,
    accentGrad:  ['#059669', '#10B981'] as [string, string],
    emoji: '🛡️',
    title: 'Trusted &\nVerified Agents',
    subtitle: 'Connect with 8,000+ CNIC-verified agents worldwide. Every agent is background-checked and rated by real buyers.',
    floatingCards: [
      { top: '12%', left: '6%',  price: '⭐ 4.9',      label: 'Sara Mitchell', emoji: '👩' },
      { top: '30%', right: '5%', price: '127 Deals',   label: 'Top Agent',     emoji: '🤝' },
      { top: '50%', left: '8%',  price: 'Verified ✓',  label: 'CNIC Checked',  emoji: '🛡️' },
    ],
    stats: [
      { value: '8K+',  label: 'Agents'   },
      { value: '30K+', label: 'Verified' },
      { value: '99%',  label: 'Trust'    },
    ],
    pills: [
      { icon: '🛡️', label: 'CNIC verified',      color: Colors.secondary, bg: 'rgba(16,185,129,0.18)' },
      { icon: '⭐',  label: 'Rating & reviews',   color: '#F59E0B',        bg: 'rgba(245,158,11,0.18)' },
      { icon: '🔒',  label: 'Fraud protection',   color: Colors.primary,   bg: 'rgba(10,132,255,0.18)' },
    ],
  },
  {
    id: '3',
    gradient: ['#0A0F1E', '#1A0A2E', '#3B0764'] as [string, string, string],
    accentColor: Colors.accent,
    accentGrad:  ['#7C3AED', '#8B5CF6'] as [string, string],
    emoji: '⚡',
    title: 'Close Deals\nFaster Than Ever',
    subtitle: 'Chat directly with agents, schedule viewings, and close deals — all from one app. No middlemen, no delays.',
    floatingCards: [
      { top: '12%', left: '6%',  price: '< 1 hr',      label: 'Response time', emoji: '⚡' },
      { top: '30%', right: '5%', price: '💬 Live',      label: 'Instant chat',  emoji: '💬' },
      { top: '50%', left: '8%',  price: '🤝 Closed',   label: 'Deal done',     emoji: '✅' },
    ],
    stats: [
      { value: '8K+', label: 'Deals'    },
      { value: '1hr', label: 'Response' },
      { value: '100%', label: 'Secure'  },
    ],
    pills: [
      { icon: '💬', label: 'Instant messaging',  color: Colors.accent,    bg: 'rgba(139,92,246,0.18)' },
      { icon: '📅', label: 'Schedule viewings',  color: Colors.primary,   bg: 'rgba(10,132,255,0.18)' },
      { icon: '🔐', label: 'Secure transactions', color: Colors.secondary, bg: 'rgba(16,185,129,0.18)' },
    ],
  },
];

// ─── Floating property card ───────────────────────────────────────────────────
function FloatingCard({
  card, anim,
}: {
  card: FloatingCardData;
  anim: { opacity: Animated.Value; y: Animated.Value };
}) {
  return (
    <Animated.View
      style={[
        fc.wrap,
        {
          top:   card.top   as any,
          left:  card.left  as any,
          right: card.right as any,
          opacity: anim.opacity,
          transform: [{ translateY: anim.y }],
        },
      ]}>
      <Text style={fc.emoji}>{card.emoji}</Text>
      <View>
        <Text style={fc.price}>{card.price}</Text>
        <Text style={fc.label}>{card.label}</Text>
      </View>
    </Animated.View>
  );
}
const fc = StyleSheet.create({
  wrap: {
    position: 'absolute',
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(255,255,255,0.11)',
    borderRadius: Radius.lg, paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    ...Shadow.lg,
  },
  emoji: { fontSize: 20 },
  price: { fontSize: 13, fontWeight: '800', color: '#fff' },
  label: { fontSize: 10, color: 'rgba(255,255,255,0.6)' },
});

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function OnboardingScreen() {
  const [idx, setIdx] = useState(0);
  const flatRef = useRef<FlatList<SlideData>>(null);

  // Per-slide card animations — 3 slides × 3 cards
  const cardAnims = useRef(
    SLIDES.map(() =>
      [0, 1, 2].map(() => ({
        opacity: new Animated.Value(0),
        y:       new Animated.Value(24),
      }))
    )
  ).current;

  // Content panel animations
  const contentFade  = useRef(new Animated.Value(0)).current;
  const contentY     = useRef(new Animated.Value(30)).current;
  const pillsAnim    = useRef(new Animated.Value(0)).current;
  const ctaAnim      = useRef(new Animated.Value(0)).current;
  const statsAnim    = useRef(new Animated.Value(0)).current;

  // Run entrance animation for a given slide index
  const animateSlide = (slideIdx: number) => {
    // Reset
    contentFade.setValue(0);
    contentY.setValue(30);
    pillsAnim.setValue(0);
    ctaAnim.setValue(0);
    statsAnim.setValue(0);
    cardAnims[slideIdx].forEach(a => { a.opacity.setValue(0); a.y.setValue(24); });

    Animated.sequence([
      // 1. Content panel slides up
      Animated.parallel([
        Animated.timing(contentFade, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.spring(contentY,    { toValue: 0, tension: 80, friction: 12, useNativeDriver: true }),
      ]),
      // 2. Floating cards stagger in
      Animated.stagger(120, cardAnims[slideIdx].map(a =>
        Animated.parallel([
          Animated.timing(a.opacity, { toValue: 1, duration: 350, useNativeDriver: true }),
          Animated.spring(a.y,       { toValue: 0, tension: 100, friction: 12, useNativeDriver: true }),
        ])
      )),
      // 3. Stats + pills + CTA
      Animated.parallel([
        Animated.timing(statsAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(pillsAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(ctaAnim,   { toValue: 1, duration: 300, useNativeDriver: true }),
      ]),
    ]).start();
  };

  // Run on mount for slide 0
  useEffect(() => { animateSlide(0); }, []);

  const goNext = () => {
    if (idx < SLIDES.length - 1) {
      const next = idx + 1;
      flatRef.current?.scrollToIndex({ index: next, animated: true });
      setIdx(next);
      animateSlide(next);
    } else {
      router.replace('/(auth)/role-select');
    }
  };

  const skip = () => router.replace('/(auth)/role-select');

  const slide = SLIDES[idx];

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* ── Full-screen gradient background (changes per slide) ── */}
      <FlatList
        ref={flatRef}
        data={SLIDES}
        horizontal pagingEnabled
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        keyExtractor={item => item.id}
        renderItem={({ item, index }: { item: SlideData; index: number }) => (
          <LinearGradient colors={item.gradient} style={s.slide}>
            {/* Decorative circles */}
            <View style={s.circle1} />
            <View style={s.circle2} />
            <View style={s.circle3} />

            {/* Floating property cards */}
            {item.floatingCards.map((card, ci) => (
              <FloatingCard
                key={ci}
                card={card}
                anim={cardAnims[index][ci]}
              />
            ))}
          </LinearGradient>
        )}
      />

      {/* ── Overlay UI ── */}
      <SafeAreaView style={s.overlay}>

        {/* Top bar — progress pills + skip */}
        <View style={s.topBar}>
          <View style={s.pills}>
            {SLIDES.map((_, i) => (
              <View
                key={i}
                style={[
                  s.pill,
                  { backgroundColor: i < idx ? slide.accentColor + '80' : i === idx ? slide.accentColor : 'rgba(255,255,255,0.2)' },
                  i === idx && s.pillActive,
                ]}
              />
            ))}
          </View>
          <TouchableOpacity onPress={skip} style={s.skipBtn} activeOpacity={0.7}>
            <Text style={s.skipTxt}>Skip</Text>
          </TouchableOpacity>
        </View>

        {/* ── Bottom content card — full gradient, no dark overlay ── */}
        <Animated.View style={[s.card, { opacity: contentFade, transform: [{ translateY: contentY }] }]}>
          <LinearGradient
            colors={[slide.accentGrad[0] + 'EE', slide.accentGrad[1] + 'EE']}
            style={s.cardGradient}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>

            {/* Decorative blob inside card */}
            <View style={s.cardBlob} />

            {/* Slide number badge */}
            <View style={s.slideBadge}>
              <Text style={s.slideBadgeTxt}>{idx + 1} / {SLIDES.length}</Text>
            </View>

            {/* Title */}
            <Text style={s.title}>{slide.title}</Text>
            <Text style={s.subtitle}>{slide.subtitle}</Text>

            {/* Stats row — per-slide dynamic values */}
            <Animated.View style={[s.statsRow, { opacity: statsAnim }]}>
              {slide.stats.map((st, i, arr) => (
                <View key={st.label} style={[s.statItem, i < arr.length - 1 && s.statBorder]}>
                  <Text style={s.statValue}>{st.value}</Text>
                  <Text style={s.statLabel}>{st.label}</Text>
                </View>
              ))}
            </Animated.View>

            {/* Feature pills */}
            <Animated.View style={[s.featurePills, { opacity: pillsAnim }]}>
              {slide.pills.map(p => (
                <View key={p.label} style={[s.featurePill, { backgroundColor: p.bg }]}>
                  <Text style={s.featurePillIcon}>{p.icon}</Text>
                  <Text style={[s.featurePillTxt, { color: p.color }]}>{p.label}</Text>
                </View>
              ))}
            </Animated.View>

            {/* CTA */}
            <Animated.View style={{ opacity: ctaAnim }}>
              <TouchableOpacity
                style={s.ctaBtn}
                onPress={goNext}
                activeOpacity={0.88}>
                <View style={s.ctaBtnInner}>
                  <Text style={s.ctaBtnTxt}>
                    {idx === SLIDES.length - 1 ? 'Get Started Free' : 'Continue'}
                  </Text>
                  <View style={s.ctaArrow}>
                    <Text style={s.ctaArrowTxt}>→</Text>
                  </View>
                </View>
              </TouchableOpacity>

              {idx === SLIDES.length - 1 && (
                <TouchableOpacity
                  style={s.loginLink}
                  onPress={() => router.push('/(auth)/login')}
                  activeOpacity={0.8}>
                  <Text style={s.loginLinkTxt}>
                    Already have an account?{' '}
                    <Text style={s.loginLinkBold}>Sign In →</Text>
                  </Text>
                </TouchableOpacity>
              )}

              <Text style={s.footerNote}>
                🔒 256-bit SSL · CNIC verified · No spam
              </Text>
            </Animated.View>

          </LinearGradient>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1 },
  slide: { width, height },

  // Decorative circles on gradient bg
  circle1: {
    position: 'absolute', width: 380, height: 380, borderRadius: 190,
    backgroundColor: 'rgba(255,255,255,0.04)', top: -100, right: -100,
  },
  circle2: {
    position: 'absolute', width: 260, height: 260, borderRadius: 130,
    backgroundColor: 'rgba(255,255,255,0.04)', bottom: '28%', left: -70,
  },
  circle3: {
    position: 'absolute', width: 180, height: 180, borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.03)', top: '38%', right: -50,
  },

  // Overlay
  overlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'space-between',
  },

  // Top bar
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingTop: Spacing.sm,
  },
  pills: { flexDirection: 'row', gap: 6 },
  pill: { height: 4, width: 24, borderRadius: 2 },
  pillActive: { width: 40 },
  skipBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  skipTxt: { fontSize: 14, fontWeight: '600', color: 'rgba(255,255,255,0.65)' },

  // Bottom content card — full gradient
  card: {
    borderTopLeftRadius: 32, borderTopRightRadius: 32,
    overflow: 'hidden',
    ...Shadow.xl,
  },
  cardGradient: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
    position: 'relative',
    overflow: 'hidden',
  },
  cardBlob: {
    position: 'absolute', width: 220, height: 220, borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.07)', top: -60, right: -60,
  },

  // Slide badge
  slideBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 4,
    marginBottom: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)',
  },
  slideBadgeTxt: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.9)' },

  // Title
  title: {
    fontSize: 30, fontWeight: '900', color: '#fff',
    lineHeight: 38, marginBottom: 10, letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14, color: 'rgba(255,255,255,0.72)',
    lineHeight: 22, marginBottom: 18,
  },

  // Stats row — dynamic per slide
  statsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16, marginBottom: 16,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
  },
  statItem: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  statBorder: { borderRightWidth: 1, borderRightColor: 'rgba(255,255,255,0.18)' },
  statValue: { fontSize: 18, fontWeight: '900', color: '#fff', letterSpacing: -0.3 },
  statLabel: { fontSize: 10, color: 'rgba(255,255,255,0.6)', fontWeight: '600', marginTop: 2 },

  // Feature pills
  featurePills: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20,
  },
  featurePill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  featurePillIcon: { fontSize: 12 },
  featurePillTxt: { fontSize: 12, fontWeight: '700' },

  // CTA button — white on gradient
  ctaBtn: {
    backgroundColor: '#fff',
    borderRadius: Radius.xl,
    marginBottom: 12,
    ...Shadow.lg,
  },
  ctaBtnInner: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 12,
    paddingVertical: 16,
  },
  ctaBtnTxt: { fontSize: 16, fontWeight: '900', color: Colors.text },
  ctaArrow: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: Colors.bg,
    alignItems: 'center', justifyContent: 'center',
  },
  ctaArrowTxt: { fontSize: 16, fontWeight: '800', color: Colors.text },

  // Login link
  loginLink: { alignItems: 'center', marginBottom: 10 },
  loginLinkTxt: { fontSize: 13, color: 'rgba(255,255,255,0.6)' },
  loginLinkBold: { fontWeight: '800', color: '#fff' },

  // Footer note
  footerNote: {
    textAlign: 'center', fontSize: 11,
    color: 'rgba(255,255,255,0.4)', marginTop: 4,
  },
});
