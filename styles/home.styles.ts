import { StyleSheet, Platform } from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/colors';

export const homeStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll:    { paddingBottom: 20 },

  // Sticky header
  stickyHeader:      { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100, backgroundColor: Colors.bgDark },
  stickyHeaderInner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: 10 },
  stickyBrand:       { fontSize: 18, fontWeight: '700', color: '#fff', letterSpacing: -0.3 },

  // Hero
  hero:           { paddingHorizontal: Spacing.md, paddingBottom: Spacing.xxl },
  heroHeader:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: Spacing.md, marginBottom: Spacing.lg },
  heroGreeting:   { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginBottom: 2 },
  heroName:       { fontSize: 16, fontWeight: '700', color: '#fff' },
  heroHeaderRight:{ flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroAvatar:     { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.25)' },
  heroAvatarText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  heroTitle:      { fontSize: 32, fontWeight: '800', color: '#fff', lineHeight: 40, marginBottom: 8, letterSpacing: -0.5 },
  heroSub:        { fontSize: 14, color: 'rgba(255,255,255,0.6)', lineHeight: 22, marginBottom: Spacing.lg },

  // Pending / Premium banners
  pendingBanner:      { flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: 'rgba(245,158,11,0.15)', borderRadius: Radius.lg, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(245,158,11,0.3)' },
  pendingBannerIcon:  { fontSize: 16 },
  pendingBannerTitle: { fontSize: 13, fontWeight: '700', color: '#FCD34D', marginBottom: 2 },
  pendingBannerText:  { fontSize: 11, color: 'rgba(255,255,255,0.6)', lineHeight: 16 },
  premiumBanner:      { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(245,158,11,0.18)', borderRadius: Radius.full, paddingHorizontal: 14, paddingVertical: 7, alignSelf: 'flex-start', marginBottom: 12, borderWidth: 1, borderColor: 'rgba(245,158,11,0.35)' },
  premiumBannerIcon:  { fontSize: 13 },
  premiumBannerText:  { fontSize: 12, fontWeight: '600', color: '#FCD34D' },

  // Search
  searchBar:        { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: Radius.xl, paddingHorizontal: Spacing.md, paddingVertical: 14, marginBottom: 12, gap: 10 },
  searchLeft:       { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  searchIcon:       { fontSize: 16 },
  searchPlaceholder:{ fontSize: 14, color: Colors.textLight, flex: 1 },
  searchFilter:     { backgroundColor: Colors.primaryLight, borderRadius: Radius.md, padding: 8 },
  searchFilterIcon: { fontSize: 15 },
  locationRow:      { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: Radius.lg, paddingHorizontal: 14, paddingVertical: 10 },
  locationIcon:     { fontSize: 14 },
  locationText:     { fontSize: 13, color: '#fff', fontWeight: '600' },
  locationChevron:  { fontSize: 11, color: 'rgba(255,255,255,0.55)' },
  locationDivider:  { width: 1, height: 14, backgroundColor: 'rgba(255,255,255,0.18)', marginHorizontal: 4 },
  locationRange:    { fontSize: 13, color: 'rgba(255,255,255,0.7)' },

  // Stats — floated card row below hero, no negative margin hack
  statsRow:  { flexDirection: 'row', gap: 10, paddingHorizontal: Spacing.md, paddingTop: Spacing.md, marginBottom: Spacing.lg },
  statCard:  { flex: 1, backgroundColor: '#fff', borderRadius: Radius.lg, padding: 14, alignItems: 'center', gap: 3 },
  statIcon:  { fontSize: 18, marginBottom: 2 },
  statValue: { fontSize: 15, fontWeight: '700', color: Colors.primary },
  statLabel: { fontSize: 10, color: Colors.textSub, fontWeight: '500' },

  // Section
  section:       { paddingHorizontal: Spacing.md, marginBottom: Spacing.lg },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  sectionTitle:  { fontSize: 17, fontWeight: '700', color: Colors.text, letterSpacing: -0.2 },
  sectionSub:    { fontSize: 12, color: Colors.textSub, marginTop: 2 },
  sectionSub2:   { fontSize: 12, color: Colors.textSub, fontWeight: '500', marginTop: 2 },
  seeAll:        { fontSize: 13, color: Colors.primary, fontWeight: '600', marginTop: 4 },

  // Categories
  categoryScroll: { gap: 10, paddingRight: Spacing.md, paddingBottom: 6 },

  // City chips
  cityScroll:        { gap: 8, paddingRight: Spacing.md, paddingTop: 10, paddingBottom: 4 },
  cityChip:          { paddingHorizontal: 14, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: Colors.borderLight, borderWidth: 1, borderColor: Colors.border },
  cityChipActive:    { backgroundColor: Colors.primary, borderColor: Colors.primary },
  cityChipText:      { fontSize: 13, fontWeight: '600', color: Colors.textSub },
  cityChipTextActive:{ color: '#fff', fontWeight: '700' },

  // Featured scroll
  featuredScroll: { gap: 14, paddingRight: Spacing.md },

  // Map banner
  mapBanner:        { marginHorizontal: Spacing.md, borderRadius: Radius.xl, overflow: 'hidden', marginBottom: Spacing.lg },
  mapBannerGradient:{ flexDirection: 'row', alignItems: 'center', padding: Spacing.md, gap: 12 },
  mapBannerLeft:    { flex: 1 },
  mapBannerTitle:   { fontSize: 15, fontWeight: '700', color: '#fff', marginBottom: 3 },
  mapBannerSub:     { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginBottom: 10 },
  mapBannerBtn:     { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: Radius.full, paddingHorizontal: 14, paddingVertical: 6, alignSelf: 'flex-start', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' },
  mapBannerBtnText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  mapBannerEmoji:   { fontSize: 48 },

  // Agent banner
  agentBanner:          { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: Radius.xl, padding: Spacing.md, marginHorizontal: Spacing.md },
  agentBannerAvatars:   { flexDirection: 'row' },
  agentBannerAvatar:    { width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  agentBannerAvatarText:{ color: '#fff', fontSize: 10, fontWeight: '700' },
  agentBannerText:      { flex: 1 },
  agentBannerTitle:     { fontSize: 14, fontWeight: '700', color: Colors.text },
  agentBannerSub:       { fontSize: 12, color: Colors.textSub, marginTop: 2 },
  agentBannerArrow:     { fontSize: 18, color: Colors.primary },

  // Empty state
  emptyState: { alignItems: 'center', paddingVertical: Spacing.xl, backgroundColor: Colors.borderLight, borderRadius: Radius.xl, marginBottom: Spacing.md },
  emptyIcon:  { fontSize: 36, marginBottom: 10 },
  emptyText:  { fontSize: 14, color: Colors.textSub, textAlign: 'center', marginBottom: 14 },
  emptyBtn:   { backgroundColor: Colors.primary, borderRadius: Radius.full, paddingHorizontal: 20, paddingVertical: 9 },
  emptyBtnText:{ color: '#fff', fontSize: 13, fontWeight: '600' },

  // Location picker modal
  modalOverlay:       { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,23,42,0.55)' },
  locationModal:      { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingBottom: 32, paddingTop: 12, elevation: 20 },
  locationModalHandle:{ width: 36, height: 4, borderRadius: 2, backgroundColor: Colors.border, alignSelf: 'center', marginBottom: 16 },
  locationModalTitle: { fontSize: 17, fontWeight: '700', color: Colors.text, paddingHorizontal: Spacing.md, marginBottom: 4 },
  locationModalSub:   { fontSize: 13, color: Colors.textSub, paddingHorizontal: Spacing.md, marginBottom: 16 },
  cityItem:           { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.md, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  cityItemActive:     { backgroundColor: Colors.primaryGhost },
  cityItemLeft:       { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cityItemIcon:       { fontSize: 20 },
  cityItemName:       { fontSize: 14, fontWeight: '600', color: Colors.text },
  cityItemNameActive: { color: Colors.primary, fontWeight: '700' },
  cityItemRange:      { fontSize: 12, color: Colors.textSub, marginTop: 1 },
  cityItemCheck:      { fontSize: 16, color: Colors.primary, fontWeight: '700' },
});
