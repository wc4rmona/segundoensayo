'use client';

// Vista Muros v2 — MAPA DE MUROS en una sola card estilo dashboard negro
import { Fragment } from 'react';
import { Item, LiveValue, Logo, Stagger, useTick, AnimatedNumber } from './anim';
import { jitter } from './anim';
import { MUROS_SECTORS, type MuroRow } from '@/lib/sakura/data';
import { fmtCompact, fmtNum, fmtPct } from '@/lib/sakura/fmt';
import { SplitBar } from './charts';
import { cn } from '@/lib/utils';
import { MoonStar, RefreshCw } from 'lucide-react';

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        'sk-th whitespace-nowrap px-3 pb-2.5 text-right first:text-left',
        className
      )}
    >
      {children}
    </th>
  );
}

function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return <td className={cn('px-3 py-[10px] text-[11.5px] tabular-nums', className)}>{children}</td>;
}

function MuroRowEl({ row, tick }: { row: MuroRow; tick: number }) {
  const up = row.chg >= 0;
  const precio = jitter(row.precio, tick, row.ticker.length * 7 + 1, 0.0004);
  return (
    <tr className="sk-tr">
      <Td>
        <div className="flex items-center gap-2.5">
          <Logo ticker={row.ticker} color={row.logo} size={24} />
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-[12.5px] font-bold text-[var(--sk-text)]">{row.ticker}</span>
              <span className="text-[9.5px] font-medium text-[var(--sk-dim)]">{row.nombre}</span>
              {row.banderas.map((b, i) => (
                <span key={i} className="text-[9.5px]">{b}</span>
              ))}
            </div>
            <div className={cn('text-[9.5px] font-medium', up ? 'text-[var(--sk-green)] opacity-85' : 'text-[var(--sk-red)] opacity-85')}>{row.chgTxt}</div>
          </div>
        </div>
      </Td>
      <Td>
        <LiveValue value={precio} format={(v) => `$${fmtNum(v)}`} className={cn('text-[12px] font-bold', up ? 'text-[var(--sk-green)]' : 'text-[var(--sk-red)]')} />
        <div className={cn('text-[9.5px] font-semibold', up ? 'text-[var(--sk-green)] opacity-85' : 'text-[var(--sk-red)] opacity-85')}>{fmtPct(row.chg)}</div>
      </Td>
      <Td className="whitespace-nowrap text-right">
        <span className="text-[var(--sk-body)]">IV <b className="text-[var(--sk-blue-soft)]">{row.iv.toFixed(2)}%</b></span>
        <div className="text-[9px] font-medium text-[var(--sk-dim)]">σ <b className="text-[var(--sk-mut)]">{row.sigma.toFixed(2)}</b></div>
      </Td>
      <Td className="text-right text-[var(--sk-mut)]">
        {row.max ? (
          <>
            <div className="text-[10.5px] font-semibold text-[var(--sk-body)]">↑ {fmtNum(row.max)}</div>
            <div className="text-[10.5px] font-semibold text-[var(--sk-mut)]">↓ {fmtNum(row.min)}</div>
          </>
        ) : '—'}
      </Td>
      <Td className="text-right text-[12px] font-bold text-[var(--sk-green)]">{row.cw ?? '—'}</Td>
      <Td className="text-right text-[12px] font-bold text-[var(--sk-red)]">{row.pw ?? '—'}</Td>
      <Td className="text-right text-[12px] font-bold text-[var(--sk-pink)]">🧲 {row.iman ?? '—'}</Td>
      <Td className="text-right text-[12px] font-bold text-[var(--sk-amber)]">{row.mp ?? '—'}</Td>
      <Td className="text-right text-[var(--sk-dim)]">{row.gex}</Td>
      <Td className="text-right text-[var(--sk-dim)]">—</Td>
      <Td className="text-right text-[var(--sk-dim)]">—</Td>
      <Td>
        <div className="flex flex-col items-end gap-1">
          <SplitBar c={row.dpC} cp={row.dpCp} p={row.dpP} pp={row.dpPp} />
          <div className="text-[9px] font-semibold text-[var(--sk-body)]">
            <AnimatedNumber value={row.dp} format={(v) => fmtCompact(v, 1)} />
          </div>
        </div>
      </Td>
      <Td>
        <div className="flex flex-col items-end gap-1">
          <SplitBar c={row.preC} cp={row.preCp} p={row.preP} pp={row.prePp} />
          <div className="text-[9px] font-semibold text-[var(--sk-body)]">
            <AnimatedNumber value={row.pre} format={(v) => fmtCompact(v, 1)} />
          </div>
        </div>
      </Td>
    </tr>
  );
}

