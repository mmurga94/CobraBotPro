import { Linking, Share } from 'react-native'
import { LANDING_URL } from '@/constants/legalLinks'
import { EmailForwarding } from '../api/emailForwardingApi'

const SUBJECT = 'Cerdito: cómo conectar tu Gmail'

/** Los pasos para conectar Gmail, con sus capturas (MisGastosDiarios.Landing/conectar-gmail.html). */
const GUIDE_URL = `${LANDING_URL}/conectar-gmail.html`

/**
 * Le manda al usuario, por correo, el enlace a la guía web: Gmail se configura en la computadora, y ahí están los
 * pasos con imágenes, su dirección de Cerdito y los correos de los bancos, cada uno con su botón «Copiar». La
 * dirección va después del # del enlace, que el navegador no le manda al servidor de la guía; con @ como %40, para
 * que la app de correo no la tome por una dirección y corte el enlace. Abre su app de correo con el mensaje ya
 * armado; si no tiene ninguna, el menú de compartir. Dice si se abrió la app de correo.
 */
export async function sendSetupSteps({ address }: EmailForwarding, to: string | undefined): Promise<boolean> {
  const body = [
    'Abre este enlace en la computadora y sigue los pasos para conectar tu Gmail con Cerdito:',
    `${GUIDE_URL}#${encodeURIComponent(address)}`,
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
