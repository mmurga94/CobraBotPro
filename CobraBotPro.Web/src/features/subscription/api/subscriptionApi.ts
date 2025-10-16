import { apiClient } from '../../../shared/api/apiClient'
import type { SubscriptionStatusResponse } from '../types'

export const subscriptionApi = {
  getStatus: async (): Promise<SubscriptionStatusResponse> => {
    const response = await apiClient.get<SubscriptionStatusResponse>('/subscription/status')
    return response
  }
}
