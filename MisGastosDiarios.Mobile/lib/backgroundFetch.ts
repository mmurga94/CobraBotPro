type Options = {
  method?: string
  headers?: HeadersInit
  body?: BodyInit | null
  /** Lo corta la capa nativa. Sin definir, espera sin límite, como `fetch`. */
  timeoutMs?: number
}

/**
 * `fetch` para texto y JSON que también termina con la app en segundo plano o cerrada.
 *
 * El `fetch` de React Native entrega la respuesta dentro de un `setTimeout`, y Android pausa los timers cuando la app
 * no está al frente: la respuesta llega al teléfono, pero la promesa queda esperando hasta que se abra la app. Con la
 * sesión vencida (dura una hora), "Guardar" en una notificación se quedaba esperando el token nuevo y nunca se enviaba.
 * Los eventos de XMLHttpRequest no usan timers.
 */
export function backgroundFetch(url: string, options: Options = {}): Promise<Response> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open(options.method ?? 'GET', url)
    new Headers(options.headers).forEach((value, name) => xhr.setRequestHeader(name, value))
    xhr.timeout = options.timeoutMs ?? 0
    xhr.onload = () => resolve(new Response(xhr.responseText || null, {
      status: xhr.status,
      headers: parseHeaders(xhr.getAllResponseHeaders()),
    }))
    xhr.onerror = () => reject(new TypeError('Network request failed'))
    xhr.ontimeout = () => reject(new TypeError('Network request timed out'))
    xhr.onabort = () => reject(new TypeError('Network request aborted'))
    xhr.send(options.body as XMLHttpRequestBodyInit | null | undefined)
  })
}

function parseHeaders(raw: string | null): Headers {
  const headers = new Headers()
  for (const line of (raw ?? '').split(/\r?\n/)) {
    const separator = line.indexOf(':')
    if (separator > 0) headers.append(line.slice(0, separator).trim(), line.slice(separator + 1).trim())
  }
  return headers
}
