import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useState } from 'react';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import Purchases, { PurchasesPackage } from 'react-native-purchases';
import { useOfferings } from '@/features/subscriptions/hooks/useOfferings';
import { useAuth } from '@/features/auth/AuthContext';
import { useSubscription } from '@/features/subscriptions/SubscriptionContext';

const FEATURES = [
  { icon: 'bar-chart', text: 'Registro ilimitado de gastos' },
  { icon: 'camera', text: 'Importa gastos desde fotos con IA' },
  { icon: 'pie-chart', text: 'Análisis y gráficas por categoría' },
  { icon: 'tags', text: 'Organiza con categorías y etiquetas' },
  { icon: 'globe', text: 'Seguimiento en tu moneda local' },
];

function getPlanLabel(pkg: PurchasesPackage): string {
  switch (pkg.packageType) {
    case 'ANNUAL': return 'Anual';
    case 'MONTHLY': return 'Mensual';
    case 'WEEKLY': return 'Semanal';
    default: return 'Plan';
  }
}

function getSavingsBadge(pkg: PurchasesPackage, allPackages: PurchasesPackage[]): string | null {
  if (pkg.packageType !== 'ANNUAL') return null;
  const monthly = allPackages.find(p => p.packageType === 'MONTHLY');
  if (!monthly) return null;
  const fullYearMonthly = monthly.product.price * 12;
  const savings = Math.round((1 - pkg.product.price / fullYearMonthly) * 100);
  return savings > 0 ? `AHORRA ${savings}%` : null;
}

