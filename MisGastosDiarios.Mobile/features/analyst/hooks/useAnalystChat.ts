import { useEffect, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { onClearPersistedCaches } from '@/lib/persistedCache'
import { AnalystMessage, analystApi } from '../api/analystApi'

// La conversación vive fuera de la pantalla y se guarda en el teléfono: el analista puede tardar, y
// si el usuario sale y vuelve (o cierra la app) la respuesta tiene que estar ahí. La pregunta sigue en
// curso aunque la pantalla se desmonte.
const STORAGE_KEY = 'analyst:conversation'
const MAX_STORED_MESSAGES = 40

type ChatState = {
  messages: AnalystMessage[]
  isThinking: boolean
  error: string | null
}

let state: ChatState = { messages: [], isThinking: false, error: null }
const listeners = new Set<(state: ChatState) => void>()

// Si el usuario empieza otra conversación mientras se espera una respuesta, esa respuesta se descarta.
let conversationId = 0

function update(patch: Partial<ChatState>) {
  state = { ...state, ...patch }
  listeners.forEach(listener => listener(state))
  if (patch.messages) {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state.messages.slice(-MAX_STORED_MESSAGES))).catch(() => {})
  }
}

let hydration: Promise<void> | null = null
function hydrateFromStorage() {
  hydration ??= AsyncStorage.getItem(STORAGE_KEY)
    .then(raw => {
      // Si ya se empezó a conversar antes de terminar de leer, manda lo que hay en memoria.
      if (raw && state.messages.length === 0) update({ messages: JSON.parse(raw) })
    })
    .catch(() => {})
}

onClearPersistedCaches(() => {
  conversationId += 1
  state = { messages: [], isThinking: false, error: null }
  AsyncStorage.removeItem(STORAGE_KEY).catch(() => {})
})

async function ask(history: AnalystMessage[]) {
  const conversation = conversationId
  update({ isThinking: true, error: null })
  try {
    const { answer } = await analystApi.chat(history)
    if (conversation !== conversationId) return
    update({ messages: [...history, { role: 'assistant', content: answer.trim() }], isThinking: false })
  } catch {
    if (conversation !== conversationId) return
    update({ isThinking: false, error: 'No pude analizar tus gastos. Revisa tu conexión e intenta de nuevo.' })
  }
}

function send(text: string) {
  const content = text.trim()
  if (!content || state.isThinking) return
  const history: AnalystMessage[] = [...state.messages, { role: 'user', content }]
  update({ messages: history })
  void ask(history)
}

/**
 * Reintenta la última pregunta: la que falló, o la que quedó sin respuesta porque la app se cerró
 * mientras el analista pensaba.
 */
function retry() {
  if (!state.isThinking) void ask(state.messages)
}

function reset() {
  conversationId += 1
  update({ messages: [], isThinking: false, error: null })
}

export function useAnalystChat() {
  const [chat, setChat] = useState(state)

  useEffect(() => {
    listeners.add(setChat)
    // Por si la conversación cambió entre el render y este efecto (p. ej. llegó la respuesta).
    setChat(state)
    hydrateFromStorage()
    return () => {
      listeners.delete(setChat)
    }
  }, [])

  // La última pregunta no tiene respuesta ni se está esperando: la app se cerró a mitad de camino.
  const lastMessage = chat.messages[chat.messages.length - 1]
  const unanswered = !chat.isThinking && !chat.error && lastMessage?.role === 'user'

  return { ...chat, unanswered, send, retry, reset }
}
