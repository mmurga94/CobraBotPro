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
