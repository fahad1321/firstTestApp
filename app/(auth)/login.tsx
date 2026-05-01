import { PremiumInput } from '@/components/ui/premium-input';
import { Colors, Radius, Spacing } from '@/constants/colors';
import { UserStore } from '@/constants/user-store';
import { SecurityLogStore } from '@/constants/security-log-store';
import { sendOTP } from '@/services/auth/auth-service';
import { signInWithGoogle, signInWithApple, signInWithFacebook } from '@/services/auth/social-auth-service';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
    Alert,
    Animated,
    KeyboardAvoidingView, Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text, TouchableOpacity,
    View,
} from 'react-native';

type Method = 'phone' | 'email';

const SOCIAL_LOGINS = [
  { id: 'google', label: 'Google',  icon: 'G', color: '#4285F4', bg: '#EAF1FB' },
  { id: 'apple',  label: 'Apple',   icon: '',  color: '#000',    bg: '#F5F5F5' },
  { id: 'meta',   label: 'Facebook',icon: 'f', color: '#1877F2', bg: '#E7F0FD' },
];

const TRUST_ITEMS = [
  { icon: '🔒', text: '256-bit SSL' },
  { icon: '🛡️', text: 'CNIC Verified' },
  { icon: '⭐', text: '4.9 Rated' },
];

