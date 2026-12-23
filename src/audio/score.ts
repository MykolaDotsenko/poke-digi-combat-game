import type { Kit, Piece } from './kit';

/** An original score for the arenas: warehouse techno, war drums and a wordless choir, played live from `kit.ts`. */
const _ = 99;
interface Tune {
  bpm: number;
  /** the pulse under everything */
  beat: 'four' | 'break' | 'forge' | 'split' | 'war';
  lead: 'saw' | 'reed' | 'bell' | 'acid';
  guitar: boolean;
  metal: Piece;
  /** pitch classes the bass may walk on */
  scale: number[];
  /** bass line in scale steps above the root of the bar, two bars; `_` is silence */
  riff: number[][];
  root: number[];
  chord: number[][];
  hook: number[][];
}
/** Original score: roots, chord notes and a hook in sixteenth steps, eight bars each. */
export const TUNES = {
  // D minor, forged iron
  temple: {
    bpm: 132,
    beat: 'four',
    lead: 'saw',
    guitar: true,
    metal: 'gong',
    scale: [2, 4, 5, 7, 9, 10, 0],
    riff: [
      [0, _, 0, _, 7, _, _, 0, _, 0, 7, _, 6, _, 4, _],
      [0, _, 0, _, 7, _, _, 0, _, 0, _, 8, 7, _, 6, 4],
    ],
    root: [38, 38, 34, 36, 38, 41, 34, 33],
    chord: [
      [62, 65, 69],
      [62, 65, 69],
      [58, 62, 65],
      [60, 64, 67],
      [62, 65, 69],
      [65, 69, 72],
      [58, 62, 65],
      [57, 61, 64],
    ],
    hook: [
      [74, 0, 0, 77, 0, 76, 0, 72, 0, 0, 69, 0, 72, 0, 0, 0],
      [74, 0, 0, 77, 0, 81, 0, 79, 0, 0, 77, 0, 76, 0, 72, 0],
      [70, 0, 74, 0, 77, 0, 0, 76, 0, 74, 0, 0, 70, 0, 0, 0],
      [72, 0, 76, 0, 79, 0, 0, 77, 0, 76, 0, 0, 79, 0, 0, 0],
      [81, 0, 0, 79, 0, 77, 0, 74, 0, 0, 77, 0, 79, 0, 0, 0],
      [81, 0, 0, 84, 0, 82, 0, 81, 0, 0, 77, 0, 72, 0, 0, 0],
      [82, 0, 81, 0, 77, 0, 0, 74, 0, 77, 0, 0, 70, 0, 0, 0],
      [73, 0, 76, 0, 81, 0, 0, 79, 0, 76, 0, 73, 0, 69, 0, 0],
    ],
  },
  // A dorian, a gallop across open grass
  meadow: {
    bpm: 138,
    beat: 'break',
    lead: 'reed',
    guitar: false,
    metal: 'tom',
    scale: [9, 11, 0, 2, 4, 6, 7],
    riff: [
      [0, 0, _, 0, _, 7, 0, _, 0, _, 4, _, 6, 7, _, 4],
      [0, 0, _, 0, _, 7, 0, _, 0, 8, _, 7, _, 6, 4, _],
    ],
    root: [33, 33, 38, 38, 36, 31, 33, 40],
    chord: [
      [57, 60, 64],
      [57, 60, 64],
      [54, 57, 62],
      [54, 57, 62],
      [55, 60, 64],
      [55, 59, 62],
      [57, 60, 64],
      [56, 59, 64],
    ],
    hook: [
      [69, 0, 72, 76, 0, 0, 78, 0, 76, 0, 0, 74, 0, 72, 74, 0],
      [76, 0, 0, 0, 72, 0, 74, 0, 69, 0, 0, 0, 0, 0, 67, 0],
      [66, 0, 69, 74, 0, 0, 76, 0, 78, 0, 0, 76, 0, 74, 76, 0],
      [78, 0, 0, 0, 74, 0, 76, 0, 69, 0, 0, 0, 0, 0, 71, 0],
      [72, 0, 76, 79, 0, 0, 81, 0, 79, 0, 0, 78, 0, 76, 74, 0],
      [74, 0, 0, 79, 0, 0, 78, 0, 74, 0, 71, 0, 67, 0, 0, 0],
      [69, 0, 72, 76, 0, 0, 81, 0, 83, 0, 0, 81, 0, 78, 76, 0],
      [80, 0, 0, 76, 0, 0, 74, 0, 71, 0, 68, 0, 71, 0, 0, 0],
    ],
  },
  // C minor, hammers in an open forge
  forge: {
    bpm: 126,
    beat: 'forge',
    lead: 'saw',
    guitar: true,
    metal: 'anvil',
    scale: [0, 2, 3, 5, 7, 8, 10],
    riff: [
      [0, _, _, 0, 0, _, _, _, 0, _, _, 0, 1, _, 0, _],
      [0, _, _, 0, 0, _, _, _, 0, _, 4, _, _, 1, _, _],
    ],
    root: [36, 36, 39, 34, 36, 44, 41, 43],
    chord: [
      [60, 63, 67],
      [60, 63, 67],
      [58, 63, 67],
      [58, 62, 65],
      [60, 63, 67],
      [60, 63, 68],
      [56, 60, 65],
      [59, 62, 67],
    ],
    hook: [
      [72, 0, 72, 0, 0, 75, 0, 0, 74, 0, 0, 0, 67, 0, 0, 0],
      [72, 0, 72, 0, 0, 79, 0, 0, 77, 0, 75, 0, 74, 0, 0, 0],
      [75, 0, 75, 0, 0, 79, 0, 0, 82, 0, 0, 0, 79, 0, 0, 0],
      [74, 0, 74, 0, 0, 77, 0, 0, 70, 0, 0, 0, 0, 0, 71, 0],
      [72, 0, 0, 79, 0, 0, 84, 0, 0, 0, 82, 0, 79, 0, 0, 0],
      [80, 0, 0, 79, 0, 0, 75, 0, 0, 0, 72, 0, 75, 0, 0, 0],
      [77, 0, 80, 0, 0, 84, 0, 0, 80, 0, 0, 77, 0, 0, 75, 0],
      [74, 0, 0, 71, 0, 0, 74, 0, 79, 0, 0, 0, 83, 0, 0, 0],
    ],
  },
  // E lydian, light breaking through ice
  mere: {
    bpm: 136,
    beat: 'four',
    lead: 'bell',
    guitar: false,
    metal: 'chime',
    scale: [4, 6, 8, 10, 11, 1, 3],
    riff: [
      [0, _, 7, 0, _, 7, 0, _, 7, _, 0, 7, _, 4, 7, _],
      [0, _, 7, 0, _, 7, 0, _, 7, _, 0, 8, _, 7, _, 4],
    ],
    root: [40, 40, 42, 42, 37, 37, 45, 47],
    chord: [
      [64, 68, 71],
      [64, 68, 71],
      [61, 66, 70],
      [61, 66, 70],
      [61, 64, 68],
      [61, 64, 68],
      [61, 64, 69],
      [63, 66, 71],
    ],
    hook: [
      [83, 0, 0, 80, 0, 0, 76, 0, 82, 0, 0, 0, 80, 0, 0, 0],
      [83, 0, 0, 87, 0, 0, 88, 0, 0, 0, 87, 0, 83, 0, 0, 0],
      [82, 0, 0, 78, 0, 0, 73, 0, 80, 0, 0, 0, 78, 0, 0, 0],
      [82, 0, 0, 85, 0, 0, 90, 0, 0, 0, 87, 0, 85, 0, 82, 0],
      [80, 0, 0, 0, 76, 0, 78, 0, 80, 0, 0, 85, 0, 0, 0, 0],
      [83, 0, 0, 0, 80, 0, 82, 0, 83, 0, 0, 88, 0, 0, 0, 0],
      [81, 0, 85, 0, 88, 0, 0, 85, 0, 81, 0, 0, 80, 0, 76, 0],
      [78, 0, 83, 0, 87, 0, 0, 90, 0, 87, 0, 0, 83, 0, 0, 0],
    ],
  },
  // F sharp minor with a leaning second, a pulse that never lands where expected
  rift: {
    bpm: 144,
    beat: 'split',
    lead: 'acid',
    guitar: false,
    metal: 'chime',
    scale: [6, 7, 9, 11, 1, 2, 4],
    riff: [
      [0, 0, _, 1, _, 0, _, 0, 8, _, 0, _, _, 1, 0, _],
      [0, 0, _, 1, _, 0, _, 0, 8, _, 7, _, 6, _, 1, _],
    ],
    root: [30, 30, 31, 30, 38, 38, 35, 37],
    chord: [
      [57, 61, 66],
      [57, 61, 66],
      [59, 62, 67],
      [57, 61, 66],
      [57, 62, 66],
      [57, 62, 66],
      [59, 62, 66],
      [56, 61, 65],
    ],
    hook: [
      [78, 0, 0, 81, 0, 0, 85, 0, 0, 84, 0, 0, 81, 0, 0, 0],
      [78, 0, 0, 81, 0, 0, 79, 0, 0, 78, 0, 0, 73, 0, 76, 0],
      [79, 0, 0, 83, 0, 0, 86, 0, 0, 85, 0, 0, 83, 0, 79, 0],
      [78, 0, 0, 73, 0, 0, 78, 0, 0, 0, 0, 0, 85, 0, 84, 0],
      [81, 0, 0, 86, 0, 0, 90, 0, 0, 88, 0, 0, 86, 0, 0, 0],
      [81, 0, 0, 86, 0, 0, 85, 0, 0, 81, 0, 0, 78, 0, 81, 0],
      [83, 0, 0, 78, 0, 0, 83, 0, 0, 86, 0, 0, 90, 0, 88, 0],
      [89, 0, 0, 85, 0, 0, 80, 0, 0, 77, 0, 0, 73, 0, 0, 0],
    ],
  },
  // E phrygian, the voice of the Rift
  boss: {
    bpm: 150,
    beat: 'war',
    lead: 'saw',
    guitar: true,
    metal: 'gong',
    scale: [4, 5, 7, 9, 11, 0, 2],
    riff: [
      [0, 0, 0, _, 0, 0, 1, _, 0, 0, 0, _, 7, 6, 1, _],
      [0, 0, 0, _, 0, 0, 1, _, 7, _, 6, _, 4, _, 1, 0],
    ],
    root: [28, 28, 29, 29, 28, 31, 29, 35],
    chord: [
      [52, 55, 59],
      [52, 55, 59],
      [53, 57, 60],
      [53, 57, 60],
      [52, 55, 59],
      [55, 59, 62],
      [53, 57, 60],
      [54, 59, 63],
    ],
    hook: [
      [76, 0, 0, 77, 0, 76, 0, 0, 71, 0, 0, 72, 0, 71, 0, 0],
      [76, 0, 0, 77, 0, 79, 0, 0, 77, 0, 76, 0, 72, 0, 71, 0],
      [77, 0, 0, 76, 0, 72, 0, 0, 69, 0, 0, 72, 0, 77, 0, 0],
      [81, 0, 0, 79, 0, 77, 0, 0, 76, 0, 77, 0, 76, 0, 72, 0],
      [83, 0, 0, 84, 0, 83, 0, 0, 79, 0, 0, 76, 0, 79, 0, 0],
      [83, 0, 0, 86, 0, 84, 0, 83, 0, 0, 79, 0, 74, 0, 0, 0],
      [81, 0, 84, 0, 81, 0, 77, 0, 0, 76, 0, 77, 0, 81, 0, 0],
      [83, 0, 0, 78, 0, 75, 0, 0, 78, 0, 83, 0, 87, 0, 0, 0],
    ],
  },
} satisfies Record<string, Tune>;

