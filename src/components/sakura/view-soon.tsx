'use client';

// Vista "pronto" v2 — empty state estilo dashboard negro
import { Item, Stagger } from './anim';

const SOON_INFO: Record<string, { emoji: string; title: string; desc: string; bullets: string[] }> = {
  mm: { emoji: '🧠', title: 'MM Tracker', desc: 'Vigilancia de market makers en vivo.', bullets: ['Dónde está expuesto cada MM por strike', 'Cuándo cubren y con qué tamaño', 'Conflicto directo: tu posición vs su inventario'] },
  scalping: { emoji: '⚡', title: 'Scaling', desc: 'Gatillos rápidos 0DTE con doctrina propia.', bullets: ['Ventanas horarias de mayor fill', 'R:R mínimo y gestión de salida', 'Integración con la capa 4 del protocolo'] },
  seguimiento: { emoji: '🎯', title: 'Seguimiento', desc: 'Tus niveles y contratos en una sola vista.', bullets: ['Watchlist de muros e imanes por ticker', 'Alertas de touch → break → fail', 'Historial de cómo defendió cada nivel'] },
  footprint: { emoji: '🔥', title: 'Footprint · Heatmap', desc: 'El tape del subyacente, vela a vela.', bullets: ['Delta acumulada y big prints', 'Mapa de calor bid/ask por nivel', 'Divergencia precio vs flujo'] },
  flowfeed: { emoji: '📡', title: 'Flow Feed', desc: 'El dinero fresco en tiempo real.', bullets: ['Prints grandes con % del OI', 'Filtro single-leg vs multi-leg', 'Barridos detectados automáticamente'] },
  paper: { emoji: '💵', title: 'Paper $$$', desc: 'El circuito de práctica con P&L real de papel.', bullets: ['Abrir con E/SL/TP y R:R obligatorio', 'Veredicto CONTINUAR / REDUCIR / SALIR', 'Doctrina ganadora registrada'] },
  backtest: { emoji: '🔬', title: 'Backtest', desc: 'Cada gatillo, medido sobre el histórico.', bullets: ['Hit-rate por tipo de nivel', 'Qué régimen paga más: γ+ vs γ−', 'Curva de equity del protocolo'] },
  ajustes: { emoji: '⚙️', title: 'Ajustes', desc: 'Tu desk, a tu medida.', bullets: ['Perfiles Wil / Meli', 'Umbrales del detector de gatillos', 'Alertas y horarios de sesión'] },
};

export function SoonView({ id }: { id: string }) {
  const info = SOON_INFO[id] ?? { emoji: '🌸', title: 'Módulo', desc: 'En construcción.', bullets: [] };
  return (
    <Stagger className="mx-auto max-w-xl space-y-3 pt-12" gap={0.08}>
      <Item className="text-center text-[40px]">{info.emoji}</Item>
      <Item className="text-center">
        <h2 className="text-[20px] font-bold tracking-tight text-[var(--sk-text)]">{info.title}</h2>
        <p className="mt-1 text-[12.5px] font-medium text-[var(--sk-mut)]">{info.desc}</p>
      </Item>
      <Item className="sk-card space-y-2 p-5 text-left">
        {info.bullets.map((b, i) => (
          <div key={b} className="sk-row flex items-start gap-3 p-3">
            <div className={['sk-num c-slate', 'sk-num c-amber', 'sk-num c-blue'][i % 3]}>
              {i + 1}
            </div>
            <p className="text-[11.5px] leading-relaxed text-[var(--sk-body)]">{b}</p>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="sk-estado c-pink">MÓDULO EN CONSTRUCCIÓN</span>
          <span className="sk-estado c-slate">BASE VISUAL LISTA</span>
          <span className="sk-estado c-green">DATOS LISTOS PARA ENCHUFAR</span>
        </div>
      </Item>
    </Stagger>
  );
}
