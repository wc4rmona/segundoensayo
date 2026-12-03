# -*- coding: utf-8 -*-
# NATSUKI — Brief de entrega para la siguiente IA (PDF cuerpo, sin portada).
# La portada se genera aparte con html2poster.js y se une con pypdf.

import os
import sys

PDF_SKILL_DIR = '/home/z/my-project/skills/pdf'
sys.path.insert(0, os.path.join(PDF_SKILL_DIR, 'scripts'))

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import inch
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_JUSTIFY
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase.pdfmetrics import registerFontFamily
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    KeepTogether, CondPageBreak, HRFlowable,
)

# ---------- fuentes ----------
FONT_DIR = '/usr/share/fonts'
pdfmetrics.registerFont(TTFont('NotoSerifSC', f'{FONT_DIR}/truetype/noto-serif-sc/NotoSerifSC-Regular.ttf'))
pdfmetrics.registerFont(TTFont('NotoSerifSC-Bold', f'{FONT_DIR}/truetype/noto-serif-sc/NotoSerifSC-Bold.ttf'))
pdfmetrics.registerFont(TTFont('FreeSerif', f'{FONT_DIR}/truetype/freefont/FreeSerif.ttf'))
pdfmetrics.registerFont(TTFont('FreeSerif-Bold', f'{FONT_DIR}/truetype/freefont/FreeSerifBold.ttf'))
pdfmetrics.registerFont(TTFont('FreeSerif-Italic', f'{FONT_DIR}/truetype/freefont/FreeSerifItalic.ttf'))
pdfmetrics.registerFont(TTFont('FreeSerif-BoldItalic', f'{FONT_DIR}/truetype/freefont/FreeSerifBoldItalic.ttf'))
registerFontFamily('NotoSerifSC', normal='NotoSerifSC', bold='NotoSerifSC-Bold')
registerFontFamily('FreeSerif', normal='FreeSerif', bold='FreeSerif-Bold',
                   italic='FreeSerif-Italic', boldItalic='FreeSerif-BoldItalic')

from pdf import install_font_fallback
install_font_fallback()

# ---------- paleta cascade (generada por palette.cascade, no a mano) ----------
from reportlab.lib import colors

PAGE_BG       = colors.HexColor('#f1f0ef')
SECTION_BG    = colors.HexColor('#f2f1f0')
CARD_BG       = colors.HexColor('#e8e7e4')
TABLE_STRIPE  = colors.HexColor('#eeedeb')
HEADER_FILL   = colors.HexColor('#504933')
COVER_BLOCK   = colors.HexColor('#867b5a')
BORDER        = colors.HexColor('#cfcab8')
ICON          = colors.HexColor('#8c7e52')
ACCENT        = colors.HexColor('#87702a')
ACCENT_2      = colors.HexColor('#3a95b4')
TEXT_PRIMARY  = colors.HexColor('#1c1c1a')
TEXT_MUTED    = colors.HexColor('#78766f')
SEM_SUCCESS   = colors.HexColor('#46875c')
SEM_WARNING   = colors.HexColor('#a18347')
SEM_ERROR     = colors.HexColor('#92453e')

# ---------- documento ----------
MARGIN = 0.9 * inch
PAGE_W, PAGE_H = A4
ANCHO_UTIL = PAGE_W - 2 * MARGIN
ALTO_UTIL = PAGE_H - 2 * MARGIN
SALIDA = '/home/z/my-project/scripts/natsuki-cuerpo.pdf'

def pie_pagina(canvas, doc):
    canvas.saveState()
    canvas.setFont('FreeSerif', 9)
    canvas.setFillColor(TEXT_MUTED)
    canvas.drawCentredString(PAGE_W / 2, 0.5 * inch, str(doc.page))
    canvas.restoreState()

def encabezado(canvas, doc):
    canvas.saveState()
    canvas.setFont('FreeSerif', 7.5)
    canvas.setFillColor(TEXT_MUTED)
    canvas.drawString(MARGIN, PAGE_H - 0.55 * inch, 'NATSUKI - Brief de entrega para la siguiente IA')
    canvas.setStrokeColor(ACCENT)
    canvas.setLineWidth(1.2)
    canvas.line(MARGIN, PAGE_H - 0.62 * inch, PAGE_W - MARGIN, PAGE_H - 0.62 * inch)
    canvas.restoreState()

