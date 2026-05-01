import { PasswordStrength, PremiumInput } from '@/components/ui/premium-input';
import { CountrySelector } from '@/components/ui/country-selector';
import { Radius, Spacing } from '@/constants/colors';
import { COUNTRIES, type Country } from '@/constants/global/countries';
import { GlobalStore } from '@/constants/global/global-store';
import { UserStore } from '@/constants/user-store';
import { sendOTP } from '@/services/auth/auth-service';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView, Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Role = 'Buyer' | 'Owner' | 'Agent';

const ROLE_CONFIG: Record<Role, {
  gradient: [string, string, string];
  accentColor: string;
  emoji: string;
  tagline: string;
  extraLabel: string;
  extraPlaceholder: string;
  extraIcon: string;
}> = {
  Buyer: {
    gradient: ['#064E3B', '#065F46', '#10B981'],
    accentColor: '#10B981',
    emoji: '🔍',
    tagline: 'Find your dream property',
    extraLabel: 'Budget Range',
    extraPlaceholder: 'e.g. $500K – $1M or AED 2M',
    extraIcon: '💰',
  },
  Owner: {
    gradient: ['#3B0764', '#4C1D95', '#7C3AED'],
    accentColor: '#8B5CF6',
    emoji: '🏠',
    tagline: 'List & sell your property',
    extraLabel: 'Property City',
    extraPlaceholder: 'e.g. Dubai, London, New York',
    extraIcon: '📍',
  },
  Agent: {
    gradient: ['#1E3A5F', '#1E40AF', '#0A84FF'],
    accentColor: '#0A84FF',
    emoji: '🤝',
    tagline: 'Grow your real estate business globally',
    extraLabel: 'Agency / Company',
    extraPlaceholder: 'e.g. Global Realty Group',
    extraIcon: '🏢',
  },
};

