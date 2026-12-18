import { Ionicons } from '@expo/vector-icons'
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker'
import React, { ReactNode, useState } from 'react'
import { Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { ExpenseCategory } from '../api/expenseCategoriesApi'
import { PaymentMethod } from '../types'
import { toLocalIsoDate } from '../utils/periodRange'
import { CategoryIcon } from './CategoryIcon'
import { PaymentMethodPicker } from './PaymentMethodPicker'

const MONTHS_ES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']

export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$', MXN: 'MX$', PEN: 'S/', COP: '$', ARS: '$', BRL: 'R$',
  CLP: '$', BOB: 'Bs.', UYU: '$U', PYG: '₲', GTQ: 'Q', HNL: 'L',
  NIO: 'C$', CRC: '₡', DOP: 'RD$', EUR: '€', GBP: '£',
}

export function currencySymbol(code: string): string {
  return CURRENCY_SYMBOLS[code] ?? code
}

export function formatLongDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00')
  return `${d.getDate()} ${MONTHS_ES[d.getMonth()]} ${d.getFullYear()}`
}

export function chunkInTwo<T>(arr: T[]): [T[], T[]] {
  const half = Math.ceil(arr.length / 2)
  return [arr.slice(0, half), arr.slice(half)]
}

/** Pone primero la categoría indicada (p. ej. la que trae asignada un consumo detectado), para que se note. */
export function withCategoryFirst(categories: ExpenseCategory[], categoryId: string | undefined): ExpenseCategory[] {
  const first = categoryId ? categories.find(c => String(c.id) === categoryId) : undefined
  return first ? [first, ...categories.filter(c => c !== first)] : categories
}

export function AddCategoryChip({ onPress, style }: { onPress: () => void; style?: object }) {
  return (
    <TouchableOpacity style={[cardStyles.addCatChip, style]} onPress={onPress} activeOpacity={0.7}>
      <Ionicons name="add" size={32} color="#a78bfa" />
      <Text style={cardStyles.addCatChipLabel} numberOfLines={2}>Nueva</Text>
    </TouchableOpacity>
  )
}