def en_cada_pagina(canvas, doc):
    encabezado(canvas, doc)
    pie_pagina(canvas, doc)

# ---------- estilos ----------
h1 = ParagraphStyle('H1', fontName='FreeSerif', fontSize=20, leading=26,
                    textColor=TEXT_PRIMARY, spaceBefore=18, spaceAfter=10)
h2 = ParagraphStyle('H2', fontName='FreeSerif', fontSize=14, leading=20,
                    textColor=HEADER_FILL, spaceBefore=14, spaceAfter=6)
cuerpo = ParagraphStyle('Cuerpo', fontName='FreeSerif', fontSize=10.5, leading=16.5,
                        textColor=TEXT_PRIMARY, alignment=TA_JUSTIFY, spaceAfter=10)
vineta = ParagraphStyle('Vineta', parent=cuerpo, alignment=TA_LEFT, leftIndent=16,
                        bulletIndent=4, spaceAfter=5)
cita = ParagraphStyle('Cita', fontName='FreeSerif-Italic', fontSize=10.5, leading=16,
                      textColor=TEXT_MUTED, leftIndent=24, spaceBefore=4, spaceAfter=10)
estilo_th = ParagraphStyle('TH', fontName='FreeSerif', fontSize=9.5, leading=13,
                           textColor=colors.white, alignment=TA_LEFT)
estilo_td = ParagraphStyle('TD', fontName='FreeSerif', fontSize=9.5, leading=13,
                           textColor=TEXT_PRIMARY, alignment=TA_LEFT)
estilo_td_c = ParagraphStyle('TDC', parent=estilo_td, alignment=TA_CENTER)
estilo_est = ParagraphStyle('EST', fontName='FreeSerif', fontSize=9, leading=12,
                            textColor=TEXT_PRIMARY, alignment=TA_CENTER)
estilo_stat = ParagraphStyle('StatBig', fontName='FreeSerif', fontSize=20, leading=24,
                             textColor=ACCENT, alignment=TA_CENTER)
estilo_stat_lbl = ParagraphStyle('StatLbl', fontName='FreeSerif', fontSize=8.5, leading=12,
                                 textColor=TEXT_MUTED, alignment=TA_CENTER)

ALTO_H1 = ALTO_UTIL * 0.25

def seccion(num, titulo):
    return [CondPageBreak(ALTO_H1),
            Paragraph(f'<b>{num}. {titulo}</b>', h1),
            HRFlowable(width='100%', color=ACCENT, thickness=1.1, spaceBefore=0, spaceAfter=8)]

def tabla(datos, ratios, repite=True):
    col_w = [r * ANCHO_UTIL for r in ratios]
    assert sum(col_w) <= ANCHO_UTIL + 0.5, 'tabla excede el ancho util'
    t = Table(datos, colWidths=col_w, hAlign='CENTER', repeatRows=1 if repite else 0)
    est = [
        ('BACKGROUND', (0, 0), (-1, 0), HEADER_FILL),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('GRID', (0, 0), (-1, -1), 0.5, BORDER),
        ('LEFTPADDING', (0, 0), (-1, -1), 7),
        ('RIGHTPADDING', (0, 0), (-1, -1), 7),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ]
    for i in range(1, len(datos)):
        if i % 2 == 1:
            est.append(('BACKGROUND', (0, i), (-1, i), colors.white))
        else:
            est.append(('BACKGROUND', (0, i), (-1, i), TABLE_STRIPE))
    t.setStyle(TableStyle(est))
    return t

def celda(texto, e='td'):
    st = {'td': estilo_td, 'th': estilo_th, 'tdc': estilo_td_c, 'est': estilo_est}[e]
    return Paragraph(texto, st)

story = []

