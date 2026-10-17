# Edita la grabación del Plin: tapa datos sensibles y acorta la espera de la notificación.
# Uso: python3 -I edit_demo.py in.mp4 out.mp4
import subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SRC, OUT = sys.argv[1], sys.argv[2]
W, H, FPS = 1080, 2340, 30
# Se decodifica a 30 cuadros por segundo y se codifica a 24: todo va al 80 % de velocidad, sin repetir cuadros.
FPS_OUT = 24
# Pausas (segundos del original → segundos de pausa) para que se vea cada paso.
HOLDS = [(23.6, 0.8), (37.4, 1.4)]
# Total del mes, reemplazado por uno más bajo: antes y después de guardar el consumo de S/ 1.
TOTAL_FROM, TOTAL_SWITCH, TOTAL_TO = 35.4, 36.7, 38.3
TOTAL_BEFORE, TOTAL_AFTER = 'S/1,284.60', 'S/1,285.60'

# Tramos del original que se conservan (segundos). Se saca el aviso de encuesta de Interbank y la espera
# en la pantalla de inicio hasta que llega la notificación de Cerdito.
KEEP = [(0.0, 9.5), (12.15, 14.6), (22.3, 39.0)]
XFADE = 6  # cuadros de fundido en cada corte
LABEL_AT = 1  # después del corte de la espera
LABEL_TEXT = 'Unos segundos después'

# (desde, hasta, x0, y0, x1, y1) en tiempo y píxeles del original
BOXES = [
    # Paga con Plin: alias, nombre y celular
    (0.0, 9.3, 270, 350, 890, 555),
    # Constancia: nombre y celular, código de operación
    (9.0, 13.05, 100, 935, 720, 1060),
    (9.0, 13.05, 100, 1475, 420, 1530),
    # Aviso de Interbank arriba: el nombre de a quién se plineó
    (10.8, 14.7, 610, 80, 1015, 215),
    # Inicio: ciudad del clima
    (12.95, 24.6, 350, 605, 500, 660),
    # Constancia achicándose al ir al inicio: se tapa entera
    (12.86, 13.12, 0, 60, 1080, 2340),
    (38.55, 40, 350, 605, 500, 660),
    # Aviso de Cerdito arriba: el nombre en el consumo
    (22.8, 24.6, 640, 80, 935, 215),
    # Bajando la cortina: tapa los textos mientras se mueven
    (24.4, 25.2, 220, 80, 925, 1000),
    # Cortina asentada, notificaciones plegadas
    (25.1, 25.48, 425, 400, 890, 465),
    (25.1, 25.48, 590, 635, 765, 697),
    (25.1, 25.48, 225, 690, 505, 750),
    # Notificación de Cerdito desplegada
    (25.35, 27.4, 425, 460, 890, 520),
    (25.35, 27.4, 590, 810, 765, 870),
    (25.35, 27.4, 225, 865, 505, 925),
    # Subiendo la cortina después de tocar "Asignar categoría"
    (27.12, 27.5, 0, 60, 1080, 1100),
    # Revisión: descripción, categoría con nombre y tarjetas con sus últimos dígitos
    (27.8, 34.6, 110, 530, 860, 615),
    (27.8, 29.75, 140, 1405, 290, 1460),
    (27.8, 31.4, 60, 1650, 1020, 1740),
    # Con el aviso "1 consumo por revisar"
    (35.0, 35.98, 190, 1630, 345, 1690),
    (35.0, 35.98, 190, 1750, 550, 1810),
    (35.0, 35.98, 190, 1855, 320, 1915),
    # La lista entra deslizándose: se tapa entera hasta que se asienta
    (35.0, 35.58, 0, 380, 1080, 2340),
    # Sin el aviso
    (35.85, 38.25, 205, 1462, 335, 1522),
    (35.85, 38.25, 205, 1584, 540, 1644),
    (35.85, 38.25, 205, 1686, 310, 1746),
    (35.85, 36.85, 205, 1954, 405, 2014),
    # Con el gasto nuevo: su descripción y el de abajo
    (36.65, 38.25, 205, 1806, 615, 1866),
    # Volviendo al inicio: la app se achica, se tapa entera
    (38.15, 38.6, 0, 300, 1080, 2340),
]


