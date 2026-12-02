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
  | 'world_1'
  | 'world_2'
  | 'world_3'
  | 'world_4'
  | 'world_5'
  | 'world_6'
  | 'world_7'
  | 'world_8'
  | 'world_9'
  | 'world_10'
  | 'boss_mafia'
  | 'boss_rock'
  | 'boss_spooky'
  | 'boss_final';

type LeadTimbre = 'marimba' | 'flute' | 'epiano' | 'bell' | 'guitar' | 'warm_synth';

interface MusicArrangement {
  stepMs: number;
  bass: number[];
  lead: number[];
  padRoots: number[][];
  timbre: LeadTimbre;
  percMode: 'groove' | 'folk' | 'chill' | 'driving' | 'none';
}

const ARRANGEMENTS: Record<Exclude<MusicMood, 'none'>, MusicArrangement> = {
  hq: {
    stepMs: 250,
    timbre: 'marimba',
    percMode: 'chill',
    padRoots: [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ],
    bass: [130.81, 0, 164.81, 0, 110.0, 0, 130.81, 0, 87.31, 0, 110.0, 0, 98.0, 0, 123.47, 0],
    lead: [523.25, 0, 659.25, 587.33, 523.25, 0, 440.0, 0, 349.23, 440.0, 523.25, 0, 392.0, 493.88, 587.33, 0],
  },
  world_1: {
    // Industrial Mayhem: Funky muted bass + warm electric piano groove in A minor
    stepMs: 195,
    timbre: 'epiano',
    percMode: 'groove',
    padRoots: [
      [220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66],
      [174.61, 220.0, 261.63],
      [164.81, 246.94, 329.63],
    ],
    bass: [110.0, 0, 110.0, 130.81, 98.0, 0, 123.47, 0, 87.31, 0, 110.0, 0, 82.41, 0, 98.0, 110.0],
    lead: [440.0, 0, 523.25, 493.88, 392.0, 0, 440.0, 0, 349.23, 440.0, 523.25, 0, 659.25, 587.33, 523.25, 493.88],
  },
  world_2: {
    // Mutant Farm / Woodland Swamp: Bouncy acoustic folk in G major
    stepMs: 215,
    timbre: 'guitar',
    percMode: 'folk',
    padRoots: [
      [196.0, 246.94, 293.66],
      [261.63, 329.63, 392.0],
      [164.81, 196.0, 246.94],
      [146.83, 220.0, 293.66],
    ],
    bass: [98.0, 0, 146.83, 0, 130.81, 0, 164.81, 0, 82.41, 0, 123.47, 0, 146.83, 0, 110.0, 0],
    lead: [392.0, 493.88, 587.33, 0, 659.25, 587.33, 523.25, 0, 493.88, 392.0, 329.63, 0, 293.66, 392.0, 440.0, 0],
  },
  world_3: {
    // Neon City: Smooth chill synthwave in D minor
    stepMs: 185,
    timbre: 'warm_synth',
    percMode: 'groove',
    padRoots: [
      [293.66, 349.23, 440.0],
      [233.08, 293.66, 349.23],
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
    ],
    bass: [73.42, 146.83, 73.42, 0, 116.54, 0, 116.54, 130.81, 130.81, 0, 130.81, 0, 110.0, 0, 130.81, 146.83],
    lead: [587.33, 0, 523.25, 440.0, 466.16, 0, 523.25, 0, 659.25, 587.33, 523.25, 0, 440.0, 0, 392.0, 0],
  },
  world_4: {
    // Desert Canyon: Western acoustic canyon groove in E minor
    stepMs: 225,
    timbre: 'guitar',
    percMode: 'folk',
    padRoots: [
      [164.81, 196.0, 246.94],
      [196.0, 246.94, 293.66],
      [220.0, 261.63, 329.63],
      [146.83, 196.0, 246.94],
    ],
    bass: [82.41, 0, 123.47, 82.41, 98.0, 0, 146.83, 0, 110.0, 0, 130.81, 0, 98.0, 0, 110.0, 123.47],
    lead: [329.63, 0, 392.0, 493.88, 440.0, 392.0, 329.63, 0, 293.66, 329.63, 392.0, 0, 493.88, 440.0, 392.0, 0],
  },
  world_5: {
    // Golden Casino: Jazzy lounge epiano swing in F major
    stepMs: 205,
    timbre: 'epiano',
    percMode: 'groove',
    padRoots: [
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 174.61, 220.0, 261.63],
      [196.0, 233.08, 293.66, 349.23],
      [130.81, 164.81, 196.0, 233.08],
    ],
    bass: [87.31, 0, 130.81, 146.83, 146.83, 0, 110.0, 0, 98.0, 0, 146.83, 0, 130.81, 0, 116.54, 110.0],
    lead: [523.25, 0, 440.0, 349.23, 392.0, 440.0, 523.25, 0, 587.33, 523.25, 466.16, 440.0, 392.0, 0, 329.63, 0],
  },
  world_6: {
    // Purple Mountain / Graveyard: Mysterious celesta chimes & cavern pad in C# minor
    stepMs: 245,
    timbre: 'bell',
    percMode: 'none',
    padRoots: [
      [138.59, 164.81, 207.65],
      [123.47, 164.81, 196.0],
      [110.0, 138.59, 164.81],
      [103.83, 130.81, 155.56],
    ],
    bass: [69.3, 0, 0, 103.83, 61.74, 0, 0, 98.0, 55.0, 0, 82.41, 0, 51.91, 0, 77.78, 0],
    lead: [554.37, 0, 659.25, 493.88, 415.3, 0, 329.63, 0, 440.0, 554.37, 659.25, 0, 622.25, 493.88, 415.3, 0],
  },
  world_7: {
    // Turbo Speedway: Upbeat highway synth melody in E major
    stepMs: 170,
    timbre: 'warm_synth',
    percMode: 'driving',
    padRoots: [
      [164.81, 207.65, 246.94],
      [123.47, 164.81, 196.0],
      [110.0, 138.59, 164.81],
      [123.47, 155.56, 185.0],
    ],
    bass: [82.41, 82.41, 123.47, 82.41, 123.47, 0, 123.47, 98.0, 110.0, 110.0, 138.59, 110.0, 123.47, 0, 155.56, 123.47],
    lead: [659.25, 0, 622.25, 493.88, 554.37, 0, 659.25, 0, 440.0, 493.88, 554.37, 0, 493.88, 0, 415.3, 0],
  },
  world_8: {
    // Duck Sanctuary: Serene woodland flute & marimba in D major
    stepMs: 240,
    timbre: 'flute',
    percMode: 'chill',
    padRoots: [
      [146.83, 185.0, 220.0],
      [196.0, 246.94, 293.66],
      [123.47, 146.83, 185.0],
      [110.0, 146.83, 185.0],
    ],
    bass: [73.42, 0, 110.0, 0, 98.0, 0, 146.83, 0, 123.47, 0, 146.83, 0, 110.0, 0, 146.83, 0],
    lead: [587.33, 659.25, 739.99, 0, 783.99, 739.99, 659.25, 0, 587.33, 0, 493.88, 587.33, 440.0, 0, 587.33, 0],
  },
  world_9: {
    // Secret Lab / Snow Peaks: Crystalline winter bells & subzero pad in B minor
    stepMs: 220,
    timbre: 'bell',
    percMode: 'chill',
    padRoots: [
      [123.47, 146.83, 185.0],
      [98.0, 123.47, 146.83],
      [164.81, 196.0, 246.94],
      [185.0, 220.0, 277.18],
    ],
    bass: [61.74, 0, 123.47, 0, 98.0, 0, 146.83, 0, 82.41, 0, 123.47, 0, 92.5, 0, 138.59, 0],
    lead: [493.88, 587.33, 739.99, 0, 659.25, 587.33, 493.88, 0, 783.99, 0, 659.25, 587.33, 554.37, 0, 440.0, 0],
  },
  world_10: {
    // Trailer Park Apocalypse: Dramatic storm strings & deep embers bass in C minor
    stepMs: 180,
    timbre: 'warm_synth',
    percMode: 'driving',
    padRoots: [
      [130.81, 155.56, 196.0],
      [103.83, 130.81, 155.56],
      [116.54, 146.83, 174.61],
      [98.0, 123.47, 146.83],
    ],
    bass: [65.41, 65.41, 98.0, 65.41, 103.83, 0, 103.83, 77.78, 116.54, 0, 87.31, 0, 98.0, 98.0, 123.47, 98.0],
    lead: [523.25, 0, 622.25, 587.33, 523.25, 0, 466.16, 415.3, 392.0, 0, 466.16, 523.25, 493.88, 0, 392.0, 0],
  },
  pond: {
    stepMs: 225,
    timbre: 'marimba',
    percMode: 'chill',
    padRoots: [
      [146.83, 185.0, 220.0],
      [196.0, 246.94, 293.66],
      [164.81, 220.0, 261.63],
      [110.0, 146.83, 185.0],
    ],
    bass: [146.83, 0, 220.0, 0, 196.0, 0, 146.83, 0, 164.81, 0, 196.0, 0, 110.0, 0, 146.83, 0],
    lead: [587.33, 659.25, 739.99, 0, 587.33, 493.88, 440.0, 0, 523.25, 587.33, 659.25, 0, 440.0, 493.88, 587.33, 0],
  },
  town: {
    stepMs: 195,
    timbre: 'epiano',
    percMode: 'groove',
    padRoots: [
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
      [164.81, 207.65, 246.94],
    ],
    bass: [110.0, 0, 130.81, 146.83, 87.31, 0, 110.0, 0, 98.0, 0, 123.47, 0, 82.41, 0, 110.0, 0],
    lead: [440.0, 0, 523.25, 493.88, 440.0, 392.0, 329.63, 0, 392.0, 440.0, 493.88, 0, 523.25, 493.88, 440.0, 0],
  },
  forest: {
    stepMs: 220,
    timbre: 'flute',
    percMode: 'folk',
    padRoots: [
      [123.47, 146.83, 185.0],
      [196.0, 246.94, 293.66],
      [146.83, 185.0, 220.0],
      [164.81, 196.0, 246.94],
    ],
    bass: [123.47, 0, 146.83, 0, 98.0, 0, 146.83, 0, 146.83, 0, 185.0, 0, 164.81, 0, 123.47, 0],
    lead: [493.88, 587.33, 659.25, 0, 587.33, 493.88, 440.0, 0, 392.0, 440.0, 493.88, 0, 587.33, 493.88, 440.0, 0],
  },
  spooky: {
    stepMs: 235,
    timbre: 'bell',
    percMode: 'none',
    padRoots: [
      [98.0, 116.54, 146.83],
      [103.83, 130.81, 155.56],
      [116.54, 146.83, 174.61],
      [98.0, 123.47, 146.83],
    ],
    bass: [98.0, 0, 103.83, 0, 98.0, 0, 116.54, 0, 103.83, 0, 98.0, 0, 77.78, 0, 98.0, 0],
    lead: [392.0, 415.3, 392.0, 0, 311.13, 293.66, 0, 0, 466.16, 415.3, 392.0, 0, 311.13, 0, 392.0, 0],
  },
  snow: {
    stepMs: 215,
    timbre: 'bell',
    percMode: 'chill',
    padRoots: [
      [164.81, 196.0, 246.94],
      [130.81, 164.81, 196.0],
      [146.83, 185.0, 220.0],
      [123.47, 164.81, 196.0],
    ],
    bass: [164.81, 0, 196.0, 0, 130.81, 0, 196.0, 0, 146.83, 0, 220.0, 0, 123.47, 0, 164.81, 0],
    lead: [659.25, 783.99, 987.77, 0, 783.99, 659.25, 587.33, 0, 523.25, 659.25, 783.99, 0, 587.33, 523.25, 493.88, 0],
  },
  boss_mafia: {
    stepMs: 165,
    timbre: 'epiano',
    percMode: 'driving',
    padRoots: [
      [98.0, 116.54, 146.83],
      [116.54, 138.59, 174.61],
      [130.81, 155.56, 196.0],
      [146.83, 174.61, 220.0],
    ],
    bass: [98.0, 0, 98.0, 116.54, 130.81, 0, 146.83, 0, 130.81, 0, 116.54, 0, 98.0, 87.31, 98.0, 0],
    lead: [392.0, 0, 466.16, 523.25, 587.33, 0, 466.16, 392.0, 349.23, 0, 392.0, 466.16, 523.25, 466.16, 392.0, 0],
  },
  boss_rock: {
    stepMs: 155,
    timbre: 'warm_synth',
    percMode: 'driving',
    padRoots: [
      [164.81, 196.0, 246.94],
      [196.0, 246.94, 293.66],
      [220.0, 261.63, 329.63],
      [146.83, 196.0, 246.94],
    ],
    bass: [82.41, 82.41, 110.0, 82.41, 123.47, 0, 110.0, 98.0, 82.41, 82.41, 123.47, 146.83, 130.81, 110.0, 98.0, 82.41],
    lead: [329.63, 392.0, 440.0, 0, 493.88, 440.0, 392.0, 0, 329.63, 293.66, 329.63, 440.0, 493.88, 440.0, 392.0, 0],
  },
  boss_spooky: {
    stepMs: 170,
    timbre: 'bell',
    percMode: 'driving',
    padRoots: [
      [92.5, 110.0, 138.59],
      [110.0, 138.59, 164.81],
      [123.47, 146.83, 185.0],
      [92.5, 116.54, 138.59],
    ],
    bass: [92.5, 0, 110.0, 92.5, 138.59, 0, 123.47, 0, 110.0, 0, 92.5, 0, 123.47, 110.0, 92.5, 0],
    lead: [369.99, 440.0, 554.37, 0, 493.88, 440.0, 369.99, 0, 329.63, 369.99, 440.0, 0, 554.37, 493.88, 440.0, 0],
  },
  boss_final: {
    stepMs: 148,
    timbre: 'warm_synth',
    percMode: 'driving',
    padRoots: [
      [146.83, 174.61, 220.0],
      [116.54, 146.83, 174.61],
      [130.81, 155.56, 196.0],
      [110.0, 138.59, 164.81],
    ],
    bass: [73.42, 73.42, 110.0, 73.42, 146.83, 0, 130.81, 116.54, 98.0, 98.0, 130.81, 146.83, 110.0, 98.0, 87.31, 73.42],
    lead: [293.66, 440.0, 587.33, 0, 523.25, 466.16, 440.0, 0, 392.0, 440.0, 523.25, 587.33, 659.25, 587.33, 440.0, 0],
  },
};