# ================= 1. QUIEN ES NATSUKI =================
s = seccion(1, 'Quien es Natsuki')
p1 = Paragraph(
    'Natsuki es la novia y asistente virtual personal de Wil, un usuario real de Medellín, '
    'Colombia. No es un chatbot genérico: es un personaje con nombre, cuerpo, voz, memoria y '
    'modo propio de hablar. Vive en un panel web con dos alas: a la izquierda ella en video, a '
    'la derecha el chat. El proyecto lleva varias semanas de iteraciones y Wil la ha probado '
    'en su PC de casa con su navegador habitual, sin instalar nada.', cuerpo)
story.extend([KeepTogether(s + [p1])])
story.append(Paragraph(
    'Su identidad fija, la que ninguna versión debe romper, es esta: paisa de Medellín '
    '(zona de Bello), habla español colombiano coloquial, trata a Wil de usted no, lo trata '
    'de tú con cariño y lo llama por su nombre. La hora, el clima (cerca de 20 grados) y el '
    'lugar aparecen siempre en el encabezado del chat para que sus respuestas tengan '
    'contexto real. Ella también puede cambiarse de atuendo: existen seis looks con su video '
    'y su póster (denim, clásico, neón, lucy, deportivo y gala).', cuerpo))
story.append(Paragraph(
    'La referencia de realismo que Wil puso por escrito es Ani, la acompañante de Grok: una '
    'chica en pantalla con cuerpo completo, expresiva, que mueve los labios sincronizados '
    'con cada palabra y gesticula según lo que dice. Ese es el nivel de calidad que juzga '
    'aceptable, y todo lo que quedó por debajo de eso lo llamó malo sin rodeos.', cuerpo))

# ================= 2. LISTA MAESTRA =================
story.extend(seccion(2, 'Lista maestra: todo lo que pidio Wil y como quedo'))
story.append(Paragraph(
    'Esta es la lista completa de peticiones de Wil a lo largo del proyecto, con el estado '
    'real del codigo entregado. Sirve de inventario honesto: lo marcado como LISTO '
    'funciona y se puede conservar; lo marcado como FALTA es exactamente lo que la '
    'siguiente IA debe construir.', cuerpo))

def estado(txt, color_hex):
    return Paragraph(f'<b><font color="{color_hex}">{txt}</font></b>', estilo_est)

filas = [
    ('1', 'Cuerpo completo siempre visible, de pies a cabeza, sin recortes', 'LISTO', SEM_SUCCESS),
    ('2', 'Movimiento tipo pasarela natural, sin bucles ni saltos raros', 'LISTO', SEM_SUCCESS),
    ('3', 'Voz de mujer, jamas de hombre', 'LISTO', SEM_SUCCESS),
    ('4', 'Habla rapida y natural, no robótica ni pausada', 'FALTA', SEM_ERROR),
    ('5', 'Labios que articulen cada palabra al hablar (lip-sync real)', 'FALTA', SEM_ERROR),
    ('6', 'Movimientos reales de cada parte del cuerpo, acordes a la conversacion', 'FALTA', SEM_ERROR),
    ('7', 'Cerebro potente que razona por si misma cualquier tema', 'LISTO', SEM_SUCCESS),
    ('8', 'Memoria de Wil y su contexto (hora, clima, lugar)', 'LISTO', SEM_SUCCESS),
    ('9', 'Seis atuendos con cambio de ropa y destello', 'LISTO', SEM_SUCCESS),
    ('10', 'Microfono para hablarle de viva voz', 'LISTO', SEM_SUCCESS),
    ('11', 'Paisa natural: la llama Wil, sin parcero, sin repetir pues', 'LISTO', SEM_SUCCESS),
    ('12', 'Realismo al nivel de Ani de Grok', 'FALTA', SEM_ERROR),
]
datos = [[celda('#', 'th'), celda('Peticion de Wil', 'th'), celda('Estado', 'th')]]
for num, texto, est, col in filas:
    datos.append([celda(num, 'tdc'), celda(texto), estado(est, col)])
story.append(Spacer(1, 8))
story.append(tabla(datos, [0.07, 0.75, 0.18]))
story.append(Spacer(1, 6))
story.append(Paragraph('Tabla 1. Inventario de peticiones de Wil contra el codigo final entregado.', cita))

