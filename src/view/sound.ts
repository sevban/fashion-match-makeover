import { FLY_MS } from '../core/board';
import type { Blast, Step } from '../core/types';

export type SoundName = 'create' | 'arrow' | 'firework' | 'wings' | 'ball' | 'all';

/** A sound to play `at` milliseconds from now. */
export interface Cue {
  sound: SoundName;
  at: number;
  /** For the disco ball: how many items its beams hit. */
  hits: number;
}

/** The same sound twice within this time is only louder, not richer, so the second one is left out. */
const GAP_MS = 70;
/** A sound held up this long, waiting for the browser to allow audio, would no longer fit the picture. */
const LATE_MS = 200;
const VOLUME = 1;

const SOUND_OF: Record<Blast['type'], SoundName> = { row: 'arrow', col: 'arrow', firework: 'firework', wings: 'wings', ball: 'ball', all: 'all' };

/** What a step's blasts sound like, without the ones that would pile up. */
export function blastCues(blasts: Blast[]): Cue[] {
  const last = new Map<SoundName, number>();
  const cues: Cue[] = [];
  for (const { type, delay, targets } of [...blasts].sort((a, b) => a.delay - b.delay)) {
    const sound = SOUND_OF[type];
    if (delay - (last.get(sound) ?? -Infinity) < GAP_MS) continue;
    last.set(sound, delay);
    cues.push({ sound, at: delay, hits: targets.length });
  }
  return cues;
}

/** Whether the step gives the player a new special piece. A firework delivered by wings is already going off. */
export const makesSpecial = (step: Step) => step.created.some(({ piece }) => !piece.primed);

/** Plays the sounds. They are made with Web Audio as they are needed, so there are no files to load. */
export class Sounds {
  muted = false;
  private ctx: AudioContext | null = null;
  private synth: Synth | null = null;

  constructor() {
    // Browsers only allow sound once the player has touched the page, and phones can take it away again later.
    const wake = () => {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.synth = new Synth(this.ctx);
      }
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
    };
    for (const type of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(type, wake, { capture: true });
  }

  play(cues: Cue[]) {
    const { ctx, synth } = this;
    if (this.muted || !ctx || !synth || !cues.length) return;
    const start = () => cues.forEach((cue) => synth.play(cue));
    if (ctx.state === 'running') return start();
    const asked = performance.now();
    ctx.resume().then(() => performance.now() - asked < LATE_MS && start(), () => {});
  }

  create() {
    this.play([{ sound: 'create', at: 0, hits: 0 }]);
  }
}

interface Voice {
  /** Seconds from the start of the sound. */
  at?: number;
  length: number;
  gain: number;
  /** Hertz: the pitch of a tone, or the middle of a noise's filter. It glides to `to`. */
  from: number;
  to?: number;
  /** Seconds to reach full volume. */
  attack?: number;
}

const semitones = (base: number, steps: number) => base * 2 ** (steps / 12);
/** Major pentatonic, so any run of notes sounds sweet. */
const SCALE = [0, 2, 4, 7, 9];
const note = (base: number, i: number) => semitones(base, SCALE[i % 5] + 12 * Math.floor(i / 5));

/** Builds each sound out of tones and filtered noise. */
export class Synth {
  private out: AudioNode;
  private hiss: AudioBuffer;

