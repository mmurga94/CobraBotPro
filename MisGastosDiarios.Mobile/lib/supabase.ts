import 'react-native-url-polyfill/auto'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'
import { backgroundFetch } from './backgroundFetch'

export const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
  {
    auth: {
      storage: AsyncStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
    global: {
      // Para renovar la sesión también en segundo plano (los botones de las notificaciones). Con límite: todas las
      // llamadas a la API esperan la sesión. De Supabase solo se usa la autenticación, que manda JSON a una URL.
      fetch: (url, init) => backgroundFetch(String(url), {
        method: init?.method,
        headers: init?.headers,
        body: init?.body,
        timeoutMs: 30_000,
      }),
    },
  }
)
