import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import { UserStore } from '@/constants/user-store';
import { getAdminSession } from '@/services/admin/admin-auth';

type Route =
  | '/(auth)/welcome'
  | '/(tabs)'
  | '/(admin)/dashboard'
  | '/(admin)/login'
  | null;

export default function RootIndex() {
  const [target, setTarget] = useState<Route>(null);

  useEffect(() => {
    (async () => {
      // 1. Active admin session → go straight to dashboard
      const adminSession = await getAdminSession();
      if (adminSession) {
        setTarget('/(admin)/dashboard');
        return;
      }

      // 2. Check regular user session
      const user = await UserStore.get();

      if (!user.id) {
        setTarget('/(auth)/welcome');
        return;
      }

      if (user.isBlocked || user.status === 'blocked') {
        setTarget('/(auth)/welcome');
        return;
      }

      // 3. Authenticated regular user → home tabs
      setTarget('/(tabs)');
    })();
  }, []);

  if (target === null) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0A0F1E' }}>
        <ActivityIndicator color="#0A84FF" size="large" />
      </View>
    );
  }

  return <Redirect href={target} />;
}
