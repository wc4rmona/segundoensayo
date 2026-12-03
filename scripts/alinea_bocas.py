# Alinea las variantes de boca/ojos con la cara EXACTA de cada base de Natsuki
# y produce OVERLAYS RGBA listos para componer en el navegador:
#   public/natsuki/bases/<outfit>-boca-overlay.png  → labios abiertos (habla)
#   public/natsuki/bases/<outfit>-ojos-overlay.png  → ojos cerrados (parpadeo)
# Técnica: FaceMesh (MediaPipe) detecta el rostro en base/variante; con los
# puntos ESTABLES (ojos+nariz, que no cambian al abrir la boca) se estima una
# transformación de similitud de la variante al marco de la base; la variante
# se re-warp y se recorta con máscara de plumas alrededor de los labios/ojos
# DETECTADOS EN LA BASE. El navegador solo pinta base + overlay con alpha.
import os
import numpy as np
import cv2
import mediapipe as mp

BASES = "/home/z/my-project/public/natsuki/bases"
OUTFITS = ["denim", "clasico", "neon", "lucy", "deportivo", "gala"]

# índices FaceMesh reales de los LABIOS (externos + internos)
LIPS = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 185, 40, 39, 37, 0, 267,
        269, 270, 409, 308, 324, 318, 402, 317, 14, 87, 178, 88, 78, 95, 191, 80,
        81, 82, 13, 312, 311, 310, 415]
# puntos ESTABLES para ajustar la similitud (ojos + cejas + nariz + frente)
OJOS = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246,
        362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398,
        105, 66, 107, 336, 296, 334, 168, 6, 197, 195, 5, 10, 151, 9, 8]
# SOLO los anillos de los ojos (máscara del parpadeo, sin cejas ni nariz)
ANILLOS_OJOS = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 246, 161, 160, 159, 158, 157,
                362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 398, 384, 385, 386, 387, 388]
MASCARA_DILATAR = 31      # px alrededor de labios
MASCARA_BLUR = 25
OJOS_DILATAR = 16
OJOS_BLUR = 13

mesh = mp.solutions.face_mesh.FaceMesh(
    static_image_mode=True, max_num_faces=1, refine_landmarks=True,
    min_detection_confidence=0.25, min_tracking_confidence=0.25,
)
haar = None

PDETECT = mp.solutions.face_detection.FaceDetection(
    model_selection=0, min_detection_confidence=0.15
)

def caja_rostro(im_rgb):
    """Puntos de referencia del rostro con BlazeFace (ve rostros aunque los
    ojos estén cerrados). Devuelve [ojo_der, ojo_izq, nariz, boca] en px."""
    r = PDETECT.process(im_rgb)
    if not r.detections:
        return None
    kps = r.detections[0].location_data.relative_keypoints
    h, w = im_rgb.shape[:2]
    return np.array(
        [[kps[i].x * w, kps[i].y * h] for i in range(4)], dtype=np.float32
    )

def caja_de_landmarks(lm):
    """Caja del rostro según el óvalo de FaceMesh (puntos 0-467)."""
    ovalo = lm[[10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288,
                397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136,
                172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]]
    x0, y0 = ovalo.min(axis=0)
    x1, y1 = ovalo.max(axis=0)
    return np.array([x0, y0, x1 - x0, y1 - y0], dtype=np.float32)

def puntos(im_rgb):
    # FaceMesh ve mejor la cara con un recorte del tercio superior (a cuerpo
    # completo el rostro es pequeño y falla la detección). Detecta en el
    # recorte y mapea los puntos de vuelta a coordenadas completas.
    h, w = im_rgb.shape[:2]
    rec = im_rgb[: int(h * 0.42), :]
    r = mesh.process(rec)
    if not r.multi_face_landmarks:
        return None
    lm = r.multi_face_landmarks[0].landmark
    return np.array([[p.x * w, p.y * (h * 0.42)] for p in lm], dtype=np.float32)

def conv_shull(mask_pts, shape, dilate, blur):
    hull = cv2.convexHull(mask_pts.astype(np.int32))
    m = np.zeros(shape[:2], dtype=np.uint8)
    cv2.fillConvexPoly(m, hull, 255)
    m = cv2.dilate(m, np.ones((dilate, dilate), np.uint8))
    m = cv2.GaussianBlur(m, (blur * 2 + 1, blur * 2 + 1), 0)
    return m

def overlay(base_rgb, var_rgb, base_lm, var_lm, pts_mascara, dilate, blur, ruta):
    """Overlay desde una variante (boca abierta): similitud variante→base con
    los puntos estables (ojos+cejas+nariz+frente) de FaceMesh en ambas."""
    M, _ = cv2.estimateAffinePartial2D(var_lm[OJOS], base_lm[OJOS], method=cv2.LMEDS)
    if M is None:
        return False
    warp = cv2.warpAffine(var_rgb, M, (base_rgb.shape[1], base_rgb.shape[0]),
                          flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
    masc = conv_shull(base_lm[pts_mascara], base_rgb.shape, dilate, blur)
    rgba = np.dstack([warp, masc])
    cv2.imwrite(ruta, cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA))
    return True

