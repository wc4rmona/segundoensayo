#!/usr/bin/env python3
# Compone download/natsuki-asistente-vista.png — escritorio + móvil en un lienzo oscuro.
from PIL import Image, ImageDraw, ImageFont

DESK = '/home/z/my-project/scripts/qa6-saludo.png'
MOB = '/home/z/my-project/scripts/qa4-movil.png'
OUT = '/home/z/my-project/download/natsuki-asistente-vista.png'

d = Image.open(DESK).convert('RGB')
m = Image.open(MOB).convert('RGB')

# móvil a la misma altura del escritorio
mh = d.height
mw = round(m.width * mh / m.height)
m = m.resize((mw, mh), Image.LANCZOS)

margen = 40
gap = 48
w = d.width + mw + margen * 2 + gap
h = d.height + margen * 2 + 64
lienzo = Image.new('RGB', (w, h), (13, 11, 14))
dr = ImageDraw.Draw(lienzo)

try:
    fuente = ImageFont.truetype('/usr/share/fonts/truetype/chinese/NotoSansSC-Regular.ttf', 26)
except Exception:
    fuente = ImageFont.load_default()

lienzo.paste(d, (margen, margen + 56))
lienzo.paste(m, (margen + d.width + gap, margen + 56))
dr.text((margen, 22), 'NATSUKI v8.2 — escritorio', fill=(220, 200, 255), font=fuente)
dr.text((margen + d.width + gap, 22), 'móvil 390x844', fill=(220, 200, 255), font=fuente)
lienzo.save(OUT)
print('vista compuesta:', OUT, lienzo.size)
