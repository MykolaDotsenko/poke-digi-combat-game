import { chant } from './chant';
import { room } from './foley';
import type { Piece } from './kit';

/**
 * The herald of Kodria: the voice of the land itself. It has no sentences. It sings the names of the beasts from the
 * bottom of its throat and calls the rounds on a long wooden horn, the kind that shepherds blow from ridge to ridge.
 */

/** The root of its voice and the horn: the D on which most of the score stands. */
const ROOT = 73.42;
const up = (n: number) => 2 ** (n / 12);

export interface Hail {
  /** seconds from now */ at?: number;
  vol?: number;
  /** halftones above or below its usual place */ root?: number;
  slow?: number;
  /** -1 left … 1 right */ pan?: number;
  /** high notes whistled over its own voice */ sky?: boolean;
}

export class Herald {
  /** What it says now: the next call takes the word from it. */
  private line?: GainNode;
  private curve = new Float32Array(1025);
  private wood: GainNode;
  constructor(
    private c: BaseAudioContext,
    to: AudioNode,
    private noise: AudioBuffer,
    /** gongs and drums, as soon as they have been built */
    private kit: Partial<Record<Piece, AudioBuffer>>,
  ) {
    for (let i = 0; i < 1025; i++) this.curve[i] = Math.tanh((i / 512 - 1) * 2.4) / Math.tanh(2.4);
    this.wood = c.createGain();
    this.wood.connect(to);
    const far = c.createConvolver();
    far.buffer = room(c, 2.7, 0.5);
    const wet = c.createGain(),
      thin = c.createBiquadFilter();
    wet.gain.value = 0.62;
    thin.type = 'highpass';
    thin.frequency.value = 170;
    this.wood.connect(thin).connect(far).connect(wet).connect(to);
  }
  /** Falls silent; what is still in the valley rings out. */
  hush(soft = 0.05) {
    this.line?.gain.setTargetAtTime(0, this.c.currentTime, soft);
    this.line = undefined;
  }
  private speak() {
    this.hush();
    const g = this.c.createGain();
    g.connect(this.wood);
    return (this.line = g);
  }
  private side(pan: number, to: AudioNode) {
    if (!pan) return to;
    const p = this.c.createStereoPanner();
    p.pan.value = pan;
    p.connect(to);
    return p;
  }

