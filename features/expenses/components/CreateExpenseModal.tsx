import { useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useCreateExpense } from '../hooks/useCreateExpense'
import { useExpenseCategories } from '../hooks/useExpenseCategories'
import { BulkCreateExpenseItem, CreateExpenseDto } from '../types'
import { ConfirmDialog } from './ConfirmDialog'
import { ExpenseCardFields, ExpenseCardValue, cardStyles } from './ExpenseCardFields'

interface Props {
  visible: boolean
  onClose: () => void
  onSuccess: () => void
  localCurrency: string
}

function todayIso(): string {
  return new Date().toISOString().split('T')[0]
}

function addMonths(dateStr: string, months: number): string {
  const d = new Date(dateStr + 'T00:00:00')
  d.setMonth(d.getMonth() + months)
  return d.toISOString().split('T')[0]
}

function makeEmptyValue(localCurrency: string): ExpenseCardValue {
  return { description: '', amount: '', currency: localCurrency, date: todayIso(), categoryId: '', detail: '' }
}

export function CreateExpenseModal({ visible, onClose, onSuccess, localCurrency }: Props) {
  const { categories } = useExpenseCategories()
  const { createExpense, bulkCreate, isLoading, error } = useCreateExpense()

  const [installments, setInstallments] = useState(false)
  const [numInstallments, setNumInstallments] = useState('3')
  const [value, setValue] = useState<ExpenseCardValue>(() => makeEmptyValue(localCurrency))
  const [confirmNoCategoryVisible, setConfirmNoCategoryVisible] = useState(false)

  function resetForm() {
    setInstallments(false)
    setNumInstallments('3')
    setValue(makeEmptyValue(localCurrency))
  }

  function handleSubmit() {
    const parsedAmount = parseFloat(value.amount)
    if (!value.description.trim() || isNaN(parsedAmount) || parsedAmount <= 0) return
    if (!value.categoryId) {
      setConfirmNoCategoryVisible(true)
      return
    }
    void persist()
  }

  async function persist() {
    setConfirmNoCategoryVisible(false)
    const parsedAmount = parseFloat(value.amount)
    if (!value.description.trim() || isNaN(parsedAmount) || parsedAmount <= 0) return

    const baseDto: CreateExpenseDto = {
      amount: parsedAmount,
      description: value.description.trim(),
      date: new Date(value.date + 'T00:00:00').toISOString(),
      currency: value.currency,
      detail: value.detail.trim() || undefined,
      categoryId: value.categoryId ? parseInt(value.categoryId) : undefined,
    }

    try {
      if (installments) {
        const n = Math.max(1, Math.min(36, parseInt(numInstallments) || 1))
        const items: BulkCreateExpenseItem[] = Array.from({ length: n }, (_, i) => ({
          ...baseDto,
          description: `${value.description.trim()} ${i + 1}/${n}`,
          date: new Date(addMonths(value.date, i) + 'T00:00:00').toISOString(),
        }))
        await bulkCreate(items)
      } else {
        await createExpense(baseDto)
      }
      resetForm()
      onSuccess()
      onClose()
    } catch {
      // error mostrado vía el estado del hook
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Nuevo Gasto</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={cardStyles.cardCurrent}>
              <ExpenseCardFields
                value={value}
                onChange={(field, v) => setValue(prev => ({ ...prev, [field]: v }))}
                onToggleCategory={catId => setValue(prev => ({ ...prev, categoryId: catId }))}
                categories={categories}
                localCurrency={localCurrency}
                fill={false}
                belowAmount={
                  <View style={styles.installmentsBlock}>
                    <View style={styles.installmentsRow}>
                      <Text style={styles.installmentsLabel}>Cuotas</Text>
                      <Switch
                        value={installments}
                        onValueChange={setInstallments}
                        trackColor={{ false: '#374151', true: '#a78bfa' }}
                        thumbColor="#ffffff"
                      />
                    </View>
                    {installments && (
                      <View style={styles.installmentsInputRow}>
                        <Text style={styles.installmentsHint}>N° de cuotas (1–36)</Text>
                        <TextInput
                          style={styles.installmentsInput}
                          value={numInstallments}
                          onChangeText={setNumInstallments}
                          keyboardType="number-pad"
                          maxLength={2}
                          placeholderTextColor="#6b7280"
                        />
                      </View>
                    )}
                  </View>
                }
              />
            </View>

            {error && <Text style={styles.errorText}>{error}</Text>}

            <TouchableOpacity
              style={[styles.submitBtn, isLoading && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={isLoading}
            >
              {isLoading
                ? <ActivityIndicator color="#ffffff" />
                : <Text style={styles.submitBtnText}>Registrar Gasto</Text>
              }
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>

        <ConfirmDialog
          visible={confirmNoCategoryVisible}
          onClose={() => setConfirmNoCategoryVisible(false)}
          icon="alert-circle"
          iconSize={32}
          title="Sin categoría"
          message="Este gasto no tiene categoría asignada. ¿Querés guardarlo igual?"
          confirmLabel="Guardar igual"
          onConfirm={() => void persist()}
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

  installmentsBlock: { marginTop: 10, marginBottom: 2 },
  installmentsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  installmentsLabel: { color: '#9ca3af', fontSize: 13, fontWeight: '600' },
  installmentsInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  installmentsHint: { color: '#606272', fontSize: 11, fontWeight: '500' },
  installmentsInput: {
    width: 64,
    color: '#ADAEB4',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#212835',
    backgroundColor: '#161D29',
    borderRadius: 6,
  },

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
})
