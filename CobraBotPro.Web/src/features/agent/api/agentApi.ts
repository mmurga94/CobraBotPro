import type { EnhancedChatResponse } from '../types'

const API_BASE_URL = '/api'

export const agentApi = {
  sendAudio: async (audioFile: File): Promise<EnhancedChatResponse> => {
    const formData = new FormData()
    formData.append('audioFile', audioFile)

    const response = await fetch(`${API_BASE_URL}/agent`, {
      method: 'POST',
      headers: {
        'x-user-id': '1'
      },
      body: formData,
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    return response.json()
  }
}