  /** Sings a name; returns how long that takes, 0 if there is nothing to sing. */
  private sing(name: string, to: AudioNode, { at = 0, vol = 1, root = 0, slow = 1, pan = 0, sky = false }: Hail) {
    const p = chant(name, slow);
    if (!p) return 0;
    const { c } = this,
      t0 = c.currentTime + at + 0.01,
      end = t0 + p.dur + 0.05,
      base = ROOT * up(root),
      out = c.createGain(),
      warm = c.createWaveShaper(),
      voice = c.createGain(),
      src = c.createGain(),
      sway = c.createOscillator(),
      width = c.createGain();
    out.gain.value = vol * 0.6;
    warm.curve = this.curve;
    warm.connect(out).connect(this.side(pan, to));
    voice.gain.setValueAtTime(0, t0);
    for (const { t, v } of p.level) voice.gain.linearRampToValueAtTime(v, t0 + t);
    src.connect(voice);
    // a long note begins to sway only after a moment
    sway.frequency.value = 5.1;
    width.gain.setValueAtTime(0, t0 + p.peak[0]);
    width.gain.linearRampToValueAtTime(22, t0 + p.peak[1]);
    sway.connect(width);
    sway.start(t0);
    sway.stop(end);
    // one giant and the few who sing with him: an octave below, beside him and an octave above
    for (const [k, g, cents] of [
      [0.5, 0.34, 0],
      [1, 0.5, -7],
      [1, 0.42, 8],
      [2, 0.2, -11],
      [2, 0.17, 12],
    ]) {
      const o = c.createOscillator(),
        v = c.createGain();
      o.type = 'sawtooth';
      o.detune.value = cents;
      p.pitch.forEach(({ t, n }, i) =>
        i ? o.frequency.exponentialRampToValueAtTime(base * k * up(n), t0 + t) : o.frequency.setValueAtTime(base * k * up(n), t0),
      );
      width.connect(o.detune);
      v.gain.value = g;
      o.connect(v).connect(src);
      o.start(t0);
      o.stop(end);
    }
    const breath = c.createBufferSource(),
      air = c.createGain();
    breath.buffer = this.noise;
    breath.loop = true;
    air.gain.value = 0.06;
    breath.connect(air).connect(src);
    breath.start(t0, Math.random() * 0.5);
    breath.stop(end);
    // the mouth: three resonances that move, and two that stay
    for (const [n, q, g] of [
      [0, 5.5, 1.5],
      [1, 8, 1.25],
      [2, 9, 0.7],
    ]) {
      const f = c.createBiquadFilter(),
        v = c.createGain();
      f.type = 'bandpass';
      f.Q.value = q;
      p.mouth.forEach(({ t, f: m }, i) => (i ? f.frequency.linearRampToValueAtTime(m[n], t0 + t) : f.frequency.setValueAtTime(m[n], t0)));
      v.gain.value = g;
      voice.connect(f).connect(v).connect(warm);
    }
    for (const [kind, hz, g] of [
      ['bandpass', 3500, 0.24],
      ['lowpass', 190, 0.42],
    ] as const) {
      const f = c.createBiquadFilter(),
        v = c.createGain();
      f.type = kind;
      f.frequency.value = hz;
      f.Q.value = kind === 'bandpass' ? 7 : 0.7;
      v.gain.value = g;
      voice.connect(f).connect(v).connect(warm);
    }
    for (const n of p.noise) {
      const s = c.createBufferSource(),
        f = c.createBiquadFilter(),
        v = c.createGain(),
        t = t0 + n.t;
      s.buffer = this.noise;
      s.loop = true;
      f.type = 'bandpass';
      f.frequency.value = n.f;
      f.Q.value = n.q;
      v.gain.setValueAtTime(0.0001, t);
      v.gain.exponentialRampToValueAtTime(n.vol * 0.75, t + Math.min(0.02, n.dur * 0.3));
      v.gain.exponentialRampToValueAtTime(0.0001, t + n.dur);
      s.connect(f).connect(v).connect(out);
      s.start(t, Math.random() * 0.5);
      s.stop(t + n.dur + 0.01);
    }
    if (sky) {
      // one throat, two notes: the overtones of the held vowel step up on their own
      const [a, b] = p.peak,
        o = c.createOscillator(),
        v = c.createGain(),
        steps = [8, 9, 10, 12, 16];
      steps.forEach((k, i) => o.frequency.setValueAtTime(base * up(7) * k, t0 + a + ((b - a) * i) / steps.length));
      v.gain.setValueAtTime(0.0001, t0 + a);
      v.gain.exponentialRampToValueAtTime(0.1, t0 + a + 0.12);
      v.gain.exponentialRampToValueAtTime(0.0001, t0 + b + 0.12);
      o.connect(v).connect(out);
      o.start(t0 + a);
      o.stop(t0 + b + 0.14);
    }
    return at + p.dur;
  }

  /**
   * The long horn. It has no holes, so it plays only the overtones of its own length: `notes` = [overtone, start, seconds].
   * A second one answers from the next ridge.
   */
  private horn(notes: readonly (readonly [number, number, number])[], to: AudioNode, vol = 1) {
    const { c } = this,
      play = (late: number, loud: number, bright: number, pan: number) => {
        const out = c.createGain(),
          seat = this.side(pan, out);
        out.gain.value = loud * vol;
        out.connect(to);
        for (const [k, at, dur] of notes) {
          const t = c.currentTime + 0.01 + at + late,
            f = ROOT * k,
            low = c.createBiquadFilter(),
            v = c.createGain();
          low.type = 'lowpass';
          low.Q.value = 1.1;
          // lips: the tone opens as the air takes hold, and closes before it ends
          low.frequency.setValueAtTime(f * 1.1, t);
          low.frequency.exponentialRampToValueAtTime(f * 5.4 * bright, t + Math.min(0.14, dur * 0.4));
          low.frequency.exponentialRampToValueAtTime(f * 1.8 * bright, t + dur);
          v.gain.setValueAtTime(0.0001, t);
          v.gain.exponentialRampToValueAtTime(0.3, t + 0.05);
          v.gain.setValueAtTime(0.3, t + dur * 0.55);
          v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          low.connect(v).connect(seat);
          for (const cents of [-5, 6]) {
            const o = c.createOscillator();
            o.type = 'sawtooth';
            o.detune.setValueAtTime(cents - 130, t);
            o.detune.linearRampToValueAtTime(cents + 8, t + 0.07);
            o.detune.linearRampToValueAtTime(cents, t + 0.16);
            o.frequency.value = f;
            o.connect(low);
            o.start(t);
            o.stop(t + dur + 0.02);
          }
        }
      };
    play(0, 1, 1, -0.18);
    play(0.31, 0.3, 0.5, 0.7);
  }
  private strike(p: Piece, to: AudioNode, vol: number, at = 0, rate = 1) {
    const b = this.kit[p];
    if (!b) return;
    const s = this.c.createBufferSource(),
      g = this.c.createGain();
    s.buffer = b;
    s.playbackRate.value = rate;
    g.gain.value = vol;
    s.connect(g).connect(to);
    s.start(this.c.currentTime + 0.01 + at);
  }

