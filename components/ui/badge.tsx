import { View, Text, StyleSheet } from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/colors';

type BadgeType = 'verified' | 'urgent' | 'new' | 'hot' | 'rent' | 'sale' | 'reduced';

const CONFIG: Record<BadgeType, { label: string; bg: string; color: string; icon: string }> = {
  verified: { label: 'Verified', bg: Colors.secondaryLight, color: Colors.secondary, icon: '✓' },
  urgent:   { label: 'Urgent Sale', bg: '#FEE2E2', color: Colors.danger, icon: '🔥' },
  new:      { label: 'New', bg: Colors.primaryLight, color: Colors.primary, icon: '✨' },
  hot:      { label: 'Hot Deal', bg: Colors.warningLight, color: Colors.warning, icon: '⚡' },
  rent:     { label: 'For Rent', bg: '#EDE9FE', color: '#7C3AED', icon: '🔑' },
  sale:     { label: 'For Sale', bg: Colors.primaryLight, color: Colors.primary, icon: '🏷️' },
  reduced:  { label: 'Price Drop', bg: '#FEE2E2', color: Colors.danger, icon: '↓' },
};

export function Badge({ type, small = false }: { type: BadgeType; small?: boolean }) {
  const cfg = CONFIG[type];
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }, small && styles.small]}>
      <Text style={[styles.icon, small && styles.smallIcon]}>{cfg.icon}</Text>
      <Text style={[styles.label, { color: cfg.color }, small && styles.smallLabel]}>{cfg.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    gap: 4,
    alignSelf: 'flex-start',
  },
  small: { paddingHorizontal: 8, paddingVertical: 3 },
  icon: { fontSize: 12 },
  smallIcon: { fontSize: 10 },
  label: { fontSize: 12, fontWeight: '700' },
  smallLabel: { fontSize: 10 },
});