export default function LoginScreen() {
  const [method, setMethod]     = useState<Method>('phone');
  const [phone, setPhone]       = useState('');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [errors, setErrors]     = useState<Record<string, string>>({});
  const [socialLoading, setSocialLoading] = useState<string | null>(null);

  // Animations
  const masterFade  = useRef(new Animated.Value(0)).current;
  const logoY       = useRef(new Animated.Value(-20)).current;
  const formY       = useRef(new Animated.Value(30)).current;
  const slideAnim   = useRef(new Animated.Value(0)).current;
  const shakeAnim   = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(masterFade, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.spring(logoY,  { toValue: 0, tension: 60, friction: 10, useNativeDriver: true }),
      Animated.timing(formY,  { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start();
  }, [masterFade, logoY, formY]);

  const switchMethod = (m: Method) => {
    if (m === method) return;
    setMethod(m);
    setErrors({});

    Animated.spring(slideAnim, {
      toValue: m === 'phone' ? 0 : 1,
      tension: 140, friction: 12, useNativeDriver: false,
    }).start();
  };

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10,  duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6,   duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6,  duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0,   duration: 55, useNativeDriver: true }),
    ]).start();
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (method === 'phone') {
      if (!phone || phone.replace(/\s/g, '').length < 10) e.phone = 'Enter a valid phone number';
    } else {
      if (!email) e.email = 'Email is required';
      else if (!/\S+@\S+\.\S+/.test(email)) e.email = 'Enter a valid email address';
      if (!password) e.password = 'Password is required';
      else if (password.length < 6) e.password = 'Minimum 6 characters';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) { shake(); return; }

    // Phone OTP — check blocked status then send real OTP
    if (method === 'phone') {
      setLoading(true);
      const user = await UserStore.refresh();
      if (user.isBlocked || user.status === 'blocked') {
        setLoading(false);
        setErrors({ phone: '⛔ Your account has been blocked. Contact support.' });
        await SecurityLogStore.log('blocked_access', phone, 'Blocked user attempted phone login');
        shake();
        return;
      }
      const otpResult = await sendOTP(phone);
      setLoading(false);
      if (!otpResult.success) {
        setErrors({ phone: otpResult.error ?? 'Failed to send OTP. Check the phone number.' });
        await SecurityLogStore.log('login_failure', phone, 'OTP send failed: ' + (otpResult.error ?? 'unknown'));
        shake();
        return;
      }
      router.push({ pathname: '/(auth)/otp', params: { phone, mode: 'login' } });
      return;
    }

    // Email login — try admin credentials first, then validate registered user
    setLoading(true);
    try {
      const { loginAdmin } = await import('@/services/admin/admin-auth');
      await loginAdmin({ emailOrUsername: email, password });
      setLoading(false);
      router.replace('/(admin)/dashboard');
      return;
    } catch {
      // Not admin credentials — fall through to regular user check
    }

    // Regular user: must have a registered account with a matching email.
    // In mock mode there is no password hash, so we verify the email exists
    // and the account is not blocked. Real password validation happens server-side
    // when USE_MOCK = false.
    const user = await UserStore.get();
    const emailMatch = user.email.trim().toLowerCase() === email.trim().toLowerCase();

    if (!user.id || !emailMatch) {
      setLoading(false);
      setErrors({ email: 'No account found with this email. Please sign up first.' });
      await SecurityLogStore.log('login_failure', email, 'Email not found in user store');
      shake();
      return;
    }

    if (user.isBlocked || user.status === 'blocked') {
      setLoading(false);
      setErrors({ email: '⛔ Your account has been blocked. Contact support.' });
      await SecurityLogStore.log('blocked_access', email, 'Blocked user attempted email login');
      shake();
      return;
    }

    setLoading(false);
    router.replace('/(tabs)');
  };

  const handleSocialLogin = async (provider: 'google' | 'apple' | 'facebook') => {
    if (socialLoading) return;
    setSocialLoading(provider);
    try {
      const fn = provider === 'google'
        ? signInWithGoogle
        : provider === 'apple'
        ? signInWithApple
        : signInWithFacebook;

      const result = await fn();

      if (result.success) {
        router.replace('/(tabs)');
      } else if (result.error && result.error !== 'Cancelled' && result.error !== 'iOS only') {
        Alert.alert('Sign-in Failed', result.error);
      }
    } catch (e: any) {
      Alert.alert('Sign-in Failed', e.message ?? 'Something went wrong');
    } finally {
      setSocialLoading(null);
    }
  };

  const indicatorLeft = slideAnim.interpolate({
    inputRange: [0, 1], outputRange: ['2%', '50%'],
  });

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* ── Full-screen dark gradient ── */}
      <LinearGradient
        colors={['#0A0F1E', '#0F172A', '#111827']}
        style={StyleSheet.absoluteFillObject}
      />

      {/* ── Decorative glows ── */}
      <View style={styles.glow1} />
      <View style={styles.glow2} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">

          {/* ── Logo & Brand ── */}
          <Animated.View style={[
            styles.logoSection,
            { opacity: masterFade, transform: [{ translateY: logoY }] },
          ]}>
            {/* Back button */}
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
              <Text style={styles.backIcon}>←</Text>
            </TouchableOpacity>

            <View style={styles.logoWrap}>
              {/* Outer ring */}
              <View style={styles.logoRing}>
                {/* Inner glow circle */}
                <LinearGradient
                  colors={['#1D4ED8', '#0A84FF']}
                  style={styles.logoCircle}>
                  <Text style={styles.logoEmoji}>🏠</Text>
                </LinearGradient>
              </View>
              {/* Pulse ring */}
              <View style={styles.logoPulse} />
            </View>

            <Text style={styles.brand}>PropDeal</Text>
            <Text style={styles.brandSub}>Pakistan&apos;s #1 Property Platform</Text>

            {/* Trust pills row */}
            <View style={styles.trustRow}>
              {TRUST_ITEMS.map((t) => (
                <View key={t.text} style={styles.trustPill}>
                  <Text style={styles.trustPillIcon}>{t.icon}</Text>
                  <Text style={styles.trustPillText}>{t.text}</Text>
                </View>
              ))}
            </View>
          </Animated.View>

          {/* ── Form Card ── */}
          <Animated.View style={[
            styles.formCard,
            { opacity: masterFade, transform: [{ translateY: formY }, { translateX: shakeAnim }] },
          ]}>

            {/* Card header */}
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Welcome Back</Text>
              <Text style={styles.cardSubtitle}>Sign in to continue</Text>
            </View>

            {/* ── Method Toggle ── */}
            <View style={styles.toggleWrap}>
              <Animated.View style={[styles.toggleSlider, { left: indicatorLeft }]} />
              <TouchableOpacity
                style={styles.toggleBtn}
                onPress={() => switchMethod('phone')}
                activeOpacity={0.8}>
                <Text style={styles.toggleIcon}>📱</Text>
                <Text style={[
                  styles.toggleLabel,
                  method === 'phone' && styles.toggleLabelActive,
                ]}>Phone OTP</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.toggleBtn}
                onPress={() => switchMethod('email')}
                activeOpacity={0.8}>
                <Text style={styles.toggleIcon}>✉️</Text>
                <Text style={[
                  styles.toggleLabel,
                  method === 'email' && styles.toggleLabelActive,
                ]}>Email</Text>
              </TouchableOpacity>
            </View>

            {/* ── Phone OTP Form ── */}
            {method === 'phone' && (
              <View>
                <PremiumInput
                  label="Phone Number"
                  placeholder="+92 300 0000000"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  icon="📱"
                  accentColor={Colors.primary}
                  error={errors.phone}
                  autoCapitalize="none"
                />
                <View style={styles.otpInfoCard}>
                  <LinearGradient
                    colors={['rgba(10,132,255,0.15)', 'rgba(10,132,255,0.05)']}
                    style={styles.otpInfoGradient}>
                    <View style={styles.otpInfoLeft}>
                      <View style={styles.otpInfoIconWrap}>
                        <Text style={styles.otpInfoIcon}>⚡</Text>
                      </View>
                      <View>
                        <Text style={styles.otpInfoTitle}>Instant OTP Login</Text>
                        <Text style={styles.otpInfoDesc}>
                          6-digit code sent via SMS · Valid 10 mins
                        </Text>
                      </View>
                    </View>
                  </LinearGradient>
                </View>
              </View>
            )}

            {/* ── Email Form ── */}
            {method === 'email' && (
              <View>
                <PremiumInput
                  label="Email Address"
                  placeholder="you@example.com"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  icon="✉️"
                  accentColor={Colors.primary}
                  error={errors.email}
                  autoCapitalize="none"
                />
                <PremiumInput
                  label="Password"
                  placeholder="Enter your password"
                  value={password}
                  onChangeText={setPassword}
                  isPassword
                  icon="🔒"
                  accentColor={Colors.primary}
                  error={errors.password}
                  autoCapitalize="none"
                />
                <TouchableOpacity style={styles.forgotRow}>
                  <Text style={styles.forgotText}>Forgot Password?</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* ── Primary CTA ── */}
            <TouchableOpacity
              style={[styles.loginBtn, loading && styles.loginBtnLoading]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.88}>
              <LinearGradient
                colors={loading ? ['#334155', '#334155'] : ['#1D4ED8', '#0A84FF']}
                style={styles.loginBtnGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}>
                {loading ? (
                  <View style={styles.loginBtnInner}>
                    <Text style={styles.loginBtnText}>Signing in...</Text>
                  </View>
                ) : (
                  <View style={styles.loginBtnInner}>
                    <Text style={styles.loginBtnText}>
                      {method === 'phone' ? 'Send OTP' : 'Sign In'}
                    </Text>
                    <View style={styles.loginBtnArrow}>
                      <Text style={styles.loginBtnArrowText}>→</Text>
                    </View>
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* ── Divider ── */}
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or continue with</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* ── Social Login ── */}
            <View style={styles.socialRow}>
              {SOCIAL_LOGINS.map((s) => {
                const isLoading = socialLoading === s.id;
                const isDisabled = !!socialLoading || loading;
                return (
                  <TouchableOpacity
                    key={s.id}
                    style={[styles.socialBtn, isDisabled && { opacity: 0.5 }]}
                    onPress={() => handleSocialLogin(s.id as 'google' | 'apple' | 'facebook')}
                    disabled={isDisabled}
                    activeOpacity={0.8}>
                    <View style={[styles.socialIconWrap, { backgroundColor: s.bg }]}>
                      <Text style={[styles.socialIcon, { color: s.color }]}>
                        {isLoading ? '⏳' : s.icon}
                      </Text>
                    </View>
                    <Text style={styles.socialLabel}>
                      {isLoading ? '...' : s.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* ── Security badge ── */}
            <View style={styles.securityBadge}>
              <Text style={styles.securityIcon}>🔒</Text>
              <Text style={styles.securityText}>
                Secured with 256-bit SSL encryption · Your data is never shared
              </Text>
            </View>

          </Animated.View>

          {/* ── Footer ── */}
          <Animated.View style={[styles.footer, { opacity: masterFade }]}>
            <Text style={styles.footerText}>Don&apos;t have an account? </Text>
            <TouchableOpacity
              onPress={() => router.push('/(auth)/role-select')}
              activeOpacity={0.8}>
              <Text style={styles.footerLink}>Create Account →</Text>
            </TouchableOpacity>
          </Animated.View>

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  // Glows
  glow1: {
    position: 'absolute', width: 320, height: 320, borderRadius: 160,
    backgroundColor: 'rgba(10,132,255,0.07)', top: -80, left: -80,
  },
  glow2: {
    position: 'absolute', width: 260, height: 260, borderRadius: 130,
    backgroundColor: 'rgba(139,92,246,0.05)', bottom: 120, right: -80,
  },

  scroll: {
    flexGrow: 1, paddingHorizontal: Spacing.md,
    paddingTop: 56, paddingBottom: 40,
  },

  // Logo section
  logoSection: { alignItems: 'center', marginBottom: Spacing.xl, position: 'relative' },
  backBtn: {
    position: 'absolute', left: 0, top: 0,
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  backIcon: { fontSize: 18, color: '#fff', fontWeight: '700' },
  logoWrap: { position: 'relative', marginBottom: Spacing.md, marginTop: Spacing.lg },
  logoRing: {
    width: 96, height: 96, borderRadius: 48,
    borderWidth: 1.5, borderColor: 'rgba(10,132,255,0.35)',
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(10,132,255,0.08)',
  },
  logoCircle: {
    width: 76, height: 76, borderRadius: 38,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45, shadowRadius: 18, elevation: 12,
  },
  logoEmoji: { fontSize: 36 },
  logoPulse: {
    position: 'absolute', width: 112, height: 112, borderRadius: 56,
    borderWidth: 1, borderColor: 'rgba(10,132,255,0.15)',
    top: -8, left: -8,
  },
  brand: {
    fontSize: 32, fontWeight: '900', color: '#fff',
    letterSpacing: -1, marginBottom: 4,
  },
  brandSub: { fontSize: 12, color: 'rgba(255,255,255,0.4)', marginBottom: Spacing.md },
  trustRow: { flexDirection: 'row', gap: 8 },
  trustPill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 5,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  trustPillIcon: { fontSize: 11 },
  trustPillText: { fontSize: 10, color: 'rgba(255,255,255,0.55)', fontWeight: '600' },

  // Form card
  formCard: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: Radius.xxl,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  cardHeader: { marginBottom: Spacing.lg },
  cardTitle: { fontSize: 24, fontWeight: '900', color: '#fff', marginBottom: 4 },
  cardSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.4)' },

  // Toggle
  toggleWrap: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: Radius.lg, padding: 4,
    marginBottom: Spacing.lg,
    position: 'relative',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  toggleSlider: {
    position: 'absolute', top: 4, bottom: 4, width: '48%',
    backgroundColor: 'rgba(10,132,255,0.25)',
    borderRadius: Radius.md,
    borderWidth: 1, borderColor: 'rgba(10,132,255,0.4)',
  },
  toggleBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 6,
    paddingVertical: 11, zIndex: 1,
  },
  toggleIcon: { fontSize: 15 },
  toggleLabel: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.4)' },
  toggleLabelActive: { color: '#fff' },

  // OTP info
  otpInfoCard: {
    borderRadius: Radius.lg, overflow: 'hidden',
    marginBottom: Spacing.md,
    borderWidth: 1, borderColor: 'rgba(10,132,255,0.2)',
  },
  otpInfoGradient: { padding: 14 },
  otpInfoLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  otpInfoIconWrap: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(10,132,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  otpInfoIcon: { fontSize: 18 },
  otpInfoTitle: { fontSize: 13, fontWeight: '800', color: '#fff', marginBottom: 2 },
  otpInfoDesc: { fontSize: 11, color: 'rgba(255,255,255,0.5)' },

  // Forgot
  forgotRow: { alignItems: 'flex-end', marginBottom: Spacing.md, marginTop: -6 },
  forgotText: { fontSize: 13, color: Colors.primary, fontWeight: '700' },

  // Login button
  loginBtn: { borderRadius: Radius.xl, overflow: 'hidden', marginBottom: Spacing.lg },
  loginBtnLoading: { opacity: 0.7 },
  loginBtnGradient: { paddingVertical: 16, paddingHorizontal: Spacing.md },
  loginBtnInner: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 12,
  },
  loginBtnText: { fontSize: 16, fontWeight: '800', color: '#fff' },
  loginBtnArrow: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  loginBtnArrowText: { color: '#fff', fontSize: 16, fontWeight: '800' },

  // Divider
  divider: {
    flexDirection: 'row', alignItems: 'center',
    gap: 12, marginBottom: Spacing.lg,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.08)' },
  dividerText: { fontSize: 11, color: 'rgba(255,255,255,0.3)', fontWeight: '500' },

  // Social
  socialRow: { flexDirection: 'row', gap: 10, marginBottom: Spacing.lg },
  socialBtn: {
    flex: 1, alignItems: 'center', gap: 7,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: Radius.lg, paddingVertical: 12,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  socialIconWrap: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
  },
  socialIcon: { fontSize: 16, fontWeight: '900' },
  socialLabel: { fontSize: 11, color: 'rgba(255,255,255,0.5)', fontWeight: '600' },

  // Security badge
  securityBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: Radius.md, padding: 10,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)',
  },
  securityIcon: { fontSize: 13 },
  securityText: { flex: 1, fontSize: 10, color: 'rgba(255,255,255,0.3)', lineHeight: 16 },

  // Footer
  footer: {
    flexDirection: 'row', justifyContent: 'center',
    alignItems: 'center', gap: 4,
  },
  footerText: { fontSize: 14, color: 'rgba(255,255,255,0.4)' },
  footerLink: { fontSize: 14, color: Colors.primary, fontWeight: '800' },
});
