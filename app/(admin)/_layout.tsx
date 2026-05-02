import { getAdminSession } from '@/services/admin/admin-auth';
import { Redirect, Stack, usePathname, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import 'react-native-reanimated';

// Screens that do NOT require an active admin session
const PUBLIC_SCREENS = ['/login', '/index', ''];

// Client-side session check: verifies the token exists and has not expired.
// The backend enforces real authorization on every authenticated request.
async function isSessionValid(): Promise<boolean> {
  return !!(await getAdminSession());
}

export default function AdminLayout() {
  const pathname = usePathname();
  const [checking, setChecking] = useState(true);
  const [authed,   setAuthed]   = useState(false);

  async function checkSession() {
    const valid = await isSessionValid();
    setAuthed(valid);
    setChecking(false);
  }

  // Hard check on every mount — catches direct URL navigation and cold starts
  useEffect(() => {
    checkSession();
  }, []);

  // Re-check whenever the layout gains focus — catches post-login redirects
  useFocusEffect(useCallback(() => {
    checkSession();
  }, []));

  if (checking) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0F172A' }}>
        <ActivityIndicator color="#0A84FF" size="large" />
      </View>
    );
  }

  const segment  = pathname.replace(/^\/\(admin\)\//, '/').replace(/^\/admin\//, '/');
  const isPublic = PUBLIC_SCREENS.some(s => segment === s || segment.startsWith(s + '/'));

  if (!authed && !isPublic) {
    return <Redirect href="/(admin)/login" />;
  }

  if (authed && (segment === '/login' || pathname === '/(admin)/login')) {
    return <Redirect href="/(admin)/dashboard" />;
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false, animation: 'none' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="dashboard" />
        <Stack.Screen name="users" />
        <Stack.Screen name="properties" />
        <Stack.Screen name="agents" />
        <Stack.Screen name="deals" />
        <Stack.Screen name="reports" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="messages" />
        <Stack.Screen name="admins" />
      </Stack>
      <StatusBar style="auto" />
    </>
  );
}
