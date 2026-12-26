import { crash, slam, type Desk } from '../../audio/foley';
import { fuss } from '../../audio/fuss';
import type { Voice } from '../../audio/voice';

/** One voice of a howl: it climbs, holds, bends once and lets go. Never quite in tune with the next, so that three sound like ten. */
export const howl = (d: Desk, f: number, at: number, dur: number, vol: number) => {
  for (const [k, v] of [
    [1, 1],
    [2, 0.34],
    [3, 0.12],
  ] as const) {
    d.tone('sine', f * 0.62 * k, f * k, at, dur * 0.34, vol * v, dur * 0.2);
    d.tone('sine', f * k, f * 1.05 * k, at + dur * 0.26, dur * 0.42, vol * v, dur * 0.1);
    d.tone('sine', f * 1.05 * k, f * 0.74 * k, at + dur * 0.58, dur * 0.42, vol * v * 0.8, dur * 0.1);
  }
  d.air('hiss', 'bandpass', [f * 1.4, f * 2.6, f * 1.5], at, dur, vol * 0.3, 2.4, 0.4);
};
const swish = (d: Desk, h: number, f: [number, number, number], vol: number) =>
  d.air('hiss', 'bandpass', f, 0, h + 0.12, vol, 1.3, h / (h + 0.12));
/** Four claws through cloth, a hair apart. */
const rip = (d: Desk, at: number, vol: number) => {
  for (let i = 0; i < 4; i++) d.air('hiss', 'highpass', [3600 - i * 300, 1700], at + i * 0.013, 0.07, vol * (0.7 - i * 0.1), 0.8, 0.02);
};
const growl = (d: Desk, at: number, dur: number, vol: number) => {
  for (let i = 0; i < dur / 0.034; i++)
    d.tone('sawtooth', 74 + (i % 3) * 5, 62, at + i * 0.034, 0.03, vol * (0.5 + 0.5 * Math.sin((i * 0.034 * Math.PI) / dur)), 0.006);
  d.air('hiss', 'lowpass', [420, 300], at, dur, vol * 0.7, 1, 0.3);
};
/** Teeth. */
const snap = (d: Desk, at: number, vol: number) => {
  d.tone('triangle', 900, 420, at, 0.03, vol * 0.5, 0.001);
  d.air('stone', 'bandpass', [2600, 1400], at, 0.05, vol, 1.4, 0.02);
  d.tone('sine', 170, 70, at, 0.1, vol * 0.7, 0.001);
};
/** Paws of somebody who weighs less than he should. */
const paws = (d: Desk, at: number, n: number, every: number, vol: number) => {
  for (let i = 0; i < n; i++) {
    d.tone('sine', 120, 58, at + i * every, 0.08, vol * 0.8, 0.002);
    d.air('hiss', 'lowpass', [800, 260], at + i * every, 0.07, vol * 0.5, 0.9, 0.05);
  }
};

