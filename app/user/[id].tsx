import { useState, useRef, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Image,
  StyleSheet, StatusBar, Dimensions, Animated,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Radius, Shadow, Spacing } from '@/constants/colors';
import { TrustBadge } from '@/components/ui/trust-badge';
import { PropertyCard, type Property } from '@/components/property-card';
import { ReviewStore, type Review } from '@/constants/review-store';

const { width } = Dimensions.get('window');

const AGENT = {
  id: '1',
  name: 'Sarah Mitchell',
  initials: 'SM',
  role: 'Senior Agent',
  avatar: 'https://i.pravatar.cc/300?img=1',
  coverColor: ['#1E3A5F', '#0A84FF'] as [string, string],
  location: 'Lahore, Pakistan',
  bio: 'Senior real estate agent with 8+ years of experience in DHA, Bahria Town, and Gulberg. Specializing in luxury residential and commercial properties. Trusted by 200+ families.',
  verification: 'premium' as const,
  rating: 4.9,
  reviews: 127,
  listings: 34,
  dealsClosed: 210,
  responseTime: '< 30 min',
  online: true,
  memberSince: 'March 2019',
  languages: ['English', 'Urdu', 'Punjabi'],
  specialties: ['Luxury Homes', 'Commercial', 'DHA', 'Bahria Town', 'Gulberg'],
};

