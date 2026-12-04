import { Ionicons } from '@expo/vector-icons'
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker'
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
import { cardStyles, currencySymbol, formatLongDate } from '@/features/expenses/components/ExpenseCardFields'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { debtsApi } from '../api/debtsApi'
import { notifyDebtsChanged } from '../debtsStore'
import { useDebtors } from '../hooks/useDebtsData'
import { Debtor } from '../types'
import { errorMessage, inDays, parseAmount, roundMoney, toCents } from '../utils'
import { formStyles } from './formStyles'

/** El consumo del correo tal como quedó en su card (el usuario pudo cambiarle el monto o la moneda). */
export type DebtConsumption = {
  /** Identifica el consumo: el formulario se reinicia al abrirlo con otro. */
  id: string
  description: string
  /** NaN si el monto de la card no es un número. */
  amount: number
  currency: string
  /** Si queda un resto, se guarda como gasto con la categoría de la card: sin categoría, se avisa. */
  hasCategory: boolean
}

/** La deuda ya anotada: si después falla sacar el consumo de la lista, el reintento no la vuelve a crear. */
export type SavedConsumptionDebt = {
  debtorName: string
  amount: number
  /** Lo que queda como gasto del usuario, en su moneda (0: el consumo se descarta). */
  remainder: number
}

interface Props {
  visible: boolean
  onClose: () => void
  consumption: DebtConsumption
  localCurrency: string
  /** La deuda de este consumo ya se anotó en un intento anterior: lo que falló fue sacarlo de la lista. */
  saved?: SavedConsumptionDebt
  onDebtSaved: (saved: SavedConsumptionDebt) => void
  /** Saca el consumo de la lista: el resto lo guarda como gasto y, si no hay resto, lo descarta. */
  onResolve: (saved: SavedConsumptionDebt) => Promise<void>
  /** Todo listo: se pasa al consumo siguiente. */
  onDone: () => void
}

// Los largos máximos de la base: más largos, el backend falla.
const NAME_MAX = 55
const DESCRIPTION_MAX = 60

/**
 * "Me lo deben" de un consumo del correo: lo pagó el usuario, pero todo o parte se lo debe alguien. Anota la deuda
 * en "Me deben" (con un deudor de la lista o uno nuevo) y el resto, si queda, se guarda como su gasto.
 */
