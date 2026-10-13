import AsyncStorage from '@react-native-async-storage/async-storage'
import { settingsApi } from '@/features/settings/api/settingsApi'
import { onClearPersistedCaches } from '@/lib/persistedCache'
import { supabase } from '@/lib/supabase'

/**
 * Permiso para que los datos del usuario vayan a la IA (OpenAI): Apple exige pedirlo antes de compartirlos (regla
 * 5.1.2(i)). Con cuenta lo guarda el backend, que también lo usa para decidir si un correo del banco que no
 * reconoce puede ir a la IA. Sin conexión (o sin cuenta, en el onboarding de versiones anteriores) queda en el
 * teléfono y se sube después.
 */

// Aceptó sin conexión (o sin cuenta, en versiones anteriores): falta subirlo.
const PENDING_KEY = 'ai-consent:pending'

// Lo que dice el backend. null: todavía no se consultó.
let consent: boolean | null = null

onClearPersistedCaches(() => {
  consent = null
  AsyncStorage.removeItem(PENDING_KEY).catch(() => {})
})

async function isSignedIn(): Promise<boolean> {
  const { data: { session } } = await supabase.auth.getSession()
  return !!session
}

async function uploadPending(): Promise<void> {
  if (!(await isSignedIn())) return
  try {
    await settingsApi.setAiConsent(true)
    consent = true
    await AsyncStorage.removeItem(PENDING_KEY)
  } catch {
    // Se reintenta la próxima vez que se consulte.
  }
}

/** Si ya aceptó. Se llama también al entrar, para subir el permiso que quedó pendiente. */
export async function hasAiConsent(): Promise<boolean> {
  if ((await AsyncStorage.getItem(PENDING_KEY)) === '1') {
    void uploadPending()
    return true
  }
  if (consent !== null) return consent
  if (!(await isSignedIn())) return false
  try {
    consent = !!(await settingsApi.getSettings()).aiConsentAt
    return consent
  } catch {
    // Sin conexión no se sabe: se vuelve a preguntar, y la llamada a la IA fallaría igual.
    return false
  }
}

export async function giveAiConsent(): Promise<void> {
  await AsyncStorage.setItem(PENDING_KEY, '1')
  await uploadPending()
}

/** Falla sin conexión: quien lo llama avisa y deja el permiso como estaba. */
export async function revokeAiConsent(): Promise<void> {
  await settingsApi.setAiConsent(false)
  consent = false
  await AsyncStorage.removeItem(PENDING_KEY)
}
