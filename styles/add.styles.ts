import { StyleSheet } from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/colors';

export const addStyles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  header: { paddingHorizontal: Spacing.md, paddingTop: Spacing.md, paddingBottom: 8 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.text, letterSpacing: -0.3 },
  headerSub: { fontSize: 13, color: Colors.textSub, marginTop: 2 },

  stepRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: Spacing.md },
  stepItem: { flexDirection: 'row', alignItems: 'center' },
  stepCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.borderLight, borderWidth: 2, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  stepCircleActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  stepCircleDone: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  stepNum: { fontSize: 13, fontWeight: '700', color: Colors.textSub },
  stepNumActive: { color: Colors.primary },
  stepCheck: { fontSize: 14, color: '#fff', fontWeight: '700' },
  stepLabel: { fontSize: 11, color: Colors.textSub, marginLeft: 6, fontWeight: '500' },
  stepLabelActive: { color: Colors.primary, fontWeight: '700' },
  stepLine: { width: 32, height: 2, backgroundColor: Colors.border, marginHorizontal: 4 },
  stepLineActive: { backgroundColor: Colors.primary },

  scroll: { padding: Spacing.md, paddingBottom: 20 },
  formSection: { gap: 0 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: Spacing.md },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: Colors.text, marginBottom: 8, marginTop: 4 },

  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: Spacing.md },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: '#fff', borderWidth: 1.5, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 13, color: Colors.textSub, fontWeight: '500' },
  chipTextActive: { color: '#fff', fontWeight: '600' },

  row: { flexDirection: 'row', gap: 12 },

  uploadHint: { fontSize: 13, color: Colors.textSub, marginBottom: Spacing.md },

  uploadMain: {
    width: '100%', height: 180, borderRadius: Radius.lg,
    borderWidth: 2, borderColor: Colors.border, borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.borderLight, marginBottom: Spacing.md,
  },
  uploadIcon:  { fontSize: 36, marginBottom: 8 },
  uploadLabel: { fontSize: 14, fontWeight: '600', color: Colors.text },
  uploadSub:   { fontSize: 12, color: Colors.textSub, marginTop: 2 },

  coverWrap: {
    width: '100%', height: 200, borderRadius: Radius.lg,
    overflow: 'hidden', marginBottom: Spacing.md, position: 'relative',
  },
  coverImage:      { width: '100%', height: '100%' },
  coverBadge: {
    position: 'absolute', top: 10, left: 10,
    backgroundColor: Colors.primary, borderRadius: Radius.full,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  coverBadgeText:  { color: '#fff', fontSize: 11, fontWeight: '700' },
  removeBtn: {
    position: 'absolute', top: 10, right: 10,
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center', justifyContent: 'center',
  },
  removeBtnText:   { color: '#fff', fontSize: 14, fontWeight: '700' },
  changeCoverBtn: {
    position: 'absolute', bottom: 10, right: 10,
    backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: Radius.full,
    paddingHorizontal: 12, paddingVertical: 5,
  },
  changeCoverText: { color: '#fff', fontSize: 12, fontWeight: '600' },

  thumbGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: Spacing.md },
  thumbWrap: {
    width: '30%', aspectRatio: 1,
    borderRadius: Radius.md, overflow: 'hidden', position: 'relative',
  },
  thumbImage:      { width: '100%', height: '100%' },
  thumbRemove: {
    position: 'absolute', top: 4, right: 4,
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center', justifyContent: 'center',
  },
  thumbRemoveText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  thumbAdd: {
    width: '30%', aspectRatio: 1,
    borderRadius: Radius.md, borderWidth: 2,
    borderColor: Colors.border, borderStyle: 'dashed',
    backgroundColor: Colors.borderLight,
    alignItems: 'center', justifyContent: 'center',
  },
  thumbAddIcon:  { fontSize: 22, color: Colors.textSub },
  thumbAddLabel: { fontSize: 10, color: Colors.textSub, marginTop: 2, fontWeight: '600' },

  addMoreBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: Colors.borderLight, borderRadius: Radius.lg,
    padding: 14, marginBottom: Spacing.md,
    borderWidth: 1.5, borderColor: Colors.border,
  },
  addMoreIcon: { fontSize: 20 },
  addMoreText: { fontSize: 13, color: Colors.textSub, fontWeight: '600' },

  progressWrap:  { marginBottom: Spacing.md },
  progressTrack: {
    height: 6, backgroundColor: Colors.borderLight,
    borderRadius: 3, overflow: 'hidden', marginBottom: 8,
  },
  progressFill:  { height: '100%', backgroundColor: Colors.primary, borderRadius: 3 },
  progressRow:   { flexDirection: 'row', alignItems: 'center', gap: 8 },
  progressText:  { fontSize: 12, color: Colors.textSub, fontWeight: '600' },

  pendingNotice: { flexDirection: 'row', gap: 12, backgroundColor: '#FFFBEB', borderRadius: Radius.lg, padding: Spacing.md, borderWidth: 1, borderColor: '#FDE68A', marginBottom: Spacing.md },
  pendingNoticeIcon: { fontSize: 22 },
  pendingNoticeTitle: { fontSize: 13, fontWeight: '700', color: '#92400E', marginBottom: 4 },
  pendingNoticeText: { fontSize: 12, color: '#92400E', lineHeight: 18 },

  errorText: { fontSize: 13, color: Colors.danger, textAlign: 'center', marginBottom: 8 },

  footer: { flexDirection: 'row', gap: 12, padding: Spacing.md, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: Colors.border },

  successContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  successIcon: { width: 110, height: 110, borderRadius: 55, backgroundColor: '#FFFBEB', alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.lg, borderWidth: 2, borderColor: '#FDE68A' },
  successTitle: { fontSize: 22, fontWeight: '700', color: Colors.text, marginBottom: 10 },
  successSub: { fontSize: 14, color: Colors.textSub, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.lg },
  pendingBadge: { color: '#D97706', fontWeight: '800', backgroundColor: '#FEF3C7' },
  stepsCard: { backgroundColor: '#fff', borderRadius: Radius.xl, padding: Spacing.md, width: '100%', gap: 12, borderWidth: 1, borderColor: Colors.borderLight },
  stepCardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepCardIcon: { fontSize: 20 },
  stepCardText: { fontSize: 14, color: Colors.text, fontWeight: '500' },
});
