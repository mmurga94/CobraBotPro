/**
 * Email Worker de Cloudflare Email Routing. Recibe lo que llega a cualquier dirección del dominio (regla
 * catch-all) y se lo pasa tal cual a la API, que reconoce al usuario por la dirección (token@dominio).
 *
 * - Dirección que no es de nadie (404): se rechaza y el remitente recibe un rebote.
 * - Cualquier otro error: se lanza. Cloudflare responde con un error temporal y el servidor que reenvía
 *   (Gmail) reintenta más tarde, así que un correo nunca se acepta para después perderse.
 */
export default {
  async email(message, env) {
    const response = await fetch(env.API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'message/rfc822',
        'X-Webhook-Secret': env.WEBHOOK_SECRET,
        // El destinatario del sobre: con el filtro de Gmail, el To del correo sigue siendo el usuario.
        'X-Envelope-To': message.to,
      },
      body: await new Response(message.raw).arrayBuffer(),
    })

    if (response.status === 404) {
      message.setReject('Unknown address')
      return
    }

    if (!response.ok) {
      throw new Error(`La API respondió ${response.status} para ${message.to}`)
    }
  },
}
