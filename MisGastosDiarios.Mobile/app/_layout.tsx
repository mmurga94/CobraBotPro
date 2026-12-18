import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import 'react-native-reanimated';

import { AuthProvider, useAuth } from '@/features/auth/AuthContext';
import { SubscriptionProvider, useSubscription } from '@/features/subscriptions/SubscriptionContext';
import { useFlushOnboardingData } from '@/features/onboarding/useFlushOnboardingData';
import '@/features/notifications/foregroundHandler';
import { removeDailyReminder } from '@/features/notifications/dailyReminder';
import { usePushNotifications } from '@/features/notifications/usePushNotifications';
import { usePendingAlarm } from '@/features/pendingAlarm/usePendingAlarm';
import { requestQuickAdd } from '@/features/expenses/quickAddLauncher';
import { hasAiConsent } from '@/features/aiConsent/aiConsent';
import { initRevenueCat } from '@/lib/revenuecatClient';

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
  ErrorBoundary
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
  const { session, initializing } = useAuth();
  const { isActive, firstSyncDone } = useSubscription();
  const segments = useSegments();
  const router = useRouter();

  // Se montó la UI principal = se abrió la app (también cuando Android recrea la pantalla con el
  // proceso vivo, p. ej. tras cerrarla desde recientes): pedir el alta rápida.
  useEffect(() => {
    requestQuickAdd('launch');
  }, []);

  // Persiste lo del onboarding una vez que hay cuenta + suscripción activa.
  // `flushing` es true mientras se suben los gastos del onboarding: mostramos el loader hasta
  // que el backend confirme, para no abrir la app con la lista vacía.
  const { flushing } = useFlushOnboardingData();

  useEffect(() => {
    if (fontsLoaded && !initializing) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, initializing]);

  useEffect(() => {
    if (initializing) return;
    if (session && !firstSyncDone) return;

    const inProtectedRoute = segments[0] === '(tabs)' || segments[0] === 'categories' || segments[0] === 'pending' || segments[0] === 'analyst' || segments[0] === 'category-analysis' || segments[0] === 'incomes' || segments[0] === 'goals' || segments[0] === 'debtors' || segments[0] === 'debtor' || segments[0] === 'can-i-spend' || segments[0] === 'payment-methods' || segments[0] === 'email-sync' || segments[0] === 'email-forwarding' || segments[0] === 'settings';
    const onPaywall = segments[0] === 'paywall';
    const onLogin = segments[0] === 'login';
    const onOnboarding = segments[0] === 'onboarding';

    if (!session && inProtectedRoute) {
      // Usuario sin sesión: el onboarding (welcome) es el hub, con login incluido.
      router.replace('/onboarding');
    } else if (session && firstSyncDone && !isActive && !onPaywall && !onOnboarding) {
      router.replace('/paywall');
    } else if (session && isActive && (onLogin || onPaywall || onOnboarding)) {
      router.replace('/(tabs)');
    }
  }, [session, initializing, firstSyncDone, isActive, segments]);

  // El recordatorio diario de las 22:00 ya no existe: se cancela si quedó programado en el teléfono.
  useEffect(() => {
    void removeDailyReminder();
  }, []);

  // Una vez que el usuario está dentro y pagado, se sube el permiso de la IA que quedó pendiente en el
  // teléfono. Guard para correrlo una sola vez.
  const aiConsentSyncedRef = useRef(false);
  useEffect(() => {
    if (session && isActive && firstSyncDone && !aiConsentSyncedRef.current) {
      aiConsentSyncedRef.current = true;
      void hasAiConsent();
    }
  }, [session, isActive, firstSyncDone]);

  // Push de consumos detectados en el correo: solo con sesión activa y suscripción al día, y con
  // el Stack ya montado, porque el tap de una push navega (expo-router lanza si aún no hay navigator).
  const appReady = Boolean(session && isActive && firstSyncDone && fontsLoaded && !flushing);
  usePushNotifications(appReady);
  // La alarma de consumos pendientes: "Revisar" lleva a /pending (también navega) y el iPhone programa la suya.
  usePendingAlarm(appReady);

  if (!fontsLoaded || initializing) {
    return null;
  }

  if ((session && !firstSyncDone) || flushing) {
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
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="categories" options={{ headerShown: false }} />
        <Stack.Screen name="pending" options={{ headerShown: false }} />
        <Stack.Screen name="analyst" options={{ headerShown: false }} />
        <Stack.Screen name="category-analysis" options={{ headerShown: false }} />
        <Stack.Screen name="incomes" options={{ headerShown: false }} />
        <Stack.Screen name="payment-methods" options={{ headerShown: false }} />
        <Stack.Screen name="email-sync" options={{ headerShown: false }} />
        <Stack.Screen name="email-forwarding" options={{ headerShown: false }} />
        <Stack.Screen name="goals" options={{ headerShown: false }} />
        <Stack.Screen name="debtors" options={{ headerShown: false }} />
        <Stack.Screen name="debtor" options={{ headerShown: false }} />
        <Stack.Screen name="can-i-spend" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ headerShown: false }} />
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
