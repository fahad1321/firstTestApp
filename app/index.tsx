import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import { UserStore } from '@/constants/user-store';
import { getAdminSession } from '@/services/admin/admin-auth';
import { SessionService } from '@/services/auth/session-service';

type Route =
  | '/(auth)/welcome'
  | '/(auth)/login'
  | '/(tabs)'
  | '/(admin)/dashboard'
  | '/(admin)/login'
  | null;

export default function RootIndex() {
  const [target, setTarget] = useState<Route>(null);

  useEffect(() => {
    (async () => {
      // 1. Active admin session → validate and go to dashboard
      const adminSession = await getAdminSession();
      if (adminSession) {
        setTarget('/(admin)/dashboard');
        return;
      }

      // 2. Restore user session — refreshes Firebase token if near expiry,
      //    clears storage and redirects to login if the token has hard-expired.
      const { valid, expired } = await SessionService.restoreSession();

      if (expired) {
        // Token was present but expired — send to login (not welcome) so the
        // user can sign back in without going through onboarding again.
        setTarget('/(auth)/login');
        return;
      }

      if (!valid) {
        setTarget('/(auth)/welcome');
        return;
      }

      // 3. Session is valid — check user record
      const user = await UserStore.get();

      if (!user.id) {
        setTarget('/(auth)/welcome');
        return;
      }

      if (user.isBlocked || user.status === 'blocked') {
        // Blocked users are signed out so they cannot re-enter via back nav
        await SessionService.signOut();
        setTarget('/(auth)/welcome');
        return;
      }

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
