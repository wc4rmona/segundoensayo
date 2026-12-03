'use client';

// Voz en vivo de NATSUKI — lip-sync REAL.
// Conecta cada chunk WAV del TTS a un AnalyserNode y expone la energía RMS
// instantánea (0..1) con suavizado. El avatar la usa para abrir/acelerar
// los labios justo con el sonido y DETENERLOS en los silencios entre frases:
// la boca sigue el ritmo de la voz, no un temporizador.

class VozManager {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private datos: Uint8Array<ArrayBuffer> | null = null;
  private energiaSuave = 0;
  private viva = false;

  private asegurar(): boolean {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const w = window as unknown as {
        AudioContext?: typeof AudioContext;
        webkitAudioContext?: typeof AudioContext;
      };
      const AC = w.AudioContext ?? w.webkitAudioContext;
      if (!AC) return false;
      try {
        this.ctx = new AC();
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 512;
        this.analyser.smoothingTimeConstant = 0.5;
        this.datos = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
      } catch {
        this.ctx = null;
        this.analyser = null;
        return false;
      }
    }
    return true;
  }

  // Contexto corriendo (permiso de autoplay concedido). Si está suspendido
  // intenta reanudarlo una vez más; devuelve false si sigue bloqueado.
  corriendo(): boolean {
    if (!this.asegurar() || !this.ctx) return false;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
      return false;
    }
    return this.ctx.state === 'running';
  }

  // ACTIVA el contexto y ESPERA el resume (promesa): necesario porque el
  // resume es asíncrono y con un solo trozo de audio no hay segunda oportunidad
  // de conectar los labios. Llamar dentro del gesto del usuario.
  async activar(): Promise<boolean> {
    if (!this.asegurar() || !this.ctx) return false;
    if (this.ctx.state !== 'running') {
      try {
        await this.ctx.resume();
      } catch {
        /* bloqueado: queda el habla visual */
      }
    }
    return this.ctx.state === 'running';
  }

  // Enruta el audio de un elemento por el analizador. Devuelve true si la
  // conexión quedó lista y el contexto está corriendo (labios sincronizados).
  conectar(el: HTMLAudioElement): boolean {
    if (!this.asegurar() || !this.ctx || !this.analyser) return false;
    try {
      const src = this.ctx.createMediaElementSource(el);
      src.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
      return this.ctx.state === 'running';
    } catch {
      return false;
    }
  }

  iniciar() {
    this.viva = true;
    this.energiaSuave = 0;
  }

  detener() {
    this.viva = false;
    this.energiaSuave = 0;
  }

  // RMS instantáneo con ataque rápido y caída suave (curva natural de boca).
  energia(): number {
    if (!this.viva || !this.analyser || !this.datos) return 0;
    this.analyser.getByteTimeDomainData(this.datos);
    let s = 0;
    for (let i = 0; i < this.datos.length; i++) {
      const v = (this.datos[i] - 128) / 128;
      s += v * v;
    }
    const rms = Math.sqrt(s / this.datos.length);
    const e = Math.min(1, rms * 3.4);
    this.energiaSuave =
      e > this.energiaSuave
        ? this.energiaSuave + (e - this.energiaSuave) * 0.55
        : this.energiaSuave + (e - this.energiaSuave) * 0.16;
    return this.energiaSuave;
  }
}

export const voz = new VozManager();