class SoundEngineClass {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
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
      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 1650;
      this.musicFilter.Q.value = 0.65;
      this.sfxGain = this.ctx.createGain();
      this.musicFilter.connect(this.musicGain);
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
      this.musicGain.gain.setTargetAtTime(s.musicVolume * 0.16, this.ctx.currentTime, 0.06);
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
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520 + i * 90, t);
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
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(i === 0 ? 520 : 780, now + offset);
      gain.gain.setValueAtTime(0.16, now + offset);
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

    const isHeavy = fireType === 'shotgun' || fireType === 'nuke' || fireType === 'explosive';
    const dur = isHeavy ? 0.17 : 0.085;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isHeavy ? 'triangle' : 'square';
    osc.frequency.setValueAtTime(
      isHeavy ? 170 : fireType === 'gatling' ? 220 : fireType === 'feather' ? 460 : fireType === 'bouncing' ? 360 : 290,
      now
    );
    osc.frequency.exponentialRampToValueAtTime(52, now + dur);
    gain.gain.setValueAtTime(isHeavy ? 0.32 : fireType === 'gatling' ? 0.11 : 0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.01);

    if (isHeavy) {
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

  public playStomp(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.12);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const t = ctx.currentTime + i * 0.12;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.26);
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
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(660, t);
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
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.linearRampToValueAtTime(f * 0.96, now + 0.7);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.76);
    });
  }

  private playMusicVoice(freq: number, dur: number, vol: number, timbre: LeadTimbre, now: number): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const attack = timbre === 'flute' ? 0.045 : timbre === 'warm_synth' ? 0.025 : 0.01;

    if (timbre === 'marimba') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
    } else if (timbre === 'flute') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const vib = this.ctx.createOscillator();
      const vibG = this.ctx.createGain();
      vib.frequency.value = 5.2;
      vibG.gain.value = 3.2;
      vib.connect(vibG);
      vibG.connect(osc.frequency);
      vib.start(now);
      vib.stop(now + dur + 0.05);
    } else if (timbre === 'epiano') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      const bell = this.ctx.createOscillator();
      const bellG = this.ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(freq * 2, now);
      bellG.gain.setValueAtTime(vol * 0.25, now);
      bellG.gain.exponentialRampToValueAtTime(0.0005, now + 0.09);
      bell.connect(bellG);
      bellG.connect(this.musicFilter);
      bell.start(now);
      bell.stop(now + 0.11);
    } else if (timbre === 'bell') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const overtone = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2.0, now);
      og.gain.setValueAtTime(vol * 0.22, now);
      og.gain.exponentialRampToValueAtTime(0.0005, now + dur * 0.7);
      overtone.connect(og);
      og.connect(this.musicFilter);
      overtone.start(now);
      overtone.stop(now + dur * 0.75);
    } else if (timbre === 'guitar') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
    } else {
      // warm_synth: gently detuned dual triangles (zero harsh sawtooth buzz!)
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      const sub = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(freq * 1.003, now);
      sg.gain.setValueAtTime(0.001, now);
      sg.gain.linearRampToValueAtTime(vol * 0.45, now + attack);
      sg.gain.exponentialRampToValueAtTime(0.0005, now + dur);
      sub.connect(sg);
      sg.connect(this.musicFilter);
      sub.start(now);
      sub.stop(now + dur + 0.03);
    }

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    osc.connect(g);
    g.connect(this.musicFilter);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  private playWarmPadChord(freqs: number[], dur: number, now: number): void {
    if (!this.ctx || !this.musicFilter) return;
    freqs.forEach((f) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.0008, now);
      g.gain.linearRampToValueAtTime(0.045, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(g);
      g.connect(this.musicFilter!);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    });
  }

  private playSoftPerc(step: number, mode: MusicArrangement['percMode'], now: number): void {
    if (!this.ctx || !this.musicFilter || mode === 'none') return;
    const isKick =
      mode === 'driving' ? step % 4 === 0 || step % 8 === 6 : mode === 'groove' ? step % 4 === 0 : step % 8 === 0;
    const isBrush =
      mode === 'driving' ? step % 4 === 2 || step % 4 === 3 : mode === 'groove' ? step % 2 === 1 : mode === 'folk' ? step % 4 === 2 : step % 4 === 2;

    if (isKick) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
      g.gain.setValueAtTime(mode === 'driving' ? 0.24 : 0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(g);
      g.connect(this.musicFilter);
      osc.start(now);
      osc.stop(now + 0.11);
    }

    if (isBrush) {
      const dur = 0.045;
      const bufSize = Math.floor(this.ctx.sampleRate * dur);
      const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 3200;
      bp.Q.value = 1.2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(mode === 'driving' ? (step % 4 === 2 ? 0.11 : 0.035) : 0.032, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      noise.connect(bp);
      bp.connect(g);
      g.connect(this.musicFilter);
      noise.start(now);
    }
  }

  public setMusicMood(mood: MusicMood): void {
    if (this.currentMood === mood) return;
    this.currentMood = mood;
    if (this.musicInterval !== null) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    if (mood === 'none') return;

    const original = ARRANGEMENTS[mood] || ARRANGEMENTS.pond;
    const boss = mood.startsWith('boss_');
    const action = boss || mood.startsWith('world_');
    const root = original.bass.find(n => n > 0) || 110;
    const riff = boss
      ? [0, 0, 3, 0, 6, 5, 3, 0, 0, 0, 10, 7, 6, 3, 1, 0]
      : [0, 0, 7, 0, 3, 0, 5, 7, 0, 0, 10, 7, 5, 3, 5, 0];
    const bass = Array.from({ length: 64 }, (_, i) => {
      const n = riff[i % 16] + [0, 0, 5, -2][Math.floor(i / 16)];
      return i % 8 === 7 ? 0 : root * Math.pow(2, n / 12);
    });
    const lead = Array.from({ length: 64 }, (_, i) => {
      const phrase = [12, -1, -1, 15, -1, 19, -1, -1, 17, -1, 15, -1, 12, -1, -1, -1];
      const n = phrase[i % 16];
      return n < 0 || Math.floor(i / 16) === 1 ? 0 : root * Math.pow(2, (n + [0, 0, 5, -2][Math.floor(i / 16)]) / 12);
    });
    const cfg: MusicArrangement = action
      ? { ...original, stepMs: boss ? 115 : 145 + (original.stepMs % 25), bass, lead, timbre: 'guitar', percMode: 'driving', padRoots: [] }
      : { ...original, lead: original.lead.map((n, i) => i % 2 === 0 ? n * 0.5 : 0) };
    this.stepIdx = 0;

    this.musicInterval = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || !this.musicFilter) return;
      if (SaveManager.get().settings.musicVolume <= 0.01) return;

      const idx = this.stepIdx % cfg.bass.length;
      const now = this.ctx.currentTime;
      const stepSec = cfg.stepMs / 1000;

      // Soft ambient pad chord every 4 steps
      if (idx % 4 === 0 && cfg.padRoots.length > 0) {
        const chordIdx = Math.floor(idx / 4) % cfg.padRoots.length;
        this.playWarmPadChord(cfg.padRoots[chordIdx], stepSec * 4.1, now);
      }

      // Warm sub-triangle bassline
      const b = cfg.bass[idx];
      if (b > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(b, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.18, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 1.45);
        osc.connect(g);
        g.connect(this.musicFilter);
        osc.start(now);
        osc.stop(now + stepSec * 1.5);
      }

      // Melodic lead voice
      const l = cfg.lead[idx];
      if (l > 0) {
        this.playMusicVoice(l, stepSec * 1.25, action ? 0.065 : 0.045, cfg.timbre, now);
      }

      // Subtle background groove
      this.playSoftPerc(idx, cfg.percMode, now);

      this.stepIdx++;
    }, cfg.stepMs);
  }
}

export const SoundEngine = new SoundEngineClass();
