import { getAdminSession } from '@/services/admin/admin-auth';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

export default function AdminIndex() {
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed]     = useState(false);

  useEffect(() => {
    getAdminSession().then(session => {
      setAuthed(!!session);
      setChecking(false);
    });
  }, []);

  if (checking) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0F172A' }}>
        <ActivityIndicator color="#0A84FF" size="large" />
      </View>
    );
  }

  return <Redirect href={authed ? '/(admin)/dashboard' : '/(admin)/login'} />;
}
