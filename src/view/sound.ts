import { WORDS } from '../core/combo';
import { language } from '../lang';
import { BEAM_MS, FLY_MS, LASER_CHARGE_MS, LASER_END_MS, LASER_PATH, LASER_STEP_MS } from '../core/board';
import { ROWS, type Blast, type Step } from '../core/types';

export type SoundName = 'create' | 'arrow' | 'firework' | 'wings' | 'ball' | 'all' | 'laser' | 'match' | 'combo' | 'smooch' | 'heartbeat' | 'heartburst' | 'portal' | 'pop' | 'fall' | 'land' | 'win' | 'star' | 'lose' | 'curtain';

/** A sound to play `at` milliseconds from now. */
export interface Cue {
  sound: SoundName;
  at: number;
  /**
   * How many items a blast hits, how far into a cascade a match comes, how big a combo is, how many milliseconds a
   * fall takes, or how many notes up a landing or a star is.
   */
  size: number;
  /** For a landing: 1 is full volume. */
  volume?: number;
  /** For a disco ball: when each beam leaves, in milliseconds after `at`. */
  beams?: number[];
}

/** The same sound twice within this time is only louder, not richer, so the second one is left out. */
const GAP_MS = 70;
/** A sound held up this long, waiting for the browser to allow audio, would no longer fit the picture. */
const LATE_MS = 200;
/** Pieces landing closer together than this share one tap, so a full board sounds like a patter and not a buzz. */
const PATTER_MS = 55;
const VOLUME = 1;
/** How far into the kiss sound the lips smack. */
export const SMACK_MS = 180;

const SOUND_OF: Record<Blast['type'], SoundName> = { row: 'arrow', col: 'arrow', firework: 'firework', wings: 'wings', ball: 'ball', all: 'all', laser: 'laser' };

/** What a step's blasts sound like, without the ones that would pile up. */
export function blastCues(blasts: Blast[]): Cue[] {
  const last = new Map<SoundName, number>();
  const cues: Cue[] = [];
  for (const { type, delay, targets, heavy, beams } of [...blasts].sort((a, b) => a.delay - b.delay)) {
    const sound = SOUND_OF[type];
    if (delay - (last.get(sound) ?? -Infinity) < GAP_MS) continue;
    last.set(sound, delay);
    cues.push({ sound, at: delay, size: targets.length, ...(beams ? { beams } : {}) });
    // Three lines at once land with a thump.
    if (heavy) cues.push({ sound: 'firework', at: delay, size: 0 });
  }
  return cues;
}

/** Whether the step gives the player a new special piece. A firework delivered by wings is already going off. */
export const makesSpecial = (step: Step) => step.created.some(({ piece }) => !piece.primed);

/** When to tap for pieces that land at these times. */
export function patter(landings: number[]): number[] {
  const taps: number[] = [];
  for (const at of [...landings].sort((a, b) => a - b)) if (at - (taps.at(-1) ?? -Infinity) >= PATTER_MS) taps.push(at);
  return taps;
}

/** A woman saying some of the combo messages, as short clips built into the page. */
const VOICES = import.meta.glob<string>('./voices/**/*.mp3', { eager: true, query: '?inline', import: 'default' });
/** How far the other sounds are turned down under the voice. */
const DUCKED = 0.4;
const VOICE_BOOST = 1.6;
/** How loud the voice is in the end. It has a limiter of its own, because a shared one would undo most of a change here. */
const VOICE_VOLUME = 0.5;

/** The clip for a message in English: 'Well, hello!' is `well-hello`. */
export const voiceFile = (word: string) => word.toLowerCase().replace(/[^a-z ]/g, '').replaceAll(' ', '-');

/** The clip's data, or undefined for a message nobody says. */
export const voiceFor = (word: string): string | undefined => VOICES[`${voiceFolder()}${voiceFile(word)}.mp3`];
/** Clips in another language have a folder of their own, such as `voices/tr/`, and the same names as the English ones. */
const voiceFolder = () => (language() === 'en' ? './voices/' : `./voices/${language()}/`);
/** Whether anything is spoken in the player's language. */
export const hasVoices = () => WORDS.flat().some(voiceFor);

const bytesOf = (dataUrl: string) => Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), (c) => c.charCodeAt(0)).buffer;

/** Plays the sounds. All but the voice are made with Web Audio as they are needed, so there are no files to load. */
export class Sounds {
  muted = false;
  /** Whether the combo messages are spoken. */
  spoken = true;
  private ctx: AudioContext | null = null;
  private synth: Synth | null = null;
  /** The spoken messages, by their data, decoded once there is audio to decode them with. */
  private voices = new Map<string, AudioBuffer>();
  /** When the last bubble popped. */
  private popped = -Infinity;

