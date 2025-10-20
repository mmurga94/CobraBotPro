import { apiClient } from '../../../shared/api/apiClient'
import type { SubscriptionStatusResponse, CancelSubscriptionResponse, ResumeSubscriptionResponse } from '../types'

export const subscriptionApi = {
  getStatus: async (): Promise<SubscriptionStatusResponse> => {
    const response = await apiClient.get<SubscriptionStatusResponse>('/subscription/status')
    return response
  },

  cancel: async (): Promise<CancelSubscriptionResponse> => {
    const response = await apiClient.post<CancelSubscriptionResponse>('/subscription/cancel')
    return response
  },

  resume: async (): Promise<ResumeSubscriptionResponse> => {
    const response = await apiClient.post<ResumeSubscriptionResponse>('/subscription/resume')
    return response
  }
}
