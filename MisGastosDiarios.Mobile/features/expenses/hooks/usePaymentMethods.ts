import { createPersistedCache } from '@/lib/persistedCache'
import { paymentMethodsApi } from '../api/paymentMethodsApi'
import { PaymentMethod } from '../types'

// Caché compartida y persistida, como las categorías: el mazo de cards (también al abrirlo desde
// una push con la app cerrada) y el alta muestran los medios de pago al instante.
const paymentMethodsCache = createPersistedCache<PaymentMethod[]>(
  'cache:payment-methods',
  paymentMethodsApi.getPaymentMethods,
  [],
)

/** Tras crear, editar o borrar un medio de pago: refresca a todos los que lo muestran. */
export const refetchPaymentMethods = paymentMethodsCache.refetchAfterChange

export function usePaymentMethods() {
  return paymentMethodsCache.useData()
}
