'use client';

// Shell Sakura v3 — dos temas (oscuro negro / claro crema) + vista Resumen
// con la composición del dashboard de referencia. Transición de vistas fluida.
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { EASE } from './anim';
import { SakuraHeader, SakuraTopBar, TickerMarquee, type ViewId } from './chrome';
import { ResumenView } from './view-resumen';
import { MidAskView } from './view-midask';
import { MurosView } from './view-muros';
import { TerminalView } from './view-terminal';
import { SoonView } from './view-soon';
import { TERMINAL_TICKERBAR } from '@/lib/sakura/data';

function SakuraFooter() {
  return (
    <footer className="mt-6 border-t border-[var(--sk-border)] px-2 pt-5 text-center">
      <div className="text-[12.5px] font-medium leading-relaxed text-[var(--sk-body)]">
        «El falso rompimiento no es un error del mercado: es el <b className="text-[var(--sk-green)]">OBJETIVO</b>. La V te dice
        dónde duerme la liquidez — 1.272 te dice cuándo la están cosechando.»
      </div>
      <div className="mt-2 text-[10px] font-medium tracking-[0.4px] text-[var(--sk-dim)]">
        SAKURA AI · DESK DE WIL · señales en vivo cada 11 s · captura 13 nov AMZN/SPY · protocolo 4 capas
        CADENA → ESTRUCTURA → VOLUMEN → BARRIDO
      </div>
    </footer>
  );
}

const REAL_VIEWS: ViewId[] = ['resumen', 'midask', 'muros', 'terminal'];

export function SakuraShell() {
  const [view, setView] = useState<ViewId>('resumen');

  return (
    <div className="min-h-screen bg-[var(--sk-page)] px-2.5 py-2.5 transition-colors duration-300 sm:px-5 sm:py-5">
      <div className="sk-shell mx-auto max-w-[1440px] overflow-hidden">
        <SakuraTopBar view={view} setView={setView} />

        <div className="px-4 pb-7 sm:px-7">
          <SakuraHeader view={view} />

          <div className="sk-card mb-4 overflow-hidden">
            <TickerMarquee items={TERMINAL_TICKERBAR} />
          </div>

          <main aria-label={view}>
            <AnimatePresence mode="wait">
              <motion.div
                key={view}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: EASE }}
              >
                {view === 'resumen' && <ResumenView />}
                {view === 'midask' && <MidAskView />}
                {view === 'muros' && <MurosView />}
                {view === 'terminal' && <TerminalView />}
                {!REAL_VIEWS.includes(view) && <SoonView id={view} />}
              </motion.div>
            </AnimatePresence>
          </main>

          <SakuraFooter />
        </div>
      </div>
    </div>
  );
}
