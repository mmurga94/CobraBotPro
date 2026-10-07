import { test } from 'node:test'
import assert from 'node:assert/strict'
import worker from './index.js'

const env = { API_URL: 'https://api.ejemplo.com/api/webhooks/inbound-email', WEBHOOK_SECRET: 'secreto' }

function emailTo(to, raw = 'From: Yape <notificaciones@yape.pe>\r\n\r\nYapeaste S/ 20.00') {
  return {
    to,
    raw: new Response(raw).body,
    rejectedWith: null,
    setReject(reason) {
      this.rejectedWith = reason
    },
  }
}

test('pasa el correo crudo a la API con el destinatario y el secreto', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 200 }))
  const message = emailTo('k7f3q9x2m4p8@gastos.ejemplo.com')

  await worker.email(message, env)

  const [url, init] = fetch.mock.calls[0].arguments
  assert.equal(url, env.API_URL)
  assert.equal(init.headers['X-Webhook-Secret'], 'secreto')
  assert.equal(init.headers['X-Envelope-To'], 'k7f3q9x2m4p8@gastos.ejemplo.com')
  assert.equal(new TextDecoder().decode(init.body), 'From: Yape <notificaciones@yape.pe>\r\n\r\nYapeaste S/ 20.00')
  assert.equal(message.rejectedWith, null)
})

test('rechaza las direcciones que no son de nadie', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 404 }))
  const message = emailTo('inventada@gastos.ejemplo.com')

  await worker.email(message, env)

  assert.equal(message.rejectedWith, 'Unknown address')
})

test('si la API falla, lanza para que el remitente reintente', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 500 }))
  const message = emailTo('k7f3q9x2m4p8@gastos.ejemplo.com')

  await assert.rejects(worker.email(message, env))
  assert.equal(message.rejectedWith, null)
})
