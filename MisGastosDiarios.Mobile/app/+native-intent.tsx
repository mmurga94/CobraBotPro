import { OUTLOOK_REDIRECT_URL } from '@/features/outlook/api/outlookApi'

/**
 * El regreso del permiso de Outlook (`misgastosdiariosmobile://outlook-connected?ok=…`) no es una pantalla: lo
 * atiende `WebBrowser.openAuthSessionAsync`. En Android además llega a la app como deep link, y sin esto el
 * router lo abriría y mostraría "This screen doesn't exist".
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }): string {
  if (!path.startsWith(OUTLOOK_REDIRECT_URL)) return path

  // Con la app abierta, un path vacío hace que el router lo ignore. Si Android cerró la app mientras el
  // usuario daba el permiso, el regreso la abre: se vuelve a la pantalla desde donde estaba conectando.
  return initial ? '/email-forwarding' : ''
}