  constructor() {
    // Browsers only allow sound once the player has touched the page, and phones can take it away again later.
    const wake = () => {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.synth = new Synth(this.ctx);
        void this.decode(this.ctx);
      }
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
    };
    for (const type of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(type, wake, { capture: true });
  }

  private async decode(ctx: AudioContext) {
    for (const clip of Object.values(VOICES)) {
      // A clip the browser can't read only leaves its message unspoken.
      const buffer = await ctx.decodeAudioData(bytesOf(clip)).catch(() => null);
      if (buffer) this.voices.set(clip, buffer);
    }
  }

  play(cues: Cue[]) {
    if (cues.length) this.start((synth) => cues.forEach((cue) => synth.play(cue)));
  }

  /** Says a message, if there is a voice for it. Returns how many milliseconds that takes, or 0 for silence. */
  say(word: string): number {
    const buffer = this.voices.get(voiceFor(word) ?? '');
    if (!buffer || this.muted || !this.spoken) return 0;
    this.start((synth) => synth.say(buffer));
    return buffer.duration * 1000;
  }

  private start(sound: (synth: Synth) => void) {
    const { ctx, synth } = this;
    if (this.muted || !ctx || !synth) return;
    const start = () => sound(synth);
    if (ctx.state === 'running') return start();
    const asked = performance.now();
    ctx.resume().then(() => performance.now() - asked < LATE_MS && start(), () => {});
  }

  create() {
    this.play([{ sound: 'create', at: 0, size: 0 }]);
  }

  /** `chain` is 1 for the player's own match, and each cascade after it sounds a note higher. */
  match(chain: number) {
    this.play([{ sound: 'match', at: 0, size: chain - 1 }]);
  }

  /** A fanfare for a big turn, from level 0 to 3. */
  combo(level: number) {
    this.play([{ sound: 'combo', at: 0, size: Math.min(level, 3) }]);
  }

  /** A level is won. A chime follows for each star, the first at `starsAt` and the rest `gap` apart. */
  win(starsAt: number, gap: number, stars: number) {
    const chimes = Array.from({ length: stars }, (_, i): Cue => ({ sound: 'star', at: starsAt + i * gap, size: i }));
    this.play([{ sound: 'win', at: 0, size: 0 }, ...chimes]);
  }

  /** A level is lost. */
  lose() {
    this.play([{ sound: 'lose', at: 0, size: 0 }]);
  }

  /** Heavy cloth moves for this long. */
  curtain(ms: number) {
    this.play([{ sound: 'curtain', at: 0, size: ms }]);
  }

  /** A new board starts to fall. */
  fall(ms: number) {
    this.play([{ sound: 'fall', at: 0, size: ms }]);
  }

  /** Pieces land, a number of notes above the lowest tap. */
  land(note: number, volume = 1) {
    this.play([{ sound: 'land', at: 0, size: note, volume }]);
  }

  /** Items going through portals. */
  portal() {
    this.play([{ sound: 'portal', at: 0, size: 0 }]);
  }

  /** A bubble pops. Ones that go almost together share a sound. */
  pop() {
    const now = performance.now();
    if (now - this.popped < GAP_MS) return;
    this.popped = now;
    this.play([{ sound: 'pop', at: 0, size: Math.floor(Math.random() * 4) }]);
  }

  /** A big kiss. */
  smooch() {
    this.play([{ sound: 'smooch', at: 0, size: 0 }]);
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
  private out: GainNode;
  private voice: GainNode;
  private hiss: AudioBuffer;

  constructor(private ctx: BaseAudioContext) {
    const volume = new GainNode(ctx, { gain: VOLUME });
    this.limited(volume).connect(ctx.destination);
    this.out = volume;
    this.voice = new GainNode(ctx, { gain: VOICE_BOOST });
    this.limited(this.voice).connect(new GainNode(ctx, { gain: VOICE_VOLUME })).connect(ctx.destination);
    this.hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const samples = this.hiss.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }

  play({ sound, at, size, volume = 1, beams = [] }: Cue) {
    if (sound === 'ball') this.ball(this.ctx.currentTime + at / 1000, beams);
    else this[sound](this.ctx.currentTime + at / 1000, size, volume);
  }

  /** Anything too loud, such as a big chain of blasts, is turned down, and any peak that still gets through is rounded off instead of crackling. */
  private limited(from: AudioNode): AudioNode {
    const limiter = new DynamicsCompressorNode(this.ctx, { threshold: -14, ratio: 12, attack: 0.002, release: 0.15 });
    const soften = new WaveShaperNode(this.ctx, { curve: Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(i / 512 - 1)) });
    from.connect(limiter).connect(soften);
    return soften;
  }

