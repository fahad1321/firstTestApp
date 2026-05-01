import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, StatusBar, ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Radius, Shadow, Spacing } from '@/constants/colors';
import { EmptyState } from '@/components/ui/empty-state';
import { ReviewStore, type Review } from '@/constants/review-store';

const FILTERS = [
  { label: 'All', value: 0 },
  { label: '5 ★', value: 5 },
  { label: '4 ★', value: 4 },
  { label: '3 ★', value: 3 },
  { label: '2 ★', value: 2 },
  { label: '1 ★', value: 1 },
];

function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Text key={s} style={{ fontSize: size, color: s <= rating ? '#F59E0B' : Colors.border }}>★</Text>
      ))}
    </View>
  );
}

function buildBreakdown(reviews: Review[]) {
  const counts = [5, 4, 3, 2, 1].map(star => ({
    stars: star,
    count: reviews.filter(r => r.rating === star).length,
  }));
  const total = reviews.length;
  return counts.map(c => ({ ...c, pct: total > 0 ? Math.round((c.count / total) * 100) : 0 }));
}

export default function ReviewsScreen() {
  const { agentId } = useLocalSearchParams<{ agentId?: string }>();
  const [reviews,  setReviews]  = useState<Review[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [filter,   setFilter]   = useState(0);

  useEffect(() => {
    if (!agentId) { setLoading(false); return; }
    ReviewStore.getByAgent(agentId).then(r => {
      setReviews(r);
      setLoading(false);
    });
  }, [agentId]);

  const filtered  = filter === 0 ? reviews : reviews.filter(r => r.rating === filter);
  const breakdown = buildBreakdown(reviews);
  const avgRating = reviews.length > 0
    ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
    : 0;
  const totalCount = reviews.length;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* ── Header ── */}
      <LinearGradient colors={['#0A0F1E', '#0F172A']} style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Reviews & Ratings</Text>
        <View style={{ width: 38 }} />
      </LinearGradient>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          style={styles.scrollView}>

          {/* ── Rating Hero ── */}
          <LinearGradient colors={['#0A0F1E', '#0F172A', '#1E293B']} style={styles.ratingHero}>
            <View style={styles.ratingHeroDecor} />

            {totalCount === 0 ? (
              <View style={styles.noReviewsHero}>
                <Text style={styles.noReviewsHeroIcon}>⭐</Text>
                <Text style={styles.noReviewsHeroTitle}>No reviews yet</Text>
                <Text style={styles.noReviewsHeroSub}>Reviews will appear here once clients submit feedback</Text>
              </View>
            ) : (
              <View style={styles.ratingHeroContent}>
                <View style={styles.bigScoreWrap}>
                  <Text style={styles.bigScore}>{avgRating.toFixed(1)}</Text>
                  <View style={styles.bigScoreRight}>
                    <Stars rating={Math.round(avgRating)} size={22} />
                    <Text style={styles.bigScoreTotal}>{totalCount} verified review{totalCount !== 1 ? 's' : ''}</Text>
                  </View>
                </View>
                <View style={styles.barsWrap}>
                  {breakdown.map((b) => (
                    <View key={b.stars} style={styles.barRow}>
                      <Text style={styles.barStarLabel}>{b.stars}</Text>
                      <Text style={styles.barStarIcon}>★</Text>
                      <View style={styles.barTrack}>
                        <LinearGradient
                          colors={b.pct > 50 ? ['#F59E0B', '#FBBF24'] : ['#6B7280', '#9CA3AF']}
                          style={[styles.barFill, { width: `${b.pct}%` }]}
                          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                        />
                      </View>
                      <Text style={styles.barCount}>{b.count}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <View style={styles.trustPills}>
              {[
                { icon: '✓', label: '100% Verified Reviews', color: Colors.secondary, bg: 'rgba(16,185,129,0.15)', border: 'rgba(16,185,129,0.3)' },
                { icon: '🛡', label: 'Anti-Fraud Protected',  color: Colors.primary,   bg: 'rgba(10,132,255,0.15)', border: 'rgba(10,132,255,0.3)' },
              ].map((t) => (
                <View key={t.label} style={[styles.trustPill, { backgroundColor: t.bg, borderColor: t.border }]}>
                  <Text style={[styles.trustPillIcon, { color: t.color }]}>{t.icon}</Text>
                  <Text style={[styles.trustPillText, { color: t.color }]}>{t.label}</Text>
                </View>
              ))}
            </View>
          </LinearGradient>

          {/* ── Filter Chips ── */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}>
            {FILTERS.map((f) => (
              <TouchableOpacity
                key={f.value}
                style={[styles.filterChip, filter === f.value && styles.filterChipActive]}
                onPress={() => setFilter(f.value)}
                activeOpacity={0.8}>
                <Text style={[styles.filterChipText, filter === f.value && styles.filterChipTextActive]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* ── Results count ── */}
          <View style={styles.resultsHeader}>
            <Text style={styles.resultsCount}>
              <Text style={styles.resultsCountNum}>{filtered.length}</Text> review{filtered.length !== 1 ? 's' : ''}
            </Text>
          </View>

          {/* ── Review Cards ── */}
          {filtered.length === 0 ? (
            <EmptyState
              icon="star-outline"
              title={filter === 0 ? 'No reviews yet' : `No ${filter}-star reviews`}
              message="Verified client feedback will appear here once submitted."
            />
          ) : (
            filtered.map((review) => (
              <View key={review.id} style={[styles.reviewCard, Shadow.md]}>
                <View style={[styles.reviewCardAccent, { backgroundColor: review.avatarColor + '20' }]} />
                <View style={styles.reviewHeader}>
                  <View style={[styles.reviewAvatar, { backgroundColor: review.avatarColor }]}>
                    <Text style={styles.reviewAvatarText}>{review.initials}</Text>
                  </View>
                  <View style={styles.reviewMeta}>
                    <View style={styles.reviewNameRow}>
                      <Text style={styles.reviewName}>{review.reviewerName}</Text>
                      {review.verified && (
                        <View style={styles.verifiedBadge}>
                          <Text style={styles.verifiedBadgeText}>✓ Verified</Text>
                        </View>
                      )}
                    </View>
                    <Stars rating={review.rating} size={13} />
                    <Text style={styles.reviewDate}>{ReviewStore.formatDate(review.date)}</Text>
                  </View>
                </View>
                <Text style={styles.reviewText}>{review.text}</Text>
              </View>
            ))
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  scrollView: { backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.md, paddingTop: 52, paddingBottom: 14,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
  },
  backIcon: { fontSize: 18, color: '#fff', fontWeight: '700' },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#fff' },
  scroll: { paddingBottom: 40 },

  // Rating hero
  ratingHero: { paddingHorizontal: Spacing.md, paddingTop: Spacing.lg, paddingBottom: Spacing.xl, position: 'relative', overflow: 'hidden' },
  ratingHeroDecor: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(245,158,11,0.06)', top: -60, right: -60 },
  ratingHeroContent: { marginBottom: Spacing.lg },
  bigScoreWrap: { flexDirection: 'row', alignItems: 'center', gap: 20, marginBottom: Spacing.lg },
  bigScore: { fontSize: 72, fontWeight: '900', color: '#fff', lineHeight: 76 },
  bigScoreRight: { gap: 6 },
  bigScoreTotal: { fontSize: 13, color: 'rgba(255,255,255,0.5)' },

  // No-reviews hero
  noReviewsHero: { alignItems: 'center', paddingVertical: Spacing.xl, gap: 10 },
  noReviewsHeroIcon: { fontSize: 48 },
  noReviewsHeroTitle: { fontSize: 18, fontWeight: '800', color: '#fff' },
  noReviewsHeroSub: { fontSize: 13, color: 'rgba(255,255,255,0.45)', textAlign: 'center', paddingHorizontal: Spacing.lg },
  barsWrap: { gap: 8 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barStarLabel: { fontSize: 12, color: 'rgba(255,255,255,0.5)', width: 10, textAlign: 'right' },
  barStarIcon: { fontSize: 11, color: '#F59E0B' },
  barTrack: { flex: 1, height: 6, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
  barCount: { fontSize: 11, color: 'rgba(255,255,255,0.4)', width: 22, textAlign: 'right' },
  trustPills: { flexDirection: 'row', gap: 10 },
  trustPill: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6,
    borderRadius: Radius.lg, padding: 10, borderWidth: 1,
  },
  trustPillIcon: { fontSize: 14, fontWeight: '800' },
  trustPillText: { fontSize: 11, fontWeight: '700', flex: 1 },

  // Filters
  filterRow: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.md, gap: 8 },
  filterChip: {
    paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: Radius.full, backgroundColor: '#fff',
    borderWidth: 1.5, borderColor: Colors.border,
    ...Shadow.xs,
  },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterChipText: { fontSize: 13, color: Colors.textSub, fontWeight: '600' },
  filterChipTextActive: { color: '#fff', fontWeight: '700' },

  // Loading
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  // Results header
  resultsHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.md, marginBottom: 12,
  },
  resultsCount: { fontSize: 13, color: Colors.textSub },
  resultsCountNum: { fontWeight: '800', color: Colors.text },

  // Review cards
  reviewCard: {
    backgroundColor: '#fff', borderRadius: Radius.xl,
    marginHorizontal: Spacing.md, marginBottom: 12,
    overflow: 'hidden',
  },
  reviewCardAccent: { height: 3 },
  reviewHeader: { flexDirection: 'row', gap: 12, padding: Spacing.md, paddingBottom: 10 },
  reviewAvatar: {
    width: 46, height: 46, borderRadius: 23,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  reviewAvatarText: { color: '#fff', fontWeight: '900', fontSize: 15 },
  reviewMeta: { flex: 1, gap: 3 },
  reviewNameRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  reviewName: { fontSize: 14, fontWeight: '800', color: Colors.text },
  verifiedBadge: {
    backgroundColor: Colors.secondaryLight, borderRadius: Radius.full,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  verifiedBadgeText: { fontSize: 9, color: Colors.secondary, fontWeight: '800' },
  reviewDate: { fontSize: 11, color: Colors.textLight },
  reviewText: {
    fontSize: 14, color: Colors.textSub, lineHeight: 22,
    paddingHorizontal: Spacing.md, paddingBottom: Spacing.md,
  },

  // Empty
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyIconWrap: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: Colors.borderLight, alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  emptyIcon: { fontSize: 36 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: Colors.text, marginBottom: 6 },
  emptySub: { fontSize: 13, color: Colors.textSub },
});