def hide(img, box):
    x0, y0, x1, y1 = box
    region = img.crop(box)
    w, h = region.size
    # En las zonas grandes (pantalla entera) los textos son grandes: bloques y desenfoque más fuertes
    block, blur = (36, 18) if w * h > 200_000 else (20, 10)
    small = region.resize((max(1, w // block), max(1, h // block)), Image.BILINEAR)
    region = small.resize((w, h), Image.NEAREST).filter(ImageFilter.GaussianBlur(blur))
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius=min(18, h // 2), fill=255)
    img.paste(region, (x0, y0), mask)


font = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf', 40)
total_font = ImageFont.truetype('/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf', 98)


def replace_total(img, text):
    # Fondo: se interpola cada columna entre la fila de arriba y la de abajo del monto (la tarjeta es un degradado)
    x0, y0, x1, y1 = 70, 446, 600, 549
    a = np.asarray(img).astype(float)
    top, bottom = a[y0, x0:x1], a[y1, x0:x1]
    k = np.linspace(0, 1, y1 - y0)[:, None, None]
    patch = top[None] * (1 - k) + bottom[None] * k
    img.paste(Image.fromarray(patch.astype(np.uint8)), (x0, y0))
    # Monto con el mismo degradado azul → violeta, alineado a la izquierda y sobre la misma línea base
    mask = Image.new('L', img.size, 0)
    ImageDraw.Draw(mask).text((84, 530), text, font=total_font, anchor='ls', fill=255)
    bx = mask.getbbox()
    grad = np.zeros((H, W, 3), np.uint8)
    t = np.clip((np.arange(W) - bx[0]) / max(1, bx[2] - bx[0]), 0, 1)[:, None]
    grad[:] = (np.array([96, 165, 250]) * (1 - t) + np.array([167, 139, 250]) * t).astype(np.uint8)
    img.paste(Image.fromarray(grad), (0, 0), mask)


def label(img, alpha):
    if alpha <= 0: return
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    tw = d.textlength(LABEL_TEXT, font=font)
    pw, ph = tw + 110, 84
    x0, y0 = (W - pw) / 2, 1180
    d.rounded_rectangle((x0, y0, x0 + pw, y0 + ph), radius=42, fill=(17, 24, 39, int(225 * alpha)),
                        outline=(167, 139, 250, int(200 * alpha)), width=3)
    # Ícono de avance rápido
    cx, cy = x0 + 50, y0 + ph / 2
    for dx in (0, 16):
        d.polygon([(cx - 12 + dx, cy - 13), (cx + 4 + dx, cy), (cx - 12 + dx, cy + 13)], fill=(196, 181, 253, int(255 * alpha)))
    d.text((x0 + 82, y0 + ph / 2), LABEL_TEXT, font=font, fill=(243, 244, 246, int(255 * alpha)), anchor='lm')
    img.paste(Image.alpha_composite(img.convert('RGBA'), layer).convert('RGB'))


def process(img, t):
    if TOTAL_FROM <= t < TOTAL_TO:
        replace_total(img, TOTAL_BEFORE if t < TOTAL_SWITCH else TOTAL_AFTER)
    for a, b, *box in BOXES:
        if a <= t < b: hide(img, tuple(box))
    return img


dec = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-i', SRC, '-vf', f'fps={FPS}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                       stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS_OUT),
                        '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
                        '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)

seg = 0
tail = []          # últimos cuadros del tramo anterior, para el fundido
fade_in = None     # cuadros del tramo anterior pendientes de mezclar
since_cut = None   # cuadros escritos desde que empezó el tramo actual
i = 0
written = 0
while True:
    raw = dec.stdout.read(W * H * 3)
    if len(raw) < W * H * 3: break
    t = i / FPS; i += 1
    while seg < len(KEEP) and t >= KEEP[seg][1]:
        seg += 1
        # Los últimos cuadros del tramo anterior no se escriben solos: se mezclan con los primeros del nuevo.
        fade_in, tail, since_cut = tail, [], 0
    if seg >= len(KEEP): break
    if t < KEEP[seg][0]: continue
    img = process(Image.frombytes('RGB', (W, H), raw), t)
    if fade_in:
        # Fundido: el cuadro reemplaza al último guardado del tramo anterior
        prev = fade_in.pop(0)
        k = (since_cut + 1) / (XFADE + 1)
        img = Image.blend(prev, img, k)
    if since_cut is not None:
        if seg == LABEL_AT + 1 and since_cut < 2.2 * FPS:
            s = since_cut / FPS
            label(img, min(1, s / 0.25, (2.2 - s) / 0.35))
        since_cut += 1
    tail.append(img)
    for at, secs in HOLDS:
        if at <= t < at + 1 / FPS:
            tail.extend([img] * int(secs * FPS_OUT))
    while len(tail) > XFADE:
        enc.stdin.write(tail.pop(0).tobytes()); written += 1
for f in tail:
    enc.stdin.write(f.tobytes()); written += 1
enc.stdin.close(); enc.wait(); dec.stdout.close(); dec.wait()
print('cuadros', written, 'duración', written / FPS_OUT)
