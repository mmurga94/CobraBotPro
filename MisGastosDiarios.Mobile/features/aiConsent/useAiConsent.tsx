import { useRef, useState } from 'react'
import { Keyboard } from 'react-native'
import { AiConsentSheet } from './AiConsentSheet'
import { giveAiConsent, hasAiConsent } from './aiConsent'

/**
 * Pide el permiso de la IA antes de mandarle datos: `ensure()` resuelve true si ya lo había dado o lo acaba de
 * dar. Cada pantalla pone su propia hoja (`sheet`) para que se vea también dentro de un modal: en iOS, un Modal
 * que no es hijo del que está abierto no siempre aparece encima.
 */
export function useAiConsent() {
  const [visible, setVisible] = useState(false)
  const resolveRef = useRef<((accepted: boolean) => void) | null>(null)

  async function ensure(): Promise<boolean> {
    if (await hasAiConsent()) return true
    Keyboard.dismiss()
    return new Promise(resolve => {
      resolveRef.current = resolve
      setVisible(true)
    })
  }

  async function answer(accepted: boolean) {
    setVisible(false)
    if (accepted) await giveAiConsent()
    resolveRef.current?.(accepted)
    resolveRef.current = null
  }

  return {
    ensure,
    sheet: <AiConsentSheet visible={visible} onAccept={() => void answer(true)} onDecline={() => void answer(false)} />,
  }
}
