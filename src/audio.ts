/**
 * Retro Dragon Quest-inspired 8-bit/16-bit Web Audio synthesizer.
 * Zero external audio assets needed — crisp, instant, works great on Intel Mac!
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopBgm();
    } else {
      this.startBgm();
    }
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    delay = 0,
    slideTo?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playSwing(): void {
    this.tone(340, 0.09, 'triangle', 0.1, 0, 140);
  }

  public playBoomerang(): void {
    this.tone(520, 0.08, 'square', 0.06, 0, 740);
    this.tone(740, 0.08, 'square', 0.05, 0.06, 480);
  }

  public playSpin(): void {
    this.tone(300, 0.14, 'sawtooth', 0.07, 0, 620);
  }

  public playFireball(): void {
    this.tone(680, 0.12, 'sawtooth', 0.07, 0, 220);
  }

  public playHit(): void {
    this.tone(220, 0.07, 'square', 0.1, 0, 90);
    this.tone(440, 0.05, 'triangle', 0.08, 0.02, 260);
  }

  public playEnemyDefeat(): void {
    this.tone(330, 0.07, 'square', 0.08, 0);
    this.tone(440, 0.07, 'square', 0.08, 0.05);
    this.tone(660, 0.12, 'square', 0.08, 0.1);
  }

  public playPlayerHurt(): void {
    this.tone(180, 0.16, 'sawtooth', 0.11, 0, 85);
  }

  public playPickup(): void {
    this.tone(587, 0.07, 'square', 0.07, 0);
    this.tone(880, 0.12, 'square', 0.07, 0.07);
  }

  public playDialogBlip(): void {
    this.tone(520 + Math.random() * 80, 0.035, 'square', 0.035);
  }

  public playSubwayChime(): void {
    // Iconic NYC subway ding-dong!
    this.tone(659.25, 0.18, 'triangle', 0.12, 0);
    this.tone(523.25, 0.28, 'triangle', 0.12, 0.18);
  }

  public playChestFanfare(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => this.tone(n, 0.12, 'square', 0.08, i * 0.09));
  }

  public playBadgeFanfare(): void {
    // Classic Dragon Quest upbeat level/badge chime
    const seq: Array<[number, number, number]> = [
      [523.25, 0.1, 0],
      [659.25, 0.1, 0.1],
      [783.99, 0.1, 0.2],
      [659.25, 0.08, 0.3],
      [1046.5, 0.32, 0.4],
    ];
    for (const [f, d, t] of seq) {
      this.tone(f, d, 'square', 0.09, t);
      this.tone(f / 2, d, 'triangle', 0.07, t);
    }
  }

  public playVictoryFanfare(): void {
    const seq: Array<[number, number, number]> = [
      [523.25, 0.12, 0],
      [523.25, 0.12, 0.13],
      [523.25, 0.12, 0.26],
      [659.25, 0.22, 0.4],
      [587.33, 0.14, 0.64],
      [659.25, 0.14, 0.8],
      [783.99, 0.2, 0.96],
      [1046.5, 0.5, 1.18],
    ];
    for (const [f, d, t] of seq) {
      this.tone(f, d, 'square', 0.09, t);
      this.tone(f * 0.5, d, 'triangle', 0.07, t);
    }
  }

  public startBgm(): void {
    if (this.muted || this.bgmTimer !== null) return;
    // Cheerful retro RPG overworld adventure melody (lightweight, quiet)
    const melody = [
      523, 0, 659, 784, 659, 0, 587, 523,
      440, 0, 523, 659, 587, 0, 0, 0,
      523, 0, 659, 784, 880, 0, 784, 659,
      587, 659, 587, 494, 523, 0, 0, 0,
    ];
    const bass = [
      131, 196, 131, 196, 147, 220, 147, 220,
      110, 165, 110, 165, 147, 196, 147, 196,
      131, 196, 131, 196, 175, 220, 175, 220,
      147, 196, 196, 147, 131, 196, 131, 0,
    ];
    this.bgmTimer = window.setInterval(() => {
      if (this.muted) return;
      const idx = this.bgmStep % melody.length;
      const m = melody[idx];
      const b = bass[idx];
      if (m > 0) this.tone(m, 0.14, 'square', 0.022);
      if (b > 0) this.tone(b, 0.15, 'triangle', 0.028);
      this.bgmStep++;
    }, 190);
  }

  public stopBgm(): void {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}