  constructor(private ctx: BaseAudioContext) {
    const volume = new GainNode(ctx, { gain: VOLUME });
    // A big chain of blasts is turned down, and any peak that still gets through is rounded off instead of crackling.
    const limiter = new DynamicsCompressorNode(ctx, { threshold: -14, ratio: 12, attack: 0.002, release: 0.15 });
    const soften = new WaveShaperNode(ctx, { curve: Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(i / 512 - 1)) });
    volume.connect(limiter).connect(soften).connect(ctx.destination);
    this.out = volume;
    this.hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const samples = this.hiss.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }

  play({ sound, at, hits }: Cue) {
    this[sound](this.ctx.currentTime + at / 1000, hits);
  }

  /** A quick rising chime. */
  private create(t: number) {
    [0, 4, 7, 12].forEach((step, i) => this.bell(t, i * 0.06, semitones(784, step), 0.2, i === 3 ? 0.55 : 0.25));
  }

  /** The bowstring twangs, then the arrow swishes away. */
  private arrow(t: number) {
    this.tone(t, 'triangle', { length: 0.2, gain: 0.5, from: 420, to: 150 });
    this.noise(t, 'bandpass', 1.4, { length: 0.42, gain: 1.5, from: 900, to: 5200, attack: 0.05 });
  }

  /** A deep thump with a shower of crackles. */
  private firework(t: number) {
    this.tone(t, 'sine', { length: 0.45, gain: 0.95, from: 170, to: 42 });
    this.noise(t, 'lowpass', 0.7, { length: 0.4, gain: 0.8, from: 2600, to: 180 });
    for (let i = 0; i < 9; i++) {
      this.noise(t, 'bandpass', 3, { at: 0.13 + i * 0.045 + Math.random() * 0.03, length: 0.035, gain: 0.5 * (1 - i / 11), from: 3000 + Math.random() * 3500 });
    }
  }

  /** A flutter for each wingbeat, a whistle that rises and dips with the flight, and a peck on landing. */
  private wings(t: number) {
    const fly = FLY_MS / 1000;
    for (let i = 0; i < 7; i++) this.noise(t, 'bandpass', 1.1, { at: (i * fly) / 7, length: 0.11, gain: 1.2 - i * 0.08, from: 1100, to: 420, attack: 0.03 });
    this.tone(t, 'sine', { at: 0.1, length: fly * 0.45, gain: 0.13, from: 620, to: 1240, attack: 0.08 });
    this.tone(t, 'sine', { at: fly * 0.6, length: fly * 0.4, gain: 0.13, from: 1240, to: 700, attack: 0.05 });
    this.bell(t, fly, 1175, 0.2, 0.25);
  }

  /** A disco chord, then a note for each beam. */
  private ball(t: number, hits: number) {
    for (const step of [0, 4, 7, 11]) this.tone(t, 'sawtooth', { length: 0.26, gain: 0.09, from: semitones(349, step) });
    this.tone(t, 'sine', { length: 0.2, gain: 0.7, from: 140, to: 50 });
    // Two beams to a note, because the items pop too fast to hear one by one.
    const notes = Math.min(12, Math.ceil(hits / 2));
    for (let i = 0; i < notes; i++) this.bell(t, 0.18 + i * 0.044, note(698, i), 0.17, 0.3);
  }

  /** Two disco balls: everything at once. */
  private all(t: number) {
    this.firework(t);
    this.ball(t, 24);
  }

  /** A struck bell: a note with a quieter one two octaves up that fades sooner. */
  private bell(t: number, at: number, from: number, gain: number, length: number) {
    this.tone(t, 'sine', { at, from, gain, length });
    this.tone(t, 'sine', { at, from: from * 4, gain: gain * 0.25, length: length * 0.5 });
  }

  private tone(t: number, type: OscillatorType, voice: Voice) {
    const source = new OscillatorNode(this.ctx, { type });
    this.shape(source, source.frequency, t, voice).connect(this.out);
  }

  private noise(t: number, type: BiquadFilterType, Q: number, voice: Voice) {
    const source = new AudioBufferSourceNode(this.ctx, { buffer: this.hiss, loop: true });
    const filter = new BiquadFilterNode(this.ctx, { type, Q });
    this.shape(source, filter.frequency, t, voice).connect(filter).connect(this.out);
  }

  /** Fades the source in and out and glides its pitch. */
  private shape(source: AudioScheduledSourceNode, pitch: AudioParam, t: number, { at = 0, length, gain, from, to = from, attack = 0.005 }: Voice) {
    const start = t + at;
    const end = start + length;
    pitch.setValueAtTime(from, start);
    pitch.exponentialRampToValueAtTime(to, end);
    const fade = new GainNode(this.ctx, { gain: 0 });
    fade.gain.setValueAtTime(0, start);
    fade.gain.linearRampToValueAtTime(gain, start + attack);
    fade.gain.exponentialRampToValueAtTime(0.001, end);
    source.start(start);
    source.stop(end);
    return source.connect(fade);
  }
}
