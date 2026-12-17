import { apiClient } from '@/lib/apiClient'

/** `budgetsChanged`: en esa respuesta el analista cambió presupuestos (la app ofrece "Ver presupuestos"). */
export type AnalystMessage = { role: 'user' | 'assistant'; content: string; budgetsChanged?: boolean }

/**
 * "pending": el analista sigue pensando y hay que volver a preguntar con el mismo requestId. `remaining`: las
 * preguntas que le quedan en el mes; al llegar al máximo, la respuesta es "done" con el aviso en `answer`.
 * `budgetsChanged`: el usuario le pidió aplicar un cambio y el analista cambió sus presupuestos.
 */
export type AnalystReply = {
  status: 'pending' | 'done' | 'failed'
  answer?: string | null
  remaining?: number | null
  budgetsChanged?: boolean
}

/** "limited": puede, pero hasta maxAmount. maxAmount va en moneda local. */
export type SpendCheck = { verdict: 'yes' | 'limited' | 'no'; maxAmount: number | null; reason: string }

export const analystApi = {
  /**
   * La conversación vive en la app: se manda completa y el backend responde la última pregunta. El
   * backend la analiza aparte del request, así que con el mismo requestId se recupera la respuesta
   * aunque la conexión se haya cortado mientras tanto.
   */
  chat: (requestId: string, messages: AnalystMessage[]): Promise<AnalystReply> =>
    apiClient.post('/expense-analyst/chat', {
      requestId,
      messages: messages.map(({ role, content }) => ({ role, content })),
    }),

  /** Consulta rápida "¿puedo gastar en esto?": una sola llamada al modelo, responde en segundos. */
  canISpend: (question: string): Promise<SpendCheck> =>
    apiClient.post('/expense-analyst/can-i-spend', { question }),
}
