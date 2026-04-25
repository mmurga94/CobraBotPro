import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import 'react-native-reanimated';

import { AuthProvider, useAuth } from '@/features/auth/AuthContext';
import { initRevenueCat } from '@/lib/revenuecatClient';
import { SubscriptionProvider, useSubscription } from '@/features/subscriptions/SubscriptionContext';

initRevenueCat();

const AppTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#111827',
    card: '#111827',
  },
};

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  return (
    <AuthProvider>
      <SubscriptionProvider>
        <RootLayoutNav fontsLoaded={fontsLoaded} />
      </SubscriptionProvider>
    </AuthProvider>
  );
}

function RootLayoutNav({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { session, loading: authLoading } = useAuth();
  const { isActive, firstSyncDone } = useSubscription();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (fontsLoaded && !authLoading) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, authLoading]);

  useEffect(() => {
    if (authLoading) return;
    if (session && !firstSyncDone) return;

    const inProtectedRoute = segments[0] === '(tabs)' || segments[0] === 'categories';
    const onPaywall = segments[0] === 'paywall';
    const onLogin = segments[0] === 'login';

    if (!session && inProtectedRoute) {
      router.replace('/paywall');
    } else if (session && firstSyncDone && !isActive && !onPaywall) {
      router.replace('/paywall');
    } else if (session && isActive && (onLogin || onPaywall)) {
      router.replace('/(tabs)');
    }
  }, [session, authLoading, firstSyncDone, isActive, segments]);

  if (!fontsLoaded || authLoading) {
    return null;
  }

  if (session && !firstSyncDone) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color="#4ade80" size="large" />
      </View>
    );
  }

  return (
    <ThemeProvider value={AppTheme}>
      <Stack screenOptions={{ contentStyle: { backgroundColor: '#111827' } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="categories" options={{ headerShown: false }} />
        <Stack.Screen name="paywall" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
      </Stack>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
