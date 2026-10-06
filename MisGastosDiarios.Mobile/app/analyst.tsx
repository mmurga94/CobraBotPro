import { useEffect, useRef, useState } from 'react'
import { FlatList, Keyboard, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { FontAwesome, Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { AnalystEmptyState } from '@/features/analyst/components/AnalystEmptyState'
import { ChatBubble, ErrorBubble, ThinkingBubble } from '@/features/analyst/components/ChatBubble'
import { useAnalystChat } from '@/features/analyst/hooks/useAnalystChat'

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
  const { messages, isThinking, error, unanswered, send, retry, reset } = useAnalystChat()
  // Desde el detalle de una categoría llega la pregunta escrita; se manda cuando el usuario quiere.
  const { question } = useLocalSearchParams<{ question?: string }>()
  const [input, setInput] = useState(question ?? '')
  const listRef = useRef<FlatList | null>(null)

  const canSend = input.trim().length > 0 && !isThinking

  function handleSend() {
    if (!canSend) return
    send(input)
    setInput('')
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
        <AnalystEmptyState onAsk={send} />
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(_, index) => String(index)}
          renderItem={({ item }) => <ChatBubble message={item} />}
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