export function CategoryChip({ cat, active, onPress }: { cat: ExpenseCategory; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      style={[
        cardStyles.catChip,
        active && {
          backgroundColor: cat.color + '22',
          borderColor: cat.color,
          borderWidth: 2,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <CategoryIcon icon={cat.icon} color={cat.color} size={32} />
      <Text
        style={[cardStyles.catChipLabel, active && { color: cat.color, fontWeight: '700' }]}
        numberOfLines={2}
      >
        {cat.name}
      </Text>
    </TouchableOpacity>
  )
}

export interface ExpenseCardValue {
  description: string
  amount: string
  currency: string
  date: string // 'yyyy-mm-dd'
  /** 'HH:mm', solo para mostrar al lado de la fecha (no se edita: el gasto se guarda por día). */
  time?: string
  categoryId: string // '' si ninguna
  detail: string
  paymentMethodId?: string // '' o sin definir si ninguno
}

interface Props {
  value: ExpenseCardValue
  onChange: (field: keyof ExpenseCardValue, value: string) => void
  onToggleCategory: (catId: string) => void
  categories: ExpenseCategory[]
  localCurrency: string
  catScrollRef?: React.RefObject<ScrollView | null>
  /** Para enfocar el monto desde afuera (p. ej. al elegir una plantilla, solo falta el monto). */
  amountInputRef?: React.RefObject<TextInput | null>
  headerRight?: ReactNode
  categoryHint?: ReactNode
  belowAmount?: ReactNode
  /** Si se pasa, muestra un chip "+ Nueva" para crear una categoría sin salir del card. */
  onCreateCategory?: () => void
  /** Si se pasa, muestra el selector de medio de pago (sin sesión, p. ej. en el onboarding, no hay). */
  paymentMethods?: PaymentMethod[]
  /** true (default): el contenido ocupa toda la altura (card a pantalla completa, p. ej. importar).
   *  false: altura según contenido (para usar dentro de un ScrollView, p. ej. alta manual). */
  fill?: boolean
}

export function ExpenseCardFields({
  value,
  onChange,
  onToggleCategory,
  categories,
  localCurrency,
  catScrollRef,
  amountInputRef,
  headerRight,
  categoryHint,
  belowAmount,
  onCreateCategory,
  paymentMethods,
  fill = true,
}: Props) {
  const [pickerVisible, setPickerVisible] = useState(false)
  const [catRow1, catRow2] = chunkInTwo(categories)

  return (
    <View style={[cardStyles.cardContent, fill && cardStyles.cardContentFill]}>
      {/* Header: fecha izquierda + slot derecha (tags de duplicado) */}
      <View style={cardStyles.cardHeader}>
        <TouchableOpacity onPress={() => setPickerVisible(true)} style={cardStyles.dateChip}>
          <Ionicons name="calendar-outline" size={11} color="#6E727D" />
          <Text style={cardStyles.dateChipText}>
            {formatLongDate(value.date)}{value.time ? ` · ${value.time}` : ''}
          </Text>
          <Ionicons name="chevron-down" size={10} color="#6E727D" />
        </TouchableOpacity>
        {headerRight}
      </View>

      {pickerVisible && (
        <DateTimePicker
          value={new Date(value.date + 'T00:00:00')}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          themeVariant="dark"
          textColor="#ffffff"
          onChange={(_: DateTimePickerEvent, selected?: Date) => {
            if (Platform.OS === 'android') setPickerVisible(false)
            if (selected) onChange('date', toLocalIsoDate(selected))
          }}
        />
      )}
      {pickerVisible && Platform.OS === 'ios' && (
        <TouchableOpacity onPress={() => setPickerVisible(false)} style={cardStyles.dateConfirmBtn}>
          <Text style={cardStyles.dateConfirmText}>Listo</Text>
        </TouchableOpacity>
      )}

      {/* Descripción */}
      <Text style={cardStyles.cardLabel}>Descripción</Text>
      <View style={cardStyles.inputWithIcon}>
        <TextInput
          style={[cardStyles.cardLargeInput, cardStyles.inputWithPencilField]}
          value={value.description}
          onChangeText={v => onChange('description', v)}
          placeholderTextColor="#6b7280"
          placeholder="Descripción"
        />
        <Ionicons name="pencil-sharp" size={14} color="#64748b" style={cardStyles.inputPencil} />
      </View>

      {/* Detalle */}
      <Text style={[cardStyles.cardLabel, { marginTop: 6 }]}>Detalle (opcional)</Text>
      <View style={cardStyles.inputWithIcon}>
        <TextInput
          style={[cardStyles.detailInput, cardStyles.inputWithPencilField]}
          value={value.detail}
          onChangeText={v => onChange('detail', v)}
          placeholderTextColor="#5B616E"
          placeholder="Detalle adicional"
        />
        <Ionicons name="pencil-sharp" size={14} color="#64748b" style={cardStyles.inputPencilCentered} />
      </View>

      {/* Monto + moneda en la misma línea */}
      <Text style={[cardStyles.cardLabel, { marginTop: 10 }]}>Monto</Text>
      <View style={cardStyles.amountLine}>
        <View style={[cardStyles.amountRow, cardStyles.amountRowFlex]}>
          <Text style={cardStyles.amountSymbol}>{currencySymbol(value.currency)}</Text>
          <TextInput
            ref={amountInputRef}
            style={[cardStyles.cardLargeInput, cardStyles.amountInput, cardStyles.amountInputField]}
            value={value.amount}
            onChangeText={v => onChange('amount', v)}
            keyboardType="decimal-pad"
            placeholderTextColor="#6b728055"
            placeholder="0.00"
          />
          <Ionicons name="pencil-sharp" size={14} color="#64748b" style={cardStyles.inputPencil} />
        </View>
        <View style={cardStyles.currencyToggle}>
          <TouchableOpacity
            style={[cardStyles.currencyBtn, value.currency === localCurrency && cardStyles.currencyBtnActive]}
            onPress={() => onChange('currency', localCurrency)}
          >
            <Text style={[cardStyles.currencyBtnText, value.currency === localCurrency && cardStyles.currencyBtnTextActive]}>
              {localCurrency}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[cardStyles.currencyBtn, value.currency === 'USD' && cardStyles.currencyBtnActive]}
            onPress={() => onChange('currency', 'USD')}
          >
            <Text style={[cardStyles.currencyBtnText, value.currency === 'USD' && cardStyles.currencyBtnTextActive]}>
              USD
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {belowAmount}

      {/* Categoría: 2 filas con scroll horizontal */}
      <View style={cardStyles.cardLabelRow}>
        <Text style={[cardStyles.cardLabel, { marginTop: 10 }]}>Categoría</Text>
        {categoryHint}
      </View>
      {categories.length === 0 ? (
        onCreateCategory ? (
          <View style={cardStyles.emptyCatRow}>
            <AddCategoryChip onPress={onCreateCategory} style={cardStyles.addCatChipCompact} />
            <Ionicons name="arrow-back" size={20} color="#a78bfa" />
            <View style={cardStyles.emptyCatHintBubble}>
              <Text style={cardStyles.emptyCatHintText}>Crea tu primera{'\n'}categoría con +</Text>
            </View>
          </View>
        ) : (
          <Text style={cardStyles.noCategoriesHint}>No hay categorías. Crealas desde la pantalla principal.</Text>
        )
      ) : (
        <ScrollView
          ref={catScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={cardStyles.catScrollContent}
        >
          <View style={cardStyles.catGrid}>
            <View style={cardStyles.catRow}>
              {onCreateCategory && <AddCategoryChip onPress={onCreateCategory} />}
              {catRow1.map(c => (
                <CategoryChip
                  key={c.id}
                  cat={c}
                  active={value.categoryId === String(c.id)}
                  onPress={() => onToggleCategory(value.categoryId === String(c.id) ? '' : String(c.id))}
                />
              ))}
            </View>
            {catRow2.length > 0 && (
              <View style={cardStyles.catRow}>
                {catRow2.map(c => (
                  <CategoryChip
                    key={c.id}
                    cat={c}
                    active={value.categoryId === String(c.id)}
                    onPress={() => onToggleCategory(value.categoryId === String(c.id) ? '' : String(c.id))}
                  />
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      )}

      {paymentMethods && paymentMethods.length > 0 && (
        <>
          <Text style={[cardStyles.cardLabel, { marginTop: 10 }]}>Medio de pago (opcional)</Text>
          <PaymentMethodPicker
            paymentMethods={paymentMethods}
            selectedId={value.paymentMethodId ?? ''}
            onSelect={id => onChange('paymentMethodId', id)}
          />
        </>
      )}

    </View>
  )
}

export const cardStyles = StyleSheet.create({
  cardCurrent: {
    backgroundColor: '#0a111d',
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#a78bfa',
    overflow: 'hidden',
    shadowColor: '#a78bfa',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 12,
  },
  cardFill: { flex: 1 },
  cardContent: { padding: 16 },
  cardContentFill: { flex: 1 },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    position: 'relative',
  },
  dateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#222734',
    borderWidth: 1,
    borderColor: '#42475D',
    borderRadius: 9,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  dateChipText: { color: '#ffffff', fontSize: 11, fontWeight: '600' },
  dateConfirmBtn: { paddingVertical: 8, alignItems: 'center', marginBottom: 8 },
  dateConfirmText: { color: '#a78bfa', fontSize: 15, fontWeight: '600' },

  cardLabel: { color: '#606272', fontSize: 11, fontWeight: '500', marginBottom: 4, marginTop: 2 },
  cardLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputWithIcon: {
    position: 'relative',
    justifyContent: 'center',
  },
  inputWithPencilField: { paddingRight: 24 },
  inputPencil: {
    position: 'absolute',
    right: 4,
    top: 4,
  },
  inputPencilCentered: {
    position: 'absolute',
    right: 10,
    top: '50%',
    marginTop: -7,
  },
  cardLargeInput: {
    color: '#ADAEB4',
    fontSize: 22,
    fontWeight: '700',
    paddingVertical: 4,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#212835',
  },
  amountInput: { color: '#4765BD', fontSize: 28 },
  amountRow: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#212835',
    marginBottom: 4,
  },
  amountSymbol: {
    color: '#4765BD',
    fontSize: 28,
    fontWeight: '700',
    marginRight: 4,
  },
  amountInputField: {
    flex: 1,
    paddingRight: 24,
    borderBottomWidth: 0,
    marginBottom: 0,
  },
  amountLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  amountRowFlex: { flex: 1 },
  currencyToggle: {
    flexDirection: 'row',
    gap: 6,
  },
  currencyBtn: {
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: 'transparent',
  },
  currencyBtnActive: {
    backgroundColor: '#a78bfa1a',
    borderColor: '#a78bfa66',
  },
  currencyBtnText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#5B6170',
  },
  currencyBtnTextActive: {
    color: '#a78bfa',
    fontWeight: '700',
  },
  detailInput: {
    color: '#ADAEB4',
    fontSize: 14,
    fontWeight: '500',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#212835',
    backgroundColor: '#161D29',
    borderRadius: 6,
  },

  // Category chips (vertical: icon arriba, label abajo)
  catScrollContent: { paddingVertical: 2 },
  catGrid: { flexDirection: 'column', gap: 6 },
  catRow: { flexDirection: 'row', gap: 6 },
  catChip: {
    width: 68,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: 'transparent',
    alignItems: 'center',
    gap: 4,
  },
  catChipLabel: { color: '#9ca3af', fontSize: 9, textAlign: 'center', minHeight: 22, lineHeight: 11 },
  addCatChip: {
    width: 68,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#a78bfa66',
    borderStyle: 'dashed',
    backgroundColor: '#a78bfa14',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addCatChipLabel: { color: '#a78bfa', fontSize: 9, textAlign: 'center', minHeight: 22, lineHeight: 11, fontWeight: '700' },
  addCatChipCompact: { width: 50 },
  emptyCatRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  emptyCatHintBubble: {
    flex: 1,
    backgroundColor: '#a78bfa1f',
    borderWidth: 1,
    borderColor: '#a78bfa66',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  emptyCatHintText: { color: '#c4b5fd', fontSize: 13, fontWeight: '600' },
  noCategoriesHint: { color: '#6b7280', fontSize: 13, fontStyle: 'italic', flex: 1 },
})
