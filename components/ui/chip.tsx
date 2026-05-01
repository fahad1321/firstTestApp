import { TouchableOpacity, Text, StyleSheet, ViewStyle } from 'react-native';

import { Colors, Radius, useTheme } from '@/constants/colors';

interface ChipProps {
  label: string;
  active?: boolean;
  onPress?: () => void;
  icon?: string;
  style?: ViewStyle;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'filled' | 'outline';
}

export function Chip({
  label,
  active = false,
  onPress,
  icon,
  style,
  size = 'md',
  variant = 'default',
}: ChipProps) {
  const theme = useTheme();
  const isSm = size === 'sm';
  const isLg = size === 'lg';
  const isFilled = variant === 'filled';

  const bgColor = active
    ? isFilled ? Colors.primary : Colors.primaryGhost
    : isFilled ? theme.borderLight : theme.bgCard;

  const textColor = active
    ? isFilled ? '#fff' : Colors.primary
    : theme.textSub;

  const borderColor = active ? Colors.primary : theme.border;

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={[
        styles.chip,
        isSm && styles.sm,
        isLg && styles.lg,
        { backgroundColor: bgColor, borderColor },
        style,
      ]}>
      {icon ? <Text style={[styles.icon, isSm && styles.iconSm]}>{icon}</Text> : null}
      <Text style={[
        styles.label,
        { color: textColor },
        active && styles.labelActive,
        isSm && styles.labelSm,
        isLg && styles.labelLg,
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    alignSelf: 'flex-start',
  },
  sm: { paddingHorizontal: 10, paddingVertical: 5 },
  lg: { paddingHorizontal: 18, paddingVertical: 11 },
  icon: { fontSize: 14 },
  iconSm: { fontSize: 11 },
  label: { fontSize: 13, fontWeight: '600' },
  labelActive: { fontWeight: '800' },
  labelSm: { fontSize: 11 },
  labelLg: { fontSize: 15 },
});

