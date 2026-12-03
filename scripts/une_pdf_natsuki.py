# -*- coding: utf-8 -*-
# Une portada + cuerpo en un solo PDF A4 y deja metadatos.
from pypdf import PdfReader, PdfWriter

A4_W, A4_H = 595.28, 841.89

def normaliza(page):
    box = page.mediabox
    w, h = float(box.width), float(box.height)
    if abs(w - A4_W) > 0.05 or abs(h - A4_H) > 0.05:
        page.scale_to(A4_W, A4_H)
    return page

writer = PdfWriter()
portada = PdfReader('/home/z/my-project/scripts/natsuki-portada.pdf').pages[0]
writer.add_page(normaliza(portada))
for p in PdfReader('/home/z/my-project/scripts/natsuki-cuerpo.pdf').pages:
    writer.add_page(normaliza(p))
writer.add_metadata({
    '/Title': 'NATSUKI - Brief de entrega para la siguiente IA',
    '/Author': 'Z.ai',
    '/Creator': 'Z.ai',
    '/Subject': 'Deseos pendientes de Wil para su asistente virtual Natsuki',
})
salida = '/home/z/my-project/download/natsuki-brief-entrega.pdf'
with open(salida, 'wb') as f:
    writer.write(f)
print('FINAL OK:', salida, '| paginas:', len(writer.pages))
