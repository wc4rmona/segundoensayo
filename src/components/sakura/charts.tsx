'use client';

// Gráficas Sakura — SVG animadas, sin librerías pesadas (fluidez primero)
import { useId, useMemo } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { fmtCompact, fmtNum } from '@/lib/sakura/fmt';
import { EASE } from './anim';

const W = 100;
const H = 100;

function toPath(data: number[], min: number, max: number, padY = 8): string {
  const n = data.length;
  const range = max - min || 1;
  const sx = (i: number) => (i / (n - 1)) * W;
  const sy = (v: number) => H - padY - ((v - min) / range) * (H - padY * 2);
  let d = `M ${sx(0).toFixed(2)} ${sy(data[0]).toFixed(2)}`;
  for (let i = 1; i < n; i++) d += ` L ${sx(i).toFixed(2)} ${sy(data[i]).toFixed(2)}`;
  return d;
}

/* --------------------------- línea con dibujado --------------------------- */

export function DrawnLine({
  data,
  color,
  strokeWidth = 1.6,
  duration = 1.1,
  delay = 0,
  min,
  max,
  area = false,
  dash = false,
  className,
}: {
  data: number[];
  color: string;
  strokeWidth?: number;
  duration?: number;
  delay?: number;
  min?: number;
  max?: number;
  area?: boolean;
  dash?: boolean;
  className?: string;
}) {
  const [mn, mx] = useMemo(() => {
    if (min !== undefined && max !== undefined) return [min, max];
    let a = Infinity;
    let b = -Infinity;
    for (const v of data) {
      if (v < a) a = v;
      if (v > b) b = v;
    }
    const pad = (b - a) * 0.08 || 1;
    return [a - pad, b + pad];
  }, [data, min, max]);

  const d = useMemo(() => toPath(data, mn, mx), [data, mn, mx]);
  // SSR-safe: useId() es idéntico entre servidor e hidratación (Math.random() no lo es)
  const rawId = useId();
  const id = useMemo(() => `g${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`, [rawId]);
  const last = data[data.length - 1];
  const lastX = ((data.length - 1) / (data.length - 1)) * W;
  const lastY = H - 8 - ((last - mn) / (mx - mn)) * (H - 16);

  return (
    <div className={cn('relative h-full w-full', className)}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-full w-full overflow-visible">
        {area && (
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" style={{ stopColor: color }} stopOpacity="0.34" />
              <stop offset="55%" style={{ stopColor: color }} stopOpacity="0.10" />
              <stop offset="100%" style={{ stopColor: color }} stopOpacity="0" />
            </linearGradient>
          </defs>
        )}
        {area && (
          <motion.path
            d={`${d} L ${W} ${H} L 0 ${H} Z`}
            fill={`url(#${id})`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: delay + duration * 0.55 }}
          />
        )}
        <motion.path
          d={d}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          strokeDasharray={dash ? '3 3' : undefined}
          style={{ stroke: color }}
          initial={{ pathLength: 0, opacity: 0.4 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration, delay, ease: 'easeInOut' }}
        />
      </svg>
      {/* punto final como overlay HTML: no se deforma con el viewBox estirado */}
      <motion.span
        className="pointer-events-none absolute h-[5px] w-[5px] rounded-full"
        style={{
          left: `${lastX}%`,
          top: `${(lastY / H) * 100}%`,
          backgroundColor: color,
          boxShadow: `0 0 0 2px color-mix(in srgb, ${color} 22%, transparent)`,
          translate: '-50% -50%',
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0.55, 1] }}
        transition={{ duration: 1.6, delay: delay + duration }}
      />
    </div>
  );
}

/* ------------------------- panel Net Premium live ------------------------- */

