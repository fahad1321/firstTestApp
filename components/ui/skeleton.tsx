import { useEffect, useRef } from 'react';
import { Animated, View, StyleSheet, ViewStyle } from 'react-native';
import { Colors, Radius, useTheme } from '@/constants/colors';

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function Skeleton({ width = '100%', height = 16, borderRadius = Radius.sm, style }: SkeletonProps) {
  const shimmer = useRef(new Animated.Value(0)).current;
  const theme = useTheme();

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(shimmer, { toValue: 0, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, [shimmer]);

  const opacity = shimmer.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0.9] });

  return (
    <Animated.View
      style={[
        styles.skeleton,
        { width: width as any, height, borderRadius, opacity, backgroundColor: theme.border },
        style,
      ]}
    />
  );
}

export function PropertyCardSkeleton() {
  const theme = useTheme();
  return (
    <View style={[styles.cardSkeleton, { backgroundColor: theme.bgCard }]}>
      <Skeleton height={200} borderRadius={0} />
      <View style={styles.cardSkeletonBody}>
        <Skeleton height={22} width="40%" />
        <Skeleton height={16} width="70%" style={{ marginTop: 8 }} />
        <Skeleton height={14} width="55%" style={{ marginTop: 6 }} />
        <View style={styles.metaRow}>
          <Skeleton height={14} width={60} />
          <Skeleton height={14} width={60} />
          <Skeleton height={14} width={60} />
        </View>
      </View>
    </View>
  );
}

export function AgentCardSkeleton() {
  const theme = useTheme();
  return (
    <View style={[styles.agentSkeleton, { backgroundColor: theme.bgCard }]}>
      <Skeleton width={52} height={52} borderRadius={26} />
      <View style={{ flex: 1, gap: 6 }}>
        <Skeleton height={16} width="60%" />
        <Skeleton height={12} width="40%" />
        <Skeleton height={12} width="80%" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: { backgroundColor: Colors.border },
  cardSkeleton: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    marginBottom: 16,
  },
  cardSkeletonBody: { padding: 16, gap: 4 },
  metaRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
  agentSkeleton: {
    flexDirection: 'row', gap: 12, alignItems: 'center',
    backgroundColor: Colors.bgCard, borderRadius: Radius.lg,
    padding: 16, marginBottom: 10,
  },
});
