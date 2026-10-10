import { apiClient } from '@/lib/apiClient'

export type AnalystMessage = { role: 'user' | 'assistant'; content: string }

/**
 * "pending": el analista sigue pensando y hay que volver a preguntar con el mismo requestId. `remaining`: las
 * preguntas que le quedan en el mes; al llegar al máximo, la respuesta es "done" con el aviso en `answer`.
 */
export type AnalystReply = { status: 'pending' | 'done' | 'failed'; answer?: string | null; remaining?: number | null }

/** "limited": puede, pero hasta maxAmount. maxAmount va en moneda local. */
export type SpendCheck = { verdict: 'yes' | 'limited' | 'no'; maxAmount: number | null; reason: string }

export const analystApi = {
  /**
   * La conversación vive en la app: se manda completa y el backend responde la última pregunta. El
   * backend la analiza aparte del request, así que con el mismo requestId se recupera la respuesta
   * aunque la conexión se haya cortado mientras tanto.
   */
  chat: (requestId: string, messages: AnalystMessage[]): Promise<AnalystReply> =>
    apiClient.post('/expense-analyst/chat', { requestId, messages }),

  /** Consulta rápida "¿puedo gastar en esto?": una sola llamada al modelo, responde en segundos. */
  canISpend: (question: string): Promise<SpendCheck> =>
    apiClient.post('/expense-analyst/can-i-spend', { question }),
}
