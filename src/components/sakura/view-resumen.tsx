'use client';

// Vista RESUMEN — composición exacta del dashboard de referencia (Amplo):
// wallet-card con donut · gráfico con rango · tabla "on air" · card de vencimiento
import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Zap } from 'lucide-react';
import { fmtCompact, fmtUsd } from '@/lib/sakura/fmt';
import {
  AMZN_PRICE, CALL_PREMIUM, MIDASK_META, MIDASK_ROWS, MUROS_SECTORS, PUT_PREMIUM,
  TERMINAL_META, X_LABELS, type SignalRow,
} from '@/lib/sakura/data';
import { AnimatedNumber, Item, LiveValue, Logo, Stagger, useTick } from './anim';
import { DonutChart, NetPremiumChart } from './charts';
import { cn } from '@/lib/utils';

/* ------------------------------- mini stats -------------------------------- */

function MiniStat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div>
      <div className="text-[10.5px] font-medium text-[var(--sk-mut)]">{label}</div>
      <div className={cn('mt-0.5 text-[15px] font-bold tracking-tight', color ?? 'text-[var(--sk-text)]')}>{value}</div>
    </div>
  );
}

/* ------------------------- fila de señal (on air) -------------------------- */

function EstadoLive({ row }: { row: SignalRow }) {
  if (row.estado === 'cancela') return <span className="sk-estado c-red shrink-0">NO ENTRES</span>;
  return row.seDio === 'si'
    ? <span className="sk-estado c-green shrink-0">● SE DIO</span>
    : <span className="sk-estado c-blue shrink-0">● GESTIONANDO</span>;
}

function OnAirRow({ row, i }: { row: SignalRow; i: number }) {
  return (
    <motion.tr
      className="sk-tr"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 + i * 0.06, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <td className="px-3 py-[10px] text-[10.5px] font-semibold tabular-nums text-[var(--sk-dim)]">
        {String(i + 1).padStart(2, '0')}
      </td>
      <td className="px-3 py-[10px]">
        <div className="flex items-center gap-2.5">
          <Logo ticker={row.ticker} color={row.color} size={26} />
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5">
              <b className="text-[12.5px] tracking-tight text-[var(--sk-text)]">{row.ticker}</b>
              <span className={cn('sk-estado', row.tipo === 'PUT' ? 'c-red' : 'c-green')}>{row.tipo}</span>
              <span className="text-[11px] font-semibold text-[var(--sk-body)]">{row.strike}</span>
            </div>
            <div className="mt-0.5 text-[9.5px] font-medium text-[var(--sk-dim)]">
              {row.hora} · {row.contrato.slice(1)} · {row.dte} d
            </div>
          </div>
        </div>
      </td>
      <td className="px-3 py-[10px]">
        {row.trader ? (
          <span className="inline-flex items-center gap-1.5">
            <span className={cn(
              'flex h-6 w-6 items-center justify-center rounded-full text-[9.5px] font-bold text-white',
              row.trader === 'Wil' ? 'bg-gradient-to-br from-[var(--sk-pink)] to-[var(--sk-violet)]' : 'bg-gradient-to-br from-[var(--sk-blue)] to-[var(--sk-teal)]'
            )}>
              {row.trader.slice(0, 1)}
            </span>
            <span className="text-[11.5px] font-semibold text-[var(--sk-body)]">{row.trader}</span>
          </span>
        ) : (
          <span className="text-[11px] text-[var(--sk-dim)]">—</span>
        )}
      </td>
      <td className="px-3 py-[10px] text-right text-[11.5px] font-semibold tabular-nums text-[var(--sk-body)]">
        {row.vol.toLocaleString('en-US')}
      </td>
      <td className="px-3 py-[10px] text-right text-[11.5px] font-bold tabular-nums text-[var(--sk-text)]">
        <LiveValue value={row.mid} format={(v) => fmtUsd(v)} />
      </td>
      <td className="px-3 py-[10px] text-right"><EstadoLive row={row} /></td>
      <td className="px-3 py-[10px] text-right">
        <span className="sk-chip cursor-pointer font-bold">Ver</span>
      </td>
    </motion.tr>
  );
}

/* --------------------------------- la vista --------------------------------- */

const RANGOS = ['Hoy', 'Semana', 'Mes', 'Año'];

