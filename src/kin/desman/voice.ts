import { crash, slam, type Desk } from '../../audio/foley';
import { fuss } from '../../audio/fuss';
import type { Voice } from '../../audio/voice';

/** A bell that has lain in water: partials of cast bronze, soft at the start, long at the end. */
const bell = (d: Desk, f: number, at: number, dur: number, vol: number) => {
  for (const [k, v, l] of [
    [0.5, 0.7, 1],
    [1, 1, 0.8],
    [1.19, 0.55, 0.62],
    [1.5, 0.34, 0.5],
    [2, 0.42, 0.42],
    [2.74, 0.2, 0.24],
  ] as const)
    d.tone('sine', f * k, f * k * 0.997, at, dur * l, vol * v, 0.004);
};
/** Knuckles on thick ice: dry on top, hollow below. */
const knock = (d: Desk, at: number, vol: number, f = 210) => {
  d.air('hiss', 'bandpass', [2300, 900], at, 0.022, vol * 0.9, 1.4, 0.02);
  d.tone('triangle', f * 1.9, f * 1.2, at, 0.05, vol * 0.5, 0.001);
  d.tone('sine', f, f * 0.46, at, 0.16, vol, 0.001);
};
/** Water closes over something. */
const gulp = (d: Desk, at: number, vol: number, up = false) => {
  d.tone('sine', up ? 150 : 420, up ? 560 : 110, at, 0.2, vol * 0.7, 0.02);
  d.air('hiss', 'lowpass', [up ? 500 : 1900, up ? 2400 : 260], at, 0.3, vol * 0.8, 1.2, up ? 0.6 : 0.08);
};
/** Beads of air on their way up. */
const beads = (d: Desk, at: number, n: number, vol: number) => {
  for (let i = 0; i < n; i++) d.tone('sine', 520 + ((i * 7) % 5) * 130, 900 + ((i * 7) % 5) * 190, at + i * 0.045, 0.05, vol, 0.01);
};
const swish = (d: Desk, h: number, f: [number, number, number], vol: number) =>
  d.air('hiss', 'bandpass', f, 0, h + 0.12, vol, 1.3, h / (h + 0.12));

