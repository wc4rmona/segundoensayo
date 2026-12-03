'use client';

// Vista Terminal v2 — rejilla 3×2 de paneles estilo dashboard negro
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { fmtCompact, fmtNum } from '@/lib/sakura/fmt';
import {
  AMZN_PRICE, CALL_PREMIUM, GEX_EXPIRIES, GEX_LADDER, GEX_LADDER_META, GEX_MATRIX, GEX_META,
  GEX_STRIKES, LEG_BARS, NET_PREMIUM, PUT_PREMIUM, TERMINAL_META, TERMINAL_TICKERBAR,
  WATCHLIST, X_LABELS,
} from '@/lib/sakura/data';
import { AnimatedNumber, Item, LiveValue, Logo, Stagger, useTick } from './anim';
import { DonutChart, GexHeatmap, GexLadder, LegBars, NetPremiumChart, Spark } from './charts';

function PanelHead({
  ticker, price, chg, title, extra,
}: {
  ticker: string;
  price: number;
  chg: number;
  title: string;
  extra?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2.5 border-b border-[var(--sk-border)] px-4 py-2.5">
      <Logo ticker={ticker} color={ticker === 'AMZN' ? '#FF9900' : '#3F3F46'} size={20} />
      <span className="text-[13px] font-bold tracking-tight text-[var(--sk-text)]">{ticker}</span>
      <span className="text-[12px] font-bold tabular-nums text-[var(--sk-text)]">
        <AnimatedNumber value={price} format={(v) => `$${fmtNum(v)}`} />
      </span>
      <span className={cn('text-[11px] font-semibold tabular-nums', chg >= 0 ? 'text-[var(--sk-green)]' : 'text-[var(--sk-red)]')}>
        {chg >= 0 ? '+' : ''}{chg.toFixed(2)}%
      </span>
      <span className="ml-1 text-[12px] font-semibold text-[var(--sk-mut)]">{title}</span>
      {extra && <div className="ml-auto flex items-center gap-2">{extra}</div>}
    </div>
  );
}

function ExpPill() {
  return <span className="sk-estado c-blue">Exp: Nov 16</span>;
}

function SegExp({ options = ['0DTE', 'Sem', 'Mes'] }: { options?: string[] }) {
  const [exp, setExp] = useState('Sem');
  return (
    <div className="sk-seg">
      {options.map((o) => (
        <button key={o} data-active={o === exp} onClick={() => setExp(o)}>{o}</button>
      ))}
    </div>
  );
}

function Panel({
  children, className, i,
}: {
  children: React.ReactNode;
  className?: string;
  i: number;
}) {
  return (
    <Item
      className={cn('min-h-0 overflow-hidden sk-card', className)}
    >
      {children}
    </Item>
  );
}

