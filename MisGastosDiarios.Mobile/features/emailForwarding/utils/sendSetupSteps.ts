import { Linking, Share } from 'react-native'
import { LANDING_URL } from '@/constants/legalLinks'
import { EmailForwarding } from '../api/emailForwardingApi'

const SUBJECT = 'Cerdito: cómo conectar tu Gmail'

/** Los pasos para conectar Gmail, con sus capturas (MisGastosDiarios.Landing/conectar-gmail.html). */
const GUIDE_URL = `${LANDING_URL}/conectar-gmail.html`

// Lo que enmarca la dirección en el cuerpo: es texto plano, no se le puede agrandar la letra.
const RULE = '━━━━━━━━━━━━━━━━━━━━'

/**
 * Le manda al usuario, por correo, su dirección de Cerdito y el enlace a la guía web: Gmail se configura en la
 * computadora, y la guía tiene los pasos con imágenes y los correos de los bancos (los mismos para todos), pero no
 * la dirección. La dirección va sola y enmarcada en el cuerpo. La guía dice que está acá y en la app: si cambia cómo se ve, se cambia allá. Abre su app de correo con el mensaje ya
 * armado; si no tiene ninguna, el menú de compartir. Dice si se abrió la app de correo.
 */
export async function sendSetupSteps({ address }: EmailForwarding, to: string | undefined): Promise<boolean> {
  const body = [
    'Conecta tu Gmail con Cerdito desde la computadora.',
    '',
    RULE,
    'TU DIRECCIÓN DE CERDITO',
    '',
    address,
    RULE,
    '',
    'La pegas en Gmail en el paso 1. Sigue los pasos, con imágenes, aquí:',
    GUIDE_URL,
  ].join('\n')
  try {
    // En un mailto los saltos de línea van como CRLF (RFC 6068).
    await Linking.openURL(
      `mailto:${to ?? ''}?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`)
    return true
  } catch {
    await Share.share({ title: SUBJECT, message: body })
    return false
  }
}
