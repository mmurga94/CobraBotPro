export interface SubscriptionStatusResponse {
  isActive: boolean
  currentPeriodEnd?: string
  status: 'Active' | 'Cancelled' | 'PastDue' | 'Expired'
}
