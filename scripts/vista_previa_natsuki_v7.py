#!/usr/bin/env python3
# Vista previa NATSUKI v7: desktop + móvil + franja de frames (movimiento real y lip-sync).
from PIL import Image, ImageFont, ImageDraw

OUT = '/tmp/natsuki_vista.png'

FG = (240, 238, 245)
MUT = (150, 148, 160)
BG = (13, 11, 14)


def font(sz):
    for p in (
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
        '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
    ):
        try:
            return ImageFont.truetype(p, sz)
        except Exception:
            pass
    return ImageFont.load_default()


f_titulo = font(30)
f_sub = font(18)
f_lbl = font(16)

desk = Image.open('/tmp/qa/final-desktop.png')   # 1440x900
mobi = Image.open('/tmp/qa/final-movil.png')     # 390x844

# franja de frames: idle deportivo (movimiento), habla deportiva (labios y manos), idle gala
filas = []
import subprocess, os
os.makedirs('/tmp/qa/frames', exist_ok=True)


def strip(vid, ts, ancho=232):
    imgs = []
    for i, t in enumerate(ts):
        out = f'/tmp/qa/frames/{os.path.basename(vid)}-{i}.jpg'
        subprocess.run(
            ['ffmpeg', '-y', '-v', 'error', '-ss', t, '-i', vid,
             '-frames:v', '1', '-vf', f'scale={ancho}:-1', out],
            check=True)
        imgs.append(Image.open(out))
    return imgs


try:
    filas.append(('Reposo con movimiento real (deportivo): peso en la cadera, cabeza, respiración',
                  strip('/home/z/my-project/public/natsuki/videos/deportivo-idle.mp4', ['0.3', '1.5', '2.7', '3.9'])))
    filas.append(('Hablando con su voz: labios y manos en pleno gesto (lip-sync por energía de audio)',
                  strip('/home/z/my-project/public/natsuki/videos/deportivo-habla.mp4', ['0.5', '1.7', '2.9', '4.1'])))
    filas.append(('El atuendo nuevo de gala (vestido esmeralda): misma chica, escenario violeta',
                  strip('/home/z/my-project/public/natsuki/videos/gala-idle.mp4', ['0.5', '1.7', '2.9', '4.1'])))
except Exception as e:
    print('frames:', e)

DH = 600
dw = int(desk.width * DH / desk.height)
desk_s = desk.resize((dw, DH), Image.LANCZOS)

MH = 600
mw = int(mobi.width * MH / mobi.height)
mobi_s = mobi.resize((mw, MH), Image.LANCZOS)

PAD = 28
titulo_h = 76
fr_alto = 232  # alto de cada franja de frames
fr_h = len(filas) * (fr_alto + 46) if filas else 0

d0 = ImageDraw.Draw(Image.new('RGB', (10, 10)))
titulo_w = d0.textlength('NATSUKI v7 — labios pegados a la voz, movimiento que no se repite', font=f_titulo)
W = max(PAD + dw + PAD + mw + PAD, PAD + 4 * (232 + 14) + PAD, titulo_w + 2 * PAD)
H = titulo_h + DH + PAD + fr_h + PAD + 30

img = Image.new('RGB', (W, H), BG)
d = ImageDraw.Draw(img)

d.text((PAD, 20), 'NATSUKI v7 — labios pegados a la voz, movimiento que no se repite', font=f_titulo, fill=FG)
d.text((PAD, 58), 'Lip-sync real por energía de audio · tomas de reposo rotando al azar · deportivo y gala nuevos · cerebro que razona.',
       font=f_sub, fill=MUT)

x = PAD
img.paste(desk_s, (x, titulo_h))
d.text((x, titulo_h + DH + 6), 'Escritorio 1440x900 — atuendo deportivo nuevo', font=f_lbl, fill=MUT)
x += dw + PAD
img.paste(mobi_s, (x, titulo_h))
d.text((x, titulo_h + DH + 6), 'Móvil 390x844', font=f_lbl, fill=MUT)

y = titulo_h + DH + PAD + 26
for titulo, imgs in filas:
    d.text((PAD, y - 26), titulo, font=f_lbl, fill=FG)
    x = PAD
    for fr in imgs:
        img.paste(fr, (x, y))
        x += fr.width + 14
    y += fr_alto + 46

img.save(OUT)
print('OK', OUT, img.size)