export default function SignupScreen() {
  const { role: roleParam } = useLocalSearchParams<{ role: string }>();
  const role = (roleParam as Role) ?? 'Buyer';
  const cfg = ROLE_CONFIG[role];

  const [form, setForm] = useState({ name: '', phone: '', email: '', password: '', extra: '' });
  const [selectedCountry, setSelectedCountry] = useState<Country>(
    COUNTRIES.find(c => c.code === 'US') ?? COUNTRIES[0]
  );
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const checkAnim = useRef(new Animated.Value(0)).current;

  const set = (key: string) => (val: string) => setForm((f) => ({ ...f, [key]: val }));

  const toggleAgreed = () => {
    const next = !agreed;
    setAgreed(next);
    Animated.spring(checkAnim, {
      toValue: next ? 1 : 0,
      tension: 200, friction: 8, useNativeDriver: true,
    }).start();
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Full name is required';
    if (!form.phone || form.phone.replace(/\D/g, '').length < 7) e.phone = 'Enter a valid phone number';
    if (form.email && !/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.password || form.password.length < 6) e.password = 'Minimum 6 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSignup = async () => {
    if (!validate()) return;
    setLoading(true);
    // Build E.164 phone number
    const e164Phone = selectedCountry.phoneCode + form.phone.replace(/^0+/, '').replace(/\D/g, '');
    // Save global preferences
    await GlobalStore.setCountry(selectedCountry.code);
    // Save user with global fields
    await UserStore.save({
      name:              form.name.trim(),
      phone:             e164Phone,
      email:             form.email.trim(),
      role,
      countryCode:       selectedCountry.code,
      countryName:       selectedCountry.name,
      countryFlag:       selectedCountry.flag,
      timezone:          selectedCountry.timezone,
      preferredCurrency: selectedCountry.currency,
    });
    // Send real OTP via Firebase
    const otpResult = await sendOTP(e164Phone);
    setLoading(false);
    if (!otpResult.success) {
      setErrors({ phone: otpResult.error ?? 'Failed to send OTP. Check the phone number.' });
      return;
    }
    router.push({ pathname: '/(auth)/otp', params: { phone: e164Phone, mode: 'signup' } });
  };

  const canSubmit = !!(agreed && form.name && form.phone && form.password);

  const checkScale = checkAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 1.2, 1],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <LinearGradient colors={['#0F172A', '#1E293B']} style={StyleSheet.absoluteFillObject} />

      {/* Decorative blobs */}
      <View style={[styles.blob, {
        backgroundColor: cfg.accentColor + '12',
        top: -60, right: -60, width: 250, height: 250,
      }]} />
      <View style={[styles.blob, {
        backgroundColor: cfg.accentColor + '07',
        bottom: 100, left: -80, width: 200, height: 200,
      }]} />

      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}>

          {/* ── Header ── */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <Text style={styles.backIcon}>←</Text>
            </TouchableOpacity>
            <View style={styles.progressWrap}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, {
                  width: '66%',
                  backgroundColor: cfg.accentColor,
                }]} />
              </View>
              <Text style={styles.progressLabel}>Step 2 of 3</Text>
            </View>
            <View style={{ width: 38 }} />
          </View>

          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled">

            {/* ── Role Banner ── */}
            <LinearGradient
              colors={cfg.gradient}
              style={styles.roleBanner}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}>
              <View style={styles.roleBannerDecor} />
              <View style={styles.roleBannerContent}>
                <View style={styles.roleBannerLeft}>
                  <View style={styles.roleEmojiWrap}>
                    <Text style={styles.roleEmoji}>{cfg.emoji}</Text>
                  </View>
                  <View>
                    <Text style={styles.roleBannerRole}>{role}</Text>
                    <Text style={styles.roleBannerTagline}>{cfg.tagline}</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => router.back()} style={styles.changeRoleBtn}>
                  <Text style={styles.changeRoleText}>Change</Text>
                </TouchableOpacity>
              </View>
            </LinearGradient>

            {/* ── Form Title ── */}
            <View style={styles.formHeader}>
              <Text style={styles.formTitle}>Create Your Account</Text>
              <Text style={styles.formSubtitle}>Fill in your details to get started</Text>
            </View>

            {/* ── Fields ── */}
            <PremiumInput
              label="Full Name"
              placeholder="e.g. Fahad Khan"
              value={form.name}
              onChangeText={set('name')}
              icon="👤"
              accentColor={cfg.accentColor}
              error={errors.name}
              autoCapitalize="words"
            />
            {/* ── Country Selector ── */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Country</Text>
              <CountrySelector
                value={selectedCountry.code}
                onChange={(c) => setSelectedCountry(c)}
              />
            </View>

            {/* ── Phone with country code ── */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Phone Number</Text>
              <View style={styles.phoneRow}>
                <View style={styles.phoneCode}>
                  <Text style={styles.phoneCodeText}>{selectedCountry.flag} {selectedCountry.phoneCode}</Text>
                </View>
                <PremiumInput
                  label=""
                  placeholder="Phone number"
                  value={form.phone}
                  onChangeText={set('phone')}
                  keyboardType="phone-pad"
                  icon="📱"
                  accentColor={cfg.accentColor}
                  error={errors.phone}
                  autoCapitalize="none"
                />
              </View>
              {errors.phone ? <Text style={styles.fieldError}>{errors.phone}</Text> : null}
            </View>
            <PremiumInput
              label="Email Address (Optional)"
              placeholder="you@example.com"
              value={form.email}
              onChangeText={set('email')}
              keyboardType="email-address"
              icon="✉️"
              accentColor={cfg.accentColor}
              error={errors.email}
              autoCapitalize="none"
            />
            <PremiumInput
              label="Password"
              placeholder="Min. 6 characters"
              value={form.password}
              onChangeText={set('password')}
              isPassword
              icon="🔒"
              accentColor={cfg.accentColor}
              error={errors.password}
              autoCapitalize="none"
            />
            <PasswordStrength password={form.password} />
            <PremiumInput
              label={cfg.extraLabel}
              placeholder={cfg.extraPlaceholder}
              value={form.extra}
              onChangeText={set('extra')}
              icon={cfg.extraIcon}
              accentColor={cfg.accentColor}
            />

            {/* ── Terms ── */}
            <TouchableOpacity
              style={styles.termsRow}
              onPress={toggleAgreed}
              activeOpacity={0.8}>
              <Animated.View style={[
                styles.checkbox,
                {
                  borderColor: agreed ? cfg.accentColor : 'rgba(255,255,255,0.2)',
                  backgroundColor: agreed ? cfg.accentColor : 'transparent',
                  transform: [{ scale: checkScale }],
                },
              ]}>
                {agreed && <Text style={styles.checkmark}>✓</Text>}
              </Animated.View>
              <Text style={styles.termsText}>
                I agree to the{' '}
                <Text style={[styles.termsLink, { color: cfg.accentColor }]}>
                  Terms of Service
                </Text>
                {' '}and{' '}
                <Text style={[styles.termsLink, { color: cfg.accentColor }]}>
                  Privacy Policy
                </Text>
              </Text>
            </TouchableOpacity>

            {/* ── Submit ── */}
            <TouchableOpacity
              style={[
                styles.submitBtn,
                { backgroundColor: canSubmit ? cfg.accentColor : 'rgba(255,255,255,0.08)' },
                canSubmit ? {
                  shadowColor: cfg.accentColor,
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: 0.35,
                  shadowRadius: 16,
                  elevation: 8,
                } : {},
              ]}
              onPress={handleSignup}
              disabled={!canSubmit || loading}
              activeOpacity={0.88}>
              <View style={styles.submitBtnInner}>
                <Text style={[
                  styles.submitBtnText,
                  !canSubmit && styles.submitBtnTextDisabled,
                ]}>
                  {loading ? 'Sending OTP...' : 'Continue — Verify Phone'}
                </Text>
                {!loading && (
                  <View style={[
                    styles.submitArrow,
                    { backgroundColor: canSubmit ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.05)' },
                  ]}>
                    <Text style={styles.submitArrowText}>→</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>

            {/* ── Divider ── */}
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or sign up with</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* ── Google ── */}
            <TouchableOpacity style={styles.googleBtn} activeOpacity={0.85}>
              <View style={styles.googleIconWrap}>
                <Text style={styles.googleG}>G</Text>
              </View>
              <Text style={styles.googleText}>Continue with Google</Text>
            </TouchableOpacity>

            {/* ── Security Note ── */}
            <View style={styles.securityNote}>
              <Text style={styles.securityIcon}>🔒</Text>
              <Text style={styles.securityText}>
                Your data is encrypted with 256-bit SSL. We never share your information.
              </Text>
            </View>

            {/* ── Footer ── */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
                <Text style={[styles.footerLink, { color: cfg.accentColor }]}>Sign In</Text>
              </TouchableOpacity>
            </View>

          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  blob: { position: 'absolute', borderRadius: 999 },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: Spacing.md, paddingTop: Spacing.sm, paddingBottom: Spacing.md,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  backIcon: { fontSize: 18, color: '#fff', fontWeight: '700' },
  progressWrap: { flex: 1, gap: 5 },
  progressTrack: {
    height: 3, backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 2, overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 2 },
  progressLabel: { fontSize: 11, color: 'rgba(255,255,255,0.4)', fontWeight: '600' },
  scroll: { paddingHorizontal: Spacing.md, paddingBottom: 40 },
  roleBanner: {
    borderRadius: Radius.xl, marginBottom: Spacing.lg,
    overflow: 'hidden', position: 'relative',
  },
  roleBannerDecor: {
    position: 'absolute', width: 160, height: 160, borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.06)', top: -40, right: -40,
  },
  roleBannerContent: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', padding: Spacing.md,
  },
  roleBannerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  roleEmojiWrap: {
    width: 48, height: 48, borderRadius: Radius.md,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  roleEmoji: { fontSize: 24 },
  roleBannerRole: { fontSize: 16, fontWeight: '900', color: '#fff' },
  roleBannerTagline: { fontSize: 12, color: 'rgba(255,255,255,0.65)', marginTop: 1 },
  changeRoleBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: Radius.full,
    paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
  },
  changeRoleText: { fontSize: 12, color: '#fff', fontWeight: '700' },
  formHeader: { marginBottom: Spacing.lg },
  formTitle: { fontSize: 26, fontWeight: '900', color: '#fff', marginBottom: 4 },
  formSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.45)' },
  termsRow: {
    flexDirection: 'row', alignItems: 'flex-start',
    gap: 12, marginBottom: Spacing.lg,
  },
  checkbox: {
    width: 22, height: 22, borderRadius: 6,
    borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 1,
  },
  checkmark: { color: '#fff', fontSize: 12, fontWeight: '900' },
  termsText: { flex: 1, fontSize: 13, color: 'rgba(255,255,255,0.5)', lineHeight: 20 },
  termsLink: { fontWeight: '700' },
  submitBtn: { borderRadius: Radius.xl, paddingVertical: 16, marginBottom: Spacing.md },
  submitBtnInner: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 12,
  },
  submitBtnText: { fontSize: 16, fontWeight: '800', color: '#fff', textAlign: 'center' },
  submitBtnTextDisabled: { color: 'rgba(255,255,255,0.3)' },
  submitArrow: {
    width: 30, height: 30, borderRadius: 15,
    alignItems: 'center', justifyContent: 'center',
  },
  submitArrowText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  divider: {
    flexDirection: 'row', alignItems: 'center',
    gap: 12, marginBottom: Spacing.md,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.08)' },
  dividerText: { fontSize: 12, color: 'rgba(255,255,255,0.3)' },
  googleBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12,
    backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: Radius.xl,
    paddingVertical: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: Spacing.lg,
  },
  googleIconWrap: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center',
  },
  googleG: { fontSize: 15, fontWeight: '900', color: '#4285F4' },
  googleText: { fontSize: 15, fontWeight: '600', color: 'rgba(255,255,255,0.75)' },
  securityNote: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: Radius.lg,
    padding: 12, marginBottom: Spacing.lg,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  securityIcon: { fontSize: 14 },
  securityText: { flex: 1, fontSize: 11, color: 'rgba(255,255,255,0.35)', lineHeight: 17 },
  fieldGroup: { marginBottom: Spacing.md },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.7)', marginBottom: 8 },
  fieldError: { fontSize: 12, color: '#FCA5A5', marginTop: 4 },
  phoneRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  phoneCode: {
    backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: Radius.md,
    paddingHorizontal: 12, paddingVertical: 14,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
  },
  phoneCodeText: { fontSize: 14, color: '#fff', fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center' },
  footerText: { fontSize: 14, color: 'rgba(255,255,255,0.4)' },
  footerLink: { fontSize: 14, fontWeight: '800' },
});
