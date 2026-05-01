import { useEffect } from 'react';
import { Tabs } from 'expo-router';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { router } from 'expo-router';
import { Colors } from '@/constants/colors';
import { HapticTab } from '@/components/haptic-tab';
import { UserStore } from '@/constants/user-store';

function TabIcon({ emoji, label, focused }: { emoji: string; label: string; focused: boolean }) {
  return (
    <View style={styles.tabItem}>
      <Text style={[styles.tabEmoji, focused && styles.tabEmojiActive]}>{emoji}</Text>
      <Text style={[styles.tabLabel, { color: focused ? Colors.tabActive : Colors.tabInactive }]}>{label}</Text>
    </View>
  );
}

function AddTabIcon({ focused }: { focused: boolean }) {
  return (
    <View style={[styles.addBtn, focused && styles.addBtnActive]}>
      <Text style={styles.addIcon}>+</Text>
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
          borderTopWidth: 0,
          height: Platform.OS === 'android' ? 64 : 80,
          paddingBottom: Platform.OS === 'android' ? 8 : 20,
          elevation: 12,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon emoji="🏠" label="Home" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon emoji="🔍" label="Search" focused={focused} />,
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
          tabBarIcon: ({ focused }) => <TabIcon emoji="💬" label="Chat" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon emoji="👤" label="Profile" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabItem: { alignItems: 'center', gap: 2 },
  tabEmoji: { fontSize: 22, opacity: 0.5 },
  tabEmojiActive: { opacity: 1 },
  tabLabel: { fontSize: 10, fontWeight: '600' },
  addBtn: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16, elevation: 8,
  },
  addBtnActive: { backgroundColor: Colors.primaryDark },
  addIcon: { color: '#fff', fontSize: 28, fontWeight: '300', lineHeight: 32 },
});
