import { Linking, Share } from 'react-native'
import { LANDING_URL } from '@/constants/legalLinks'
import { EmailForwarding } from '../api/emailForwardingApi'

const SUBJECT = 'Cerdito: cómo conectar tu Gmail'

/** Los pasos de la pantalla con sus capturas (MisGastosDiarios.Landing/conectar-gmail.html). */
const GUIDE_URL = `${LANDING_URL}/conectar-gmail.html`

/**
 * Le manda al usuario, por correo, lo que necesita para conectar Gmail: Gmail se configura en la computadora,
 * y desde ahí es más fácil copiar la dirección y el filtro que desde el celular. El correo trae solo eso y el
 * enlace a la guía web, que tiene los pasos con imágenes y nombra los títulos de acá ("TU DIRECCIÓN DE
 * CERDITO", "LOS CORREOS DE LOS BANCOS"): si cambian, se cambian allá. Abre su app de correo con el mensaje ya
 * armado; si no tiene ninguna, el menú de compartir. Dice si se abrió la app de correo.
 */
export async function sendSetupSteps({ address, senderFilter }: EmailForwarding, to: string | undefined): Promise<boolean> {
  const body = [
    'Sigue los pasos, con imágenes, aquí:',
    GUIDE_URL,
    '',
    'En los pasos vas a copiar y pegar en Gmail estas 2 cosas:',
    '',
    'TU DIRECCIÓN DE CERDITO',
    'La pegas en el paso 1.',
    address,
    '',
    'LOS CORREOS DE LOS BANCOS',
    'Los pegas en el paso 3, en «De». Copia toda la línea junta, del primero al último, tal como está:',
    senderFilter,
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
