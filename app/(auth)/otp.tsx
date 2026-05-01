import { useState, useRef, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  StatusBar, TextInput, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Colors, Radius, Shadow, Spacing } from '@/constants/colors';
import { UserStore } from '@/constants/user-store';
import { SecurityLogStore } from '@/constants/security-log-store';
import { verifyOTP, resendOTP } from '@/services/auth/auth-service';

const OTP_LENGTH = 6;

export default function OTPScreen() {
  const { phone, mode } = useLocalSearchParams<{ phone: string; mode: string }>();
  const [otp, setOtp]         = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [timer, setTimer]     = useState(30);
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError]     = useState('');
  const inputs        = useRef<(TextInput | null)[]>(Array(OTP_LENGTH).fill(null));
  const successScale  = useRef(new Animated.Value(0)).current;
  const shakeAnim     = useRef(new Animated.Value(0)).current;

  // Countdown timer
  useEffect(() => {
    if (timer <= 0) return;
    const t = setTimeout(() => setTimer(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timer]);

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6,   duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0,   duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const handleChange = (val: string, idx: number) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp];
    next[idx] = val.slice(-1);
    setOtp(next);
    setError('');
    if (val && idx < OTP_LENGTH - 1) inputs.current[idx + 1]?.focus();
    if (next.every(d => d !== '') && next.join('').length === OTP_LENGTH) {
      handleVerify(next.join(''));
    }
  };

  const handleKeyPress = (e: any, idx: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[idx] && idx > 0) {
      inputs.current[idx - 1]?.focus();
    }
  };

  const handleVerify = async (code?: string) => {
    const finalCode = code ?? otp.join('');
    if (finalCode.length < OTP_LENGTH) {
      setError('Please enter the complete 6-digit OTP.');
      return;
    }

    setLoading(true);
    setError('');

    const result = await verifyOTP(finalCode);

    if (!result.success) {
      setLoading(false);
      setError(result.error ?? 'Verification failed. Please try again.');
      await SecurityLogStore.log('otp_failure', phone ?? 'unknown', 'OTP verification failed: ' + (result.error ?? 'invalid code'));
      shake();
      return;
    }

    // Check user status after successful verification
    const user = await UserStore.refresh();
    setLoading(false);

    if (user.isBlocked || user.status === 'blocked') {
      setError('Your account has been blocked. Contact support.');
      await SecurityLogStore.log('blocked_access', phone ?? 'unknown', 'Blocked user passed OTP verification');
      shake();
      return;
    }

    // Show success animation then navigate
    setVerified(true);
    Animated.spring(successScale, { toValue: 1, tension: 60, friction: 8, useNativeDriver: true }).start();
    setTimeout(() => router.replace('/(tabs)'), 1400);
  };

  const handleResend = async () => {
    if (!phone) return;
    setTimer(30);
    setOtp(Array(OTP_LENGTH).fill(''));
    setError('');
    inputs.current[0]?.focus();

    const result = await resendOTP(phone);
    if (!result.success) {
      setError(result.error ?? 'Failed to resend OTP. Please try again.');
    }
  };

  if (verified) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.successScreen}>
          <Animated.View style={[styles.successCircle, { transform: [{ scale: successScale }] }]}>
            <Text style={styles.successIcon}>✓</Text>
          </Animated.View>
          <Text style={styles.successTitle}>Verified!</Text>
          <Text style={styles.successSub}>Your phone number has been verified successfully</Text>
          {mode === 'signup' && (
            <View style={styles.pendingNotice}>
              <Text style={styles.pendingIcon}>🕒</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.pendingTitle}>Account Pending Approval</Text>
                <Text style={styles.pendingText}>
                  Your account is under review. An admin will approve it shortly. You can browse the app in the meantime.
                </Text>
              </View>
            </View>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.bg} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.progress}>
          <View style={[styles.progressBar, { width: mode === 'signup' ? '66%' : '50%' }]} />
        </View>
      </View>

      <View style={styles.content}>
        {/* Icon */}
        <View style={styles.iconWrap}>
          <View style={styles.iconCircle}>
            <Text style={styles.iconEmoji}>📱</Text>
          </View>
        </View>

        <Text style={styles.title}>Enter OTP</Text>
        <Text style={styles.subtitle}>
          We sent a 6-digit code to{'\n'}
          <Text style={styles.phoneHighlight}>{phone || 'your phone'}</Text>
        </Text>

        {/* OTP Inputs */}
        <Animated.View style={[styles.otpRow, { transform: [{ translateX: shakeAnim }] }]}>
          {otp.map((digit, i) => (
            <TextInput
              key={i}
              ref={r => { inputs.current[i] = r; }}
              style={[
                styles.otpBox,
                digit && styles.otpBoxFilled,
                !!error && styles.otpBoxError,
              ]}
              value={digit}
              onChangeText={v => handleChange(v, i)}
              onKeyPress={e => handleKeyPress(e, i)}
              keyboardType="number-pad"
              maxLength={1}
              selectTextOnFocus
              autoFocus={i === 0}
              editable={!loading}
            />
          ))}
        </Animated.View>

        {!!error && (
          <View style={styles.errorRow}>
            <Text style={styles.errorIcon}>⚠️</Text>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Verify Button */}
        <TouchableOpacity
          style={[styles.verifyBtn, Shadow.md, loading && styles.verifyBtnLoading]}
          onPress={() => handleVerify()}
          disabled={loading}
          activeOpacity={0.85}>
          <Text style={styles.verifyBtnText}>{loading ? 'Verifying...' : 'Verify OTP'}</Text>
        </TouchableOpacity>

        {/* Resend */}
        <View style={styles.resendRow}>
          {timer > 0 ? (
            <Text style={styles.resendTimer}>
              Resend OTP in <Text style={styles.timerNum}>{timer}s</Text>
            </Text>
          ) : (
            <TouchableOpacity onPress={handleResend} disabled={loading}>
              <Text style={styles.resendLink}>Resend OTP</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Security note */}
        <View style={[styles.securityNote, Shadow.sm]}>
          <Text style={styles.securityIcon}>🔒</Text>
          <Text style={styles.securityText}>
            This OTP is valid for 10 minutes. Never share it with anyone.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing.md },
  backBtn: { padding: 4 },
  backIcon: { fontSize: 22, color: Colors.text },
  progress: { flex: 1, height: 4, backgroundColor: Colors.border, borderRadius: 2, overflow: 'hidden' },
  progressBar: { height: '100%', backgroundColor: Colors.primary, borderRadius: 2 },
  content: { flex: 1, padding: Spacing.md, alignItems: 'center' },
  iconWrap: { marginVertical: Spacing.xl },
  iconCircle: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: Colors.primary + '30',
  },
  iconEmoji: { fontSize: 42 },
  title: { fontSize: 26, fontWeight: '800', color: Colors.text, marginBottom: 8 },
  subtitle: { fontSize: 14, color: Colors.textSub, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.xl },
  phoneHighlight: { color: Colors.primary, fontWeight: '700' },
  otpRow: { flexDirection: 'row', gap: 10, marginBottom: Spacing.md },
  otpBox: {
    width: 48, height: 56, borderRadius: Radius.md,
    borderWidth: 2, borderColor: Colors.border,
    backgroundColor: '#fff', textAlign: 'center',
    fontSize: 22, fontWeight: '800', color: Colors.text,
  },
  otpBoxFilled: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  otpBoxError:  { borderColor: Colors.danger, backgroundColor: '#FEE2E2' },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: Spacing.md },
  errorIcon: { fontSize: 14 },
  errorText: { fontSize: 13, color: Colors.danger, fontWeight: '500', flex: 1 },
  verifyBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.lg,
    paddingVertical: 15, paddingHorizontal: 60,
    marginBottom: Spacing.md, width: '100%', alignItems: 'center',
  },
  verifyBtnLoading: { opacity: 0.7 },
  verifyBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  resendRow: { marginBottom: Spacing.xl },
  resendTimer: { fontSize: 13, color: Colors.textSub },
  timerNum: { color: Colors.primary, fontWeight: '700' },
  resendLink: { fontSize: 14, color: Colors.primary, fontWeight: '700' },
  securityNote: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    backgroundColor: Colors.warningLight, borderRadius: Radius.md,
    padding: 12, width: '100%',
  },
  securityIcon: { fontSize: 16 },
  securityText: { flex: 1, fontSize: 12, color: '#92400E', lineHeight: 18 },
  successScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  successCircle: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: Colors.secondary, alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.lg,
    shadowColor: Colors.secondary, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35, shadowRadius: 16, elevation: 10,
  },
  successIcon: { color: '#fff', fontSize: 44, fontWeight: '900' },
  successTitle: { fontSize: 28, fontWeight: '800', color: Colors.text, marginBottom: 8 },
  successSub: { fontSize: 14, color: Colors.textSub, textAlign: 'center' },
  pendingNotice: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    backgroundColor: Colors.warningLight, borderRadius: Radius.lg,
    padding: 16, marginTop: 24, width: '100%',
    borderWidth: 1, borderColor: '#FDE68A',
  },
  pendingIcon: { fontSize: 22 },
  pendingTitle: { fontSize: 14, fontWeight: '800', color: '#92400E', marginBottom: 4 },
  pendingText: { fontSize: 12, color: '#92400E', lineHeight: 18 },
});
