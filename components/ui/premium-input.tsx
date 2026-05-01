import { useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Colors, Radius } from '@/constants/colors';

interface PremiumInputProps {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (v: string) => void;
  keyboardType?: any;
  autoCapitalize?: any;
  isPassword?: boolean;
  icon: string;
  accentColor: string;
  error?: string;
}

export function PremiumInput({
  label, placeholder, value, onChangeText,
  keyboardType, autoCapitalize, isPassword,
  icon, accentColor, error,
}: PremiumInputProps) {
  const [focused, setFocused] = useState(false);
  const [secure, setSecure] = useState(isPassword ?? false);
  const focusAnim = useRef(new Animated.Value(0)).current;

  const handleFocus = () => {
    setFocused(true);
    Animated.spring(focusAnim, { toValue: 1, tension: 200, friction: 12, useNativeDriver: false }).start();
  };

  const handleBlur = () => {
    setFocused(false);
    Animated.spring(focusAnim, { toValue: 0, tension: 200, friction: 12, useNativeDriver: false }).start();
  };

  const borderColor = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [
      error ? Colors.danger : 'rgba(255,255,255,0.1)',
      error ? Colors.danger : accentColor,
    ],
  });

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <Animated.View style={[styles.container, { borderColor }]}>
        <View style={[styles.iconWrap, focused && { backgroundColor: accentColor + '20' }]}>
          <Text style={styles.icon}>{icon}</Text>
        </View>
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor="rgba(255,255,255,0.25)"
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize ?? 'sentences'}
          secureTextEntry={secure}
        />
        {isPassword && (
          <TouchableOpacity onPress={() => setSecure(!secure)} style={styles.eyeBtn}>
            <Text style={styles.eyeIcon}>{secure ? '👁' : '🙈'}</Text>
          </TouchableOpacity>
        )}
      </Animated.View>
      {error ? <Text style={styles.error}>⚠ {error}</Text> : null}
    </View>
  );
}

export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const strength = password.length < 4 ? 1 : password.length < 8 ? 2 : password.length < 12 ? 3 : 4;
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const barColors = ['', Colors.danger, Colors.warning, Colors.gold, Colors.secondary];

  return (
    <View style={strengthStyles.wrap}>
      <View style={strengthStyles.bars}>
        {[1, 2, 3, 4].map((i) => (
          <View
            key={i}
            style={[
              strengthStyles.bar,
              { backgroundColor: i <= strength ? barColors[strength] : 'rgba(255,255,255,0.1)' },
            ]}
          />
        ))}
      </View>
      <Text style={[strengthStyles.label, { color: barColors[strength] }]}>
        {labels[strength]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 14 },
  label: {
    fontSize: 12, fontWeight: '700',
    color: 'rgba(255,255,255,0.55)',
    marginBottom: 7, letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  container: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1.5, borderRadius: Radius.lg,
    paddingRight: 14, minHeight: 54, overflow: 'hidden',
  },
  iconWrap: {
    width: 50, height: 54,
    alignItems: 'center', justifyContent: 'center',
    borderRightWidth: 1, borderRightColor: 'rgba(255,255,255,0.08)',
  },
  icon: { fontSize: 18 },
  input: {
    flex: 1, fontSize: 15, color: '#fff',
    paddingHorizontal: 12, paddingVertical: 0,
  },
  eyeBtn: { padding: 6 },
  eyeIcon: { fontSize: 16 },
  error: { fontSize: 11, color: Colors.danger, marginTop: 4, fontWeight: '500' },
});

const strengthStyles = StyleSheet.create({
  wrap: {
    flexDirection: 'row', alignItems: 'center',
    gap: 10, marginBottom: 14, marginTop: -6,
  },
  bars: { flex: 1, flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 3, borderRadius: 2 },
  label: { fontSize: 11, fontWeight: '700', minWidth: 40 },
});
