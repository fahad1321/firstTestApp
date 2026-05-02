/**
 * components/admin/AdminCard.tsx
 *
 * White surface card with border + shadow — the standard admin panel container.
 * Extracted from the inline `Card` / `cd` definition in dashboard.tsx.
 *
 * Also exports AdminSectionHead — the title/subtitle/view-all row used at the
 * top of every card section (extracted from inline `SectionHead` / `sh`).
 */

import { ReactNode } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { T } from './tokens';

// ── AdminCard ─────────────────────────────────────────────────────────────────

interface AdminCardProps {
  children: ReactNode;
  style?:   ViewStyle;
}

export function AdminCard({ children, style }: AdminCardProps) {
  return <View style={[styles.card, style]}>{children}</View>;
}

// ── AdminSectionHead ──────────────────────────────────────────────────────────

interface AdminSectionHeadProps {
  title:  string;
  sub?:   string;
  /** Expo Router href — renders a "View all →" link when provided. */
  route?: string;
}

export function AdminSectionHead({ title, sub, route }: AdminSectionHeadProps) {
  return (
    <View style={styles.headRow}>
      <View style={styles.headLeft}>
        <Text style={styles.headTitle} numberOfLines={1}>{title}</Text>
        {sub ? <Text style={styles.headSub} numberOfLines={1}>{sub}</Text> : null}
      </View>
      {route ? (
        <TouchableOpacity onPress={() => router.push(route as any)} activeOpacity={0.7}>
          <Text style={styles.headLink}>View all →</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: T.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: T.border,
    shadowColor: '#101828',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    gap: 8,
  },
  headLeft: { flex: 1, minWidth: 0 },
  headTitle: { fontSize: 15, fontWeight: '700', color: T.text, letterSpacing: -0.2 },
  headSub:   { fontSize: 12, color: T.textMuted, marginTop: 2 },
  headLink:  { fontSize: 12, fontWeight: '600', color: T.primary, paddingTop: 2 },
});
