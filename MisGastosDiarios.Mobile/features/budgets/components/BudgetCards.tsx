import React from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import Svg, { Defs, Stop, LinearGradient as SvgLinearGradient, Text as SvgText, TSpan } from 'react-native-svg'
import { LinearGradient } from 'expo-linear-gradient'
import { BlurView } from 'expo-blur'
import { GradientIcon } from '@/components/GradientIcon'
import { CategoryIcon } from '@/features/expenses/components/CategoryIcon'
import { currencySymbol } from '@/features/expenses/components/ExpenseCardFields'
import { PeriodNavigator } from '@/features/expenses/components/PeriodNavigator'
import { formatMoney as fmt } from '@/features/goals/utils'
import { Spent } from '../utils/buildBudgetGroups'

// Tarjetas del tab Presupuesto. También las usa el onboarding, con datos de ejemplo.

export function statusColor(pct: number) {
  if (pct < 80) return '#4ade80'
  if (pct <= 100) return '#fbbf24'
  return '#ef4444'
}

export function ProgressBar({ pct, color }: { pct: number; color: string }) {
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${Math.min(pct, 100)}%` as any, backgroundColor: color }]} />
    </View>
  )
}

/** Card resumen con el mismo diseño que la tarjeta "Total de gastos" del tab Gastos.
 *  Sin `onMonthChange` no muestra el selector de mes. */
export function BudgetSummaryCard({ spent, budgeted, hasUnknown, localCurrency, monthOffset = 0, onMonthChange }: {
  spent: number
  budgeted: number
  hasUnknown: boolean
  localCurrency: string
  monthOffset?: number
  onMonthChange?: (offset: number) => void
}) {
  const symbol = currencySymbol(localCurrency)
  const pct = budgeted > 0 ? (spent / budgeted) * 100 : 0
  const color = statusColor(pct)
  const available = budgeted - spent
  const approx = hasUnknown ? '~' : ''

  return (
    <LinearGradient
      colors={['#20458a', 'rgba(16,25,64,0.5)', 'rgba(13,20,44,0)', 'rgba(13,20,44,0)', 'rgba(41,24,67,0.5)', '#3a184c']}
      locations={[0, 0.15, 0.30, 0.70, 0.95, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.summaryCard}
    >
      {/* Fila 1: icono + "Presupuesto" + selector de mes */}
      <View style={styles.summaryTopRow}>
        <View style={styles.summaryTitleWrap}>
          <GradientIcon name="wallet-outline" size={18} />
          <Text style={styles.summaryTitleText}>Presupuesto</Text>
        </View>
        {onMonthChange && (
          <PeriodNavigator
            period="month"
            offset={monthOffset}
            onChange={onMonthChange}
            style={styles.summaryPeriodNav}
            compact
          />
        )}
      </View>

      {/* Fila 2: presupuesto total + monto + barra (80%) y % utilizado (20%) */}
      <Text style={styles.summaryPeriodLabel}>Presupuesto total</Text>
      <View style={styles.budgetAmountSvgWrap}>
        <Svg width="100%" height="100%">
          <Defs>
            <SvgLinearGradient id="budgetAmountGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#60a5fa" />
              <Stop offset="0.6" stopColor="#a78bfa" />
              <Stop offset="1" stopColor="#a78bfa" />
            </SvgLinearGradient>
          </Defs>
          <SvgText fontSize="30" fontWeight="700" x="0" y="32">
            <TSpan fill="#60a5fa">{symbol}</TSpan>
            <TSpan fill="url(#budgetAmountGrad)">{fmt(budgeted)}</TSpan>
          </SvgText>
        </Svg>
      </View>

      <View style={styles.progressRow}>
        <View style={styles.progressBarWrap}>
          <View style={styles.bigTrack}>
            <View style={[styles.bigFill, { width: `${Math.min(pct, 100)}%` as any, backgroundColor: color }]} />
          </View>
        </View>
        <View style={styles.progressPctWrap}>
          <Text style={[styles.progressPctValue, { color }]}>{pct.toFixed(0)}%</Text>
          <Text style={styles.progressPctLabel}>utilizado</Text>
        </View>
      </View>

      {/* Fila 3: separador + Gastado / Disponible */}
      <View style={styles.summarySeparatorFull} />
      <View style={styles.statsRow}>
        <View style={styles.statCol}>
          <CategoryIcon icon="cart-outline" color="#f87171" size={34} />
          <View style={styles.statTextCol}>
            <Text style={styles.statLabel}>Gastado</Text>
            <Text style={styles.statValue} numberOfLines={1}>{approx}{symbol}{fmt(spent)}</Text>
          </View>
        </View>
        <View style={styles.statCol}>
          <CategoryIcon icon="cash-outline" color="#4ade80" size={34} />
          <View style={styles.statTextCol}>
            <Text style={styles.statLabel}>Disponible</Text>
            <Text style={[styles.statValue, available < 0 && { color: '#ef4444' }]} numberOfLines={1}>
              {approx}{symbol}{fmt(available)}
            </Text>
          </View>
        </View>
      </View>
    </LinearGradient>
  )
}

/** Fila principal de una card de presupuesto, con el mismo layout que las tarjetas de gastos:
 *  col 1 = icono, col 2 = nombre + monto / barra / restante, col 3 = % + flecha (tocable). */
export function BudgetCardRow({
  icon, color, name, spent, total, symbol,
  expandable, expanded, onAction, badge, footer,
}: {
  icon: string
  color: string
  name: string
  spent: Spent
  total: number
  symbol: string
  /** Si es true, la flecha de la derecha expande/colapsa (grupos de super categoría). */
  expandable?: boolean
  expanded?: boolean
  /** Tocar la columna derecha (% + flecha): grupo → expandir; standalone → menú editar/eliminar. */
  onAction?: () => void
  /** Pill chica junto al nombre (p. ej. "Fijo"). */
  badge?: string
  /** Líneas debajo de "Te quedan…" (la semana, lo movido). */
  footer?: React.ReactNode
}) {
  const pct = total > 0 ? (spent.total / total) * 100 : 0
  const barColor = statusColor(pct)
  const remaining = total - spent.total
  const remainingLabel = remaining >= 0
    ? `Te quedan ${symbol}${fmt(remaining)}`
    : `Excedido por ${symbol}${fmt(-remaining)}`

  return (
    <View style={styles.cardRow}>
      <View style={styles.cardBody}>
        <CategoryIcon icon={icon} color={color} size={38} />
        <View style={styles.middleCol}>
          <View style={styles.nameAmountRow}>
            <View style={styles.nameWrap}>
              <Text style={styles.budgetName} numberOfLines={1}>{name}</Text>
              {badge && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{badge}</Text>
                </View>
              )}
            </View>
            <Text style={styles.budgetAmounts} numberOfLines={1}>
              <Text style={{ color: barColor }}>{spent.hasUnknown ? '~' : ''}{symbol}{fmt(spent.total)}</Text>
              <Text style={styles.budgetLimit}> / {symbol}{fmt(total)}</Text>
            </Text>
          </View>
          <ProgressBar pct={pct} color={barColor} />
          <Text style={[styles.remainingText, remaining < 0 && { color: '#ef4444' }]} numberOfLines={1}>
            {remainingLabel}
          </Text>
          {footer}
        </View>
      </View>
      <TouchableOpacity style={styles.rightColAction} onPress={onAction} disabled={!onAction} activeOpacity={0.7}>
        <Text style={[styles.budgetPct, { color: barColor }]}>{pct.toFixed(0)}%</Text>
        <GradientIcon name={expandable && expanded ? 'chevron-down' : 'chevron-forward'} size={14} />
      </TouchableOpacity>
    </View>
  )
}

export type BudgetCardPosition = 'only' | 'first' | 'middle' | 'last'

/** Card con el mismo fondo (blur + gradiente + borde) que las tarjetas de gastos.
 * Se "pega" a las vecinas según `position`, igual que los gastos del mismo día. */
export function BudgetCard({ children, style, position }: { children: React.ReactNode; style?: any; position: BudgetCardPosition }) {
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
    <View style={[styles.card, positionStyle, style]}>
      <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFillObject} />
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: 'rgba(167,139,250,0.04)' }]} />
      <LinearGradient
        colors={['rgba(255,255,255,0.06)', 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.6, y: 0.6 }}
        style={StyleSheet.absoluteFillObject}
      />
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  summaryCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#3730a366',
    overflow: 'hidden',
  },
  summaryTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 8 },
  summaryTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 },
  summaryTitleText: { color: '#e5e7eb', fontSize: 13, fontWeight: '600' },
  summaryPeriodNav: { flex: 1, maxWidth: 180, marginBottom: 0, paddingVertical: 0 },
  summaryPeriodLabel: { color: '#9ca3af', fontSize: 12, marginBottom: 2 },
  budgetAmountSvgWrap: { height: 38, marginBottom: 6 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  progressBarWrap: { flex: 4 },
  bigTrack: { height: 8, backgroundColor: '#374151', borderRadius: 4, overflow: 'hidden' },
  bigFill: { height: 8, borderRadius: 4 },
  progressPctWrap: { flex: 1, alignItems: 'flex-end' },
  progressPctValue: { fontSize: 14, fontWeight: '700' },
  progressPctLabel: { color: '#9ca3af', fontSize: 10 },
  summarySeparatorFull: { height: 1, backgroundColor: '#3730a366', marginTop: 14, marginBottom: 12 },
  statsRow: { flexDirection: 'row', gap: 12 },
  statCol: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  statTextCol: { flex: 1, minWidth: 0 },
  statLabel: { color: '#9ca3af', fontSize: 12, marginBottom: 2 },
  statValue: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    paddingHorizontal: 16,
    paddingVertical: 4,
    overflow: 'hidden',
  },
  cardRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  cardBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  middleCol: { flex: 1, minWidth: 0 },
  nameAmountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 },
  nameWrap: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 },
  budgetName: { color: '#e5e7eb', fontSize: 12, fontWeight: '500', flexShrink: 1 },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    backgroundColor: '#a78bfa1a',
    borderWidth: 1,
    borderColor: '#a78bfa66',
  },
  badgeText: { color: '#c4b5fd', fontSize: 9, fontWeight: '600' },
  budgetAmounts: { fontSize: 11, fontWeight: '600' },
  budgetLimit: { color: '#6b7280', fontSize: 10, fontWeight: '400' },
  budgetPct: { fontSize: 11, marginTop: 2 },
  remainingText: { color: '#9ca3af', fontSize: 10, marginTop: 2 },
  rightColAction: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 0, paddingLeft: 10 },
  progressTrack: { height: 4, backgroundColor: '#374151', borderRadius: 2, marginBottom: 8, overflow: 'hidden' },
  progressFill: { height: 4, borderRadius: 2 },
})
