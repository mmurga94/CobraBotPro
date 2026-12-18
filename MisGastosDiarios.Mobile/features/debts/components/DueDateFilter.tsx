import { useState } from 'react'
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker'
import { Ionicons } from '@expo/vector-icons'
import { toLocalIsoDate } from '@/features/expenses/utils/periodRange'
import { endOfMonth, formatDueLimit } from '../utils'

interface Props {
  /** yyyy-mm-dd, o null para no filtrar. */
  value: string | null
  onChange: (value: string | null) => void
}

type Option = 'all' | 'today' | 'month' | 'custom'

/**
 * "Vence hasta": Todas · Hoy · Fin de mes · otra fecha (con el calendario). Lo vencido entra siempre; las deudas
 * sin fecha de pago, solo con "Todas". Lo usan la lista de "Me deben" y el detalle del deudor, donde además decide
 * qué deudas van en el mensaje de WhatsApp.
 */
export function DueDateFilter({ value, onChange }: Props) {
  const [pickerVisible, setPickerVisible] = useState(false)
  // En iOS el calendario es una rueda: se aplica con "Listo", no a cada vuelta.
  const [draft, setDraft] = useState<string>(endOfMonth())

  const today = toLocalIsoDate(new Date())
  const monthEnd = endOfMonth()
  const selected: Option = !value ? 'all' : value === today ? 'today' : value === monthEnd ? 'month' : 'custom'

  function openPicker() {
    setDraft(value ?? monthEnd)
    setPickerVisible(true)
  }

  function onPicked(event: DateTimePickerEvent, picked?: Date) {
    if (Platform.OS === 'android') {
      setPickerVisible(false)
      if (event.type === 'set' && picked) onChange(toLocalIsoDate(picked))
      return
    }
    if (picked) setDraft(toLocalIsoDate(picked))
  }

  const chips: { key: Option; label: string; onPress: () => void }[] = [
    { key: 'all', label: 'Todas', onPress: () => onChange(null) },
    { key: 'today', label: 'Hoy', onPress: () => onChange(today) },
    { key: 'month', label: 'Fin de mes', onPress: () => onChange(monthEnd) },
    { key: 'custom', label: selected === 'custom' && value ? formatDueLimit(value) : 'Otra fecha', onPress: openPicker },
  ]

  return (
    <View>
      <Text style={styles.label}>Vence hasta</Text>
      <View style={styles.chips}>
        {chips.map(chip => {
          const active = chip.key === selected
          return (
            <TouchableOpacity
              key={chip.key}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => {
                if (chip.key !== 'custom') setPickerVisible(false)
                chip.onPress()
              }}
              activeOpacity={0.8}
              hitSlop={{ top: 6, bottom: 6 }}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={chip.key === 'custom' ? 'Elegir la fecha de vencimiento' : undefined}
            >
              {chip.key === 'custom' && (
                <Ionicons name="calendar-outline" size={12} color={active ? '#c4b5fd' : '#9ca3af'} />
              )}
              <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>{chip.label}</Text>
            </TouchableOpacity>
          )
        })}
      </View>

      {pickerVisible && (
        <DateTimePicker
          value={new Date(draft + 'T00:00:00')}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          themeVariant="dark"
          textColor="#ffffff"
          onChange={onPicked}
        />
      )}
      {pickerVisible && Platform.OS === 'ios' && (
        <TouchableOpacity
          onPress={() => {
            onChange(draft)
            setPickerVisible(false)
          }}
          style={styles.doneBtn}
        >
          <Text style={styles.doneText}>Listo</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  label: { color: '#9ca3af', fontSize: 12, fontWeight: '600', marginBottom: 6, marginLeft: 2 },
  chips: { flexDirection: 'row', gap: 6 },
  chip: {
    flex: 1,
    height: 34,
    paddingHorizontal: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  chipActive: { borderColor: '#a78bfa66', backgroundColor: '#a78bfa1a' },
  chipText: { color: '#9ca3af', fontSize: 13, fontWeight: '500' },
  chipTextActive: { color: '#c4b5fd', fontWeight: '600' },
  doneBtn: { paddingVertical: 8, alignItems: 'center' },
  doneText: { color: '#a78bfa', fontSize: 15, fontWeight: '600' },
})