export function TerminalView() {
  const tick = useTick(2000);
  const [sel, setSel] = useState('AMZN');
  const [layout, setLayout] = useState<'2×2' | '3×2'>('3×2');

  const amznPrice = 264.40 + Math.sin(tick * 1.3) * 0.18;
  const net = TERMINAL_META.net + Math.sin(tick * 2.2) * 6e3;

  return (
    <Stagger className="space-y-4" gap={0.04}>
      <Item className="flex flex-wrap items-center gap-1.5">
        <span className="sk-chip pink">Terminal <b>beta</b></span>
        <span className="sk-chip">el ticker de la Stock list <b>sigue todos los paneles</b></span>
        <span className="ml-auto">
          <div className="sk-seg">
            {(['2×2', '3×2'] as const).map((g) => (
              <button key={g} data-active={g === layout} onClick={() => setLayout(g)}>{g}</button>
            ))}
          </div>
        </span>
      </Item>

      <div className={layout === '2×2' ? 'grid min-h-0 grid-cols-1 gap-4 lg:grid-cols-2' : 'grid min-h-0 grid-cols-1 gap-4 lg:grid-cols-3'}>
        {/* 1 · stock list */}
        <Panel i={0} className="flex flex-col">
          <div className="flex items-center gap-2 border-b border-[var(--sk-border)] px-3.5 py-2.5">
            <div className="flex flex-1 items-center gap-2 rounded-full border border-[var(--sk-border2)] bg-[var(--sk-soft)] px-3 py-1.5">
              <span className="text-[11px] font-medium text-[var(--sk-dim)]">Search Ticker…</span>
            </div>
            <span className="sk-estado c-pink">17</span>
          </div>
          <div className="grid grid-cols-[1fr_70px_58px] gap-1 px-3.5 py-2">
            <span className="sk-th">Symbol</span>
            <span className="sk-th text-right">Last</span>
            <span className="sk-th text-right">Chg%</span>
          </div>
          <div className="max-h-[330px] flex-1 space-y-1 overflow-y-auto px-2 pb-2 sk-scroll">
            {WATCHLIST.map((w, i) => (
              <button
                key={w.ticker}
                onClick={() => setSel(w.ticker)}
                className="sk-watch-row grid w-full grid-cols-[1fr_70px_58px] items-center gap-1 rounded-[10px] border px-2 py-[8px] text-left transition-colors"
                data-sel={sel === w.ticker ? 'true' : undefined}
                style={{ transitionDelay: `${i * 8}ms` }}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Logo ticker={w.ticker} color={w.logo} size={20} />
                  <span className="min-w-0">
                    <span className="block truncate text-[11.5px] font-bold text-[var(--sk-text)]">{w.ticker}</span>
                    <span className="block truncate text-[9px] font-medium text-[var(--sk-dim)]">{w.nombre}</span>
                  </span>
                </span>
                <LiveValue value={w.precio} format={(v) => `$${fmtNum(v)}`} className="text-right text-[11.5px] font-bold text-[var(--sk-text)]" />
                <span className={cn('text-right text-[10.5px] font-semibold', w.chg >= 0 ? 'text-[var(--sk-green)]' : 'text-[var(--sk-red)]')}>
                  {w.chg >= 0 ? '+' : ''}{w.chg.toFixed(2)}%
                </span>
              </button>
            ))}
          </div>
          <div className="border-t border-[var(--sk-border)] px-3.5 py-3">
            <div className="mb-1 text-[11.5px] font-bold text-[var(--sk-body)]">
              AMZN <span className="text-[var(--sk-red)]">264.40 (-1.14%)</span>
            </div>
            <Spark data={AMZN_PRICE} color="var(--sk-blue)" />
          </div>
        </Panel>

        {/* 2 · net premium */}
        <Panel i={1} className="flex flex-col">
          <PanelHead
            ticker="AMZN" price={amznPrice} chg={-1.14} title="Net Premium"
            extra={<><ExpPill /><SegExp /></>}
          />
          <div className="flex items-end gap-3 px-4 pt-3.5">
            <span className="text-[28px] font-bold leading-none tracking-tight text-[var(--sk-text)]">
              <AnimatedNumber value={net} format={(v) => fmtCompact(v, 1)} />
            </span>
            <span className="sk-estado c-pink mb-1">NET PREMIUM</span>
          </div>
          <div className="flex gap-4 px-4 pt-2 text-[10.5px] font-semibold">
            <span className="text-[var(--sk-mut)]">Net Call <b className="text-[var(--sk-green)]">{fmtCompact(TERMINAL_META.netCall, 1)}</b></span>
            <span className="text-[var(--sk-mut)]">Net Put <b className="text-[var(--sk-red)]">{fmtCompact(TERMINAL_META.netPut, 1)}</b></span>
          </div>
          <div className="relative min-h-[170px] flex-1 px-2 pb-2 pt-3">
            <div className="absolute left-3 top-3 flex flex-col gap-[22px] text-[9px] font-medium tabular-nums text-[var(--sk-dim)]">
              <span>$8K</span><span>$4K</span><span>$0</span><span>-$4K</span>
            </div>
            <div className="absolute inset-0 pl-10">
              <NetPremiumChart price={AMZN_PRICE} call={CALL_PREMIUM} put={PUT_PREMIUM} tick={tick} />
            </div>
            <div className="absolute bottom-2 left-10 right-1 flex justify-between text-[9px] font-medium tabular-nums text-[var(--sk-dim)]">
              {X_LABELS.map((x) => <span key={x}>{x}</span>)}
            </div>
          </div>
        </Panel>

        {/* 3 · trade condition */}
        <Panel i={2} className="flex flex-col">
          <PanelHead ticker="AMZN" price={amznPrice} chg={-1.14} title="Trade Condition" extra={<><ExpPill /><SegExp /></>} />
          <div className="flex items-end gap-2.5 px-4 pt-3.5">
            <span className="text-[28px] font-bold leading-none text-[var(--sk-blue-soft)]">
              <AnimatedNumber value={TERMINAL_META.singleLegPct} format={(v) => `${v.toFixed(1)}%`} />
            </span>
            <span className="sk-estado c-blue mb-1">SINGLE-LEG</span>
          </div>
          <div className="px-4 pt-1.5 text-[10.5px] font-semibold text-[var(--sk-mut)]">
            Strike · Single-Leg <b className="text-[var(--sk-blue-soft)]">{fmtCompact(TERMINAL_META.singleLeg, 1)}</b> · Multi-Leg{' '}
            <b className="text-[var(--sk-red)]">{fmtCompact(TERMINAL_META.multiLeg, 1)}</b>
          </div>
          <div className="min-h-[160px] flex-1 px-3.5 py-3">
            <LegBars rows={LEG_BARS} />
          </div>
        </Panel>

        {/* 4 · GEX heatmap */}
        <Panel i={3} className="flex flex-col">
          <PanelHead ticker="AMZN" price={amznPrice} chg={-1.14} title="GEX Heatmap" extra={<><ExpPill /><SegExp /></>} />
          <div className="flex flex-wrap items-center gap-2 px-3.5 py-2.5 text-[10.5px] font-semibold">
            <span className="sk-estado c-slate">SEMANAL</span>
            <span className="text-[var(--sk-mut)]">Net GEX <b className="text-[var(--sk-red)]">{fmtCompact(GEX_META.net, 1)}</b></span>
            <span className="text-[var(--sk-mut)]">🧲 imán <b className="text-[var(--sk-pink)]">${fmtNum(GEX_META.iman)}</b></span>
            <span className="text-[var(--sk-mut)]">CW <b className="text-[var(--sk-green)]">${fmtNum(GEX_META.cw)}</b></span>
            <span className="text-[var(--sk-mut)]">PW <b className="text-[var(--sk-red)]">${fmtNum(GEX_META.pw)}</b></span>
          </div>
          <div className="flex-1 px-3 pb-3">
            <GexHeatmap expiries={GEX_EXPIRIES} strikes={GEX_STRIKES} matrix={GEX_MATRIX} currentIdx={2} />
          </div>
        </Panel>

        {/* 5 · GEX ladder */}
        <Panel i={4} className="flex flex-col">
          <PanelHead ticker="AMZN" price={amznPrice} chg={-1.14} title="GEX Ladder" extra={<ExpPill />} />
          <div className="flex flex-wrap items-center gap-2.5 px-3.5 py-2.5 text-[10.5px] font-semibold">
            <span className="text-[var(--sk-mut)]">Net GEX <b className="text-[var(--sk-red)]">{fmtCompact(GEX_LADDER_META.net, 1)}</b></span>
            <span className="text-[var(--sk-mut)]">Notional <b className="text-[var(--sk-text)]">{fmtCompact(GEX_LADDER_META.notional, 1)}</b></span>
            <span className="text-[var(--sk-mut)]">OI <b className="text-[var(--sk-text)]">32.8K</b></span>
            <span className="text-[var(--sk-mut)]">Volume <b className="text-[var(--sk-text)]">90.2K</b></span>
            <span className="sk-estado c-amber ml-auto">— γ-Gamma Flip ${fmtNum(GEX_LADDER_META.flip)}</span>
          </div>
          <div className="px-3.5 pb-3">
            <div className="mb-1.5 text-[10px] font-medium text-[var(--sk-mut)]">
              Fórmula: <b className="text-[var(--sk-text)]">Por 1% de movimiento</b> ▾
            </div>
            <div className="h-[160px]">
              <GexLadder rows={GEX_LADDER} flip={GEX_LADDER_META.flip} />
            </div>
          </div>
        </Panel>

        {/* 6 · premium split — donut */}
        <Panel i={5} className="flex flex-col">
          <PanelHead ticker="AMZN" price={amznPrice} chg={-1.14} title="Premium Split" extra={<><ExpPill /><SegExp /></>} />
          <div className="flex flex-1 flex-wrap items-center justify-between gap-4 px-4 pb-4 pt-3">
            <DonutChart
              segments={[
                { value: Math.abs(TERMINAL_META.netCall), color: 'var(--sk-green)', key: 'calls' },
                { value: Math.abs(TERMINAL_META.netPut), color: 'var(--sk-red)', key: 'puts' },
                { value: 18, color: 'var(--sk-blue)', key: 'multi' },
              ]}
              centerValue={fmtCompact(TERMINAL_META.net, 1)}
              centerLabel="Net Premium"
              centerColor="var(--sk-pink)"
              size={168}
            />
            <div className="flex min-w-[150px] flex-col gap-3 text-[11px] font-semibold">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--sk-green)]" />
                <span className="text-[var(--sk-mut)]">Calls</span>
                <b className="ml-auto text-[var(--sk-green)]">{fmtCompact(TERMINAL_META.netCall, 1)}</b>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--sk-red)]" />
                <span className="text-[var(--sk-mut)]">Puts</span>
                <b className="ml-auto text-[var(--sk-red)]">{fmtCompact(TERMINAL_META.netPut, 1)}</b>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--sk-blue)]" />
                <span className="text-[var(--sk-mut)]">Multi-leg</span>
                <b className="ml-auto text-[var(--sk-blue-soft)]">$47.0K</b>
              </div>
              <div className="sk-metrica mt-1 text-[10px] font-medium text-[var(--sk-mut)]">
                Unusual Trades: sin señales hoy
              </div>
            </div>
          </div>
        </Panel>
      </div>

      {/* barra inferior del terminal con el ticker resumido */}
      <Item className="flex items-center gap-2 px-0.5">
        <TickerStrip />
      </Item>
    </Stagger>
  );
}

function TickerStrip() {
  return (
    <div className="flex w-full items-center gap-2 overflow-x-auto pb-1 sk-scroll">
      {TERMINAL_TICKERBAR.map((t) => (
        <span key={t.ticker} className="sk-chip shrink-0">
          <b>{t.ticker}</b>
          <span className="text-[var(--sk-mut)]">${t.precio.toLocaleString('en-US')}</span>
          <span className={cn('font-semibold', t.chg >= 0 ? 'text-[var(--sk-green)]' : 'text-[var(--sk-red)]')}>
            {t.chg >= 0 ? '+' : ''}{t.chg.toFixed(2)}%
          </span>
        </span>
      ))}
    </div>
  );
}
