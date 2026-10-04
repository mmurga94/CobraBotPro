import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/features/auth/AuthContext'
import { useSubscription } from '@/features/subscriptions/SubscriptionContext'
import { expenseCategoriesApi } from '@/features/expenses/api/expenseCategoriesApi'
import { expensesApi } from '@/features/expenses/api/expensesApi'
import { settingsApi } from '@/features/settings/api/settingsApi'
import { ALL_IONICONS } from '@/features/expenses/utils/allIonicons'
import { notifyExpensesChanged } from '@/features/expenses/expensesStore'
import { notifyCategoriesChanged } from '@/features/expenses/categoriesStore'
import { setSuppressPaymentRequired } from '@/lib/apiClient'
import { onboardingStorage } from './onboardingStorage'

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

// Reintenta una operación idempotente hasta que el backend la acepte. Tras la compra hay una
// ventana de consistencia en la que el backend todavía responde 402 a un usuario ya logueado.
async function retryUntilOk(fn: () => Promise<unknown>, attempts = 5, delayMs = 2000): Promise<boolean> {
  for (let i = 0; i < attempts; i++) {
    try {
      await fn()
      return true
    } catch (e) {
      if (i < attempts - 1) await sleep(delayMs)
      else console.warn('[onboarding] backend no listo tras reintentos', e)
    }
  }
  return false
}

// Persiste lo que el usuario hizo en el onboarding (categorías locales + gastos + moneda)
// una vez que ya tiene cuenta y suscripción activa.
// Devuelve `flushing`: true mientras se suben los datos, para que la UI muestre el loader y no
// la app vacía. Si no hay nada pendiente, se libera de inmediato.
// Orden: gate de consistencia (PUT moneda, idempotente) → crear categorías (mapa idLocal→idReal)
// → importar gastos. Los POST (no idempotentes) solo corren cuando el backend ya acepta, para
// no duplicar en reintentos.
export function useFlushOnboardingData(): { flushing: boolean } {
  const { session } = useAuth()
  const { isActive, firstSyncDone } = useSubscription()
  const startedRef = useRef(false)
  const [flushing, setFlushing] = useState(false)

  useEffect(() => {
    if (!session || !firstSyncDone || !isActive) return
    if (startedRef.current) return
    startedRef.current = true
    // Mostramos loader hasta confirmar. Si no hay nada que subir, se libera enseguida.
    setFlushing(true)

    async function flush() {
      if (!(await onboardingStorage.hasPending())) return

      const [cats, expenses, currency] = await Promise.all([
        onboardingStorage.getCategories(),
        onboardingStorage.getExpenses(),
        onboardingStorage.getCurrency(),
      ])

      // No mandar al paywall por los 402 de la ventana de consistencia: el flush los reintenta.
      setSuppressPaymentRequired(true)

      // Gate: esperar a que el backend acepte requests. PUT /usersettings es idempotente, así
      // que sirve de probe + guarda la moneda. Si no hay moneda, probamos con un GET.
      const ready = currency
        ? await retryUntilOk(() => settingsApi.updateSettings({ localCurrency: currency }))
        : await retryUntilOk(() => settingsApi.getSettings())
      if (!ready) return // se reintenta en el próximo arranque (no limpiamos el cache)

      // 1) Crear en backend las categorías creadas localmente → mapa idLocal → idReal
      const idMap = new Map<number, number>()
      for (const cat of cats) {
        const res = await expenseCategoriesApi.createCategory({ name: cat.name, availableIcons: ALL_IONICONS })
        if (res?.categoryId != null) idMap.set(cat.id, res.categoryId)
      }

      // 2) Importar los gastos mapeando a las categorías reales
      if (expenses.length > 0) {
        await expensesApi.bulkCreateExpenses(expenses.map(e => ({
          description: e.description,
          amount: e.amount,
          date: new Date(e.date + 'T00:00:00').toISOString(),
          currency: e.currency,
          categoryId: e.categoryLocalId != null ? idMap.get(e.categoryLocalId) : undefined,
        })))
      }

      await onboardingStorage.clearPending()
      notifyCategoriesChanged()
      notifyExpensesChanged()
      console.log('[onboarding] datos persistidos', { categorias: cats.length, gastos: expenses.length })
    }

    // Si algo falla, NO limpiamos el cache: se reintenta en el próximo arranque. Liberamos el
    // loader igual para no dejar al usuario trabado.
    flush()
      .catch(e => console.warn('[onboarding] flush falló', e))
      .finally(() => {
        startedRef.current = false
        setSuppressPaymentRequired(false)
        setFlushing(false)
      })
  }, [session, isActive, firstSyncDone])

  return { flushing }
}
