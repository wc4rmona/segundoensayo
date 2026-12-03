# -*- coding: utf-8 -*-
"""
Ejemplos didacticos de Premium Drift (estilo Chart Studio, tema oscuro).
Grafica 1: NEGATIVO PROFUNDO Y ESTABLE (multitud atrapada)
Grafica 2: POSITIVO ALTO Y SUBIENDO (multitud ganando con dinero fresco)
Cada figura: [drift | precio vs VWAP base | volumen 30m apilado | veredicto del desk]
"""
import numpy as np
import matplotlib
import matplotlib.font_manager as fm
import matplotlib.pyplot as plt
import matplotlib.ticker as mticker
from matplotlib.patches import FancyBboxPatch

# ═══ Fuentes ═══
for f in ('/usr/share/fonts/truetype/english/Carlito-Regular.ttf',
          '/usr/share/fonts/truetype/english/Carlito-Bold.ttf',
          '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
    try:
        fm.fontManager.addfont(f)
    except Exception:
        pass

BG, PANEL = '#0F172A', '#16213A'
TXT, MUT, GRIDC = '#E2E8F0', '#94A3B8', '#334155'
PINK, AMBER = '#F472B6', '#FBBF24'
GREEN, RED = '#34D399', '#F87171'

plt.rcParams.update({
    'font.sans-serif': ['Carlito', 'DejaVu Sans'],
    'axes.unicode_minus': False,
    'figure.facecolor': BG, 'axes.facecolor': BG, 'savefig.facecolor': BG,
    'axes.edgecolor': GRIDC, 'axes.linewidth': 0.8,
    'axes.spines.top': False, 'axes.spines.right': False,
    'axes.grid': False,
    'xtick.major.size': 0, 'ytick.major.size': 0,
    'xtick.labelsize': 10, 'ytick.labelsize': 10,
    'xtick.color': MUT, 'ytick.color': MUT,
    'text.color': TXT, 'axes.labelcolor': TXT,
})

N_DAY, N = 13, 39
XMAX = 44.6  # espacio para etiquetas finales


def camino(claves, ruido, seed):
    """Interpola keyframes (idx, valor) y anade ruido organico."""
    rng = np.random.default_rng(seed)
    idx = [c[0] for c in claves]
    val = [c[1] for c in claves]
    x = np.arange(N)
    y = np.interp(x, idx, val)
    y = y + rng.normal(0, ruido, N)
    # suavizado ligero (media movil de 3)
    ys = y.copy()
    for i in range(1, N - 1):
        ys[i] = np.mean([y[i - 1], y[i], y[i + 1]])
    return ys


def construir(precio, vol_total, p_buy):
    """Calcula VWAP base, drift y desglose buy/sell del volumen."""
    buy = vol_total * p_buy
    sell = vol_total - buy
    base = np.cumsum(precio * vol_total) / np.cumsum(vol_total)
    drift = (precio / base - 1.0) * 100.0
    return buy, sell, base, drift


def figura(titulo, subtitulo, precio, vol_total, p_buy, veredicto_titulo,
           veredicto_body, borde, anots_drift, anots_precio, anots_vol,
           zona=None, zona_color=AMBER, ylim0=None, path='out.png'):
    fig = plt.figure(figsize=(13.5, 9.2), constrained_layout=True)
    gs = fig.add_gridspec(4, 1, height_ratios=[2.1, 1.25, 0.72, 0.92])
    fig.suptitle(titulo, x=0.012, ha='left', fontsize=16.5,
                 fontweight='bold', color='#F1F5F9')

    ax0 = fig.add_subplot(gs[0])
    ax1 = fig.add_subplot(gs[1], sharex=ax0)
    ax2 = fig.add_subplot(gs[2], sharex=ax0)
    ax3 = fig.add_subplot(gs[3])

    x = np.arange(N)
    buy, sell, base, drift = construir(precio, vol_total, p_buy)

    # ── Panel 0: Premium Drift ──
    if zona:
        for ax in (ax0, ax1, ax2):
            ax.axvspan(zona[0], zona[1], color=zona_color, alpha=0.05, zorder=0)
    ax0.axhline(0, color='#64748B', lw=1, ls='--', alpha=0.55, zorder=1)
    if ylim0:
        ax0.set_ylim(*ylim0)
    ax0.plot(x, drift, color=PINK, lw=2.4, zorder=3, solid_capstyle='round')
    ax0.plot(N - 1, drift[-1], 'o', ms=6, color=PINK, mec=BG, mew=1.2, zorder=4)
    ax0.text(N - 0.6, drift[-1], f'{drift[-1]:+.0f}%', color=PINK,
             fontsize=13, fontweight='bold', va='center')
    ax0.yaxis.set_major_formatter(mticker.FuncFormatter(lambda v, _: f'{v:+.0f}%'))
    ax0.yaxis.grid(True, alpha=0.15, color=GRIDC)
    ax0.set_axisbelow(True)
    ax0.set_title(subtitulo, loc='left', fontsize=10.5, color=MUT, pad=10)
    ax0.tick_params(labelbottom=False)
    for xy, txt, xytxt in anots_drift:
        ax0.annotate(txt, xy=xy, xytext=xytxt, fontsize=10.5, color='#CBD5E1',
                     arrowprops=dict(arrowstyle='->', color=MUT, lw=1.0),
                     zorder=5)

    # ── Panel 1: precio vs base VWAP ──
    ax1.plot(x, precio, color='#E2E8F0', lw=1.9, zorder=3)
    ax1.plot(x, base, color=AMBER, lw=1.7, ls='--', zorder=2)
    ax1.text(N - 0.6, precio[-1], 'precio', color='#E2E8F0', fontsize=10.5,
             fontweight='bold', va='center')
    ax1.text(N - 0.6, base[-1], 'coste medio\nde la multitud', color=AMBER,
             fontsize=9.5, va='center')
    ax1.yaxis.grid(True, alpha=0.15, color=GRIDC)
    ax1.set_axisbelow(True)
    ax1.set_title('Precio del contrato vs base de la multitud (VWAP) · la brecha entre ambas líneas ES el drift',
                  loc='left', fontsize=10.5, color=MUT, pad=8)
    ax1.tick_params(labelbottom=False)
    for xy, txt, xytxt, color in anots_precio:
        ax1.annotate(txt, xy=xy, xytext=xytxt, fontsize=10, color=color,
                     arrowprops=dict(arrowstyle='<->', color=color, lw=1.0),
                     zorder=5)

    # ── Panel 2: volumen apilado ──
    ax2.bar(x, buy, width=0.72, color=GREEN, zorder=3, alpha=0.92)
    ax2.bar(x, sell, bottom=buy, width=0.72, color=RED, zorder=3, alpha=0.92)
    ax2.yaxis.set_visible(False)
    ax2.spines['left'].set_visible(False)
    ax2.set_title('Volumen por vela de 30 min · verde = compran al ask · rojo = venden al bid',
                  loc='left', fontsize=10.5, color=MUT, pad=8)
    for xy, txt, xytxt in anots_vol:
        ax2.annotate(txt, xy=xy, xytext=xytxt, fontsize=10, color=MUT,
                     arrowprops=dict(arrowstyle='->', color=MUT, lw=1.0),
                     zorder=5)

    # ── ejes comunes ──
    for ax in (ax0, ax1, ax2):
        ax.set_xlim(-0.8, XMAX)
        for xb in (N_DAY, 2 * N_DAY):
            ax.axvline(xb, color=GRIDC, lw=0.8, alpha=0.6, zorder=1)
    ax2.set_xticks([0, N_DAY, 2 * N_DAY, N])
    ax2.set_xticklabels(['Día 1 · 9:30', 'Día 2', 'Día 3', '16:00'])

    # ── Panel 3: veredicto ──
    ax3.axis('off')
    ax3.set_xlim(0, 1)
    ax3.set_ylim(0, 1)
    caja = FancyBboxPatch((0.002, 0.03), 0.996, 0.94,
                          boxstyle='round,pad=0.004', facecolor=PANEL,
                          edgecolor=borde, linewidth=1.3)
    ax3.add_patch(caja)
    ax3.text(0.014, 0.82, veredicto_titulo, fontsize=11.5, fontweight='bold',
             color=borde, va='center')
    ax3.text(0.014, 0.42, veredicto_body.format(d=drift[-1]), fontsize=10.2,
             color='#E2E8F0', va='center', linespacing=1.5)

    fig.savefig(path, dpi=200)
    plt.close(fig)
    import os
    print(f'OK {path} ({os.path.getsize(path)/1024:.0f} KB)')
    return drift[-1]


# ═══════════════ GRAFICA 1 · NEGATIVO PROFUNDO Y ESTABLE ═══════════════
precio_a = camino([(0, 6.40), (6, 6.05), (12, 5.55), (18, 4.60), (24, 3.55),
                   (26, 2.95), (28, 2.52), (30, 2.48), (34, 2.44), (38, 2.47)],
                  ruido=0.030, seed=42)
# el tramo final debe quedar plano y limpio
precio_a[29:] = np.clip(precio_a[29:], 2.40, 2.52)

vol_a = np.concatenate([
    np.random.default_rng(1).uniform(120, 190, 13),   # dia 1: grueso
    np.random.default_rng(2).uniform(38, 68, 13),     # dia 2: medio
    np.random.default_rng(3).uniform(0.5, 4.0, 13),   # dia 3: silencio
])
p_buy_a = np.concatenate([np.full(13, 0.44), np.full(13, 0.40),
                          np.full(13, 0.52)])

figura(
    titulo='EJEMPLO 1 · PREMIUM DRIFT NEGATIVO PROFUNDO Y ESTABLE — la multitud atrapada',
    subtitulo='Premium Drift = P&L del participante promedio · precio actual frente al coste medio pagado por TODO el volumen del rango (ejemplo: call al que le entró dinero arriba)',
    precio=precio_a, vol_total=vol_a, p_buy=p_buy_a,
    veredicto_titulo='VEREDICTO DEL DESK · multitud atrapada, flujo seco',
    veredicto_body=('• Drift {d:+.0f}% estable = el dinero que entró arriba ya no puede salir sin pérdida; el flujo se secó (velas en silencio).\n'
                    '• La pregunta correcta NO es «¿compro este contrato barato?» — es «¿QUIÉN está del otro lado de los atrapados?».\n'
                    '• Con «Lo VENDEN» + OI fresca grande → writing institucional: alinearse con la DIRECCIÓN del vendedor (techo en ese strike).\n'
                    '• Sin OI fresca ni agresión clara → contrato abandonado: NO entrar. Barato se puede volver más barato hasta cero.'),
    borde=RED, ylim0=(-74, 20),
    anots_drift=[
        ((3, -1), '① Dinero entra: drift cerca de 0%', (0.5, 10)),
        ((21.5, -30), '② DERRUMBE: el precio cae y la multitud\nqueda atrapada (el drift se hunde)', (14, 8)),
        ((33, -55.5), '③ ESTABLE: sin volumen nuevo la base de\nla multitud se congela y el drift se aplana', (27.5, -26)),
    ],
    anots_precio=[
        ((33, 2.46), 'brecha = drift', (30.0, 4.0), AMBER),
    ],
    anots_vol=[
        ((32, 3.0), 'silencio: nadie opera = drift plano', (27.0, 60)),
    ],
    zona=(26, 38.6), zona_color=AMBER,
    path='/home/z/my-project/download/drift-ejemplo-1-negativo-profundo-estable.png')

# ═══════════════ GRAFICA 2 · POSITIVO ALTO Y SUBIENDO ═══════════════
precio_b = camino([(0, 1.30), (5, 1.48), (12, 1.80), (14, 2.00), (16, 2.90),
                   (18, 2.62), (20, 2.82), (25, 3.05), (28, 3.40), (32, 3.95),
                   (35, 4.28), (38, 4.55)],
                  ruido=0.022, seed=7)

vol_b = np.concatenate([
    np.random.default_rng(4).uniform(160, 230, 13),   # dia 1: grueso y barato
    np.random.default_rng(5).uniform(45, 78, 13),     # dia 2: medio
    np.random.default_rng(6).uniform(18, 34, 13),     # dia 3: ligero
])
p_buy_b = np.concatenate([np.full(13, 0.70), np.full(13, 0.62),
                          np.full(13, 0.66)])

figura(
    titulo='EJEMPLO 2 · PREMIUM DRIFT POSITIVO ALTO Y SUBIENDO — la multitud ganando',
    subtitulo='Premium Drift = P&L del participante promedio · precio actual frente al coste medio pagado por TODO el volumen del rango (ejemplo: put con dinero fresco empujando)',
    precio=precio_b, vol_total=vol_b, p_buy=p_buy_b,
    veredicto_titulo='VEREDICTO DEL DESK · multitud ganando, tendencia con dinero fresco',
    veredicto_body=('• Drift {d:+.0f}% y subiendo con flujo verde = la multitud gana y sigue entrando dinero nuevo.\n'
                    '• Si estás FUERA: la única entrada válida es el RETROCESO con flujo comprador sostenido (②). Nunca el pico: compras desde arriba.\n'
                    '• Si estás DENTRO: es el mejor escenario; tu señal de SALIDA será el drift CAYENDO del pico (la multitud cobrando delante de ti).\n'
                    '• Antes de entrar confirma: net premium comprador + OI fresca + coherencia con el régimen gamma (flip).'),
    borde=GREEN, ylim0=(-24, 168),
    anots_drift=[
        ((5, 14), '① Dinero fresco entra y gana:\nel drift despega de 0%', (0.5, -10)),
        ((17.6, 62), '② RETROCESO con flujo verde\n= ÚNICA entrada válida', (10, -15)),
        ((36.8, 122), 'NO perseguir aquí:\ncompras desde arriba', (23.5, 143)),
    ],
    anots_precio=[
        ((34, 4.30), 'brecha = drift', (30.2, 2.55), AMBER),
    ],
    anots_vol=[
        ((25, 30), 'verde dominante: pagan el ask', (20.5, 95)),
    ],
    zona=(15.5, 19.5), zona_color=GREEN,
    path='/home/z/my-project/download/drift-ejemplo-2-positivo-alto-subiendo.png')

print('Listo')
