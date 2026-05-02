/**
 * components/ui/notification-bell.tsx
 *
 * Bell icon button with an animated unread-count badge.
 *
 * Props:
 *   count       — unread notification count (0 hides the badge)
 *   onPress     — tap handler (defaults to router.push('/notifications'))
 *   color       — icon colour (default white, suits dark headers)
 *   size        — Ionicons size (default 22)
 *   badgeLimit  — max number shown before "+" suffix (default 99)
 */

import { useEffect, useRef } from 'react';
import {
  Animated, Platform, StyleSheet,
  Text, TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';

interface NotificationBellProps {
  count?:      number;
  onPress?:    () => void;
  color?:      string;
  size?:       number;
  badgeLimit?: number;
}

export function NotificationBell({
  count      = 0,
  onPress,
  color      = '#fff',
  size       = 22,
  badgeLimit = 99,
}: NotificationBellProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const prevCount = useRef(count);

  // Pulse the badge whenever a new notification arrives
  useEffect(() => {
    if (count > prevCount.current) {
      Animated.sequence([
        Animated.spring(scaleAnim, { toValue: 1.45, tension: 300, friction: 8, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1,    tension: 200, friction: 6, useNativeDriver: true }),
      ]).start();
    }
    prevCount.current = count;
  }, [count, scaleAnim]);

  const handlePress = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress ? onPress() : router.push('/notifications');
  };

  const badgeLabel = count > badgeLimit ? `${badgeLimit}+` : String(count);

  return (
    <TouchableOpacity
      style={styles.btn}
      onPress={handlePress}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={count === 0 ? 'Notifications' : `Notifications, ${count} unread`}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>

      <Ionicons name="notifications-outline" size={size} color={color} />

      {count > 0 && (
        <Animated.View style={[styles.badge, { transform: [{ scale: scaleAnim }] }]}>
          <Text style={styles.badgeText}>{badgeLabel}</Text>
        </Animated.View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#0F172A',
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '700',
    lineHeight: 12,
  },
});
