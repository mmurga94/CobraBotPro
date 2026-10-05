import { apiClient } from '@/lib/apiClient'

export type AnalystMessage = { role: 'user' | 'assistant'; content: string }

/** "pending": el analista sigue pensando y hay que volver a preguntar con el mismo requestId. */
export type AnalystReply = { status: 'pending' | 'done' | 'failed'; answer?: string | null }

export const analystApi = {
  /**
   * La conversación vive en la app: se manda completa y el backend responde la última pregunta. El
   * backend la analiza aparte del request, así que con el mismo requestId se recupera la respuesta
   * aunque la conexión se haya cortado mientras tanto.
   */
  chat: (requestId: string, messages: AnalystMessage[]): Promise<AnalystReply> =>
    apiClient.post('/expense-analyst/chat', { requestId, messages }),
}
