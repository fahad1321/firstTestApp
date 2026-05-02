import { useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Radius } from '@/constants/colors';
import type { HomeCategory } from '@/constants/home-categories';

interface Props {
  cat:      HomeCategory;
  isActive: boolean;
  count:    number;
  onPress:  () => void;
}

export function CategoryCard({ cat, isActive, count, onPress }: Props) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.93, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 250, friction: 10, useNativeDriver: true }),
    ]).start(onPress);
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        activeOpacity={1}
        onPress={handlePress}
        style={[styles.card, isActive && styles.cardActive]}>
        <LinearGradient
          colors={isActive ? cat.gradientActive : cat.gradientIdle}
          style={styles.iconWrap}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}>
          <Text style={styles.icon}>{cat.icon}</Text>
        </LinearGradient>
        <Text style={[styles.label, isActive && styles.labelActive]} numberOfLines={1}>
          {cat.label}
        </Text>
        <View style={[styles.countPill, isActive && styles.countPillActive]}>
          <Text style={[styles.countText, isActive && styles.countTextActive]}>{count}</Text>
        </View>
        {isActive && <View style={styles.activeBar} />}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center', paddingHorizontal: 14, paddingTop: 14, paddingBottom: 12,
    backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: Colors.border,
    minWidth: 84, elevation: 2, shadowColor: '#0F172A', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 6, overflow: 'hidden',
  },
  cardActive:      { borderColor: Colors.primary, elevation: 5, shadowOpacity: 0.10, shadowRadius: 12 },
  iconWrap:        { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  icon:            { fontSize: 24 },
  label:           { fontSize: 12, fontWeight: '600', color: Colors.textSub, marginBottom: 7, textAlign: 'center' },
  labelActive:     { color: Colors.primary, fontWeight: '700' },
  countPill:       { backgroundColor: Colors.borderLight, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, minWidth: 28, alignItems: 'center' },
  countPillActive: { backgroundColor: Colors.primaryLight },
  countText:       { fontSize: 11, fontWeight: '600', color: Colors.textSub },
  countTextActive: { color: Colors.primary, fontWeight: '700' },
  activeBar:       { position: 'absolute', bottom: 0, left: 0, right: 0, height: 2.5, backgroundColor: Colors.primary },
});
