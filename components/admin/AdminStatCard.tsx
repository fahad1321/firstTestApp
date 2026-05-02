/**
 * components/admin/AdminStatCard.tsx
 *
 * Compact metric tile used in the admin dashboard stats row.
 * Extracted from the inline `StatCard` / `sc2` definition in dashboard.tsx.
 */

import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { T } from './tokens';

interface AdminStatCardProps {
  icon:   string;
  label:  string;
  value:  string;
  color:  string;
  bg:     string;
  style?: ViewStyle;
}

export function AdminStatCard({ icon, label, value, color, bg, style }: AdminStatCardProps) {
  return (
    <View style={[styles.wrap, style]}>
      <View style={[styles.iconWrap, { backgroundColor: bg }]}>
        <Text style={styles.icon}>{icon}</Text>
      </View>
      <Text style={[styles.value, { color }]}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: T.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: T.border,
    alignItems: 'flex-start',
    gap: 8,
    shadowColor: '#101828',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon:  { fontSize: 18 },
  value: { fontSize: 22, fontWeight: '700', color: T.text, letterSpacing: -0.5 },
  label: { fontSize: 12, color: T.textMuted, fontWeight: '500' },
});
