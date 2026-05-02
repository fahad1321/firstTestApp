import { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, StatusBar, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import { Colors, Radius, Shadow, Spacing } from '@/constants/colors';
import { BackButton } from '@/components/ui/back-button';
import { ErrorState } from '@/components/ui/empty-state';
import { Container } from '@/src/infrastructure/container';
import { Config } from '@/constants/config';

const PLANS: {
  id: 'monthly' | 'annual';
  label: string;
  price: string;
  period: string;
  badge: string | null;
  highlight: boolean;
  saving?: string;
}[] = [
  {
    id: 'monthly',
    label: 'Monthly',
    price: '$9.99',
    period: '/month',
    badge: null,
    highlight: false,
  },
  {
    id: 'annual',
    label: 'Annual',
    price: '$79.99',
    period: '/year',
    badge: 'Best Value',
    highlight: true,
    saving: 'Save 33%',
  },
] as const;

const PERKS = [
  { icon: '🚀', title: 'Priority Placement',    sub: 'Your listings appear at the top of search results' },
  { icon: '🛡️', title: 'Verified Badge',         sub: 'Premium trust badge shown on all your listings' },
  { icon: '📊', title: '3x More Leads',          sub: 'Premium agents receive 3x more buyer inquiries' },
  { icon: '📸', title: 'Unlimited Photos',       sub: 'Upload up to 50 photos per listing' },
  { icon: '📈', title: 'Analytics Dashboard',    sub: 'Track views, saves, and inquiry rates' },
  { icon: '💬', title: 'Priority Support',       sub: 'Dedicated support with 2-hour response time' },
];

export default function PremiumScreen() {
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'annual'>('annual');
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  const handleUpgrade = async () => {
    setLoading(true);
    setError(null);
    try {
      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const userResult = await Container.users().getCurrentUser();
      if (!userResult.ok || !userResult.value.id) {
        setError('Please sign in to upgrade to Premium.');
        setLoading(false);
        return;
      }

      // Call backend to create a Stripe Checkout session
      // The backend verifies the user token and returns a checkout URL
      const res = await fetch(`${Config.api.baseUrl}/payments/create-checkout`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ plan: selectedPlan }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? 'Failed to start checkout. Please try again.');
        setLoading(false);
        return;
      }

      const { url } = await res.json() as { url: string };

      // Open Stripe Checkout in the system browser
      // On success, Stripe redirects to propreitydeal://payment-success
      // The webhook then sets isPremium = true in Firestore
      const result = await WebBrowser.openAuthSessionAsync(url, `${Config.api.baseUrl}://payment-success`);

      if (result.type === 'success') {
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        // Poll subscription status — isPremium is set by the webhook, not here
        router.replace('/(tabs)/profile');
      }
    } catch (e: any) {
      setError(e.message ?? 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Header */}
      <LinearGradient colors={['#0A0F1E', '#0F172A']} style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerRow}>
            <BackButton variant="light" />
            <Text style={styles.headerTitle}>Premium</Text>
            <View style={{ width: 40 }} />
          </View>
        </SafeAreaView>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Hero */}
        <LinearGradient colors={['#1D4ED8', '#0A84FF', '#38BDF8']} style={styles.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <View style={styles.heroDecor} />
          <Text style={styles.heroBadge}>⭐ PREMIUM AGENT</Text>
          <Text style={styles.heroTitle}>Grow Your{'\n'}Real Estate Business</Text>
          <Text style={styles.heroSub}>Join 2,400+ premium agents closing more deals</Text>
        </LinearGradient>

        {/* Plan selector */}
        <View style={styles.planRow}>
          {PLANS.map(plan => (
            <TouchableOpacity
              key={plan.id}
              style={[styles.planCard, plan.highlight && styles.planCardHighlight, selectedPlan === plan.id && styles.planCardSelected]}
              onPress={() => setSelectedPlan(plan.id)}
              activeOpacity={0.85}>
              {plan.badge ? (
                <View style={styles.planBadge}><Text style={styles.planBadgeText}>{plan.badge}</Text></View>
              ) : null}
              {plan.saving ? (
                <Text style={styles.planSaving}>{plan.saving}</Text>
              ) : null}
              <Text style={styles.planLabel}>{plan.label}</Text>
              <Text style={[styles.planPrice, plan.highlight && styles.planPriceHighlight]}>{plan.price}</Text>
              <Text style={styles.planPeriod}>{plan.period}</Text>
              <View style={[styles.planRadio, selectedPlan === plan.id && styles.planRadioSelected]}>
                {selectedPlan === plan.id && <View style={styles.planRadioDot} />}
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Perks */}
        <View style={styles.perksSection}>
          <Text style={styles.perksTitle}>Everything included</Text>
          {PERKS.map(perk => (
            <View key={perk.title} style={[styles.perkRow, Shadow.xs]}>
              <View style={styles.perkIconWrap}>
                <Text style={styles.perkIcon}>{perk.icon}</Text>
              </View>
              <View style={styles.perkText}>
                <Text style={styles.perkTitle}>{perk.title}</Text>
                <Text style={styles.perkSub}>{perk.sub}</Text>
              </View>
              <Text style={styles.perkCheck}>✓</Text>
            </View>
          ))}
        </View>

        {/* Error state */}
        {error ? (
          <ErrorState
            message={error}
            onRetry={handleUpgrade}
            compact
            style={{ marginHorizontal: Spacing.md }}
          />
        ) : null}

        {/* CTA */}
        <TouchableOpacity
          style={[styles.ctaBtn, loading && { opacity: 0.7 }]}
          onPress={handleUpgrade}
          disabled={loading}
          activeOpacity={0.88}>
          <LinearGradient colors={['#1D4ED8', '#0A84FF']} style={styles.ctaGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Text style={styles.ctaText}>{loading ? 'Processing...' : `Upgrade — ${selectedPlan === 'annual' ? '$79.99/yr' : '$9.99/mo'}`}</Text>
          </LinearGradient>
        </TouchableOpacity>

        <Text style={styles.disclaimer}>
          Cancel anytime · Secure payment · No hidden fees
        </Text>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

// useState is used above — import moved to top of file
const styles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: Colors.bg },
  header: { paddingBottom: 4 },
  headerRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingTop: Platform.OS === 'android' ? 8 : 4,
    paddingBottom: 14,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  backIcon:    { fontSize: 20, color: '#fff', fontWeight: '700' },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#fff' },

  scroll: { paddingBottom: 32 },

  hero: {
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.xl,
    position: 'relative', overflow: 'hidden',
  },
  heroDecor: {
    position: 'absolute', width: 240, height: 240, borderRadius: 120,
    backgroundColor: 'rgba(255,255,255,0.06)', top: -60, right: -60,
  },
  heroBadge: { fontSize: 11, fontWeight: '900', color: 'rgba(255,255,255,0.75)', letterSpacing: 1.5, marginBottom: 10 },
  heroTitle: { fontSize: 30, fontWeight: '900', color: '#fff', lineHeight: 38, marginBottom: 8 },
  heroSub:   { fontSize: 14, color: 'rgba(255,255,255,0.7)' },

  planRow: { flexDirection: 'row', gap: 12, padding: Spacing.md, paddingTop: Spacing.lg },
  planCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: Radius.xl,
    padding: Spacing.md, alignItems: 'center', gap: 4,
    borderWidth: 2, borderColor: Colors.border, position: 'relative',
    ...Shadow.sm,
  },
  planCardHighlight: { borderColor: Colors.primary },
  planCardSelected:  { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  planBadge: {
    position: 'absolute', top: -10,
    backgroundColor: Colors.primary, borderRadius: Radius.full,
    paddingHorizontal: 10, paddingVertical: 3,
  },
  planBadgeText: { fontSize: 10, fontWeight: '800', color: '#fff' },
  planSaving:    { fontSize: 10, fontWeight: '700', color: Colors.secondary, marginTop: 8 },
  planLabel:     { fontSize: 13, fontWeight: '600', color: Colors.textSub, marginTop: 4 },
  planPrice:     { fontSize: 26, fontWeight: '900', color: Colors.text },
  planPriceHighlight: { color: Colors.primary },
  planPeriod:    { fontSize: 11, color: Colors.textLight },
  planRadio: {
    width: 20, height: 20, borderRadius: 10,
    borderWidth: 2, borderColor: Colors.border,
    alignItems: 'center', justifyContent: 'center', marginTop: 8,
  },
  planRadioSelected: { borderColor: Colors.primary },
  planRadioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primary },

  perksSection: { paddingHorizontal: Spacing.md, paddingTop: Spacing.md },
  perksTitle:   { fontSize: 16, fontWeight: '800', color: Colors.text, marginBottom: Spacing.md },
  perkRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#fff', borderRadius: Radius.lg,
    padding: 14, marginBottom: 8,
  },
  perkIconWrap: {
    width: 42, height: 42, borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center', justifyContent: 'center',
  },
  perkIcon:  { fontSize: 20 },
  perkText:  { flex: 1 },
  perkTitle: { fontSize: 14, fontWeight: '700', color: Colors.text },
  perkSub:   { fontSize: 12, color: Colors.textSub, marginTop: 1 },
  perkCheck: { fontSize: 16, color: Colors.secondary, fontWeight: '800' },

  ctaBtn: {
    marginHorizontal: Spacing.md, marginTop: Spacing.lg,
    borderRadius: Radius.xl, overflow: 'hidden',
  },
  ctaGradient: { paddingVertical: 16, alignItems: 'center' },
  ctaText:     { fontSize: 16, fontWeight: '800', color: '#fff' },

  disclaimer: {
    textAlign: 'center', fontSize: 11,
    color: Colors.textLight, marginTop: 12,
  },
});