export const wolf: Voice = {
  throat: { kind: 'growl', pitch: 92, length: 1.06, breath: 0.6 },
  root: 50,
  loud: 1.06,
  plain: 'claw',
  gain: [1.2, 1.24],
  guarded(d, k) {
    d.tone('sine', 170, 82, 0, 0.16, 0.55 * k);
    d.air('hiss', 'lowpass', [1100, 300], 0, 0.09, 0.5 * k, 1, 0.02);
    if (k > 0.7) growl(d, 0.03, 0.18, 0.12 * k);
  },
  pain(d, k) {
    d.cry([1.5, 1.2 + k * 0.3, 0.8], 0.02, 0.18 + k * 0.16, 0.24 + k * 0.26);
  },
  dips: { howl: [0.75, 1.6], catch: [0.6, 0.5] },
  swings: {
    light: (d, h) => {
      swish(d, h, [620, 2100, 900], 0.65);
    },
    light2: (d, h) => {
      swish(d, h, [520, 1800, 760], 0.75);
      d.cry([1.3, 1.5, 1.1], h * 0.5, 0.09, 0.2);
    },
    low: (d, h) => {
      swish(d, h, [700, 1500, 560], 0.6);
    },
    heavy: (d, h) => {
      swish(d, h, [220, 1500, 420], 1.1);
      rip(d, h, 0.42);
      d.cry([0.9, 1.4, 1], h * 0.3, 0.26, 0.5);
    },
    sweep: (d, h) => {
      d.air('hiss', 'bandpass', [200, 900, 420], 0, h + 0.14, 0.9, 1.2, 0.6);
      d.air('stone', 'bandpass', [1900, 900], h, 0.16, 0.45, 1, 0.05);
    },
    lift: (d, h) => {
      swish(d, h, [260, 1900, 1100], 1);
      rip(d, h, 0.4);
      d.cry([1, 1.8, 1.4], h * 0.35, 0.24, 0.45);
    },
    rake: (d, h) => {
      d.air('stone', 'bandpass', [1500, 2600], h * 0.4, h * 0.6, 0.35, 1.4, 0.5);
      swish(d, h, [320, 2000, 900], 0.95);
      rip(d, h, 0.45);
    },
    airLight: (d, h) => {
      swish(d, h, [640, 2000, 900], 0.6);
    },
    airHeavy: (d, h) => {
      swish(d, h, [260, 1500, 500], 1);
      d.cry([1.1, 1.5, 1], h * 0.35, 0.22, 0.42);
    },
    shot: (d, h) => {
      growl(d, 0, h, 0.16);
      snap(d, h, 0.5);
    },
    rush: (d, h) => {
      growl(d, 0, h, 0.2);
      swish(d, h, [260, 1100, 500], 0.9);
      d.cry([1, 1.6, 1.2], h * 0.8, 0.3, 0.55);
    },
    rise: (d, h) => {
      swish(d, h, [300, 1700, 900], 0.95);
      d.cry([1, 1.9, 1.5], h * 0.3, 0.3, 0.5);
    },
    dive: (d, h) => {
      d.cry([1.4, 1.7, 0.9], h * 0.3, 0.4, 0.5);
      d.air('hiss', 'bandpass', [1200, 400], h, 0.4, 0.6, 1.2, 0.4);
    },
    crown: (d, h) => {
      d.air('hiss', 'bandpass', [1500, 260], h * 0.7, h * 0.3 + 0.14, 1.15, 1, 0.5);
      rip(d, h, 0.4);
      d.cry([1, 1.6, 0.9], h * 0.5, 0.28, 0.48);
    },
    trick: (d, h) => {
      d.air('hiss', 'bandpass', [500, 1300], 0, h * 0.4, 0.25, 1.4, 0.8);
      howl(d, 294, h * 0.42, 0.95, 0.3);
    },
    lunge: (d, h) => {
      paws(d, 0, 2, h * 0.4, 0.4);
      growl(d, 0, h, 0.16);
      snap(d, h, 0.8);
    },
    knee: (d, h) => {
      swish(d, h, [300, 1200, 480], 0.8);
    },
    hook: (d, h) => {
      swish(d, h, [380, 1900, 700], 0.9);
      rip(d, h, 0.35);
    },
    fang: (d, h) => {
      growl(d, 0, h, 0.22);
      swish(d, h, [280, 1500, 500], 1);
      snap(d, h, 1.1);
      d.cry([0.9, 1.5, 1], h * 0.6, 0.3, 0.55);
    },
    super: (d, h) => {
      howl(d, 294, 0.02, h * 0.8, 0.34);
      howl(d, 220, 0.18, h * 0.8, 0.2);
      howl(d, 349.2, 0.3, h * 0.7, 0.16);
      growl(d, h * 0.72, h * 0.28, 0.24);
      swish(d, h, [200, 900, 300], 1);
    },
    comet: (d, h) => {
      howl(d, 330, 0, h + 0.3, 0.3);
    },
    throw: (d, h) => {
      swish(d, h, [420, 1100, 640], 0.55);
    },
  },
  blows: { knee: 'fist', rush: 'body', dive: 'body', throw: 'body', trick: 'body' },
  sounds: {
    ...fuss.wolf,
    /** somebody has answered, from different distances */
    howl: (d) => {
      howl(d, 220, 0.22, 1.5, 0.2);
      howl(d, 262, 0.42, 1.35, 0.13);
      howl(d, 196, 0.6, 1.5, 0.1);
      d.tone('sine', 98, 98, 0.1, 1.6, 0.12, 0.6);
    },
    bite: (d) => {
      paws(d, 0, 2, 0.08, 0.35);
      growl(d, 0.04, 0.16, 0.16);
      snap(d, 0.21, 0.9);
    },
    hound: (d) => {
      paws(d, 0, 5, 0.085, 0.42);
      d.air('hiss', 'bandpass', [300, 1100, 340], 0, 0.55, 0.45, 1.1, 0.5);
    },
    fury: (d) => {
      growl(d, 0, 0.9, 0.42);
      d.cry([0.8, 1.2, 0.7], 0.04, 0.7, 0.55);
      d.tone('sine', 60, 38, 0, 0.8, 0.6, 0.05);
    },
    shot: (d) => {
      paws(d, 0, 5, 0.09, 0.45);
      d.cry([1.4, 1.7, 1.3], 0, 0.1, 0.24);
    },
    bolt: (d) => {
      d.air('hiss', 'bandpass', [420, 1500, 500], 0, 0.24, 0.5, 1.2, 0.4);
      d.cry([1.6, 1.9, 1.4], 0.02, 0.08, 0.2);
    },
    sun: (d) => {
      paws(d, 0, 6, 0.08, 0.6);
    },
    shatter: (d) => {
      d.air('hiss', 'highpass', [1500, 3200], 0, 0.3, 0.26, 0.8, 0.1);
      howl(d, 392, 0, 0.35, 0.06);
    },
    rise: (d) => {
      d.tone('sine', 140, 40, 0, 0.24, 0.7);
      d.air('hiss', 'lowpass', [1300, 260], 0, 0.2, 0.5, 0.9, 0.02);
    },
    dive: (d) => {
      d.tone('sine', 126, 30, 0, 0.5, 1.1);
      paws(d, 0.02, 3, 0.04, 0.5);
      d.air('stone', 'bandpass', [1300, 500], 0.02, 0.4, 0.6, 0.7, 0.04);
    },
    ascend: (d) => {
      for (let i = 0; i < 7; i++) howl(d, [196, 220, 261.6, 293.7, 329.6, 392, 440][i], 0.02 + i * 0.13, 1.5 - i * 0.1, 0.13 + i * 0.012);
      d.tone('sine', 49, 196, 0.1, 0.92, 0.5, 0.8);
      d.tone('sine', 116, 24, 1.03, 0.9, 1.1);
      d.air('hiss', 'highpass', [5200, 1800], 1.03, 1, 0.4, 0.7, 0.02);
      d.cry([1, 1.8, 1.2], 1.05, 0.9, 0.7);
    },
    crater: (d) => {
      d.tone('sine', 118, 22, 0, 1, 1.2);
      d.air('stone', 'bandpass', [1500, 520], 0.02, 0.9, 1, 0.6, 0.04);
    },
    jump: (d) => {
      d.tone('sine', 128, 220, 0, 0.12, 0.32);
      d.air('hiss', 'bandpass', [300, 1200, 480], 0.02, 0.22, 0.42, 1.2, 0.4);
    },
    dash: (d) => {
      paws(d, 0, 4, 0.062, 0.4);
      d.air('hiss', 'bandpass', [260, 1300, 420], 0, 0.27, 0.5, 1.2, 0.4);
    },
    backdash: (d) => {
      d.air('hiss', 'bandpass', [1000, 340], 0, 0.2, 0.4, 1.2, 0.3);
      paws(d, 0.2, 2, 0.05, 0.4);
    },
    fall: (d) => {
      d.tone('sine', 108, 30, 0, 0.34, 0.95);
      d.air('hiss', 'lowpass', [1500, 120], 0, 0.24, 0.7, 0.9, 0.01);
      d.tone('sine', 94, 40, 0.18, 0.16, 0.4);
    },
    land: (d) => {
      paws(d, 0, 2, 0.045, 0.5);
    },
    throw: (d) => {
      snap(d, 0, 0.8);
      growl(d, 0.05, 0.3, 0.3);
    },
    shake: (d) => {
      growl(d, 0, 0.12, 0.34);
      d.air('hiss', 'bandpass', [700, 1700, 600], 0, 0.12, 0.6, 1, 0.4);
    },
    fling: (d) => {
      d.air('hiss', 'bandpass', [300, 1500, 400], 0, 0.3, 0.9, 1.2, 0.5);
      d.cry([1, 1.6, 1.1], 0.02, 0.24, 0.5);
    },
    back: (d) => {
      paws(d, 0, 2, 0.12, 0.35);
    },
    rush: (d) => {
      paws(d, 0, 2, 0.06, 0.5);
      snap(d, 0.115, 1);
    },
    vault: (d) => {
      d.tone('sine', 120, 260, 0, 0.3, 0.5);
      d.air('hiss', 'bandpass', [240, 1500, 700], 0, 0.5, 0.8, 1.1, 0.3);
      d.cry([1, 1.9, 1.6], 0.02, 0.4, 0.5);
    },
    catch: (d) => {
      snap(d, 0, 1.4);
      d.tone('sine', 98, 40, 0, 0.4, 0.8);
    },
    slam: slam(0.7),
    crash: (d) => {
      crash(d);
      howl(d, 196, 0.5, 1.7, 0.16);
      howl(d, 247, 0.7, 1.5, 0.1);
    },
  },
};