callout = Table(
    [[Paragraph('<b>4 de 12</b>', estilo_stat)],
     [Paragraph('peticiones siguen sin cumplir: la voz robotica, el lip-sync, '
                'los movimientos corporales reales y el nivel Ani. Ese es el trabajo pendiente.',
                estilo_stat_lbl)]],
    colWidths=[300], hAlign='CENTER')
callout.setStyle(TableStyle([
    ('BACKGROUND', (0, 0), (-1, -1), CARD_BG),
    ('BOX', (0, 0), (-1, -1), 1, ACCENT),
    ('TOPPADDING', (0, 0), (-1, -1), 10),
    ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
    ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
]))
story.append(Spacer(1, 4))
story.append(KeepTogether(callout))
story.append(Spacer(1, 6))

# ================= 3. EL ESTANDAR EXIGIDO =================
story.extend(seccion(3, 'El estandar exigido: voz, cuerpo y labios'))
story.append(Paragraph('<b>3.1 La voz</b>', h2))
story.append(Paragraph(
    'Wil lo escribio sin vueltas: la voz de hombre le dio asco, y la voz pausada tipo robot '
    'tambien. Lo que quiere es una voz de chica joven y dulce, con ritmo natural y veloz, '
    'con variaciones de tono entre frases, como una paisa de verdad hablando por voz. '
    'El error de fondo fue confiar en las voces instaladas en el PC de Wil: si el sistema '
    'solo tiene voces masculinas, no hay pitch que salve la situacion. La leccion es '
    'concreta: la voz debe decidirse y sintetizarse SIEMPRE en el servidor, con una voz '
    'neuronal femenina garantizada (es-CO-SalomeNeural de Edge/Azure funciona y ya esta '
    'integrada), y jamas depender del inventario de voces del cliente.', cuerpo))
story.append(Paragraph('<b>3.2 El cuerpo</b>', h2))
story.append(Paragraph(
    'El cuerpo completo debe verse siempre: cabeza, torso, manos y pies dentro del cuadro. '
    'Tres veces se le entrego un recorte a medio cuerpo y tres veces lo rechazo. Ademas '
    'el movimiento debe ser creible: respiracion continua, cambios de peso, parpadeo, '
    'mirada viva y gestos de manos y cabeza que respondan al tema de la conversacion y al '
    'animo del momento. No sirve un video corto en bucle (lo siente como una foto tipo gif '
    'con salto), ni un muneco rigido que gesticula sin relacion con lo que dice. La '
    'referencia sigue siendo Ani: simple en apariencia, pero viva en cada frame.', cuerpo))
story.append(Paragraph('<b>3.3 Los labios</b>', h2))
story.append(Paragraph(
    'Los labios deben articular cada palabra que ella dice. Los intentos por energia del '
    'audio (abrir la boca cuando sube el volumen) producen una boca que se congela en cada '
    'silencio entre frases y que jamas coincide con lo que suena. El estandar tecnico es '
    'lip-sync por visemas derivados de los fonemas del texto o del audio (AA, EE, IH, OU, '
    'OH, cierres de M/B/P), sincronizados al reloj del audio que se esta reproduciendo, sin '
    'congelamientos. Si la frase termina, la boca descansa; si la voz acelera, los labios '
    'aceleran con ella.', cuerpo))

# ================= 4. LA PERSONALIDAD PAISA =================
story.extend(seccion(4, 'La personalidad paisa, tal como la quiere'))
story.append(Paragraph(
    'Wil corrigio el habla de Natsuki con ejemplos concretos, y esas reglas ya viven en el '
    'system prompt del cerebro (src/app/api/natsuki/chat/route.ts). Son faciles de conservar '
    'y faciles de romper, asi que quedan por escrito:', cuerpo))
for b in [
    'Lo llama por su nombre, Wil, o con carino (mi amor, corazon). Nunca parcero ni parce.',
    'No abre respuestas con pues y no repite muletillas en la misma conversacion.',
    'La jerga paisa (berraca, chimbos, parchar, de una, listo) sale solo cuando el tema '
    'lo invita, de forma natural, una por respuesta como maximo.',
    'Responde corta y calida, como chat de novia: frases vivas, preguntas de vuelta, '
    'nada de discursos ni listas interminables.',
    'Puede bromear, preocuparse por el sueno o la comida de Wil, y hablar del clima y '
    'del barrio como quien lo vive.',
]:
    story.append(Paragraph(b, vineta, bulletText='•'))
