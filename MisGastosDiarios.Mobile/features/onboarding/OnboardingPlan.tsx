import { Ionicons } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, View } from 'react-native'
import { CARD_BANKS, joinEs } from '@/constants/supportedSources'
import { PainId, PaymentId, usesCard } from './answers'
import { PrimaryButton } from './OnboardingUI'
import { OnboardingGoal } from './onboardingStorage'

// "Tu plan": lo que va a hacer Cerdito según las respuestas, con los avisos del banco primero. Antes,
// un momento de "Armando tu plan…" para que el plan se sienta hecho a medida (lo es: sale de las
// respuestas).

type Item = { icon: keyof typeof Ionicons.glyphMap; text: string }

interface Props {
  goals: OnboardingGoal[]
  pains: PainId[]
  payments: PaymentId[]
  /** Bancos y billeteras elegidos cuyos avisos ya lee Cerdito. */
  sources: string[]
  onNext: () => void
}

function buildPlan({ goals, pains, payments, sources }: Omit<Props, 'onNext'>): { main: Item & { detail: string }; items: Item[] } {
  const items: Item[] = []
  let main: Item & { detail: string }
  if (sources.length > 0) {
    main = {
      icon: 'notifications-outline',
      text: `Tus consumos de ${joinEs(sources)} te llegan solos`,
      detail: 'Apenas pagas y con su categoría. Ya no anotas nada.',
    }
    if (payments.includes('cash')) items.push({ icon: 'camera-outline', text: 'Lo que pagas en efectivo: foto del ticket o a mano' })
  } else if (usesCard(payments)) {
    main = {
      icon: 'camera-outline',
      text: 'Tus movimientos, con una foto',
      detail: `Todavía no leemos los avisos de tu banco (hoy: ${joinEs(CARD_BANKS.map(b => b.name))}): tómale foto a tus movimientos y Cerdito los ordena.`,
    }
  } else {
    main = {
      icon: 'camera-outline',
      text: 'Tus gastos, anotados en segundos',
      detail: 'Foto del ticket o a mano, y Cerdito los ordena por categoría.',
    }
  }

  if (goals.includes('month') || pains.includes('left') || pains.includes('tight')) {
    items.push({ icon: 'wallet-outline', text: 'Un presupuesto para saber cada día cuánto te queda' })
  }
  if (goals.includes('track') || pains.includes('small')) {
    items.push({ icon: 'stats-chart-outline', text: 'Ves en qué se te va la plata, por categoría' })
  }
  if (goals.includes('save')) {
    items.push({ icon: 'trophy-outline', text: 'Metas de ahorro para ver cuánto llevas' })
  }
  if (items.length < 2) {
    for (const extra of [
      { icon: 'wallet-outline', text: 'Un presupuesto para saber cada día cuánto te queda' },
      { icon: 'stats-chart-outline', text: 'Ves en qué se te va la plata, por categoría' },
    ] as Item[]) {
      if (items.length < 2 && !items.some(i => i.icon === extra.icon)) items.push(extra)
    }
  }
  return { main, items }
}

export function OnboardingPlan({ onNext, ...answers }: Props) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 1400)
    return () => clearTimeout(timer)
  }, [])

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color="#4ade80" size="large" />
        <Text style={styles.loadingText}>Armando tu plan…</Text>
      </View>
    )
  }

  const { main, items } = buildPlan(answers)
  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Image source={require('../../assets/images/mascot.png')} style={styles.mascot} resizeMode="contain" />
        <Text style={styles.title}>Tu plan está listo</Text>
        <Text style={styles.subtitle}>Con lo que nos contaste, así te va a ayudar Cerdito:</Text>

        <View style={styles.main}>
          <View style={styles.mainRow}>
            <View style={styles.mainIcon}>
              <Ionicons name={main.icon} size={20} color="#fff" />
            </View>
            <Text style={styles.mainText}>{main.text}</Text>
          </View>
          <Text style={styles.mainDetail}>{main.detail}</Text>
        </View>

        <View style={styles.items}>
          {items.map(item => (
            <View key={item.icon} style={styles.itemRow}>
              <View style={styles.itemIcon}>
                <Ionicons name={item.icon} size={18} color="#4ade80" />
              </View>
              <Text style={styles.itemText}>{item.text}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton label={answers.sources.length > 0 ? 'Ver cómo te avisa' : 'Continuar'} onPress={onNext} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  loadingText: { color: '#86efac', fontSize: 16, fontWeight: '600' },
  content: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 16 },
  mascot: { alignSelf: 'center', width: 120, height: 80, marginBottom: 12 },
  title: { color: '#f9fafb', fontSize: 26, lineHeight: 32, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  subtitle: { color: '#86efac', fontSize: 15, lineHeight: 22, textAlign: 'center', marginBottom: 22 },
  main: {
    gap: 6,
    padding: 14,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#16a34a',
    backgroundColor: '#052e1666',
    marginBottom: 14,
  },
  mainRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mainIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#16a34a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainText: { flex: 1, color: '#f9fafb', fontSize: 16, lineHeight: 22, fontWeight: '700' },
  mainDetail: { color: '#bbf7d0', fontSize: 14, lineHeight: 20, paddingLeft: 52 },
  items: { gap: 14, paddingHorizontal: 2 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  itemIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#16a34a26',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: { flex: 1, color: '#e5e7eb', fontSize: 15, lineHeight: 21 },
  footer: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16 },
})