def ojos_procedural(base_rgb, base_lm, ruta):
    """Parpadeo PROCEDURAL: estira la piel real de encima de cada ojo hacia
    abajo hasta tapar la apertura ocular (párpado cerrado con textura real,
    alineación perfecta por usar los landmarks de la propia base)."""
    ANILLO_DER = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246]
    ANILLO_IZQ = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398]
    H, W = base_rgb.shape[:2]
    lienzo = np.zeros((H, W, 3), dtype=np.uint8)
    masc = np.zeros((H, W), dtype=np.uint8)
    for anillo in (ANILLO_DER, ANILLO_IZQ):
        p = base_lm[anillo]
        x0, y0 = p.min(axis=0).astype(int)
        x1, y1 = p.max(axis=0).astype(int)
        pad_x = max(4, int((x1 - x0) * 0.14))
        alto_ojo = max(6, y1 - y0)
        ax0, ax1 = max(0, x0 - pad_x), min(W, x1 + pad_x)
        ay0, ay1 = max(0, y0 - 2), min(H, y1 + 3)
        alto = ay1 - ay0
        # tira de mejilla PURA (más abajo del sombreado bajo el ojo) estirada
        # hacia arriba hasta tapar la apertura ocular
        sy0 = min(H - 4, y1 + 2 + int(alto_ojo * 0.45))
        sy1 = min(H, sy0 + int(alto_ojo * 1.2))
        tira = base_rgb[sy0:sy1, ax0:ax1].copy()
        if tira.shape[0] < 4:
            return False
        parche = cv2.resize(tira, (ax1 - ax0, alto), interpolation=cv2.INTER_LANCZOS4)
        parche = cv2.GaussianBlur(parche, (5, 5), 0)
        # pestañas: línea sutil oscura en el BORDE INFERIOR del párpado
        borde = max(2, int(alto * 0.20))
        zona = parche[-borde:].astype(np.float32)
        parche[-borde:] = (zona * 0.84).astype(np.uint8)
        parche = cv2.GaussianBlur(parche, (5, 5), 0)
        lienzo[ay0:ay1, ax0:ax1] = parche
        # rampa horizontal: los bordes IZQ/DER del parche se funden (sin costura)
        ancho = ax1 - ax0
        rampa = np.ones(ancho, dtype=np.float32)
        margen = max(3, int(ancho * 0.22))
        rampa[:margen] = np.linspace(0, 1, margen)
        rampa[-margen:] = np.linspace(1, 0, margen)
        # máscara con forma de almendra tapando el ojo
        cx, cy = (ax0 + ax1) / 2, (ay0 + ay1) / 2
        rx = (ax1 - ax0) / 2 * 1.02
        ry = alto / 2 * 1.12
        el = np.zeros((H, W), dtype=np.uint8)
        cv2.ellipse(el, (int(cx), int(cy)), (max(3, int(rx)), max(3, int(ry))),
                    0, 0, 360, 255, -1)
        el = cv2.GaussianBlur(el, (11, 11), 0)
        # la máscara del ojo se multiplica por la rampa horizontal del parche
        el[ay0:ay1, ax0:ax1] = (
            el[ay0:ay1, ax0:ax1].astype(np.float32) * rampa[None, :]
        ).astype(np.uint8)
        masc = np.maximum(masc, el)
    rgba = np.dstack([lienzo, masc])
    cv2.imwrite(ruta, cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA))
    return True

hechos = []
for outfit in OUTFITS:
    ruta = lambda t: os.path.join(BASES, f"{outfit}-{t}.png")
    if not os.path.exists(ruta("boca")):
        print(f"{outfit}: falta variante boca, se salta")
        continue
    base = cv2.cvtColor(cv2.imread(os.path.join(BASES, f"{outfit}.png")), cv2.COLOR_BGR2RGB)
    boca = cv2.cvtColor(cv2.imread(ruta("boca")), cv2.COLOR_BGR2RGB)
    ojos = cv2.cvtColor(cv2.imread(ruta("ojos")), cv2.COLOR_BGR2RGB)
    lm_b, lm_m = puntos(base), puntos(boca)
    if lm_b is None or lm_m is None:
        print(f"{outfit}: detección insuficiente (base={lm_b is not None} boca={lm_m is not None})")
        continue
    ok1 = overlay(base, boca, lm_b, lm_m, LIPS, MASCARA_DILATAR, MASCARA_BLUR,
                  os.path.join(BASES, f"{outfit}-boca-overlay.png"))
    ok2 = ojos_procedural(base, lm_b,
                          os.path.join(BASES, f"{outfit}-ojos-overlay.png"))
    # control visual: composición al 65% de boca + 100% ojos
    comp = base.copy()
    if ok1:
        ov = cv2.imread(os.path.join(BASES, f"{outfit}-boca-overlay.png"), cv2.IMREAD_UNCHANGED)
        ov = cv2.cvtColor(ov, cv2.COLOR_BGRA2RGBA)
        a = (ov[:, :, 3:4].astype(np.float32) / 255.0) * 0.65
        comp = (comp.astype(np.float32) * (1 - a) + ov[:, :, :3].astype(np.float32) * a).astype(np.uint8)
    if ok2:
        ov2 = cv2.imread(os.path.join(BASES, f"{outfit}-ojos-overlay.png"), cv2.IMREAD_UNCHANGED)
        ov2 = cv2.cvtColor(ov2, cv2.COLOR_BGRA2RGBA)
        a2 = ov2[:, :, 3:4].astype(np.float32) / 255.0
        comp = (comp.astype(np.float32) * (1 - a2) + ov2[:, :, :3].astype(np.float32) * a2).astype(np.uint8)
    cara = comp[60:520, 200:570]
    cv2.imwrite(f"/home/z/my-project/scripts/tmp-v8/comp-{outfit}.png", cv2.cvtColor(cara, cv2.COLOR_RGB2BGR))
    print(f"{outfit}: boca={'OK' if ok1 else 'FAIL'} ojos={'OK' if ok2 else 'FAIL'}")
    if ok1 and ok2:
        hechos.append(outfit)

print("LISTO:", hechos)
