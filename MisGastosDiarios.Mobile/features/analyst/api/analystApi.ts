import { apiClient } from '@/lib/apiClient'

export type AnalystMessage = { role: 'user' | 'assistant'; content: string }

export const analystApi = {
  /** La conversación vive en la app: se manda completa y el backend responde la última pregunta. */
  chat: (messages: AnalystMessage[]): Promise<{ answer: string }> =>
    apiClient.post('/expense-analyst/chat', { messages }),
}
