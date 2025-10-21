import { atom } from 'jotai'
import type { SubscriptionStatusResponse } from '../types'

export const subscriptionStatusAtom = atom<SubscriptionStatusResponse | null>(null)

export const isPremiumAtom = atom((get) => {
  const status = get(subscriptionStatusAtom)
  return status?.isActive ?? false
})

export const canUseVoiceAtom = atom((get) => {
  const status = get(subscriptionStatusAtom)
  // Puede usar voz si tiene premium O si tiene mensajes gratis disponibles
  return status?.isActive || (status?.remainingFreeMessages ?? 0) > 0
})

export const isLoadingSubscriptionAtom = atom(false)
