'use client';

// Chrome Sakura v3 — lenguaje del dashboard de referencia con DOS temas:
// píldora de navegación superior + toggle sol/luna + saludo por vista
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Moon, Plus, Search, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EASE, PulseDot, SakuraFlower } from './anim';
import { useSakuraTheme } from './theme';

export type ViewId =
  | 'resumen' | 'midask' | 'muros' | 'terminal' | 'mm' | 'scalping' | 'seguimiento'
  | 'footprint' | 'flowfeed' | 'paper' | 'backtest' | 'ajustes';

export const NAV: { id: ViewId; label: string; soon?: boolean }[] = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'midask', label: 'MidAsk' },
  { id: 'muros', label: 'Muros' },
  { id: 'terminal', label: 'Terminal' },
  { id: 'mm', label: 'MM Tracker', soon: true },
  { id: 'scalping', label: 'Scaling', soon: true },
  { id: 'seguimiento', label: 'Seguimiento', soon: true },
  { id: 'footprint', label: 'Footprint', soon: true },
  { id: 'flowfeed', label: 'Flow Feed', soon: true },
  { id: 'paper', label: 'Paper $$$', soon: true },
  { id: 'backtest', label: 'Backtest', soon: true },
  { id: 'ajustes', label: 'Ajustes', soon: true },
];

export const VIEW_TITLE: Record<ViewId, { h1: string; sub: string }> = {
  resumen: { h1: 'Resumen', sub: '· el desk en un vistazo' },
  midask: { h1: 'MidAsk', sub: '· señales gap bid-ask en vivo, sin medir' },
  muros: { h1: 'Análisis multisesión', sub: '· mapa de muros por sector · after-hours' },
  terminal: { h1: 'Terminal', sub: '· beta · el ticker de la Stock list sigue todos los paneles' },
  mm: { h1: 'MM Tracker', sub: '· módulo en construcción' },
  scalping: { h1: 'Scaling', sub: '· módulo en construcción' },
  seguimiento: { h1: 'Seguimiento', sub: '· módulo en construcción' },
  footprint: { h1: 'Footprint · Heatmap', sub: '· módulo en construcción' },
  flowfeed: { h1: 'Flow Feed', sub: '· módulo en construcción' },
  paper: { h1: 'Paper $$$', sub: '· módulo en construcción' },
  backtest: { h1: 'Backtest', sub: '· módulo en construcción' },
  ajustes: { h1: 'Ajustes', sub: '· módulo en construcción' },
};

/* --------------------------------- reloj --------------------------------- */

let clockCache = '';
function tickClock(): string {
  return new Date().toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour12: false });
}
function subscribeClock(onStoreChange: () => void): () => void {
  const id = setInterval(() => {
    clockCache = tickClock();
    onStoreChange();
  }, 1000);
  return () => clearInterval(id);
}
function getClockSnapshot(): string {
  if (!clockCache) clockCache = tickClock();
  return clockCache;
}
function getClockServer(): string {
  return '--:--:--';
}

export function useMarketClock(): string {
  return useSyncExternalStore(subscribeClock, getClockSnapshot, getClockServer);
}

function etHour(): number {
  try {
    return Number(new Date().toLocaleString('en-US', { timeZone: 'America/New_York', hour: '2-digit', hour12: false }).slice(0, 2));
  } catch {
    return 12;
  }
}

function greeting(): string {
  const h = etHour();
  if (h >= 5 && h < 12) return 'Buenos días, Wil';
  if (h >= 12 && h < 20) return 'Buenas tardes, Wil';
  return 'Buenas noches, Wil';
}

// SSR-safe: el servidor y el cliente no comparten zona horaria —
// primer render idéntico (valor fijo), el saludo real llega tras hidratar
function useGreeting(): string {
  const [g, setG] = useState('Buenas tardes, Wil');
  useEffect(() => {
    setG(greeting());
  }, []);
  return g;
}

/* ----------------------------- badge de mercado ---------------------------- */

export function MarketBadge() {
  const et = useMarketClock();
  return (
    <span className="sk-estado c-red inline-flex items-center gap-2">
      <PulseDot color="var(--sk-red)" />
      Market-closed
      <span className="rounded-full bg-[var(--sk-soft)] px-1.5 py-0.5 text-[9.5px] font-semibold tabular-nums text-[var(--sk-mut)] hidden sm:inline">
        {et} ET
      </span>
    </span>
  );
}

/* ------------------------------- toggle de tema ---------------------------- */

