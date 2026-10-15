import { Linking, Share } from 'react-native'
import { LANDING_URL } from '@/constants/legalLinks'
import { EmailForwarding, emailForwardingApi } from '../api/emailForwardingApi'

const SUBJECT = 'Cerdito: cómo conectar tu Gmail'

/** Los pasos para conectar Gmail, con sus capturas (MisGastosDiarios.Landing/conectar-gmail.html). */
const GUIDE_URL = `${LANDING_URL}/conectar-gmail.html`

// Lo que enmarca la dirección en el cuerpo: es texto plano, no se le puede agrandar la letra.
const RULE = '━━━━━━━━━━━━━━━━━━━━'

/**
 * Cómo le llegaron los pasos: 'sent' si los mandó Cerdito (Resend) a su correo del login; 'composed' si se abrió su
 * app de correo con el mensaje armado (falta que toque «Enviar»); 'shared' si se abrió el menú de compartir.
 */
export type SetupStepsDelivery = 'sent' | 'composed' | 'shared'

/**
 * Le manda al usuario, por correo, su dirección de Cerdito y el enlace a la guía web: Gmail se configura en la
 * computadora, y la guía tiene los pasos con imágenes y los correos de los bancos (los mismos para todos), pero no
 * la dirección. Lo manda el backend (SetupStepsEmail: la dirección sola y en grande). Si no puede (sin red, sin
 * correo en la cuenta, Resend caído), se arma el mismo correo, en texto plano, en su app de correo; si no tiene
 * ninguna, el menú de compartir. La guía dice que la dirección está en este correo y en la app: si cambia cómo se
 * ve, se cambia allá.
 */
export async function sendSetupSteps({ address }: EmailForwarding, to: string | undefined): Promise<SetupStepsDelivery> {
  try {
    await emailForwardingApi.sendSetupSteps()
    return 'sent'
  } catch {
    // Sigue con la app de correo.
  }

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
    return 'composed'
  } catch {
    await Share.share({ title: SUBJECT, message: body })
    return 'shared'
  }
}
