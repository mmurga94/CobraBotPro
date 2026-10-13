import { ReactNode } from 'react'
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Svg, { Defs, LinearGradient as SvgLinearGradient, Stop, Text as SvgText, TSpan } from 'react-native-svg'

/** Tarjeta destacada azul → violeta, la misma de "Total de gastos" en el tab Gastos. */
export function HighlightCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient
      colors={['#20458a', 'rgba(16,25,64,0.5)', 'rgba(13,20,44,0)', 'rgba(13,20,44,0)', 'rgba(41,24,67,0.5)', '#3a184c']}
      locations={[0, 0.15, 0.30, 0.70, 0.95, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.highlight, style]}
    >
      {children}
    </LinearGradient>
  )
}

/** Tarjeta translúcida, como las de la lista de gastos (sin el blur, que en muchas tarjetas pesa). */
export function GlassCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.glass, style]}>
      <LinearGradient
        colors={['rgba(255,255,255,0.06)', 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.6, y: 0.6 }}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />
      {children}
    </View>
  )
}

/** El monto grande de "Total de gastos": el símbolo en azul y el número en degradado azul → violeta.
 *  `gradientId` tiene que ser único en la pantalla. */
export function GradientAmount({ symbol, value, gradientId }: { symbol: string; value: string; gradientId: string }) {
  return (
    <View style={styles.amountWrap}>
      <Svg width="100%" height="100%">
        <Defs>
          <SvgLinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#60a5fa" />
            <Stop offset="0.6" stopColor="#a78bfa" />
            <Stop offset="1" stopColor="#a78bfa" />
          </SvgLinearGradient>
        </Defs>
        <SvgText fontSize="32" fontWeight="700" x="0" y="34">
          <TSpan fill="#60a5fa">{symbol}</TSpan>
          <TSpan fill={`url(#${gradientId})`}>{value}</TSpan>
        </SvgText>
      </Svg>
    </View>
  )
}

export function SectionTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionTexts}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  )
}

export function Separator() {
  return <View style={styles.separator} />
}

export const cardStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  label: { color: '#9ca3af', fontSize: 12 },
  smallLabel: { color: '#9ca3af', fontSize: 11 },
  note: { color: '#6b7280', fontSize: 11, lineHeight: 16 },
  statValue: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  name: { color: '#e5e7eb', fontSize: 14, fontWeight: '600' },
  amount: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
})

const styles = StyleSheet.create({
  highlight: {
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#3730a366',
    overflow: 'hidden',
  },
  glass: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(167,139,250,0.04)',
    overflow: 'hidden',
  },
  amountWrap: { height: 44, marginTop: 4 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 8,
    paddingHorizontal: 2,
  },
  sectionTexts: { flex: 1, gap: 2 },
  sectionTitle: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  sectionSubtitle: { color: '#9ca3af', fontSize: 12 },
  separator: {
    height: 1,
    width: '50%',
    backgroundColor: '#3730a366',
    marginTop: 10,
    marginBottom: 10,
  },
})