export const desman: Voice = {
  throat: { kind: 'call', pitch: 128, length: 0.86, breath: 0.8 },
  root: 53,
  loud: 1.2,
  plain: 'fist',
  gain: [1.35, 1.3],
  stomp: 'front',
  guarded(d, k) {
    d.tone('sine', 190, 88, 0, 0.18, 0.6 * k);
    bell(d, 310, 0, 0.26, 0.13 * k);
    d.air('hiss', 'lowpass', [1200, 300], 0, 0.09, 0.5 * k, 1, 0.02);
  },
  pain(d, k) {
    d.cry([1.6, 1.3 + k * 0.2, 0.8], 0.02, 0.2 + k * 0.16, 0.24 + k * 0.26);
  },
  dips: { part: [0.6, 1.1], lake: [0.7, 0.5] },
  swings: {
    light: (d, h) => {
      swish(d, h, [420, 1400, 760], 0.7);
    },
    light2: (d, h) => {
      swish(d, h, [360, 1200, 560], 0.8);
      d.cry([1.4, 1.6, 1.2], h * 0.5, 0.1, 0.22);
    },
    low: (d, h) => {
      swish(d, h, [560, 1100, 460], 0.7);
    },
    heavy: (d, h) => {
      swish(d, h, [170, 950, 300], 1.2);
      d.tone('sine', 78, 118, 0, h + 0.05, 0.3, h);
      d.cry([1, 1.5, 1.1], h * 0.3, 0.28, 0.48);
    },
    lift: (d, h) => {
      swish(d, h, [220, 1500, 900], 1.05);
      d.tone('sine', 130, 330, h * 0.6, 0.22, 0.3, 0.1);
      d.cry([1, 1.9, 1.5], h * 0.35, 0.26, 0.45);
    },
    sweep: (d, h) => {
      d.air('hiss', 'bandpass', [150, 520, 320], 0, h * 0.8, 0.75, 1.3, 0.8);
      d.air('hiss', 'bandpass', [320, 2100, 480], h * 0.5, h * 0.5 + 0.14, 1.1, 1.2, 0.5);
      d.air('hiss', 'lowpass', [1300, 300], h, 0.2, 0.5, 1, 0.05);
    },
    // Two breaths, a gulp, and then only a hum that comes nearer.
    rush: (d, h) => {
      d.cry([1.5, 1.7, 1.3], 0, 0.1, 0.3);
      gulp(d, 0.1, 1);
      d.tone('sine', 58, 116, 0.16, h - 0.12, 0.5, h * 0.7);
      d.tone('triangle', 87, 174, 0.16, h - 0.12, 0.16, h * 0.7);
      beads(d, 0.2, 5, 0.1);
      gulp(d, h - 0.03, 1.2, true);
      d.air('stone', 'bandpass', [1500, 700], h, 0.4, 0.8, 0.7, 0.04);
      d.cry([1, 1.8, 1.3], h, 0.3, 0.55);
    },
    rise: (d, h) => {
      swish(d, h, [240, 900, 500], 0.6);
      d.cry([0.9, 1.5, 1.2], h * 0.4, 0.24, 0.42);
    },
    // One knock, and the floor carries it away.
    shot: (d, h) => {
      d.air('hiss', 'bandpass', [300, 900], 0, h * 0.8, 0.3, 2, 0.9);
      knock(d, h, 1, 190);
    },
    airLight: (d, h) => {
      swish(d, h, [460, 1500, 780], 0.65);
    },
    airHeavy: (d, h) => {
      swish(d, h, [230, 1150, 400], 1.05);
      d.cry([1.2, 1.6, 1.2], h * 0.35, 0.24, 0.44);
    },
    dive: (d, h) => {
      d.cry([1.5, 2, 1.1], h * 0.3, 0.42, 0.5);
      d.tone('sine', 640, 130, h, 0.5, 0.2, 0.03);
      d.air('hiss', 'bandpass', [900, 300], h, 0.5, 0.6, 1.2, 0.4);
    },
    crown: (d, h) => {
      d.tone('sine', 60, 96, 0, h * 0.8, 0.3, h * 0.6);
      d.air('hiss', 'bandpass', [1300, 210], h * 0.72, h * 0.28 + 0.14, 1.25, 1, 0.5);
      d.cry([1, 1.6, 1], h * 0.55, 0.3, 0.5);
      knock(d, h + 0.02, 0.8, 150);
    },
    trick: (d, h) => {
      d.air('hiss', 'bandpass', [500, 240], 0, h * 0.9, 0.25, 2, 0.7);
      knock(d, h, 0.7, 260);
      bell(d, 392, h + 0.04, 0.8, 0.13);
    },
    lunge: (d, h) => {
      gulp(d, 0, 0.6);
      d.air('hiss', 'lowpass', [500, 1500, 400], h * 0.4, h * 0.6 + 0.3, 0.9, 1, 0.4);
      d.cry([1.3, 1.6, 1.2], h * 0.3, 0.26, 0.42);
    },
    elbow: (d, h) => {
      swish(d, h, [300, 1500, 560], 0.85);
      knock(d, h * 0.5, 0.25, 330);
    },
    butt: (d, h) => {
      swish(d, h, [140, 640, 220], 1.1);
      d.cry([0.9, 1.4, 1.1], h * 0.5, 0.22, 0.5);
      d.tone('sine', 90, 52, h, 0.2, 0.6);
    },
    stamp: (d, h) => {
      swish(d, h, [280, 820, 280], 0.55);
      knock(d, h, 0.9, 140);
    },
    tail: (d, h) => {
      d.air('hiss', 'bandpass', [170, 640, 380], 0, h * 0.7, 0.75, 1.3, 0.8);
      d.air('hiss', 'bandpass', [400, 2500, 600], h * 0.5, h * 0.5 + 0.13, 1.15, 1.2, 0.5);
      d.cry([1.1, 1.5, 1.1], h * 0.4, 0.22, 0.36);
    },
    blast: (d, h) => {
      d.tone('sine', 70, 150, 0, h, 0.42, h * 0.9);
      swish(d, h, [200, 1000, 320], 1.1);
      bell(d, 146.8, h, 0.7, 0.3);
      d.cry([1.1, 1.8, 1.2], h * 0.6, 0.34, 0.6);
    },
    // Seven notes for seven knocks.
    super: (d, h) => {
      d.air('hiss', 'bandpass', [220, 1300], 0, h, 0.7, 1.8, 0.9);
      d.cry([1, 1.4, 1.7], h * 0.2, h * 0.7, 0.5);
      [174.6, 196, 220, 261.6, 293.7, 349.2].forEach((f, i) => bell(d, f, h + i * 0.133, 0.5, 0.11));
      bell(d, 87.3, h + 0.93, 1.9, 0.42);
    },
    comet: (d, h) => {
      d.cry([1, 1.5, 2], h * 0.1, h * 0.8, 0.55);
      d.tone('sine', 1040, 120, h, 0.5, 0.24, 0.02);
      for (let i = 0; i < 4; i++) d.air('hiss', 'bandpass', [260, 900, 300], h + i * 0.12, 0.13, 0.6, 1.2, 0.45);
    },
    crater: (d) => {
      d.cry([1.3, 1.1, 0.8], 0.06, 0.4, 0.5);
      beads(d, 0.2, 9, 0.12);
    },
    throw: (d, h) => {
      swish(d, h, [380, 1000, 640], 0.55);
    },
  },
  blows: {
    sweep: 'tail',
    tail: 'tail',
    rush: 'body',
    lift: 'body',
    rise: 'body',
    dive: 'body',
    throw: 'body',
    finale: 'body',
    trick: 'body',
    lunge: 'body',
    butt: 'body',
    stamp: 'body',
    blast: 'body',
    comet: 'body',
    crater: 'body',
  },
  sounds: {
    ...fuss.desman,
    // The tail claps the floor, and the floor splashes.
    rise: (d) => {
      d.air('hiss', 'bandpass', [2700, 700], 0, 0.06, 1.1, 0.9, 0.01);
      d.tone('sine', 150, 34, 0, 0.36, 1);
      gulp(d, 0.02, 0.9, true);
      beads(d, 0.12, 7, 0.11);
      d.air('hiss', 'highpass', [2600, 1500], 0.05, 0.5, 0.42, 0.7, 0.1);
    },
    dive: (d) => {
      d.air('hiss', 'bandpass', [2100, 420], 0, 0.1, 1.2, 0.8, 0.01);
      d.tone('sine', 128, 28, 0, 0.6, 1.2);
      bell(d, 110, 0.01, 1, 0.24);
      d.air('hiss', 'highpass', [2400, 1300], 0.03, 0.5, 0.45, 0.7, 0.08);
    },
    ascend: (d) => {
      for (const [i, t] of [0.02, 0.27, 0.5, 0.7, 0.86].entries()) {
        knock(d, t, 0.6 + i * 0.1, 170 + i * 26);
        bell(d, [174.6, 220, 261.6, 293.7, 349.2][i], t + 0.02, 1, 0.13);
      }
      d.air('hiss', 'lowpass', [240, 2200], 0.1, 0.92, 0.7, 1, 0.97);
      d.tone('sine', 44, 174.6, 0.1, 0.92, 0.5, 0.8);
      d.tone('sine', 116, 24, 1.03, 0.9, 1.1);
      bell(d, 87.3, 1.03, 2.4, 0.42);
      bell(d, 174.6, 1.05, 2, 0.26);
      [349.2, 440, 523.3, 698.5].forEach((f, i) => bell(d, f, 1.08 + i * 0.05, 1.3, 0.09));
      d.cry([1.1, 1.9, 1.3], 1.05, 0.9, 0.75);
      beads(d, 1.2, 12, 0.09);
      gulp(d, 1.86, 0.8);
    },
    crater: (d) => {
      d.tone('sine', 118, 22, 0, 1.1, 1.3);
      d.air('hiss', 'lowpass', [5200, 110], 0, 0.7, 0.95, 0.9, 0.01);
      d.air('stone', 'bandpass', [1500, 520], 0.02, 1, 1.1, 0.6, 0.04);
      bell(d, 73.4, 0, 2.8, 0.55);
      bell(d, 146.8, 0.01, 2.2, 0.34);
      bell(d, 220, 0.3, 1.4, 0.12);
      bell(d, 146.8, 0.62, 1.4, 0.12);
    },
    jump: (d) => {
      d.tone('sine', 118, 210, 0, 0.13, 0.36);
      d.air('hiss', 'bandpass', [260, 1000, 420], 0.02, 0.24, 0.45, 1.2, 0.4);
    },
    dash: (d) => {
      knock(d, 0, 0.4, 130);
      knock(d, 0.12, 0.34, 118);
      d.air('hiss', 'bandpass', [240, 1100, 380], 0, 0.27, 0.55, 1.2, 0.4);
    },
    backdash: (d) => {
      d.air('hiss', 'bandpass', [900, 300], 0, 0.22, 0.45, 1.2, 0.3);
      knock(d, 0.22, 0.42, 122);
    },
    fall: (d) => {
      d.tone('sine', 108, 28, 0, 0.38, 1);
      d.air('hiss', 'lowpass', [1500, 110], 0, 0.26, 0.75, 0.9, 0.01);
      d.tone('sine', 96, 38, 0.19, 0.18, 0.45);
      d.air('stone', 'bandpass', [1300, 700], 0.02, 0.3, 0.4, 0.7, 0.04);
    },
    land: (d) => {
      d.tone('sine', 104, 42, 0, 0.15, 0.5);
      d.air('hiss', 'lowpass', [900, 200], 0, 0.11, 0.4, 0.9, 0.03);
    },
    shot: (d) => {
      bell(d, 98, 0, 0.9, 0.3);
      d.tone('sine', 82, 66, 0, 0.8, 0.5, 0.05);
      d.air('stone', 'bandpass', [900, 500], 0.02, 0.7, 0.55, 0.7, 0.1);
    },
    shatter: (d) => {
      bell(d, 330, 0, 0.35, 0.16);
      d.air('hiss', 'bandpass', [1500, 500], 0, 0.14, 0.4, 1, 0.02);
    },
    /** a knock is left in the floor; somebody steps on it; a blow comes back */
    laid: (d) => {
      bell(d, 294, 0.05, 0.9, 0.13);
    },
    rung: (d) => {
      bell(d, 294, 0, 1.4, 0.4);
      bell(d, 441, 0.04, 1, 0.2);
      d.tone('sine', 140, 38, 0, 0.36, 0.9);
      gulp(d, 0, 0.8, true);
    },
    echo: (d) => {
      d.tone('sine', 98, 196, 0, 0.4, 0.3, 0.38);
      d.tone('triangle', 147, 294, 0, 0.4, 0.09, 0.38);
      knock(d, 0.415, 0.5, 160);
    },
    throw: (d) => {
      d.air('hiss', 'lowpass', [900, 400], 0, 0.12, 0.8, 1, 0.05);
      d.tone('sine', 150, 90, 0, 0.14, 0.6);
      d.cry([1.5, 1.7, 1.3], 0.04, 0.24, 0.4);
    },
    spin: (d) => {
      d.air('hiss', 'bandpass', [220, 900, 300], 0, 0.26, 0.9, 1.2, 0.5);
      d.cry([1.2, 1.4, 1.2], 0.02, 0.12, 0.25);
    },
    listen: (d) => {
      d.air('hiss', 'bandpass', [260, 700], 0, 0.36, 0.35, 2.4, 0.8);
    },
    knock: (d) => {
      knock(d, 0, 1.3, 170);
      d.tone('sine', 72, 40, 0, 0.5, 0.9);
      bell(d, 87.3, 0.02, 1, 0.24);
      // from the other side
      knock(d, 0.13, 0.28, 240);
    },
    part: (d) => {
      gulp(d, 0, 1.2, true);
      d.tone('sine', 55, 220, 0, 0.62, 0.5, 0.55);
      [220, 277.2, 329.6, 440].forEach((f, i) => d.tone('triangle', f * 0.5, f, i * 0.05, 0.7, 0.1, 0.5));
      beads(d, 0.05, 12, 0.12);
    },
    lake: (d) => {
      gulp(d, 0, 1.4);
      bell(d, 110, 0.02, 1.6, 0.4);
      beads(d, 0.15, 9, 0.12);
    },
    loose: (d) => {
      d.tone('sine', 880, 90, 0, 0.32, 0.34, 0.02);
      d.air('hiss', 'bandpass', [1600, 300], 0, 0.32, 0.8, 1.2, 0.6);
    },
    slam: slam(0.7),
    crash: (d) => {
      crash(d);
      bell(d, 65.4, 0, 3, 0.6);
      bell(d, 130.8, 0.02, 2.4, 0.3);
    },
  },
};
