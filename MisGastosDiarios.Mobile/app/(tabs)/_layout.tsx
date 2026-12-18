import React, { useEffect, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';

import DrawerMenu from '@/components/DrawerMenu';
import { GradientIcon } from '@/components/GradientIcon';
import { ExpenseTemplate } from '@/features/expenses/api/expenseTemplatesApi';
import { ExpenseFormModal } from '@/features/expenses/components/ExpenseFormModal';
import { ImportFromPhotoModal } from '@/features/expenses/components/ImportFromPhotoModal';
import { subscribeQuickAddRequests, takeQuickAddRequest } from '@/features/expenses/quickAddLauncher';
import { useAuth } from '@/features/auth/AuthContext';
import { hasUnhandledNotificationTap } from '@/features/notifications/usePushNotifications';
import { hasPendingAlarmReview } from '@/features/pendingAlarm/usePendingAlarm';
import { usePendingCount } from '@/features/pending/hooks/usePendingCount';
import { useUserSettings } from '@/features/settings/hooks/useUserSettings';

const PILL_MARGIN = 28;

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
  // "Desde foto" del alta manual abre directo en la foto; el "+", en "Agregar gasto" (manual o foto).
  const [importAtPhoto, setImportAtPhoto] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [templateToUse, setTemplateToUse] = useState<ExpenseTemplate | null>(null);
  const { localCurrency } = useUserSettings();
  const { count: pendingCount } = usePendingCount();
  const { sessionRestored } = useAuth();
  const router = useRouter();

  // Al abrir la app, lo primero es registrar un gasto: es el uso del día a día (el análisis se mira
  // de vez en cuando). Cuándo cuenta como "abrir la app" lo decide quickAddLauncher.
  const importOpenRef = useRef(importOpen);
  importOpenRef.current = importOpen;
  useEffect(() => {
    function handleQuickAddRequest() {
      const reason = takeQuickAddRequest();
      if (!reason) return;
      // Recién logueado (login u onboarding en esta ejecución) no se interrumpe la primera vista, ni se
      // tapa la pantalla que abrió el toque de una notificación (la revisión del consumo o el reenvío) ni
      // la revisión que abrió "Revisar" en la alarma de pendientes.
      if (reason === 'launch' && (!sessionRestored || hasUnhandledNotificationTap() || hasPendingAlarmReview())) return;
      // Tampoco se tapa una importación por foto a medias.
      if (importOpenRef.current) return;
      setCreateOpen(true);
    }
    handleQuickAddRequest();
    return subscribeQuickAddRequests(handleQuickAddRequest);
  }, [sessionRestored]);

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
                onPress={() => {
                  setImportAtPhoto(false);
                  setImportOpen(true);
                }}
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
        startAtPhoto={importAtPhoto}
        onOpenEmailSync={() => switchModal(() => setImportOpen(false), () => router.push('/email-sync'))}
        onUseTemplate={template => switchModal(() => setImportOpen(false), () => {
          setTemplateToUse(template);
          setCreateOpen(true);
        })}
      />
      <ExpenseFormModal
        visible={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setTemplateToUse(null);
        }}
        initialTemplate={templateToUse}
        onSuccess={() => {}}
        localCurrency={localCurrency}
        onImportFromPhoto={() => switchModal(() => setCreateOpen(false), () => {
          setImportAtPhoto(true);
          setImportOpen(true);
        })}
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
