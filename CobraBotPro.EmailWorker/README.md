# Worker de correo (Cloudflare Email Routing)

Recibe los correos que los usuarios reenvían a su dirección de Cerdito (`token@tudominio.com`) y se los
pasa a la API. Así la app registra los consumos del banco sin pedir acceso a Gmail (el scope
`gmail.readonly` es restringido y Google exige una auditoría anual para usarlo en producción).

```
Banco ──> Gmail del usuario ──(filtro: "Reenviarlo a")──> token@tudominio.com
                                                              │
                              Cloudflare Email Routing (catch-all) ──> este Worker
                                                              │
                         POST /api/webhooks/inbound-email ──> API: confirmación de Gmail o gasto pendiente + push
```

- La API reconoce al usuario por el token de la dirección. Si no es de nadie responde 404 y el Worker
  **rechaza** el correo: el remitente recibe un rebote.
- Si la API falla o no responde, el Worker **lanza un error**: Cloudflare contesta con un error
  temporal y Gmail reintenta la entrega más tarde. La API ignora los reintentos de un correo que ya
  procesó (mismo Message-ID).
- El correo con que Gmail pide confirmar el reenvío también pasa por acá: la API guarda el enlace de
  confirmación, la app lo muestra como un botón y llega una push que abre esa pantalla.

## Puesta en marcha (una sola vez)

### 1. Dominio y Email Routing

1. Compra el dominio en Cloudflare Registrar: el DNS ya queda en Cloudflare.
2. En el dashboard: **tu dominio → Email → Email Routing → Get started / Enable**. Cloudflare agrega
   los registros MX y SPF que necesita.

### 2. Secreto compartido

Genera un valor largo y aleatorio. Va en el Worker y en la API:

```bash
openssl rand -hex 32
```

### 3. Desplegar el Worker

```bash
cd CobraBotPro.EmailWorker
npx wrangler login
npx wrangler deploy
npx wrangler secret put WEBHOOK_SECRET   # pega el secreto del paso 2
```

`API_URL` está en `wrangler.toml`. Cámbialo si la API vive en otra URL.

### 4. Mandar todo el dominio al Worker

**Email Routing → Routing rules → Catch-all address → Edit**: acción **Send to a Worker**, elige
`cerdito-email` y guarda. Verifica que el catch-all quede **habilitado**.

Si quieres direcciones normales en el mismo dominio (p. ej. `hola@tudominio.com` hacia tu correo
personal), créalas como *custom addresses*: tienen prioridad sobre el catch-all.

### 5. Configurar la API

En el entorno de la API (variables de entorno o `appsettings`):

```bash
EmailForwarding__Domain=tudominio.com
EmailForwarding__WebhookSecret=<el secreto del paso 2>
```

La migración `AddEmailForwardingAddresses` se aplica sola al arrancar la API.

### 6. Probar

1. En la app: **Menú → Correos del banco**. Copia tu dirección.
2. Desde cualquier cuenta, reenvía ("Reenviar") un correo de consumo del banco a esa dirección. En
   unos segundos llega la push del consumo y la pantalla muestra "Último correo recibido".
3. Si algo falla: `npx wrangler tail` muestra los correos que pasan por el Worker, y los logs de la
   API dicen si la dirección no existe o qué pasó al procesarlo.

## Qué hace el usuario en Gmail

La app lo explica paso a paso. En resumen, desde Gmail en una computadora:

1. **Configuración → Reenvío y correo POP/IMAP → Agregar una dirección de reenvío** y pega su dirección.
   Le llega una push: en la app toca **Confirmar el reenvío** y, en la página de Google, **Confirmar**.
   El reenvío de todo el correo se deja inhabilitado.
2. **Crear un filtro** con los remitentes de los bancos (la app da el texto para el campo "De") y la
   acción **Reenviarlo a** su dirección.

Los reenvíos manuales también funcionan: la API saca el remitente original del bloque "De: / Asunto:"
que agregan Gmail, Outlook y Apple Mail.

## Desarrollo

```bash
npm test   # node --test, sin dependencias
```

Costos: Email Routing es gratis y el Worker entra en el plan gratuito de Workers.
