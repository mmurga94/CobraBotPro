import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, usePathname } from 'expo-router';
import { useAuth } from '@/features/auth/AuthContext';

interface DrawerMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

const DRAWER_WIDTH = 280;

const navItems = [
  { label: 'Gastos', icon: 'money' as const, route: '/(tabs)/' },
  { label: 'Ingresos', icon: 'line-chart' as const, route: '/incomes' },
  { label: 'Ahorro y metas', icon: 'flag' as const, route: '/goals' },
  { label: 'Me deben', icon: 'handshake-o' as const, route: '/debtors' },
  { label: 'Analizar', icon: 'pie-chart' as const, route: '/(tabs)/two' },
  { label: 'Analista IA', icon: 'magic' as const, route: '/analyst' },
  { label: '¿Puedo gastar?', icon: 'question-circle' as const, route: '/can-i-spend' },
  { label: 'Categorías', icon: 'list' as const, route: '/categories' },
  { label: 'Medios de pago', icon: 'credit-card' as const, route: '/payment-methods' },
  // El permiso de la IA, la política de privacidad y eliminar la cuenta: se usan poco.
  { label: 'Configuración', icon: 'cog' as const, route: '/settings' },
];

// Va primero y destacado: es lo que hace que los consumos se anoten solos.
const EMAIL_SYNC_ROUTE = '/email-sync';

export default function DrawerMenu({ isOpen, onClose }: DrawerMenuProps) {
  const translateX = useRef(new Animated.Value(DRAWER_WIDTH)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const { user, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: isOpen ? 0 : DRAWER_WIDTH,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: isOpen ? 1 : 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();
  }, [isOpen]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: DRAWER_WIDTH,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => onClose());
  };

  const handleNav = (route: string) => {
    handleClose();
    if (route.startsWith('/(tabs)')) {
      router.replace(route as never);
    } else {
      router.push(route as never);
    }
  };

  const handleSignOut = () => {
    handleClose();
    signOut();
  };

  const emailSyncActive = pathname === EMAIL_SYNC_ROUTE;

  return (
    <Modal visible={isOpen} transparent animationType="none" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        {/* Backdrop */}
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
          <Pressable style={{ flex: 1 }} onPress={handleClose} />
        </Animated.View>
        <Animated.View style={[styles.drawer, { transform: [{ translateX }] }]}>
          <LinearGradient
            colors={['#000614', '#071734']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />
          {/* Header */}
          <View style={styles.drawerHeader}>
            <FontAwesome name="user-circle" size={32} color="#9ca3af" />
            <Text style={styles.emailText} numberOfLines={1}>
              {user?.email ?? ''}
            </Text>
          </View>

          {/* Nav items: en pantallas chicas no entran todos con los ajustes de abajo. */}
          <ScrollView style={styles.nav} contentContainerStyle={styles.navContent}>
            <TouchableOpacity
              style={[styles.syncItem, emailSyncActive && styles.syncItemActive]}
              onPress={() => handleNav(EMAIL_SYNC_ROUTE)}
              activeOpacity={0.8}
            >
              <View style={styles.syncIcon}>
                <FontAwesome name="envelope" size={15} color="#ffffff" />
              </View>
              <View style={styles.syncTexts}>
                <Text style={styles.syncLabel}>Sincronizar correo</Text>
                <Text style={styles.syncSub}>Tus consumos se anotan solos</Text>
              </View>
              <FontAwesome name="chevron-right" size={12} color="#4ade80" />
            </TouchableOpacity>

            {navItems.map((item) => {
              const isActive =
                pathname === item.route.replace('/(tabs)', '') ||
                (item.route === '/(tabs)/' && pathname === '/') ||
                (item.route === '/categories' && pathname === '/categories');
              return (
                <TouchableOpacity
                  key={item.route}
                  style={[styles.navItem, isActive && styles.navItemActive]}
                  onPress={() => handleNav(item.route)}
                >
                  <FontAwesome
                    name={item.icon}
                    size={18}
                    color={isActive ? '#ffffff' : '#9ca3af'}
                    style={styles.navIcon}
                  />
                  <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
              <FontAwesome name="sign-out" size={18} color="#f87171" style={styles.navIcon} />
              <Text style={styles.signOutText}>Cerrar sesión</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
  },
  drawer: {
    width: DRAWER_WIDTH,
    backgroundColor: 'transparent',
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255,255,255,0.10)',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  drawerHeader: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.10)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  emailText: {
    color: '#e5e7eb',
    fontSize: 14,
    flex: 1,
  },
  nav: {
    flex: 1,
  },
  navContent: {
    paddingTop: 12,
    paddingHorizontal: 12,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 4,
  },
  navItemActive: {
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  navIcon: {
    width: 24,
  },
  navLabel: {
    color: '#9ca3af',
    fontSize: 15,
    marginLeft: 8,
  },
  navLabelActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
  syncItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#16a34a66',
    backgroundColor: '#16a34a1f',
    marginBottom: 10,
  },
  syncItemActive: {
    backgroundColor: '#16a34a33',
  },
  syncIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#16a34a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncTexts: {
    flex: 1,
  },
  syncLabel: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  syncSub: {
    color: '#86efac',
    fontSize: 12,
    marginTop: 1,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.10)',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  signOutText: {
    color: '#f87171',
    fontSize: 15,
    marginLeft: 8,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
});
