import { Colors, Radius, Spacing } from '@/constants/colors';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView, Platform, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { loginAdmin } from '@/services/admin/admin-auth';

export default function AdminLoginScreen() {
  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!emailOrUsername.trim() || !password.trim()) {
      setError('Please enter your credentials.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await loginAdmin({ emailOrUsername, password });
      // Small delay ensures AsyncStorage write is flushed before
      // useFocusEffect in _layout.tsx re-reads the session
      setTimeout(() => router.replace('/(admin)/dashboard' as any), 100);
    } catch (err) {
      setError((err as Error).message || 'Login failed');
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        {/* ── Left dark panel ── */}
        <LinearGradient
          colors={['#0F172A', '#1E3A5F', '#0A84FF']}
          style={styles.leftPanel}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}>
          <View style={styles.leftContent}>
            <View style={styles.logoWrap}>
              <Text style={styles.logoLetter}>P</Text>
            </View>
            <Text style={styles.leftTitle}>PropDeal{'\n'}Admin Panel</Text>
            <Text style={styles.leftSub}>
              Secure management dashboard for real estate operations across Pakistan.
            </Text>
            <View style={styles.featureList}>
              {['Manage 12,000+ listings', 'User & agent control', 'Real-time analytics', 'Role-based access'].map((f) => (
                <View key={f} style={styles.featureItem}>
                  <View style={styles.featureDot} />
                  <Text style={styles.featureText}>{f}</Text>
                </View>
              ))}
            </View>
          </View>
          {/* Decorative circles */}
          <View style={[styles.circle, styles.circle1]} />
          <View style={[styles.circle, styles.circle2]} />
        </LinearGradient>

        {/* ── Right form panel ── */}
        <View style={styles.rightPanel}>
          <View style={styles.formWrap}>
            {/* Header */}
            <View style={styles.formHeader}>
              <Text style={styles.formTitle}>Welcome back</Text>
              <Text style={styles.formSub}>Sign in to your admin account</Text>
            </View>

            {/* Error */}
            {!!error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorIcon}>⚠️</Text>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* Email / Username */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Email or Username</Text>
              <View style={styles.inputWrap}>
                <Text style={styles.inputIcon}>👤</Text>
                <TextInput
                  value={emailOrUsername}
                  onChangeText={setEmailOrUsername}
                  placeholder="admin@propdeal.com"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  textContentType="username"
                />
              </View>
            </View>

            {/* Password */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Password</Text>
              <View style={styles.inputWrap}>
                <Text style={styles.inputIcon}>🔒</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Enter your password"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showPassword}
                  style={[styles.input, { flex: 1 }]}
                  textContentType="password"
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(v => !v)}
                  style={styles.eyeBtn}>
                  <Text style={styles.eyeText}>{showPassword ? '🙈' : '👁️'}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Forgot */}
            <TouchableOpacity style={styles.forgotRow} activeOpacity={0.7}>
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            {/* Submit */}
            <TouchableOpacity
              style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.88}>
              <LinearGradient
                colors={['#0A84FF', '#0060CC']}
                style={styles.submitGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}>
                <Text style={styles.submitText}>
                  {loading ? 'Signing in…' : 'Sign in to Dashboard'}
                </Text>
                {!loading && <Text style={styles.submitArrow}>→</Text>}
              </LinearGradient>
            </TouchableOpacity>

            {/* Credentials hint */}
            <View style={styles.hintBox}>
              <Text style={styles.hintTitle}>🔐 Demo Credentials</Text>
              <Text style={styles.hintText}>Email: admin1234@gmail.com</Text>
              <Text style={styles.hintText}>Username: khan1321</Text>
              <Text style={styles.hintText}>Password: admin1234</Text>
            </View>

            {/* Back to app */}
            <TouchableOpacity
              style={styles.backLink}
              onPress={() => router.replace('/(tabs)' as any)}
              activeOpacity={0.7}>
              <Text style={styles.backLinkText}>← Back to App</Text>
            </TouchableOpacity>
          </View>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F0F4FF' },
  scroll: {
    flexGrow: 1,
    flexDirection: Platform.OS === 'web' ? 'row' : 'column',
    minHeight: '100%' as any,
  },

  // Left panel
  leftPanel: {
    width: Platform.OS === 'web' ? '45%' : '100%',
    minHeight: Platform.OS === 'web' ? '100%' as any : 280,
    padding: 40,
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  leftContent: { zIndex: 2 },
  logoWrap: {
    width: 56, height: 56, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
  },
  logoLetter: { fontSize: 28, fontWeight: '900', color: '#fff' },
  leftTitle: {
    fontSize: Platform.OS === 'web' ? 36 : 28,
    fontWeight: '900', color: '#fff',
    lineHeight: Platform.OS === 'web' ? 44 : 36,
    marginBottom: 12,
  },
  leftSub: {
    fontSize: 14, color: 'rgba(255,255,255,0.65)',
    lineHeight: 22, marginBottom: 28,
  },
  featureList: { gap: 10 },
  featureItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureDot: {
    width: 6, height: 6, borderRadius: 3,
    backgroundColor: '#10B981',
  },
  featureText: { fontSize: 14, color: 'rgba(255,255,255,0.8)', fontWeight: '500' },
  circle: {
    position: 'absolute', borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  circle1: { width: 300, height: 300, bottom: -80, right: -80 },
  circle2: { width: 180, height: 180, top: -40, right: 40 },

  // Right panel
  rightPanel: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F0F4FF',
  },
  formWrap: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 32,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 8,
  },
  formHeader: { marginBottom: 24 },
  formTitle: { fontSize: 26, fontWeight: '900', color: '#0F172A', marginBottom: 4 },
  formSub: { fontSize: 14, color: '#64748B' },

  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#FEF2F2', borderRadius: 10,
    padding: 12, marginBottom: 16,
    borderWidth: 1, borderColor: '#FECACA',
  },
  errorIcon: { fontSize: 16 },
  errorText: { flex: 1, fontSize: 13, color: '#DC2626', fontWeight: '500' },

  fieldGroup: { marginBottom: 16 },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: '#374151', marginBottom: 8 },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: '#E2E8F0',
    borderRadius: 12, paddingHorizontal: 14,
    backgroundColor: '#F8FAFC', gap: 10,
  },
  inputIcon: { fontSize: 16 },
  input: {
    flex: 1, paddingVertical: 13,
    fontSize: 15, color: '#0F172A',
  },
  eyeBtn: { padding: 4 },
  eyeText: { fontSize: 18 },

  forgotRow: { alignItems: 'flex-end', marginBottom: 20, marginTop: -4 },
  forgotText: { fontSize: 13, color: Colors.primary, fontWeight: '600' },

  submitBtn: { borderRadius: 12, overflow: 'hidden', marginBottom: 20 },
  submitBtnDisabled: { opacity: 0.7 },
  submitGradient: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 15, gap: 8,
  },
  submitText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  submitArrow: { color: '#fff', fontSize: 18 },

  hintBox: {
    backgroundColor: '#F0F4FF', borderRadius: 12,
    padding: 14, marginBottom: 20,
    borderWidth: 1, borderColor: '#DBEAFE',
  },
  hintTitle: { fontSize: 13, fontWeight: '700', color: '#1E40AF', marginBottom: 6 },
  hintText: { fontSize: 12, color: '#3B82F6', marginBottom: 2 },

  backLink: { alignItems: 'center' },
  backLinkText: { fontSize: 13, color: '#64748B', fontWeight: '600' },
});