export function ResumenView() {
  const tick = useTick(2200);
  const [rango, setRango] = useState('Mes');
  const [filtro, setFiltro] = useState<'En curso' | 'Todas'>('En curso');

  // premium neto AMZN (respira con el tick)
  const net = useMemo(() => TERMINAL_META.net + Math.sin(tick * 2.2) * 5e3, [tick]);

  // SPY del mapa de muros (vencimiento más cercano)
  const spy = useMemo(
    () => MUROS_SECTORS.flatMap((s) => s.rows).find((r) => r.ticker === 'SPY'),
    []
  );

  // donut: composición del premium (absoluto) por tipo de pata
  const donutSegs = [
    { value: Math.abs(TERMINAL_META.netCall), color: 'var(--sk-green)', key: 'calls' },
    { value: Math.abs(TERMINAL_META.netPut), color: 'var(--sk-red)', key: 'puts' },
    { value: TERMINAL_META.multiLeg, color: 'var(--sk-blue)', key: 'multi' },
  ];
  const donutTotal = donutSegs.reduce((a, s) => a + s.value, 0);
  const donutLegend = [
    { label: 'Calls', color: 'var(--sk-green)', pct: Math.round((donutSegs[0].value / donutTotal) * 100) },
    { label: 'Puts', color: 'var(--sk-red)', pct: Math.round((donutSegs[1].value / donutTotal) * 100) },
    { label: 'Multi-leg', color: 'var(--sk-blue)', pct: Math.round((donutSegs[2].value / donutTotal) * 100) },
  ];

  const rows = filtro === 'En curso' ? MIDASK_ROWS.filter((r) => r.estado === 'ok') : MIDASK_ROWS;
  const enCurso = MIDASK_ROWS.filter((r) => r.estado === 'ok').length;

  return (
    <Stagger className="space-y-4" gap={0.05}>
      {/* ---------- fila 1 · wallet + gráfico (como el referencia) ---------- */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <Item className="sk-card p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="sk-sec-t">Premium neto <small>· AMZN · flujo del 13 nov</small></div>
              <div className="mt-0.5 text-[11.5px] font-medium text-[var(--sk-mut)]">El dinero que entra y sale por strike</div>
            </div>
            <span className="sk-icon-btn" aria-hidden><Plus className="h-3.5 w-3.5" /></span>
          </div>

          <div className="mt-4 flex items-end gap-2.5">
            <span className="text-[34px] font-bold leading-none tracking-tight text-[var(--sk-text)]">
              <LiveValue value={net} format={(v) => fmtCompact(v, 1)} />
            </span>
            <span className="sk-estado c-pink mb-1.5">EN VIVO</span>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[var(--sk-border)] pt-4">
            <MiniStat label="Net Call" value={fmtCompact(TERMINAL_META.netCall, 1)} color="text-[var(--sk-green)]" />
            <MiniStat label="Net Put" value={fmtCompact(TERMINAL_META.netPut, 1)} color="text-[var(--sk-red)]" />
            <MiniStat label="Barridos W/K" value={String(MIDASK_META.wkTrades)} color="text-[var(--sk-amber)]" />
          </div>

          <div className="sk-row mt-4 flex items-center gap-3 p-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--sk-blue)_14%,transparent)] text-[var(--sk-blue-soft)]">
              <Zap className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-[12.5px] font-bold text-[var(--sk-text)]">Gatillo MidAsk</div>
              <div className="text-[10.5px] font-medium text-[var(--sk-mut)]">3 ideas · sobre 3.370 más escaneadas hoy</div>
            </div>
            <button className="sk-btn shrink-0" aria-hidden>Revisar</button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--sk-border)] pt-4">
            <DonutChart
              segments={donutSegs}
              centerValue={fmtCompact(TERMINAL_META.net, 1)}
              centerLabel="NET PREMIUM"
              centerColor="var(--sk-pink)"
              size={150}
              thickness={14}
            />
            <div className="grid min-w-[170px] grid-cols-2 gap-x-5 gap-y-2.5">
              {donutLegend.map((l) => (
                <div key={l.label} className="flex items-center gap-2 text-[11.5px]">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: l.color }} />
                  <span className="font-medium text-[var(--sk-mut)]">{l.label}</span>
                  <b className="ml-auto text-[var(--sk-text)]">{l.pct}%</b>
                </div>
              ))}
            </div>
          </div>
        </Item>

        <Item className="sk-card flex flex-col p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="sk-sec-t">Net premium acumulado <small>· calls vs puts</small></div>
              <div className="mt-0.5 text-[11.5px] font-medium text-[var(--sk-mut)]">Sesión 09:30 – 15:59 ET</div>
            </div>
            <div className="sk-seg">
              {RANGOS.map((o) => (
                <button key={o} data-active={o === rango} onClick={() => setRango(o)}>{o}</button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
            <div className="flex items-end gap-2.5">
              <span className="text-[30px] font-bold leading-none tracking-tight text-[var(--sk-text)]">
                <AnimatedNumber value={net} format={(v) => fmtCompact(v, 1)} />
              </span>
              <span className="sk-estado c-red mb-1">-5.7% en el día</span>
              <span className="mb-1 text-[11.5px] font-medium text-[var(--sk-mut)]">vs sesión de ayer</span>
            </div>
            <span className="sk-estado c-blue">— γ-Gamma Flip $265.19</span>
          </div>

          <div className="relative mt-4 min-h-[190px] flex-1">
            <div className="absolute left-0 top-0 flex h-[calc(100%-20px)] flex-col justify-between font-mono text-[9px] font-medium tabular-nums text-[var(--sk-dim)]">
              <span>$4K</span><span>$0</span><span>-$4K</span><span>-$8K</span>
            </div>
            <div className="absolute inset-0 pl-8 pb-5">
              <NetPremiumChart price={AMZN_PRICE} call={CALL_PREMIUM} put={PUT_PREMIUM} tick={tick} />
            </div>
            <div className="absolute bottom-0 left-8 right-0 flex justify-between text-[9.5px] font-medium tabular-nums text-[var(--sk-dim)]">
              {X_LABELS.map((x) => <span key={x}>{x}</span>)}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[var(--sk-border)] pt-3.5 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 text-[var(--sk-mut)]">
              <span className="h-2 w-2 rounded-[3px] bg-[var(--sk-blue)]" /> Neto este periodo
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--sk-mut)]">
              <span className="h-[2px] w-4 rounded-full bg-[var(--sk-green)]" /> Calls
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--sk-mut)]">
              <span className="h-[2px] w-4 rounded-full bg-[var(--sk-red)]" /> Puts
            </span>
            <span className="ml-auto font-medium text-[var(--sk-dim)]">Vencimiento Nov 16</span>
          </div>
        </Item>
      </div>

      {/* ---------- fila 2 · señales on air + vencimiento ---------- */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)]">
        <Item className="sk-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 pb-3 pt-4 sm:px-6">
            <div>
              <div className="sk-sec-t">Señales en vivo <small>· nuevas cada 11 segundos</small></div>
              <div className="mt-0.5 text-[11.5px] font-medium text-[var(--sk-mut)]">
                {MIDASK_META.total.toLocaleString('en-US')} escaneadas · {enCurso} en curso · 13 nov
              </div>
            </div>
            <div className="sk-seg">
              {(['En curso', 'Todas'] as const).map((o) => (
                <button key={o} data-active={filtro === o} onClick={() => setFiltro(o)}>{o}</button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto border-t border-[var(--sk-border)]">
            <table className="w-full min-w-[620px] border-collapse">
              <thead>
                <tr className="border-b border-[var(--sk-border)]">
                  <th className="sk-th px-3 pb-2.5 pt-2 text-left">#</th>
                  <th className="sk-th px-3 pb-2.5 pt-2 text-left">Señal</th>
                  <th className="sk-th px-3 pb-2.5 pt-2 text-left">Trader</th>
                  <th className="sk-th px-3 pb-2.5 pt-2 text-right">Vol</th>
                  <th className="sk-th px-3 pb-2.5 pt-2 text-right">MID</th>
                  <th className="sk-th px-3 pb-2.5 pt-2 text-right">Estado</th>
                  <th className="sk-th px-3 pb-2.5 pt-2 text-right">···</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 5).map((r, i) => (
                  <OnAirRow key={r.id} row={r} i={i} />
                ))}
              </tbody>
            </table>
          </div>
        </Item>

        <Item className="sk-card flex flex-col p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[13px] font-bold text-white" style={{ backgroundColor: '#0F172A' }}>
                S
              </span>
              <div className="leading-tight">
                <div className="text-[10px] font-semibold uppercase tracking-[0.7px] text-[var(--sk-dim)]">
                  Vencimiento más cercano · 0DTE weekly
                </div>
                <div className="mt-0.5 text-[16px] font-bold tracking-tight text-[var(--sk-text)]">SPY · Mapa de muros</div>
                <div className="text-[11px] font-medium text-[var(--sk-mut)]">
                  IV {spy ? spy.iv.toFixed(2) : '23.96'}% · σ {spy ? spy.sigma.toFixed(2) : '5.25'}
                </div>
              </div>
            </div>
            <span className="sk-estado c-green">En foco</span>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2">
            {[
              [spy?.cw ?? 754, 'CALL WALL', 'var(--sk-green)'],
              [spy?.pw ?? 749, 'PUT WALL', 'var(--sk-red)'],
              [spy?.iman ?? 749, '🧲 IMÁN', 'var(--sk-pink)'],
              [spy?.mp ?? 758, 'MAX PAIN', 'var(--sk-amber)'],
            ].map(([v, l, c]) => (
              <div key={String(l)} className="sk-tile">
                <b style={{ color: String(c) }}>{String(v)}</b>
                <span>{String(l)}</span>
              </div>
            ))}
          </div>

          <div className="mt-5 flex-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-[var(--sk-mut)]">
              <span>Barrido de liquidez de la sesión</span>
              <b className="text-[var(--sk-text)]">14:40 ET</b>
            </div>
            <div className="mt-2 h-[8px] overflow-hidden rounded-full bg-[var(--sk-track)]">
              <motion.div
                className="h-full rounded-full bg-[var(--sk-blue)]"
                initial={{ width: 0 }}
                animate={{ width: '64%' }}
                transition={{ delay: 0.45, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[9.5px] font-medium text-[var(--sk-dim)]">
              <span>PW 749 barrido</span>
              <span>imán 749 activo</span>
            </div>
          </div>

          <div className="mt-4 border-t border-[var(--sk-border)] pt-3.5">
            <div className="text-[11px] font-semibold text-[var(--sk-body)]">
              <b className="text-[var(--sk-green)]">CW $754</b> · la pared que frena el precio
              <span className="mx-1.5 text-[var(--sk-dim)]">·</span>
              <b className="text-[var(--sk-red)]">PW $749</b> · barrida a las 14:40
            </div>
          </div>
        </Item>
      </div>
    </Stagger>
  );
}
