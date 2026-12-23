import type { GameEvent } from '../sim/types';
import type { Voice } from './voice';

/**
 * Sounds of the bodies: how each move cuts the air, what it lands on and what the beast says about it.
 * Everything is drawn from oscillators and four short textures built at start-up; no recordings are used.
 */
export type Grain = 'hiss' | 'spark' | 'fire' | 'stone';
/** Loops of texture: plain noise, electric snaps, burning wood, falling rubble. */
export function textures(c: BaseAudioContext): Record<Grain, AudioBuffer> {
  const sr = c.sampleRate,
    make = (sec: number, fill: (d: Float32Array) => void) => {
      const b = c.createBuffer(1, Math.floor(sr * sec), sr),
        d = b.getChannelData(0);
      fill(d);
      let m = 0;
      for (const v of d) m = Math.max(m, Math.abs(v));
      for (let i = 0; i < d.length; i++) d[i] /= m || 1;
      return b;
    };
  const rnd = () => Math.random() * 2 - 1;
  return {
    hiss: make(1, (d) => {
      for (let i = 0; i < d.length; i++) d[i] = rnd();
    }),
    spark: make(1.3, (d) => {
      for (let n = 0; n < 150; n++) {
        const at = Math.floor(Math.random() * d.length),
          len = Math.floor(sr * (0.0008 + Math.random() * 0.005)),
          a = 0.25 + Math.random() ** 3;
        for (let i = 0; i < len; i++) d[(at + i) % d.length] += rnd() * a * (1 - i / len) ** 2;
      }
      for (let i = 0; i < d.length; i++) d[i] += rnd() * 0.05 * (Math.sin((i / sr) * 6.283 * 100) > 0.2 ? 1 : 0.1); // mains hum between the snaps
    }),
    fire: make(1.7, (d) => {
      let low = 0;
      for (let i = 0; i < d.length; i++) {
        low += (rnd() - low) * 0.06;
        d[i] = low * (1.6 + Math.sin((i / d.length) * 6.283 * 9) * 0.5 + Math.sin((i / d.length) * 6.283 * 23) * 0.4);
      }
      for (let n = 0; n < 46; n++) {
        const at = Math.floor(Math.random() * d.length),
          len = Math.floor(sr * (0.002 + Math.random() * 0.008)),
          a = 0.15 + Math.random() * 0.5;
        for (let i = 0; i < len; i++) d[(at + i) % d.length] += rnd() * a * (1 - i / len) ** 3;
      }
    }),
    stone: make(1.5, (d) => {
      for (let n = 0; n < 60; n++) {
        // Pebbles ring high and short, boulders low and long; most of them fall early.
        const at = Math.floor(Math.random() ** 1.9 * d.length * 0.8),
          big = Math.random() ** 2,
          f = 380 + (1 - big) * 2300 * (0.6 + Math.random() * 0.6),
          len = Math.floor(sr * (0.012 + big * 0.06)),
          a = 0.25 + big * 0.75;
        for (let i = 0; i < len && at + i < d.length; i++)
          d[at + i] += (Math.sin((i / sr) * 6.283 * f) * 0.6 + rnd() * 0.5) * a * Math.exp((-i / len) * 5);
      }
    }),
  };
}
/** A short stone hall, or open air with one far echo. */
export function room(c: BaseAudioContext, sec: number, dark: number): AudioBuffer {
  const b = c.createBuffer(2, Math.floor(c.sampleRate * sec), c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    let low = 0,
      e = 0;
    for (let i = 0; i < d.length; i++) {
      const u = i / d.length;
      low += (Math.random() * 2 - 1 - low) * (dark * (1 - u * 0.8));
      d[i] = low * (1 - u) ** 2.6 * (i < c.sampleRate * 0.012 ? 0 : 1);
      e += d[i] * d[i];
    }
    e = 1 / Math.sqrt(e || 1);
    for (let i = 0; i < d.length; i++) d[i] *= e;
  }
  return b;
}

