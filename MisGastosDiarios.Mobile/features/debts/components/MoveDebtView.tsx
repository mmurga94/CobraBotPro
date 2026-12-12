import { Ionicons } from '@expo/vector-icons'
import { useMemo, useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { money } from '@/features/analysis/utils/format'
import { cardStyles } from '@/features/expenses/components/ExpenseCardFields'
import { debtsApi } from '../api/debtsApi'
import { notifyDebtsChanged } from '../debtsStore'
import { Debt, Debtor } from '../types'
import { errorMessage } from '../utils'
import { formStyles } from './formStyles'

interface Props {
  debt: Debt
  /** Todos los deudores del usuario (el dueño actual de la deuda no se ofrece). */
  debtors: Debtor[]
  localCurrency: string
  onBack: () => void
  onClose: () => void
  /** "Ver a …" después de pasarla. */
  onViewDebtor?: (debtor: Debtor) => void
}

// El largo máximo de la base: más largo, el backend falla.
const NAME_MAX = 55

/**
 * Pasar una deuda sin pagos a otro deudor (se anotó a la persona equivocada, o la deuda la asumió otro): se
 * elige de la lista o se escribe uno nuevo. La deuda se va con su monto, descripción y fecha.
 */
export function MoveDebtView({ debt, debtors, localCurrency, onBack, onClose, onViewDebtor }: Props) {
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [newName, setNewName] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [movedTo, setMovedTo] = useState<Debtor | null>(null)

  const options = useMemo(
    () => debtors.filter(d => d.id !== debt.debtorId).sort((a, b) => a.name.localeCompare(b.name, 'es')),
    [debtors, debt.debtorId],
  )
  const selected = options.find(d => d.id === selectedId)
  // Sin otros deudores, se escribe el nombre directamente.
  const typingName = !selected && (isNew || options.length === 0)
  const trimmedName = newName.trim()
  const duplicateName = typingName && trimmedName.length > 0
    && debtors.some(d => d.name.trim().toLowerCase() === trimmedName.toLowerCase())
  const targetName = selected?.name ?? (typingName ? trimmedName : '')
  const canSave = (!!selected || (typingName && trimmedName.length > 0 && !duplicateName)) && !isSaving

  async function handleMove() {
    if (!canSave) return
    setIsSaving(true)
    setError(null)
    try {
      let target = selected
      if (!target) {
        // POST /debtors no devuelve el id: se busca por el nombre, que es único por usuario.
        await debtsApi.createDebtor({ name: trimmedName, phone: null })
        notifyDebtsChanged()
        target = (await debtsApi.getDebtors()).find(d => d.name === trimmedName)
        if (!target) throw new Error('')
        // Si lo que falla es pasar la deuda, al reintentar ya está en la lista.
        setSelectedId(target.id)
        setIsNew(false)
      }
      await debtsApi.moveDebt(debt.id, target.id)
      notifyDebtsChanged()
      setMovedTo(target)
    } catch (e) {
      setError(errorMessage(e, 'No se pudo pasar la deuda. Intenta de nuevo.'))
    } finally {
      setIsSaving(false)
    }
  }

  if (movedTo) {
    return (
      <ScrollView style={formStyles.flex} contentContainerStyle={formStyles.scrollContent}>
        <View style={styles.doneCard}>
          <Ionicons name="checkmark-circle" size={36} color="#4ade80" />
          <Text style={styles.doneTitle}>Listo</Text>
          <Text style={styles.doneText}>
            "{debt.description}" ({money(debt.balance, localCurrency)}) ahora es de {movedTo.name}.
          </Text>
        </View>
        {onViewDebtor && (
          <TouchableOpacity style={formStyles.submitBtn} onPress={() => onViewDebtor(movedTo)} activeOpacity={0.85}>
            <Text style={formStyles.submitBtnText} numberOfLines={1}>Ver a {movedTo.name}</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.secondaryBtn} onPress={onClose} activeOpacity={0.7}>
          <Text style={styles.secondaryBtnText}>Listo</Text>
        </TouchableOpacity>
      </ScrollView>
    )
  }

  return (
    <ScrollView style={formStyles.flex} contentContainerStyle={formStyles.scrollContent} keyboardShouldPersistTaps="handled">
      <View style={styles.debtRow}>
        <Ionicons name="receipt-outline" size={16} color="#a78bfa" />
        <Text style={styles.debtDescription} numberOfLines={1}>{debt.description}</Text>
        <Text style={styles.debtAmount}>{money(debt.balance, localCurrency)}</Text>
      </View>

      <Text style={styles.sectionLabel}>¿A quién se la pasas?</Text>
      {options.length > 0 && (
        <View style={styles.chips}>
          {options.map(debtor => {
            const active = debtor.id === selectedId
            return (
              <TouchableOpacity
                key={debtor.id}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => { setSelectedId(debtor.id); setIsNew(false) }}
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
            style={[cardStyles.detailInput, options.length > 0 && styles.nameInputBelowChips]}
            value={newName}
            onChangeText={setNewName}
            placeholder="Su nombre, ej. Juan Pérez"
            placeholderTextColor="#6b7280"
            maxLength={NAME_MAX}
            autoCapitalize="words"
            autoFocus={isNew}
          />
          {duplicateName && (
            <Text style={formStyles.fieldError}>
              {debtors.some(d => d.id === debt.debtorId && d.name.trim().toLowerCase() === trimmedName.toLowerCase())
                ? 'La deuda ya es suya.'
                : 'Ya tienes a alguien con ese nombre: elígelo arriba.'}
            </Text>
          )}
        </>
      )}

      <Text style={formStyles.hint}>Se va con su monto, su descripción y su fecha de pago.</Text>

      {error && <Text style={formStyles.errorText}>{error}</Text>}

      <TouchableOpacity
        style={[formStyles.submitBtn, !canSave && formStyles.submitBtnDisabled]}
        onPress={() => void handleMove()}
        disabled={!canSave}
      >
        {isSaving
          ? <ActivityIndicator color="#ffffff" />
          : <Text style={formStyles.submitBtnText} numberOfLines={1}>
              {targetName && !duplicateName ? `Pasar a ${targetName}` : 'Pasar deuda'}
            </Text>}
      </TouchableOpacity>
      <TouchableOpacity style={styles.secondaryBtn} onPress={onBack} disabled={isSaving} activeOpacity={0.7}>
        <Text style={styles.secondaryBtnText}>Volver</Text>
      </TouchableOpacity>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  debtRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    marginBottom: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(167,139,250,0.05)',
  },
  debtDescription: { flex: 1, color: '#e5e7eb', fontSize: 14, fontWeight: '600' },
  debtAmount: { color: '#e5e7eb', fontSize: 14, fontWeight: '700' },
  sectionLabel: { color: '#9ca3af', fontSize: 13, fontWeight: '600', marginBottom: 8, marginLeft: 2 },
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
  secondaryBtn: { alignItems: 'center', paddingVertical: 14, marginTop: 4 },
  secondaryBtnText: { color: '#9ca3af', fontSize: 14, fontWeight: '600' },
  doneCard: {
    alignItems: 'center',
    gap: 8,
    padding: 20,
    marginTop: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#16a34a66',
    backgroundColor: '#16a34a14',
  },
  doneTitle: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  doneText: { color: '#d1d5db', fontSize: 13, lineHeight: 19, textAlign: 'center' },
})
