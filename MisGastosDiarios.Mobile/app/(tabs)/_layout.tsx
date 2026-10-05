import React, { useEffect, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { AppState, Platform, Pressable, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import * as Notifications from 'expo-notifications';

import DrawerMenu from '@/components/DrawerMenu';
import { GradientIcon } from '@/components/GradientIcon';
import { ExpenseFormModal } from '@/features/expenses/components/ExpenseFormModal';
import { ImportFromPhotoModal } from '@/features/expenses/components/ImportFromPhotoModal';
import { useAuth } from '@/features/auth/AuthContext';
import { readPendingPushData } from '@/features/notifications/pendingActions';
import { isQuickReviewOpen } from '@/features/pending/quickReview/quickReviewState';
import { usePendingCount } from '@/features/pending/hooks/usePendingCount';
import { useUserSettings } from '@/features/settings/hooks/useUserSettings';

const PILL_MARGIN = 28;

// El alta del arranque se muestra una sola vez por ejecución de la app, aunque el tab layout se remonte.
let quickAddShownAtLaunch = false;

// En Android abrir la app desde el ícono casi siempre la reanuda (el sistema no la cierra): volver
// después de este tiempo cuenta como abrirla. Menos que esto es ir y volver de otra app (el banco,
// la cámara) y no debe interrumpir.
const QUICK_ADD_AFTER_BACKGROUND_MS = 10 * 60 * 1000;

/** En iOS el tap en una push de consumo abre /pending: el alta no debe taparla. */
function launchedFromPendingPush(): boolean {
  if (Platform.OS !== 'ios') return false;
  const content = Notifications.getLastNotificationResponse()?.notification.request.content;
  return !!content && readPendingPushData(content)?.action === 'review-pending';
}

function TabBarBackground() {
  return (
    <View style={styles.tabBarBg}>
      <BlurView intensity={60} tint="dark" style={StyleSheet.absoluteFillObject} />
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: 'rgba(7,23,52,0.5)' }]} />
    </View>
  );
}

function TabIcon({ name, focused }: { name: keyof typeof Ionicons.glyphMap; focused: boolean }) {
  if (focused) {
    return <GradientIcon name={name} size={20} />;
  }
  return <Ionicons name={name} size={20} color="#9ca3af" />;
}

export default function TabLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const { localCurrency } = useUserSettings();
  const { count: pendingCount } = usePendingCount();
  const { sessionRestored } = useAuth();

  // Al abrir la app ya logueado, lo primero es registrar un gasto: es el uso del día a día (el
  // análisis se mira de vez en cuando). Tras un login u onboarding recién hechos no se abre.
  useEffect(() => {
    if (!sessionRestored || quickAddShownAtLaunch) return;
    quickAddShownAtLaunch = true;
    if (!launchedFromPendingPush()) setCreateOpen(true);
  }, [sessionRestored]);

  // Lo mismo al volver a la app después de un rato.
  const importOpenRef = useRef(importOpen);
  importOpenRef.current = importOpen;
  useEffect(() => {
    let backgroundAt: number | null = null;
    const sub = AppState.addEventListener('change', state => {
      if (state === 'background') {
        backgroundAt = Date.now();
        return;
      }
      if (state !== 'active' || backgroundAt === null) return;
      const away = Date.now() - backgroundAt;
      backgroundAt = null;
      // No tapar la revisión rápida de una push ni una importación por foto a medias.
      if (away >= QUICK_ADD_AFTER_BACKGROUND_MS && !isQuickReviewOpen() && !importOpenRef.current) {
        setCreateOpen(true);
      }
    });
    return () => sub.remove();
  }, []);

  function switchModal(close: () => void, open: () => void) {
    close();
    setTimeout(open, 300);
  }

  return (
    <>
      <DrawerMenu isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: '#000614' },
          tabBarBackground: TabBarBackground,
          tabBarStyle: { ...styles.tabBar, left: PILL_MARGIN, right: PILL_MARGIN },
          tabBarLabelStyle: { color: '#9ca3af', fontSize: 10 },
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: 'Gastos',
            tabBarIcon: ({ focused }) => <TabIcon name="cash-outline" focused={focused} />,
            // Consumos detectados en el correo esperando categoría; el acceso está en el banner
            // de la pantalla de Gastos.
            tabBarBadge: pendingCount > 0 ? pendingCount : undefined,
            tabBarBadgeStyle: { backgroundColor: '#a78bfa', fontSize: 10 },
          }}
        />
        <Tabs.Screen
          name="budgets"
          options={{
            title: 'Presupuesto',
            tabBarIcon: ({ focused }) => <TabIcon name="wallet-outline" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="add"
          options={{
            title: 'Agregar',
            tabBarButton: () => (
              <Pressable
                onPress={() => setImportOpen(true)}
                style={({ pressed }) => [styles.addButtonWrapper, pressed && { opacity: 0.85 }]}
              >
                <View style={styles.addButtonCircle}>
                  <Ionicons name="add" size={30} color="#ffffff" />
                </View>
              </Pressable>
            ),
          }}
        />
        <Tabs.Screen
          name="two"
          options={{
            title: 'Analizar',
            tabBarIcon: ({ focused }) => <TabIcon name="pie-chart-outline" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="menu"
          options={{
            title: 'Config.',
            tabBarIcon: ({ focused }) => <TabIcon name="settings-outline" focused={focused} />,
          }}
          listeners={{
            tabPress: (e) => {
              e.preventDefault();
              setDrawerOpen(true);
            },
          }}
        />
      </Tabs>

      <ImportFromPhotoModal
        visible={importOpen}
        onClose={() => setImportOpen(false)}
        onSuccess={() => {}}
        localCurrency={localCurrency}
        onAddManual={() => switchModal(() => setImportOpen(false), () => setCreateOpen(true))}
      />
      <ExpenseFormModal
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={() => {}}
        localCurrency={localCurrency}
        onImportFromPhoto={() => switchModal(() => setCreateOpen(false), () => setImportOpen(true))}
      />
    </>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    bottom: 16,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'transparent',
    borderTopWidth: 0,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    elevation: 0,
  },
  tabBarBg: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
    borderRadius: 32,
  },
  addButtonWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0A84FF',
    transform: [{ translateY: -8 }],
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
  },
});
