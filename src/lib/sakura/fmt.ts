// Formateadores numéricos estilo Sakura (tabular, compacto)
export const nf = (d = 2) =>
  new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

export function fmtCompact(v: number, decimals = 1): string {
  const a = Math.abs(v);
  const sign = v < 0 ? '-' : '';
  if (a >= 1e9) return `${sign}$${nf(decimals).format(a / 1e9)}B`;
  if (a >= 1e6) return `${sign}$${nf(decimals).format(a / 1e6)}M`;
  if (a >= 1e3) return `${sign}$${nf(decimals).format(a / 1e3)}K`;
  return `${sign}$${nf(decimals).format(a)}`;
}

export function fmtUsd(v: number, decimals = 2): string {
  return `${v < 0 ? '-' : ''}$${nf(decimals).format(Math.abs(v))}`;
}

export function fmtNum(v: number, decimals = 2): string {
  return `${v < 0 ? '-' : ''}${nf(decimals).format(Math.abs(v))}`;
}

export function fmtPct(v: number, decimals = 2): string {
  return `${v > 0 ? '+' : v < 0 ? '-' : ''}${nf(decimals).format(Math.abs(v))}%`;
}

export function fmtPrice(v: number): string {
  return `$${nf(2).format(v)}`;
}

// Pseudo-aleatorio determinista (mismo resultado por semilla — SSR-safe)
export function mulberry32(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Serie suave por waypoints + ruido (para gráficas intradía)
export function seriesFromWaypoints(
  waypoints: [number, number][],
  n: number,
  noiseAmp: number,
  seed: number
): number[] {
  const rnd = mulberry32(seed);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * (waypoints.length - 1);
    const i0 = Math.floor(x);
    const i1 = Math.min(waypoints.length - 1, i0 + 1);
    const f = x - i0;
    const smooth = f * f * (3 - 2 * f);
    const base = waypoints[i0][1] * (1 - smooth) + waypoints[i1][1] * smooth;
    out.push(base + (rnd() - 0.5) * 2 * noiseAmp);
  }
  return out;
}
