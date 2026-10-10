import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, usePathname } from 'expo-router';
import { useAuth } from '@/features/auth/AuthContext';
import { apiClient } from '@/lib/apiClient';
import { isReminderEnabled, setReminderEnabled } from '@/features/notifications/dailyReminder';
import { hasAiConsent, revokeAiConsent } from '@/features/aiConsent/aiConsent';
import { useAiConsent } from '@/features/aiConsent/useAiConsent';
import { PRIVACY_POLICY_URL } from '@/constants/legalLinks';

interface DrawerMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

const DRAWER_WIDTH = 280;

const navItems = [
  { label: 'Gastos', icon: 'money' as const, route: '/(tabs)/' },
  { label: 'Ingresos', icon: 'line-chart' as const, route: '/incomes' },
  { label: 'Ahorro y metas', icon: 'flag' as const, route: '/goals' },
  { label: 'Analizar', icon: 'pie-chart' as const, route: '/(tabs)/two' },
  { label: 'Analista IA', icon: 'magic' as const, route: '/analyst' },
  { label: '¿Puedo gastar?', icon: 'question-circle' as const, route: '/can-i-spend' },
  { label: 'Categorías', icon: 'list' as const, route: '/categories' },
  { label: 'Medios de pago', icon: 'credit-card' as const, route: '/payment-methods' },
  { label: 'Sincronizar correo', icon: 'envelope' as const, route: '/email-sync' },
];

export default function DrawerMenu({ isOpen, onClose }: DrawerMenuProps) {
  const translateX = useRef(new Animated.Value(DRAWER_WIDTH)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const { user, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [reminderOn, setReminderOn] = useState(true);
  const [aiOn, setAiOn] = useState(false);
  const aiConsent = useAiConsent();

  // Cargar el estado del recordatorio y del permiso de la IA al abrir el menú.
  useEffect(() => {
    if (!isOpen) return;
    isReminderEnabled().then(setReminderOn);
    hasAiConsent().then(setAiOn);
  }, [isOpen]);

  // Darlo muestra el aviso con lo que va a OpenAI; quitarlo es inmediato.
  const handleToggleAi = async (value: boolean) => {
    if (value) {
      setAiOn(await aiConsent.ensure());
      return;
    }
    setAiOn(false);
    try {
      await revokeAiConsent();
    } catch {
      setAiOn(true);
      Alert.alert('Error', 'No se pudo quitar el permiso. Revisa tu conexión e inténtalo de nuevo.');
    }
  };

  const handleToggleReminder = async (value: boolean) => {
    setReminderOn(value); // feedback inmediato
    const applied = await setReminderEnabled(value);
    // Si pidió activar pero el permiso fue denegado, revertir y avisar.
    if (value && !applied) {
      setReminderOn(false);
      Alert.alert(
        'Activa las notificaciones',
        'Para recibir el recordatorio diario, habilita las notificaciones de Cerdito en los Ajustes de tu teléfono.',
      );
    }
  };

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

  const handleDeleteAccount = () => {
    Alert.alert(
      'Eliminar cuenta',
      'Esto borrará tu cuenta y todos tus datos de forma permanente. No se puede deshacer.\n\nTu suscripción no se cancela automáticamente: gestiónala desde la App Store o Google Play.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiClient.delete('/account');
              handleClose();
              await signOut();
            } catch {
              Alert.alert('Error', 'No se pudo eliminar la cuenta. Inténtalo de nuevo.');
            }
          },
        },
      ],
    );
  };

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

          {/* Recordatorio diario */}
          <View style={styles.reminderRow}>
            <FontAwesome name="bell" size={18} color="#9ca3af" style={styles.navIcon} />
            <View style={styles.reminderTextWrap}>
              <Text style={styles.reminderLabel}>Recordatorio diario</Text>
              <Text style={styles.reminderSub}>Todos los días a las 10:00 PM</Text>
            </View>
            <Switch
              value={reminderOn}
              onValueChange={handleToggleReminder}
              trackColor={{ false: '#374151', true: '#16a34a' }}
              thumbColor="#ffffff"
            />
          </View>

          {/* Permiso para mandar sus datos a la IA (features/aiConsent) */}
          <View style={styles.reminderRow}>
            <FontAwesome name="magic" size={18} color="#9ca3af" style={styles.navIcon} />
            <View style={styles.reminderTextWrap}>
              <Text style={styles.reminderLabel}>IA con tus datos</Text>
              <Text style={styles.reminderSub}>Analista, fotos y correos · OpenAI</Text>
            </View>
            <Switch
              value={aiOn}
              onValueChange={handleToggleAi}
              trackColor={{ false: '#374151', true: '#16a34a' }}
              thumbColor="#ffffff"
            />
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.signOutButton} onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}>
              <FontAwesome name="lock" size={18} color="#9ca3af" style={styles.navIcon} />
              <Text style={styles.deleteText}>Política de privacidad</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
              <FontAwesome name="sign-out" size={18} color="#f87171" style={styles.navIcon} />
              <Text style={styles.signOutText}>Cerrar sesión</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.signOutButton} onPress={handleDeleteAccount}>
              <FontAwesome name="trash" size={18} color="#9ca3af" style={styles.navIcon} />
              <Text style={styles.deleteText}>Eliminar cuenta</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
        {aiConsent.sheet}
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
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.10)',
  },
  reminderTextWrap: {
    flex: 1,
    marginLeft: 8,
  },
  reminderLabel: {
    color: '#e5e7eb',
    fontSize: 15,
  },
  reminderSub: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 2,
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
  deleteText: {
    color: '#9ca3af',
    fontSize: 14,
    marginLeft: 8,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
});
