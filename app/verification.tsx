import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, StatusBar, SafeAreaView, Platform, Alert,
} from 'react-native';
import { useEffect, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Radius, Spacing } from '@/constants/colors';
import { VerificationStatusCards } from '@/components/verification-status-cards';
import { VerificationStore, type VerificationState } from '@/constants/verification-store';
import { UserStore } from '@/constants/user-store';

export default function VerificationScreen() {
  const [verifyState, setVerifyState] = useState<VerificationState | null>(null);
  const [userId, setUserId] = useState<string | undefined>();

  const refresh = useCallback(async () => {
    const user = await UserStore.get();
    setUserId(user.id || undefined);
    const state = await VerificationStore.get(user.id || undefined);
    setVerifyState(state);
  }, []);

  useEffect(() => { refresh(); }, []);

  // Re-fetch whenever screen comes back into focus (e.g. after admin approves)
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const handleUpload = async () => {
    Alert.alert(
      'Upload Documents',
      'Choose how to upload your CNIC',
      [
        {
          text: 'Camera',
          onPress: async () => {
            // In production: use expo-image-picker to get a real URI
            const mockUri = `file://cnic_camera_${Date.now()}.jpg`;
            const state = await VerificationStore.submitWithDocument('cnic', mockUri, userId);
            setVerifyState(state);
          },
        },
        {
          text: 'Gallery',
          onPress: async () => {
            const mockUri = `file://cnic_gallery_${Date.now()}.jpg`;
            const state = await VerificationStore.submitWithDocument('cnic', mockUri, userId);
            setVerifyState(state);
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleApply = () => {
    Alert.alert(
      'Premium Verification',
      'Complete CNIC verification first to unlock Premium.',
      [{ text: 'OK' }]
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Dark fill behind status bar */}
      <View style={styles.statusBarFill} />

      {/* ── Header ── */}
      <LinearGradient colors={['#0A0F1E', '#0F172A']} style={styles.headerGradient}>
        <SafeAreaView>
          <View style={styles.headerRow}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backBtn}
              activeOpacity={0.8}>
              <Text style={styles.backIcon}>←</Text>
            </TouchableOpacity>
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>Verification Center</Text>
              <Text style={styles.headerSub}>Build trust · Get more leads</Text>
            </View>
            <View style={styles.headerBadge}>
              <Text style={styles.headerBadgeText}>
                {verifyState ? `${verifyState.progressPct}%` : '...'}
              </Text>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>

      {/* ── Hero ── */}
      <LinearGradient
        colors={['#0F172A', '#1E293B']}
        style={styles.heroBanner}>
        <View style={styles.heroBlob1} />
        <View style={styles.heroBlob2} />
        <View style={styles.heroContent}>
          <LinearGradient colors={['#1D4ED8', '#0A84FF']} style={styles.heroIconCircle}>
            <Text style={styles.heroIcon}>🛡️</Text>
          </LinearGradient>
          <Text style={styles.heroTitle}>Build Trust,{'\n'}Get More Leads</Text>
          <Text style={styles.heroSub}>
            Verified users get{' '}
            <Text style={styles.heroHighlight}>3x more inquiries</Text>
            {' '}and close deals faster
          </Text>
        </View>
      </LinearGradient>

      {/* ── Scrollable content ── */}
      <ScrollView
        style={styles.scrollBg}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>

        {/* ── Verification Cards ── */}
        <VerificationStatusCards
          onUploadDocuments={handleUpload}
          onApplyNow={handleApply}
          userId={userId}
        />

        <View style={{ height: 80 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0A0F1E' },

  statusBarFill: {
    position: 'absolute', top: 0, left: 0, right: 0,
    height: Platform.OS === 'android' ? 28 : 44,
    backgroundColor: '#0A0F1E', zIndex: 10,
  },

  // Header
  headerGradient: { zIndex: 5 },
  headerRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: Spacing.md,
    paddingTop: Platform.OS === 'android' ? 8 : 4,
    paddingBottom: 14,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  backIcon: { fontSize: 20, color: '#fff', fontWeight: '700' },
  headerCenter: { flex: 1 },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#fff' },
  headerSub: { fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 1 },
  headerBadge: {
    backgroundColor: Colors.primary, borderRadius: Radius.full,
    paddingHorizontal: 12, paddingVertical: 5,
  },
  headerBadgeText: { fontSize: 12, color: '#fff', fontWeight: '800' },

  // Hero
  heroBanner: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
    position: 'relative', overflow: 'hidden',
  },
  heroBlob1: {
    position: 'absolute', width: 200, height: 200, borderRadius: 100,
    backgroundColor: 'rgba(10,132,255,0.08)', top: -50, right: -40,
  },
  heroBlob2: {
    position: 'absolute', width: 150, height: 150, borderRadius: 75,
    backgroundColor: 'rgba(139,92,246,0.06)', bottom: -30, left: -30,
  },
  heroContent: { alignItems: 'center' },
  heroIconCircle: {
    width: 76, height: 76, borderRadius: 38,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.md, elevation: 8,
  },
  heroIcon: { fontSize: 36 },
  heroTitle: {
    fontSize: 24, fontWeight: '900', color: '#fff',
    textAlign: 'center', lineHeight: 32, marginBottom: 8,
  },
  heroSub: {
    fontSize: 14, color: 'rgba(255,255,255,0.55)',
    textAlign: 'center', lineHeight: 22,
  },
  heroHighlight: { color: Colors.secondary, fontWeight: '800' },

  // Scroll
  scrollBg: { backgroundColor: Colors.bg },
  scroll: { paddingBottom: 40 },
});