export function MurosView() {
  const tick = useTick(2400);
  return (
    <Stagger className="space-y-4" gap={0.05}>
      <Item className="flex flex-wrap items-center gap-1.5">
        <span className="sk-chip"><MoonStar className="h-3 w-3 text-[var(--sk-pink)]" /> AFTER-HOURS <b>4:00 PM – 8:00 PM ET</b></span>
        <span className="sk-chip purp">vencimiento <b>más cercano</b></span>
        <span className="sk-chip">pincha una fila <b>para ver sus niveles</b></span>
        <span className="sk-chip">⇅ Ordenar</span>
        <span className="sk-chip ml-auto">cerrada · foto de las <b>7:55 PM ET</b> <RefreshCw className="h-3 w-3" /></span>
      </Item>

      <Item>
        <div className="sk-card overflow-hidden">
          <div className="flex flex-wrap items-center gap-2.5 px-5 pb-3 pt-4">
            <div className="sk-sec-t">1. Mapa de muros <small>· vencimiento más cercano · pincha una fila para ver sus niveles</small></div>
            <div className="sk-seg ml-auto">
              <button data-active={true}>Por sector</button>
              <button>Plano</button>
            </div>
          </div>
          <div className="overflow-x-auto border-t border-[var(--sk-border)]">
            <table className="w-full min-w-[1080px] border-collapse">
              <thead>
                <tr className="border-b border-[var(--sk-border)]">
                  <Th>ACTIVO</Th>
                  <Th>🔥 PRECIO</Th>
                  <Th>IV · σ</Th>
                  <Th>↑↓ MÁX · MÍN</Th>
                  <Th className="text-[var(--sk-green)] opacity-80">CALL WALL</Th>
                  <Th className="text-[var(--sk-red)] opacity-80">PUT WALL</Th>
                  <Th className="text-[var(--sk-pink)] opacity-80">🧲 IMÁN</Th>
                  <Th className="text-[var(--sk-amber)]/80">MAX PAIN</Th>
                  <Th>GEX CADENA ⌀</Th>
                  <Th>PRESIÓN</Th>
                  <Th>NIVELES CLAVE</Th>
                  <Th>DAILY PREMIUM</Th>
                  <Th>PREMIUM</Th>
                </tr>
              </thead>
              <tbody>
                {MUROS_SECTORS.map((sector) => (
                  <Fragment key={sector.key}>
                    <tr className="sk-sector-row">
                      <td colSpan={13} className="px-3 py-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-[18px] w-[18px] items-center justify-center rounded-md bg-[rgba(62,123,250,.15)] text-[9.5px] font-bold text-[var(--sk-blue-soft)]">
                            {sector.key}
                          </span>
                          <span className="text-[11px] font-bold tracking-[0.6px] text-[var(--sk-body)]">{sector.label}</span>
                          <span className="text-[10px] font-medium text-[var(--sk-dim)]">({sector.rows.length})</span>
                          <span className="ml-auto hidden text-[9.5px] font-medium tracking-[0.4px] text-[var(--sk-dim)] md:block">
                            CALL WALL · PUT WALL · 🧲 IMÁN · MAX PAIN
                          </span>
                        </div>
                      </td>
                    </tr>
                    {sector.rows.map((row) => (
                      <MuroRowEl key={row.ticker} row={row} tick={tick} />
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Item>
    </Stagger>
  );
}
