import { Ionicons } from '@expo/vector-icons'
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker'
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
import { cardStyles, currencySymbol, formatLongDate } from '@/features/expenses/components/ExpenseCardFields'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { savingsApi } from '../api/savingsApi'
import { Savings } from '../types'

interface Props {
  visible: boolean
  onClose: () => void
  /** Se llama después de guardar, para recalcular el total. */
  onSaved: () => void
  localCurrency: string
  savings: Savings | null
}

/** Ahorro inicial: cuánto tenía ahorrado y desde qué día se empiezan a sumar ingresos y restar gastos. */
export function InitialSavingsModal({ visible, onClose, onSaved, localCurrency, savings }: Props) {
  const [amount, setAmount] = useState('')
  const [startDate, setStartDate] = useState(toLocalIsoDate(new Date()))
  const [pickerVisible, setPickerVisible] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!visible) return
    setAmount(savings?.initialAmount != null ? String(savings.initialAmount) : '')
    setStartDate(savings?.startDate ? savings.startDate.slice(0, 10) : toLocalIsoDate(new Date()))
    setPickerVisible(false)
    setError(null)
  }, [visible, savings])

  const parsedAmount = parseFloat(amount.replace(',', '.'))
  const canSave = parsedAmount >= 0 && !isSaving

  async function handleSave() {
    if (!canSave) return
    setIsSaving(true)
    setError(null)
    try {
      await savingsApi.setInitialSavings(parsedAmount, new Date(startDate + 'T00:00:00').toISOString())
      onSaved()
      onClose()
    } catch {
      setError('No se pudo guardar. Intenta de nuevo.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.header}>
            <Text style={styles.title}>Ahorro inicial</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.flex} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
            <Text style={styles.intro}>
              Pon cuánto tienes ahorrado hoy. A partir de ahí, Cerdito le suma tus ingresos y le resta tus gastos de
              cada mes para que siempre sepas cuánto llevas.
            </Text>

            <View style={cardStyles.cardCurrent}>
              <View style={cardStyles.cardContent}>
                <Text style={cardStyles.cardLabel}>Tengo ahorrado</Text>
                <View style={cardStyles.amountRow}>
                  <Text style={cardStyles.amountSymbol}>{currencySymbol(localCurrency)}</Text>
                  <TextInput
                    style={[cardStyles.cardLargeInput, cardStyles.amountInput, cardStyles.amountInputField]}
                    value={amount}
                    onChangeText={setAmount}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor="#6b728055"
                    autoFocus={!savings?.isConfigured}
                  />
                  <Ionicons name="pencil-sharp" size={14} color="#64748b" style={cardStyles.inputPencil} />
                </View>

                <Text style={[cardStyles.cardLabel, { marginTop: 10 }]}>Empezar a contar desde</Text>
                <TouchableOpacity onPress={() => setPickerVisible(true)} style={[cardStyles.dateChip, styles.dateChip]}>
                  <Ionicons name="calendar-outline" size={11} color="#6E727D" />
                  <Text style={cardStyles.dateChipText}>{formatLongDate(startDate)}</Text>
                  <Ionicons name="chevron-down" size={10} color="#6E727D" />
                </TouchableOpacity>

                {pickerVisible && (
                  <DateTimePicker
                    value={new Date(startDate + 'T00:00:00')}
                    mode="date"
                    maximumDate={new Date()}
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    themeVariant="dark"
                    textColor="#ffffff"
                    onChange={(_: DateTimePickerEvent, selected?: Date) => {
                      if (Platform.OS === 'android') setPickerVisible(false)
                      if (selected) setStartDate(toLocalIsoDate(selected))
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

            <Text style={styles.hint}>
              Desde ese día (incluido) se suman los ingresos y se restan los gastos que registras. Si quieres contar
              meses anteriores, elige una fecha pasada y pon lo que tenías ese día.
            </Text>

            {error && <Text style={styles.errorText}>{error}</Text>}

            <TouchableOpacity
              style={[styles.submitBtn, !canSave && styles.submitBtnDisabled]}
              onPress={handleSave}
              disabled={!canSave}
            >
              {isSaving
                ? <ActivityIndicator color="#ffffff" />
                : <Text style={styles.submitBtnText}>Guardar</Text>}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0a111d' },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: { color: '#ffffff', fontSize: 20, fontWeight: '700' },
  closeBtn: { padding: 4 },
  closeBtnText: { color: '#9ca3af', fontSize: 18 },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 40 },
  intro: { color: '#9ca3af', fontSize: 14, lineHeight: 20, marginBottom: 12 },
  dateChip: { alignSelf: 'flex-start' },
  hint: { color: '#6b7280', fontSize: 12, lineHeight: 17, marginTop: 12, textAlign: 'center' },
  errorText: { color: '#f87171', fontSize: 13, marginTop: 12, textAlign: 'center' },
  submitBtn: {
    backgroundColor: '#0A84FF',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  submitBtnDisabled: { backgroundColor: '#374151' },
  submitBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
})
