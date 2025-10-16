import { atom } from 'jotai'
import type { SubscriptionStatusResponse } from '../types'

export const subscriptionStatusAtom = atom<SubscriptionStatusResponse | null>(null)

export const isPremiumAtom = atom((get) => {
  const status = get(subscriptionStatusAtom)
  return status?.isActive ?? false
})

export const isLoadingSubscriptionAtom = atom(false)
