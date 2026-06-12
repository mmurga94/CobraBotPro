import AsyncStorage from '@react-native-async-storage/async-storage'
import { apiClient } from '@/lib/apiClient'

// A/B test del onboarding: ¿la demo real (subir foto + IA) ayuda o estorba a la conversión?
//   variante 'a' = CON demo real (flujo actual)
//   variante 'b' = SIN demo real (tras la demo guiada va directo al 'done' con los gastos guiados)
//
// La variante se asigna una sola vez (random 50/50) al entrar al funnel y se persiste en
// AsyncStorage. La medición es un par de contadores en el backend (viewed/converted); la
// idempotencia (no contar dos veces) la garantiza el cliente con los flags *_reported de acá.

export type AbVariant = 'a' | 'b'

// Interruptor para apagar el experimento sin re-release de lógica. Si está apagado, no se
// asigna variante ni se reportan eventos, y el onboarding cae en la variante por defecto.
export const EXPERIMENT_ENABLED = true

// Variante por defecto cuando el experimento está apagado o aún no se asignó: 'a' = comportamiento
// actual (con demo real).
export const DEFAULT_VARIANT: AbVariant = 'a'

const KEYS = {
  variant: 'ab:onboarding:variant',
  viewedReported: 'ab:onboarding:viewedReported',
  convertedReported: 'ab:onboarding:convertedReported',
}

// Asigna la variante (random 50/50) una sola vez y la persiste. Solo toca AsyncStorage local
// (rápido, sin red): sirve para setear la variante en la UI sin esperar el reporte de red.
//
// Single-flight: cacheamos la promesa en `variantPromise` y la reusamos. `handleStart` llama a
// ensureVariant directamente Y vía reportViewed casi en paralelo; sin esto, ambas leerían el
// storage vacío y harían dos `Math.random()` distintos → la variante de la UI no coincidiría con
// la guardada/reportada. La asignación del promise es síncrona (antes de cualquier await), por
// eso las llamadas concurrentes comparten una sola asignación.
let variantPromise: Promise<AbVariant> | null = null

export function ensureVariant(): Promise<AbVariant> {
  variantPromise ??= assignVariant()
  return variantPromise
}

async function assignVariant(): Promise<AbVariant> {
  if (!EXPERIMENT_ENABLED) return DEFAULT_VARIANT
  const existing = (await AsyncStorage.getItem(KEYS.variant)) as AbVariant | null
  if (existing === 'a' || existing === 'b') return existing
  const assigned: AbVariant = Math.random() < 0.5 ? 'a' : 'b'
  await AsyncStorage.setItem(KEYS.variant, assigned)
  return assigned
}

export async function getVariant(): Promise<AbVariant | null> {
  const v = (await AsyncStorage.getItem(KEYS.variant)) as AbVariant | null
  return v === 'a' || v === 'b' ? v : null
}

// Reporta el "viewed" una sola vez. Best-effort: si el backend falla, no bloquea el onboarding.
//
// Single-flight: la promesa se cachea en `viewedPromise` y se reusa, así llamadas
// concurrentes/repetidas (p. ej. doble tap en "Empezar" mientras la red está en vuelo) hacen
// UN SOLO POST por arranque. La asignación de `viewedPromise` es síncrona al entrar, antes de
// cualquier `await`, por eso no hay carrera. El flag persistido da idempotencia entre arranques.
let viewedPromise: Promise<AbVariant> | null = null

export function reportViewed(): Promise<AbVariant> {
  viewedPromise ??= runReportViewed()
  return viewedPromise
}

async function runReportViewed(): Promise<AbVariant> {
  if (!EXPERIMENT_ENABLED) return DEFAULT_VARIANT

  const variant = await ensureVariant()

  if ((await AsyncStorage.getItem(KEYS.viewedReported)) !== '1') {
    try {
      await apiClient.postPublic('/experiments/onboarding/viewed', { variant })
      await AsyncStorage.setItem(KEYS.viewedReported, '1')
    } catch {
      // Falló la red: liberamos el single-flight para permitir reintento en este arranque
      // (el flag persistido no se marcó, así que tampoco se duplica entre arranques).
      viewedPromise = null
    }
  }

  return variant
}

// Reporta la conversión (compra) una sola vez. Solo cuenta si el usuario participó del
// experimento (tiene variante asignada). Single-flight + flag persistido, igual que viewed.
let convertedPromise: Promise<void> | null = null

export function reportConverted(): Promise<void> {
  convertedPromise ??= runReportConverted()
  return convertedPromise
}

async function runReportConverted(): Promise<void> {
  if (!EXPERIMENT_ENABLED) return

  const variant = await getVariant()
  if (!variant) return // no participó del experimento: no se cuenta

  if ((await AsyncStorage.getItem(KEYS.convertedReported)) === '1') return

  try {
    await apiClient.postPublic('/experiments/onboarding/converted', { variant })
    await AsyncStorage.setItem(KEYS.convertedReported, '1')
  } catch {
    convertedPromise = null
  }
}
