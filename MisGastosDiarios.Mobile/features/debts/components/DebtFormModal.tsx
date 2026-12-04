import { Ionicons } from '@expo/vector-icons'
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useState } from 'react'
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
import { cardStyles, currencySymbol, formatLongDate } from '@/features/expenses/components/ExpenseCardFields'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { debtsApi } from '../api/debtsApi'
import { notifyDebtsChanged } from '../debtsStore'
import { Debt, Payment } from '../types'
import { dueStatus, errorMessage, inDays, localDateOf, parseAmount, roundMoney, toCents, TONE_COLORS } from '../utils'
import { formStyles } from './formStyles'

interface Props {
  visible: boolean
  onClose: () => void
  debtorId: number
  debtorName: string
  localCurrency: string
  /** Si se pasa, la edita; si ya tiene pagos, la muestra con ellos (el backend no deja editarla). */
  debt?: Debt
  /** Los pagos del deudor: de una deuda con pagos se listan los que fueron a ella. */
  payments?: Payment[]
  /** "Registrar pago" desde una deuda que ya tiene pagos. */
  onPay?: (debt: Debt) => void
}

// El largo máximo de la base: más largo, el backend falla.
const DESCRIPTION_MAX = 60

export function DebtFormModal({ visible, onClose, debtorId, debtorName, localCurrency, debt, payments, onPay }: Props) {
  const readOnly = !!debt && toCents(debt.amountPaid) > 0

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={formStyles.safeArea}>
        <KeyboardAvoidingView style={formStyles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={formStyles.header}>
            <View style={formStyles.headerTexts}>
              <Text style={formStyles.title}>{readOnly ? 'Deuda' : debt ? 'Editar deuda' : 'Nueva deuda'}</Text>
              <Text style={formStyles.subtitle} numberOfLines={1}>De {debtorName}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={formStyles.closeBtn}>
              <Text style={formStyles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {readOnly && debt ? (
            <DebtWithPayments debt={debt} payments={payments ?? []} localCurrency={localCurrency} onPay={onPay} />
          ) : (
            <DebtForm
              visible={visible}
              onClose={onClose}
              debtorId={debtorId}
              localCurrency={localCurrency}
              debt={debt}
            />
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}

/** Alta o edición: por qué te debe, cuánto y, si quiere, cuándo te paga. */
function DebtForm({ visible, onClose, debtorId, localCurrency, debt }: {
  visible: boolean
  onClose: () => void
  debtorId: number
  localCurrency: string
  debt?: Debt
}) {
  const symbol = currencySymbol(localCurrency)
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState<string | null>(null)
  const [pickerVisible, setPickerVisible] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Cada vez que se abre: los datos de la deuda a editar, o un alta vacía.
  useEffect(() => {
    if (!visible) return
    setDescription(debt?.description ?? '')
    setAmount(debt ? String(debt.amount) : '')
    setDueDate(debt?.dueDate ?? null)
    setPickerVisible(false)
    setError(null)
  }, [visible, debt])

  const parsedAmount = roundMoney(parseAmount(amount))
  const canSave = description.trim().length > 0 && parsedAmount > 0 && !isSaving

  async function handleSave() {
    if (!canSave) return
    setIsSaving(true)
    setError(null)
    try {
      const dto = { description: description.trim(), amount: parsedAmount, dueDate }
      if (debt) await debtsApi.updateDebt(debt.id, dto)
      else await debtsApi.createDebt(debtorId, dto)
      notifyDebtsChanged()
      onClose()
    } catch (e) {
      setError(errorMessage(e, 'No se pudo guardar la deuda. Intenta de nuevo.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <ScrollView style={formStyles.flex} contentContainerStyle={formStyles.scrollContent} keyboardShouldPersistTaps="handled">
      <View style={cardStyles.cardCurrent}>
        <View style={cardStyles.cardContent}>
          <Text style={cardStyles.cardLabel}>¿Por qué te debe?</Text>
          <View style={cardStyles.inputWithIcon}>
            <TextInput
              style={[cardStyles.cardLargeInput, cardStyles.inputWithPencilField]}
              value={description}
              onChangeText={setDescription}
              placeholder="Ej. Préstamo, almuerzo"
              placeholderTextColor="#6b7280"
              maxLength={DESCRIPTION_MAX}
              autoFocus={!debt}
            />
            <Ionicons name="pencil-sharp" size={14} color="#64748b" style={cardStyles.inputPencil} />
          </View>

          <Text style={[cardStyles.cardLabel, { marginTop: 6 }]}>Monto</Text>
          <View style={cardStyles.amountRow}>
            <Text style={cardStyles.amountSymbol}>{symbol}</Text>
            <TextInput
              style={[cardStyles.cardLargeInput, cardStyles.amountInput, cardStyles.amountInputField]}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor="#6b728055"
            />
            <Ionicons name="pencil-sharp" size={14} color="#64748b" style={cardStyles.inputPencil} />
          </View>

          <Text style={[cardStyles.cardLabel, { marginTop: 10 }]}>¿Cuándo te paga? (opcional)</Text>
          {dueDate ? (
            <View style={formStyles.dateRow}>
              <TouchableOpacity onPress={() => setPickerVisible(true)} style={cardStyles.dateChip}>
                <Ionicons name="calendar-outline" size={11} color="#6E727D" />
                <Text style={cardStyles.dateChipText}>{formatLongDate(dueDate)}</Text>
                <Ionicons name="chevron-down" size={10} color="#6E727D" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => { setDueDate(null); setPickerVisible(false) }}
                style={formStyles.clearDateBtn}
              >
                <Text style={formStyles.clearDateText}>Quitar</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              onPress={() => { setDueDate(inDays(7)); setPickerVisible(true) }}
              style={[cardStyles.dateChip, formStyles.addDateChip]}
            >
              <Ionicons name="calendar-outline" size={11} color="#6E727D" />
              <Text style={cardStyles.dateChipText}>Agregar fecha</Text>
            </TouchableOpacity>
          )}

          {pickerVisible && dueDate && (
            <DateTimePicker
              value={new Date(dueDate + 'T00:00:00')}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              themeVariant="dark"
              textColor="#ffffff"
              onChange={(_: DateTimePickerEvent, selected?: Date) => {
                if (Platform.OS === 'android') setPickerVisible(false)
                if (selected) setDueDate(toLocalIsoDate(selected))
              }}
            />
          )}
          {pickerVisible && Platform.OS === 'ios' && (
            <TouchableOpacity onPress={() => setPickerVisible(false)} style={cardStyles.dateConfirmBtn}>
              <Text style={cardStyles.dateConfirmText}>Listo</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {!debt && (
        <Text style={formStyles.hint}>
          Cuando te pague, regístralo con "Registrar pago" y el saldo se actualiza solo.
        </Text>
      )}

      {error && <Text style={formStyles.errorText}>{error}</Text>}

      <TouchableOpacity
        style={[formStyles.submitBtn, !canSave && formStyles.submitBtnDisabled]}
        onPress={handleSave}
        disabled={!canSave}
      >
        {isSaving
          ? <ActivityIndicator color="#ffffff" />
          : <Text style={formStyles.submitBtnText}>{debt ? 'Guardar cambios' : 'Guardar deuda'}</Text>}
      </TouchableOpacity>
    </ScrollView>
  )
}

/** Una deuda que ya tiene pagos: no se puede editar, así que se muestra con lo que le pagaron. */
function DebtWithPayments({ debt, payments, localCurrency, onPay }: {
  debt: Debt
  payments: Payment[]
  localCurrency: string
  onPay?: (debt: Debt) => void
}) {
  const status = dueStatus(debt)
  const progress = debt.amount > 0 ? Math.min(debt.amountPaid / debt.amount, 1) : 1
  const applied = payments.flatMap(payment => payment.applications
    .filter(application => application.debtId === debt.id)
    .map(application => ({ paymentId: payment.id, date: payment.date, amount: application.amount })))

  return (
    <ScrollView style={formStyles.flex} contentContainerStyle={formStyles.scrollContent}>
      <View style={cardStyles.cardCurrent}>
        <View style={cardStyles.cardContent}>
          <Text style={cardStyles.cardLabel}>¿Por qué te debe?</Text>
          <Text style={styles.description}>{debt.description}</Text>

          <Text style={[cardStyles.cardLabel, { marginTop: 10 }]}>Monto</Text>
          <Text style={styles.amount}>{money(debt.amount, localCurrency)}</Text>
          <Text style={[styles.status, { color: TONE_COLORS[status.tone] }]}>{status.text}</Text>

          <View style={styles.track}>
            <LinearGradient
              colors={debt.paid ? ['#22c55e', '#4ade80'] : ['#60a5fa', '#a78bfa']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.fill, { width: `${progress * 100}%` }]}
            />
          </View>
          <View style={styles.progressRow}>
            <Text style={styles.progressText}>Te pagó {money(debt.amountPaid, localCurrency)}</Text>
            {!debt.paid && <Text style={styles.remaining}>Falta {money(debt.balance, localCurrency)}</Text>}
          </View>
        </View>
      </View>

      {applied.length > 0 && (
        <View style={styles.payments}>
          <Text style={styles.sectionLabel}>Pagos de esta deuda</Text>
          {applied.map(item => (
            <View key={item.paymentId} style={styles.paymentRow}>
              <Ionicons name="cash-outline" size={14} color="#4ade80" />
              <Text style={styles.paymentDate}>{formatLongDate(localDateOf(item.date))}</Text>
              <Text style={styles.paymentAmount}>+{money(item.amount, localCurrency)}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.lockNote}>
        <Ionicons name="lock-closed-outline" size={13} color="#6b7280" />
        <Text style={styles.lockNoteText}>Como ya tiene pagos, no se puede editar.</Text>
      </View>

      {!debt.paid && onPay && (
        <TouchableOpacity
          style={[formStyles.submitBtn, formStyles.submitBtnGreen]}
          onPress={() => onPay(debt)}
          activeOpacity={0.85}
        >
          <Text style={formStyles.submitBtnText}>Registrar pago</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  description: { color: '#e5e7eb', fontSize: 20, fontWeight: '700' },
  amount: { color: '#4765BD', fontSize: 28, fontWeight: '700' },
  status: { fontSize: 13, marginTop: 2 },
  track: { height: 8, borderRadius: 4, backgroundColor: '#161D29', overflow: 'hidden', marginTop: 14 },
  fill: { height: '100%', borderRadius: 4 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, gap: 8 },
  progressText: { color: '#9ca3af', fontSize: 12 },
  remaining: { color: '#e5e7eb', fontSize: 12, fontWeight: '600' },
  payments: { marginTop: 18, gap: 6 },
  sectionLabel: { color: '#9ca3af', fontSize: 13, fontWeight: '600', marginBottom: 2, marginLeft: 2 },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(74,222,128,0.04)',
  },
  paymentDate: { flex: 1, color: '#e5e7eb', fontSize: 13 },
  paymentAmount: { color: '#4ade80', fontSize: 13, fontWeight: '700' },
  lockNote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16 },
  lockNoteText: { color: '#6b7280', fontSize: 12 },
})
