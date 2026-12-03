#!/usr/bin/env python3
"""Compone la vista previa de ARIA: escritorio arriba + móvil abajo."""
from PIL import Image, ImageDraw, ImageFilter

W = 1600
BG = (12, 10, 14)

def sombra(img, rad=26, alpha=110):
    base = Image.new('RGBA', (img.width + rad*2, img.height + rad*2), (0,0,0,0))
    mask = Image.new('L', img.size, 0)
    mask.paste(alpha, (0,0,img.width,img.height))
    sh = Image.new('RGBA', base.size, (0,0,0,0))
    sh.paste((0,0,0,alpha), (rad, rad, rad+img.width, rad+img.height), mask)
    sh = sh.filter(ImageFilter.GaussianBlur(rad//2))
    base.alpha_composite(sh)
    base.paste(img, (rad, rad))
    return base

desk = Image.open('/tmp/aria_desktop_final.png').convert('RGB')
movil = Image.open('/tmp/qa_aria_movil.png').convert('RGB')

# marco móvil
mm = Image.new('RGB', (movil.width + 16, movil.height + 16), (30, 26, 32))
mm.paste(movil, (8, 8))
movil = mm

esc_d = desk.resize((1400, int(desk.height * 1400 / desk.width)), Image.LANCZOS)
esc_m = movil.resize((330, int(movil.height * 330 / movil.width)), Image.LANCZOS)

alto = 40 + esc_d.height + 46 + esc_m.height + 40
lienzo = Image.new('RGB', (W, alto), BG)
d = ImageDraw.Draw(lienzo)

# título
d.text((W//2 - 132, 14), 'ARIA · asistente virtual de Wil', fill=(235, 225, 230))

# escritorio centrado
xd = (W - esc_d.width) // 2
lienzo.paste(sombra(esc_d.convert('RGBA')).convert('RGB'), (xd - 26, 44))

# móvil centrado debajo
xm = (W - esc_m.width) // 2
ym = 44 + esc_d.height + 46
lienzo.paste(sombra(esc_m.convert('RGBA')).convert('RGB'), (xm - 26, ym))

lienzo.save('/home/z/my-project/download/aria-asistente-vista.png', quality=92)
print('vista OK', lienzo.size)
