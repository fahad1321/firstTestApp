/**
 * components/admin/AdminStatusBadge.tsx
 *
 * Dot + label pill for user/property/deal status.
 * Extracted from the inline `StatusBadge` / `sb` definition in dashboard.tsx.
 */

import { StyleSheet, Text, View } from 'react-native';
import { T } from './tokens';

interface StatusConfig {
  bg:   string;
  text: string;
  dot:  string;
}

const STATUS_MAP: Record<string, StatusConfig> = {
  active:      { bg: T.greenBg,   text: '#027A48', dot: T.green   },
  pending:     { bg: T.amberBg,   text: '#B54708', dot: T.amber   },
  blocked:     { bg: T.redBg,     text: '#B42318', dot: T.red     },
  approved:    { bg: T.greenBg,   text: '#027A48', dot: T.green   },
  rejected:    { bg: T.redBg,     text: '#B42318', dot: T.red     },
  Inquiry:     { bg: T.primaryBg, text: '#1D4ED8', dot: T.primary },
  Visit:       { bg: T.amberBg,   text: '#B54708', dot: T.amber   },
  Negotiation: { bg: T.purpleBg,  text: '#5B21B6', dot: T.purple  },
  Completed:   { bg: T.greenBg,   text: '#027A48', dot: T.green   },
  Cancelled:   { bg: T.redBg,     text: '#B42318', dot: T.red     },
};

const FALLBACK: StatusConfig = { bg: '#F2F4F7', text: T.textSub, dot: T.textMuted };

interface AdminStatusBadgeProps {
  status: string;
}

export function AdminStatusBadge({ status }: AdminStatusBadgeProps) {
  const c = STATUS_MAP[status] ?? FALLBACK;
  return (
    <View style={[styles.wrap, { backgroundColor: c.bg }]}>
      <View style={[styles.dot, { backgroundColor: c.dot }]} />
      <Text style={[styles.txt, { color: c.text }]} numberOfLines={1}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  txt: { fontSize: 11, fontWeight: '600' },
});
