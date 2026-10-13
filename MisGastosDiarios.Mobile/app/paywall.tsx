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
import { useEffect, useState } from 'react';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import Purchases, { PurchasesPackage } from 'react-native-purchases';
import { useOfferings } from '@/features/subscriptions/hooks/useOfferings';
import { useAuth } from '@/features/auth/AuthContext';
import { useSubscription } from '@/features/subscriptions/SubscriptionContext';
import { onboardingStorage, OnboardingGoal } from '@/features/onboarding/onboardingStorage';
import { primaryGoal } from '@/features/onboarding/answers';
import { joinEs, SUPPORTED_SOURCES } from '@/constants/supportedSources';
import { PRIVACY_POLICY_URL, TERMS_URL } from '@/constants/legalLinks';

// Título del paywall según la primera meta elegida en el onboarding (corto y personalizado). Fallback
// genérico si no hay meta (p. ej. usuario existente que no pasó por el onboarding).
const PAYWALL_HEADLINE: Record<OnboardingGoal, string> = {
  auto: 'Tus gastos se anotan solos. Tú solo los revisas.',
  track: 'Cada mes, tus gastos claros sin que tengas que pensarlo.',
  month: 'Que ningún fin de mes te vuelva a agarrar desprevenido.',
  save: 'Mira crecer tu ahorro mes a mes, sin esfuerzo.',
};
const PAYWALL_HEADLINE_DEFAULT = 'Lleva el control de tus gastos diarios sin límites.';

// Social proof: testimonio de usuario.
const SOCIAL_PROOF_QUOTE = 'Por fin sé en qué se me iba el sueldo.';
const SOCIAL_PROOF_AUTHOR = '— María G.';

type Feature = { icon: string; text: string; detail?: string };

// Todo lo que trae la suscripción (la tabla "Scope" de CLAUDE.md): al sumar una función, sumarla acá. La
// primera línea dice de qué bancos lee los avisos y, si eligió alguno en el onboarding, lo nombra.
const SOURCES_DETAIL = `Lee los avisos de ${joinEs(SUPPORTED_SOURCES.map(s => s.name))}.`;

const FEATURES: Feature[] = [
  { icon: 'bell', text: 'Tus consumos se anotan solos', detail: SOURCES_DETAIL },
  { icon: 'envelope', text: 'Conecta Outlook o Gmail en un par de minutos' },
  { icon: 'camera', text: 'Importa gastos desde una foto con IA' },
  { icon: 'comments', text: 'Analista IA: pregúntale dónde recortar y cómo ahorrar' },
  { icon: 'question-circle', text: '¿Puedo gastar?: te dice al toque si te alcanza' },
  { icon: 'pie-chart', text: 'Análisis: contra el mes pasado, a dónde vas a llegar y tus hábitos' },
  { icon: 'line-chart', text: 'Tendencias de 6 y 12 meses, también por categoría' },
  { icon: 'calculator', text: 'Presupuesto por categoría' },
  { icon: 'money', text: 'Ingresos y cuánto te queda del mes' },
  { icon: 'trophy', text: 'Tu ahorro total y metas de ahorro' },
  { icon: 'credit-card', text: 'Medios de pago: cuánto gastas con cada tarjeta' },
  { icon: 'bolt', text: 'Plantillas para tus gastos de siempre' },
  { icon: 'tags', text: 'Categorías, super categorías y etiquetas' },
  { icon: 'globe', text: 'Gastos en otras monedas, convertidos a la tuya' },
  { icon: 'clock-o', text: 'Recordatorio diario para anotar lo del día' },
  { icon: 'bar-chart', text: 'Registro ilimitado de gastos' },
];

function getPlanLabel(pkg: PurchasesPackage): string {
  switch (pkg.packageType) {
    case 'ANNUAL': return 'Anual';
    case 'MONTHLY': return 'Mensual';
    case 'WEEKLY': return 'Semanal';
    default: return 'Plan';
  }
}

