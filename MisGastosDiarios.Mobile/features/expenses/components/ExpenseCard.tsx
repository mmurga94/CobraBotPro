import { Ionicons } from '@expo/vector-icons'
import { BlurView } from 'expo-blur'
import { LinearGradient } from 'expo-linear-gradient'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { GradientIcon } from '@/components/GradientIcon'
import { PAYMENT_METHOD_ICONS } from '../constants/paymentMethods'
import { Expense } from '../types'
import { CategoryIcon } from './CategoryIcon'
import { currencySymbol } from './ExpenseCardFields'

export type CardPosition = 'only' | 'first' | 'middle' | 'last'

export function formatDayLabel(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00')
  const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }
  if (d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric'
  return d.toLocaleDateString('es-MX', opts).toUpperCase()
}

interface Props {
  item: Expense
  localCurrency: string
  position: CardPosition
  // Si se pasa, la columna derecha es tocable (abre acciones) y muestra el chevron.
  // Sin onPress, la tarjeta es de solo lectura (p. ej. el resumen del onboarding).
  onPress?: () => void
  isDeleting?: boolean
}

// Tarjeta presentacional de un gasto. Compartida por el tab Gastos (con acciones) y el
// resumen del onboarding (solo lectura).
export function ExpenseCard({ item, localCurrency, position, onPress, isDeleting }: Props) {
  const color = item.categoryColor ?? '#6b7280'
  const roundedTop = position === 'only' || position === 'first'
  const roundedBottom = position === 'only' || position === 'last'
  const positionStyle = {
    borderTopLeftRadius: roundedTop ? 14 : 0,
    borderTopRightRadius: roundedTop ? 14 : 0,
    borderBottomLeftRadius: roundedBottom ? 14 : 0,
    borderBottomRightRadius: roundedBottom ? 14 : 0,
    borderTopWidth: roundedTop ? 1 : 0,
  }

  const amountNode = (
    <Text style={styles.amount} numberOfLines={1}>
      {currencySymbol(item.currency)}{item.amount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
    </Text>
  )

  return (
    <View style={[styles.card, positionStyle, isDeleting && { opacity: 0.5 }]}>
      <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFillObject} />
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: 'rgba(167,139,250,0.04)' }]} />
      <LinearGradient
        colors={['rgba(255,255,255,0.06)', 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.6, y: 0.6 }}
        style={StyleSheet.absoluteFillObject}
      />
      <CategoryIcon icon={item.categoryIcon} color={color} size={38} />
      <View style={styles.middleCol}>
        <Text style={styles.description} numberOfLines={1}>{item.description}</Text>
        {item.detail ? <Text style={styles.detail} numberOfLines={1}>{item.detail}</Text> : null}
        {item.categoryName || item.paymentMethodName ? (
          <View style={styles.metaRow}>
            {item.categoryName ? (
              <Text style={[styles.categoryName, { color }]} numberOfLines={1}>
                {item.categoryName}
              </Text>
            ) : null}
            {item.paymentMethodName ? (
              <View style={styles.paymentMethod}>
                {item.paymentMethodType ? (
                  <Ionicons name={PAYMENT_METHOD_ICONS[item.paymentMethodType]} size={10} color="#6b7280" />
                ) : null}
                <Text style={styles.paymentMethodName} numberOfLines={1}>{item.paymentMethodName}</Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
      {onPress ? (
        <TouchableOpacity style={styles.rightCol} onPress={onPress} activeOpacity={0.7} disabled={isDeleting}>
          {isDeleting ? (
            <ActivityIndicator size="small" color="#dc2626" />
          ) : (
            <>
              {amountNode}
              <GradientIcon name="chevron-forward" size={14} />
            </>
          )}
        </TouchableOpacity>
      ) : (
        <View style={styles.rightCol}>{amountNode}</View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    overflow: 'hidden',
  },
  middleCol: {
    flex: 1,
    gap: 2,
  },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  description: {
    color: '#f9fafb',
    fontSize: 12,
    fontWeight: '500',
  },
  detail: {
    color: '#9ca3af',
    fontSize: 10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryName: {
    fontSize: 10,
    fontWeight: '500',
    flexShrink: 1,
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flexShrink: 1,
  },
  paymentMethodName: {
    color: '#6b7280',
    fontSize: 10,
  },
  amount: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'right',
  },
})
