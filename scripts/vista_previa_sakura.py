#!/usr/bin/env python3
"""Vista previa Sakura v4: modo oscuro y modo claro lado a lado (toggle de tema)."""
from PIL import Image, ImageDraw, ImageFont

shots = [
    ("/tmp/shot_dark.png",  "MODO OSCURO  ·  dashboard negro (ref. Amplo)"),
    ("/tmp/shot_light.png", "MODO CLARO  ·  crema cálido (mismo desk, un clic)"),
]
W, PAD, GAP, LABEL_H = 1360, 20, 26, 46

imgs = []
for path, label in shots:
    im = Image.open(path).convert("RGB")
    r = W / im.width
    im = im.resize((W, int(im.height * r)), Image.LANCZOS)
    imgs.append((im, label))

H = sum(im.height + LABEL_H for im, _ in imgs) + GAP + PAD * 2
canvas = Image.new("RGB", (W + PAD * 2, H), (12, 12, 16))
d = ImageDraw.Draw(canvas)
try:
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 21)
except Exception:
    font = ImageFont.load_default()

y = PAD
for im, label in imgs:
    d.text((PAD + 4, y + 9), label, fill=(244, 114, 182), font=font)
    y += LABEL_H
    canvas.paste(im, (PAD, y))
    d.rectangle([PAD, y, PAD + W - 1, y + im.height - 1], outline=(64, 70, 86), width=1)
    y += im.height + GAP

out = "/home/z/my-project/download/sakura-dashboard-vista.png"
canvas.save(out, optimize=True)
print("OK:", out, canvas.size)
