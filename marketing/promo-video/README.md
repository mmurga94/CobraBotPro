# Video promocional de Cerdito

`cerdito-promo.mp4`: 35.6 s, vertical 1080×1920 (Reels, TikTok, Stories), 30 fps, con música.
Destaca las notificaciones de consumos y la pestaña Analizar, con los textos reales de la app
(`BankEmailIngestor.BuildNotification` y `SpendingAnalysis.BuildInsights`).

| Tiempo | Escena |
|---|---|
| 0–2.6 s | El problema: "Anotar cada gasto a mano… es un fastidio.", con un formulario que se llena lento |
| 2.6–4.5 s | "Y al final… te olvidas de anotar.": gastos sin registrar que se tachan |
| 4.6–6.9 s | La solución: "Con Cerdito, se anota solo." y llega una notificación |
| 7–16.8 s | Notificaciones: push "Nuevo consumo" con Descartar · Guardar · Editar, toque en Guardar, "Asignar categoría", "Posible duplicado" y los bancos que lee |
| 17.3–29.4 s | Análisis: Resumen (total, contra el mes pasado, proyección, donut, insights), Tendencias y Hábitos |
| 29.8–35.6 s | Cierre: logo, App Store y www.cerdito.app |

## Volver a generarlo

Necesita Node con Playwright (Chromium), Python 3 con numpy y ffmpeg. Desde esta carpeta:

```bash
python3 music.py                      # music.wav: música y efectos sincronizados con las escenas
node render.mjs video                 # video_noaudio.mp4: cada cuadro de promo.html (window.render(t))
node render.mjs stills 6.4 16.8       # still_<t>.png para revisar un momento
ffmpeg -y -i video_noaudio.mp4 -i music.wav -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart cerdito-promo.mp4
```

Los tiempos de las escenas están en `window.render` (`promo.html`): la intro usa el tiempo real y el resto
va desplazado `SHIFT` segundos. Si cambian, se mueven también los efectos de `music.py` (mismo `SHIFT`).
