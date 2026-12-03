#!/usr/bin/env python3
# Vista previa NATSUKI v4: desktop + móvil + secuencia de animación y atuendos.
from PIL import Image, ImageFont, ImageDraw

B = '/home/z/my-project'
OUT = '/tmp/natsuki_vista.png'

FG = (240, 238, 245)
MUT = (150, 148, 160)
BG = (13, 11, 14)

def font(sz):
    for p in (
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
        '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
        '/usr/share/fonts/truetype/chinese/NotoSansSC-Regular.ttf',
    ):
        try:
            return ImageFont.truetype(p, sz)
        except Exception:
            pass
    return ImageFont.load_default()

f_titulo = font(30)
f_sub = font(19)
f_lbl = font(17)

desk = Image.open('/tmp/qa_desktop2.png')   # 1440x900
mobi = Image.open('/tmp/qa_movil.png')      # 390x844

W = 1600
pad = 14
h1 = 660  # alto fila 1
d1 = desk.resize((int(desk.width * h1 / desk.height), h1), Image.LANCZOS)
m1 = mobi.resize((int(mobi.width * h1 / mobi.height), h1), Image.LANCZOS)

# fila 2: secuencia de animación (outfit casual) + otros atuendos
frames = [
    ('public/natsuki/outfits/casual/talk-a.png', 'labios: entreabiertos'),
    ('public/natsuki/outfits/casual/talk-b.png', 'labios: hablando'),
    ('public/natsuki/outfits/casual/blink.png', 'parpadeo'),
    ('public/natsuki/outfits/casual/gesto.png', 'ademán con la mano'),
    ('public/natsuki/outfits/vestido/base.png', 'vestido floral'),
    ('public/natsuki/outfits/noche/base.png', 'noche elegante'),
]
h2 = 400
thumbs = [(Image.open(f'{B}/{p}').resize((int(768 * h2 / 1344), h2), Image.LANCZOS), lbl) for p, lbl in frames]

H = 96 + h1 + pad + h2 + 46 + pad
sheet = Image.new('RGB', (W, H), BG)
d = ImageDraw.Draw(sheet)

d.text((pad, 22), 'NATSUKI v4', font=f_titulo, fill=FG)
d.text((250, 30), 'chica animada de verdad: parpadea · mueve los labios al hablar · gesticula · respira', font=f_sub, fill=MUT)

# fila 1
x = pad
sheet.paste(d1, (x, 90)); x += d1.width + pad
sheet.paste(m1, (x, 90))
d.text((pad + 6, 90 + h1 + 2), 'desktop 1440x900 — en reposo, con su atuendo de sesión', font=f_lbl, fill=MUT)
d.text((d1.width + pad + 6, 90 + h1 + 2), 'móvil 390x844', font=f_lbl, fill=MUT)

# fila 2 centrada
total_w = sum(t.width for t, _ in thumbs) + pad * (len(thumbs) - 1)
x = (W - total_w) // 2
y2 = 90 + h1 + 30
for t, lbl in thumbs:
    sheet.paste(t, (x, y2))
    # etiqueta centrada
    tw = d.textlength(lbl, font=f_lbl)
    d.text((x + (t.width - tw) / 2, y2 + h2 + 6), lbl, font=f_lbl, fill=MUT)
    x += t.width + pad

sheet.save(OUT, quality=90)
print('ok', sheet.size)
