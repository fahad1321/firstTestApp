import { Colors, Radius, Shadow, Spacing } from '@/constants/colors';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const FLOATING_CARDS = [
  { top: '18%', left: '5%', price: 'PKR 3.5 Cr', label: 'DHA Villa', emoji: '🏡', delay: 0 },
  { top: '32%', right: '4%', price: 'PKR 85 Lakh', label: 'Bahria Apt', emoji: '🏢', delay: 200 },
  { top: '52%', left: '8%', price: 'PKR 1.8 Cr', label: 'Model Town', emoji: '🏠', delay: 400 },
];

const TRUST_PILLS = [
  { icon: '✓', label: '12K+ Verified', color: Colors.secondary, bg: Colors.secondaryLight },
  { icon: '🛡️', label: 'Secure & Safe', color: Colors.primary, bg: Colors.primaryLight },
  { icon: '⭐', label: '4.9 Rated', color: Colors.gold, bg: Colors.goldLight },
];

export default function WelcomeScreen() {
  const masterFade = useRef(new Animated.Value(0)).current;
  const heroScale = useRef(new Animated.Value(0.88)).current;
  const heroY = useRef(new Animated.Value(30)).current;
  const cardAnims = useRef(
    FLOATING_CARDS.map(() => ({
      opacity: new Animated.Value(0),
      y: new Animated.Value(20),
    }))
  ).current;
  const pillsAnim = useRef(new Animated.Value(0)).current;
  const ctaAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(masterFade, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.spring(heroScale, { toValue: 1, tension: 60, friction: 10, useNativeDriver: true }),
        Animated.timing(heroY, { toValue: 0, duration: 600, useNativeDriver: true }),
      ]),
      Animated.stagger(150, cardAnims.map((a) =>
        Animated.parallel([
          Animated.timing(a.opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.timing(a.y, { toValue: 0, duration: 400, useNativeDriver: true }),
        ])
      )),
      Animated.parallel([
        Animated.timing(pillsAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(ctaAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]),
    ]).start();
  }, [masterFade, heroScale, heroY, cardAnims, pillsAnim, ctaAnim]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <LinearGradient colors={['#0F172A', '#1E3A5F', '#0A4A8F']} style={styles.gradient}>

        {/* Background decorative circles */}
        <View style={[styles.circle, styles.circle1]} />
        <View style={[styles.circle, styles.circle2]} />
        <View style={[styles.circle, styles.circle3]} />

        {/* Floating property cards */}
        {FLOATING_CARDS.map((card, i) => (
          <Animated.View
            key={i}
            style={[
              styles.floatingCard,
              Shadow.lg,
              { top: card.top as any, left: card.left as any, right: card.right as any },
              { opacity: cardAnims[i].opacity, transform: [{ translateY: cardAnims[i].y }] },
            ]}>
            <Text style={styles.floatingCardEmoji}>{card.emoji}</Text>
            <View>
              <Text style={styles.floatingCardPrice}>{card.price}</Text>
              <Text style={styles.floatingCardLabel}>{card.label}</Text>
            </View>
          </Animated.View>
        ))}

        <SafeAreaView style={styles.safeArea}>
          {/* Hero content */}
          <Animated.View style={[styles.hero, { opacity: masterFade, transform: [{ scale: heroScale }, { translateY: heroY }] }]}>
            <View style={styles.logoWrap}>
              <View style={styles.logoOuter}>
                <View style={styles.logoInner}>
                  <Text style={styles.logoEmoji}>🏠</Text>
                </View>
              </View>
            </View>
            <Text style={styles.brand}>PropDeal</Text>
            <Text style={styles.tagline}>Find Your Perfect{'\n'}Property in Pakistan</Text>
            <Text style={styles.sub}>
              12,000+ verified listings · 3,000+ trusted agents{'\n'}across 24 cities
            </Text>
          </Animated.View>

          {/* Trust pills */}
          <Animated.View style={[styles.pillsRow, { opacity: pillsAnim }]}>
            {TRUST_PILLS.map((p) => (
              <View key={p.label} style={[styles.pill, { backgroundColor: p.bg }]}>
                <Text style={[styles.pillIcon, { color: p.color }]}>{p.icon}</Text>
                <Text style={[styles.pillLabel, { color: p.color }]}>{p.label}</Text>
              </View>
            ))}
          </Animated.View>

          {/* CTAs */}
          <Animated.View style={[styles.ctas, { opacity: ctaAnim }]}>
            <TouchableOpacity
              style={[styles.btnPrimary, Shadow.primary]}
              onPress={() => router.push('/onboarding')}
              activeOpacity={0.88}>
              <Text style={styles.btnPrimaryText}>Get Started Free</Text>
              <View style={styles.btnArrowWrap}>
                <Text style={styles.btnArrow}>→</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.btnSecondary}
              onPress={() => router.push('/(auth)/login')}
              activeOpacity={0.8}>
              <Text style={styles.btnSecondaryText}>I already have an account</Text>
            </TouchableOpacity>

            <Text style={styles.footerNote}>
              🔒 256-bit encrypted · CNIC verified agents · No spam
            </Text>
          </Animated.View>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  gradient: { flex: 1 },
  circle: { position: 'absolute', borderRadius: 999, opacity: 0.06, backgroundColor: '#fff' },
  circle1: { width: 400, height: 400, top: -100, right: -100 },
  circle2: { width: 300, height: 300, bottom: 100, left: -80 },
  circle3: { width: 200, height: 200, top: '40%', right: -60 },
  floatingCard: {
    position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: Radius.lg,
    paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    backdropFilter: 'blur(10px)',
  },
  floatingCardEmoji: { fontSize: 22 },
  floatingCardPrice: { fontSize: 13, fontWeight: '800', color: '#fff' },
  floatingCardLabel: { fontSize: 10, color: 'rgba(255,255,255,0.65)' },
  safeArea: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: Spacing.md, paddingBottom: Spacing.lg },
  hero: { alignItems: 'center', marginBottom: Spacing.xl },
  logoWrap: { marginBottom: Spacing.lg },
  logoOuter: {
    width: 110, height: 110, borderRadius: 55,
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  logoInner: {
    width: 84, height: 84, borderRadius: 42,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5, shadowRadius: 20, elevation: 12,
  },
  logoEmoji: { fontSize: 40 },
  brand: { fontSize: 42, fontWeight: '900', color: '#fff', letterSpacing: -1.5, marginBottom: 6 },
  tagline: { fontSize: 22, fontWeight: '700', color: '#fff', textAlign: 'center', lineHeight: 30, marginBottom: 10 },
  sub: { fontSize: 13, color: 'rgba(255,255,255,0.6)', textAlign: 'center', lineHeight: 20 },
  pillsRow: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginBottom: Spacing.xl, flexWrap: 'wrap' },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.full,
  },
  pillIcon: { fontSize: 13, fontWeight: '800' },
  pillLabel: { fontSize: 12, fontWeight: '700' },
  ctas: { gap: 12 },
  btnPrimary: {
    backgroundColor: Colors.primary, borderRadius: Radius.xl,
    paddingVertical: 16, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 12,
  },
  btnPrimaryText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  btnArrowWrap: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center',
  },
  btnArrow: { color: '#fff', fontSize: 16, fontWeight: '800' },
  btnSecondary: {
    borderRadius: Radius.xl, paddingVertical: 14,
    alignItems: 'center', borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.25)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  btnSecondaryText: { color: 'rgba(255,255,255,0.85)', fontSize: 15, fontWeight: '600' },
  footerNote: { textAlign: 'center', fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 4 },
});
