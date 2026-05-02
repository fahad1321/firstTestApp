import { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { initContainer } from '@/src/infrastructure/container';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    initContainer().then(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="splash" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(admin)" />
        <Stack.Screen name="property/[id]" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="map" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="notifications" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="chat/[id]" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="user/[id]" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="verification" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="reviews" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="onboarding" options={{ presentation: 'card', animation: 'fade' }} />
        <Stack.Screen name="premium" options={{ presentation: 'card', animation: 'slide_from_right' }} />
      </Stack>
      <StatusBar style="auto" />
    </>
  );
}
