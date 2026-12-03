#!/usr/bin/env python3
"""Procesa los raws de Natsuki: chroma-key magenta -> sprites transparentes,
recortes de franja facial (parpadeo y boca) alineados con la base, y miniatura.
Parámetros de franja calibrables por variables de entorno."""
import os
import numpy as np
from PIL import Image, ImageFilter

SRC = '/tmp/natsuki'
OUT = '/home/z/my-project/public/natsuki'
os.makedirs(OUT, exist_ok=True)

# Franja facial (proporciones del sprite recortado, calibrar con OJO_Y / BOCA_Y)
FRANJA_Y0 = float(os.environ.get('FRANJA_Y0', '0.035'))   # tope pelo
FRANJA_Y1 = float(os.environ.get('FRANJA_Y1', '0.150'))   # bajo la boca
OJO_Y0 = float(os.environ.get('OJO_Y0', '0.055'))
OJO_Y1 = float(os.environ.get('OJO_Y1', '0.105'))
BOCA_Y0 = float(os.environ.get('BOCA_Y0', '0.098'))
BOCA_Y1 = float(os.environ.get('BOCA_Y1', '0.148'))
FRANJA_X0 = float(os.environ.get('FRANJA_X0', '0.25'))
FRANJA_X1 = float(os.environ.get('FRANJA_X1', '0.75'))

