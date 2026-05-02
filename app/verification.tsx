import {
  View, Text, ScrollView,
  StyleSheet, StatusBar, SafeAreaView, Platform, Alert,
} from 'react-native';
import { useEffect, useState, useCallback } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Colors, Radius, Spacing } from '@/constants/colors';
import { BackButton } from '@/components/ui/back-button';
import { HeroSection } from '@/components/ui/hero-section';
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
      <View style={styles.headerGradient}>
        <SafeAreaView>
          <View style={styles.headerRow}>
            <BackButton variant="light" />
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
      </View>

      {/* ── Hero ── */}
      <HeroSection
        icon="🛡️"
        title={`Build Trust,\nGet More Leads`}
        subtitle="Verified users get 3x more inquiries and close deals faster"
        highlight="3x more inquiries"
        accentColor={Colors.primary}
        gradientColors={['#0F172A', '#1E293B']}
      />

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
  headerGradient: { zIndex: 5, backgroundColor: '#0A0F1E' },
  headerRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: Spacing.md,
    paddingTop: Platform.OS === 'android' ? 8 : 4,
    paddingBottom: 14,
  },
  headerCenter:    { flex: 1 },
  headerTitle:     { fontSize: 18, fontWeight: '900', color: '#fff' },
  headerSub:       { fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 1 },
  headerBadge:     { backgroundColor: Colors.primary, borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 5 },
  headerBadgeText: { fontSize: 12, color: '#fff', fontWeight: '800' },
  scrollBg: { backgroundColor: Colors.bg },
  scroll:   { paddingBottom: 40 },
});
