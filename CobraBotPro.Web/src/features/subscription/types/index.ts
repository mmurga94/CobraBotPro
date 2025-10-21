export interface SubscriptionStatusResponse {
  isActive: boolean
  currentPeriodEnd?: string
  status: 'None' | 'Active' | 'Cancelled' | 'PastDue' | 'Expired'
  canPerformAction: boolean
  remainingWaitSeconds: number
  remainingFreeMessages: number
}

export interface CancelSubscriptionResponse {
  success: boolean
  message: string
}

export interface ResumeSubscriptionResponse {
  success: boolean
  message: string
}
