#!/usr/bin/env python3
"""Muestrea colores exactos de la tarjeta-sakura-v1 (referencia a clonar)."""
from PIL import Image

im = Image.open("/home/z/my-project/upload/pasted_image_1794691246238.png").convert("RGB")
W, H = im.size  # 1141x906 aprox, la tarjeta ocupa x ~228..913, y ~115..900
S = im.load()

def hexat(x, y):
    r, g, b = S[x, y]
    return f"#{r:02X}{g:02X}{b:02X}"

puntos = {
    "fondo navegador (fuera tarjeta)": (100, 500),
    "tarjeta fondo superior": (700, 140),
    "tarjeta fondo medio": (620, 470),
    "panel anatomia (izq)": (300, 250),
    "panel anatomia fondo bajo grafica": (350, 490),
    "titulo blanco V1": (250, 160),
    "titulo rosa (EL PISO CAZADO?)": (335, 160),
    "kicker rosa arriba": (260, 137),
    "numero rosa derecha (1.272)": (860, 147),
    "chip azul (biblioteca)": (270, 187),
    "chip rosa (fib)": (430, 188),
    "chip texto muted": (600, 187),
    "linea precio lila": (355, 320),
    "zona volatilidad rosa (fill)": (400, 380),
    "target verde circulo": (431, 484),
    "regla pill verde ENTRADA": (625, 257),
    "regla pill azul TOMA": (625, 317),
    "regla pill rojo STOP": (625, 365),
    "regla pill ambar RATIO": (625, 411),
    "regla panel fondo": (700, 260),
    "nota púrpura como se mide": (700, 470),
    "paso num badge fondo": (318, 577),
    "paso panel fondo": (700, 577),
    "chip rosa ESCALANDO": (262, 757),
    "panel abajo fondo": (700, 790),
    "quote verde objetivo": (700, 848),
    "footer mono muted": (700, 880),
}
for k, (x, y) in puntos.items():
    print(f"{k:42s} {hexat(x, y)}")

# Muestreo de bordes: columna vertical para ver franjas
print("\nPerfil vertical x=620 (y=120..900 cada 20px):")
for y in range(120, 901, 40):
    print(f"  y={y:3d} {hexat(620, y)}")
