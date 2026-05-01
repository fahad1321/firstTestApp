import { View, Text, StyleSheet } from 'react-native';
import { Colors, Radius } from '@/constants/colors';

export type VerificationLevel = 'basic' | 'advanced' | 'premium' | 'trusted';

const CONFIG = {
  basic: {
    icon: '✓',
    label: 'Verified',
    bg: '#E6F4FE',
    color: Colors.primary,
    border: Colors.primary + '40',
  },
  advanced: {
    icon: '✓✓',
    label: 'ID Verified',
    bg: '#EDE9FE',
    color: '#7C3AED',
    border: '#7C3AED40',
  },
  premium: {
    icon: '★',
    label: 'Premium',
    bg: '#FEF3C7',
    color: '#D97706',
    border: '#D9770640',
  },
  trusted: {
    icon: '🛡',
    label: 'Trusted Seller',
    bg: '#D1FAE5',
    color: Colors.secondary,
    border: Colors.secondary + '40',
  },
};

interface TrustBadgeProps {
  level: VerificationLevel;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export function TrustBadge({ level, size = 'md', showLabel = true }: TrustBadgeProps) {
  const cfg = CONFIG[level] ?? CONFIG['basic']; // fallback prevents crash on invalid level
  const isLg = size === 'lg';
  const isSm = size === 'sm';

  return (
    <View style={[
      styles.badge,
      { backgroundColor: cfg.bg, borderColor: cfg.border },
      isLg && styles.lg,
      isSm && styles.sm,
    ]}>
      <Text style={[styles.icon, { color: cfg.color }, isLg && styles.iconLg, isSm && styles.iconSm]}>
        {cfg.icon}
      </Text>
      {showLabel && (
        <Text style={[styles.label, { color: cfg.color }, isLg && styles.labelLg, isSm && styles.labelSm]}>
          {cfg.label}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: Radius.full, borderWidth: 1,
    alignSelf: 'flex-start',
  },
  sm: { paddingHorizontal: 7, paddingVertical: 2 },
  lg: { paddingHorizontal: 14, paddingVertical: 7 },
  icon: { fontSize: 11, fontWeight: '800' },
  iconSm: { fontSize: 9 },
  iconLg: { fontSize: 14 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.2 },
  labelSm: { fontSize: 9 },
  labelLg: { fontSize: 13 },
});
