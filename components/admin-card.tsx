import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

const GRADIENT_MAP: Record<string, string[]> = {
  '#0A84FF': ['#0A84FF', '#0055CC'],
  '#10B981': ['#10B981', '#047857'],
  '#8B5CF6': ['#8B5CF6', '#6D28D9'],
  '#F59E0B': ['#F59E0B', '#D97706'],
  '#EF4444': ['#EF4444', '#DC2626'],
  '#06B6D4': ['#06B6D4', '#0891B2'],
};

export function AdminCard({
  icon, label, value, color, trend, trendLabel,
}: {
  icon: string;
  label: string;
  value: string | number;
  color: string;
  trend?: '+' | '-';
  trendLabel?: string;
}) {
  const gradientColors = (GRADIENT_MAP[color] ?? [color, color]) as [string, string];

  return (
    <View style={styles.outer}>
      <LinearGradient colors={gradientColors} style={styles.card} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <View style={styles.top}>
          <View style={styles.iconWrap}>
            <Text style={styles.icon}>{icon}</Text>
          </View>
          {trend && (
            <View style={[styles.trendPill, {
              backgroundColor: trend === '+' ? 'rgba(255,255,255,0.2)' : 'rgba(239,68,68,0.3)',
            }]}>
              <Text style={styles.trendText}>
                {trend === '+' ? '▲' : '▼'} {trendLabel}
              </Text>
            </View>
          )}
        </View>
        <Text style={styles.value}>
          {typeof value === 'number' ? value.toLocaleString() : value}
        </Text>
        <Text style={styles.label}>{label}</Text>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    flex: 1, minWidth: 150, borderRadius: 20, overflow: 'hidden',
    shadowColor: '#0F172A', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14, shadowRadius: 16, elevation: 6,
  },
  card: { padding: 18 },
  top: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 12,
  },
  iconWrap: {
    width: 42, height: 42, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center', justifyContent: 'center',
  },
  icon: { fontSize: 22 },
  trendPill: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  trendText: { fontSize: 11, fontWeight: '800', color: '#fff' },
  value: { fontSize: 28, fontWeight: '900', color: '#fff', letterSpacing: -0.5, marginBottom: 4 },
  label: { fontSize: 12, color: 'rgba(255,255,255,0.7)', fontWeight: '600' },
});
