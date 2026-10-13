import { useEffect, useState } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Ionicons } from '@expo/vector-icons'
import { outlookApi } from '@/features/outlook/api/outlookApi'
import { emailForwardingApi } from '../api/emailForwardingApi'

// Pista chica en "Agregar gasto" (el "+"): sincronizando el correo, los consumos de la tarjeta se anotan solos. Solo
// mientras no tenga Outlook conectado ni le llegue nada por el reenvío de Gmail, y hasta que la cierre.

const DISMISSED_KEY = 'emailSyncHint:dismissed'

// Conectado no cambia en la sesión: una vez visto, no se vuelve a preguntar cada vez que se abre el "+".
let connectedCache = false

interface Props {
  /** "Agregar gasto" está abierto: recién ahí se consulta. */
  active: boolean
  onOpen: () => void
}

export function EmailSyncHint({ active, onOpen }: Props) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (!active || connectedCache) return
    let cancelled = false
    void (async () => {
      try {
        if ((await AsyncStorage.getItem(DISMISSED_KEY)) === '1') return
        const [outlook, forwarding] = await Promise.all([outlookApi.getStatus(), emailForwardingApi.get()])
        connectedCache = (outlook.connected && !outlook.needsReconnect) || !!forwarding.lastEmailReceivedAt
        if (!cancelled) setShow(!connectedCache)
      } catch {
        // Sin red: no se muestra. Es solo una sugerencia.
      }
    })()
    return () => { cancelled = true }
  }, [active])

  if (!show) return null

  function dismiss() {
    setShow(false)
    AsyncStorage.setItem(DISMISSED_KEY, '1').catch(() => {})
  }

  return (
    <View style={styles.hint}>
      <TouchableOpacity style={styles.body} onPress={onOpen} activeOpacity={0.7}>
        <Ionicons name="mail-outline" size={18} color="#4ade80" />
        <Text style={styles.text}>
          ¿Pagas con tarjeta? <Text style={styles.link}>Sincroniza tu correo</Text> y tus consumos se anotan solos.
        </Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={dismiss} hitSlop={10} accessibilityLabel="No mostrar más">
        <Ionicons name="close" size={16} color="#6b7280" />
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#16a34a55',
    backgroundColor: '#16a34a14',
  },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  text: { flex: 1, color: '#d1d5db', fontSize: 13, lineHeight: 18 },
  link: { color: '#4ade80', fontWeight: '700' },
})