/** What the mixer offers to the tables below. Times are in seconds from now. */
export interface Desk {
  tone(type: OscillatorType, f0: number, f1: number, at: number, dur: number, vol: number, attack?: number): void;
  /** Texture through a moving filter. `swell` = share of the time the sound takes to rise. */
  air(
    g: Grain,
    kind: BiquadFilterType,
    f: [number, number, number?],
    at: number,
    dur: number,
    vol: number,
    q?: number,
    swell?: number,
  ): void;
  /** Plain noise that starts at once and dies away. */
  hiss(kind: BiquadFilterType, f0: number, f1: number, at: number, dur: number, vol: number, q?: number): void;
  /** The throat of the beast: pitch at the start, at the top and at the end, relative to its own. */
  cry(bend: [number, number, number], at: number, dur: number, vol: number): void;
  /** Its battle cry. */
  shout(dur: number, vol: number): void;
}
export const TICK = 1 / 60;
/** Struck ice: three partials that do not agree with each other, and a dry crack in front of them. */
export const ring = (d: Desk, f: number, at: number, dur: number, vol: number) => {
  d.tone('sine', f, f * 0.997, at, dur, vol, 0.002);
  d.tone('sine', f * 2.76, f * 2.75, at, dur * 0.55, vol * 0.45, 0.002);
  d.tone('triangle', f * 5.4, f * 5.36, at, dur * 0.22, vol * 0.16, 0.001);
};
export const crack = (d: Desk, at: number, vol: number, f = 3600) => {
  d.air('hiss', 'highpass', [f, f * 0.6], at, 0.035, vol, 0.8, 0.02);
  d.air('stone', 'highpass', [f * 0.8, f * 0.5], at, 0.16, vol * 0.9, 0.8, 0.03);
};
/** A wing: soft air with the flutter of many feathers on top. */
export const wing = (d: Desk, at: number, dur: number, vol: number, low = 320) => {
  d.air('hiss', 'bandpass', [low, low * 4.6, low * 1.4], at, dur, vol, 1.3, 0.55);
  d.air('hiss', 'bandpass', [low * 5, low * 10, low * 6], at + dur * 0.2, dur * 0.7, vol * 0.28, 2.4, 0.5);
};
/** A thrown body meets the floor; the last blow of a finale. */
export const slam = (k: number) => (d: Desk) => {
  d.tone('sine', 130, 28, 0, 0.5, k);
  d.hiss('lowpass', 3200, 110, 0, 0.4, k * 0.8);
  d.air('stone', 'bandpass', [1400, 700], 0.02, 0.6, k * 1.4, 0.7, 0.05);
};
export const crash = (d: Desk) => {
  d.tone('sine', 150, 24, 0, 1.3, 1.2);
  d.tone('triangle', 70, 26, 0.02, 0.9, 0.9);
  d.hiss('lowpass', 7500, 80, 0, 1.3, 1);
};