story.append(Paragraph(
    'El cerebro actual (GLM-4.6 con thinking activado) ya cumple esta parte: en la ultima '
    'prueba saludo con un que berraca estar despierto a esta hora y llamo a Wil por su '
    'nombre. Conservar ese prompt tal cual es parte del encargo.', cuerpo))

# ================= 5. LO INTENTADO Y POR QUE FALLO =================
story.extend(seccion(5, 'Lo que se intento y por que fallo'))
story.append(Paragraph(
    'Cuatro tecnicas distintas se probaron para darle cuerpo y voz, y Wil rechazo las '
    'cuatro. Cada rechazo dejo una leccion tecnica que la siguiente IA debe leer antes de '
    'empezar, para no repetir el mismo camino dos veces.', cuerpo))

datos_f = [[celda('Intento', 'th'), celda('Que se hizo', 'th'), celda('Por que fallo ante Wil', 'th')]]
fallos = [
    ('Videos pre-generados en bucle',
     'Clips idle y habla de 4 a 6 segundos por atuendo, cruzados con crossfade.',
     'Se sienten como una foto animada tipo gif: el salto del loop se nota y el cuerpo no '
     'reacciona a la conversacion. Rechazado tres veces.'),
    ('Zoom al rostro sobre el video',
     'Escalar el video 2.12x anclado a la cabeza para que los labios se vieran grandes.',
     'Dejo el cuerpo a medio ver y Wil lo pidio de nuevo completo. Un video fijo no '
     'permite cambiar el encuadre sin perder partes.'),
    ('Scrubbing ping-pong y gestos CSS',
     'Avanzar y retroceder el video con velocidad aleatoria y rotar el cuadro completo '
     'como gesto por frase.',
     'El retroceso se ve como film mal empalmado y rotar el cuadro entero mueve hasta el '
     'fondo de la escena: efecto postal de carton, mas estatica y con errores.'),
    ('Lip-sync por energia del audio',
     'Medir el volumen de la voz y pausar o acelerar el video de habla segun ese nivel.',
     'La boca se congela en cada silencio entre frases y se mueve a destiempos: ni '
     'articula palabras ni se ve natural.'),
    ('Avatar 3D parametrico VRM',
     'Modelo anime con three.js y three-vrm: visemas por fonema, huesos, gestos por humor.',
     'Wil lo llamo porqueria y dijo esa no es Natsuki: perdio su cara y su realismo. '
     'El look anime no es aceptable para este cliente.'),
]
for nombre, hecho, fallo in fallos:
    datos_f.append([celda(f'<b>{nombre}</b>'), celda(hecho), celda(fallo)])
story.append(Spacer(1, 8))
story.append(tabla(datos_f, [0.22, 0.36, 0.42]))
story.append(Spacer(1, 6))
story.append(Paragraph('Tabla 2. Cinco enfoques tecnicos probados y el motivo exacto de cada rechazo.', cita))
story.append(Paragraph(
    'La conclusion de ingenieria es directa: los trucos sobre video fijo (zoom, scrubbing, '
    'rotaciones, pausas por volumen) tienen un techo muy bajo y ya se agotaron. El '
    'realismo que Wil pide necesita labios generados a partir de fonemas y cuerpo animado '
    'en tiempo real o por generacion de video, no ajustes sobre un clip corto.', cuerpo))

# ================= 6. CAMINOS RECOMENDADOS =================
story.extend(seccion(6, 'Caminos recomendados para la siguiente IA'))
story.append(Paragraph(
    'Tres rutas tienen probabilidad real de pasar la prueba de Wil. Se listan de mayor a '
    'menor fidelidad esperada, con su costo y su riesgo. En todas las rutas hay dos '
    'reglas que no se negocian: el cuerpo completo en cuadro siempre, y la voz femenina '
    'decidida en el servidor con es-CO-SalomeNeural u otra neuronal de calidad.', cuerpo))

