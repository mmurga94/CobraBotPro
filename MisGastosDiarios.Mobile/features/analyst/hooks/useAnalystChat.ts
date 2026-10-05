import { useRef, useState } from 'react'
import { AnalystMessage, analystApi } from '../api/analystApi'

export function useAnalystChat() {
  const [messages, setMessages] = useState<AnalystMessage[]>([])
  const [isThinking, setIsThinking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Si el usuario empieza otra conversación mientras se espera una respuesta, esa respuesta se descarta.
  const conversationRef = useRef(0)

  async function ask(history: AnalystMessage[]) {
    const conversation = conversationRef.current
    setIsThinking(true)
    setError(null)
    try {
      const { answer } = await analystApi.chat(history)
      if (conversation !== conversationRef.current) return
      setMessages([...history, { role: 'assistant', content: answer.trim() }])
    } catch {
      if (conversation !== conversationRef.current) return
      setError('No pude analizar tus gastos. Revisa tu conexión e intenta de nuevo.')
    } finally {
      if (conversation === conversationRef.current) setIsThinking(false)
    }
  }

  function send(text: string) {
    const content = text.trim()
    if (!content || isThinking) return
    const history: AnalystMessage[] = [...messages, { role: 'user', content }]
    setMessages(history)
    void ask(history)
  }

  /** Reintenta la última pregunta, la que falló. */
  function retry() {
    if (!isThinking) void ask(messages)
  }

  function reset() {
    conversationRef.current += 1
    setMessages([])
    setIsThinking(false)
    setError(null)
  }

  return { messages, isThinking, error, send, retry, reset }
}
