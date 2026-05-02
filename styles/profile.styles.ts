import { StyleSheet } from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/colors';

export const profileStyles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#0A0F1E' },
  scroll: { backgroundColor: Colors.bg },

  // Sticky header
  stickyHeader:    { zIndex: 100 },
  stickyHeaderBg:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.md, paddingTop: 48, paddingBottom: 12 },
  stickyTitle:     { fontSize: 20, fontWeight: '700', color: '#fff', letterSpacing: -0.3 },
  stickyActions:   { flexDirection: 'row', gap: 8 },
  stickyBtn:       { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', position: 'relative' },

  // Hero
  heroBanner:  { paddingHorizontal: Spacing.md, paddingTop: Spacing.lg, paddingBottom: Spacing.xl, position: 'relative', overflow: 'hidden' },
  heroCircle1: { position: 'absolute', width: 280, height: 280, borderRadius: 140, backgroundColor: 'rgba(10,132,255,0.06)', top: -80, right: -60 },
  heroCircle2: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(139,92,246,0.05)', bottom: -40, left: -60 },
  heroContent: { alignItems: 'center' },

  // Avatar
  avatarSection:    { position: 'relative', marginBottom: Spacing.md },
  avatarRing:       { width: 96, height: 96, borderRadius: 48, borderWidth: 2, borderColor: 'rgba(10,132,255,0.4)', padding: 3, position: 'relative' },
  avatar:           { width: '100%', height: '100%', borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  avatarImage:      { width: '100%', height: '100%', borderRadius: 44 },
  avatarText:       { fontSize: 32, fontWeight: '700', color: '#fff' },
  onlineBadge:      { position: 'absolute', bottom: 4, right: 4, width: 16, height: 16, borderRadius: 8, backgroundColor: Colors.textLight, borderWidth: 2.5, borderColor: '#0F172A' },
  onlineBadgeActive:{ backgroundColor: Colors.secondary },
  editAvatarBtn:    { position: 'absolute', bottom: -4, right: -4, backgroundColor: Colors.primary, borderRadius: 14, width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#0F172A' },
  editAvatarIcon:   { fontSize: 13 },

  heroName:    { fontSize: 24, fontWeight: '700', color: '#fff', marginBottom: 10, letterSpacing: -0.4 },
  heroTagRow:  { flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', marginBottom: 14 },
  roleTag:     { backgroundColor: 'rgba(10,132,255,0.2)', borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: 'rgba(10,132,255,0.35)' },
  roleTagText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  onlineTag:   { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(16,185,129,0.15)', borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: 'rgba(16,185,129,0.3)' },
  onlineDot:   { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.secondary },
  onlineTagText:{ fontSize: 11, color: Colors.secondary, fontWeight: '600' },

  contactPills:      { flexDirection: 'row', gap: 8, marginBottom: 14, flexWrap: 'wrap', justifyContent: 'center' },
  contactPill:       { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  contactPillIcon:   { fontSize: 12 },
  contactPillText:   { fontSize: 12, color: 'rgba(255,255,255,0.65)', fontWeight: '500' },
  contactInfoRow:    { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: Radius.lg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', overflow: 'hidden', width: '100%' },
  contactInfoItem:   { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 },
  contactInfoIcon:   { fontSize: 14 },
  contactInfoText:   { fontSize: 12, color: 'rgba(255,255,255,0.55)', flex: 1 },
  contactInfoDivider:{ width: 1, height: 36, backgroundColor: 'rgba(255,255,255,0.08)' },

  // Stats
  statsGrid:    { flexDirection: 'row', gap: 10, paddingHorizontal: Spacing.md, marginTop: Spacing.md, marginBottom: Spacing.md },
  statCard:     { flex: 1, backgroundColor: '#fff', borderRadius: Radius.xl, padding: 12, alignItems: 'center', gap: 4 },
  statIconWrap: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  statIcon:     { fontSize: 18 },
  statValue:    { fontSize: 18, fontWeight: '700' },
  statLabel:    { fontSize: 10, color: Colors.textSub, fontWeight: '500' },

  // Verification card
  verifyCard:            { marginHorizontal: Spacing.md, borderRadius: Radius.xl, overflow: 'hidden', marginBottom: Spacing.md, borderWidth: 1, borderColor: 'rgba(10,132,255,0.2)' },
  verifyCardGradient:    { padding: Spacing.md },
  verifyCardHeader:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  verifyCardLeft:        {},
  verifyCardTitle:       { fontSize: 15, fontWeight: '700', color: Colors.text, marginBottom: 2 },
  verifyCardSub:         { fontSize: 12, color: Colors.textSub },
  verifyUpgradeBtn:      { backgroundColor: Colors.primary, borderRadius: Radius.full, paddingHorizontal: 14, paddingVertical: 6 },
  verifyUpgradeBtnText:  { fontSize: 12, color: '#fff', fontWeight: '700' },
  verifyProgressTrack:   { height: 4, backgroundColor: Colors.borderLight, borderRadius: 2, overflow: 'hidden', marginBottom: 16 },
  verifyProgressFill:    { height: '100%', borderRadius: 2 },
  verifySteps:           { flexDirection: 'row' },
  verifyStep:            { flex: 1, alignItems: 'center', gap: 4 },
  verifyStepDot:         { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  verifyStepDotDone:     { backgroundColor: Colors.secondary },
  verifyStepDotPending:  { backgroundColor: Colors.borderLight, borderWidth: 2, borderColor: Colors.border },
  verifyStepDotText:     { fontSize: 12, fontWeight: '700', color: '#fff' },
  verifyStepLabel:       { fontSize: 11, fontWeight: '700', color: Colors.text },
  verifyStepLabelPending:{ color: Colors.textLight },
  verifyStepSub:         { fontSize: 9, fontWeight: '600' },
  verifyStepSubDone:     { color: Colors.secondary },
  verifyStepSubPending:  { color: Colors.textLight },

  // Upgrade banner
  upgradeBanner:        { marginHorizontal: Spacing.md, borderRadius: Radius.xl, overflow: 'hidden', marginBottom: Spacing.lg },
  upgradeBannerGradient:{ flexDirection: 'row', alignItems: 'center', padding: Spacing.md, position: 'relative' },
  upgradeBannerDecor:   { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.06)', top: -60, right: -40 },
  upgradeBannerLeft:    { flex: 1 },
  upgradeBannerBadge:   { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.7)', letterSpacing: 1, marginBottom: 4 },
  upgradeBannerTitle:   { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 3 },
  upgradeBannerSub:     { fontSize: 11, color: 'rgba(255,255,255,0.65)', lineHeight: 16 },
  upgradeBannerBtn:     { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: Radius.lg, paddingHorizontal: 16, paddingVertical: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  upgradeBannerBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  // Menu
  menuSection:     { paddingHorizontal: Spacing.md, marginBottom: Spacing.md },
  menuSectionTitle:{ fontSize: 11, fontWeight: '600', color: Colors.textLight, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 8 },
  menuCard:        { backgroundColor: '#fff', borderRadius: Radius.xl, overflow: 'hidden' },
  menuItem:        { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: Spacing.md, paddingVertical: 14 },
  menuItemBorder:  { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  menuIconWrap:    { width: 42, height: 42, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  menuIcon:        { fontSize: 20 },
  menuTextWrap:    { flex: 1 },
  menuLabel:       { fontSize: 14, fontWeight: '600', color: Colors.text },
  menuSub:         { fontSize: 11, color: Colors.textSub, marginTop: 1 },
  menuRight:       { flexDirection: 'row', alignItems: 'center', gap: 8 },
  menuBadge:       { minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  menuBadgeText:   { fontSize: 10, color: '#fff', fontWeight: '700' },
  menuChevron:     { fontSize: 22, color: Colors.textLight, fontWeight: '300' },
  adminBadge:      { backgroundColor: '#0F172A', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: '#0A84FF40' },
  adminBadgeText:  { fontSize: 9, fontWeight: '700', color: '#0A84FF', letterSpacing: 0.8 },

  // Sign out
  signOutBtn:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginHorizontal: Spacing.md, backgroundColor: '#fff', borderRadius: Radius.xl, paddingVertical: 14, borderWidth: 1.5, borderColor: Colors.danger + '30' },
  signOutIcon: { fontSize: 18 },
  signOutText: { fontSize: 15, fontWeight: '700', color: Colors.danger },
  version:     { textAlign: 'center', fontSize: 11, color: Colors.textLight, marginTop: Spacing.md },
});
