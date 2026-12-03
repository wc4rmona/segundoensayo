#!/usr/bin/env python3
# Vista previa NATSUKI v5 (chica realista en video): desktop + móvil + frames del video idle.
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

# franja de frames del video idle (movimiento real)
frames = []
try:
    import subprocess, glob, os
    os.makedirs('/tmp/qa/frames', exist_ok=True)
    vid = sorted(glob.glob('/home/z/my-project/public/natsuki/videos/*-idle.mp4'))[0]
    for i, t in enumerate(['0.4', '1.6', '2.8', '4.0']):
        subprocess.run(
            ['ffmpeg', '-y', '-v', 'error', '-ss', t, '-i', vid,
             '-frames:v', '1', '-vf', 'scale=300:-1', f'/tmp/qa/frames/f{i}.jpg'],
            check=True)
        frames.append(Image.open(f'/tmp/qa/frames/f{i}.jpg'))
except Exception:
    frames = []

DH = 620  # alto desktop escalado
dw = int(desk.width * DH / desk.height)
desk_s = desk.resize((dw, DH), Image.LANCZOS)

MH = 620
mw = int(mobi.width * MH / mobi.height)
mobi_s = mobi.resize((mw, MH), Image.LANCZOS)

PAD = 28
titulo_h = 76
fr_h = (frames[0].height + 46) if frames else 0

W = PAD + dw + PAD + mw + PAD
H = titulo_h + DH + PAD + fr_h + PAD + 40

img = Image.new('RGB', (W, H), BG)
d = ImageDraw.Draw(img)

d.text((PAD, 20), 'NATSUKI v5 — asistente paisa con chica REALISTA EN VIDEO', font=f_titulo, fill=FG)
d.text((PAD, 58), 'Cuerpo completo generado por IA imagen-a-video: respira, parpadea, se balancea, mueve los labios al hablar.',
       font=f_sub, fill=MUT)

x = PAD
img.paste(desk_s, (x, titulo_h))
d.text((x, titulo_h + DH + 6), 'Escritorio 1440x900 — chat, voz y ropa por comando', font=f_lbl, fill=MUT)
x += dw + PAD
img.paste(mobi_s, (x, titulo_h))
d.text((x, titulo_h + DH + 6), 'Móvil 390x844 — outfit aleatorio por sesión', font=f_lbl, fill=MUT)

if frames:
    y = titulo_h + DH + PAD + 26
    d.text((PAD, y - 26), 'Frames del video idle (el movimiento real, sin engaños):', font=f_lbl, fill=FG)
    x = PAD
    for fr in frames:
        img.paste(fr, (x, y))
        x += fr.width + 14
    d.text((PAD, y + frames[0].height + 8),
           'Cada segundo cambia la pose: respiración, peso en la cadera, cabeza y manos. En "habla" además le mueven los labios con su voz.',
           font=f_lbl, fill=MUT)

img.save(OUT)
print('OK', OUT, img.size)
