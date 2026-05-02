import { useEffect } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Tabs, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { HapticTab } from '@/components/haptic-tab';
import { UserStore } from '@/constants/user-store';

type IoniconName = keyof typeof Ionicons.glyphMap;

function TabIcon({ icon, iconFocused, label, focused }: {
  icon: IoniconName; iconFocused: IoniconName; label: string; focused: boolean;
}) {
  return (
    <View style={styles.tabItem}>
      <Ionicons
        name={focused ? iconFocused : icon}
        size={22}
        color={focused ? Colors.tabActive : Colors.tabInactive}
      />
      <Text style={[styles.tabLabel, { color: focused ? Colors.tabActive : Colors.tabInactive }]}>
        {label}
      </Text>
    </View>
  );
}

function AddTabIcon({ focused }: { focused: boolean }) {
  return (
    <View style={[styles.addBtn, focused && styles.addBtnActive]}>
      <Ionicons name="add" size={26} color="#fff" />
    </View>
  );
}

export default function TabLayout() {
  // ── Route guard: redirect to auth if no valid session ──────────────────────
  useEffect(() => {
    UserStore.get().then(user => {
      if (!user.id) {
        router.replace('/(auth)/welcome');
      } else if (user.status === 'blocked') {
        // Blocked users are signed out and sent back to login
        UserStore.clear().then(() => router.replace('/(auth)/login'));
      }
    });
  }, []);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderTopColor: '#F1F5F9',
          height: Platform.OS === 'android' ? 64 : 84,
          paddingBottom: Platform.OS === 'android' ? 8 : 24,
          paddingTop: 8,
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.06,
          shadowRadius: 12,
          elevation: 16,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon icon="home-outline" iconFocused="home" label="Home" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon icon="search-outline" iconFocused="search" label="Search" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          tabBarIcon: ({ focused }) => <AddTabIcon focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon icon="chatbubble-outline" iconFocused="chatbubble" label="Chat" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon icon="person-outline" iconFocused="person" label="Profile" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabItem: { alignItems: 'center', gap: 3 },
  tabLabel: { fontSize: 10, fontWeight: '600' },
  addBtn: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: Platform.OS === 'android' ? 8 : 16,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  addBtnActive: { backgroundColor: Colors.primaryDark },
});
