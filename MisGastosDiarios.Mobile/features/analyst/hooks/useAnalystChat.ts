import { useEffect, useState } from 'react'
import { AppState } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { onClearPersistedCaches } from '@/lib/persistedCache'
import { AnalystMessage, analystApi } from '../api/analystApi'

// La conversación vive fuera de la pantalla y se guarda en el teléfono. Cada pregunta lleva un
// requestId: el backend la analiza aparte del request y guarda la respuesta, así que si el usuario sale
// de la app mientras espera (Android corta la conexión) la app vuelve a preguntar con el mismo id al
// volver y la respuesta está ahí. Ese corte no es un error y no se muestra como tal.
const STORAGE_KEY = 'analyst:conversation'
const MAX_STORED_MESSAGES = 40

// Fallos de red seguidos, con la app al frente, antes de mostrar el error.
const MAX_NETWORK_FAILURES = 3
const RETRY_DELAY_MS = 2000
// El servidor espera hasta ~25 s por llamada. En Android fetch no tiene timeout: si la conexión quedó
// colgada al pasar a segundo plano, sin este tope la app esperaría para siempre.
const REQUEST_TIMEOUT_MS = 40_000

type PendingQuestion = { requestId: string; history: AnalystMessage[] }

type ChatState = {
  messages: AnalystMessage[]
  isThinking: boolean
  error: string | null
  /** Preguntas que le quedan en el mes, según la última respuesta. */
  remaining: number | null
}

let state: ChatState = { messages: [], isThinking: false, error: null, remaining: null }
// La pregunta que espera respuesta. Se guarda en el teléfono para retomarla aunque la app se cierre.
let pendingQuestion: PendingQuestion | null = null
// Cada espera nueva reemplaza a la anterior (p. ej. una que quedó colgada al volver de segundo plano).
let waitGeneration = 0
const listeners = new Set<(state: ChatState) => void>()

function update(patch: Partial<ChatState>) {
  state = { ...state, ...patch }
  listeners.forEach(listener => listener(state))
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
    messages: state.messages.slice(-MAX_STORED_MESSAGES),
    pendingQuestion,
  })).catch(() => {})
}

function newRequestId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), ms) }),
    ])
  } finally {
    clearTimeout(timer)
  }
}

/** Pregunta (y vuelve a preguntar) hasta tener la respuesta de la pregunta pendiente. */
async function waitForAnswer() {
  const question = pendingQuestion
  if (!question) return
  const generation = ++waitGeneration
  const isCurrent = () => generation === waitGeneration && pendingQuestion?.requestId === question.requestId
  let failures = 0

  while (isCurrent()) {
    try {
      // Si sigue pensando, el servidor responde "pending" y se vuelve a preguntar.
      const reply = await withTimeout(analystApi.chat(question.requestId, question.history), REQUEST_TIMEOUT_MS)
      if (!isCurrent()) return
      failures = 0
      if (reply.status === 'done') {
        pendingQuestion = null
        update({
          messages: [...question.history, {
            role: 'assistant',
            content: (reply.answer ?? '').trim(),
            ...(reply.budgetsChanged ? { budgetsChanged: true } : {}),
          }],
          isThinking: false,
          remaining: reply.remaining ?? null,
        })
        return
      }
      if (reply.status === 'failed') {
        update({ isThinking: false, error: 'No pude analizar tus gastos. Intenta de nuevo.' })
        return
      }
    } catch {
      // Con la app en segundo plano Android corta la conexión: se retoma al volver (ver abajo).
      if (AppState.currentState !== 'active' || !isCurrent()) return
      failures += 1
      if (failures >= MAX_NETWORK_FAILURES) {
        update({ isThinking: false, error: 'No pude conectar con el analista. Revisa tu conexión e intenta de nuevo.' })
        return
      }
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS))
    }
  }
}

// Al volver a la app, retomar con un intento nuevo la pregunta que quedó esperando (si no se mostró
// un error): el intento anterior pudo quedar colgado o cortado mientras la app estaba en segundo plano.
AppState.addEventListener('change', appState => {
  if (appState === 'active' && state.isThinking) void waitForAnswer()
})

let hydration: Promise<void> | null = null
function hydrateFromStorage() {
  hydration ??= AsyncStorage.getItem(STORAGE_KEY)
    .then(raw => {
      // Si ya se empezó a conversar antes de terminar de leer, manda lo que hay en memoria.
      if (!raw || state.messages.length > 0) return
      const stored = JSON.parse(raw) as { messages: AnalystMessage[]; pendingQuestion: PendingQuestion | null } | AnalystMessage[]
      // Versiones anteriores guardaban solo la lista de mensajes.
      const messages = Array.isArray(stored) ? stored : stored.messages
      pendingQuestion = Array.isArray(stored) ? null : stored.pendingQuestion
      update({ messages, isThinking: !!pendingQuestion })
      // La app se cerró mientras esperaba: la respuesta sigue guardada en el servidor.
      void waitForAnswer()
    })
    .catch(() => {})
}

onClearPersistedCaches(() => {
  pendingQuestion = null
  state = { messages: [], isThinking: false, error: null, remaining: null }
  AsyncStorage.removeItem(STORAGE_KEY).catch(() => {})
})

function ask(history: AnalystMessage[]) {
  pendingQuestion = { requestId: newRequestId(), history }
  update({ messages: history, isThinking: true, error: null })
  void waitForAnswer()
}

function send(text: string) {
  const content = text.trim()
  if (!content || state.isThinking) return
  ask([...state.messages, { role: 'user', content }])
}

/**
 * Reintenta la última pregunta. Con el mismo requestId: si el análisis terminó mientras tanto, la
 * respuesta llega al instante.
 */
function retry() {
  if (state.isThinking) return
  if (!pendingQuestion) {
    ask(state.messages)
    return
  }
  update({ isThinking: true, error: null })
  void waitForAnswer()
}

function reset() {
  pendingQuestion = null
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

  // La última pregunta no tiene respuesta ni se está esperando (conversaciones guardadas antes de
  // que existiera la pregunta pendiente).
  const lastMessage = chat.messages[chat.messages.length - 1]
  const unanswered = !chat.isThinking && !chat.error && lastMessage?.role === 'user'

  return { ...chat, unanswered, send, retry, reset }
}