// Devuelve la duración de la prueba gratuita del plan (p. ej. "14 días") leyendo el introPrice
// de RevenueCat. Solo cuenta como prueba si el precio introductorio es 0.
function getFreeTrialLabel(pkg: PurchasesPackage): string | null {
  const intro = pkg.product.introPrice;
  if (!intro || intro.price !== 0) return null;
  const n = intro.periodNumberOfUnits;
  switch (intro.periodUnit) {
    case 'DAY': return `${n} ${n === 1 ? 'día' : 'días'}`;
    case 'WEEK': return `${n * 7} días`;
    case 'MONTH': return `${n} ${n === 1 ? 'mes' : 'meses'}`;
    case 'YEAR': return `${n} ${n === 1 ? 'año' : 'años'}`;
    default: return null;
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
  const [goal, setGoal] = useState<OnboardingGoal | null>(null);
  // Bancos y billeteras que eligió en el onboarding y cuyos avisos ya lee Cerdito.
  const [banks, setBanks] = useState<string[]>([]);

  useEffect(() => {
    onboardingStorage.getGoals().then(goals => setGoal(primaryGoal(goals)));
    onboardingStorage.getBanks().then(setBanks);
  }, []);

  const features = banks.length > 0
    ? [{ ...FEATURES[0], text: `Tus consumos de ${joinEs(banks)}, anotados solos` }, ...FEATURES.slice(1)]
    : FEATURES;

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
  const activeTrial = activePackage ? getFreeTrialLabel(activePackage) : null;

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
          <Text style={styles.title}>{goal ? PAYWALL_HEADLINE[goal] : PAYWALL_HEADLINE_DEFAULT}</Text>
          <View style={styles.socialProof}>
            <View style={styles.starsRow}>
              {[0, 1, 2, 3, 4].map((i) => (
                <FontAwesome key={i} name="star" size={13} color="#facc15" />
              ))}
            </View>
            <Text style={styles.socialProofQuote}>“{SOCIAL_PROOF_QUOTE}”</Text>
            <Text style={styles.socialProofAuthor}>{SOCIAL_PROOF_AUTHOR}</Text>
          </View>
        </LinearGradient>

        {/* Planes */}
        {offeringsLoading ? (
          <ActivityIndicator color="#4ade80" style={styles.loadingIndicator} />
        ) : (
          <View style={styles.plansContainer}>
            {packages.map((pkg) => {
              const isSelected = activePackage?.identifier === pkg.identifier;
              const badge = getSavingsBadge(pkg, packages);
              const trial = getFreeTrialLabel(pkg);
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
                  {trial && (
                    <View style={styles.trialPill}>
                      <FontAwesome name="gift" size={11} color="#052e16" />
                      <Text style={styles.trialPillText}>{trial} DE PRUEBA</Text>
                    </View>
                  )}
                  <Text style={styles.planPrice}>
                    {pkg.product.priceString}
                    {trial && <Text style={styles.planPriceAfter}>{'  '}después de la prueba</Text>}
                  </Text>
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
          {features.map((f) => (
            <View key={f.text} style={styles.featureRow}>
              <View style={styles.featureIconWrap}>
                <FontAwesome name={f.icon as any} size={14} color="#4ade80" />
              </View>
              <View style={styles.featureTexts}>
                <Text style={styles.featureText}>{f.text}</Text>
                {f.detail && <Text style={styles.featureDetail}>{f.detail}</Text>}
              </View>
            </View>
          ))}
        </View>

        {/* Espaciado para que el último item no quede tapado por el footer fijo */}
        <View style={{ height: 4 }} />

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
            : <Text style={styles.ctaText}>{activeTrial ? 'Comenzar prueba gratis' : 'Comenzar ahora'}</Text>}
        </TouchableOpacity>

        <Text style={styles.ctaSubtext}>
          {activeTrial
            ? `${activeTrial} de prueba, luego se cobra · Cancela cuando quieras`
            : 'Cancela cuando quieras · Sin compromisos'}
        </Text>

        <View style={styles.footerLinks}>
          {session && (
            <>
              <TouchableOpacity onPress={signOut} disabled={isLoading}>
                <Text style={styles.logoutText}>Cerrar sesión</Text>
              </TouchableOpacity>
              <Text style={styles.footerDot}>·</Text>
            </>
          )}
          <TouchableOpacity onPress={handleRestore} disabled={isLoading}>
            {restoring
              ? <ActivityIndicator color="#6b7280" size="small" />
              : <Text style={styles.restoreText}>Restaurar compras</Text>}
          </TouchableOpacity>
          <Text style={styles.footerDot}>·</Text>
          <TouchableOpacity onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}>
            <Text style={styles.restoreText}>Privacidad</Text>
          </TouchableOpacity>
          <Text style={styles.footerDot}>·</Text>
          <TouchableOpacity onPress={() => Linking.openURL(TERMS_URL)}>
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
    paddingTop: 16,
    paddingBottom: 16,
    paddingHorizontal: 24,
  },
  logo: {
    width: 168,
    height: 134,
    marginBottom: 6,
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: '#f9fafb',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 32,
    letterSpacing: -0.3,
  },
  socialProof: {
    alignItems: 'center',
    gap: 5,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  socialProofQuote: {
    fontSize: 14,
    color: '#e5e7eb',
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 20,
  },
  socialProofAuthor: {
    fontSize: 13,
    color: '#9ca3af',
    fontWeight: '600',
  },

  // Plans
  loadingIndicator: {
    marginVertical: 32,
  },
  plansContainer: {
    width: '100%',
    paddingHorizontal: 24,
    paddingTop: 12,
    gap: 8,
  },
  planCard: {
    backgroundColor: '#1f2937',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#374151',
    padding: 12,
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
  trialPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: '#4ade80',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 6,
  },
  trialPillText: {
    color: '#052e16',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  planPrice: {
    fontSize: 22,
    fontWeight: '800',
    color: '#f9fafb',
    marginBottom: 2,
  },
  planPriceAfter: {
    fontSize: 12,
    fontWeight: '500',
    color: '#9ca3af',
  },
  planSubprice: {
    fontSize: 13,
    color: '#6b7280',
  },

  // Features
  featuresContainer: {
    width: '100%',
    paddingHorizontal: 24,
    paddingTop: 16,
    gap: 10,
  },
  featuresTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#14532d',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTexts: {
    flex: 1,
    gap: 2,
  },
  featureText: {
    color: '#e5e7eb',
    fontSize: 14,
  },
  featureDetail: {
    color: '#86efac',
    fontSize: 12,
    lineHeight: 17,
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
