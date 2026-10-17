# Segunda demo del Plin: cambia el celular a 999 999 999, cambia el código de operación y quita el
# segundo nombre. Los números se arman copiando los dígitos del mismo cuadro (misma fuente y mismo
# color), y el segundo nombre se quita corriendo el resto del texto a la izquierda.
# Uso: python3 -I edit_plin2.py in.mp4 out.mp4
import subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SRC, OUT = sys.argv[1], sys.argv[2]
W, H, FPS = 576, 1248, 30
NEW_CODE = '00586046'
REVIEW_NAME = 'Manuel Murga Vasquez'
review_font = ImageFont.truetype('/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf', 32)


def fill_bg(a, x0, x1, y0, y1, xl, xr):
    """Rellena [x0, x1) × [y0, y1) interpolando, fila por fila, el fondo de las columnas xl y xr
    (o de la mediana de un rango de columnas, si se pasa una tupla)."""
    col = lambda x: np.median(a[y0:y1, x[0]:x[1]], axis=1) if isinstance(x, tuple) else a[y0:y1, x].astype(float)
    left, right = col(xl), col(xr)
    k = np.linspace(0, 1, x1 - x0)[None, :, None]
    a[y0:y1, x0:x1] = (left[:, None] * (1 - k) + right[:, None] * k).astype(np.uint8)


def move(a, sx0, sx1, dx0, y0, y1, xl, xr):
    """Corre el texto [sx0, sx1) para que empiece en dx0 y rellena lo que queda libre."""
    block = a[y0:y1, sx0:sx1].copy()
    fill_bg(a, min(sx0, dx0), max(sx1, dx0 + sx1 - sx0), y0, y1, xl, xr)
    a[y0:y1, dx0:dx0 + sx1 - sx0] = block


def digits(a, y0, y1, glyphs, text, xs, clear):
    """Escribe `text` con los glifos (x0, x1) de este cuadro, cada uno centrado en su celda de xs."""
    blocks = {ch: a[y0:y1, g0:g1].copy() for ch, (g0, g1) in glyphs.items()}
    cell = max(b.shape[1] for b in blocks.values())
    fill_bg(a, *clear, y0, y1, clear[0] - 1, clear[1])
    for ch, x in zip(text, xs):
        b = blocks[ch]
        off = x + (cell - b.shape[1]) // 2
        a[y0:y1, off:off + b.shape[1]] = b


def blur_band(a, y0, y1, x0=0, x1=W):
    img = Image.fromarray(a[y0:y1, x0:x1])
    a[y0:y1, x0:x1] = np.asarray(img.filter(ImageFilter.GaussianBlur(12)))


# --- Pantallas -------------------------------------------------------------------------------------

def plin_form(a):
    # Primera línea del nombre: se quita el segundo nombre
    fill_bg(a, 243, 365, 196, 223, 242, 366)
    # Celular → 999 999 999
    digits(a, 268, 288, {'9': (155, 164)}, '999999999',
           [155, 166, 177, 191, 202, 213, 227, 238, 249], (150, 260))


def constancia(a):
    # Nombre sin el segundo nombre
    move(a, 257, 419, 147, 494, 522, 143, 422)
    # Celular → 999 999 999
    digits(a, 524, 547, {'9': (66, 77)}, '999999999',
           [66, 79, 92, 108, 121, 134, 150, 163, 176], (62, 189))
    # Código de operación
    digits(a, 763, 785, {'0': (66, 77), '6': (92, 103), '4': (117, 130), '8': (131, 142), '5': (158, 168)},
           NEW_CODE, [66 + 13 * i for i in range(8)], (62, 173))


def notification(a, dx=0, dy=0):
    # Notificación: se quita el segundo nombre
    block = a[103 + dy:132 + dy, 400 + dx:470 + dx].copy()
    fill_bg(a, 302 + dx, 474 + dx, 103 + dy, 132 + dy, 299 + dx, (480 + dx, 500 + dx))
    a[103 + dy:132 + dy, 302 + dx:372 + dx] = block


REVIEW_BASELINE = 312


def review(a, dx=0):
    # Descripción sin el segundo nombre, con la fuente más parecida (SF → Inter Display)
    y0, y1 = 284, 321
    x0, x1 = 60 + dx, min(W, 482 + dx)
    if x1 - x0 < 10: return
    line = a[y0:y1, x0:x1].reshape(-1, 3)
    color = tuple(int(c) for c in line[line.astype(int).sum(1).argmax()])
    fill_bg(a, x0, x1, y0, y1, 58 + dx, min(W - 1, 483 + dx))
    img = Image.fromarray(a)
    left = review_font.getbbox(REVIEW_NAME, anchor='ls')[0]
    ImageDraw.Draw(img).text((64 + dx - left, REVIEW_BASELINE), REVIEW_NAME, font=review_font, fill=color, anchor='ls')
    a[:] = np.asarray(img)


def list_item(a):
    # Lista: se quita el segundo nombre
    move(a, 261, 393, 178, 626, 651, 175, 397)


def frame_at(t):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(t), '-i', SRC, '-frames:v', '1', '-f', 'rawvideo',
                          '-pix_fmt', 'gray', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(H, W).astype(float)


def track(gray, ref, y0, y1, x0, x1, dxs, dys):
    """Desplazamiento (dx, dy) que mejor lleva la zona de `ref` al cuadro, sin contar el brillo medio."""
    r = ref[y0:y1, x0:x1]; r = r - r.mean()
    best = (1e9, 0, 0)
    for dy in dys:
        for dx in dxs:
            if y0 + dy < 0 or x0 + dx < 0 or x1 + dx > W: continue
            c = gray[y0 + dy:y1 + dy, x0 + dx:x1 + dx]
            e = np.abs(r - (c - c.mean())).mean()
            if e < best[0]: best = (e, dx, dy)
    return best


