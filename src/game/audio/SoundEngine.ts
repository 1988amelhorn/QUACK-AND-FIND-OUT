import { SaveManager } from '../save/SaveManager';
import { WeaponFireType } from '../types';

export type MusicMood =
  | 'none'
  | 'hq'
  | 'pond'
  | 'town'
  | 'forest'
  | 'spooky'
  | 'snow'
  | 'boss_mafia'
  | 'boss_rock'
  | 'boss_spooky'
  | 'boss_final';

class SoundEngineClass {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private currentMood: MusicMood = 'none';
  private musicInterval: number | null = null;
  private stepIdx = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.syncVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public syncVolumes(): void {
    const s = SaveManager.get().settings;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(s.musicVolume * 0.24, this.ctx.currentTime, 0.04);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(s.sfxVolume * 0.48, this.ctx.currentTime, 0.04);
    }
  }

  public playQuack(pitchMult = 1): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(310 * pitchMult, now);
    osc.frequency.exponentialRampToValueAtTime(195 * pitchMult, now + 0.13);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1050 * pitchMult, now);
    filter.frequency.exponentialRampToValueAtTime(620 * pitchMult, now + 0.13);
    filter.Q.value = 3.2;

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.45, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playHonk(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'square';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.linearRampToValueAtTime(160, now + 0.24);
    osc2.frequency.setValueAtTime(292, now);
    osc2.frequency.linearRampToValueAtTime(240, now + 0.24);

    filter.type = 'bandpass';
    filter.frequency.value = 780;
    filter.Q.value = 2.4;

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.4, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.27);
    osc2.stop(now + 0.27);
  }

  public playSqueak(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1450, now + 0.05);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.12);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playRaccoonChatter(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(540 + i * 110, t);
      osc.frequency.exponentialRampToValueAtTime(340, t + 0.035);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.042);
    }
  }

  public playJump(doubleJump = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(doubleJump ? 340 : 220, now);
    osc.frequency.exponentialRampToValueAtTime(doubleJump ? 680 : 460, now + 0.11);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playSplash(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const dur = 0.22;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
  }

  public playReloadClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [0, 0.09].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(i === 0 ? 520 : 780, now + offset);
      gain.gain.setValueAtTime(0.14, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.045);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.05);
    });
  }

  public playHurt(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.16);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
    this.playQuack(1.3);
  }

  public playGoldenEgg(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const notes = [659.25, 880, 1174.66];
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.045);
      gain.gain.setValueAtTime(0.22, now + i * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.17);
    });
  }

  public playShoot(fireType: WeaponFireType): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    if (fireType === 'confuse') {
      this.playHonk();
      return;
    }
    if (fireType === 'grenade') {
      this.playSqueak();
      return;
    }
    if (fireType === 'melee') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.11);
      gain.gain.setValueAtTime(0.38, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.13);
      return;
    }
    if (fireType === 'laser' || fireType === 'charged' || fireType === 'omega') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(fireType === 'laser' ? 920 : 620, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.11);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.13);
      return;
    }

    // Punchy noise + bass pop for shotguns, pistols, gatlings, egg/feather launchers
    const isHeavy = fireType === 'shotgun' || fireType === 'nuke' || fireType === 'explosive';
    const dur = isHeavy ? 0.17 : 0.085;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isHeavy ? 'triangle' : 'square';
    osc.frequency.setValueAtTime(
      isHeavy ? 170 : fireType === 'feather' ? 460 : fireType === 'bouncing' ? 360 : 290,
      now
    );
    osc.frequency.exponentialRampToValueAtTime(52, now + dur);
    gain.gain.setValueAtTime(isHeavy ? 0.38 : 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.01);

    if (isHeavy) {
      // Crisp shotgun crack transient
      const bufSize = Math.floor(ctx.sampleRate * 0.09);
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 1.8);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.28, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      noise.connect(ng);
      ng.connect(this.sfxGain);
      noise.start(now);
    }
  }

  public playExplosion(big = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const dur = big ? 0.55 : 0.28;

    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 1.5);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(big ? 750 : 950, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(big ? 0.65 : 0.38, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
  }

  public playRareLoot(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.24, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.17);
    });
  }

  public playPickup(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(990, now + 0.06);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playWarning(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(740, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.085);
    }
  }

  public playUiClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.04);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playBossIntro(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const chord = [110, 130.81, 164.81, 220];
    chord.forEach((f) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.linearRampToValueAtTime(f * 0.96, now + 0.7);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.76);
    });
  }

  public setMusicMood(mood: MusicMood): void {
    if (this.currentMood === mood) return;
    this.currentMood = mood;
    if (this.musicInterval !== null) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    if (mood === 'none') return;

    const patterns: Record<Exclude<MusicMood, 'none'>, { tempoMs: number; bass: number[]; lead: number[]; wave: OscillatorType }> = {
      hq: { tempoMs: 220, bass: [130.8, 0, 164.8, 196, 130.8, 0, 196, 146.8], lead: [523.3, 0, 659.3, 587.3, 523.3, 440, 392, 0], wave: 'triangle' },
      pond: { tempoMs: 185, bass: [146.8, 146.8, 220, 196, 146.8, 164.8, 196, 220], lead: [587.3, 659.3, 739.9, 0, 587.3, 493.9, 440, 587.3], wave: 'triangle' },
      town: { tempoMs: 165, bass: [110, 110, 130.8, 146.8, 110, 110, 164.8, 130.8], lead: [440, 0, 523.3, 493.9, 440, 392, 329.6, 440], wave: 'sawtooth' },
      forest: { tempoMs: 180, bass: [123.5, 0, 146.8, 185, 123.5, 0, 164.8, 146.8], lead: [493.9, 587.3, 659.3, 587.3, 493.9, 440, 392, 493.9], wave: 'triangle' },
      spooky: { tempoMs: 210, bass: [98, 0, 103.8, 98, 116.5, 0, 103.8, 98], lead: [392, 415.3, 392, 311.1, 293.7, 0, 466.2, 392], wave: 'sine' },
      snow: { tempoMs: 175, bass: [164.8, 0, 196, 246.9, 164.8, 0, 220, 196], lead: [659.3, 783.9, 987.8, 783.9, 659.3, 587.3, 523.3, 659.3], wave: 'triangle' },
      boss_mafia: { tempoMs: 145, bass: [98, 98, 116.5, 130.8, 146.8, 130.8, 116.5, 98], lead: [392, 0, 466.2, 523.3, 587.3, 466.2, 392, 349.2], wave: 'sawtooth' },
      boss_rock: { tempoMs: 130, bass: [82.4, 82.4, 110, 82.4, 123.5, 110, 98, 82.4], lead: [329.6, 392, 440, 493.9, 440, 392, 329.6, 293.7], wave: 'sawtooth' },
      boss_spooky: { tempoMs: 140, bass: [92.5, 92.5, 110, 92.5, 138.6, 123.5, 110, 92.5], lead: [370, 440, 554.4, 493.9, 440, 370, 329.6, 370], wave: 'square' },
      boss_final: { tempoMs: 118, bass: [73.4, 73.4, 110, 73.4, 146.8, 130.8, 116.5, 98], lead: [293.7, 440, 587.3, 523.3, 466.2, 440, 392, 587.3], wave: 'sawtooth' },
    };

    const cfg = patterns[mood];
    this.stepIdx = 0;

    this.musicInterval = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || !this.musicGain) return;
      if (SaveManager.get().settings.musicVolume <= 0.01) return;

      const idx = this.stepIdx % cfg.bass.length;
      const now = this.ctx.currentTime;
      const b = cfg.bass[idx];
      const l = cfg.lead[idx];

      if (b > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(b, now);
        g.gain.setValueAtTime(0.28, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + cfg.tempoMs / 1000 * 0.9);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + cfg.tempoMs / 1000);
      }

      if (l > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = cfg.wave;
        osc.frequency.setValueAtTime(l, now);
        g.gain.setValueAtTime(0.11, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + cfg.tempoMs / 1000 * 0.8);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + cfg.tempoMs / 1000);
      }

      this.stepIdx++;
    }, cfg.tempoMs);
  }
}

export const SoundEngine = new SoundEngineClass();
