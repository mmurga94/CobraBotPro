import { useState } from 'react'
import {
  ActivityIndicator,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { FontAwesome, Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { GradientIcon } from '@/components/GradientIcon'
import { analystApi, SpendCheck } from '@/features/analyst/api/analystApi'
import { useAiConsent } from '@/features/aiConsent/useAiConsent'
import { currencySymbol } from '@/features/expenses/components/ExpenseCardFields'
import { formatMoney } from '@/features/goals/utils'
import { useUserSettings } from '@/features/settings/hooks/useUserSettings'

const SUGGESTIONS = ['Comer afuera hoy', 'Un café', 'Salir el fin de semana', 'Unas zapatillas de 300']

const VERDICTS: Record<SpendCheck['verdict'], { title: string; icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  yes: { title: 'Sí, adelante', icon: 'checkmark-circle', color: '#4ade80' },
  limited: { title: 'Sí, pero con tope', icon: 'alert-circle', color: '#fbbf24' },
  no: { title: 'Mejor no', icon: 'close-circle', color: '#f87171' },
}

/**
 * Consulta rápida: "¿puedo gastar en esto?". El analista mira el mes, los presupuestos, los ingresos y
 * las metas, y responde sí / con tope / no y hasta cuánto.
 */
export default function CanISpendScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { localCurrency } = useUserSettings()
  const [question, setQuestion] = useState('')
  const [asked, setAsked] = useState('')
  const [result, setResult] = useState<SpendCheck | null>(null)
  const [isChecking, setIsChecking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const aiConsent = useAiConsent()

  const symbol = currencySymbol(localCurrency)
  const canAsk = question.trim().length > 0 && !isChecking

  async function check(text: string) {
    const trimmed = text.trim()
    if (!trimmed || isChecking) return
    if (!(await aiConsent.ensure())) return
    Keyboard.dismiss()
    setQuestion(trimmed)
    setAsked(trimmed)
    setResult(null)
    setError(null)
    setIsChecking(true)
    try {
      setResult(await analystApi.canISpend(trimmed))
    } catch {
      setError('No pude revisar tus gastos. Intenta de nuevo.')
    } finally {
      setIsChecking(false)
    }
  }

  const verdict = result ? VERDICTS[result.verdict] ?? VERDICTS.limited : null

  return (
    <LinearGradient
      colors={['#000614', '#071734']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.container, { paddingTop: insets.top }]}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <FontAwesome name="arrow-left" size={18} color="#9ca3af" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>¿Puedo gastar?</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.iconCircle}>
          <GradientIcon name="wallet-outline" size={32} />
        </View>
        <Text style={styles.title}>¿En qué quieres gastar?</Text>
        <Text style={styles.subtitle}>
          Reviso tu mes, tus presupuestos, tus ingresos y tus metas, y te digo si te alcanza y hasta cuánto.
        </Text>

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={question}
            onChangeText={setQuestion}
            placeholder="Ej. Ir a comer afuera hoy"
            placeholderTextColor="#6b7280"
            maxLength={300}
            returnKeyType="send"
            onSubmitEditing={() => void check(question)}
          />
          <TouchableOpacity
            style={[styles.askBtn, !canAsk && styles.askBtnDisabled]}
            onPress={() => void check(question)}
            disabled={!canAsk}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-forward" size={20} color="#ffffff" />
          </TouchableOpacity>
        </View>

        {!result && !isChecking && (
          <View style={styles.chips}>
            {SUGGESTIONS.map(s => (
              <TouchableOpacity key={s} style={styles.chip} onPress={() => void check(s)} activeOpacity={0.8}>
                <Text style={styles.chipText}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {isChecking && (
          <View style={styles.checking}>
            <ActivityIndicator size="small" color="#a78bfa" />
            <Text style={styles.checkingText}>Revisando tu mes…</Text>
          </View>
        )}

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={() => void check(asked)} activeOpacity={0.7}>
              <Text style={styles.retryText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        )}

        {result && verdict && (
          <View style={[styles.resultCard, { borderColor: verdict.color + '66', backgroundColor: verdict.color + '14' }]}>
            <Text style={styles.resultQuestion} numberOfLines={2}>{asked}</Text>
            <View style={styles.resultHeader}>
              <Ionicons name={verdict.icon} size={30} color={verdict.color} />
              <Text style={[styles.resultTitle, { color: verdict.color }]}>{verdict.title}</Text>
            </View>
            {result.verdict !== 'no' && result.maxAmount != null && result.maxAmount > 0 && (
              <Text style={styles.resultAmount}>Hasta {symbol}{formatMoney(result.maxAmount)}</Text>
            )}
            <Text style={styles.resultReason}>{result.reason}</Text>
          </View>
        )}

        {result && (
          <TouchableOpacity onPress={() => router.push('/analyst')} style={styles.analystLink} activeOpacity={0.7}>
            <Ionicons name="sparkles-outline" size={14} color="#a78bfa" />
            <Text style={styles.analystLinkText}>Profundizar con el Analista IA</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {aiConsent.sheet}
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.10)',
  },
  backBtn: { padding: 4, marginRight: 12 },
  headerTitle: { flex: 1, color: '#ffffff', fontSize: 18, fontWeight: '700' },
  content: { padding: 20 },
  iconCircle: {
    alignSelf: 'center',
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 1,
    borderColor: '#a78bfa55',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    marginTop: 8,
  },
  title: { color: '#ffffff', fontSize: 20, fontWeight: '700', textAlign: 'center' },
  subtitle: { color: '#9ca3af', fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 8, marginBottom: 20 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1,
    color: '#e5e7eb',
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#212835',
    backgroundColor: '#161D29',
  },
  askBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0A84FF',
  },
  askBtnDisabled: { backgroundColor: '#374151' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  chipText: { color: '#c4b5fd', fontSize: 13, fontWeight: '600' },
  checking: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 28 },
  checkingText: { color: '#9ca3af', fontSize: 14 },
  errorBox: { alignItems: 'center', gap: 8, marginTop: 24 },
  errorText: { color: '#f87171', fontSize: 14, textAlign: 'center' },
  retryText: { color: '#a78bfa', fontSize: 14, fontWeight: '600' },
  resultCard: { marginTop: 24, borderRadius: 14, borderWidth: 1, padding: 16, gap: 8 },
  resultQuestion: { color: '#6b7280', fontSize: 12 },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  resultTitle: { fontSize: 22, fontWeight: '700' },
  resultAmount: { color: '#ffffff', fontSize: 26, fontWeight: '700' },
  resultReason: { color: '#e5e7eb', fontSize: 14, lineHeight: 20 },
  analystLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    marginTop: 4,
  },
  analystLinkText: { color: '#a78bfa', fontSize: 13, fontWeight: '600' },
})
