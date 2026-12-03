'use client';

// Primitivas de animación Sakura — el lenguaje de movimiento de los videos de referencia
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { cn } from '@/lib/utils';

/* ------------------------------ uso general ------------------------------ */

export const EASE = [0.22, 1, 0.36, 1] as const;

export function Stagger({
  children,
  className,
  delay = 0,
  gap = 0.045,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  gap?: number;
}) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap, delayChildren: delay } } }}
    >
      {children}
    </motion.div>
  );
}

export function Item({
  children,
  className,
  y = 10,
}: {
  children: ReactNode;
  className?: string;
  y?: number;
}) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y, scale: 0.995 },
        show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.42, ease: EASE } },
      }}
    >
      {children}
    </motion.div>
  );
}

/* --------------------------- números y ticks ---------------------------- */

export function AnimatedNumber({
  value,
  format = (v: number) => String(Math.round(v)),
  className,
}: {
  value: number;
  format?: (v: number) => string;
  className?: string;
}) {
  const mv = useMotionValue(value);
  const spring = useSpring(mv, { stiffness: 140, damping: 28, mass: 0.6 });
  useEffect(() => {
    mv.set(value);
  }, [value, mv]);
  const text = useTransform(spring, (v) => format(v));
  return <motion.span className={cn('tabular-nums', className)}>{text}</motion.span>;
}

export function useTick(ms = 2200) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT((x) => x + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
  return t;
}

export function jitter(base: number, t: number, seed: number, amp = 0.0011): number {
  const x = Math.sin(seed * 12.9898 + t * 78.233) * 43758.5453;
  const r = (x - Math.floor(x)) * 2 - 1;
  return base * (1 + r * amp);
}

export function LiveValue({
  value,
  format,
  className,
}: {
  value: number;
  format: (v: number) => string;
  className?: string;
}) {
  const [prev, setPrev] = useState(value);
  const [flash, setFlash] = useState<{ dir: 'up' | 'down'; n: number } | null>(null);

  // patrón documentado "adjusting state when a prop changes" (react.dev)
  if (Math.abs(value - prev) > 1e-9) {
    const dir = value > prev ? 'up' : 'down';
    setPrev(value);
    setFlash({ dir, n: (flash?.n ?? 0) + 1 });
  }

  useEffect(() => {
    if (!flash) return;
    const id = setTimeout(() => setFlash(null), 700);
    return () => clearTimeout(id);
  }, [flash]);

  return (
    <span
      className={cn(
        'inline-block rounded-[4px] px-[3px] transition-colors duration-300',
        flash?.dir === 'up' && 'bg-[var(--sk-flash-up)] text-[var(--sk-green)]',
        flash?.dir === 'down' && 'bg-[var(--sk-flash-dn)] text-[var(--sk-red)]',
        className
      )}
    >
      <AnimatedNumber value={value} format={format} />
    </span>
  );
}

/* ------------------------------- decoración ------------------------------ */

export function PulseDot({ className, color = '#EF4444' }: { className?: string; color?: string }) {
  return (
    <span className={cn('relative flex h-1.5 w-1.5', className)}>
      <motion.span
        className="absolute inline-flex h-full w-full rounded-full"
        style={{ backgroundColor: color }}
        animate={{ opacity: [0.9, 0.3, 0.9], scale: [1, 1.9, 1] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
      />
      <span className="relative inline-flex h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
    </span>
  );
}

export function Logo({ ticker, color, size = 20 }: { ticker: string; color: string; size?: number }) {
  const letter = ticker.slice(0, 1);
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full font-bold"
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        color: color === '#E5E7EB' ? '#111' : '#fff',
        fontSize: size * 0.55,
        border: '1px solid rgba(255,255,255,0.10)',
        boxShadow: '0 1px 2px rgba(0,0,0,0.4)',
      }}
    >
      {letter}
    </span>
  );
}

export function SakuraFlower({ size = 26, tone = 'pink' }: { size?: number; tone?: 'pink' | 'white' }) {
  const petal = tone === 'white' ? '#FFFFFF' : 'var(--sk-pink)';
  const core = tone === 'white' ? 'rgba(255,255,255,0.92)' : '#FCE7F3';
  const heart = tone === 'white' ? 'rgba(255,255,255,0.85)' : 'var(--sk-pink)';
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden>
      {[0, 72, 144, 216, 288].map((r) => (
        <motion.ellipse
          key={r}
          cx="24"
          cy="14.5"
          rx="6.2"
          ry="10"
          opacity={0.92}
          transform={`rotate(${r} 24 24)`}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.92 }}
          transition={{ duration: 0.6, ease: EASE }}
          style={{ transformOrigin: '24px 24px', fill: petal }}
        />
      ))}
      <circle cx="24" cy="24" r="3.4" style={{ fill: core }} />
      <circle cx="24" cy="24" r="1.5" style={{ fill: heart }} />
    </svg>
  );
}
