import { Linking, Share } from 'react-native'
import { EmailForwarding } from '../api/emailForwardingApi'

const SUBJECT = 'Cerdito: cómo reenviar los correos de tu banco'

/**
 * Le manda al usuario, por correo, los pasos de "Correos del banco": Gmail se configura en la computadora,
 * y desde ahí es más fácil copiar la dirección y el filtro que desde el celular. Abre su app de correo con
 * el mensaje ya armado; si no tiene ninguna, el menú de compartir.
 */
export async function sendSetupSteps({ address, senderFilter }: EmailForwarding, to: string | undefined): Promise<void> {
  const body = setupStepsText(address, senderFilter)
  try {
    // En un mailto los saltos de línea van como CRLF (RFC 6068).
    await Linking.openURL(
      `mailto:${to ?? ''}?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`)
  } catch {
    await Share.share({ title: SUBJECT, message: body })
  }
}

/** Los pasos de la pantalla (app/email-forwarding.tsx), escritos para seguirlos en la computadora. */
function setupStepsText(address: string, senderFilter: string): string {
  return [
    'Tu dirección de Cerdito:',
    address,
    '',
    '1. Agrega tu dirección',
    'En Gmail, ve a Configuración → Ver toda la configuración → Reenvío y correo POP/IMAP → Agregar una dirección de reenvío y pega tu dirección de Cerdito.',
    '',
    '2. Confírmala con el código',
    'Gmail nos manda un código: te llega como notificación y aparece en Cerdito, en Correos del banco. Escríbelo en Gmail y haz clic en «Verificar». No hace falta reenviar todo tu correo, solo el del banco.',
    '',
    '3. Crea el filtro de tu banco',
    'En la barra de búsqueda de Gmail, haz clic en el ícono de opciones y pega esto en «De»:',
    senderFilter,
    'Haz clic en «Crear filtro», marca «Reenviarlo a», elige tu dirección de Cerdito y haz clic en «Crear filtro».',
    '',
    '4. Listo',
    'Cada consumo nuevo te llega como notificación para revisarlo. Para probar, reenvía a tu dirección cualquier correo de consumo de tu banco.',
    '',
    '¿Usas Outlook u otro correo? Crea una regla que reenvíe los correos de tu banco a tu dirección de Cerdito.',
  ].join('\n')
}