export function NetPremiumChart({
  price, call, put, tick,
}: {
  price: number[];
  call: number[];
  put: number[];
  tick: number;
}) {
  // el último punto respira con el tick (sensación en vivo)
  const p = useMemo(() => {
    if (tick === 0) return price;
    const copy = [...price];
    copy[copy.length - 1] += Math.sin(tick * 3.7) * 0.14;
    return copy;
  }, [price, tick]);
  const c = useMemo(() => {
    if (tick === 0) return call;
    const copy = [...call];
    copy[copy.length - 1] += Math.sin(tick * 2.1) * 2600;
    return copy;
  }, [call, tick]);

  return (
    <div className="relative h-full w-full">
      {/* rejilla horizontal */}
      {[18, 42, 66, 90].map((y) => (
        <div key={y} className="pointer-events-none absolute left-0 right-0" style={{ top: `${y}%` }}>
          <div className="border-t border-[var(--sk-track)]" />
        </div>
      ))}
      <div className="absolute inset-0">
        <DrawnLine data={put.map((v) => -v)} color="var(--sk-red)" strokeWidth={1.2} duration={1.4} delay={0.25} dash />
      </div>
      <div className="absolute inset-0">
        <DrawnLine data={c.map((v) => -v)} color="var(--sk-green)" strokeWidth={1.2} duration={1.4} delay={0.4} dash />
      </div>
      <div className="absolute inset-0">
        <DrawnLine data={p} color="var(--sk-blue)" strokeWidth={2} duration={1.2} delay={0.1} area />
      </div>
    </div>
  );
}

/* ------------------------------ GEX heatmap ------------------------------ */

export function DonutChart({
  segments,
  size = 168,
  thickness = 15,
  centerColor = '#5B8CFF',
  centerValue,
  centerLabel,
}: {
  segments: { value: number; color: string; key: string }[];
  size?: number;
  thickness?: number;
  centerColor?: string;
  centerValue?: string;
  centerLabel?: string;
}) {
  const total = segments.reduce((a, s) => a + Math.max(0, s.value), 0) || 1;
  const R = 50 - thickness / 2 - 6;
  const C = 2 * Math.PI * R;
  // layout calculado fuera del render (sin reasignación en render)
  const layout = useMemo(() => {
    const out: { dash: number; offset: number; color: string; key: string }[] = [];
    let acc = 0;
    for (const s of segments) {
      const frac = Math.max(0, s.value) / total;
      out.push({ dash: frac * C, offset: -acc * C, color: s.color, key: s.key });
      acc += frac;
    }
    return out;
  }, [segments, total, C]);

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="h-full w-full" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="50" cy="50" r={R} fill="none" strokeWidth={thickness} style={{ stroke: 'var(--sk-track)' }} />
        {layout.map((s, i) => {
          if (s.dash <= 0.4) return null;
          return (
            <motion.circle
              key={s.key}
              cx="50"
              cy="50"
              r={R}
              fill="none"
              strokeWidth={thickness}
              strokeLinecap="round"
              strokeDasharray={`${Math.max(0.4, s.dash - 1.6)} ${C}`}
              strokeDashoffset={s.offset}
              initial={{ opacity: 0, scale: 0.86 }}
              animate={{ opacity: 0.95, scale: 1 }}
              transition={{ delay: 0.25 + i * 0.16, duration: 0.55, ease: EASE }}
              style={{ transformOrigin: '50px 50px', stroke: s.color }}
            />
          );
        })}
      </svg>
      {/* centro del donut (firma Sakura) */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className="relative mb-1 flex h-4 w-4 items-center justify-center"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.7, duration: 0.5, ease: EASE }}
        >
          <motion.span
            className="absolute h-4 w-4 rounded-full"
            style={{ backgroundColor: centerColor, filter: `blur(7px)`, opacity: 0.7 }}
            animate={{ opacity: [0.4, 0.8, 0.4], scale: [1, 1.25, 1] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          />
          <span className="relative h-2.5 w-2.5 rounded-full" style={{ backgroundColor: centerColor }} />
        </motion.span>
        {centerValue && <span className="text-[15px] font-bold tracking-tight text-[var(--sk-text)] tabular-nums">{centerValue}</span>}
        {centerLabel && <span className="text-[9px] font-semibold text-[var(--sk-dim)]">{centerLabel}</span>}
      </div>
    </div>
  );
}

