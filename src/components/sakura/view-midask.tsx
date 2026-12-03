'use client';

// Vista MidAsk v2 — contenido Sakura en el lenguaje del dashboard negro (Amplio):
// cards de wallet/gráfico, tabla de señales, countdown de vencimiento, reglas y anatomía
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Download, Plus, XCircle, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { fmtUsd, seriesFromWaypoints } from '@/lib/sakura/fmt';
import { MIDASK_LIVE_POOL, MIDASK_META, MIDASK_ROWS, type SignalRow } from '@/lib/sakura/data';
import { Item, LiveValue, Logo, PulseDot, Stagger, useTick } from './anim';
import { EASE } from './anim';
import { DonutChart, DrawnLine } from './charts';

/* ------------------------- anatomía de la señal (SVG) ------------------------ */

function AnatomiaSenal({ row }: { row: SignalRow }) {
  const y = (v: number) => 30 + (4.6 - v) * 120;
  const ask = y(row.sale);
  const mid = y(row.mid);
  const stop = y(row.stop);
  const bolA = y(3.85);
  const bolB = y(3.6);
  const d = `M 30 140 L 60 118 L 95 135 L 125 100 L 155 130 L 185 152 L 215 120 L 240 ${mid.toFixed(0)} L 270 62 L 300 70 L 330 52 L 352 60`;

  return (
    <svg viewBox="0 0 404 300" width="100%" role="img" aria-label="Anatomía de la señal MidAsk">
      <rect x="16" y={ask - 14} width="300" height={mid - ask + 14} style={{ fill: 'var(--sk-green)' }} opacity="0.08" />
      <rect x="16" y={bolA} width="300" height={bolB - bolA} style={{ fill: 'var(--sk-amber)' }} opacity="0.07" />
      <rect x="16" y={stop} width="300" height={272 - stop} style={{ fill: 'var(--sk-red)' }} opacity="0.08" />
      <line x1="16" y1={ask} x2="316" y2={ask} style={{ stroke: 'var(--sk-green)' }} strokeWidth="1.4" strokeDasharray="6 4" opacity="0.85" />
      <line x1="16" y1={mid} x2="316" y2={mid} style={{ stroke: 'var(--sk-violet)' }} strokeWidth="1.5" strokeDasharray="8 3 2 3" opacity="0.95" />
      <line x1="16" y1={bolB} x2="316" y2={bolB} style={{ stroke: 'var(--sk-amber)' }} strokeWidth="1.2" strokeDasharray="5 4" opacity="0.8" />
      <line x1="16" y1={stop} x2="316" y2={stop} style={{ stroke: 'var(--sk-red)' }} strokeWidth="1.2" strokeDasharray="5 4" opacity="0.8" />
      <text x="322" y={ask + 2.5} fontSize="7.4" fontWeight="700" style={{ fill: 'var(--sk-green)' }}>SALE · ASK</text>
      <text x="322" y={ask + 11.5} fontSize="7.4" fontWeight="600" style={{ fill: 'var(--sk-green)' }}>{fmtUsd(row.sale, 2)}</text>
      <text x="322" y={mid + 2.5} fontSize="7.4" fontWeight="700" style={{ fill: 'var(--sk-violet)' }}>ENTRADA · MID</text>
      <text x="322" y={mid + 11.5} fontSize="7.4" fontWeight="600" style={{ fill: 'var(--sk-violet)' }}>{fmtUsd(row.mid, 2)}</text>
      <text x="322" y={bolB + 2.5} fontSize="7.4" fontWeight="700" style={{ fill: 'var(--sk-amber)' }}>BOLSILLO 0.618</text>
      <text x="322" y={stop + 2.5} fontSize="7.4" fontWeight="700" style={{ fill: 'var(--sk-red)' }}>STOP −30%</text>
      <text x="322" y={stop + 11.5} fontSize="7.4" fontWeight="600" style={{ fill: 'var(--sk-red)' }}>{fmtUsd(row.stop, 2)}</text>
      <text x="20" y={bolA - 4} fontSize="7" fontWeight="600" style={{ fill: 'var(--sk-amber)' }}>BOLSILLO DE VIGILANCIA</text>
      <text x="20" y={stop + 16} fontSize="7" fontWeight="600" style={{ fill: 'var(--sk-red)' }}>ZONA DE STOP</text>
      <text x="20" y={ask - 6} fontSize="7" fontWeight="600" style={{ fill: 'var(--sk-green)' }}>ZONA DE GANANCIA</text>
      <motion.path
        d={d}
        fill="none"
        style={{ stroke: 'var(--sk-blue)' }}
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0.5 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.4, ease: 'easeInOut' }}
      />
      <text x="150" y="122" fontSize="11" fontWeight="700" fontStyle="italic" style={{ fill: 'var(--sk-blue)' }}>gap</text>
      <motion.circle
        cx="240"
        cy={mid}
        r="7.5"
        strokeWidth="2"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 1.1, duration: 0.4, ease: EASE }}
        style={{ fill: 'var(--sk-card)', stroke: 'var(--sk-green)', transformOrigin: '240px 73px' }}
      />
      <text x="235" y={mid + 2.6} fontSize="6.4" fontWeight="700" style={{ fill: 'var(--sk-green)' }}>BUY</text>
      <rect x="226" y={stop + 4} width="52" height="6.5" rx="3" style={{ fill: 'var(--sk-red)' }} />
      <text x="248" y={stop + 9.6} fontSize="5.4" fontWeight="700" style={{ fill: 'var(--sk-card)' }} textAnchor="middle">SL</text>
      <text x="166" y="290" fontSize="7.4" fontWeight="600" style={{ fill: 'var(--sk-amber)' }} textAnchor="middle">
        BE: stop a entrada en cuanto la venta al ASK cubre el gap ({fmtUsd(row.sale - row.mid, 2)} por acción)
      </text>
    </svg>
  );
}

