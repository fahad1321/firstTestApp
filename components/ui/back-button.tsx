import { TouchableOpacity, StyleSheet, Platform, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';

interface BackButtonProps {
  onPress?: () => void;
  color?: string;
  /** 'light' = white bg (for dark/image headers), 'dark' = card bg (for light headers) */
  variant?: 'light' | 'dark' | 'transparent';
  size?: number;
  style?: ViewStyle;
}

const BG: Record<NonNullable<BackButtonProps['variant']>, string> = {
  light:       'rgba(255,255,255,0.15)',
  dark:        'rgba(15,23,42,0.08)',
  transparent: 'transparent',
};

const BORDER: Record<NonNullable<BackButtonProps['variant']>, string> = {
  light:       'rgba(255,255,255,0.2)',
  dark:        'rgba(15,23,42,0.1)',
  transparent: 'transparent',
};

export function BackButton({
  onPress,
  color = '#fff',
  variant = 'light',
  size = 22,
  style,
}: BackButtonProps) {
  const handlePress = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress ? onPress() : router.back();
  };

  return (
    <TouchableOpacity
      style={[
        styles.btn,
        { backgroundColor: BG[variant], borderColor: BORDER[variant] },
        style,
      ]}
      onPress={handlePress}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
      <Ionicons name="chevron-back" size={size} color={color} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
