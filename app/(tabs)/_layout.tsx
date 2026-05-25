import React, { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';

import DrawerMenu from '@/components/DrawerMenu';
import { GradientIcon } from '@/components/GradientIcon';
import { CreateExpenseModal } from '@/features/expenses/components/CreateExpenseModal';
import { ImportFromPhotoModal } from '@/features/expenses/components/ImportFromPhotoModal';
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
  const [createOpen, setCreateOpen] = useState(false);
  const { localCurrency } = useUserSettings();

  return (
    <>
      <DrawerMenu isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: '#000614' },
          tabBarBackground: TabBarBackground,
          tabBarStyle: { ...styles.tabBar, left: PILL_MARGIN, right: PILL_MARGIN },
          tabBarLabelStyle: { color: '#9ca3af', fontSize: 11 },
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: 'Gastos',
            tabBarIcon: ({ focused }) => <TabIcon name="cash-outline" focused={focused} />,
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
          name="add"
          options={{
            title: 'Agregar',
            tabBarButton: () => (
              <Pressable
                onPress={() => setImportOpen(true)}
                style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 }}
              >
                <Ionicons name="add-circle-outline" size={20} color="#9ca3af" />
                <Text style={{ fontSize: 11, color: '#9ca3af' }}>Agregar</Text>
              </Pressable>
            ),
          }}
        />
        <Tabs.Screen
          name="menu"
          options={{
            title: 'Menú',
            tabBarButton: () => (
              <Pressable
                onPress={() => setDrawerOpen(true)}
                style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 }}
              >
                <Ionicons name="menu-outline" size={20} color="#9ca3af" />
                <Text style={{ fontSize: 11, color: '#9ca3af' }}>Menú</Text>
              </Pressable>
            ),
          }}
        />
      </Tabs>

      <ImportFromPhotoModal
        visible={importOpen}
        onClose={() => setImportOpen(false)}
        onSuccess={() => {}}
        localCurrency={localCurrency}
        onAddManual={() => {
          setImportOpen(false);
          setTimeout(() => setCreateOpen(true), 300);
        }}
      />
      <CreateExpenseModal
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={() => {}}
        localCurrency={localCurrency}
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
});
