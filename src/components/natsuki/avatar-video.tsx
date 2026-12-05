'use client';

// NATSUKI — AVATAR EN VIDEO REALISTA (v11 FINAL — el pedido de Wil):
//   · CUERPO ENTERO siempre: nada de zoom, el cuadro completo de pies a cabeza
//   · MOVIMIENTO TIPO PASARELA como al principio: el video corre hacia adelante
//     en loop natural — sin scrubbing, sin gestos de cartón, sin artificios
//   · al hablar entra su video de habla (los labios se ven moverse) y al
//     terminar vuelve al paseo con un crossfade suave

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { NatsukiMood, RopaId } from '@/lib/natsuki/persona';

export const POSTER: Record<RopaId, string> = {
  denim: '/natsuki/posters/denim.png',
  clasico: '/natsuki/posters/clasico.png',
  neon: '/natsuki/posters/neon.png',
  lucy: '/natsuki/posters/lucy.png',
  deportivo: '/natsuki/posters/deportivo.png',
  gala: '/natsuki/posters/gala.png',
};

type Capa = 'a' | 'b';

type Estado = {
  activa: Capa;
  a: string;
  b: string | null;
};

type Manifesto = Partial<Record<RopaId, string[]>>;

export function AvatarVideo({
  outfit,
  hablando,
}: {
  outfit: RopaId;
  hablando: boolean;
  /* sincronizada, mood, pensando y pulso ya no se usan: el movimiento es el
     paseo natural del video, sin capas procedurales encima */
  sincronizada?: boolean;
  mood?: NatsukiMood;
  pensando?: boolean;
  pulso?: number;
}) {
  // ---- manifest de videos disponibles (idle / habla) ----
  const [manifesto, setManifesto] = useState<Manifesto>({});
  useEffect(() => {
    let muerto = false;
    fetch('/natsuki/videos/manifesto.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!muerto && j && typeof j === 'object') setManifesto(j as Manifesto);
      })
      .catch(() => {
        /* sin manifest: se usan los modos básicos */
      });
    return () => {
      muerto = true;
    };
  }, []);

  // si el atuendo no tiene video de habla según el manifest (gala, por ahora),
  // el paseo sigue corriendo: mejor cuerpo en calma que un 404
  const tieneHabla = manifesto[outfit]?.includes('habla') ?? false;
  const modo = hablando && tieneHabla ? 'habla' : 'idle';
  const src = `/natsuki/videos/${outfit}-${modo}.mp4`;

  const [est, setEst] = useState<Estado>({ activa: 'a', a: src, b: null });
  const [cargando, setCargando] = useState(true);
  const videoARef = useRef<HTMLVideoElement | null>(null);
  const videoBRef = useRef<HTMLVideoElement | null>(null);

  // Cada cambio de video entra por la capa oculta y hace crossfade.
  // El cambio se realiza en un efecto, nunca durante el render de React.
  useEffect(() => {
    const visible = est.activa === 'a' ? est.a : est.b;
    if (visible === src) return;
    // Este efecto coordina el cambio de fuente de video con el búfer oculto.
    // El setState es intencional: no deriva UI del mismo estado, inicia una carga externa.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCargando(true);
    setEst((prev) => {
      const actual = prev.activa === 'a' ? prev.a : prev.b;
      if (actual === src) return prev;
      if (prev.activa === 'a') {
        if (prev.b === src) return { ...prev, activa: 'b' };
        return { activa: 'b', a: prev.a, b: src };
      }
      if (prev.a === src) return { ...prev, activa: 'a' };
      return { activa: 'a', a: prev.a, b: src };
    });
  }, [src, est.activa, est.a, est.b]);

  // precarga los videos del atuendo SOLO según el manifest: jamás se pide un
  // video que no existe (gala-habla, etc.)
  useEffect(() => {
    if (!manifesto[outfit]) return;
    for (const m of manifesto[outfit] ?? []) {
      const v = document.createElement('video');
      v.preload = 'auto';
      v.muted = true;
      v.src = `/natsuki/videos/${outfit}-${m}.mp4`;
      v.load();
    }
  }, [outfit, manifesto]);

  // ---- DESBLOQUEO por gesto: al primer toque de Wil, arrancan los videos
  // si el autoplay quedó bloqueado (y en segundo plano/pestaña restaurada) ----
  useEffect(() => {
    const desbloquear = () => {
      for (const ref of [videoARef, videoBRef]) {
        const v = ref.current;
        if (v && v.paused && v.readyState >= 2) {
          v.play().catch(() => {});
        }
      }
    };
    window.addEventListener('natsuki-tap', desbloquear);
    document.addEventListener('visibilitychange', desbloquear);
    return () => {
      window.removeEventListener('natsuki-tap', desbloquear);
      document.removeEventListener('visibilitychange', desbloquear);
    };
  }, []);

  const alLista = (ref: React.MutableRefObject<HTMLVideoElement | null>, esActiva: boolean) => {
    if (!esActiva) return;
    const v = ref.current;
    if (v) {
      v.play().catch(() => {
        /* autoplay bloqueado: queda el póster hasta el primer toque */
      });
    }
    setCargando(false);
  };

  const { activa: capaActiva, a: srcA, b: srcB } = est;

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* CUERPO ENTERO (v11): el cuadro completo del video 720x1440, de pies a
          cabeza — sin zoom, sin recortes, como Wil lo pidió */}
      <div className="absolute inset-0">
        {/* póster: primera impresión instantánea y respaldo si falla el video */}
        <img
          src={POSTER[outfit]}
          alt="Natsuki"
          className="absolute inset-0 h-full w-full object-contain object-center"
        />

        <motion.video
          ref={videoARef}
          key={srcA ?? 'a'}
          src={srcA ?? undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          onLoadedData={() => alLista(videoARef, capaActiva === 'a')}
          onError={() => {
            if (capaActiva === 'a') setCargando(false);
          }}
          animate={{ opacity: capaActiva === 'a' ? 1 : 0 }}
          transition={{ duration: 0.55, ease: 'easeInOut' }}
          className="absolute inset-0 h-full w-full object-contain object-center"
        />

        {srcB && (
          <motion.video
            ref={videoBRef}
            key={srcB}
            src={srcB}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            onLoadedData={() => alLista(videoBRef, capaActiva === 'b')}
            onError={() => {
              if (capaActiva === 'b') setCargando(false);
            }}
            animate={{ opacity: capaActiva === 'b' ? 1 : 0 }}
            transition={{ duration: 0.55, ease: 'easeInOut' }}
            className="absolute inset-0 h-full w-full object-contain object-center"
          />
        )}
      </div>

      {/* halo violeta que integra el video con la UI */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 90% at 50% 8%, rgba(168,85,247,0.14), transparent 55%)',
        }}
      />

      {cargando && (
        <div className="absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-full bg-black/50 px-2.5 py-1 backdrop-blur-md border border-white/10">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-300" />
          <span className="text-[10px] font-semibold tracking-wide text-white/70">
            Natsuki llegando…
          </span>
        </div>
      )}
    </div>
  );
}
