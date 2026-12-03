#!/usr/bin/env python3
# Vista previa NATSUKI v8.1: desktop + móvil (marco 1:2 cuerpo completo con pies,
# voz en un solo WAV sin pausas, lip-sync verificado; videos del cuerpo nuevo
# instalándose por las olas programadas).
from PIL import Image, ImageFont, ImageDraw

OUT = '/home/z/my-project/download/natsuki-asistente-vista.png'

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
f_sub = font(16)

desk = Image.open('/home/z/my-project/scripts/tmp-v8/qa-wav-desktop.png')   # 1440x900
mobi = Image.open('/home/z/my-project/scripts/tmp-v8/qa-wav-movil.png')     # 390x844

DH = 640
dw = int(desk.width * DH / desk.height)
desk_s = desk.resize((dw, DH), Image.LANCZOS)

MH = 640
mw = int(mobi.width * MH / mobi.height)
mobi_s = mobi.resize((mw, MH), Image.LANCZOS)

PAD = 28
titulo_h = 138

d0 = ImageDraw.Draw(Image.new('RGB', (10, 10)))
titulo = 'NATSUKI v8.1 — cuerpo completo con pies en marco 1:2 + voz española en un solo WAV sin pausas'
titulo_w = d0.textlength(titulo, font=f_titulo)
W = int(max(PAD + dw + PAD + mw + PAD, titulo_w + 2 * PAD))
H = titulo_h + DH + PAD + 40

img = Image.new('RGB', (W, H), BG)
d = ImageDraw.Draw(img)

d.text((PAD, 22), titulo, font=f_titulo, fill=FG)
d.text(
    (PAD, 60),
    'El marco ahora tiene la proporción exacta del video (1:2): cuerpo entero visible de pies a cabeza en cualquier atuendo. La figura idéntica en los 6 sale de derivar todos los atuendos de UNA ancla con el cuerpo de tu foto.',
    font=f_sub,
    fill=MUT,
)
d.text(
    (PAD, 100),
    'Voz: trozos TTS recortados y unidos en UN WAV (cero pausas) · voz elegida por prueba TTS+ASR (ganadora.json) · respaldo del navegador es-CO · labios que se detienen en los silencios (verificado).',
    font=f_sub,
    fill=MUT,
)

x = PAD
y = titulo_h
img.paste(desk_s, (x, y))
d.rectangle([x - 1, y - 1, x + dw, y + DH], outline=(60, 55, 70), width=1)
d.text((x, y + DH + 8), 'Desktop 1440×900 — cuerpo completo con pies (marco 1:2 medido: 396×792)', font=f_sub, fill=MUT)

x2 = x + dw + PAD
img.paste(mobi_s, (x2, y))
d.rectangle([x2 - 1, y - 1, x2 + mw, y + MH], outline=(60, 55, 70), width=1)
d.text((x2, y + DH + 8), 'Móvil 390×844 — cuerpo completo y chat (marco 230×460, 1:2)', font=f_sub, fill=MUT)

pie = 'Nota: la cuota IA quedó en 429 global; los videos del cuerpo nuevo se generan e instalan solos con la cola reanudable programada (natsuki_v8_assets.mjs).'
d.text((PAD, H - 26), pie, font=f_sub, fill=(120, 118, 130))

img.save(OUT)
print('vista:', OUT, img.size)