REF_NOTIFICATION = frame_at(9.5)
REF_REVIEW = frame_at(13.0)


def notification_moving(a, gray):
    e, dx, dy = track(gray, REF_NOTIFICATION, 95, 135, 100, 480, range(-14, 15), range(-4, 22))
    notification(a, dx, dy)


def review_moving(a, gray):
    best = (1e9, 0)
    for dx in range(0, 300):
        r = REF_REVIEW[284:321, 0:W - dx]; c = gray[284:321, dx:]
        e = np.abs(r - c).mean()
        if e < best[0]: best = (e, dx)
    if best[0] < 31: review(a, best[1])
    else: blur_band(a, 280, 322)


# (desde, hasta, función) en segundos del video
STEPS = [
    (0.0, 5.0, plin_form),
    (5.25, 11.27, constancia),
    (8.87, 9.4, notification_moving),
    (9.4, 11.27, notification),
    (11.6, 12.15, review_moving),
    (12.15, 18.33, review),
    (20.8, 99, list_item),
]
# Mientras la pantalla se mueve, la línea se suaviza un instante
BLURS = [
    (5.0, 5.25, [(196, 224), (266, 290), (494, 548), (760, 787)]),
    (8.38, 8.87, [(50, 205)]),  # además del movimiento, la notificación rebota y cambia de tamaño
    (11.27, 11.37, [(40, 210)]),
    (20.45, 20.8, [(620, 655)]),
]

# Toques (segundo del video, x, y): un círculo como el de "mostrar toques" de iOS y un sonido de tap
TAPS = [
    (0.85, 98, 855),     # tecla 1
    (1.25, 288, 1103),   # tecla 0
    (2.53, 506, 786),    # Aceptar
    (3.72, 288, 1133),   # Siguiente
    (11.2, 300, 118),    # la notificación de Cerdito
    (15.2, 330, 562),    # categoría Comida Afuera
    (16.75, 408, 1118),  # Guardar
    (20.25, 40, 107),    # volver
]


def draw_taps(a, t):
    layer = None
    for t0, x, y in TAPS:
        k = (t - t0 + 0.1) / 0.45  # aparece 0.1 s antes del toque y dura 0.45 s
        if not 0 <= k <= 1: continue
        if layer is None: layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        # Dedo: círculo que aparece, se achica un poco al tocar y se desvanece
        alpha = min(1, k / 0.15, (1 - k) / 0.35)
        r = 30 - 5 * min(1, max(0, (k - 0.15) / 0.15))
        d.ellipse((x - r, y - r, x + r, y + r), fill=(110, 110, 125, int(150 * alpha)),
                  outline=(255, 255, 255, int(220 * alpha)), width=3)
        # Onda que se expande desde el toque
        if k > 0.22:
            q = (k - 0.22) / 0.78
            rr = 26 + 46 * (1 - (1 - q) ** 2)
            d.ellipse((x - rr, y - rr, x + rr, y + rr), outline=(167, 139, 250, int(230 * (1 - q))), width=5)
    if layer is not None:
        a[:] = np.asarray(Image.alpha_composite(Image.fromarray(a).convert('RGBA'), layer).convert('RGB'))


def tap_audio(out_wav):
    """Audio original + un clic suave en cada toque."""
    sr = 44100
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', SRC, '-f', 's16le', '-ac', '2', '-ar', str(sr), '-'],
                         capture_output=True).stdout
    audio = np.frombuffer(raw, '<i2').reshape(-1, 2).astype(float) / 32768
    n = int(0.06 * sr); tt = np.arange(n) / sr
    rng = np.random.default_rng(7)
    noise = np.convolve(rng.standard_normal(n), np.ones(6) / 6, 'same')  # ruido sin agudos extremos
    click = (0.55 * np.sin(2 * np.pi * 1900 * tt) * np.exp(-tt * 120) +
             0.35 * np.sin(2 * np.pi * 900 * tt) * np.exp(-tt * 70) +
             0.25 * noise * np.exp(-tt * 260))
    click *= 0.32 / np.abs(click).max()
    for t0, _, _ in TAPS:
        i = int(t0 * sr)
        j = min(len(audio), i + n)
        audio[i:j] += click[:j - i, None]
    audio = np.clip(audio, -1, 1)
    import wave
    with wave.open(out_wav, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((audio * 32767).astype('<i2').tobytes())


dec = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-i', SRC, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                       stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                        '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17',
                        '-pix_fmt', 'yuv420p', OUT + '.video.mp4'], stdin=subprocess.PIPE)
i = 0
while True:
    raw = dec.stdout.read(W * H * 3)
    if len(raw) < W * H * 3: break
    t = i / FPS; i += 1
    a = np.frombuffer(raw, np.uint8).reshape(H, W, 3).copy()
    gray = None
    for t0, t1, fn in STEPS:
        if t0 <= t < t1:
            if fn in (notification_moving, review_moving):
                gray = a.astype(float) @ np.array([0.299, 0.587, 0.114]) if gray is None else gray
                fn(a, gray)
            else:
                fn(a)
    for t0, t1, bands in BLURS:
        if t0 <= t < t1:
            for y0, y1 in bands: blur_band(a, y0, y1)
    draw_taps(a, t)
    enc.stdin.write(a.tobytes())
enc.stdin.close(); enc.wait(); dec.stdout.close(); dec.wait()
tap_audio(OUT + '.wav')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', OUT + '.video.mp4', '-i', OUT + '.wav', '-c:v', 'copy',
                '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', OUT], check=True)
import os
os.remove(OUT + '.video.mp4'); os.remove(OUT + '.wav')
print('cuadros', i)
