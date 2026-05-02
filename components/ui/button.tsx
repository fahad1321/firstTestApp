import { TouchableOpacity, Text, ActivityIndicator, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/colors';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
  accessibilityLabel?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  fullWidth = true,
  style,
  textStyle,
  icon,
  accessibilityLabel,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const variantStyle = getVariantStyle(variant);
  const labelColor = getTextColor(variant);

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[
        styles.base,
        variantStyle,
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={variant === 'outline' || variant === 'ghost' ? Colors.primary : '#fff'} size="small" />
      ) : (
        <>
          {icon}
          <Text style={[styles.text, { color: labelColor }, icon ? { marginLeft: 8 } : {}, textStyle]}>
            {label}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}

function getVariantStyle(variant: Variant): ViewStyle {
  if (variant === 'secondary') return { backgroundColor: Colors.secondary };
  if (variant === 'outline') return { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: Colors.primary };
  if (variant === 'ghost') return { backgroundColor: 'transparent' };
  if (variant === 'danger') return { backgroundColor: Colors.danger, shadowColor: Colors.danger, shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 3 };
  return { backgroundColor: Colors.primary, shadowColor: Colors.primary, shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 };
}

function getTextColor(variant: Variant): string {
  if (variant === 'outline' || variant === 'ghost') return Colors.primary;
  return '#fff';
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.lg,
    minHeight: 52,
  },
  fullWidth: { width: '100%' },
  disabled: { opacity: 0.45 },
  text: { fontSize: 15, fontWeight: '600' },
});
