import { Ionicons } from '@expo/vector-icons'
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker'
import { useEffect, useRef, useState } from 'react'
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
import { ConfirmDialog } from '@/features/expenses/components/ConfirmDialog'
import { cardStyles, currencySymbol, formatLongDate } from '@/features/expenses/components/ExpenseCardFields'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { incomesApi } from '../api/incomesApi'
import { notifyIncomesChanged } from '../incomesStore'
import { Income } from '../types'
import { IncomeSuggestion } from '../utils/incomeSuggestions'

interface Props {
  visible: boolean
  onClose: () => void
  localCurrency: string
  /** Ingresos del historial para cargar con un toque (solo en alta). */
  suggestions: IncomeSuggestion[]
  /** Si se pasa, el modal edita este ingreso. */
  income?: Income
}

function formatAmount(amount: number): string {
  return amount.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function IncomeFormModal({ visible, onClose, localCurrency, suggestions, income }: Props) {
  const isEdit = !!income
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(toLocalIsoDate(new Date()))
  const [pickerVisible, setPickerVisible] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmDeleteVisible, setConfirmDeleteVisible] = useState(false)
  const amountInputRef = useRef<TextInput | null>(null)

  // Cada vez que se abre: datos del ingreso a editar, o un alta vacía con fecha de hoy.
  useEffect(() => {
    if (!visible) return
    setDescription(income?.description ?? '')
    setAmount(income ? String(income.amount) : '')
    setDate(income ? income.date.slice(0, 10) : toLocalIsoDate(new Date()))
    setError(null)
  }, [visible, income])

  function applySuggestion(suggestion: IncomeSuggestion) {
    setDescription(suggestion.description)
    setAmount(String(suggestion.amount))
    // El monto suele repetirse, pero si cambió (bono, aumento) queda listo para corregir.
    amountInputRef.current?.focus()
  }

  const parsedAmount = parseFloat(amount.replace(',', '.'))
  const canSave = description.trim().length > 0 && parsedAmount > 0 && !isSaving

  async function handleSave() {
    if (!canSave) return
    setIsSaving(true)
    setError(null)
    try {
      const dto = {
        description: description.trim(),
        amount: parsedAmount,
        date: new Date(date + 'T00:00:00').toISOString(),
      }
      if (isEdit) await incomesApi.updateIncome(income.id, dto)
      else await incomesApi.createIncome(dto)
      notifyIncomesChanged()
      onClose()
    } catch {
      setError('No se pudo guardar el ingreso. Intenta de nuevo.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete() {
    if (!income) return
    setConfirmDeleteVisible(false)
    setIsSaving(true)
    try {
      await incomesApi.deleteIncome(income.id)
      notifyIncomesChanged()
      onClose()
    } catch {
      setError('No se pudo eliminar el ingreso. Intenta de nuevo.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.header}>
            <Text style={styles.title}>{isEdit ? 'Editar ingreso' : 'Nuevo ingreso'}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.flex} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
            {!isEdit && suggestions.length > 0 && (
              <View style={styles.suggestions}>
                <Text style={styles.suggestionsLabel}>Frecuentes</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.suggestionsRow}
                  keyboardShouldPersistTaps="handled"
                >
                  {suggestions.map(s => {
                    const active = s.description.toLowerCase() === description.trim().toLowerCase()
                    return (
                      <TouchableOpacity
                        key={s.description}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => applySuggestion(s)}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>
                          {s.description}
                        </Text>
                        <Text style={styles.chipAmount}>
                          {currencySymbol(localCurrency)} {formatAmount(s.amount)}
                        </Text>
                      </TouchableOpacity>
                    )
                  })}
                </ScrollView>
              </View>
            )}

            <View style={cardStyles.cardCurrent}>
              <View style={cardStyles.cardContent}>
                <View style={cardStyles.cardHeader}>
                  <TouchableOpacity onPress={() => setPickerVisible(true)} style={cardStyles.dateChip}>
                    <Ionicons name="calendar-outline" size={11} color="#6E727D" />
                    <Text style={cardStyles.dateChipText}>{formatLongDate(date)}</Text>
                    <Ionicons name="chevron-down" size={10} color="#6E727D" />
                  </TouchableOpacity>
                </View>

                {pickerVisible && (
                  <DateTimePicker
                    value={new Date(date + 'T00:00:00')}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    themeVariant="dark"
                    textColor="#ffffff"
                    onChange={(_: DateTimePickerEvent, selected?: Date) => {
                      if (Platform.OS === 'android') setPickerVisible(false)
                      if (selected) setDate(toLocalIsoDate(selected))
                    }}
                  />
                )}
                {pickerVisible && Platform.OS === 'ios' && (
                  <TouchableOpacity onPress={() => setPickerVisible(false)} style={cardStyles.dateConfirmBtn}>
                    <Text style={cardStyles.dateConfirmText}>Listo</Text>
                  </TouchableOpacity>
                )}

                <Text style={cardStyles.cardLabel}>Descripción</Text>
                <View style={cardStyles.inputWithIcon}>
                  <TextInput
                    style={[cardStyles.cardLargeInput, cardStyles.inputWithPencilField]}
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Ej. Sueldo"
                    placeholderTextColor="#6b7280"
                  />
                  <Ionicons name="pencil-sharp" size={14} color="#64748b" style={cardStyles.inputPencil} />
                </View>

                <Text style={[cardStyles.cardLabel, { marginTop: 6 }]}>Monto</Text>
                <View style={cardStyles.amountRow}>
                  <Text style={cardStyles.amountSymbol}>{currencySymbol(localCurrency)}</Text>
                  <TextInput
                    ref={amountInputRef}
                    style={[cardStyles.cardLargeInput, cardStyles.amountInput, cardStyles.amountInputField]}
                    value={amount}
                    onChangeText={setAmount}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor="#6b728055"
                  />
                  <Ionicons name="pencil-sharp" size={14} color="#64748b" style={cardStyles.inputPencil} />
                </View>
              </View>
            </View>

            {error && <Text style={styles.errorText}>{error}</Text>}

            <TouchableOpacity
              style={[styles.submitBtn, !canSave && styles.submitBtnDisabled]}
              onPress={handleSave}
              disabled={!canSave}
            >
              {isSaving
                ? <ActivityIndicator color="#ffffff" />
                : <Text style={styles.submitBtnText}>{isEdit ? 'Guardar cambios' : 'Registrar ingreso'}</Text>}
            </TouchableOpacity>

            {isEdit && (
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => setConfirmDeleteVisible(true)}
                disabled={isSaving}
                activeOpacity={0.7}
              >
                <Ionicons name="trash-outline" size={16} color="#f87171" />
                <Text style={styles.deleteBtnText}>Eliminar ingreso</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </KeyboardAvoidingView>

        <ConfirmDialog
          visible={confirmDeleteVisible}
          onClose={() => setConfirmDeleteVisible(false)}
          icon="trash-outline"
          variant="danger"
          title="Eliminar ingreso"
          message={income ? `¿Eliminar "${income.description}"?` : undefined}
          confirmLabel="Eliminar"
          onConfirm={() => void handleDelete()}
        />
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

  suggestions: { marginBottom: 12 },
  suggestionsLabel: { color: '#606272', fontSize: 11, fontWeight: '500', marginBottom: 6 },
  suggestionsRow: { gap: 8, paddingRight: 8 },
  chip: {
    maxWidth: 180,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#212835',
    backgroundColor: '#161D29',
  },
  chipActive: { borderColor: '#4ade80', backgroundColor: '#4ade8022' },
  chipText: { color: '#d1d5db', fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: '#4ade80' },
  chipAmount: { color: '#6b7280', fontSize: 11, marginTop: 2 },

  errorText: { color: '#f87171', fontSize: 13, marginTop: 12, textAlign: 'center' },
  submitBtn: {
    backgroundColor: '#16a34a',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  submitBtnDisabled: { backgroundColor: '#374151' },
  submitBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    marginTop: 8,
  },
  deleteBtnText: { color: '#f87171', fontSize: 14, fontWeight: '600' },
})
