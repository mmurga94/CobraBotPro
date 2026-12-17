import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { GradientIcon } from '@/components/GradientIcon'
import { AnalystMessage } from '../api/analystApi'

function AnalystAvatar() {
  return (
    <View style={styles.avatar}>
      <GradientIcon name="sparkles" size={14} />
    </View>
  )
}

/** `onOpenBudgets`: si el analista cambió presupuestos en esta respuesta, debajo va "Ver presupuestos". */
export function ChatBubble({ message, onOpenBudgets }: { message: AnalystMessage; onOpenBudgets?: () => void }) {
  if (message.role === 'user') {
    return (
      <View style={[styles.bubble, styles.userBubble]}>
        <Text style={styles.userText} selectable>{message.content}</Text>
      </View>
    )
  }

  return (
    <View style={styles.analystMessage}>
      <View style={styles.analystRow}>
        <AnalystAvatar />
        <View style={[styles.bubble, styles.analystBubble]}>
          <Text style={styles.analystText} selectable>{message.content}</Text>
        </View>
      </View>
      {message.budgetsChanged && onOpenBudgets && (
        <TouchableOpacity onPress={onOpenBudgets} style={styles.budgetsPill} activeOpacity={0.7}>
          <Ionicons name="wallet-outline" size={14} color="#c4b5fd" />
          <Text style={styles.budgetsPillText}>Ver presupuestos</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}

export function ThinkingBubble() {
  return (
    <View style={styles.analystRow}>
      <AnalystAvatar />
      <View style={[styles.bubble, styles.analystBubble, styles.thinking]}>
        <ActivityIndicator size="small" color="#a78bfa" />
        <View style={styles.thinkingTextWrap}>
          <Text style={styles.thinkingText}>Analizando tus gastos…</Text>
          <Text style={styles.thinkingHint}>Puedes salir de la app: la respuesta te espera aquí.</Text>
        </View>
      </View>
    </View>
  )
}

export function ErrorBubble({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.analystRow}>
      <AnalystAvatar />
      <View style={[styles.bubble, styles.analystBubble, styles.errorBubble]}>
        <Text style={styles.errorText}>{message}</Text>
        <TouchableOpacity onPress={onRetry} style={styles.retryBtn} activeOpacity={0.7}>
          <Text style={styles.retryText}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  bubble: {
    maxWidth: '85%',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#0A84FF',
    borderBottomRightRadius: 4,
  },
  userText: { color: '#ffffff', fontSize: 14, lineHeight: 20 },
  analystRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  analystMessage: { gap: 8 },
  budgetsPill: {
    alignSelf: 'flex-start',
    marginLeft: 36, // debajo de la burbuja: el avatar (28) + el espacio (8)
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  budgetsPillText: { color: '#c4b5fd', fontSize: 13, fontWeight: '600' },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#a78bfa55',
    alignItems: 'center',
    justifyContent: 'center',
  },
  analystBubble: {
    flexShrink: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderBottomLeftRadius: 4,
  },
  analystText: { color: '#e5e7eb', fontSize: 14, lineHeight: 21 },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  thinkingTextWrap: { flexShrink: 1, gap: 2 },
  thinkingText: { color: '#9ca3af', fontSize: 13 },
  thinkingHint: { color: '#6b7280', fontSize: 11 },
  errorBubble: { borderColor: '#f8717155', gap: 10 },
  errorText: { color: '#f87171', fontSize: 13, lineHeight: 19 },
  retryBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  retryText: { color: '#a78bfa', fontSize: 12, fontWeight: '600' },
})