const LISTINGS: Property[] = [
  { id: '1', title: 'Modern Family Villa',  location: 'DHA Phase 5, Lahore',  price: 'PKR 3.5 Crore', beds: 5, baths: 4, sqft: 4000, image: 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=600', badge: 'verified' },
  { id: '2', title: 'Luxury Penthouse',     location: 'Gulberg III, Lahore',  price: 'PKR 2.2 Crore', beds: 3, baths: 3, sqft: 2800, image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600', badge: 'hot'      },
];

type Tab = 'about' | 'listings' | 'reviews';

export default function UserProfileScreen() {
  const [activeTab, setActiveTab] = useState<Tab>('about');
  const [saved, setSaved] = useState(false);
  const [reported, setReported] = useState(false);
  const [agentReviews, setAgentReviews] = useState<Review[]>([]);
  const scrollY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    ReviewStore.getByAgent(AGENT.id).then(setAgentReviews);
  }, []);

  const avgRating = agentReviews.length > 0
    ? Math.round((agentReviews.reduce((s, r) => s + r.rating, 0) / agentReviews.length) * 10) / 10
    : 0;
  const reviewCount = agentReviews.length;

  const headerOpacity = scrollY.interpolate({ inputRange: [160, 220], outputRange: [0, 1], extrapolate: 'clamp' });

  const stats = [
    { icon: '⭐', value: avgRating > 0 ? String(avgRating) : '—', label: 'Rating',   color: Colors.gold      },
    { icon: '💬', value: String(reviewCount),                      label: 'Reviews',  color: Colors.primary   },
    { icon: '🏠', value: String(AGENT.listings),                   label: 'Listings', color: '#8B5CF6'        },
    { icon: '🤝', value: String(AGENT.dealsClosed),                label: 'Deals',    color: Colors.secondary },
  ];

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* ── Animated sticky header ── */}
      <Animated.View style={[styles.stickyHeader, { opacity: headerOpacity }]}>
        <LinearGradient colors={['#0A0F1E', '#0F172A']} style={styles.stickyHeaderBg}>
          <TouchableOpacity onPress={() => router.back()} style={styles.stickyBackBtn}>
            <Text style={styles.stickyBackIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.stickyName}>{AGENT.name}</Text>
          <View style={styles.stickyActions}>
            <TouchableOpacity style={styles.stickyBtn} onPress={() => setSaved(!saved)}>
              <Text style={{ fontSize: 18 }}>{saved ? '❤️' : '🤍'}</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </Animated.View>

      <Animated.ScrollView
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>

        {/* ── Cover / Hero ── */}
        <LinearGradient colors={['#0A0F1E', '#0F172A', ...AGENT.coverColor]} style={styles.cover}>
          <View style={styles.coverDecor1} />
          <View style={styles.coverDecor2} />

          {/* Top actions */}
          <View style={styles.coverActions}>
            <TouchableOpacity style={styles.coverBtn} onPress={() => router.back()}>
              <Text style={styles.coverBtnIcon}>←</Text>
            </TouchableOpacity>
            <View style={styles.coverActionsRight}>
              <TouchableOpacity style={styles.coverBtn} onPress={() => setSaved(!saved)}>
                <Text style={{ fontSize: 18 }}>{saved ? '❤️' : '🤍'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.coverBtn} onPress={() => setReported(true)}>
                <Text style={{ fontSize: 16 }}>⚑</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Avatar */}
          <View style={styles.avatarSection}>
            <View style={styles.avatarRing}>
              <Image source={{ uri: AGENT.avatar }} style={styles.avatar} />
              {AGENT.online && <View style={styles.onlineDot} />}
            </View>
          </View>

          {/* Name & info */}
          <View style={styles.coverInfo}>
            <Text style={styles.coverName}>{AGENT.name}</Text>
            <View style={styles.coverTagRow}>
              <View style={styles.roleTag}>
                <Text style={styles.roleTagText}>🤝 {AGENT.role}</Text>
              </View>
              <TrustBadge level={AGENT.verification} size="sm" />
            </View>
            <View style={styles.coverMeta}>
              <View style={styles.coverMetaItem}>
                <Text style={styles.coverMetaIcon}>📍</Text>
                <Text style={styles.coverMetaText}>{AGENT.location}</Text>
              </View>
              <View style={styles.coverMetaDot} />
              <View style={styles.coverMetaItem}>
                <Text style={styles.coverMetaIcon}>⚡</Text>
                <Text style={styles.coverMetaText}>Responds {AGENT.responseTime}</Text>
              </View>
              <View style={styles.coverMetaDot} />
              <View style={styles.coverMetaItem}>
                <View style={styles.onlineDotSmall} />
                <Text style={styles.coverMetaText}>Active Now</Text>
              </View>
            </View>
          </View>
        </LinearGradient>

        {/* ── Stats ── */}
        <View style={styles.statsRow}>
          {stats.map((s, i, arr) => (
            <View key={s.label} style={[styles.statItem, i < arr.length - 1 && styles.statBorder]}>
              <Text style={styles.statIcon}>{s.icon}</Text>
              <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* ── CTA Buttons ── */}
        <View style={styles.ctaRow}>
          <TouchableOpacity
            style={[styles.ctaPrimary, Shadow.primary]}
            onPress={() => router.push('/chat/1')}
            activeOpacity={0.88}>
            <LinearGradient colors={['#1D4ED8', '#0A84FF']} style={styles.ctaPrimaryGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Text style={styles.ctaPrimaryIcon}>💬</Text>
              <Text style={styles.ctaPrimaryText}>Send Message</Text>
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.ctaSecondary, Shadow.sm]} activeOpacity={0.85}>
            <Text style={styles.ctaSecondaryIcon}>📞</Text>
            <Text style={styles.ctaSecondaryText}>Call</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.ctaSecondary, Shadow.sm]} activeOpacity={0.85}>
            <Text style={styles.ctaSecondaryIcon}>📅</Text>
            <Text style={styles.ctaSecondaryText}>Meet</Text>
          </TouchableOpacity>
        </View>

        {/* ── Tabs ── */}
        <View style={styles.tabsWrap}>
          {(['about', 'listings', 'reviews'] as Tab[]).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => setActiveTab(tab)}
              activeOpacity={0.8}>
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                {tab === 'about' ? 'About' : tab === 'listings' ? `Listings (${AGENT.listings})` : `Reviews (${reviewCount})`}
              </Text>
              {activeTab === tab && <View style={styles.tabIndicator} />}
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Tab: About ── */}
        {activeTab === 'about' && (
          <View style={styles.tabContent}>
            <View style={[styles.infoCard, Shadow.sm]}>
              <Text style={styles.infoCardTitle}>About</Text>
              <Text style={styles.infoCardText}>{AGENT.bio}</Text>
            </View>

            <View style={[styles.infoCard, Shadow.sm]}>
              <Text style={styles.infoCardTitle}>Specialties</Text>
              <View style={styles.tagRow}>
                {AGENT.specialties.map((s) => (
                  <View key={s} style={styles.specialtyTag}>
                    <Text style={styles.specialtyTagText}>{s}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={[styles.infoCard, Shadow.sm]}>
              <Text style={styles.infoCardTitle}>Languages</Text>
              <View style={styles.tagRow}>
                {AGENT.languages.map((l) => (
                  <View key={l} style={styles.langTag}>
                    <Text style={styles.langTagText}>🌐 {l}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={[styles.infoCard, Shadow.sm]}>
              <Text style={styles.infoCardTitle}>Verification Badges</Text>
              <View style={styles.tagRow}>
                {(['basic', 'advanced', 'premium'] as const).map((v) => (
                  <TrustBadge key={v} level={v} size="md" />
                ))}
              </View>
            </View>

            <View style={[styles.infoCard, Shadow.sm]}>
              <View style={styles.quickInfoRow}>
                <View style={styles.quickInfoItem}>
                  <Text style={styles.quickInfoIcon}>🗓</Text>
                  <View>
                    <Text style={styles.quickInfoLabel}>Member Since</Text>
                    <Text style={styles.quickInfoValue}>{AGENT.memberSince}</Text>
                  </View>
                </View>
                <View style={styles.quickInfoDivider} />
                <View style={styles.quickInfoItem}>
                  <Text style={styles.quickInfoIcon}>⚡</Text>
                  <View>
                    <Text style={styles.quickInfoLabel}>Response Time</Text>
                    <Text style={styles.quickInfoValue}>{AGENT.responseTime}</Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* ── Tab: Listings ── */}
        {activeTab === 'listings' && (
          <View style={styles.tabContent}>
            {LISTINGS.map((item) => <PropertyCard key={item.id} item={item} />)}
          </View>
        )}

        {/* ── Tab: Reviews ── */}
        {activeTab === 'reviews' && (
          <View style={styles.tabContent}>
            {/* Rating summary */}
            {reviewCount === 0 ? (
              <View style={[styles.ratingCard, Shadow.md]}>
                <Text style={styles.ratingBig}>—</Text>
                <View>
                  <View style={{ flexDirection: 'row', gap: 2 }}>
                    {[1,2,3,4,5].map((s) => <Text key={s} style={{ fontSize: 20, color: Colors.border }}>★</Text>)}
                  </View>
                  <Text style={styles.ratingCardSub}>No reviews yet</Text>
                </View>
              </View>
            ) : (
              <View style={[styles.ratingCard, Shadow.md]}>
                <Text style={styles.ratingBig}>{avgRating.toFixed(1)}</Text>
                <View>
                  <View style={{ flexDirection: 'row', gap: 2 }}>
                    {[1,2,3,4,5].map((s) => <Text key={s} style={{ fontSize: 20, color: s <= Math.round(avgRating) ? '#F59E0B' : Colors.border }}>★</Text>)}
                  </View>
                  <Text style={styles.ratingCardSub}>{reviewCount} verified review{reviewCount !== 1 ? 's' : ''}</Text>
                </View>
              </View>
            )}

            {agentReviews.slice(0, 3).map((r) => (
              <View key={r.id} style={[styles.reviewCard, Shadow.sm]}>
                <View style={[styles.reviewCardAccent, { backgroundColor: r.avatarColor + '25' }]} />
                <View style={styles.reviewHeader}>
                  <View style={[styles.reviewAvatar, { backgroundColor: r.avatarColor }]}>
                    <Text style={styles.reviewAvatarText}>{r.initials}</Text>
                  </View>
                  <View style={styles.reviewMeta}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={styles.reviewName}>{r.reviewerName}</Text>
                      {r.verified && <View style={styles.verifiedBadge}><Text style={styles.verifiedBadgeText}>✓ Verified</Text></View>}
                    </View>
                    <View style={{ flexDirection: 'row', gap: 2 }}>
                      {[1,2,3,4,5].map((s) => <Text key={s} style={{ fontSize: 12, color: s <= r.rating ? '#F59E0B' : Colors.border }}>★</Text>)}
                    </View>
                    <Text style={styles.reviewDate}>{ReviewStore.formatDate(r.date)}</Text>
                  </View>
                </View>
                <Text style={styles.reviewText}>{r.text}</Text>
              </View>
            ))}

            {reviewCount > 3 && (
              <TouchableOpacity
                style={[styles.seeAllBtn, Shadow.sm]}
                onPress={() => router.push({ pathname: '/reviews', params: { agentId: AGENT.id } } as any)}
                activeOpacity={0.85}>
                <Text style={styles.seeAllBtnText}>See all {reviewCount} reviews →</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* ── Report banner ── */}
        {reported && (
          <View style={[styles.reportedBanner, Shadow.sm]}>
            <Text style={styles.reportedText}>✓ Report submitted. Our team will review within 24 hours.</Text>
          </View>
        )}

        <View style={{ height: 40 }} />
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },

  // Sticky header
  stickyHeader: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100 },
  stickyHeaderBg: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.md, paddingTop: 52, paddingBottom: 12,
  },
  stickyBackBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center',
  },
  stickyBackIcon: { fontSize: 18, color: '#fff', fontWeight: '700' },
  stickyName: { fontSize: 16, fontWeight: '800', color: '#fff' },
  stickyActions: { flexDirection: 'row', gap: 8 },
  stickyBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center',
  },

  scroll: {},

  // Cover
  cover: { paddingBottom: Spacing.xl, position: 'relative', overflow: 'hidden' },
  coverDecor1: { position: 'absolute', width: 260, height: 260, borderRadius: 130, backgroundColor: 'rgba(10,132,255,0.08)', top: -60, right: -60 },
  coverDecor2: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(139,92,246,0.06)', bottom: 0, left: -40 },
  coverActions: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingTop: 52, marginBottom: Spacing.lg,
  },
  coverActionsRight: { flexDirection: 'row', gap: 8 },
  coverBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  coverBtnIcon: { fontSize: 18, color: '#fff', fontWeight: '700' },
  avatarSection: { alignItems: 'center', marginBottom: Spacing.md },
  avatarRing: {
    width: 100, height: 100, borderRadius: 50,
    borderWidth: 3, borderColor: 'rgba(255,255,255,0.3)',
    position: 'relative',
  },
  avatar: { width: '100%', height: '100%', borderRadius: 47 },
  onlineDot: {
    position: 'absolute', bottom: 4, right: 4,
    width: 16, height: 16, borderRadius: 8,
    backgroundColor: Colors.secondary, borderWidth: 2.5, borderColor: '#0F172A',
  },
  onlineDotSmall: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.secondary },
  coverInfo: { alignItems: 'center', paddingHorizontal: Spacing.md },
  coverName: { fontSize: 26, fontWeight: '900', color: '#fff', marginBottom: 10, letterSpacing: -0.5 },
  coverTagRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 12 },
  roleTag: {
    backgroundColor: 'rgba(10,132,255,0.2)', borderRadius: Radius.full,
    paddingHorizontal: 12, paddingVertical: 5,
    borderWidth: 1, borderColor: 'rgba(10,132,255,0.35)',
  },
  roleTagText: { fontSize: 12, fontWeight: '800', color: Colors.primary },
  coverMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  coverMetaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  coverMetaIcon: { fontSize: 12 },
  coverMetaText: { fontSize: 12, color: 'rgba(255,255,255,0.55)' },
  coverMetaDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)' },

  // Stats
  statsRow: {
    flexDirection: 'row', backgroundColor: '#fff',
    marginHorizontal: Spacing.md, borderRadius: Radius.xl,
    marginTop: -20, ...Shadow.lg, overflow: 'hidden',
  },
  statItem: { flex: 1, alignItems: 'center', paddingVertical: 14 },
  statBorder: { borderRightWidth: 1, borderRightColor: Colors.borderLight },
  statIcon: { fontSize: 18, marginBottom: 3 },
  statValue: { fontSize: 17, fontWeight: '900' },
  statLabel: { fontSize: 10, color: Colors.textSub, marginTop: 1 },

  // CTAs
  ctaRow: { flexDirection: 'row', gap: 10, paddingHorizontal: Spacing.md, marginTop: Spacing.md, marginBottom: Spacing.md },
  ctaPrimary: { flex: 2, borderRadius: Radius.xl, overflow: 'hidden' },
  ctaPrimaryGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14 },
  ctaPrimaryIcon: { fontSize: 18 },
  ctaPrimaryText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  ctaSecondary: {
    flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4,
    backgroundColor: '#fff', borderRadius: Radius.xl, paddingVertical: 12,
    borderWidth: 1.5, borderColor: Colors.border,
  },
  ctaSecondaryIcon: { fontSize: 18 },
  ctaSecondaryText: { fontSize: 11, color: Colors.text, fontWeight: '700' },

  // Tabs
  tabsWrap: {
    flexDirection: 'row', backgroundColor: '#fff',
    marginHorizontal: Spacing.md, borderRadius: Radius.xl,
    marginBottom: Spacing.md, ...Shadow.sm, overflow: 'hidden',
  },
  tab: { flex: 1, paddingVertical: 13, alignItems: 'center', position: 'relative' },
  tabActive: {},
  tabText: { fontSize: 12, fontWeight: '600', color: Colors.textSub },
  tabTextActive: { color: Colors.primary, fontWeight: '800' },
  tabIndicator: { position: 'absolute', bottom: 0, left: '20%', right: '20%', height: 2.5, backgroundColor: Colors.primary, borderRadius: 2 },

  // Tab content
  tabContent: { paddingHorizontal: Spacing.md },
  infoCard: { backgroundColor: '#fff', borderRadius: Radius.xl, padding: Spacing.md, marginBottom: 10 },
  infoCardTitle: { fontSize: 11, fontWeight: '800', color: Colors.textLight, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 },
  infoCardText: { fontSize: 14, color: Colors.textSub, lineHeight: 22 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  specialtyTag: { backgroundColor: Colors.primaryLight, borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 6 },
  specialtyTagText: { fontSize: 12, color: Colors.primary, fontWeight: '700' },
  langTag: { backgroundColor: Colors.borderLight, borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 6 },
  langTagText: { fontSize: 12, color: Colors.textSub, fontWeight: '500' },
  quickInfoRow: { flexDirection: 'row', alignItems: 'center' },
  quickInfoItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  quickInfoDivider: { width: 1, height: 36, backgroundColor: Colors.borderLight, marginHorizontal: 12 },
  quickInfoIcon: { fontSize: 22 },
  quickInfoLabel: { fontSize: 10, color: Colors.textLight, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  quickInfoValue: { fontSize: 14, fontWeight: '800', color: Colors.text, marginTop: 1 },

  // Rating card
  ratingCard: {
    backgroundColor: '#fff', borderRadius: Radius.xl,
    padding: Spacing.md, flexDirection: 'row', alignItems: 'center',
    gap: 20, marginBottom: 12,
  },
  ratingBig: { fontSize: 52, fontWeight: '900', color: Colors.text },
  ratingCardSub: { fontSize: 12, color: Colors.textSub, marginTop: 4 },

  // Review cards
  reviewCard: { backgroundColor: '#fff', borderRadius: Radius.xl, marginBottom: 10, overflow: 'hidden' },
  reviewCardAccent: { height: 3 },
  reviewHeader: { flexDirection: 'row', gap: 12, padding: Spacing.md, paddingBottom: 8 },
  reviewAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  reviewAvatarText: { color: '#fff', fontWeight: '900', fontSize: 14 },
  reviewMeta: { flex: 1, gap: 3 },
  reviewName: { fontSize: 14, fontWeight: '800', color: Colors.text },
  verifiedBadge: { backgroundColor: Colors.secondaryLight, borderRadius: Radius.full, paddingHorizontal: 7, paddingVertical: 2 },
  verifiedBadgeText: { fontSize: 9, color: Colors.secondary, fontWeight: '800' },
  reviewDate: { fontSize: 11, color: Colors.textLight },
  reviewText: { fontSize: 13, color: Colors.textSub, lineHeight: 20, paddingHorizontal: Spacing.md, paddingBottom: Spacing.md },

  seeAllBtn: {
    backgroundColor: '#fff', borderRadius: Radius.xl,
    padding: Spacing.md, alignItems: 'center',
    borderWidth: 1.5, borderColor: Colors.primary + '30',
  },
  seeAllBtnText: { fontSize: 14, color: Colors.primary, fontWeight: '800' },

  reportedBanner: {
    backgroundColor: Colors.secondaryLight, borderRadius: Radius.xl,
    padding: 14, marginHorizontal: Spacing.md, marginTop: Spacing.md,
    borderWidth: 1, borderColor: Colors.secondary + '30',
  },
  reportedText: { fontSize: 13, color: Colors.secondary, fontWeight: '700', textAlign: 'center' },
});
