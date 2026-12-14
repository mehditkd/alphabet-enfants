import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors, useAppFonts } from '../components';
import { LaunchLight } from '../components/LaunchLight';
import { BRAND_COLORS } from '../core/brand';
import { DatabaseProvider } from '../storage/database';

// Keep the native splash (Nour on the night sky, A50) until the app can draw the same picture.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const fontsReady = useAppFonts();
  const [launching, setLaunching] = useState(true);
  if (!fontsReady) return <View style={{ flex: 1, backgroundColor: BRAND_COLORS.night }} />;
  return (
    <SafeAreaProvider>
      <DatabaseProvider onError={(e) => console.warn('database', e)}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
      </DatabaseProvider>
      {launching && <LaunchLight onShown={() => SplashScreen.hideAsync().catch(() => {})} onDone={() => setLaunching(false)} />}
    </SafeAreaProvider>
  );
}