  /** Speaks over the other sounds, which come back up as it ends. */
  say(buffer: AudioBuffer) {
    const t = this.ctx.currentTime;
    const { gain } = this.out;
    gain.cancelScheduledValues(t);
    gain.setTargetAtTime(VOLUME * DUCKED, t, 0.03);
    gain.setTargetAtTime(VOLUME, t + buffer.duration * 0.85, 0.12);
    const voice = new AudioBufferSourceNode(this.ctx, { buffer });
    voice.connect(this.voice);
    voice.start(t);
  }

  /** A quick rising chime. */
  private create(t: number) {
    [0, 4, 7, 12].forEach((step, i) => this.bell(t, i * 0.06, semitones(784, step), 0.2, i === 3 ? 0.55 : 0.25));
  }

  /** A soft pop and two plucked notes. */
  private match(t: number, link: number) {
    // Long cascades stay on the top notes instead of turning shrill.
    const step = Math.min(link, 9);
    this.tone(t, 'sine', { length: 0.08, gain: 0.45, from: 260, to: 620 });
    this.tone(t, 'triangle', { at: 0.02, length: 0.2, gain: 0.3, from: note(523, step) });
    this.tone(t, 'triangle', { at: 0.08, length: 0.24, gain: 0.26, from: note(523, step + 2) });
  }

  /** A run of notes up to a held chord. A bigger combo has a longer run and more sparkle on top. */
  private combo(t: number, level: number) {
    const run = 3 + level;
    for (let i = 0; i < run; i++) this.tone(t, 'triangle', { at: i * 0.075, length: 0.16, gain: 0.26, from: note(392, i) });
    const end = run * 0.075;
    const held = 0.5 + level * 0.12;
    for (const step of [0, 4, 7, 12]) {
      this.tone(t, 'triangle', { at: end, length: held, gain: 0.15, from: semitones(523, step), attack: 0.015 });
      this.tone(t, 'sawtooth', { at: end, length: held * 0.7, gain: 0.035, from: semitones(523, step), attack: 0.015 });
    }
    this.tone(t, 'sine', { at: end, length: 0.3, gain: 0.35, from: 196, to: 98 });
    for (let i = 0; i < level * 4; i++) this.bell(t, end + 0.08 + i * 0.05, note(1047, (i * 3) % 8), 0.07, 0.2);
  }

  /** Two heartbeats, then a tune that climbs to a long, warm chord. */
  private win(t: number) {
    for (const at of [0, 0.26]) this.tone(t, 'sine', { at, length: 0.2, gain: 0.8, from: 120, to: 48 });
    [0, 4, 7, 4, 7, 12].forEach((step, i) => this.tone(t, 'triangle', { at: 0.3 + i * 0.1, length: 0.2, gain: 0.26, from: semitones(392, step) }));
    for (const step of [0, 4, 7, 12, 16]) {
      this.tone(t, 'triangle', { at: 0.92, length: 1.5, gain: 0.13, from: semitones(392, step), attack: 0.03 });
      this.tone(t, 'sawtooth', { at: 0.92, length: 0.9, gain: 0.025, from: semitones(392, step), attack: 0.03 });
    }
    this.tone(t, 'sine', { at: 0.92, length: 0.8, gain: 0.35, from: 98 });
  }

  /** A star lands. Each one rings higher. */
  private star(t: number, i: number) {
    this.bell(t, 0, semitones(784, [0, 4, 7][i]), 0.24, 0.6);
    this.bell(t, 0.06, semitones(1568, [0, 4, 7][i]), 0.1, 0.4);
  }

  /** Three soft notes stepping down. */
  private lose(t: number) {
    [392, 349, 294].forEach((from, i) => this.tone(t, 'triangle', { at: 0.25 + i * 0.22, length: i === 2 ? 0.7 : 0.26, gain: 0.3, from, attack: 0.02 }));
    this.tone(t, 'sine', { at: 0.69, length: 0.6, gain: 0.3, from: 147, to: 139 });
  }

  /** Velvet sweeping by. */
  private curtain(t: number, ms: number) {
    const length = ms / 1000;
    this.noise(t, 'bandpass', 0.8, { length, gain: 0.4, from: 420, to: 1100, attack: length * 0.4 });
    this.noise(t, 'lowpass', 0.7, { length: length * 0.9, gain: 0.35, from: 260, to: 120, attack: length * 0.5 });
  }

  /** Air rushing past, up to the first landing. */
  private fall(t: number, ms: number) {
    const length = ms / 1000;
    this.noise(t, 'bandpass', 1.2, { length, gain: 0.5, from: 1700, to: 380, attack: length * 0.6 });
  }

  /** A wooden tap with a little weight under it. */
  private land(t: number, up: number, volume: number) {
    this.tone(t, 'triangle', { length: 0.17, gain: 0.36 * volume, from: note(330, up), attack: 0.002 });
    this.tone(t, 'sine', { length: 0.07, gain: 0.5 * volume, from: 190, to: 85, attack: 0.002 });
    this.noise(t, 'bandpass', 2, { length: 0.025, gain: 0.5 * volume, from: 2200, attack: 0.001 });
  }