/** Sounds that belong to no beast: the arenas and the ice of frost blows. */
export const BOOMS: Record<string, (d: Desk) => void> = {
  /** the floor of the terraces swells for 1.4 s before it opens */
  'forge:omen': (d) => {
    d.tone('sine', 34, 62, 0, 1.4, 0.8, 1.1);
    d.air('stone', 'bandpass', [500, 1500], 0, 1.4, 0.9, 0.7, 0.9);
    d.air('fire', 'lowpass', [180, 1500], 0.1, 1.3, 1, 0.8, 0.95);
    for (const [t, v] of [
      [0.06, 0.3],
      [0.42, 0.4],
      [0.74, 0.5],
      [1.0, 0.6],
      [1.2, 0.7],
    ]) {
      d.tone('triangle', 150, 60, t, 0.09, v);
      d.air('stone', 'bandpass', [2100, 800], t, 0.16, v, 0.9, 0.04);
    }
  },
  'forge:erupt': (d) => {
    d.tone('sine', 98, 24, 0, 0.9, 1.15);
    d.tone('triangle', 70, 30, 0.005, 0.4, 0.6);
    d.air('hiss', 'lowpass', [4200, 180], 0, 0.5, 0.85, 0.9, 0.01);
    d.air('fire', 'bandpass', [420, 1500, 380], 0, 1.15, 1.6, 0.6, 0.1);
    d.air('stone', 'bandpass', [1500, 700], 0.05, 0.9, 0.8, 0.7, 0.05);
  },
  'forge:scald': (d) => {
    d.air('hiss', 'highpass', [4200, 2600], 0, 0.55, 0.55, 0.8, 0.03);
    d.air('fire', 'bandpass', [1100, 380], 0, 0.5, 1.2, 0.7, 0.05);
    d.tone('sine', 140, 40, 0, 0.26, 0.85);
  },
  /** the seams of the rift fill with current: a whine that climbs for 1.2 s */
  'rift:omen': (d) => {
    d.tone('sawtooth', 58, 232, 0, 1.2, 0.1, 0.9);
    d.tone('triangle', 116, 932, 0, 1.2, 0.16, 0.95);
    d.tone('sine', 233, 1864, 0.2, 1, 0.06, 0.8);
    d.air('spark', 'highpass', [2600, 5200], 0.1, 1.1, 0.55, 0.7, 0.95);
    for (const t of [0.12, 0.45, 0.7, 0.88, 1.02, 1.12]) d.air('spark', 'highpass', [3000, 6000], t, 0.07, 0.4 + t * 0.3, 0.8, 0.05);
  },
  'rift:erupt': (d) => {
    d.tone('sawtooth', 1700, 58, 0, 0.32, 0.15);
    d.tone('sine', 128, 36, 0, 0.4, 0.85);
    d.air('spark', 'highpass', [1700, 5400], 0, 0.5, 1.05, 0.7, 0.02);
    d.air('hiss', 'bandpass', [5200, 900], 0, 0.16, 0.7, 1, 0.01);
    d.tone('square', 116, 110, 0.01, 0.3, 0.08);
  },
  'rift:scald': (d) => {
    d.air('spark', 'highpass', [2000, 4800], 0, 0.34, 0.95, 0.8, 0.02);
    d.tone('square', 220, 98, 0, 0.2, 0.12);
    d.tone('sine', 170, 50, 0, 0.18, 0.6);
  },
  /** the third layer of rime, and then the ice around the feet */
  'frost:rimed': (d) => {
    ring(d, 1318, 0, 0.45, 0.14);
    ring(d, 1976, 0.06, 0.4, 0.11);
    d.air('hiss', 'highpass', [5200, 7200], 0, 0.3, 0.2, 0.8, 0.5);
  },
  'frost:bind': (d) => {
    crack(d, 0, 1);
    for (let i = 0; i < 6; i++) {
      ring(d, 620 * 1.19 ** i, i * 0.035, 0.3, 0.12);
      d.air('stone', 'highpass', [2200 + i * 300, 1800], i * 0.035, 0.1, 0.5, 0.9, 0.05);
    }
    d.tone('sine', 140, 46, 0, 0.3, 0.8);
  },
  /** still water answers */
  'frost:mirror': (d) => {
    [523, 784, 1047, 1568, 2093].forEach((f, i) => ring(d, f, i * 0.012, 0.9 - i * 0.12, 0.2 - i * 0.028));
    crack(d, 0.01, 0.9);
    d.air('hiss', 'highpass', [7000, 3400], 0, 0.16, 0.5, 0.8, 0.02);
    d.tone('sine', 170, 60, 0, 0.25, 0.7);
  },
};