export type TuneId = keyof typeof TUNES;
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
/** `n` steps of the scale above a root. */
export function climb(root: number, n: number, scale: number[]) {
  let m = root;
  for (let k = 0; k < n; k++)
    do m++;
    while (!scale.includes(((m % 12) + 12) % 12));
  return m;
}

type Hits = readonly number[];
const BEATS: Record<Tune['beat'], { kick: Hits; snare: Hits; ghost: Hits; drum: Hits; metal: Hits }> = {
  four: { kick: [0, 4, 8, 12], snare: [4, 12], ghost: [], drum: [0, 3, 6, 10, 11, 14], metal: [] },
  break: { kick: [0, 2, 10], snare: [4, 12], ghost: [7, 9, 15], drum: [0, 6, 8, 14], metal: [3, 11] },
  forge: { kick: [0, 3, 8, 11], snare: [4, 12], ghost: [], drum: [0, 6, 14, 15], metal: [2, 6, 10, 13] },
  split: { kick: [0, 3, 10], snare: [4, 12], ghost: [7, 14], drum: [0, 5, 11], metal: [6] },
  war: { kick: [0, 2, 4, 8, 10, 12], snare: [4, 12], ghost: [15], drum: [0, 3, 6, 8, 11, 14], metal: [] },
};
/** Thirty-two bars: groove, theme, break with a build, drop. */
export const PARTS = ['groove', 'theme', 'break', 'drop'] as const;
const BUILD = 20,
  DROP = 24,
  LOUD = 0.5;

