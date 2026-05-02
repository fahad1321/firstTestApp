import { TrustBadge } from '@/components/ui/trust-badge';
import { Colors, Shadow, Spacing } from '@/constants/colors';
import { profileStyles as styles } from '@/styles/profile.styles';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Image,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const USER = {
  name: 'Fahad Khan',
  initials: 'FK',
  role: 'Agent',
  email: 'fahad.khan@email.com',
  phone: '+92 309 5510446',
  location: 'Lahore, Pakistan',
  memberSince: 'Jan 2023',
  verification: 'advanced' as const,
  rating: 4.9,
  reviews: 87,
  listings: 12,
  saved: 34,
  dealsClosed: 43,
  responseTime: '< 1 hr',
  online: true,
};

const STATS = [
  { icon: '🏠', value: '12',  label: 'Listings', color: Colors.primary },
  { icon: '🤝', value: '43',  label: 'Deals',    color: '#8B5CF6' },
  { icon: '⭐', value: '4.9', label: 'Rating',   color: Colors.gold },
  { icon: '❤️', value: '34',  label: 'Saved',    color: Colors.danger },
];

const VERIFY_STEPS = [
  { label: 'Phone',   sublabel: 'Verified', done: true  },
  { label: 'Email',   sublabel: 'Verified', done: true  },
  { label: 'CNIC',    sublabel: 'Verified', done: true  },
  { label: 'Premium', sublabel: 'Pending',  done: false },
];

const MENU_SECTIONS = [
  {
    title: 'My Activity',
    items: [
      { icon: '🏠', label: 'My Listings',      sub: '12 active', badge: '12', color: Colors.primary,   onPress: () => {} },
      { icon: '❤️', label: 'Saved Properties', sub: '34 saved',  badge: '34', color: Colors.danger,    onPress: () => {} },
      { icon: '📋', label: 'My Applications',  sub: '3 pending', badge: '3',  color: Colors.warning,   onPress: () => {} },
      { icon: '🤝', label: 'Deals Closed',     sub: '43 total',  badge: null, color: '#8B5CF6',        onPress: () => {} },
    ],
  },
  {
    title: 'Account & Trust',
    items: [
      { icon: '🛡️', label: 'Verification Center', sub: 'Upgrade trust level', badge: '!',  color: Colors.secondary, onPress: () => router.push('/verification') },
      { icon: '⭐', label: 'My Reviews',           sub: '4.9 · 87 reviews',   badge: null, color: Colors.gold,      onPress: () => router.push('/reviews') },
      { icon: '🔔', label: 'Notifications',        sub: '5 unread',           badge: '5',  color: Colors.danger,    onPress: () => router.push('/notifications') },
      { icon: '💳', label: 'Payment Methods',      sub: 'Manage cards',       badge: null, color: Colors.primary,   onPress: () => Alert.alert('Payment Methods', 'Visa •••• 4242\nMastercard •••• 8891\n\nTap to manage your saved cards.') },
    ],
  },
  {
    title: 'Support',
    items: [
      { icon: '🚨', label: 'Report Fraud',   sub: 'Report suspicious activity', badge: null, color: Colors.danger,  onPress: () => Alert.alert('Report Fraud', 'If you suspect fraudulent activity, our team will investigate within 24 hours.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Report Now', style: 'destructive', onPress: () => Alert.alert('Reported', 'Thank you. Our team will review this within 24 hours.') }]) },
      { icon: '❓', label: 'Help & Support', sub: 'FAQs & contact us',          badge: null, color: Colors.primary, onPress: () => Alert.alert('Help & Support', 'Contact us:\n\n📧 ranafahadkhan1321@gmail.com\n📞 +92 309 5510446\n\nAvailable Mon–Sat, 9am–6pm') },
      { icon: '⚙️', label: 'Settings',       sub: 'App preferences',            badge: null, color: Colors.textSub, onPress: () => Alert.alert('Settings', 'App Version: 1.0.0\nLanguage: English\nNotifications: Enabled\nDark Mode: Off') },
    ],
  },
  {
    title: 'Administration',
    items: [
      { icon: '🛡️', label: 'Super Admin Panel', sub: 'Manage platform & users', badge: 'ADMIN', color: '#0A84FF', onPress: () => router.push('/(admin)') },
    ],
  },
];