export function ConsumptionDebtModal({
  visible,
  onClose,
  consumption,
  localCurrency,
  saved,
  onDebtSaved,
  onResolve,
  onDone,
}: Props) {
  const debtors = useDebtors()
  const [selectedId, setSelectedId] = useState<number | null>(null)
  // El que se creó en un intento que falló después: queda elegido aunque la lista todavía no lo traiga.
  const [createdDebtor, setCreatedDebtor] = useState<Debtor | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [newName, setNewName] = useState('')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState<string | null>(null)
  const [pickerVisible, setPickerVisible] = useState(false)
  const [savedDebt, setSavedDebt] = useState<SavedConsumptionDebt | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Las deudas van en la moneda del usuario: un consumo en otra moneda no se puede repartir con su monto.
  const totalCents = consumption.currency === localCurrency && consumption.amount > 0
    ? toCents(consumption.amount)
    : null

  useEffect(() => {
    if (!visible) return
    setSelectedId(null)
    setCreatedDebtor(null)
    setIsNew(false)
    setNewName('')
    setAmount(totalCents != null ? String(totalCents / 100) : '')
    setDescription(consumption.description.trim().slice(0, DESCRIPTION_MAX))
    setDueDate(null)
    setPickerVisible(false)
    setSavedDebt(saved ?? null)
    setError(null)
    // Solo al abrir: mientras está abierto, la card de atrás no cambia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, consumption.id])

  const debtorOptions = useMemo(() => {
    const list = [...debtors.data]
    if (createdDebtor && !list.some(d => d.id === createdDebtor.id)) list.push(createdDebtor)
    return list.sort((a, b) => a.name.localeCompare(b.name, 'es'))
  }, [debtors.data, createdDebtor])

  const selected = debtorOptions.find(d => d.id === selectedId)
  // Sin deudores todavía, se escribe el nombre directamente.
  const typingName = !selected && (isNew || (!debtors.isLoading && debtorOptions.length === 0))
  const trimmedName = newName.trim()
  const duplicateName = typingName && trimmedName.length > 0
    && debtorOptions.some(d => d.name.trim().toLowerCase() === trimmedName.toLowerCase())
  const debtorName = selected?.name ?? (typingName ? trimmedName : '')
  const hasDebtor = !!selected || (typingName && trimmedName.length > 0 && !duplicateName)

  const parsedAmount = roundMoney(parseAmount(amount))
  const validAmount = parsedAmount > 0
  const tooMuch = validAmount && totalCents != null && toCents(parsedAmount) > totalCents
  const remainder = totalCents != null && validAmount && !tooMuch ? (totalCents - toCents(parsedAmount)) / 100 : 0
  const canSave = hasDebtor && validAmount && !tooMuch && description.trim().length > 0 && !isSaving

  const symbol = currencySymbol(localCurrency)
  const consumptionAmount = consumption.amount > 0 ? money(consumption.amount, consumption.currency) : null
  const halfAmount = totalCents != null ? Math.round(totalCents / 2) / 100 : 0

  function selectDebtor(id: number) {
    setSelectedId(id)
    setIsNew(false)
  }

  async function handleSave() {
    if (!canSave) return
    setIsSaving(true)
    setError(null)
    let debt: SavedConsumptionDebt | null = null
    try {
      let target = selected
      if (!target) {
        // POST /debtors no devuelve el id: se busca por el nombre, que es único por usuario.
        await debtsApi.createDebtor({ name: trimmedName, phone: null })
        notifyDebtsChanged()
        target = (await debtsApi.getDebtors()).find(d => d.name === trimmedName)
        if (!target) throw new Error('')
        setCreatedDebtor(target)
        setSelectedId(target.id)
        setIsNew(false)
      }
      await debtsApi.createDebt(target.id, { description: description.trim(), amount: parsedAmount, dueDate })
      notifyDebtsChanged()
      debt = { debtorName: target.name, amount: parsedAmount, remainder }
      setSavedDebt(debt)
      onDebtSaved(debt)
      await onResolve(debt)
      onDone()
    } catch (e) {
      setError(debt
        ? errorMessage(e, 'No se pudo sacar el consumo de tu lista. Intenta de nuevo.')
        : errorMessage(e, 'No se pudo anotar la deuda. Intenta de nuevo.'))
    } finally {
      setIsSaving(false)
    }
  }

  async function handleRetry() {
    if (!savedDebt || isSaving) return
    setIsSaving(true)
    setError(null)
    try {
      await onResolve(savedDebt)
      onDone()
    } catch (e) {
      setError(errorMessage(e, 'No se pudo sacar el consumo de tu lista. Intenta de nuevo.'))
    } finally {
      setIsSaving(false)
    }
  }

  const outcome = totalCents == null
    ? 'El consumo no se guarda como tu gasto.'
    : remainder > 0
      ? `El resto, ${money(remainder, localCurrency)}, se guarda como tu gasto${consumption.hasCategory ? '' : ' (sin categoría)'}.`
      : `No se guarda como tu gasto: ${hasDebtor ? `todo te lo debe ${debtorName}` : 'te lo deben todo'}.`

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={formStyles.safeArea}>
        <KeyboardAvoidingView style={formStyles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={formStyles.header}>
            <View style={formStyles.headerTexts}>
              <Text style={formStyles.title}>Me lo deben</Text>
              <Text style={formStyles.subtitle} numberOfLines={1}>
                {consumptionAmount ? `${consumption.description} · ${consumptionAmount}` : consumption.description}
              </Text>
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
            {savedDebt ? (
              <>
                <View style={styles.savedCard}>
                  <Ionicons name="checkmark-circle" size={30} color="#4ade80" />
                  <Text style={styles.savedTitle}>La deuda ya quedó anotada</Text>
                  <Text style={styles.savedText}>
                    {savedDebt.debtorName} te debe {money(savedDebt.amount, localCurrency)}.{' '}
                    {savedDebt.remainder > 0
                      ? `Falta guardar el resto, ${money(savedDebt.remainder, localCurrency)}, como tu gasto.`
                      : 'Falta sacar el consumo de tu lista.'}
                  </Text>
                </View>
                {error && <Text style={formStyles.errorText}>{error}</Text>}
                <TouchableOpacity
                  style={[formStyles.submitBtn, isSaving && formStyles.submitBtnDisabled]}
                  onPress={handleRetry}
                  disabled={isSaving}
                >
                  {isSaving
                    ? <ActivityIndicator color="#ffffff" />
                    : <Text style={formStyles.submitBtnText}>Reintentar</Text>}
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.sectionLabel}>¿Quién te lo debe?</Text>
                {debtors.isLoading && debtorOptions.length === 0 ? (
                  <ActivityIndicator color="#a78bfa" style={styles.debtorsLoading} />
                ) : (
                  <>
                    {debtorOptions.length > 0 && (
                      <View style={styles.chips}>
                        {debtorOptions.map(debtor => {
                          const active = debtor.id === selectedId
                          return (
                            <TouchableOpacity
                              key={debtor.id}
                              style={[styles.chip, active && styles.chipActive]}
                              onPress={() => selectDebtor(debtor.id)}
                              activeOpacity={0.75}
                            >
                              <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>
                                {debtor.name}
                              </Text>
                            </TouchableOpacity>
                          )
                        })}
                        <TouchableOpacity
                          style={[styles.chip, styles.newChip, typingName && styles.chipActive]}
                          onPress={() => { setSelectedId(null); setIsNew(true) }}
                          activeOpacity={0.75}
                        >
                          <Ionicons name="add" size={14} color="#c4b5fd" />
                          <Text style={[styles.chipText, styles.chipTextActive]}>Nuevo</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                    {typingName && (
                      <>
                        <TextInput
                          style={[cardStyles.detailInput, debtorOptions.length > 0 && styles.nameInputBelowChips]}
                          value={newName}
                          onChangeText={setNewName}
                          placeholder="Su nombre, ej. Juan Pérez"
                          placeholderTextColor="#6b7280"
                          maxLength={NAME_MAX}
                          autoCapitalize="words"
                          autoFocus={isNew}
                        />
                        {duplicateName && (
                          <Text style={formStyles.fieldError}>Ya tienes a alguien con ese nombre: elígelo arriba.</Text>
                        )}
                      </>
                    )}
                  </>
                )}

                <View style={[cardStyles.cardCurrent, styles.card]}>
                  <View style={cardStyles.cardContent}>
                    {totalCents == null && consumptionAmount && (
                      <Text style={styles.currencyNote}>
                        El consumo fue de {consumptionAmount}: anota cuánto te debe en {symbol}.
                      </Text>
                    )}
                    <Text style={cardStyles.cardLabel}>¿Cuánto te debe?</Text>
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
                    {totalCents != null && (
                      <View style={styles.amountChips}>
                        <TouchableOpacity
                          style={styles.amountChip}
                          onPress={() => setAmount(String(totalCents / 100))}
                          activeOpacity={0.75}
                        >
                          <Text style={styles.amountChipText}>Todo: {money(totalCents / 100, localCurrency)}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.amountChip}
                          onPress={() => setAmount(String(halfAmount))}
                          activeOpacity={0.75}
                        >
                          <Text style={styles.amountChipText}>La mitad: {money(halfAmount, localCurrency)}</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                    {tooMuch && totalCents != null && (
                      <Text style={formStyles.fieldError}>
                        Es más que el consumo ({money(totalCents / 100, localCurrency)}).
                      </Text>
                    )}

                    <Text style={[cardStyles.cardLabel, styles.labelSpacing]}>¿Por qué te debe?</Text>
                    <TextInput
                      style={cardStyles.detailInput}
                      value={description}
                      onChangeText={setDescription}
                      placeholder="Ej. Almuerzo, taxi"
                      placeholderTextColor="#6b7280"
                      maxLength={DESCRIPTION_MAX}
                    />

                    <Text style={[cardStyles.cardLabel, styles.labelSpacing]}>¿Cuándo te paga? (opcional)</Text>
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
                        onChange={(_: DateTimePickerEvent, picked?: Date) => {
                          if (Platform.OS === 'android') setPickerVisible(false)
                          if (picked) setDueDate(toLocalIsoDate(picked))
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

                {validAmount && !tooMuch && <Text style={styles.outcome}>{outcome}</Text>}
                <Text style={formStyles.hint}>
                  La deuda queda en "Me deben": cuando te pague, registras el pago ahí.
                </Text>

                {error && <Text style={formStyles.errorText}>{error}</Text>}

                <TouchableOpacity
                  style={[formStyles.submitBtn, !canSave && formStyles.submitBtnDisabled]}
                  onPress={handleSave}
                  disabled={!canSave}
                >
                  {isSaving
                    ? <ActivityIndicator color="#ffffff" />
                    : <Text style={formStyles.submitBtnText}>Anotar deuda</Text>}
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  sectionLabel: { color: '#9ca3af', fontSize: 13, fontWeight: '600', marginBottom: 8, marginLeft: 2 },
  debtorsLoading: { marginVertical: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '100%',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#212835',
    backgroundColor: '#161D29',
  },
  chipActive: { borderColor: '#a78bfa66', backgroundColor: '#a78bfa1a' },
  chipText: { flexShrink: 1, color: '#e5e7eb', fontSize: 13, fontWeight: '500' },
  chipTextActive: { color: '#c4b5fd', fontWeight: '600' },
  newChip: { borderStyle: 'dashed', borderColor: '#a78bfa66' },
  nameInputBelowChips: { marginTop: 10 },
  card: { marginTop: 16 },
  currencyNote: { color: '#fbbf24', fontSize: 12, lineHeight: 17, marginBottom: 10 },
  amountChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  amountChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  amountChipText: { color: '#c4b5fd', fontSize: 12, fontWeight: '600' },
  labelSpacing: { marginTop: 12 },
  outcome: { color: '#e5e7eb', fontSize: 13, lineHeight: 18, textAlign: 'center', marginTop: 14 },
  savedCard: {
    alignItems: 'center',
    gap: 8,
    padding: 20,
    marginTop: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#16a34a66',
    backgroundColor: '#16a34a14',
  },
  savedTitle: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  savedText: { color: '#d1d5db', fontSize: 13, lineHeight: 19, textAlign: 'center' },
})
