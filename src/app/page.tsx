'use client';

// Página única: NATSUKI (asistente virtual paisa) por defecto + Sakura (desk de
// trading) como vista alternativa en la misma página, con píldora para alternar.

import { useState } from 'react';
import { SakuraShell } from '@/components/sakura/shell';
import { ThemeProvider } from '@/components/sakura/theme';
import { NatsukiApp } from '@/components/natsuki/natsuki-app';

type Vista = 'natsuki' | 'sakura';

export default function Home() {
  const [vista, setVista] = useState<Vista>('natsuki');
  const otra = vista === 'natsuki' ? 'sakura' : 'natsuki';

  return (
    <>
      {vista === 'natsuki' ? (
        <NatsukiApp />
      ) : (
        <ThemeProvider>
          <SakuraShell />
        </ThemeProvider>
      )}
      <button
        onClick={() => setVista(otra)}
        aria-label={otra === 'natsuki' ? 'Abrir Natsuki, asistente virtual' : 'Abrir Sakura, desk de trading'}
        className="fixed bottom-4 right-4 z-[90] inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[12.5px] font-bold tracking-tight shadow-2xl transition-transform active:scale-95"
        style={{
          background: otra === 'natsuki'
            ? 'linear-gradient(135deg, #8b5cf6, #d946ef)'
            : 'linear-gradient(135deg, #3e7bfa, #7c5cf0)',
          color: '#fff',
        }}
      >
        {otra === 'natsuki' ? (
          <>
            <span className="inline-block h-2 w-2 rounded-full bg-white/80" />
            Natsuki
          </>
        ) : (
          <>
            <span className="inline-block h-2 w-2 rounded-full bg-white/80" />
            Sakura
          </>
        )}
      </button>
    </>
  );
}