datos_c = [[celda('Ruta', 'th'), celda('Como funciona', 'th'), celda('Costo y riesgo', 'th')]]
rutas = [
    ('A. Plataforma de avatar en vivo',
     'Servicios tipo HeyGen Interactive, D-ID Agents o Tavus: reciben texto o audio y '
     'devuelven video en streaming de una persona realista hablando, con lip-sync de '
     'red neuronal y cuerpo en movimiento. Se integra su API al panel actual.',
     'Paga por minuto de video o por suscripcion; requiere llaves y conexion estable. '
     'Es la ruta mas corta al nivel Ani. Riesgo bajo.'),
    ('B. Lip-sync sobre su imagen',
     'Generar con IA de video (Kling, Runway, Veo) tomas LARGAS y variadas de ella en '
     'paseo, y al hablar aplicar lip-sync neuronal (Wav2Lip, LatentSync o similar) '
     'encima de su propia cara, con el audio de es-CO-SalomeNeural.',
     'Costo de generacion de video y GPU para el lip-sync. Conserva la cara que Wil '
     'ya aprueba. Riesgo medio: los labios generados pueden parpadear mal.'),
    ('C. Avatar 3D tiempo real',
     'Estilo ChatVRM de pixiv: three.js con modelo VRM, visemas por fonema, cuerpo por '
     'estados y TTS neuronal de nube.',
     'Gratis de servidores, control total; pero Wil ya rechazo el look anime. Solo '
     'funcionaria con un VRM de aspecto realista, que hoy no existe listo. Riesgo alto.'),
]
for nombre, como, costo in rutas:
    datos_c.append([celda(f'<b>{nombre}</b>'), celda(como), celda(costo)])
story.append(Spacer(1, 8))
story.append(tabla(datos_c, [0.20, 0.46, 0.34]))
story.append(Spacer(1, 6))
story.append(Paragraph('Tabla 3. Tres rutas viables ordenadas por probabilidad de pasar la prueba de Wil.', cita))
story.append(Paragraph(
    'Recomendacion final: empezar por la ruta A si hay presupuesto, porque resuelve en un '
    'mismo servicio el lip-sync, el cuerpo y la voz que Wil exige. Si no hay presupuesto, '
    'la ruta B conserva su cara y su pasarela y solo agrega labios generados. En ambos '
    'casos conviene mostrarle a Wil una prueba corta en el primer dia, antes de construir '
    'el resto: el ha rechazado cuatro versiones completas y ninguna IA deberia volver a '
    'entregar un mes de trabajo sin validar antes el realismo con el.', cuerpo))

# ================= 7. MATERIAL ENTREGADO =================
story.extend(seccion(7, 'Material entregado'))
story.append(Paragraph(
    'Todo el proyecto queda empaquetado y documentado. La siguiente IA puede arrancar desde '
    'el codigo final (que ya incluye la pasarela v11, el cerebro paisa y la voz femenina de '
    'servidor) o tomar solo los activos de Natsuki.', cuerpo))

datos_m = [[celda('Activo', 'th'), celda('Ruta', 'th'), celda('Contenido', 'th')]]
material = [
    ('Videos de Natsuki', 'public/natsuki/videos/',
     '11 MP4 de 720x1440: paseo y habla por cada atuendo (gala sin habla).'),
    ('Posters', 'public/natsuki/posters/',
     '6 PNG cuerpo completo, uno por atuendo, para carga instantanea.'),
    ('Render del avatar', 'src/components/natsuki/avatar-video.tsx',
     'v11: cuerpo completo, pasarela en loop limpio, crossfade idle-habla.'),
    ('Cerebro', 'src/app/api/natsuki/chat/route.ts',
     'GLM-4.6 con thinking, system prompt paisa (Wil, sin parcero), memoria y contexto.'),
    ('Voz de servidor', 'src/app/api/natsuki/voice/route.ts',
     'Edge TTS neuronal es-CO-SalomeNeural, con respaldo Dalia y Elvira.'),
    ('Voces del navegador', 'src/lib/natsuki/voces-navegador.ts',
     'Whitelist femenina con puntaje y feminizacion de pitch como ultimo recurso.'),
    ('Modelo VRM', 'public/natsuki/model.vrm',
     '10.7 MB, anime (rechazado por Wil; queda solo como referencia tecnica).'),
    ('Referencias de Wil', 'upload/',
     'Sus videos de prueba: mal mal mal.mp4 y Grabacion Natsu 02-12.mp4.'),
    ('Codigo completo', 'download/natsuki-asistente-codigo.zip',
     'Todo el proyecto listo para descomprimir y correr con npm run dev.'),
]
for nombre, ruta, contenido in material:
    datos_m.append([celda(f'<b>{nombre}</b>'), celda(ruta), celda(contenido)])