export default function PaywallScreen() {
  const router = useRouter();
  const { packages, loading: offeringsLoading } = useOfferings();
  const { session, signOut } = useAuth();
  const { refresh } = useSubscription();
  const [selectedPackage, setSelectedPackage] = useState<PurchasesPackage | null>(null);
  const [purchasing, setPurchasing] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const activePackage = selectedPackage ?? packages[0] ?? null;

  async function handlePurchase() {
    if (!activePackage) return;
    setPurchasing(true);
    try {
      await Purchases.purchasePackage(activePackage);
      if (session) {
        await refresh();
      } else {
        router.replace('/login?mode=signup');
      }
    } catch (err: any) {
      if (!err.userCancelled) {
        Alert.alert('Error', err.message ?? 'No se pudo completar la compra. Intenta nuevamente.');
      }
    } finally {
      setPurchasing(false);
    }
  }

  async function handleRestore() {
    setRestoring(true);
    try {
      const customerInfo = await Purchases.restorePurchases();
      const hasPremium = customerInfo.entitlements.active['Mis Gastos Diarios Premium'] !== undefined;

      if (session) {
        const isActive = await refresh();
        if (!isActive) {
          Alert.alert('Sin compras previas', 'No encontramos suscripciones activas asociadas a tu cuenta.');
        }
      } else if (hasPremium) {
        router.replace('/login');
      } else {
        Alert.alert('Sin compras previas', 'No encontramos suscripciones activas asociadas a tu cuenta.');
      }
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'No se pudo restaurar la compra.');
    } finally {
      setRestoring(false);
    }
  }

  const isLoading = offeringsLoading || purchasing || restoring;

  return (
    <SafeAreaView style={styles.container}>

      {/* Contenido scrolleable */}
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Hero */}
        <LinearGradient colors={['#052e16', '#111827']} style={styles.hero}>
          <Image
            source={require('../assets/images/mascot.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>Controla, Ahorra, Logra</Text>
          <Text style={styles.subtitle}>Lleva el control de tus gastos diarios sin límites</Text>
        </LinearGradient>

        {/* Planes */}
        {offeringsLoading ? (
          <ActivityIndicator color="#4ade80" style={styles.loadingIndicator} />
        ) : (
          <View style={styles.plansContainer}>
            {packages.map((pkg) => {
              const isSelected = activePackage?.identifier === pkg.identifier;
              const badge = getSavingsBadge(pkg, packages);
              const isAnnual = pkg.packageType === 'ANNUAL';
              return (
                <TouchableOpacity
                  key={pkg.identifier}
                  style={[styles.planCard, isSelected && styles.planCardSelected]}
                  onPress={() => setSelectedPackage(pkg)}
                  activeOpacity={0.8}
                >
                  <View style={styles.planRow}>
                    <Text style={[styles.planName, isSelected && styles.planNameSelected]}>
                      {getPlanLabel(pkg)}
                    </Text>
                    {badge && (
                      <View style={styles.savingsBadge}>
                        <Text style={styles.savingsBadgeText}>{badge}</Text>
                      </View>
                    )}
                    <View style={styles.radioOuter}>
                      {isSelected && <View style={styles.radioInner} />}
                    </View>
                  </View>
                  <Text style={styles.planPrice}>{pkg.product.priceString}</Text>
                  <Text style={styles.planSubprice}>
                    {isAnnual ? `Solo ${pkg.product.pricePerMonthString}/mes` : 'Facturado mensualmente'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Beneficios */}
        <View style={styles.featuresContainer}>
          <Text style={styles.featuresTitle}>¿Qué incluye?</Text>
          {FEATURES.map((f) => (
            <View key={f.text} style={styles.featureRow}>
              <View style={styles.featureIconWrap}>
                <FontAwesome name={f.icon as any} size={14} color="#4ade80" />
              </View>
              <Text style={styles.featureText}>{f.text}</Text>
            </View>
          ))}
        </View>

        {/* Espaciado para que el último item no quede tapado por el footer fijo */}
        <View style={{ height: 16 }} />

      </ScrollView>

      {/* Footer fijo */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.ctaButton, isLoading && styles.ctaButtonDisabled]}
          onPress={handlePurchase}
          disabled={isLoading || !activePackage}
          activeOpacity={0.85}
        >
          {purchasing
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.ctaText}>Comenzar ahora</Text>}
        </TouchableOpacity>

        <Text style={styles.ctaSubtext}>Cancela cuando quieras · Sin compromisos</Text>

        <View style={styles.footerLinks}>
          {session ? (
            <TouchableOpacity onPress={signOut} disabled={isLoading}>
              <Text style={styles.logoutText}>Cerrar sesión</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => router.push('/login')} disabled={isLoading}>
              <Text style={styles.loginLinkText}>Ya tengo cuenta</Text>
            </TouchableOpacity>
          )}
          <Text style={styles.footerDot}>·</Text>
          <TouchableOpacity onPress={handleRestore} disabled={isLoading}>
            {restoring
              ? <ActivityIndicator color="#6b7280" size="small" />
              : <Text style={styles.restoreText}>Restaurar compras</Text>}
          </TouchableOpacity>
          <Text style={styles.footerDot}>·</Text>
          <TouchableOpacity onPress={() => Linking.openURL('https://gentle-dune-059a33910.7.azurestaticapps.net/privacy-policy.html')}>
            <Text style={styles.restoreText}>Privacidad</Text>
          </TouchableOpacity>
          <Text style={styles.footerDot}>·</Text>
          <TouchableOpacity onPress={() => Linking.openURL('https://gentle-dune-059a33910.7.azurestaticapps.net/terms.html')}>
            <Text style={styles.restoreText}>Términos</Text>
          </TouchableOpacity>
        </View>
      </View>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111827',
  },
  scroll: {
    paddingBottom: 8,
    alignItems: 'center',
  },

  // Hero
  hero: {
    width: '100%',
    alignItems: 'center',
    paddingTop: 32,
    paddingBottom: 24,
    paddingHorizontal: 24,
  },
  logo: {
    width: 220,
    height: 180,
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#f9fafb',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: '#86efac',
    textAlign: 'center',
    lineHeight: 22,
  },

  // Plans
  loadingIndicator: {
    marginVertical: 32,
  },
  plansContainer: {
    width: '100%',
    paddingHorizontal: 24,
    paddingTop: 20,
    gap: 10,
  },
  planCard: {
    backgroundColor: '#1f2937',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#374151',
    padding: 16,
  },
  planCardSelected: {
    borderColor: '#16a34a',
    backgroundColor: '#052e1666',
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  planName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#9ca3af',
    flex: 1,
  },
  planNameSelected: {
    color: '#f9fafb',
  },
  savingsBadge: {
    backgroundColor: '#16a34a',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  savingsBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4ade80',
  },
  planPrice: {
    fontSize: 22,
    fontWeight: '800',
    color: '#f9fafb',
    marginBottom: 2,
  },
  planSubprice: {
    fontSize: 13,
    color: '#6b7280',
  },

  // Features
  featuresContainer: {
    width: '100%',
    paddingHorizontal: 24,
    paddingTop: 24,
    gap: 14,
  },
  featuresTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#14532d',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    color: '#e5e7eb',
    fontSize: 15,
    flex: 1,
  },

  // Footer fijo
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 16,
    backgroundColor: '#111827',
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
    alignItems: 'center',
    gap: 8,
  },
  ctaButton: {
    width: '100%',
    backgroundColor: '#16a34a',
    borderRadius: 16,
    paddingVertical: 17,
    alignItems: 'center',
  },
  ctaButtonDisabled: {
    opacity: 0.5,
  },
  ctaText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  ctaSubtext: {
    color: '#6b7280',
    fontSize: 12,
  },
  footerLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  footerDot: {
    color: '#4b5563',
    fontSize: 12,
  },
  loginLinkText: {
    color: '#4ade80',
    fontSize: 13,
    fontWeight: '500',
  },
  logoutText: {
    color: '#f87171',
    fontSize: 13,
    fontWeight: '500',
  },
  restoreText: {
    color: '#6b7280',
    fontSize: 13,
  },
});
