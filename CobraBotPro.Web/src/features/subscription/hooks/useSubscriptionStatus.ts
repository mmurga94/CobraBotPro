import { useEffect } from 'react'
import { useSetAtom } from 'jotai'
import { subscriptionApi } from '../api/subscriptionApi'
import { subscriptionStatusAtom, isLoadingSubscriptionAtom } from '../atoms/subscriptionAtom'

export function useSubscriptionStatus() {
  const setSubscriptionStatus = useSetAtom(subscriptionStatusAtom)
  const setIsLoading = useSetAtom(isLoadingSubscriptionAtom)

  useEffect(() => {
    const fetchSubscriptionStatus = async () => {
      try {
        setIsLoading(true)
        const status = await subscriptionApi.getStatus()
        setSubscriptionStatus(status)
      } catch (error) {
        console.error('Error fetching subscription status:', error)
        // Set default non-premium state on error
        setSubscriptionStatus({
          isActive: false,
          status: 'Expired',
          canPerformAction: false,
          remainingWaitSeconds: 0,
          remainingFreeMessages: 0
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchSubscriptionStatus()
  }, [setSubscriptionStatus, setIsLoading])
}
