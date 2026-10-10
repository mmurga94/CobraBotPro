/** "hoy 14:05", "ayer 09:10" o "15 ago 12:10". */
export function formatWhen(iso: string): string {
  const date = new Date(iso)
  const time = date.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)

  if (date.toDateString() === new Date().toDateString()) return `hoy ${time}`
  if (date.toDateString() === yesterday.toDateString()) return `ayer ${time}`
  return `${date.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' })} ${time}`
}
