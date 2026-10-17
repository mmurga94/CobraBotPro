# Demo real: un Plin y su notificación en Cerdito

`cerdito-demo-plin.mp4`: 38 s, 1080×2340, 24 fps, sin audio. Grabación de pantalla real: se hace un Plin de S/ 1.00
desde Interbank, llega la notificación de Cerdito ("Nuevo consumo… Asígnale una categoría"), se toca
"Asignar categoría", se elige Comida Afuera y Plin Interbank, se guarda y aparece en la lista de gastos.

Editado con `edit_demo.py`:

- **Datos tapados** (pixelado + desenfoque): nombre y celular de quien recibe el Plin, código de operación,
  el nombre en las notificaciones de Interbank y de Cerdito, la descripción del consumo, las tarjetas con sus
  últimos dígitos, nombres de personas en categorías y en la lista y la ciudad del clima.
  En las animaciones (cortina de notificaciones, la lista entrando, volver al inicio) se tapa la pantalla
  entera por un instante.
- **Total del mes más bajo:** en vez del real se muestra S/1,284.60, que pasa a S/1,285.60 al guardar el
  consumo de S/ 1 (`TOTAL_BEFORE` y `TOTAL_AFTER`).
- **Paso a paso:** todo va al 80 % de velocidad y hay pausas cortas cuando llega la notificación de Cerdito y
  al ver el gasto ya en la lista (`HOLDS`).
- **Espera más corta:** se sacó la encuesta de Interbank y la espera en la pantalla de inicio. Del pago a la
  notificación de Cerdito pasan ~4 s en vez de ~14 s; en el corte aparece "Unos segundos después".

La grabación original no está en el repo (tiene los datos sin tapar). Para volver a generarlo:

```bash
python3 -I edit_demo.py grabacion-original.mp4 cerdito-demo-plin.mp4
```

Los tramos que se conservan están en `KEEP` y cada dato tapado en `BOXES` (segundos y píxeles del original).
