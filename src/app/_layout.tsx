import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';

import { colours } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded] = useFonts({
    'OpenSans-Regular': require('@/assets/fonts/OpenSans-Regular.ttf'),
    'OpenSans-SemiBold': require('@/assets/fonts/OpenSans-SemiBold.ttf'),
    'OpenSans-Bold': require('@/assets/fonts/OpenSans-Bold.ttf'),
    'OpenSans-Italic': require('@/assets/fonts/OpenSans-Italic.ttf'),
  });

  useEffect(() => {
    if (loaded) {
      void SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return <View style={{ flex: 1, backgroundColor: colours.navy }} />;
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colours.navy },
        }}
      />
    </>
  );
}
