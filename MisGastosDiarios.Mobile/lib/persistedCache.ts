import { useEffect, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'

// Datos del servidor compartidos por todas las pantallas y persistidos en el dispositivo: se
// muestran al instante (también al abrir la app en frío) y cada montaje revalida contra el backend
// en segundo plano. Lo usan las categorías y las plantillas, que aparecen apenas se abre el alta.

type PersistedCache<T> = {
  /** Datos actuales; se actualiza cuando llega la revalidación. */
  useData: () => T
  /** Revalida contra el backend; si ya hay un fetch en curso, se reutiliza. */
  refetch: () => void
  /** Tras una mutación: un fetch en curso puede traer datos de antes del cambio, así que se encola otro. */
  refetchAfterChange: () => void
}

const clearers: (() => void)[] = []

/** Al cerrar sesión: los datos cacheados son de ese usuario. */
export function clearPersistedCaches() {
  clearers.forEach(clear => clear())
}

/** Otros datos del usuario guardados en el teléfono (p. ej. la conversación del analista) que también se borran. */
export function onClearPersistedCaches(clear: () => void) {
  clearers.push(clear)
}

export function createPersistedCache<T>(storageKey: string, fetcher: () => Promise<T>, initial: T): PersistedCache<T> {
  let cached: T | null = null
  const subscribers = new Set<(data: T) => void>()

  function publish(data: T) {
    cached = data
    subscribers.forEach(subscriber => subscriber(data))
  }

  let hydration: Promise<void> | null = null
  function hydrateFromStorage() {
    hydration ??= AsyncStorage.getItem(storageKey)
      .then(raw => {
        // Si el fetch ya respondió, lo guardado es más viejo: no pisarlo.
        if (raw && cached === null) publish(JSON.parse(raw))
      })
      .catch(() => {})
  }

  let inFlight = false
  let refetchQueued = false

  function refetch() {
    if (inFlight) return
    inFlight = true
    fetcher()
      .then(data => {
        publish(data)
        AsyncStorage.setItem(storageKey, JSON.stringify(data)).catch(() => {})
      })
      .catch(() => {})
      .finally(() => {
        inFlight = false
        if (refetchQueued) {
          refetchQueued = false
          refetch()
        }
      })
  }

  function refetchAfterChange() {
    if (inFlight) refetchQueued = true
    else refetch()
  }

  onClearPersistedCaches(() => {
    cached = null
    AsyncStorage.removeItem(storageKey).catch(() => {})
  })

  function useData() {
    const [data, setData] = useState<T>(cached ?? initial)

    useEffect(() => {
      subscribers.add(setData)
      // Por si la caché se llenó entre el render y este efecto.
      if (cached) setData(cached)
      hydrateFromStorage()
      refetch()
      return () => {
        subscribers.delete(setData)
      }
    }, [])

    return data
  }

  return { useData, refetch, refetchAfterChange }
}
