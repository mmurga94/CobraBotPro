import { Linking, Share } from 'react-native'
import { LANDING_URL } from '@/constants/legalLinks'
import { EmailForwarding } from '../api/emailForwardingApi'

/** Los pasos para conectar Gmail, con sus capturas (MisGastosDiarios.Landing/conectar-gmail.html). */
const GUIDE_URL = `${LANDING_URL}/conectar-gmail.html`

// Lo que enmarca la dirección en el cuerpo: es texto plano, no se le puede agrandar la letra.
const RULE = '━━━━━━━━━━━━━━━━━━━━'

/**
 * Le manda al usuario, por correo, su dirección de Cerdito y el enlace a la guía web: Gmail se configura en la
 * computadora, y la guía tiene los pasos con imágenes y los correos de los bancos (los mismos para todos), pero no
 * la dirección. La dirección va en el asunto, que Gmail muestra grande al abrir el correo, y sola en el cuerpo. La
 * guía dice que está acá y en la app: si cambia cómo se ve, se cambia allá. Abre su app de correo con el mensaje ya
 * armado; si no tiene ninguna, el menú de compartir. Dice si se abrió la app de correo.
 */
export async function sendSetupSteps({ address }: EmailForwarding, to: string | undefined): Promise<boolean> {
  const subject = `Tu dirección de Cerdito: ${address}`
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
      `mailto:${to ?? ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`)
    return true
  } catch {
    await Share.share({ title: subject, message: body })
    return false
  }
}
