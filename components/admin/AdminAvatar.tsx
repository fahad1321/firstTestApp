/**
 * components/admin/AdminAvatar.tsx
 *
 * Initials-based avatar with a colour derived from the item index.
 * Extracted from the inline `Avatar` / `av` definition in dashboard.tsx.
 */

import { StyleSheet, Text, View } from 'react-native';
import { AVATAR_COLORS } from './tokens';

interface AdminAvatarProps {
  name:   string;
  index:  number;
  size?:  number;
}

export function AdminAvatar({ name, index, size = 36 }: AdminAvatarProps) {
  const color  = AVATAR_COLORS[index % AVATAR_COLORS.length];
  const radius = size * 0.28;
  return (
    <View style={[
      styles.wrap,
      { width: size, height: size, borderRadius: radius, backgroundColor: color + '18' },
    ]}>
      <Text style={[styles.txt, { color, fontSize: size * 0.4 }]}>
        {name[0]?.toUpperCase() ?? '?'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  txt:  { fontWeight: '700' },
});
