import type { ReactNode } from 'react'
import { useSubscriptionStatus } from '../hooks/useSubscriptionStatus'

interface SubscriptionProviderProps {
  children: ReactNode
}

export const SubscriptionProvider = ({ children }: SubscriptionProviderProps) => {
  // Initialize subscription status on mount
  useSubscriptionStatus()

  return <>{children}</>
}
