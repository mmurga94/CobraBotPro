import { useEffect, useRef, useState } from 'react'
import { FlatList, Keyboard, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { FontAwesome, Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { AnalystEmptyState } from '@/features/analyst/components/AnalystEmptyState'
import { ChatBubble, ErrorBubble, ThinkingBubble } from '@/features/analyst/components/ChatBubble'
import { useAnalystChat } from '@/features/analyst/hooks/useAnalystChat'
import { useAiConsent } from '@/features/aiConsent/useAiConsent'

// Desde cuántas preguntas restantes en el mes se avisa.
const LOW_REMAINING = 10

/**
 * Con edge-to-edge Android no achica la ventana al abrir el teclado (igual que en el mazo de cards):
 * se deja el espacio a mano para que el input quede visible.
 */
function useKeyboardHeight() {
  const [height, setHeight] = useState(0)

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'
    const showSub = Keyboard.addListener(showEvt, e => setHeight(e.endCoordinates.height))
    const hideSub = Keyboard.addListener(hideEvt, () => setHeight(0))
    return () => {
      showSub.remove()
      hideSub.remove()
    }
  }, [])

  return height
}

/** Analista IA: conversación sobre los gastos del usuario (cómo le fue, dónde recortar, metas de ahorro). */
export default function AnalystScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const keyboardHeight = useKeyboardHeight()
  const { messages, isThinking, error, remaining, unanswered, send, retry, reset } = useAnalystChat()
  const aiConsent = useAiConsent()
  // Desde el detalle de una categoría llega la pregunta escrita; se manda cuando el usuario quiere.
  const { question } = useLocalSearchParams<{ question?: string }>()
  const [input, setInput] = useState(question ?? '')
  const listRef = useRef<FlatList | null>(null)

  const canSend = input.trim().length > 0 && !isThinking

  // La primera vez pide el permiso para mandar sus datos a la IA; sin él no pregunta.
  async function ask(text: string): Promise<boolean> {
    if (!(await aiConsent.ensure())) return false
    send(text)
    return true
  }

  async function handleSend() {
    if (!canSend) return
    if (await ask(input)) setInput('')
  }

  return (
    <LinearGradient
      colors={['#000614', '#071734']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.container, { paddingTop: insets.top, paddingBottom: keyboardHeight || insets.bottom }]}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <FontAwesome name="arrow-left" size={18} color="#9ca3af" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Analista IA</Text>
        {messages.length > 0 && (
          <TouchableOpacity onPress={reset} style={styles.newChatBtn} activeOpacity={0.7}>
            <Ionicons name="create-outline" size={16} color="#a78bfa" />
            <Text style={styles.newChatText}>Nueva</Text>
          </TouchableOpacity>
        )}
      </View>

      {messages.length === 0 ? (
        <AnalystEmptyState onAsk={text => void ask(text)} />
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(_, index) => String(index)}
          renderItem={({ item }) => <ChatBubble message={item} onOpenBudgets={() => router.navigate('/budgets')} />}
          contentContainerStyle={styles.messages}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListFooterComponent={
            isThinking ? <ThinkingBubble />
              : error ? <ErrorBubble message={error} onRetry={retry} />
              : unanswered ? <ErrorBubble message="La respuesta no llegó. Toca Reintentar para preguntar de nuevo." onRetry={retry} />
              : null
          }
        />
      )}

      {remaining !== null && remaining > 0 && remaining <= LOW_REMAINING && (
        <Text style={styles.remaining}>
          {remaining === 1 ? 'Te queda 1 pregunta este mes' : `Te quedan ${remaining} preguntas este mes`}
        </Text>
      )}

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Pregunta sobre tus gastos…"
          placeholderTextColor="#6b7280"
          multiline
          maxLength={1000}
        />
        <TouchableOpacity
          style={[styles.sendBtn, !canSend && styles.sendBtnDisabled]}
          onPress={handleSend}
          disabled={!canSend}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-up" size={20} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {aiConsent.sheet}
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.10)',
  },
  backBtn: { padding: 4, marginRight: 12 },
  headerTitle: { flex: 1, color: '#ffffff', fontSize: 18, fontWeight: '700' },
  newChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#a78bfa66',
    backgroundColor: '#a78bfa1a',
  },
  newChatText: { color: '#a78bfa', fontSize: 12, fontWeight: '600' },
  messages: { padding: 16, gap: 12 },
  remaining: { color: '#9ca3af', fontSize: 12, textAlign: 'center', paddingVertical: 6 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.10)',
  },
  input: {
    flex: 1,
    maxHeight: 120,
    color: '#e5e7eb',
    fontSize: 14,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#212835',
    backgroundColor: '#161D29',
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0A84FF',
  },
  sendBtnDisabled: { backgroundColor: '#374151' },
})