  /** Two names from two sides, and a gong between them. */
  versus(a: string, b: string) {
    const to = this.speak();
    this.strike('gong', to, 0.34);
    const first = this.sing(a, to, { at: 0.04, pan: -0.45, slow: 0.8 });
    this.strike('taiko', to, 0.55, first - 0.02);
    // the second answers a little lower, so that the ear hears two and not a list
    return this.sing(b, to, { at: first + 0.03, pan: 0.45, root: -2, slow: 0.85 });
  }
  /** As many calls as rounds; before the last one everybody joins in. */
  round(n: number, last: boolean) {
    const to = this.speak();
    if (last) {
      this.strike('gong', to, 0.42);
      this.strike('choir', to, 0.24, 0.1, ROOT / 55);
      this.horn([[3, 0, 0.24], [4, 0.22, 0.24], [6, 0.44, 0.24], [8, 0.66, 0.62]], to); // prettier-ignore
    } else if (n > 1) this.horn([[4, 0, 0.4], [6, 0.44, 0.7]], to); // prettier-ignore
    else this.horn([[3, 0, 0.26], [4, 0.24, 0.86]], to); // prettier-ignore
    this.strike('taiko', to, 0.5);
    this.strike('taiko', to, 0.4, last ? 0.66 : n > 1 ? 0.44 : 0.24);
  }
  fight() {
    const to = this.speak();
    this.sing('гей', to, { root: 5, slow: 0.62, vol: 1.15 });
    this.horn([[8, 0.02, 0.36]], to, 0.7);
    this.strike('hah', to, 0.5);
    this.strike('taiko', to, 0.8);
  }
  /** Somebody has fallen. */
  fall(draw: boolean) {
    const to = this.speak();
    this.strike('gong', to, 0.5);
    this.sing('о', to, { slow: draw ? 1.5 : 1.9, root: draw ? -5 : -2, vol: 0.95 });
    if (draw) this.horn([[4, 0.5, 0.5], [3, 0.95, 0.8]], to, 0.7); // prettier-ignore
  }
  time() {
    const to = this.speak();
    this.strike('gong', to, 0.5);
    this.strike('gong', to, 0.36, 0.42, 0.84);
    this.horn([[3, 0, 0.9]], to, 0.8);
  }
  /** The name of the one who stands. `proud`: this is good news; `clean`: without a scratch. */
  winner(name: string, proud: boolean, clean: boolean) {
    const to = this.speak();
    this.strike('taiko', to, 0.6);
    const end = this.sing(name, to, { slow: 1.35, root: proud ? 0 : -5, sky: clean, vol: 1.1 });
    if (proud) {
      this.strike('choir', to, 0.26, 0.05, ROOT / 55);
      this.horn([[4, end - 0.3, 0.2], [6, end - 0.12, 0.2], [8, end + 0.06, 0.7]], to, 0.8); // prettier-ignore
    }
  }
  /** The beast has taken a new shape and bears a new name. */
  grown(name: string, divine: boolean) {
    const to = this.speak();
    this.strike(divine ? 'choir' : 'taiko', to, divine ? 0.3 : 0.5, 0, divine ? ROOT / 55 : 1);
    this.sing(name, to, { at: 0.12, vol: divine ? 1.1 : 0.85, slow: divine ? 1.25 : 0.9, root: divine ? 0 : -2, sky: divine });
  }
  /** The last blow gathers: a hum that opens its mouth. */
  finale() {
    this.sing('ууа', this.speak(), { slow: 1.1, root: -5, vol: 0.8 });
  }
  end(proud: boolean) {
    const to = this.speak();
    this.strike('gong', to, 0.3);
    this.horn(proud ? [[6, 0, 0.3], [8, 0.28, 0.9]] : [[4, 0, 0.4], [3, 0.38, 0.9]], to, 0.6); // prettier-ignore
  }
}
