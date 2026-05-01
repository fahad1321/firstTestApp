import { Alert } from 'react-native';
import { router } from 'expo-router';
import { Colors } from '@/constants/colors';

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

/** Returns the static menu sections. Called once inside the screen component. */
export function buildMenuSections(): MenuSection[] {
  return [
    {
      title: 'My Activity',
      items: [
        { icon: '🏠', label: 'My Listings',      sub: '12 active',  badge: '12', color: Colors.primary,   onPress: () => {} },
        { icon: '❤️', label: 'Saved Properties', sub: '34 saved',   badge: '34', color: Colors.danger,    onPress: () => {} },
        { icon: '📋', label: 'My Applications',  sub: '3 pending',  badge: '3',  color: Colors.warning,   onPress: () => {} },
        { icon: '🤝', label: 'Deals Closed',     sub: '43 total',   badge: null, color: '#8B5CF6',        onPress: () => {} },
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
        { icon: '❓', label: 'Help & Support', sub: 'FAQs & contact us',          badge: null, color: Colors.primary, onPress: () => Alert.alert('Help & Support', 'Contact us:\n\n📧 support@propdeal.app\n\nAvailable Mon–Sat, 9am–6pm') },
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
}
