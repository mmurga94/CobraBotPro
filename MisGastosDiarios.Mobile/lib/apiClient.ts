import { backgroundFetch } from './backgroundFetch';
import { supabase } from './supabase';

const BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? ''

// El backend responde 402 a usuarios autenticados sin suscripción activa. Quien quiera
// reaccionar (p. ej. marcar la suscripción inactiva y redirigir al paywall) registra acá.
let onPaymentRequired: (() => void) | null = null
export function setPaymentRequiredHandler(fn: (() => void) | null) { onPaymentRequired = fn }

// Durante el flush del onboarding hay una ventana de consistencia post-compra en la que el
// backend aún responde 402 aunque la suscripción ya esté activa. Mientras esté suprimido, un
// 402 no dispara la redirección al paywall (el flush lo maneja con reintentos).
let suppressPaymentRequired = false
export function setSuppressPaymentRequired(v: boolean) { suppressPaymentRequired = v }

async function ensureOk(res: Response) {
  if (res.ok) return
  if (res.status === 402 && !suppressPaymentRequired) onPaymentRequired?.()
  let message = `HTTP ${res.status}`
  try {
    const body = await res.json()
    if (body?.error) message = body.error
    else if (body?.message) message = body.message
  } catch {
    // respuesta sin cuerpo JSON
  }
  throw new Error(message)
}

async function get<T>(path: string): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession()
  const token = session?.access_token ?? ''
  console.log(`${BASE_URL}${path}`);
  const res = await backgroundFetch(`${BASE_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  await ensureOk(res)
  return res.json()
}

async function post<T>(path: string, body: unknown, timeoutMs?: number): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession()
  return sendPost(path, body, { Authorization: `Bearer ${session?.access_token ?? ''}` }, timeoutMs)
}

/** Para los endpoints que no usan la sesión (reciben un token propio en el body): ni la espera ni la renueva. */
async function postWithoutSession<T>(path: string, body: unknown, timeoutMs?: number): Promise<T> {
  return sendPost(path, body, {}, timeoutMs)
}

async function sendPost<T>(path: string, body: unknown, auth: Record<string, string>, timeoutMs?: number): Promise<T> {
  const res = await backgroundFetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    timeoutMs,
  })
  await ensureOk(res)
  const contentType = res.headers.get('content-type')
  if (contentType?.includes('application/json')) return res.json()
  return undefined as T
}

async function postForm<T>(path: string, formData: FormData): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession()
  const token = session?.access_token ?? ''
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  })
  await ensureOk(res)
  const contentType = res.headers.get('content-type')
  if (contentType?.includes('application/json')) return res.json()
  return undefined as T
}

async function put<T>(path: string, body: unknown): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession()
  const token = session?.access_token ?? ''
  const res = await backgroundFetch(`${BASE_URL}${path}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  await ensureOk(res)
  const contentType = res.headers.get('content-type')
  if (contentType?.includes('application/json')) return res.json()
  return undefined as T
}

async function del<T>(path: string): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession()
  const token = session?.access_token ?? ''
  const res = await backgroundFetch(`${BASE_URL}${path}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  await ensureOk(res)
  const contentType = res.headers.get('content-type')
  if (contentType?.includes('application/json')) return res.json()
  return undefined as T
}

export const apiClient = { get, post, postWithoutSession, postForm, put, delete: del }