  /** A soft swirl that dips and comes back up. */
  private portal(t: number) {
    this.tone(t, 'sine', { length: 0.16, gain: 0.2, from: 740, to: 330, attack: 0.02 });
    this.tone(t, 'sine', { at: 0.14, length: 0.22, gain: 0.2, from: 330, to: 990, attack: 0.03 });
    this.noise(t, 'bandpass', 2.5, { length: 0.34, gain: 0.35, from: 700, to: 2400, attack: 0.1 });
  }

  /** A small wet pop, a little higher or lower each time. */
  private pop(t: number, up: number) {
    this.tone(t, 'sine', { length: 0.07, gain: 0.5, from: note(420, up), to: note(1250, up), attack: 0.002 });
    this.noise(t, 'bandpass', 1.5, { length: 0.03, gain: 0.5, from: 3200, to: 1800, attack: 0.001 });
  }

  /** Lips press together with a squeak, then part with a smack. */
  private smooch(t: number) {
    this.tone(t, 'sine', { length: 0.17, gain: 0.3, from: 520, to: 1150, attack: 0.05 });
    this.noise(t, 'bandpass', 5, { length: 0.17, gain: 0.7, from: 1300, to: 2900, attack: 0.09 });
    this.noise(t, 'bandpass', 1.2, { at: SMACK_MS / 1000, length: 0.06, gain: 1.2, from: 2300, to: 900, attack: 0.002 });
    this.tone(t, 'sine', { at: SMACK_MS / 1000, length: 0.09, gain: 0.45, from: 900, to: 260, attack: 0.002 });
  }

  /** One beat of a big heart, in two thuds. */
  private heartbeat(t: number) {
    this.tone(t, 'sine', { length: 0.2, gain: 0.95, from: 130, to: 48 });
    this.tone(t, 'triangle', { length: 0.1, gain: 0.3, from: 210, to: 90 });
    this.tone(t, 'sine', { at: 0.13, length: 0.2, gain: 0.65, from: 105, to: 42 });
  }

  /** The heart pops, and its pieces tinkle down. */
  private heartburst(t: number) {
    this.tone(t, 'sine', { length: 0.35, gain: 0.95, from: 320, to: 45 });
    this.noise(t, 'bandpass', 0.8, { length: 0.22, gain: 1.1, from: 3200, to: 500, attack: 0.002 });
    for (let i = 0; i < 9; i++) this.bell(t, 0.06 + i * 0.055, note(1047, 9 - i), 0.12, 0.35);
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

  /** A disco chord, then a note as each beam lands, climbing to the last. */
  private ball(t: number, beams: number[]) {
    for (const step of [0, 4, 7, 11]) this.tone(t, 'sawtooth', { length: 0.26, gain: 0.09, from: semitones(349, step) });
    this.tone(t, 'sine', { length: 0.2, gain: 0.7, from: 140, to: 50 });
    // Many beams share the same climb, so the last ones don't turn shrill.
    const climb = Math.min(1, 12 / beams.length);
    for (const [i, at] of beams.entries()) this.bell(t, (BEAM_MS + at) / 1000, note(698, Math.floor(i * climb)), 0.17, 0.3);
  }

  /** The last slice of a cake: everything at once. */
  private all(t: number) {
    this.firework(t);
    this.ball(t, Array.from({ length: 12 }, (_, i) => i * 44));
  }

  /** Two disco balls: a whine that climbs as they charge, then a buzzing laser that swings up and down with each row, and a zap and a note as it starts. */
  private laser(t: number) {
    const charge = LASER_CHARGE_MS / 1000;
    const row = (LASER_PATH.length / ROWS) * (LASER_STEP_MS / 1000);
    this.tone(t, 'sawtooth', { length: charge, gain: 0.12, from: 110, to: 880, attack: charge * 0.8 });
    this.noise(t, 'bandpass', 2, { length: charge, gain: 0.5, from: 500, to: 5000, attack: charge * 0.8 });
    this.tone(t, 'sine', { at: charge, length: 0.4, gain: 0.9, from: 180, to: 45 });
    for (let i = 0; i < ROWS; i++) {
      const at = charge + i * row;
      const [from, to] = i % 2 ? [260, 150] : [150, 260];
      for (const off of [1, 1.012]) this.tone(t, 'sawtooth', { at, length: row * 1.25, gain: 0.1, from: from * off, to: to * off, attack: 0.03 });
      this.tone(t, 'sawtooth', { at, length: 0.12, gain: 0.1, from: 2400, to: 300, attack: 0.002 });
      this.bell(t, at, note(523, i), 0.2, 0.32);
    }
    this.firework(t + LASER_END_MS / 1000);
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