export type Surface = 'glass' | 'claw' | 'kick' | 'fist' | 'horn' | 'tail' | 'body';
/** Contact. Three layers: the snap of the surface, the weight behind it, and the element that burns or stings after. */
export function impact(
  desk: Desk,
  e: Extract<GameEvent, { type: 'hit' }>,
  voice: Pick<Voice, 'blows' | 'plain' | 'gain'>,
  move: string,
  bolt: boolean,
) {
  const kind: Surface = bolt ? 'body' : (voice.blows[move] ?? voice.plain),
    big = e.heavy ? 1 : 0.55,
    v = 0.94 + Math.random() * 0.12,
    storm = e.element === 'storm',
    frost = e.element === 'frost',
    gain = voice.gain[e.heavy ? 1 : 0];
  const d: Desk = {
    ...desk,
    tone: (y, a, b, t, l, g, k) => desk.tone(y, a, b, t, l, g * gain, k),
    air: (n, k, f, t, l, g, q, s) => desk.air(n, k, f, t, l, g * gain, q, s),
  };
  d.air('hiss', 'highpass', [3200, 1800], 0, 0.012 + big * 0.008, 0.55 + big * 0.3, 0.7, 0.02);
  if (kind === 'glass') {
    d.air('hiss', 'bandpass', [3600 * v, 900], 0, 0.06, 0.85, 1.5, 0.02);
    ring(d, 1480 * v, 0, 0.16 + big * 0.1, 0.2);
    d.tone('sine', 190 * v, 52, 0, 0.13 + big * 0.08, 0.55 + big * 0.45);
  } else if (kind === 'claw') {
    for (let i = 0; i < (e.heavy ? 4 : 3); i++) d.air('hiss', 'bandpass', [(4200 - i * 700) * v, 1300], i * 0.013, 0.045, 0.62, 1.8, 0.05);
    d.tone('sine', 230 * v, 74, 0, 0.1, 0.5 + big * 0.4);
  } else if (kind === 'kick') {
    d.air('hiss', 'bandpass', [2100 * v, 620], 0, 0.075, 1, 1.1, 0.02);
    d.tone('sine', 200 * v, 48, 0, 0.2, 0.55 + big * 0.45);
    d.tone('triangle', 420 * v, 130, 0, 0.05, 0.3);
  } else if (kind === 'fist') {
    d.air('hiss', 'lowpass', [2600 * v, 240], 0, 0.1 + big * 0.06, 0.85, 1.1, 0.01);
    d.tone('sine', 150 * v, 38, 0, 0.2 + big * 0.12, 0.6 + big * 0.5);
    d.tone('square', 210 * v, 60, 0, 0.045, 0.16);
  } else if (kind === 'horn') {
    d.tone('triangle', 540 * v, 250, 0, 0.09, 0.6);
    d.tone('triangle', 810 * v, 430, 0.004, 0.06, 0.3);
    d.tone('sine', 160 * v, 34, 0, 0.36, 1);
    d.air('hiss', 'lowpass', [1900, 180], 0, 0.18, 0.7, 1, 0.01);
  } else if (kind === 'tail') {
    d.air('hiss', 'bandpass', [3000 * v, 700], 0, 0.06, 1.15, 0.8, 0.01);
    d.air('hiss', 'bandpass', [1500, 500], 0.02, 0.07, 0.6, 1, 0.05);
    d.tone('sine', 175 * v, 42, 0, 0.24, 0.9);
  } else {
    d.air('hiss', 'lowpass', [3200, 170], 0, 0.24, 0.85, 1, 0.01);
    d.tone('sine', 135 * v, 30, 0, 0.4, 1);
    d.tone('triangle', 82, 30, 0.005, 0.24, 0.5);
  }
  if (storm && (e.special || e.heavy)) {
    d.air('spark', 'highpass', [2400, 5000], 0.005, e.special ? 0.42 : 0.24, e.special ? 0.85 : 0.5, 0.7, 0.03);
    d.tone('sawtooth', 1900 * v, 170, 0, 0.16, 0.08);
  }
  if (frost && (e.special || e.heavy)) {
    crack(d, 0.004, e.special ? 0.8 : 0.5);
    ring(d, 940 * v, 0.006, e.special ? 0.5 : 0.3, 0.2);
    ring(d, 1410 * v, 0.03, 0.26, 0.1);
    d.air('stone', 'highpass', [2600, 1800], 0.03, e.special ? 0.5 : 0.28, 0.6, 0.8, 0.05);
  }
  if (e.element === 'hum' && (e.special || e.heavy)) {
    // The body that was hit goes on sounding.
    const f = 116 * v;
    d.tone('sine', f, f * 0.99, 0.004, e.special ? 0.8 : 0.5, 0.34, 0.004);
    d.tone('sine', f * 2.4, f * 2.38, 0.004, 0.4, 0.17, 0.004);
    d.tone('sine', f * 4.1, f * 4.06, 0.004, 0.2, 0.08, 0.002);
  }
  if (e.element === 'ember' && (e.special || e.heavy)) {
    d.air('fire', 'bandpass', [900, 300], 0.01, e.special ? 0.6 : 0.34, e.special ? 1.4 : 0.8, 0.6, 0.06);
  }
  if (e.counter) {
    d.tone('triangle', 1760, 1700, 0.005, 0.34, 0.16);
    d.tone('triangle', 2637, 2560, 0.012, 0.26, 0.1);
  }
}