def chroma_key(img: Image.Image) -> Image.Image:
    """Quita fondo magenta (#FF00FF aprox) con umbral, despill del halo y feather."""
    rgba = img.convert('RGBA')
    a = np.asarray(rgba).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # magenta: rojo alto, azul alto, verde bajo; también rosa fuerte
    magenta = (r > 140) & (b > 120) & (g < 130) & ((r - g) > 40) & ((b - g) > 20)
    alpha = np.where(magenta, 0, 255).astype(np.uint8)
    # segunda pasada: píxeles semi-magenta en el borde (mezcla)
    cerca = ((r - g) > 18) & ((b - g) > 8) & (r > 110) & (b > 90) & ~magenta
    alpha[cerca] = (alpha[cerca] * 0.2).astype(np.uint8)
    # EROSIÓN del matte para comerse el halo magenta del contorno
    am = Image.fromarray(alpha).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(0.9))
    # DESPILL: en píxeles opacos con tinte magenta, neutralizar el exceso de R/B
    final = np.asarray(img.convert('RGBA')).copy()
    opaco = np.asarray(am) > 100
    tinte = opaco & ((final[..., 0].astype(np.int16) - final[..., 1]) > 16) & ((final[..., 2].astype(np.int16) - final[..., 1]) > 6)
    promedio = ((final[..., 0].astype(np.int16) + final[..., 2]) // 2)
    final[..., 0][tinte] = np.minimum(final[..., 0][tinte], promedio[tinte]).astype(np.uint8)
    final[..., 2][tinte] = np.minimum(final[..., 2][tinte], promedio[tinte]).astype(np.uint8)
    out = Image.fromarray(final)
    out.putalpha(am)
    return out

def alinear_cara(base_rgba: Image.Image, otra_rgba: Image.Image, box) -> tuple[int, int]:
    """Busca el offset (dx, dy) que mejor alinea la cara de `otra` con `base`,
    comparando la franja de la cara. Devuelve (dx, dy)."""
    a = np.asarray(base_rgba.convert('RGB')).astype(np.float32)
    b = np.asarray(otra_rgba.convert('RGB')).astype(np.float32)
    l, t, r, bo = box
    H, W = a.shape[:2]
    # región de cara en proporciones del canvas original
    cy0, cy1 = int(H * 0.09), int(H * 0.30)
    cx0, cx1 = int(W * 0.30), int(W * 0.70)
    reg_a = a[cy0:cy1, cx0:cx1]
    mejor, best = (0, 0), 1e18
    for dy in range(-18, 19, 2):
        for dx in range(-12, 13, 2):
            y0, x0 = cy0 + dy, cx0 + dx
            if y0 < 0 or x0 < 0 or y0 + reg_a.shape[0] > H or x0 + reg_a.shape[1] > W:
                continue
            reg_b = b[y0:y0 + reg_a.shape[0], x0:x0 + reg_a.shape[1]]
            mse = float(((reg_a - reg_b) ** 2).mean())
            if mse < best:
                best, mejor = mse, (dx, dy)
    return mejor

def trim(sprite: Image.Image, pad: int = 6):
    """Recorta al bounding box del contenido con alpha>10; devuelve img y bbox."""
    bbox = sprite.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox()
    if not bbox:
        return sprite, None
    l, t, r, b = bbox
    W, H = sprite.size
    box = (max(0, l - pad), max(0, t - pad), min(W, r + pad), min(H, b + pad))
    return sprite.crop(box), box

def franja_canvas(sprite: Image.Image, y0: float, y1: float, x0: float, x1: float) -> Image.Image:
    """Devuelve un canvas DEL MISMO TAMAÑO del sprite con visible solo la franja
    (fundida en bordes horizontales). Así los overlays alinean con inset-0."""
    W, H = sprite.size
    l, t = int(W * x0), int(H * y0)
    r, b = int(W * x1), int(H * y1)
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    f = sprite.crop((l, t, r, b)).convert('RGBA')
    w, h = f.size
    # máscara: 255 en el centro, fundido en bordes superior/inferior
    mask = np.zeros((h, w), dtype=np.uint8)
    borde = max(4, h // 5)
    for y in range(h):
        if y < borde:
            v = int(255 * y / borde)
        elif y > h - borde:
            v = int(255 * (h - y) / borde)
        else:
            v = 255
        mask[y, :] = v
    m = Image.fromarray(mask, 'L').filter(ImageFilter.GaussianBlur(2))
    arr = np.asarray(f).copy()
    arr[..., 3] = (np.asarray(m) * (arr[..., 3] / 255)).astype(np.uint8)
    out.paste(Image.fromarray(arr, 'RGBA'), (l, t))
    return out

def guardar(img: Image.Image, nombre: str, max_h: int = 1200):
    if img.height > max_h:
        img = img.resize((int(img.width * max_h / img.height), max_h), Image.LANCZOS)
    img.save(f'{OUT}/{nombre}', optimize=True)
    print(f'{nombre}: {img.size}')

def main():
    sprites = {}
    for key in ('base', 'blink', 'talk', 'denim', 'lucy'):
        p = f'{SRC}/{key}_raw.png'
        if not os.path.exists(p):
            print(f'FALTA {p}')
            continue
        raw = Image.open(p)
        s, box = trim(chroma_key(raw))
        sprites[key] = (s, box)
        print(f'{key}: trim={box} size={s.size}')

    if 'base' not in sprites:
        print('SIN BASE')
        return

    base, box_base = sprites['base']
    W, H = base.size
    guardar(base, 'natsuki-neon.png')

    # re-keyear los raws de blink/talk y recortar con el box de la base
    # (con offset de alineación de cara por correlación)
    def recorte_con_box(key):
        p = f'{SRC}/{key}_raw.png'
        if not os.path.exists(p):
            return None, (0, 0)
        s = chroma_key(Image.open(p))
        dx, dy = alinear_cara(base, s, box_base)
        print(f'  alineación {key}: dx={dx} dy={dy}')
        l, t, r, b = box_base
        return s.crop((l + dx, t + dy, r + dx, b + dy)), (dx, dy)

    blink, _ = recorte_con_box('blink')
    talk, _ = recorte_con_box('talk')
    if blink is not None:
        guardar(franja_canvas(blink, OJO_Y0, OJO_Y1, FRANJA_X0, FRANJA_X1), 'natsuki-ojos-cerrados.png')
    if talk is not None:
        guardar(franja_canvas(talk, BOCA_Y0, BOCA_Y1, FRANJA_X0, FRANJA_X1), 'natsuki-boca-abierta.png')

    if 'denim' in sprites:
        guardar(sprites['denim'][0], 'natsuki-denim.png')
    if 'lucy' in sprites:
        guardar(sprites['lucy'][0], 'natsuki-lucy.png')

    # mini para el chat: cuadrada centrada en la cara (para avatar circular)
    W, H = base.size
    cx, cy, r = int(W * 0.47), int(H * 0.155), int(H * 0.10)
    lado = 2 * r
    cara = base.crop((cx - r, cy - r, cx + r, cy + r))
    cara.thumbnail((96, 96), Image.LANCZOS)
    guardar(cara, 'natsuki-mini.png', max_h=96)

    # fondo neón
    bg = f'{SRC}/bg_neon.png'
    if os.path.exists(bg):
        guardar(Image.open(bg).convert('RGB'), 'fondo-neon.jpg', max_h=1344)

if __name__ == '__main__':
    main()