/* ------------------------------ fila de señal ------------------------------- */

function EstadoPill({ row }: { row: SignalRow }) {
  if (row.estado === 'cancela') {
    return <span className="sk-estado c-red shrink-0">NO ENTRES · CANCELA</span>;
  }
  return row.seDio === 'si'
    ? <span className="sk-estado c-green shrink-0">SE DIO</span>
    : <span className="sk-estado c-blue shrink-0">GESTIONANDO</span>;
}

function SignalRowEl({ row, isNew, tick }: { row: SignalRow; isNew?: boolean; tick: number }) {
  return (
    <motion.div
      layout
      initial={isNew ? { opacity: 0, y: -10, backgroundColor: 'rgba(244,114,182,0.08)' } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0, backgroundColor: 'rgba(244,114,182,0)' }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.4, ease: EASE }}
      className="sk-tr flex flex-wrap items-start gap-2.5 px-3 py-2.5"
    >
      <span className="mt-[2px] w-[38px] shrink-0 text-[11px] font-semibold tabular-nums text-[var(--sk-dim)]">{row.hora}</span>
      <Logo ticker={row.ticker} color={row.color} size={22} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="text-[12.5px] font-bold tracking-tight text-[var(--sk-text)]">{row.ticker}</span>
          <span className={cn('sk-estado', row.tipo === 'PUT' ? 'c-red' : 'c-green')}>
            {row.tipo} {row.strike}
          </span>
          <span className="text-[11.5px] font-semibold text-[var(--sk-body)]">
            <span className="text-[var(--sk-pink)]">.</span>{row.contrato.slice(1)}
          </span>
          <span className="text-[10.5px] font-medium tabular-nums text-[var(--sk-mut)]">
            ({row.dte} d) · Vol <b className="text-[var(--sk-body)]">{row.vol}</b> · OI <b className="text-[var(--sk-body)]">{row.oi}</b> · Δ{' '}
            <b className="text-[var(--sk-body)]">{row.delta}</b> · Θ <b className="text-[var(--sk-body)]">{row.theta}</b>
          </span>
          <span className="text-[10.5px] font-medium text-[var(--sk-mut)]">{row.estadoTxt}</span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 pl-0.5 text-[10.5px]">
          <span className="tabular-nums text-[var(--sk-mut)]">
            bid <b className="text-[var(--sk-text)]">{fmtUsd(row.bid)}</b> / ask <b className="text-[var(--sk-text)]">{fmtUsd(row.ask)}</b>
          </span>
          <span className="sk-estado c-violet" style={{ background: 'rgba(167,139,250,.12)', color: 'var(--sk-violet)', border: '1px solid rgba(167,139,250,.25)' }}>
            MID {fmtUsd(row.mid)} (activo ≈ {fmtUsd(row.midActivo)})
          </span>
          <span className="sk-estado c-green">● sale {fmtUsd(row.sale)} (activo ≈ {fmtUsd(row.saleActivo + Math.sin((tick + row.vol) * 2.3) * 0.1)})</span>
          <LiveValue
            value={row.pnl}
            format={(v) => `+${fmtUsd(v, 0)} (${row.pnlPct}%)`}
            className="rounded-full px-1.5 py-0.5 font-bold text-[var(--sk-green)]"
          />
          <span className="sk-estado c-red">
            ● stop {fmtUsd(row.stop)} ({row.stopPct}%) · <b>{fmtUsd(row.stopUsd, 0)}</b>
          </span>
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <div className="flex items-center gap-1.5">
          {(['Wil', 'Meli'] as const).map((t) => (
            <span
              key={t}
              className={cn(
                'sk-estado',
                row.trader === t ? (t === 'Wil' ? 'c-pink' : 'c-blue') : 'c-slate opacity-40'
              )}
            >
              {t}
            </span>
          ))}
          <span className={cn('sk-estado inline-flex items-center gap-1', row.seDio === 'si' ? 'c-green' : 'c-red')}>
            {row.seDio === 'si' ? <CheckCircle2 className="h-2.5 w-2.5" /> : <XCircle className="h-2.5 w-2.5" />}
            {row.seDio === 'si' ? 'Se dio' : 'No se dio'} <span className="opacity-60">· auto</span>
          </span>
        </div>
        <EstadoPill row={row} />
      </div>
    </motion.div>
  );
}

