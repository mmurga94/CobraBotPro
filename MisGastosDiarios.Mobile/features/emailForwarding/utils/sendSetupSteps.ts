import { Linking, Share } from 'react-native'
import { EmailForwarding } from '../api/emailForwardingApi'

const SUBJECT = 'Cerdito: cómo reenviar los correos de tu banco'

/**
 * Le manda al usuario, por correo, los pasos de "Correos del banco": Gmail se configura en la computadora,
 * y desde ahí es más fácil copiar la dirección y el filtro que desde el celular. Abre su app de correo con
 * el mensaje ya armado; si no tiene ninguna, el menú de compartir. Dice si se abrió la app de correo.
 */
export async function sendSetupSteps({ address, senderFilter }: EmailForwarding, to: string | undefined): Promise<boolean> {
  const body = setupStepsText(address, senderFilter)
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

/** Los pasos de la pantalla (app/email-forwarding.tsx), escritos para seguirlos en la computadora. */
function setupStepsText(address: string, senderFilter: string): string {
  return [
    'Tu dirección de Cerdito:',
    address,
    '',
    '1. Agrega tu dirección',
    'En Gmail, haz clic en ⚙ → «Ver toda la configuración» → «Reenvío y correo POP/IMAP» → «Agregar una dirección de reenvío». Pega tu dirección de Cerdito y acepta los avisos de Gmail.',
    '',
    '2. Confirma el reenvío',
    'Te llega una notificación de Cerdito en el celular: tócala, toca «Confirmar el reenvío» y, en la página de Google, toca «Confirmar». Después recarga Gmail; no hace falta activar ahí el reenvío.',
    '',
    '3. Crea el filtro de tu banco',
    'Haz clic en el ícono de opciones de la barra de búsqueda de Gmail (a la derecha) y pega esto en «De»:',
    senderFilter,
    'Haz clic en «Crear filtro», marca «Reenviar a», elige tu dirección de Cerdito y haz clic en «Crear filtro».',
    '',
    '4. Listo',
    'Cada consumo nuevo te llega como notificación para revisarlo. Para probar, reenvía a tu dirección de Cerdito un correo de consumo de tu banco.',
    '',
    '¿Usas Outlook o Hotmail? No hace falta reenviar: conéctalo desde la app, en «Sincronizar correo».',
    '¿Otro correo? Crea una regla que reenvíe los correos de tu banco a tu dirección de Cerdito.',
  ].join('\n')
}
