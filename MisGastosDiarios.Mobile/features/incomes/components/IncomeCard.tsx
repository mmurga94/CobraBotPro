import { Ionicons } from '@expo/vector-icons'
import { BlurView } from 'expo-blur'
import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { GradientIcon } from '@/components/GradientIcon'
import { CardPosition } from '@/features/expenses/components/ExpenseCard'
import { currencySymbol, formatLongDate } from '@/features/expenses/components/ExpenseCardFields'
import { Income } from '../types'

interface Props {
  item: Income
  localCurrency: string
  position: CardPosition
  onPress: () => void
}

/** Fila de un ingreso: mismo estilo de tarjeta que los gastos, con el monto en verde. */
export function IncomeCard({ item, localCurrency, position, onPress }: Props) {
  const roundedTop = position === 'only' || position === 'first'
  const roundedBottom = position === 'only' || position === 'last'
  const positionStyle = {
    borderTopLeftRadius: roundedTop ? 14 : 0,
    borderTopRightRadius: roundedTop ? 14 : 0,
    borderBottomLeftRadius: roundedBottom ? 14 : 0,
    borderBottomRightRadius: roundedBottom ? 14 : 0,
    borderTopWidth: roundedTop ? 1 : 0,
  }

  return (
    <TouchableOpacity style={[styles.card, positionStyle]} onPress={onPress} activeOpacity={0.7}>
      <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFillObject} />
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: 'rgba(167,139,250,0.04)' }]} />
      <LinearGradient
        colors={['rgba(255,255,255,0.06)', 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.6, y: 0.6 }}
        style={StyleSheet.absoluteFillObject}
      />
      <View style={styles.icon}>
        <Ionicons name="cash-outline" size={20} color="#4ade80" />
      </View>
      <View style={styles.middleCol}>
        <Text style={styles.description} numberOfLines={1}>{item.description}</Text>
        <Text style={styles.date}>{formatLongDate(item.date.slice(0, 10))}</Text>
      </View>
      <View style={styles.rightCol}>
        <Text style={styles.amount} numberOfLines={1}>
          +{currencySymbol(localCurrency)}{item.amount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
        </Text>
        <GradientIcon name="chevron-forward" size={14} />
      </View>
    </TouchableOpacity>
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
  icon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4ade801f',
  },
  middleCol: { flex: 1, gap: 2 },
  description: { color: '#f9fafb', fontSize: 12, fontWeight: '500' },
  date: { color: '#9ca3af', fontSize: 10 },
  rightCol: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 0 },
  amount: { color: '#4ade80', fontSize: 12, fontWeight: '700', textAlign: 'right' },
})
