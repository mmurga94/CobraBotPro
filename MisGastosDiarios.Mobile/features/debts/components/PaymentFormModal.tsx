import { Ionicons } from '@expo/vector-icons'
import { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { money } from '@/features/analysis/utils/format'
import { cardStyles, currencySymbol } from '@/features/expenses/components/ExpenseCardFields'
import { debtsApi } from '../api/debtsApi'
import { notifyDebtsChanged } from '../debtsStore'
import { Debt } from '../types'
import { dueStatus, errorMessage, parseAmount, roundMoney, sortDebts, toCents, TONE_COLORS } from '../utils'
import { formStyles } from './formStyles'

interface Props {
  visible: boolean
  onClose: () => void
  debtorId: number
  debtorName: string
  localCurrency: string
  /** Sus deudas: se puede elegir cualquiera de las que no pagó. */
  debts: Debt[]
  /** La deuda elegida al abrir. Sin ella se reparte solo (o va a la única que tiene pendiente). */
  initialDebtId?: number | null
}

/** 'all': se reparte entre sus deudas (POST /payments/cascade); un id: va a esa deuda (POST /payments/direct). */
type Target = 'all' | number

// El largo máximo de la base.
const NOTE_MAX = 500

export function PaymentFormModal({ visible, onClose, debtorId, debtorName, localCurrency, debts, initialDebtId }: Props) {
  const symbol = currencySymbol(localCurrency)
  const unpaid = useMemo(() => sortDebts(debts.filter(debt => !debt.paid && toCents(debt.balance) > 0)), [debts])
  const [target, setTarget] = useState<Target>('all')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Cada vez que se abre: la deuda con la que se abrió, la única pendiente, o repartir.
  useEffect(() => {
    if (!visible) return
    setTarget(initialDebtId ?? (unpaid.length === 1 ? unpaid[0].id : 'all'))
    setAmount('')
    setNote('')
    setError(null)
  }, [visible, initialDebtId])

  // Si la deuda elegida ya no está pendiente (se pagó mientras tanto), se ve y se registra como "repartir".
  const selectedDebt = typeof target === 'number' ? unpaid.find(debt => debt.id === target) : undefined
  const totalCents = unpaid.reduce((sum, debt) => sum + toCents(debt.balance), 0)
  const maxCents = selectedDebt ? toCents(selectedDebt.balance) : totalCents
  const parsedAmount = roundMoney(parseAmount(amount))
  const validAmount = parsedAmount > 0
  const tooMuch = validAmount && toCents(parsedAmount) > maxCents
  const canSave = validAmount && !tooMuch && unpaid.length > 0 && !isSaving
  const remaining = (maxCents - (validAmount ? toCents(parsedAmount) : 0)) / 100

  async function handleSave() {
    if (!canSave) return
    setIsSaving(true)
    setError(null)
    const description = note.trim() || null
    try {
      if (selectedDebt) await debtsApi.addPaymentToDebt(debtorId, selectedDebt.id, parsedAmount, description)
      else await debtsApi.addPaymentToAll(debtorId, parsedAmount, description)
      notifyDebtsChanged()
      onClose()
    } catch (e) {
      setError(errorMessage(e, 'No se pudo registrar el pago. Intenta de nuevo.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={formStyles.safeArea}>
        <KeyboardAvoidingView style={formStyles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={formStyles.header}>
            <View style={formStyles.headerTexts}>
              <Text style={formStyles.title}>Registrar pago</Text>
              <Text style={formStyles.subtitle} numberOfLines={1}>{debtorName} te pagó</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={formStyles.closeBtn}>
              <Text style={formStyles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={formStyles.flex}
            contentContainerStyle={formStyles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {unpaid.length === 0 ? (
              <Text style={styles.empty}>No tiene deudas pendientes.</Text>
            ) : unpaid.length === 1 ? (
              <View style={styles.singleDebt}>
                <Text style={styles.sectionLabel}>Para</Text>
                <DebtOption debt={unpaid[0]} localCurrency={localCurrency} selected />
              </View>
            ) : (
              <View style={styles.options}>
                <Text style={styles.sectionLabel}>¿Qué te está pagando?</Text>
                <TargetOption
                  selected={!selectedDebt}
                  title="Lo que debe, repartido solo"
                  subtitle="Primero lo que vence antes"
                  amount={money(totalCents / 100, localCurrency)}
                  onPress={() => setTarget('all')}
                />
                {unpaid.map(debt => (
                  <DebtOption
                    key={debt.id}
                    debt={debt}
                    localCurrency={localCurrency}
                    selected={selectedDebt?.id === debt.id}
                    onPress={() => setTarget(debt.id)}
                  />
                ))}
              </View>
            )}

            {unpaid.length > 0 && (
              <View style={cardStyles.cardCurrent}>
                <View style={cardStyles.cardContent}>
                  <Text style={cardStyles.cardLabel}>¿Cuánto te pagó?</Text>
                  <View style={cardStyles.amountRow}>
                    <Text style={cardStyles.amountSymbol}>{symbol}</Text>
                    <TextInput
                      style={[cardStyles.cardLargeInput, cardStyles.amountInput, cardStyles.amountInputField]}
                      value={amount}
                      onChangeText={setAmount}
                      keyboardType="decimal-pad"
                      placeholder="0.00"
                      placeholderTextColor="#6b728055"
                      autoFocus
                    />
                    <Ionicons name="pencil-sharp" size={14} color="#64748b" style={cardStyles.inputPencil} />
                  </View>
                  <TouchableOpacity
                    style={styles.allChip}
                    onPress={() => setAmount(String(maxCents / 100))}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.allChipText}>Todo: {money(maxCents / 100, localCurrency)}</Text>
                  </TouchableOpacity>
                  {tooMuch && (
                    <Text style={formStyles.fieldError}>
                      Es más de lo que {selectedDebt ? 'falta de esta deuda' : 'te debe'} ({money(maxCents / 100, localCurrency)}).
                    </Text>
                  )}

                  <Text style={[cardStyles.cardLabel, { marginTop: 12 }]}>Nota (opcional)</Text>
                  <TextInput
                    style={cardStyles.detailInput}
                    value={note}
                    onChangeText={setNote}
                    placeholder="Ej. Por Yape, en efectivo"
                    placeholderTextColor="#6b7280"
                    maxLength={NOTE_MAX}
                  />
                </View>
              </View>
            )}

            {validAmount && !tooMuch && (
              <Text style={styles.outcome}>
                {selectedDebt
                  ? remaining <= 0
                    ? 'Con esto la deuda queda pagada.'
                    : `De esta deuda le quedaría ${money(remaining, localCurrency)}.`
                  : remaining <= 0
                    ? 'Con esto te paga todo lo que te debe.'
                    : `Le quedaría por pagar ${money(remaining, localCurrency)}.`}
              </Text>
            )}
            {!selectedDebt && unpaid.length > 1 && (
              <Text style={formStyles.hint}>
                Se aplica primero a las deudas que vencen antes; las que no tienen fecha, al final.
              </Text>
            )}

            {error && <Text style={formStyles.errorText}>{error}</Text>}

            <TouchableOpacity
              style={[formStyles.submitBtn, formStyles.submitBtnGreen, !canSave && formStyles.submitBtnDisabled]}
              onPress={handleSave}
              disabled={!canSave}
            >
              {isSaving
                ? <ActivityIndicator color="#ffffff" />
                : <Text style={formStyles.submitBtnText}>Registrar pago</Text>}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}

function DebtOption({ debt, localCurrency, selected, onPress }: {
  debt: Debt
  localCurrency: string
  selected: boolean
  onPress?: () => void
}) {
  const status = dueStatus(debt)
  return (
    <TargetOption
      selected={selected}
      title={debt.description}
      subtitle={status.text}
      subtitleColor={TONE_COLORS[status.tone]}
      amount={money(debt.balance, localCurrency)}
      onPress={onPress}
    />
  )
}

/** Una opción de "¿Qué te está pagando?". Sin `onPress` es solo informativa (la única deuda pendiente). */
function TargetOption({ selected, title, subtitle, subtitleColor, amount, onPress }: {
  selected: boolean
  title: string
  subtitle: string
  subtitleColor?: string
  amount: string
  onPress?: () => void
}) {
  return (
    <TouchableOpacity
      style={[styles.option, selected && styles.optionSelected]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.75}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
    >
      {onPress && (
        <Ionicons
          name={selected ? 'radio-button-on' : 'radio-button-off'}
          size={18}
          color={selected ? '#a78bfa' : '#4b5563'}
        />
      )}
      <View style={styles.optionTexts}>
        <Text style={styles.optionTitle} numberOfLines={1}>{title}</Text>
        <Text style={[styles.optionSubtitle, subtitleColor ? { color: subtitleColor } : null]} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      <Text style={styles.optionAmount}>{amount}</Text>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  empty: { color: '#9ca3af', fontSize: 14, textAlign: 'center', marginVertical: 24 },
  sectionLabel: { color: '#9ca3af', fontSize: 13, fontWeight: '600', marginBottom: 2, marginLeft: 2 },
  singleDebt: { gap: 6, marginBottom: 14 },
  options: { gap: 6, marginBottom: 14 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(255,255,255,0.02)',
  },
  optionSelected: { borderColor: '#a78bfa66', backgroundColor: '#a78bfa1a' },
  optionTexts: { flex: 1, gap: 2 },
  optionTitle: { color: '#e5e7eb', fontSize: 14, fontWeight: '600' },
  optionSubtitle: { color: '#9ca3af', fontSize: 12 },
  optionAmount: { color: '#e5e7eb', fontSize: 14, fontWeight: '700' },
  allChip: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  allChipText: { color: '#c4b5fd', fontSize: 12, fontWeight: '600' },
  outcome: { color: '#e5e7eb', fontSize: 13, textAlign: 'center', marginTop: 14 },
})
