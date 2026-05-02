import { Alert } from 'react-native';
import { router } from 'expo-router';
import { Colors } from '@/constants/colors';
import { MENU_BADGE_COUNTS } from '@/constants/profile-config';

export interface MenuItem {
  icon:    string;
  label:   string;
  sub:     string;
  badge:   string | null;
  color:   string;
  onPress: () => void;
}

export interface MenuSection {
  title: string;
  items: MenuItem[];
}

/** Returns the profile menu sections. Called once inside the screen component. */
export function buildMenuSections(): MenuSection[] {
  return [
    {
      title: 'My Activity',
      items: [
        { icon: '🏠', label: 'My Listings',      sub: 'Your active listings',  badge: MENU_BADGE_COUNTS.myListings,      color: Colors.primary,   onPress: () => {} },
        { icon: '❤️', label: 'Saved Properties', sub: 'Properties you saved',  badge: MENU_BADGE_COUNTS.savedProperties, color: Colors.danger,    onPress: () => {} },
        { icon: '📋', label: 'My Applications',  sub: 'Pending applications',  badge: MENU_BADGE_COUNTS.myApplications,  color: Colors.warning,   onPress: () => {} },
        { icon: '🤝', label: 'Deals Closed',     sub: 'Completed deals',       badge: null,                              color: '#8B5CF6',        onPress: () => {} },
      ],
    },
    {
      title: 'Account & Trust',
      items: [
        { icon: '🛡️', label: 'Verification Center', sub: 'Upgrade trust level',  badge: '!',                               color: Colors.secondary, onPress: () => router.push('/verification') },
        { icon: '⭐', label: 'My Reviews',           sub: 'Ratings from clients', badge: null,                              color: Colors.gold,      onPress: () => router.push('/reviews') },
        { icon: '🔔', label: 'Notifications',        sub: 'Alerts and updates',   badge: MENU_BADGE_COUNTS.notifications,   color: Colors.danger,    onPress: () => router.push('/notifications') },
        { icon: '💳', label: 'Payment Methods',      sub: 'Manage cards',         badge: null,                              color: Colors.primary,   onPress: () => Alert.alert('Payment Methods', 'Payment method management coming soon.') },
      ],
    },
    {
      title: 'Support',
      items: [
        { icon: '🚨', label: 'Report Fraud',   sub: 'Report suspicious activity', badge: null, color: Colors.danger,  onPress: () => Alert.alert('Report Fraud', 'If you suspect fraudulent activity, our team will investigate within 24 hours.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Report Now', style: 'destructive', onPress: () => Alert.alert('Reported', 'Thank you. Our team will review this within 24 hours.') }]) },
        { icon: '❓', label: 'Help & Support', sub: 'FAQs & contact us',          badge: null, color: Colors.primary, onPress: () => Alert.alert('Help & Support', 'Contact us:\n\n📧 support@propdeal.app\n\nAvailable Mon–Sat, 9am–6pm') },
        { icon: '⚙️', label: 'Settings',       sub: 'App preferences',            badge: null, color: Colors.textSub, onPress: () => Alert.alert('Settings', 'App Version: 1.0.0\nLanguage: English\nNotifications: Enabled\nDark Mode: Off') },
      ],
    },
  ];
}
