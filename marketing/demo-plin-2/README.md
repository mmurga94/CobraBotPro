# Demo real 2: un Plin de S/ 10 y su notificación en Cerdito

`cerdito-demo-plin-2.mp4`: 23 s, 576×1248, con el audio original. Se hace un Plin desde Interbank, llega la
notificación de Cerdito, se abre, se elige la categoría y el gasto queda en la lista.

Editado con `edit_plin2.py` (la grabación original no está en el repo):

- El celular dice 999 999 999 y el código de operación es otro (`NEW_CODE`). Los dígitos se copian del mismo
  cuadro, así que tienen la misma fuente y color.
- Se quitó el segundo nombre en la pantalla de Plin, la constancia, la notificación, la tarjeta de revisión
  y la lista. En la tarjeta de revisión el nombre ahora entra completo y se escribe con Inter Display (la más
  parecida a la fuente del iPhone).
- Mientras algo se mueve (la constancia entrando, la notificación rebotando, la tarjeta deslizándose, la
  lista entrando) esa línea se desenfoca un instante; la notificación y la tarjeta se siguen cuadro a cuadro
  en cuanto se pueden alinear.

- Cada toque se marca con un círculo gris que se achica y una onda violeta, con un sonido de tap
  (`TAPS`: segundo, x, y). Se ven los toques en el teclado, Aceptar, Siguiente, la notificación de Cerdito,
  la categoría, Guardar y volver.

```bash
python3 -I edit_plin2.py grabacion-original.mp4 cerdito-demo-plin-2.mp4
```

## Versión para web (`web/`)

| Archivo | Para qué | Peso |
|---|---|---|
| `cerdito-demo.mp4` | H.264 (Main) + AAC, con `faststart`: funciona en todos los navegadores, incluido Safari en iPhone, y empieza a reproducir antes de terminar de bajar | ~1.0 MB |
| `cerdito-demo.webm` | VP9 + Opus: más liviano; Chrome, Firefox y Edge lo eligen primero | ~0.9 MB |
| `cerdito-demo-poster.webp` / `.jpg` | Portada mientras carga: la notificación de Cerdito recién llegada | 31 KB / 58 KB |

Para insertarlo en una página:

```html
<video controls playsinline preload="metadata" poster="cerdito-demo-poster.webp"
       width="288" height="624" style="max-width:100%;height:auto;border-radius:24px">
  <source src="cerdito-demo.webm" type="video/webm">
  <source src="cerdito-demo.mp4" type="video/mp4">
</video>
```

Como fondo que se reproduce solo (los navegadores solo dejan arrancar solo un video sin sonido):

```html
<video autoplay muted loop playsinline poster="cerdito-demo-poster.webp" width="288" height="624">
  <source src="cerdito-demo.webm" type="video/webm">
  <source src="cerdito-demo.mp4" type="video/mp4">
</video>
```

Para regenerarla desde `cerdito-demo-plin-2.mp4`:

```bash
ffmpeg -i cerdito-demo-plin-2.mp4 -c:v libx264 -profile:v main -level 4.0 -pix_fmt yuv420p -preset slow -crf 23 -g 60 \
  -c:a aac -b:a 96k -movflags +faststart web/cerdito-demo.mp4
ffmpeg -i cerdito-demo-plin-2.mp4 -c:v libvpx-vp9 -crf 34 -b:v 0 -row-mt 1 -g 60 -c:a libopus -b:a 64k web/cerdito-demo.webm
ffmpeg -ss 9.8 -i cerdito-demo-plin-2.mp4 -frames:v 1 -c:v libwebp -quality 82 web/cerdito-demo-poster.webp
```