export function GexHeatmap({
  expiries, strikes, matrix, currentIdx,
}: {
  expiries: string[];
  strikes: number[];
  matrix: { v: number; chip?: 'iman' | 'cw' | 'pw' }[][];
  currentIdx: number;
}) {
  const maxAbs = useMemo(() => {
    let m = 0;
    for (const row of matrix) for (const c of row) m = Math.max(m, Math.abs(c.v));
    return m || 1;
  }, [matrix]);

  return (
    <div className="w-full">
      <div className="grid" style={{ gridTemplateColumns: `56px repeat(${expiries.length}, 1fr)` }}>
        <div />
        {expiries.map((e) => (
          <div key={e} className="pb-1.5 text-center text-[9px] font-semibold text-[var(--sk-dim)]">
            {e}
          </div>
        ))}
        {strikes.map((s, si) => (
          <div key={s} className="contents">
            <div
              className={cn(
                'flex items-center justify-end pr-2 font-mono text-[10px] font-bold tabular-nums',
                si === currentIdx ? 'text-[var(--sk-text)]' : 'text-[var(--sk-mut)]'
              )}
            >
              {fmtNum(s, s % 1 ? 1 : 0)}
            </div>
            {matrix[si].map((cell, ei) => {
              const intensity = Math.min(1, Math.abs(cell.v) / maxAbs);
              const pos = cell.v >= 0;
              const bg = pos
                ? `color-mix(in srgb, var(--sk-green) ${Math.round((0.05 + intensity * 0.5) * 100)}%, transparent)`
                : `color-mix(in srgb, var(--sk-red) ${Math.round((0.05 + intensity * 0.42) * 100)}%, transparent)`;
              const fg = intensity > 0.45 ? (pos ? 'var(--sk-green)' : 'var(--sk-red)') : 'var(--sk-mut)';
              const chip =
                cell.chip === 'iman' ? { t: '🧲', c: 'var(--sk-pink)' }
                : cell.chip === 'cw' ? { t: 'CW', c: 'var(--sk-green)' }
                : cell.chip === 'pw' ? { t: 'PW', c: 'var(--sk-red)' }
                : null;
              return (
                <motion.div
                  key={`${si}-${ei}`}
                  className={cn(
                    'mx-[3px] mb-[3px] flex h-[32px] items-center justify-center rounded-[6px] font-mono text-[9.5px] font-semibold tabular-nums transition-transform hover:scale-[1.06]',
                    si === currentIdx && 'sk-gex-current'
                  )}
                  style={{
                    backgroundColor: bg,
                    color: chip ? chip.c : fg,
                    border: chip ? '1px solid color-mix(in srgb, currentColor 35%, transparent)' : '1px solid var(--sk-border)',
                  }}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.15 + (si * expiries.length + ei) * 0.006, duration: 0.3, ease: EASE }}
                >
                  {chip ? `${chip.t} ${fmtCompact(Math.abs(cell.v), cell.v >= 1e6 ? 1 : 1)}` : fmtCompact(cell.v, 1)}
                </motion.div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------ GEX ladder ------------------------------- */

export function GexLadder({
  rows,
  flip,
}: {
  rows: { strike: number; call: number; put: number; oi: number }[];
  flip: number;
}) {
  const maxV = useMemo(() => {
    let m = 0;
    for (const r of rows) m = Math.max(m, r.call, Math.abs(r.put));
    return m || 1;
  }, [rows]);

  return (
    <div className="relative flex h-full flex-col">
      <div className="mb-1.5 flex items-center gap-2 font-mono text-[9px] font-bold">
        <span className="flex items-center gap-1 text-[var(--sk-green)]">
          <span className="h-1.5 w-1.5 rounded-[2px] bg-[var(--sk-green)]" /> Calls γ+ (resistencia / imán)
        </span>
        <span className="flex items-center gap-1 text-[var(--sk-red)]">
          <span className="h-1.5 w-1.5 rounded-[2px] bg-[var(--sk-red)]" /> Puts γ− (soporte)
        </span>
        <span className="ml-auto flex items-center gap-1 text-[var(--sk-amber)]">— γ-Gamma Flip ${fmtNum(flip)}</span>
      </div>
      <div className="flex-1 space-y-[3px]">
        {rows.map((r, i) => {
          const cw = Math.max(2, (r.call / maxV) * 100);
          const pw = Math.max(2, (Math.abs(r.put) / maxV) * 100);
          return (
            <motion.div
              key={r.strike}
              className="flex items-center gap-2"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.12 + i * 0.028, duration: 0.32, ease: EASE }}
            >
              <div className="w-8 shrink-0 text-right text-[9.5px] font-semibold tabular-nums text-[var(--sk-mut)]">
                {fmtNum(r.strike, r.strike % 1 ? 1 : 0)}
              </div>
              <div className="flex h-[12px] flex-1 items-center justify-end overflow-hidden rounded-l-[4px] bg-[var(--sk-track)]">
                <motion.div
                  className="h-full rounded-l-[4px]"
                  style={{ backgroundColor: 'var(--sk-red)', opacity: 0.85 }}
                  initial={{ width: 0 }}
                  animate={{ width: `${pw}%` }}
                  transition={{ delay: 0.2 + i * 0.028, duration: 0.55, ease: EASE }}
                />
              </div>
              <div className="flex h-[12px] flex-1 items-center overflow-hidden rounded-r-[4px] bg-[var(--sk-track)]">
                <motion.div
                  className="h-full rounded-r-[4px]"
                  style={{ backgroundColor: 'var(--sk-green)', opacity: 0.85 }}
                  initial={{ width: 0 }}
                  animate={{ width: `${cw}%` }}
                  transition={{ delay: 0.2 + i * 0.028, duration: 0.55, ease: EASE }}
                />
              </div>
              <div className="w-12 shrink-0 text-right text-[9px] font-medium tabular-nums text-[var(--sk-dim)]">{fmtNum(r.oi, 0)}</div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------- Leg Condition (barras) ------------------------- */

export function LegBars({ rows }: { rows: { strike: number; a: number; b: number; c: number; d: number }[] }) {
  return (
    <div className="flex h-full flex-col justify-between py-0.5">
      {rows.map((r, i) => {
        const total = (r.a + r.b + r.c + r.d) || 1;
        return (
          <motion.div
            key={r.strike}
            className="flex items-center gap-2"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 + i * 0.04, duration: 0.32, ease: EASE }}
          >
            <div className="w-8 shrink-0 text-right text-[9.5px] font-semibold tabular-nums text-[var(--sk-mut)]">
              {fmtNum(r.strike, r.strike % 1 ? 1 : 0)}
            </div>
            <div className="flex h-[11px] flex-1 gap-[3px] overflow-hidden rounded-[4px] bg-[var(--sk-track)] p-[1.5px]">
              {(
                [
                  ['var(--sk-blue)', r.a],
                  ['var(--sk-violet)', r.b],
                  ['var(--sk-amber)', r.c],
                  ['var(--sk-red)', r.d],
                ] as const
              ).map(([color, v], k) => (
                <motion.div
                  key={k}
                  className="h-full rounded-[2px]"
                  style={{ backgroundColor: color, opacity: 0.85 }}
                  initial={{ width: 0 }}
                  animate={{ width: `${(v / total) * 100}%` }}
                  transition={{ delay: 0.2 + i * 0.04 + k * 0.05, duration: 0.5, ease: EASE }}
                />
              ))}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

/* ------------------------- barra split (tabla muros) ------------------------ */

export function SplitBar({
  c, cp, p, pp,
}: {
  c: number;
  cp: number;
  p: number;
  pp: number;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-[58px] text-right text-[11px] font-bold text-[var(--sk-green)]">
        {fmtCompact(c, 1)}
      </span>
      <div className="flex h-[8px] w-[88px] overflow-hidden rounded-full bg-[var(--sk-track)]">
        <motion.div
          className="h-full bg-[var(--sk-green)]"
          initial={{ width: 0 }}
          animate={{ width: `${cp}%` }}
          transition={{ duration: 0.6, ease: EASE }}
        />
        <motion.div
          className="h-full bg-[var(--sk-red)]"
          initial={{ width: 0 }}
          animate={{ width: `${pp}%` }}
          transition={{ duration: 0.6, ease: EASE }}
        />
      </div>
      <span className="w-[58px] text-[11px] font-bold text-[var(--sk-red)]">{fmtCompact(p, 1)}</span>
    </div>
  );
}

/* ------------------------------- spark mini ------------------------------- */

export function Spark({ data, color = 'var(--sk-blue)' }: { data: number[]; color?: string }) {
  return (
    <div className="h-8 w-full">
      <DrawnLine data={data} color={color} strokeWidth={1.3} duration={0.9} />
    </div>
  );
}