/* --------------------------- countdown vencimiento --------------------------- */

function Countdown() {
  const [s, setS] = useState(3 * 86400 + 13 * 3600 + 39 * 60 + 58);
  useEffect(() => {
    const id = setInterval(() => setS((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const tiles = [
    [String(d).padStart(2, '0'), 'DÍAS'],
    [String(h).padStart(2, '0'), 'HORAS'],
    [String(m).padStart(2, '0'), 'MIN'],
    [String(sec).padStart(2, '0'), 'SEG'],
  ] as const;
  return (
    <div className="grid grid-cols-4 gap-2">
      {tiles.map(([n, l]) => (
        <div key={l} className="sk-tile">
          <b>{n}</b>
          <span>{l}</span>
        </div>
      ))}
    </div>
  );
}

/* --------------------------------- la vista --------------------------------- */

const SENALES_SERIE = seriesFromWaypoints(
  [[0, 6], [0.14, 24], [0.28, 16], [0.42, 52], [0.55, 44], [0.7, 28], [0.85, 62], [1, 48]],
  42,
  3.5,
  88
);

export function MidAskView() {
  const [rows, setRows] = useState<SignalRow[]>(MIDASK_ROWS);
  const tick = useTick(2600);
  const [rango, setRango] = useState('Hoy');

  // aparición en vivo de señales nuevas (todo dentro del callback del intervalo)
  useEffect(() => {
    let count = 0;
    const id = setInterval(() => {
      count += 1;
      const base = MIDASK_LIVE_POOL[(count - 1) % MIDASK_LIVE_POOL.length];
      const nueva: SignalRow = {
        ...base,
        id: `live-${count}`,
        hora: new Date().toLocaleTimeString('en-US', {
          timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hour12: false,
        }),
      };
      setRows((prev) => [nueva, ...prev].slice(0, 11));
    }, 11000);
    return () => clearInterval(id);
  }, []);

  const rowsLive = rows.map((r, i) => ({
    ...r,
    midActivo: r.midActivo + Math.sin((tick + i) * 1.7) * 0.12,
    saleActivo: r.saleActivo,
    pnl: r.pnl + Math.round(Math.sin((tick + i) * 1.1) * 2),
  }));
  const hero = rowsLive.find((r) => r.ticker === 'SPY') ?? rowsLive[0];

  const ganadas = useMemo(() => rowsLive.filter((r) => r.seDio === 'si'), [rowsLive]);
  const ganancia = useMemo(() => ganadas.reduce((a, r) => a + r.pnl, 0), [ganadas]);
  const media = ganadas.length ? Math.round(ganancia / ganadas.length) : 0;

  const donutSegs = [
    { value: MIDASK_META.seDioSi, color: 'var(--sk-green)', key: 'sedio' },
    { value: MIDASK_META.seDioNo, color: 'var(--sk-red)', key: 'cancela' },
    { value: MIDASK_META.wkTrades, color: 'var(--sk-amber)', key: 'wk' },
  ];
  const donutTotal = donutSegs.reduce((a, s) => a + s.value, 0);
  const donutLegend = [
    { label: 'Se dio', color: 'var(--sk-green)', pct: Math.round((MIDASK_META.seDioSi / donutTotal) * 100) },
    { label: 'Cancela', color: 'var(--sk-red)', pct: Math.round((MIDASK_META.seDioNo / donutTotal) * 100) },
    { label: 'W-K', color: 'var(--sk-amber)', pct: Math.round((MIDASK_META.wkTrades / donutTotal) * 100) },
  ];

  return (
    <Stagger className="space-y-4" gap={0.05}>
      {/* chips de doctrina */}
      <Item className="flex flex-wrap items-center gap-1.5">
        <span className="sk-chip">gap que deja <b>≥ $30</b> al ASK</span>
        <span className="sk-chip purp">contratos <b>±60 DTE</b></span>
        <span className="sk-chip gold">órdenes <b>≥ $1M</b> institucionales</span>
        <span className="sk-chip green">feed en vivo <b>cada 11 s</b></span>
        <span className="sk-chip ml-auto"><PulseDot color="var(--sk-green)" /> hoy <b>{MIDASK_META.total.toLocaleString('en-US')}</b> en total · {MIDASK_META.fecha}</span>
        <span className="sk-chip">Papelería <b>(0)</b></span>
      </Item>

      {/* fila 1 · wallet + gráfico de señales (como Amplio: Ad wallet / Fans gained) */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <Item className="sk-card flex flex-col gap-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="sk-label">Wallet del gap <small>· paga cada salida al ASK</small></div>
              <div className="mt-1.5 flex items-end gap-2.5">
                <span className="text-[30px] font-bold leading-none tracking-tight text-[var(--sk-text)]">
                  {fmtUsd(ganancia, 0)}
                </span>
                <span className="sk-estado c-green mb-1">+{ganadas.length} ganadas</span>
              </div>
            </div>
            <span className="sk-icon-btn" aria-hidden><Plus className="h-3.5 w-3.5" /></span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              ['Entradas al MID', '5'],
              ['Salidas al ASK', '5'],
              ['Ganancia media', fmtUsd(media, 0)],
            ].map(([l, v]) => (
              <div key={l} className="sk-row px-3 py-2.5">
                <div className="text-[10px] font-semibold text-[var(--sk-mut)]">{l}</div>
                <div className="mt-0.5 text-[16px] font-bold text-[var(--sk-text)]">{v}</div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3 px-1 py-1">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[rgba(62,123,250,.13)] text-[var(--sk-blue-soft)]">
              <Zap className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-bold text-[var(--sk-text)]">BE automático</div>
              <div className="text-[11px] font-medium text-[var(--sk-mut)]">stop a entrada cuando la venta al ASK cubre el gap</div>
            </div>
            <motion.span
              className="sk-toggle"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.4, ease: EASE }}
              aria-hidden
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--sk-border)] pt-4">
            <DonutChart
              segments={donutSegs}
              centerValue={MIDASK_META.total.toLocaleString('en-US')}
              centerLabel="señales hoy"
              centerColor="var(--sk-pink)"
              size={140}
              thickness={13}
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

        <Item className="sk-card flex flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="sk-label">Señales ganadas <small>· se dio ✅ por rango</small></div>
              <div className="mt-1.5 flex items-end gap-2.5">
                <span className="text-[30px] font-bold leading-none tracking-tight text-[var(--sk-text)]">{MIDASK_META.seDioSi}</span>
                <span className="sk-estado c-green mb-1">✅ {MIDASK_META.seDioSi} · ❌ {MIDASK_META.seDioNo}</span>
              </div>
              <div className="mt-1 text-[11px] font-medium text-[var(--sk-dim)]">vs los últimos 30 días de sesión</div>
            </div>
            <div className="sk-seg">
              {['Hoy', 'Semana', 'Mes'].map((o) => (
                <button key={o} data-active={o === rango} onClick={() => setRango(o)}>{o}</button>
              ))}
            </div>
          </div>

          <div className="relative mt-4 min-h-[210px] flex-1">
            <div className="absolute left-0 top-0 flex h-[calc(100%-20px)] flex-col justify-between font-mono text-[9px] tabular-nums text-[var(--sk-dim)]">
              <span>6%</span><span>4%</span><span>2%</span><span>0</span>
            </div>
            <div className="absolute inset-0 pl-8 pb-5">
              <DrawnLine data={SENALES_SERIE} color="var(--sk-blue)" strokeWidth={2} duration={1.3} area />
            </div>
            <div className="absolute bottom-0 left-8 right-0 flex justify-between text-[9.5px] font-medium tabular-nums text-[var(--sk-dim)]">
              {['09:35', '10:30', '11:25', '12:20', '13:15', '14:10', '15:05', '15:59'].map((x) => <span key={x}>{x}</span>)}
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2 border-t border-[var(--sk-border)] pt-3.5">
            <span className="sk-estado c-blue">Este periodo</span>
            <span className="text-[11.5px] font-medium text-[var(--sk-mut)]">— la ventana 15:55–16:00 concentra los gaps de cierre</span>
          </div>
        </Item>
      </div>

      {/* fila 2 · tabla de señales + countdown (como Amplio: Campaigns on air / Next drop) */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <Item className="sk-card overflow-hidden">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 pb-3 pt-4">
            <div>
              <div className="sk-sec-t">Señales del día <small>· feed en vivo · nuevas cada 11 s</small></div>
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <span className="sk-estado c-pink">Wil <b className="ml-0.5">{MIDASK_META.wilCount}</b> <b className="text-[var(--sk-green)]">✅ {MIDASK_META.wilGood}</b> <b className="text-[var(--sk-red)]">✗ {MIDASK_META.wilBad}</b></span>
              <span className="sk-estado c-blue">Meli <b className="ml-0.5">{MIDASK_META.meliCount}</b> <b className="text-[var(--sk-green)]">✅ {MIDASK_META.meliGood}</b> <b className="text-[var(--sk-red)]">✗ {MIDASK_META.meliBad}</b></span>
              <span className="sk-estado c-slate">Se dio <b className="text-[var(--sk-green)]">✅ {MIDASK_META.seDioSi}</b> <b className="text-[var(--sk-red)]">❌ {MIDASK_META.seDioNo}</b></span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 px-5 pb-3">
            <div className="sk-seg">
              {['En vivo', 'Todas'].map((o, i) => (
                <button key={o} data-active={i === 0}>{o}</button>
              ))}
            </div>
            <span className="sk-chip">Trades W/K <b>{MIDASK_META.wkTrades}</b></span>
            <span className="sk-chip">↺ Resetear filtros</span>
            <span className="ml-auto flex items-center gap-1.5 text-[11px] font-medium text-[var(--sk-dim)]">
              ← Nuevas · Anteriores → <Download className="h-3 w-3" />
            </span>
          </div>
          <div className="space-y-0 border-t border-[var(--sk-border)]">
            <AnimatePresence initial={false}>
              {rowsLive.map((r) => (
                <SignalRowEl key={r.id} row={r} isNew={r.id.startsWith('live-')} tick={tick} />
              ))}
            </AnimatePresence>
          </div>
        </Item>

        <div className="space-y-4">
          <Item className="sk-card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="sk-label">Próximo vencimiento <small>· weekly</small></div>
                <div className="mt-0.5 text-[13px] font-bold text-[var(--sk-text)]">AMZN · Nov 16</div>
              </div>
              <span className="sk-estado c-teal">gamma flip $265.19</span>
            </div>
            <div className="mt-4">
              <Countdown />
            </div>
            <div className="mt-4">
              <div className="flex items-center justify-between text-[11px] font-medium text-[var(--sk-mut)]">
                <span>Gatillos armados</span>
                <b className="text-[var(--sk-text)]">2 de 3</b>
              </div>
              <div className="mt-1.5 h-[7px] overflow-hidden rounded-full bg-[var(--sk-track)]">
                <motion.div
                  className="h-full rounded-full bg-[var(--sk-blue)]"
                  initial={{ width: 0 }}
                  animate={{ width: '67%' }}
                  transition={{ delay: 0.4, duration: 0.7, ease: EASE }}
                />
              </div>
            </div>
          </Item>

          <Item className="sk-card p-5">
            <div className="sk-sec-t mb-3">Flujo de la señal <small>· sin intervención humana</small></div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="sk-estado c-slate">ESCANEANDO {MIDASK_META.total.toLocaleString('en-US')}</span>
              <span className="sk-arrow">→</span>
              <span className="sk-estado c-amber">ARMADO</span>
              <span className="sk-arrow">→</span>
              <span className="sk-estado c-blue">GATILLO {MIDASK_META.wkTrades}</span>
              <span className="sk-arrow">→</span>
              <span className="sk-estado c-green">SE DIO {MIDASK_META.seDioSi}</span>
              <span className="sk-arrow">→</span>
              <span className="sk-estado c-red">CANCELA {MIDASK_META.seDioNo}</span>
            </div>
            <div className="sk-metrica mt-3.5">
              <p className="text-[11px] leading-relaxed text-[var(--sk-body)]">
                <b>Cómo se mide:</b> el gap es <b className="white">ask − bid</b>; el <b className="white">MID</b> tu entrada, el{' '}
                <b className="white">ASK</b> tu salida y el <b className="white">−30%</b> tu stop. Los números caen solos de la
                cadena: no se adivinan, se miden.
              </p>
            </div>
          </Item>
        </div>
      </div>

      {/* fila 3 · anatomía + reglas */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Item className="sk-card p-5">
          <div className="sk-sec-t mb-3">
            Anatomía de la señal <small>· {hero.ticker} {hero.strike}{hero.tipo === 'CALL' ? 'C' : 'P'} · el mapa completo</small>
          </div>
          <AnatomiaSenal row={hero} />
        </Item>

        <Item className="sk-card p-5">
          <div className="sk-sec-t mb-3">Las 4 reglas de la casa <small>· nada se improvisa</small></div>
          <div className="space-y-2.5">
            <div className="sk-row flex gap-3 p-3.5">
              <span className="sk-pill c-green">ENTRADA</span>
              <div className="min-w-0">
                <div className="text-[12px] font-bold text-[var(--sk-text)]">Cuándo se activa</div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--sk-body)]">
                  Orden <b className="text-[var(--sk-text)]">≥ $1M</b> detrás y un gap que deja <b className="text-[var(--sk-text)]">≥ $30</b> al
                  vender al ASK: entra con <b className="text-[var(--sk-text)]">límite al MID</b>{' '}
                  <b className="text-[var(--sk-violet)]">{fmtUsd(hero.mid)}</b>. Si el contrato ya negociaba al MID al avisar, hay
                  ventaja — sin gap no hay señal: hay ruido.
                </p>
              </div>
            </div>
            <div className="sk-row flex gap-3 p-3.5">
              <span className="sk-pill c-blue">TOMA</span>
              <div className="min-w-0">
                <div className="text-[12px] font-bold text-[var(--sk-text)]">Salida al ASK</div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--sk-body)]">
                  Venta al <b className="text-[var(--sk-text)]">ASK {fmtUsd(hero.sale)}</b> (activo ≈ {fmtUsd(hero.saleActivo)}). La
                  ganancia <b className="text-[var(--sk-green)]">+{fmtUsd(hero.pnl, 0)} ({hero.pnlPct}%)</b> queda cerrada en el
                  ask: el gap es el objetivo, no la dirección del subyacente.
                </p>
              </div>
            </div>
            <div className="sk-row flex gap-3 p-3.5">
              <span className="sk-pill c-red">STOP</span>
              <div className="min-w-0">
                <div className="text-[12px] font-bold text-[var(--sk-text)]">Dónde se invalida</div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--sk-body)]">
                  <b className="text-[var(--sk-text)]">−30% del premium</b>: <b className="text-[var(--sk-red)]">{fmtUsd(hero.stop)}</b>{' '}
                  (activo ≈ {fmtUsd(hero.stopActivo)}), pérdida máxima <b className="text-[var(--sk-red)]">{fmtUsd(hero.stopUsd, 0)}</b>. Si
                  el contrato no respeta el MID, la señal murió y tú ya saliste.
                </p>
              </div>
            </div>
            <div className="sk-row flex gap-3 p-3.5">
              <span className="sk-pill c-amber">RATIO</span>
              <div className="min-w-0">
                <div className="text-[12px] font-bold text-[var(--sk-text)]">Filtro de matemática</div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--sk-body)]">
                  <b className="text-[var(--sk-text)]">±60 DTE</b> sobre tickers con volumen institucional: Vol{' '}
                  <b>{hero.vol}</b> · OI <b>{hero.oi}</b> · Δ <b>{hero.delta}</b>. Si el contrato no pasa el filtro, no es
                  operable — es ruido con forma de gap.
                </p>
              </div>
            </div>
          </div>
        </Item>
      </div>

      {/* fila 4 · cómo lo detecta sakura */}
      <Item className="sk-card p-5">
        <div className="sk-sec-t mb-3">Cómo lo detecta Sakura <small>· de la vela cruda a la alerta</small></div>
        <div className="grid gap-2.5 md:grid-cols-2">
          <div className="sk-row flex gap-3 p-3.5">
            <div className="sk-num c-slate">1</div>
            <div>
              <b className="text-[12px] text-[var(--sk-text)]">CADENA — dibuja el libro</b>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--sk-body)]">
                Escanea <b className="text-[var(--sk-text)]">±60 DTE</b> de los tickers con volumen institucional y la biblioteca de{' '}
                <b className="text-[var(--sk-text)]">20+ estructuras</b> descarta el ruido. Busca el contrato con órdenes{' '}
                <b className="text-[var(--sk-text)]">≥ $1M</b> detrás: un strike que queda dentro de un nivel vivo de la cadena.
              </p>
            </div>
          </div>
          <div className="sk-row flex gap-3 p-3.5">
            <div className="sk-num c-amber">2</div>
            <div>
              <b className="text-[12px] text-[var(--sk-text)]">ESTRUCTURA — muros e imanes</b>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--sk-body)]">
                Call Wall / Put Wall / imán / max pain por vencimiento. Si el strike no está anclado a un muro o a un imán, la señal
                pasa a <b className="text-[var(--sk-amber)]">vigilancia</b> — sin alerta todavía: avisar antes es vender miedo, no estructura.
              </p>
            </div>
          </div>
          <div className="sk-row flex gap-3 p-3.5">
            <div className="sk-num c-blue">3</div>
            <div>
              <b className="text-[12px] text-[var(--sk-text)]">VOLUMEN — el dinero fresco</b>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--sk-body)]">
                Vol vs OI, prints single-leg y el <b className="text-[var(--sk-text)]">gap bid-ask</b>. Si el gap deja{' '}
                <b className="text-[var(--sk-text)]">≥ $30</b> al ASK, la señal pasa a <b className="text-[var(--sk-blue-soft)]">ARMADA</b> y Sakura
                empieza a vigilar el MID.
              </p>
            </div>
          </div>
          <div className="sk-row flex gap-3 p-3.5">
            <div className="sk-num c-green">4</div>
            <div>
              <b className="text-[12px] text-[var(--sk-text)]">BARRIDO — gatillo y alerta</b>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--sk-body)]">
                El contrato toca el MID con volumen detrás y ahí emite la alerta con los cuatro números:{' '}
                <b className="text-[var(--sk-text)]">entrada al MID · salida al ASK · stop −30% · ganancia $/contrato</b>. Después, gestión:
                BE al cubrir el gap, o muere con dignidad y el log lo registra.
              </p>
            </div>
          </div>
        </div>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          <div className="sk-row px-4 py-3">
            <h4 className="mb-1 text-[10.5px] font-bold tracking-[0.8px] text-[var(--sk-violet)]">EN EL MERCADO REAL · HOY</h4>
            <p className="text-[11px] leading-relaxed text-[var(--sk-body)]">
              La captura de las 15:59 ET trae <b className="text-[var(--sk-text)]">MU $725P</b>, <b className="text-[var(--sk-text)]">AMD $580C</b> y{' '}
              <b className="text-[var(--sk-text)]">$575C</b>, <b className="text-[var(--sk-text)]">SPY 755C</b> y <b className="text-[var(--sk-text)]">NVDA 160P</b>:
              misma doctrina, distinto ticker. El patrón no sabe de tamaños — <b className="text-[var(--sk-text)]">solo de gaps</b>.
            </p>
          </div>
          <div className="sk-row px-4 py-3">
            <h4 className="mb-1 text-[10.5px] font-bold tracking-[0.8px] text-[var(--sk-violet)]">LO QUE COMPARTEN TODAS LAS SEÑALES</h4>
            <p className="text-[11px] leading-relaxed text-[var(--sk-body)]">
              Entrar con límite al MID y salir al ASK deja <b className="text-[var(--sk-text)]">≥ $30</b> con la orden grande detrás. Si el
              contrato no vuelve al MID tras avisar, <b className="text-[var(--sk-text)]">no había combustible</b>: sin fallo no hay entrada.
            </p>
          </div>
        </div>
      </Item>
    </Stagger>
  );
}