export default function ProfileScreen() {
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;
  const [avatarUri, setAvatarUri] = useState<string | null>(null);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  const handleCameraPress = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please allow access to your photo library to change your profile picture.', [{ text: 'OK' }]);
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[0]}>

        {/* ── Sticky Header ── */}
        <View style={styles.stickyHeader}>
          <LinearGradient colors={['#0A0F1E', '#0F172A']} style={styles.stickyHeaderBg}>
            <Text style={styles.stickyTitle}>My Profile</Text>
            <View style={styles.stickyActions}>
              <TouchableOpacity style={styles.stickyBtn}>
                <Text style={{ fontSize: 18 }}>✏️</Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>

        {/* ── Hero Banner ── */}
        <LinearGradient colors={['#0A0F1E', '#0F172A', '#1E3A5F']} style={styles.heroBanner}>
          <View style={styles.heroCircle1} />
          <View style={styles.heroCircle2} />

          <Animated.View style={[styles.heroContent, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            {/* Avatar */}
            <View style={styles.avatarSection}>
              <View style={styles.avatarRing}>
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
                ) : (
                  <LinearGradient colors={['#1D4ED8', '#0A84FF']} style={styles.avatar}>
                    <Text style={styles.avatarText}>{USER.initials}</Text>
                  </LinearGradient>
                )}
                <View style={[styles.onlineBadge, USER.online && styles.onlineBadgeActive]} />
              </View>
              <TouchableOpacity style={styles.editAvatarBtn} onPress={handleCameraPress}>
                <Text style={styles.editAvatarIcon}>📷</Text>
              </TouchableOpacity>
            </View>

            {/* Name & Role */}
            <Text style={styles.heroName}>{USER.name}</Text>
            <View style={styles.heroTagRow}>
              <View style={styles.roleTag}>
                <Text style={styles.roleTagText}>🤝 {USER.role}</Text>
              </View>
              <TrustBadge level={USER.verification} size="sm" />
              <View style={styles.onlineTag}>
                <View style={styles.onlineDot} />
                <Text style={styles.onlineTagText}>Active Now</Text>
              </View>
            </View>

            {/* Contact pills */}
            <View style={styles.contactPills}>
              <View style={styles.contactPill}>
                <Text style={styles.contactPillIcon}>📍</Text>
                <Text style={styles.contactPillText}>{USER.location}</Text>
              </View>
              <View style={styles.contactPill}>
                <Text style={styles.contactPillIcon}>⚡</Text>
                <Text style={styles.contactPillText}>Responds {USER.responseTime}</Text>
              </View>
            </View>

            {/* Contact info row */}
            <View style={styles.contactInfoRow}>
              <TouchableOpacity style={styles.contactInfoItem}>
                <Text style={styles.contactInfoIcon}>✉️</Text>
                <Text style={styles.contactInfoText}>{USER.email}</Text>
              </TouchableOpacity>
              <View style={styles.contactInfoDivider} />
              <TouchableOpacity style={styles.contactInfoItem}>
                <Text style={styles.contactInfoIcon}>📱</Text>
                <Text style={styles.contactInfoText}>{USER.phone}</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </LinearGradient>

        {/* ── Stats Grid ── */}
        <View style={styles.statsGrid}>
          {STATS.map((s) => (
            <Animated.View key={s.label} style={[styles.statCard, Shadow.md, { opacity: fadeAnim }]}>
              <View style={[styles.statIconWrap, { backgroundColor: s.color + '18' }]}>
                <Text style={styles.statIcon}>{s.icon}</Text>
              </View>
              <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </Animated.View>
          ))}
        </View>

        {/* ── Verification Timeline ── */}
        <TouchableOpacity style={[styles.verifyCard, Shadow.md]} onPress={() => router.push('/verification')} activeOpacity={0.9}>
          <LinearGradient colors={['#1D4ED8', '#0A84FF', '#38BDF8']} style={styles.verifyCardGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <View style={styles.upgradeBannerDecor} />
            <View style={styles.verifyCardHeader}>
              <View style={styles.verifyCardLeft}>
                <Text style={styles.verifyCardTitle}>🛡️  Verification Status</Text>
                <Text style={styles.verifyCardSub}>2 of 4 levels completed</Text>
              </View>
              <View style={styles.verifyUpgradeBtn}>
                <Text style={styles.verifyUpgradeBtnText}>Upgrade →</Text>
              </View>
            </View>
            <View style={styles.verifyProgressTrack}>
              <LinearGradient
                colors={['rgba(255,255,255,0.9)', 'rgba(255,255,255,0.6)']}
                style={[styles.verifyProgressFill, { width: '75%' }]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              />
            </View>
            <View style={styles.verifySteps}>
              {VERIFY_STEPS.map((step, i) => (
                <View key={step.label} style={styles.verifyStep}>
                  <View style={[styles.verifyStepDot, step.done ? styles.verifyStepDotDone : styles.verifyStepDotPending]}>
                    <Text style={styles.verifyStepDotText}>{step.done ? '✓' : String(i + 1)}</Text>
                  </View>
                  <Text style={[styles.verifyStepLabel, !step.done && styles.verifyStepLabelPending]}>{step.label}</Text>
                  <Text style={[styles.verifyStepSub, step.done ? styles.verifyStepSubDone : styles.verifyStepSubPending]}>{step.sublabel}</Text>
                </View>
              ))}
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* ── Premium Upgrade Banner ── */}
        <TouchableOpacity style={[styles.upgradeBanner, Shadow.lg]} onPress={() => router.push('/verification')} activeOpacity={0.9}>
          <LinearGradient colors={['#1D4ED8', '#0A84FF', '#38BDF8']} style={styles.upgradeBannerGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <View style={styles.upgradeBannerDecor} />
            <View style={styles.upgradeBannerLeft}>
              <Text style={styles.upgradeBannerBadge}>⭐ PREMIUM</Text>
              <Text style={styles.upgradeBannerTitle}>Become a Premium Agent</Text>
              <Text style={styles.upgradeBannerSub}>Priority placement · Verified badge · 3x more leads</Text>
            </View>
            <View style={styles.upgradeBannerBtn}>
              <Text style={styles.upgradeBannerBtnText}>Upgrade</Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* ── Menu Sections ── */}
        {MENU_SECTIONS.map((section) => (
          <View key={section.title} style={styles.menuSection}>
            <Text style={styles.menuSectionTitle}>{section.title}</Text>
            <View style={[styles.menuCard, Shadow.sm]}>
              {section.items.map((item, i) => (
                <TouchableOpacity
                  key={item.label}
                  style={[styles.menuItem, i < section.items.length - 1 && styles.menuItemBorder]}
                  onPress={item.onPress}
                  activeOpacity={0.75}>
                  <View style={[styles.menuIconWrap, { backgroundColor: item.color + '15' }]}>
                    <Text style={styles.menuIcon}>{item.icon}</Text>
                  </View>
                  <View style={styles.menuTextWrap}>
                    <Text style={styles.menuLabel}>{item.label}</Text>
                    <Text style={styles.menuSub}>{item.sub}</Text>
                  </View>
                  <View style={styles.menuRight}>
                    {item.badge && item.badge === 'ADMIN' ? (
                      <View style={styles.adminBadge}>
                        <Text style={styles.adminBadgeText}>ADMIN</Text>
                      </View>
                    ) : item.badge ? (
                      <View style={[styles.menuBadge, { backgroundColor: item.color }]}>
                        <Text style={styles.menuBadgeText}>{item.badge}</Text>
                      </View>
                    ) : null}
                    <Text style={styles.menuChevron}>›</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* ── Sign Out ── */}
        <TouchableOpacity style={[styles.signOutBtn, Shadow.sm]} onPress={() => router.replace('/(auth)/login')} activeOpacity={0.85}>
          <Text style={styles.signOutIcon}>🚪</Text>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        <TouchableOpacity onLongPress={() => router.push('/(admin)')} delayLongPress={800} activeOpacity={1}>
          <Text style={styles.version}>PropDeal v1.0.0 · Lahore, Pakistan</Text>
        </TouchableOpacity>
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}
