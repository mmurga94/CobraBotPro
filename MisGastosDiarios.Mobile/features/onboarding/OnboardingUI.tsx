import { Ionicons } from '@expo/vector-icons'
import { ReactNode } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Edge, SafeAreaView } from 'react-native-safe-area-context'

// Piezas comunes de las pantallas del onboarding (y del paywall que le sigue): fondo gris oscuro,
// acción principal y selección en verde.

export function OnboardingScreen({ children, edges }: { children: ReactNode; edges?: Edge[] }) {
  return <SafeAreaView style={styles.screen} edges={edges}>{children}</SafeAreaView>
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

/** Opción de una pregunta. `multi`: con casilla, para las de selección múltiple. */
export function ChoiceRow({ label, selected, onPress, multi }: {
  label: string
  selected: boolean
  onPress: () => void
  multi?: boolean
}) {
  return (
    <TouchableOpacity
      style={[styles.choice, selected && styles.choiceSelected]}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: selected }}
    >
      {multi && (
        <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
          {selected && <Ionicons name="checkmark" size={15} color="#fff" />}
        </View>
      )}
      <Text style={[styles.choiceLabel, selected && styles.choiceLabelSelected]}>{label}</Text>
    </TouchableOpacity>
  )
}

/** Marca de "esto es de ejemplo" en las demos. */
export function DemoBadge() {
  return <Text style={styles.badge}>EJEMPLO</Text>
}

/** Pista de qué tocar en las demos. */
export function CoachBubble({ text, arrow }: { text: string; arrow?: 'up' }) {
  return (
    <View style={styles.coach}>
      {arrow === 'up' && <Ionicons name="caret-up" size={18} color="#16a34a" style={styles.coachCaret} />}
      <View style={styles.coachBubble}>
        <Text style={styles.coachText}>{text}</Text>
      </View>
    </View>
  )
}

/** Nota verde debajo de una pregunta (p. ej. "Cerdito ya lee sus avisos"). */
export function AnswerNote({ text, icon }: { text: string; icon?: keyof typeof Ionicons.glyphMap }) {
  return (
    <View style={styles.note}>
      {icon && <Ionicons name={icon} size={18} color="#4ade80" />}
      <Text style={styles.noteText}>{text}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#111827' },
  primary: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#16a34a',
    borderRadius: 16,
    paddingVertical: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryDisabled: { backgroundColor: '#374151' },
  primaryText: { color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: 0.2 },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 60,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#374151',
    backgroundColor: '#1f2937',
  },
  choiceSelected: { borderColor: '#16a34a', backgroundColor: '#052e1666' },
  choiceLabel: { flex: 1, color: '#d1d5db', fontSize: 16, fontWeight: '600' },
  choiceLabelSelected: { color: '#f9fafb' },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#4b5563',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: { borderColor: '#16a34a', backgroundColor: '#16a34a' },
  badge: {
    alignSelf: 'center',
    overflow: 'hidden',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#4ade8066',
    backgroundColor: '#16a34a1f',
    color: '#86efac',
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
    borderColor: '#16a34a',
    backgroundColor: '#052e16',
  },
  coachText: { color: '#bbf7d0', fontSize: 14, lineHeight: 20, fontWeight: '600', textAlign: 'center' },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#16a34a80',
    backgroundColor: '#052e16',
  },
  noteText: { flex: 1, color: '#bbf7d0', fontSize: 14, lineHeight: 20, fontWeight: '600' },
})
