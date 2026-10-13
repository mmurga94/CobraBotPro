import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { ReactNode } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Edge, SafeAreaView } from 'react-native-safe-area-context'

// Piezas comunes de las pantallas del onboarding, con el mismo tema que el resto del app.

export function OnboardingScreen({ children, edges }: { children: ReactNode; edges?: Edge[] }) {
  return (
    <LinearGradient colors={['#000614', '#071734']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={edges}>{children}</SafeAreaView>
    </LinearGradient>
  )
}

export function PrimaryButton({ label, onPress, disabled, icon }: {
  label: string
  onPress: () => void
  disabled?: boolean
  icon?: keyof typeof Ionicons.glyphMap
}) {
  return (
    <TouchableOpacity
      style={[styles.primary, disabled && styles.primaryDisabled]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
    >
      {icon && <Ionicons name={icon} size={20} color="#fff" />}
      <Text style={styles.primaryText}>{label}</Text>
    </TouchableOpacity>
  )
}

/** Marca de "esto es de ejemplo" en las demos. */
export function DemoBadge() {
  return <Text style={styles.badge}>EJEMPLO</Text>
}

/** Pista de qué tocar: la misma burbuja violeta que usa el app para guiar. */
export function CoachBubble({ text, arrow }: { text: string; arrow?: 'up' }) {
  return (
    <View style={styles.coach}>
      {arrow === 'up' && <Ionicons name="caret-up" size={18} color="#a78bfa66" style={styles.coachCaret} />}
      <View style={styles.coachBubble}>
        <Text style={styles.coachText}>{text}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  primary: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#0A84FF',
    borderRadius: 14,
    paddingVertical: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryDisabled: { backgroundColor: '#374151' },
  primaryText: { color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: 0.2 },
  badge: {
    alignSelf: 'center',
    overflow: 'hidden',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
    color: '#c4b5fd',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 12,
  },
  coach: { alignItems: 'center' },
  coachCaret: { marginBottom: -6 },
  coachBubble: {
    maxWidth: 290,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1f',
  },
  coachText: { color: '#c4b5fd', fontSize: 14, lineHeight: 20, fontWeight: '600', textAlign: 'center' },
})