export function ThemeToggle() {
  const { dark, toggle } = useSakuraTheme();
  return (
    <button
      className="sk-icon-btn"
      onClick={toggle}
      aria-label={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      title="Modo claro / oscuro"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={dark ? 'oscuro' : 'claro'}
          className="flex"
          initial={{ rotate: -120, opacity: 0, scale: 0.5 }}
          animate={{ rotate: 0, opacity: 1, scale: 1 }}
          exit={{ rotate: 120, opacity: 0, scale: 0.5 }}
          transition={{ duration: 0.28, ease: EASE }}
        >
          {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

/* --------------------------------- topbar --------------------------------- */

export function SakuraTopBar({
  view, setView,
}: {
  view: ViewId;
  setView: (v: ViewId) => void;
}) {
  return (
    <motion.header
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-6"
    >
      {/* logo */}
      <button onClick={() => setView('resumen')} className="flex shrink-0 items-center gap-2.5" aria-label="Sakura · inicio">
        <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-gradient-to-br from-[#3E7BFA] to-[#6C8CFF] shadow-[0_4px_14px_rgba(62,123,250,0.38)]">
          <SakuraFlower size={20} tone="white" />
        </span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-[14.5px] font-bold tracking-tight text-[var(--sk-text)]">Sakura</span>
          <span className="block text-[10px] font-medium text-[var(--sk-dim)]">AI Options Agent</span>
        </span>
      </button>

      {/* nav en píldora (ítem activo con píldora animada) · fila propia bajo lg */}
      <nav className="order-last min-w-0 flex-1 lg:order-none lg:mx-auto lg:flex-none" aria-label="Vistas Sakura">
        <div className="sk-navbox">
          {NAV.map((item, idx) => (
            <button
              key={item.id}
              onClick={(e) => {
                setView(item.id);
                // en móvil el navbox scrollea: centra la píldora elegida
                (e.currentTarget as HTMLElement).scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
              }}
              className={cn('sk-nav', idx >= 8 && view !== item.id && 'hidden 2xl:inline-flex')}
              data-active={view === item.id}
              data-soon={item.soon ? 'true' : undefined}
              aria-current={view === item.id ? 'page' : undefined}
            >
              {view === item.id && (
                <motion.span
                  layoutId="sk-navpill"
                  className="sk-navpill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <span className="relative">{item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* acciones */}
      <div className="ml-auto flex shrink-0 items-center gap-2 lg:ml-0">
        <span className="sk-icon-btn hidden md:inline-flex md:w-auto md:gap-1.5 md:px-3" aria-hidden>
          <Search className="h-3.5 w-3.5" />
          <span className="text-[11px] font-medium">⌘K</span>
        </span>
        <ThemeToggle />
        <span className="sk-icon-btn hidden sm:inline-flex" aria-label="Notificaciones">
          <span className="relative">
            <Bell className="h-3.5 w-3.5" />
            <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-[var(--sk-red)]" />
          </span>
        </span>
        <MarketBadge />
        <span
          className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[var(--sk-pink)] to-[var(--sk-violet)] text-[11px] font-bold text-white"
          aria-label="Wil"
        >
          W
        </span>
      </div>
    </motion.header>
  );
}

/* ------------------------------ cabecera página ----------------------------- */

export function SakuraHeader({ view }: { view: ViewId }) {
  const t = VIEW_TITLE[view];
  const g = useGreeting();
  const h1 = view === 'midask' || view === 'resumen' ? g : t.h1;
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.06, ease: EASE }}
      className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-1 pb-4 pt-2 sm:px-2"
    >
      <div className="min-w-0">
        <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[var(--sk-text)] sm:text-[28px]">
          {h1}
        </h1>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12.5px] font-medium text-[var(--sk-mut)]">
          {view === 'midask' ? (
            <>
              <span className="sk-estado c-green inline-flex items-center gap-1.5"><PulseDot color="var(--sk-green)" /> 4 señales en vivo</span>
              <span>·</span>
              <span>2.907 en total · 13 nov, 15:59 ET</span>
              <span>·</span>
              <span>¿Qué quieres analizar hoy?</span>
            </>
          ) : view === 'resumen' ? (
            <>
              <span className="sk-estado c-green inline-flex items-center gap-1.5"><PulseDot color="var(--sk-green)" /> 4 señales en vivo</span>
              <span>·</span>
              <span>Premium neto <b className="font-bold text-[var(--sk-text)]">-$148.5K</b> · AMZN</span>
              <span>·</span>
              <span>Gamma flip <b className="font-bold text-[var(--sk-text)]">$265.19</b></span>
            </>
          ) : (
            t.sub
          )}
        </p>
      </div>
      <div className="hidden shrink-0 items-center gap-2 sm:flex">
        <button className="sk-btn-ghost" aria-hidden>Reporte W/K · 47</button>
        <button className="sk-btn" aria-hidden>
          <Plus className="h-3.5 w-3.5" /> Nueva señal
        </button>
      </div>
    </motion.div>
  );
}

/* ------------------------------ ticker marquee ----------------------------- */

export function TickerMarquee({ items }: { items: { ticker: string; precio: number; chg: number }[] }) {
  const row = [...items, ...items];
  return (
    <div className="relative w-full overflow-hidden">
      <div className="sk-marquee flex w-max items-center gap-7 px-4 py-2">
        {row.map((it, i) => (
          <span key={`${it.ticker}-${i}`} className="flex items-center gap-2 whitespace-nowrap text-[11.5px]">
            <span className="font-bold text-[var(--sk-text)]">{it.ticker}</span>
            <span className="tabular-nums text-[var(--sk-mut)]">
              ${it.precio.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className={cn('font-semibold tabular-nums', it.chg > 0 ? 'text-[var(--sk-green)]' : it.chg < 0 ? 'text-[var(--sk-red)]' : 'text-[var(--sk-dim)]')}>
              {it.chg > 0 ? '+' : ''}{it.chg.toFixed(2)}%
            </span>
            <span className="text-[var(--sk-border2)]">·</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export { PulseDot };
