import { apiClient } from '../../../shared/api/apiClient'
import type { EnhancedChatResponse } from '../types'

export const agentApi = {
  sendAudio: async (audioFile: File): Promise<EnhancedChatResponse> => {
    const formData = new FormData()
    formData.append('audioFile', audioFile)

    return apiClient.post<EnhancedChatResponse>('/agent', formData)
  }
}