// La revisión rápida (Android) corre en otra Activity, pero comparte el runtime de JS con la app. La
// app lo consulta para no abrir nada encima: un Modal de la app se mostraría sobre la Activity activa,
// que en ese momento es la de la revisión rápida.
let open = false

export function setQuickReviewOpen(value: boolean) {
  open = value
}

export function isQuickReviewOpen() {
  return open
}