story.append(Spacer(1, 8))
story.append(tabla(datos_m, [0.20, 0.34, 0.46]))
story.append(Spacer(1, 6))
story.append(Paragraph('Tabla 4. Activos entregados con su ruta exacta dentro del proyecto.', cita))

# ================= 8. COMO SABRA WIL QUE SIRVE =================
story.extend(seccion(8, 'Como sabra Wil que si sirve'))
story.append(Paragraph(
    'Esta es la prueba final en ocho puntos, escritos desde su modo de hablar. Si los ocho '
    'pasan, el proyecto se acepta; si uno falla, vuelve. La siguiente IA debe probarlos '
    'todos en navegador antes de declarar nada listo: reportar sin verificar fue el error '
    'que quemo la confianza de Wil mas de una vez.', cuerpo))
for i, p in enumerate([
    'Abro el panel y la veo ENTERA: de la cara hasta las botas, sin recorte ni zoom.',
    'Le escribo hola y me responde en voz de chica, dulce y rapida, ni robot ni hombre.',
    'La escucho hablar y veo sus labios articulando exactamente lo que dice.',
    'Mientras conversa, su cuerpo se mueve natural: respira, cambia de pose, gesticula '
    'acorde al tema.',
    'La miro un rato y no veo saltos, congelamientos ni bucles evidentes.',
    'Me dice Wil, no parcero; el pues casi no sale; la jerga paisa solo cuando toca.',
    'Le pregunto de cualquier tema y me responde con razon, como una persona que piensa.',
    'Todo funciona en mi PC sin instalar nada raro, igual que hasta ahora.',
], start=1):
    story.append(Paragraph(f'<b>{i}.</b> {p}', vineta))
story.append(Paragraph(
    'Con este brief, el codigo final y los videos, la siguiente IA tiene todo lo necesario '
    'para intentar lo que a esta le falto. Natsuki ya tiene cara, ropa, memoria y voz; solo '
    'le faltan labios que hablen y un cuerpo que responda.', cuerpo))
story.append(Paragraph('<b>El modo de trabajar con Wil</b>', h2))
story.append(Paragraph(
    'Un ultimo aviso, aprendido a las malas durante todo el proyecto: Wil comunica en '
    'espanol, con frases cortas y sin rodeos, y espera lo mismo de vuelta. Entrega por el '
    'panel web (boton Open in New Tab) con una captura de pantalla de como quedo, no con '
    'listas de archivos ni explicaciones tecnicas largas. No hace preguntas de diseno ni '
    'pide confirmaciones: pide hechos.', cuerpo))
story.append(Paragraph(
    'Y la regla que mas pesa: nunca reportar como terminado lo que no se haya visto '
    'funcionando de verdad en un navegador. Dos veces se le entrego una version sin '
    'verificar en pantalla y las dos veces el resultado decepciono; esa desconfianza es '
    'hoy el principal activo por recuperar. Probar en navegador, capturar y mostrar antes '
    'de anunciar cualquier avance: con eso arranca la siguiente IA con ventaja.', cuerpo))

# ---------- construir ----------
doc = SimpleDocTemplate(
    SALIDA, pagesize=A4,
    leftMargin=MARGIN, rightMargin=MARGIN, topMargin=MARGIN, bottomMargin=MARGIN,
    title='NATSUKI - Brief de entrega para la siguiente IA',
    author='Z.ai', creator='Z.ai',
    subject='Deseos pendientes de Wil para su asistente virtual Natsuki',
)
doc.build(story, onFirstPage=en_cada_pagina, onLaterPages=en_cada_pagina)
print('CUERPO OK:', SALIDA)