export class Score {
  intense = false;
  tune: TuneId = 'temple';
  calm = true;
  kit: Partial<Kit> = {};
  private step = 0;
  private at = 0;
  private pump: GainNode;
  private drums: GainNode;
  private bassIn: GainNode;
  private lead: GainNode;
  private echo: DelayNode;
  private amp: GainNode;
  private door: BiquadFilterNode;
  private room: GainNode;
  constructor(
    private c: BaseAudioContext,
    out: AudioNode,
    private noise: AudioBuffer,
  ) {
    const gain = (v: number) => {
        const g = c.createGain();
        g.gain.value = v;
        return g;
      },
      filter = (type: BiquadFilterType, f: number, q = 0.7) => {
        const b = c.createBiquadFilter();
        b.type = type;
        b.frequency.value = f;
        b.Q.value = q;
        if (type === 'peaking') b.gain.value = 5;
        return b;
      };
    const shape = (k: number) => {
      const w = c.createWaveShaper(),
        a = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) a[i] = Math.tanh((i / 512 - 1) * k) / Math.tanh(k);
      w.curve = a;
      return w;
    };
    this.door = filter('lowpass', 18000);
    this.room = gain(LOUD);
    this.door.connect(this.room).connect(out);
    this.drums = gain(1.15);
    this.drums.connect(this.door);
    this.pump = gain(1);
    this.pump.connect(this.door);
    this.bassIn = gain(1);
    this.bassIn
      .connect(shape(2.6))
      .connect(filter('highpass', 58))
      .connect(filter('peaking', 900, 0.8))
      .connect(gain(0.72))
      .connect(this.pump);
    this.amp = gain(1.5);
    this.amp.connect(shape(9)).connect(filter('lowpass', 3600)).connect(filter('highpass', 110)).connect(gain(0.46)).connect(this.pump);
    this.lead = gain(2.1);
    this.lead.connect(this.pump);
    this.echo = c.createDelay(1);
    const back = gain(0.38),
      dark = filter('lowpass', 2600);
    this.lead.connect(gain(0.32)).connect(this.echo);
    this.echo.connect(dark).connect(back).connect(this.echo);
    dark.connect(this.pump);
    this.at = c.currentTime + 0.1;
    this.beatEcho();
  }
  private get beat() {
    return 60 / (TUNES[this.tune].bpm * (this.calm ? 0.75 : 1)) / 4;
  }
  /** dotted eighths, always in time */
  private beatEcho() {
    this.echo.delayTime.setTargetAtTime(Math.min(0.95, this.beat * 3), this.c.currentTime, 0.02);
  }
  play(tune: TuneId, calm: boolean) {
    if (tune !== this.tune || calm !== this.calm) {
      this.hush();
      this.step = calm ? 0 : BUILD * 16;
      this.at = Math.max(this.at, this.c.currentTime + 0.04);
    }
    this.tune = tune;
    this.calm = calm;
    this.beatEcho();
    if (calm) this.open(18000, 0.1);
  }
  private open(f: number, soft: number, loud = LOUD) {
    const p = this.door.frequency,
      t = this.c.currentTime;
    this.room.gain.setTargetAtTime(loud, t, soft);
    p.cancelScheduledValues(t);
    p.setTargetAtTime(f, t, soft);
  }
  /** The round is called: the music holds back and starts to build. */
  build() {
    if (this.calm) return;
    this.hush();
    this.step = BUILD * 16;
    this.at = this.c.currentTime + 0.03;
    this.open(2400, 0.05);
  }
  /** The fight begins: everything at once. */
  drop() {
    if (this.calm) return;
    this.hush();
    this.step = DROP * 16;
    this.at = this.c.currentTime + 0.02;
    this.open(18000, 0.01);
  }
  /** Somebody fell: the hall doors close on the music. */
  close() {
    this.hush();
    if (!this.calm) this.open(340, 0.09, LOUD * 0.45);
  }

  // ---- instruments ----
  private hit(p: Piece, t: number, vol: number, rate = 1, out: AudioNode = this.drums, cut = 0) {
    const b = this.kit[p];
    if (!b) return;
    const s = this.c.createBufferSource(),
      g = this.c.createGain();
    s.buffer = b;
    s.playbackRate.value = rate;
    g.gain.setValueAtTime(vol, t);
    if (cut) {
      g.gain.setValueAtTime(vol, t + cut);
      g.gain.setTargetAtTime(0, t + cut, 0.03);
    }
    s.connect(g).connect(out);
    s.start(t);
    if (cut) s.stop(t + cut + 0.2);
  }
  private kick(t: number, vol = 1) {
    this.hit('kick', t, vol * 0.56);
    const p = this.pump.gain;
    p.setTargetAtTime(0.38, t, 0.004);
    p.setTargetAtTime(1, t + 0.05, 0.07);
  }
  private osc(type: OscillatorType, f: number, t: number, dur: number, out: AudioNode, bend = f) {
    const o = this.c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (bend !== f) o.frequency.exponentialRampToValueAtTime(bend, t + Math.min(0.05, dur));
    o.connect(out);
    o.start(t);
    o.stop(t + dur);
    return o;
  }
  private env(t: number, dur: number, vol: number, out: AudioNode, attack = 0.003) {
    const g = this.c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, t + Math.max(attack, dur * 0.55));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(out);
    return g;
  }
  private filt(type: BiquadFilterType, q: number, out: AudioNode) {
    const f = this.c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.connect(out);
    return f;
  }
  /** Rubber with teeth: every note opens its own filter. */
  private bass(n: number, t: number, dur: number, cut: number, vol: number) {
    const g = this.env(t, dur, vol, this.bassIn),
      f = this.filt('lowpass', 9, g),
      h = hz(n);
    f.frequency.setValueAtTime(Math.min(9000, cut * 3.4), t);
    f.frequency.exponentialRampToValueAtTime(cut * 0.6, t + dur);
    this.osc('sawtooth', h, t, dur, f);
    this.osc('sawtooth', h * 1.007, t, dur, f);
    const low = this.env(t, dur, vol * 0.26, this.pump);
    this.osc('sine', hz(n > 40 ? n - 12 : n), t, dur, low);
  }
  /** Three saws side by side, wide open. */
  private saws(n: number, t: number, dur: number, vol: number, cut: number, out: AudioNode = this.lead) {
    const g = this.env(t, dur, vol, out, 0.006),
      f = this.filt('lowpass', 1.2, g),
      h = hz(n);
    f.frequency.setValueAtTime(cut, t);
    f.frequency.exponentialRampToValueAtTime(cut * 0.45, t + dur);
    for (const k of [0.991, 1, 1.009]) this.osc('sawtooth', h * k, t, dur, f);
  }
  private voice(kind: Tune['lead'], n: number, t: number, dur: number, vol: number) {
    if (kind === 'saw') {
      this.saws(n, t, dur, vol * 0.5, 5200);
      const g = this.env(t, dur, vol * 0.22, this.lead);
      this.osc('square', hz(n - 12), t, dur, g);
    } else if (kind === 'reed') {
      // A wooden pipe: a scoop into the note, breath, a slow shake at its end.
      const g = this.env(t, dur, vol * 1.05, this.lead, 0.02),
        f = this.filt('lowpass', 2, g);
      f.frequency.value = hz(n) * 3.2;
      const o = this.osc('sawtooth', hz(n) * 0.94, t, dur, f, hz(n)),
        v = this.c.createOscillator(),
        d = this.c.createGain();
      v.frequency.value = 5.6;
      d.gain.setValueAtTime(0, t);
      d.gain.linearRampToValueAtTime(hz(n) * 0.012, t + dur);
      v.connect(d).connect(o.frequency);
      v.start(t);
      v.stop(t + dur);
      const b = this.env(t, dur * 0.6, vol * 0.3, this.lead, 0.01),
        q = this.filt('bandpass', 5, b);
      q.frequency.value = hz(n) * 2;
      this.wind(t, dur * 0.6, q);
    } else if (kind === 'bell') {
      for (const [k, v, l] of [
        [1, 0.7, 1],
        [2.01, 0.34, 0.7],
        [3.93, 0.2, 0.35],
        [6.8, 0.1, 0.16],
      ]) {
        const g = this.env(t, Math.max(0.06, dur * 1.8 * l), vol * v, this.lead, 0.002);
        this.osc('sine', hz(n) * k, t, Math.max(0.06, dur * 1.8 * l), g);
      }
    } else {
      const g = this.env(t, dur, vol * 0.7, this.lead),
        f = this.filt('lowpass', 14, g),
        h = hz(n);
      f.frequency.setValueAtTime(700, t);
      f.frequency.exponentialRampToValueAtTime(5200, t + dur * 0.35);
      f.frequency.exponentialRampToValueAtTime(900, t + dur);
      this.osc('sawtooth', h * 0.84, t, dur, f, h);
      this.osc('square', h * 1.004, t, dur, f);
    }
  }
  private wind(t: number, dur: number, out: AudioNode) {
    const s = this.c.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    s.connect(out);
    s.start(t, Math.random() * 0.4);
    s.stop(t + dur);
  }
  private chug(root: number, t: number, dur: number, vol: number) {
    for (const n of [0, 7, 12]) {
      const g = this.env(t, dur, vol, this.amp, 0.002);
      this.osc('sawtooth', hz(root + n) * (1 + n * 0.0005), t, dur, g);
    }
  }
  private swell?: GainNode;
  private hush() {
    const t = this.c.currentTime;
    if (this.swell) {
      this.swell.gain.cancelScheduledValues(t);
      this.swell.gain.setTargetAtTime(0, t, 0.015);
      this.swell = undefined;
    }
  }
  private riser(t: number, dur: number) {
    const g = (this.swell = this.c.createGain());
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.34, t + dur);
    g.gain.setTargetAtTime(0, t + dur, 0.01);
    g.connect(this.door);
    const f = this.filt('bandpass', 2.4, g);
    f.frequency.setValueAtTime(280, t);
    f.frequency.exponentialRampToValueAtTime(7600, t + dur);
    this.wind(t, dur + 0.08, f);
  }

  // ---- the score ----
  schedule() {
    const c = this.c;
    if (this.at < c.currentTime - 0.3) this.at = c.currentTime + 0.05;
    while (this.at < c.currentTime + 0.2) {
      const s = this.step++;
      if (this.calm) this.hearth(s, this.at);
      else this.arena(s, this.at);
      this.at += this.beat;
    }
  }
  private arena(s: number, t: number) {
    const u = TUNES[this.tune],
      d = this.beat,
      i = s % 16,
      bar = Math.floor(s / 16),
      b = bar % 8,
      part = PARTS[Math.floor(bar / 8) % 4],
      B = BEATS[u.beat],
      hot = this.intense,
      drop = part === 'drop',
      brk = part === 'break',
      build = brk && b >= 4,
      full = drop || hot;
    const root = u.root[b],
      chord = u.chord[b],
      fill = b === 7 && i >= 12;
    // Drums.
    const kick = brk
      ? build
        ? b < 6
          ? i % 4 === 0
          : b === 6
            ? i % 2 === 0
            : false
        : i === 0
      : fill && !drop
        ? false
        : drop || u.beat === 'four'
          ? i % 4 === 0 || (full && B.kick.includes(i))
          : B.kick.includes(i);
    if (kick) this.kick(t, build ? 0.8 : 1);
    if (!brk) {
      if (B.snare.includes(i)) {
        this.hit('clap', t, 1);
        if (full) this.hit('snare', t, 0.55);
      }
      if (B.ghost.includes(i)) this.hit('snare', t, 0.24, 1.12);
      if (i % 4 === 2) this.hit('open', t, 0.5);
      else this.hit('hat', t, i % 2 ? 0.22 : 0.36, 1 + (i % 3) * 0.03);
      if (full && i % 4 === 3) this.hit('hat', t + d / 2, 0.15, 1.2); // a shiver between the steps
    } else if (build) {
      const roll = b < 6 ? i % 4 === 0 : b === 6 ? i % 2 === 0 : true;
      if (roll) this.hit('snare', t, 0.2 + (((b - 4) * 16 + i) / 64) * 0.55, 0.94 + (((b - 4) * 16 + i) / 64) * 0.3);
      if (b === 4 && !i) this.riser(t, d * 64);
    }
    if ((b % 2 === 1 || brk || full) && B.drum.includes(i)) this.hit('taiko', t, brk ? 0.85 : 0.55, i > 9 ? 1.26 : i === 6 ? 1.12 : 1);
    if (B.metal.includes(i) && !brk) this.hit(u.metal, t, 0.3, i > 8 ? 1.12 : 1);
    if (fill) this.hit('tom', t, 0.7, [1.5, 1.33, 1.12, 0.9][i - 12]);
    if (!i && !b) {
      this.hit('crash', t, drop ? 0.7 : 0.42);
      if (drop || u.metal === 'gong') this.hit('gong', t, drop ? 0.6 : 0.35);
    }
    // Voices: a shout answers the drums, never on the same place twice in a row.
    if (full && !brk) {
      if (b % 4 === 3 && (i === 8 || i === 11 || i === 14)) this.hit(i === 14 ? 'hoh' : 'hah', t, 0.55, i === 11 ? 1.06 : 1);
      else if (b % 4 === 1 && i === 10) this.hit('hoh', t, 0.5);
    } else if (part === 'groove' && b === 7 && i === 8) this.hit('hah', t, 0.5);
    // The bass line, its filter opening as the part goes on.
    const line = u.riff[b % 2][i],
      cut = brk ? 260 + b * 130 : part === 'groove' ? 520 + (b * 16 + i) * 8 : full ? 1700 : 1250;
    if (line !== _ && !(b === 7 && i > 11 && build)) {
      this.bass(climb(root, line, u.scale), t, d * (u.riff[b % 2][(i + 1) % 16] === _ ? 1.7 : 0.92), cut, brk ? 0.42 : 0.62);
      if (u.guitar && !brk && line < 5)
        this.chug(climb(root < 33 ? root + 12 : root, line, u.scale), t, d * (i % 8 === 0 ? 2.4 : 0.8), i % 8 === 0 ? 0.34 : 0.24);
    }
    // The theme, a wide chord behind it, a stab in front.
    const h = u.hook[b][i],
      hook = part === 'theme' || drop || hot;
    if (h) {
      let k = 1;
      while (i + k < 16 && !u.hook[b][i + k] && k < 6) k++;
      if (hook && !brk) {
        this.voice(u.lead, h, t, d * Math.min(4, k) * 0.95, 0.3);
        if (full && u.lead !== 'bell') this.voice('bell', h + 12, t, d * 1.4, 0.09);
      } else if (brk && !build) this.voice('bell', h, t, d * 3, 0.2);
    }
    const stab = ([0, 3, 6].includes(i) && b % 2 === 0) || (full && i === 11);
    if (stab && !brk && part !== 'groove') {
      for (const n of chord) this.saws(n + 12, t, d * 1.5, 0.1, 3800);
      if (!i && full) this.hit('orch', t, 0.8, 2 ** (((root % 12) + 36 - 38) / 12));
    }
    if ((part === 'groove' && b >= 4) || full) {
      const n = chord[[0, 1, 2, 1, 2, 0, 2, 1][i % 8]] + 12;
      if (i % 2 === 0 || drop) this.voice(u.beat === 'split' ? 'acid' : 'bell', n + (i % 8 > 5 ? 12 : 0), t, d * 0.9, 0.07);
    }
    if (!i && (brk || full))
      for (const n of brk ? [chord[0] - 12, chord[1], chord[2]] : [chord[0]])
        this.hit('choir', t, brk ? 0.8 : 0.7, 2 ** ((n - 57) / 12), this.pump, d * 15);
  }
  /** Behind the menus: the same place at night, a slow heart, the choir and the theme on bells. */
  private hearth(s: number, t: number) {
    const u = TUNES[this.tune],
      d = this.beat,
      i = s % 16,
      bar = Math.floor(s / 16),
      b = bar % 8,
      late = Math.floor(bar / 8) % 2 === 1,
      chord = u.chord[b],
      line = u.riff[b % 2][i];
    if (i === 0 || (i === 10 && b % 2)) this.kick(t, 0.6);
    if (i === 8) this.hit('clap', t, 0.3, 0.8);
    if (i % 4 === 2) this.hit('hat', t, 0.12);
    if ([3, 6, 11, 14].includes(i) && b % 2) this.hit('taiko', t, 0.42, i > 8 ? 1.2 : 1);
    if (!i && !b) this.hit('gong', t, 0.4);
    if (line !== _ && i % 2 === 0) this.bass(climb(u.root[b], line, u.scale), t, d * 1.6, 240 + (late ? 160 : 0), 0.36);
    if (!i) for (const n of [chord[0] - 12, chord[1], chord[2]]) this.hit('choir', t, 0.3, 2 ** ((n - 57) / 12), this.pump, d * 15);
    if (i % 2 === 0) this.voice('bell', chord[[0, 1, 2, 1, 2, 0, 1, 2][i / 2]] + 12, t, d * 2, 0.08);
    const h = u.hook[b][i];
    if (h && late) this.voice(u.lead === 'reed' ? 'reed' : 'bell', h, t, d * 3, 0.2);
  }
}
