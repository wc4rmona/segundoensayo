# -*- coding: utf-8 -*-
"""SPY · Mapa de Gatillos — la tarjeta 'El Combustible' convertida en gráfico.
Zonas = cadena 29-oct real del usuario. Trayectoria = ilustrativa (didáctica).
Gatillos = barrido + fallo (capa 4 del protocolo)."""
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.font_manager as fm
import matplotlib.pyplot as plt
from matplotlib.patches import FancyArrowPatch

# ---------- fuentes ----------
for f in ["/usr/share/fonts/truetype/english/Carlito-Regular.ttf",
          "/usr/share/fonts/truetype/english/Carlito-Bold.ttf",
          "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]:
    try: fm.fontManager.addfont(f)
    except Exception as e: print("font skip:", f, e)
plt.rcParams["font.sans-serif"] = ["Carlito", "DejaVu Sans"]
plt.rcParams["axes.unicode_minus"] = False

# ---------- paleta serie de desk ----------
BG, PANEL, GRID = "#0F172A", "#1E293B", "#293548"
TXT, MUT = "#F1F5F9", "#94A3B8"
UP, DOWN = "#34D399", "#F87171"
BLUE, PINK, AMB, GRAY = "#60A5FA", "#F472B6", "#FBBF24", "#94A3B8"

N = 78  # velas de 5 min · 9:30-16:00

def gen_path(waypoints, seed=7):
    rng = np.random.default_rng(seed)
    xs = np.arange(N)
    c = np.interp(xs, [w[0] for w in waypoints], [w[1] for w in waypoints])
    c += rng.normal(0, .05, N)
    o = np.empty(N); o[0] = c[0] + .08
    for i in range(1, N): o[i] = c[i-1] + rng.normal(0, .06)
    wu = np.abs(rng.normal(.10, .07, N)); wd = np.abs(rng.normal(.10, .07, N))
    h = np.maximum(o, c) + wu; l = np.minimum(o, c) - wd
    return o, h, l, c

wp = [(0,770.8),(3,771.7),(7,772.2),(10,771.3),(14,770.4),(18,769.9),
      (21,769.5),(23,769.05),(27,771.5),(31,773.2),(34,774.4),(37,774.7),
      (40,772.4),(42,771.2),(46,770.6),(50,771.8),(53,771.2),(56,770.2),
      (60,766.9),(63,766.0),(66,765.7),(69,766.3),(73,766.9),(77,766.6)]
o, h, l, c = gen_path(wp)

# overrides: velas guionizadas (los eventos)
ov = {
 24:(768.80,768.95,768.22,769.45),   # BARRIDO imán 769 (mecha larga abajo, cierra de vuelta encima)
 25:(769.45,770.55,769.35,770.35),   # confirmación → ENTRA ①
 38:(774.60,775.45,774.00,774.35),   # FADE muro 775 (mecha arriba, cierra dentro) → ENTRA ②
 39:(774.35,774.55,772.75,772.90),   # continuación
 58:(769.70,769.85,767.90,768.10),   # PERFORACIÓN cuerpo bajo 769
 59:(768.10,769.35,767.95,768.35),   # retest RECHAZADO → ENTRA ③
 60:(768.35,768.45,766.70,766.90),   # continuación
}
for i,(a,b,d,e) in ov.items():
    o[i],h[i],l[i],c[i] = a,b,d,e
    h[i]=max(h[i],o[i],c[i]); l[i]=min(l[i],o[i],c[i])

vol = 90 + 40*np.abs(np.random.default_rng(3).normal(0,1,N)) + 900*np.abs(c-o)
for i in (24,25,38,39,58,59,60): vol[i] *= 2.4
vol = vol * 1000

def candles(ax, x, o_, h_, l_, c_, w=0.72, lw=1.0):
    up = c_ >= o_
    col = np.where(up, UP, DOWN)
    ax.vlines(x, l_, h_, color=col, lw=lw, zorder=3)
    ax.bar(x, np.maximum(np.abs(c_-o_), .03), bottom=np.minimum(o_, c_),
           width=w, color=col, zorder=4, edgecolor="none")

# ---------- figura ----------
fig = plt.figure(figsize=(14, 9.6), constrained_layout=True, facecolor=BG)
gs = fig.add_gridspec(4, 2, height_ratios=[2.55, .40, 1.42, .12], hspace=.07, wspace=.05)
ax  = fig.add_subplot(gs[0, :]); axv = fig.add_subplot(gs[1, :], sharex=ax)
az  = fig.add_subplot(gs[2, 0]); bz = fig.add_subplot(gs[2, 1])
aft = fig.add_subplot(gs[3, :])

for a in (ax, axv, az, bz, aft):
    a.set_facecolor(BG)
    for s in a.spines.values(): s.set_visible(False)
    a.tick_params(colors=MUT, labelsize=8, length=0)

# ================= PANEL PRINCIPAL =================
x = np.arange(N)
ax.set_xlim(-1.5, 92); ax.set_ylim(756.2, 780.8)

# zonas (reales de la cadena 29-oct)
ax.axhspan(774.8, 775.4, color=DOWN, alpha=.13, zorder=1)
ax.axhspan(771.0, 772.2, color=DOWN, alpha=.10, zorder=1)
ax.axhspan(768.6, 769.4, color=BLUE, alpha=.13, zorder=1)
ax.axhspan(757.6, 758.5, color=UP,   alpha=.13, zorder=1)
ax.axhline(775,   color=DOWN, lw=1.4, alpha=.85, zorder=2)
ax.axhline(769,   color=BLUE, lw=1.4, alpha=.85, zorder=2)
ax.axhline(758,   color=UP,   lw=1.4, alpha=.85, zorder=2)
ax.axhline(776.65, color=BLUE, lw=.9, ls=(0,(5,4)), alpha=.55, zorder=2)
ax.axhline(761.96, color=BLUE, lw=.9, ls=(0,(5,4)), alpha=.55, zorder=2)
ax.axhline(778,   color=AMB,  lw=.9, ls=(0,(1,3)),  alpha=.6,  zorder=2)

candles(ax, x, o, h, l, c, w=.72, lw=.9)

# stop / objetivo visibles por gatillo (R:R dibujado)
seg = lambda y,x0,x1,col: ax.hlines(y, x0, x1, color=col, lw=1.2, ls=(0,(4,3)), alpha=.8, zorder=5)
seg(768.15, 26, 34, DOWN); ax.text(34.4, 768.15, "stop 768.1", color=DOWN, fontsize=7.2, va="center")
seg(774.85, 29, 37, UP);   ax.text(33.0, 775.10, "obj 774.8", color=UP, fontsize=7.2, va="bottom", ha="right")
seg(775.70, 39, 47, DOWN); ax.text(47.4, 775.70, "stop 775.7", color=DOWN, fontsize=7.2, va="center")
seg(769.50, 40, 50, UP);   ax.text(50.4, 769.50, "obj 769.5", color=UP, fontsize=7.2, va="center")
seg(769.90, 60, 68, DOWN); ax.text(68.4, 769.90, "stop 769.9", color=DOWN, fontsize=7.2, va="center")
seg(765.50, 61, 69, UP);   ax.text(69.4, 765.50, "obj 765.5 → 762", color=UP, fontsize=7.2, va="center")

# flechas de entrada + numeración
ax.scatter([25.5],[769.90], marker="^", s=110, color=UP, edgecolor=BG, linewidth=.8, zorder=6)
ax.scatter([38.5],[775.95], marker="v", s=110, color=DOWN, edgecolor=BG, linewidth=.8, zorder=6)
ax.scatter([59.5],[769.62], marker="v", s=110, color=DOWN, edgecolor=BG, linewidth=.8, zorder=6)
ax.text(25.5, 768.62, "①", ha="center", fontsize=12, color=UP, fontweight="bold")
ax.text(36.9, 776.55, "②", ha="center", fontsize=12, color=DOWN, fontweight="bold")
ax.text(58.3, 770.55, "③", ha="center", fontsize=12, color=DOWN, fontweight="bold")

# ficha compacta del gatillo ② (no tiene zoom)
ax.annotate("② FADE del muro: primer toque SIN FUERZA → se falia · entra 774.3 · stop 775.7 · obj 769.5",
    xy=(38.5,776.05), xytext=(6,777.9), fontsize=7.8, color=TXT, va="center",
    arrowprops=dict(arrowstyle="-", color=DOWN, lw=.8, alpha=.6))
# nota ④ en el piso
ax.text(38, 757.05, "④ SI LLEGA AL PISO 758: barrido + fallo = COMPRA (mismo patrón que ①) · "
        "perforación real = acelera ⚡748→743 · cambia el régimen",
        ha="center", fontsize=7.6, color="#A7F3D0")

# rótulos de zona (lado izquierdo despejado / derecha)
ax.text(58, 771.5, "ZONA DE GUERRA 771–772 · ~$74M de daily premium · NO SE OPERA DENTRO",
        fontsize=7.4, color="#FCA5A5", va="center")
ax.text(58, 775.55, "MURO CW 775", fontsize=7.6, color=DOWN, fontweight="bold", va="center")
ax.text(30, 769.66, "IMÁN 769", fontsize=7.6, color=BLUE, fontweight="bold", va="center")

# riel derecho
riel = [(774.85,"CW · MURO 775",DOWN,True),(776.65,"techo corral σ 776.65",BLUE,False),
        (778.15,"⚡ ruptura 778",AMB,False),(769.0,"IMÁN 769",BLUE,True),
        (761.96,"piso corral σ 761.96",BLUE,False),(758.0,"PW · PISO 758",UP,True)]
for y,t,col,b in riel:
    ax.text(79.0, y, t, fontsize=7.6, color=col, fontweight="bold" if b else "normal", va="center")

ax.set_yticks(range(758, 781, 2))
ax.set_xticks(range(0,79,12)); ax.set_xticklabels(["9:30","10:30","11:30","12:30","13:30","14:30","15:30"])
ax.grid(axis="y", color=GRID, lw=.5, alpha=.55)
ax.tick_params(labelbottom=True)
ax.set_title("Trayectoria ilustrativa de un día tipo — los NIVELES son los reales de tu cadena 29-oct",
             fontsize=8.5, color=MUT, loc="left", pad=4)

# ================= VOLUMEN =================
up = c >= o
cols = np.where(up, "#34D39955", "#F8717155")
axv.bar(x, vol/1e6, width=.72, color=cols, zorder=3)
for i in (24,25,38,58,59):
    axv.bar(x[i], vol[i]/1e6, width=.72, color=(UP if up[i] else DOWN), zorder=4)
axv.set_xlim(-1.5, 92); axv.set_ylim(0, 2.2)
axv.set_yticks([]); axv.set_xticks([])
axv.text(0, 1.85, "VOLUMEN · el barrido siempre deja huella (≥×1.5) — sin volumen, no hay gatillo",
         fontsize=7.8, color=MUT)

# ================= ZOOM ① =================
ia, ib = 21, 28
candles(az, x[ia:ib], o[ia:ib], h[ia:ib], l[ia:ib], c[ia:ib], w=.55, lw=1.3)
az.set_xlim(ia-.7, ib+3.6); az.set_ylim(766.9, 772.2)
az.axhline(769, color=BLUE, lw=1.1, alpha=.8)
az.axhspan(768.6, 769.4, color=BLUE, alpha=.10, zorder=1)
az.hlines(768.15, ia+.3, ib-.5, color=DOWN, lw=1.3, ls=(0,(4,3)))
az.text(ia+.5, 768.30, "stop 768.1", color=DOWN, fontsize=7.6, ha="left")
az.text(ia+.5, 771.45, "▲ obj 774.8", color=UP, fontsize=7.6)
az.scatter([25],[769.05], marker="^", s=120, color=UP, edgecolor=BG, linewidth=.8, zorder=6)
az.text(25.45, 769.0, "ENTRA", fontsize=7.6, color=UP, fontweight="bold", va="center")
az.text(23.6, 767.05, "la mecha toma 768.2 y el cuerpo CIERRA de vuelta sobre 769 + volumen ≥×1.5\n"
        "→ barrido cosechado = COMPRA · stop BAJO la mecha · objetivo 774.8, frente al muro",
        fontsize=7.3, color="#D1FAE5", va="bottom")
az.set_yticks([768, 769, 770, 771]); az.set_xticks([])
az.set_title("GATILLO ① — COMPRA: barrido + fallo en el imán 769", fontsize=9,
             color=TXT, fontweight="bold", loc="left", pad=4)
az.grid(axis="y", color=GRID, lw=.5, alpha=.5)

# ================= ZOOM ③ =================
ic, idd = 54, 62
candles(bz, x[ic:idd], o[ic:idd], h[ic:idd], l[ic:idd], c[ic:idd], w=.55, lw=1.3)
bz.set_xlim(ic-.7, idd+4.2); bz.set_ylim(764.4, 771.2)
bz.axhline(769, color=BLUE, lw=1.1, alpha=.8)
bz.axhspan(768.6, 769.4, color=BLUE, alpha=.10, zorder=1)
bz.hlines(769.90, ic+.3, idd-.5, color=DOWN, lw=1.3, ls=(0,(4,3)))
bz.text(idd-.2, 770.08, "stop 769.9", color=DOWN, fontsize=7.6, va="bottom", ha="left")
bz.scatter([59],[769.62], marker="v", s=120, color=DOWN, edgecolor=BG, linewidth=.8, zorder=6)
bz.text(59.45, 769.55, "ENTRA", fontsize=7.6, color=DOWN, fontweight="bold", va="center")
bz.text(idd+1.9, 765.5, "▲ obj 765.5\n   luego 762", color=UP, fontsize=7.6, va="center")
bz.text(ic+.5, 764.62, "el cuerpo CIERRA BAJO 769 y el retest vuelve… y es RECHAZADO (no mecha suelta)\n"
        "→ entrada en el rechazo del retest, no en el pánico de la ruptura",
        fontsize=7.3, color="#FECACA", va="bottom")
bz.set_yticks([765, 766, 767, 768, 769, 770]); bz.set_xticks([])
bz.set_title("GATILLO ③ — VENTA: perforación real de 769", fontsize=9,
             color=TXT, fontweight="bold", loc="left", pad=4)
bz.grid(axis="y", color=GRID, lw=.5, alpha=.5)

# ================= FOOTER =================
aft.axis("off")
aft.text(.5, .62, "GATILLO UNIVERSAL = BARRIDO + FALLO (toma el nivel y cierra de vuelta, con volumen ≥×1.5) · "
         "sin cierre de vuelta NO hay entrada — solo niveles bonitos y deseo",
         ha="center", va="center", fontsize=8.6, color=TXT, fontweight="bold")
aft.text(.5, .12, "Régimen (tarjeta 1): sobre el flip prioriza ① ② · bajo el flip prioriza ③ y duplica la distancia del stop · "
         "Armas (tarjeta 2): ① CALL ~771 Δ0.5 · ② PUT 775 · ③ PUT 769-770 Δ0.45 · ④ CALL 758-759 si se da",
         ha="center", va="center", fontsize=8, color=MUT)

fig.suptitle("SPY · MAPA DE GATILLOS — la tarjeta convertida en gráfico",
             x=.012, ha="left", fontsize=15, fontweight="bold", color=TXT)
ax.set_title("")  # limpiar título heredado
fig.get_layout_engine().set(rect=(0, 0, 1, .965))

OUT = "/home/z/my-project/download/SPY_mapa_gatillos.png"
fig.savefig(OUT, dpi=200, facecolor=BG)
print("OK ->", OUT)
