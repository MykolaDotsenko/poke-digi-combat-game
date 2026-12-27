import { crash, slam, type Desk } from '../../audio/foley';
import { fuss } from '../../audio/fuss';
import type { Voice } from '../../audio/voice';

const swish = (d: Desk, h: number, f: [number, number, number], vol: number) =>
  d.air('hiss', 'bandpass', f, 0, h + 0.14, vol, 1.1, h / (h + 0.14));
/** Somebody large lets his breath go. */
const grunt = (d: Desk, at: number, dur: number, vol: number) => {
  for (let i = 0; i < dur / 0.038; i++)
    d.tone('sawtooth', 56 + (i % 3) * 4, 46, at + i * 0.038, 0.034, vol * (0.45 + 0.55 * Math.sin((i * 0.038 * Math.PI) / dur)), 0.007);
  d.air('hiss', 'lowpass', [360, 220], at, dur, vol * 0.8, 1, 0.25);
};
const thump = (d: Desk, at: number, vol: number) => {
  d.tone('sine', 104, 34, at, 0.26, vol, 0.002);
  d.air('hiss', 'lowpass', [620, 160], at, 0.14, vol * 0.6, 0.9, 0.03);
};
/** Bees: a chord that cannot stand still. */
export const bees = (d: Desk, at: number, dur: number, vol: number, f = 210) => {
  for (let i = 0; i < 5; i++) {
    d.tone('sawtooth', f + i * 6, f * 1.08 + i * 5, at + i * 0.012, dur * 0.55, vol * 0.15, dur * 0.2);
    d.tone('sawtooth', f * 1.08 + i * 5, f * 0.96 + i * 6, at + dur * 0.45 + i * 0.012, dur * 0.5, vol * 0.14, dur * 0.1);
  }
  d.air('hiss', 'bandpass', [f * 2, f * 2.6, f * 2.1], at, dur, vol * 0.5, 5, 0.4);
};
const drip = (d: Desk, at: number, vol: number) => {
  d.tone('sine', 300, 130, at, 0.1, vol, 0.004);
  d.air('hiss', 'bandpass', [700, 300], at, 0.12, vol * 0.6, 1.6, 0.2);
};
/** A small bell of wax: one cell is full. */
const cell = (d: Desk, at: number, f: number, vol: number) => {
  d.tone('sine', f, f * 0.998, at, 0.5, vol, 0.004);
  d.tone('sine', f * 2.01, f * 2, at, 0.22, vol * 0.3, 0.004);
};

export const bear: Voice = {
  throat: { kind: 'growl', pitch: 64, length: 1.32, breath: 0.5 },
  root: 43,
  loud: 1.1,
  plain: 'fist',
  gain: [1.24, 1.3],
  guarded(d, k) {
    d.tone('sine', 132, 62, 0, 0.2, 0.6 * k);
    d.air('hiss', 'lowpass', [800, 220], 0, 0.12, 0.5 * k, 1, 0.02);
    if (k > 0.7) grunt(d, 0.02, 0.2, 0.14 * k);
  },
  pain(d, k) {
    d.cry([1.2, 1 + k * 0.2, 0.7], 0.02, 0.2 + k * 0.2, 0.26 + k * 0.28);
  },
  dips: { rouse: [0.5, 0.5], toss: [0.6, 0.5] },
  swings: {
    light: (d, h) => swish(d, h, [420, 1500, 620], 0.7),
    light2: (d, h) => {
      swish(d, h, [360, 1300, 520], 0.8);
      grunt(d, h * 0.4, 0.1, 0.12);
    },
    low: (d, h) => swish(d, h, [460, 1100, 420], 0.65),
    heavy: (d, h) => {
      swish(d, h, [160, 1050, 300], 1.25);
      d.cry([0.8, 1.2, 0.8], h * 0.35, 0.3, 0.55);
    },
    sweep: (d, h) => {
      swish(d, h, [140, 800, 320], 1.1);
      d.air('stone', 'bandpass', [1100, 600], h, 0.2, 0.5, 1, 0.05);
    },
    lift: (d, h) => {
      grunt(d, 0, h, 0.16);
      swish(d, h, [180, 1300, 800], 1.1);
      d.cry([0.8, 1.4, 1.1], h * 0.6, 0.26, 0.5);
    },
    cuff: (d, h) => swish(d, h, [300, 1500, 500], 0.95),
    bump: (d, h) => {
      swish(d, h, [140, 620, 260], 1);
      d.cry([0.9, 1.1, 0.8], h * 0.5, 0.18, 0.4);
    },
    stamp: (d, h) => {
      thump(d, h, 0.9);
    },
    clap: (d, h) => {
      swish(d, h, [260, 1700, 500], 1.2);
      d.air('hiss', 'bandpass', [1500, 600], h, 0.08, 0.9, 0.9, 0.02);
      d.cry([0.8, 1.3, 0.9], h * 0.5, 0.28, 0.5);
    },
    airLight: (d, h) => swish(d, h, [420, 1400, 600], 0.65),
    airHeavy: (d, h) => {
      swish(d, h, [180, 1000, 340], 1.1);
      d.cry([0.9, 1.2, 0.8], h * 0.35, 0.24, 0.45);
    },
    shot: (d, h) => {
      d.tone('triangle', 330, 210, h * 0.45, 0.07, 0.4, 0.001);
      d.air('hiss', 'bandpass', [380, 1200, 500], h * 0.5, h * 0.6, 0.7, 1.2, 0.5);
      bees(d, h * 0.6, 0.5, 0.5);
    },
    rush: (d, h) => {
      grunt(d, 0, h, 0.22);
      for (let i = 0; i < 3; i++) thump(d, h + i * 0.09, 0.5);
      d.cry([0.8, 1.3, 1], h * 0.8, 0.36, 0.6);
    },
    rise: (d, h) => {
      swish(d, h, [160, 1100, 600], 1.1);
      d.cry([0.7, 1.4, 1], h * 0.6, 0.6, 0.66);
    },
    dive: (d, h) => {
      d.cry([1.2, 1.4, 0.8], h * 0.3, 0.4, 0.5);
      d.air('hiss', 'bandpass', [900, 260], h, 0.44, 0.7, 1, 0.4);
    },
    comet: (d, h) => {
      bees(d, 0, h + 0.4, 0.5, 180);
      d.cry([0.9, 1.6, 1], h * 0.5, 0.5, 0.6);
    },
    // the ground gives back what it has got
    crater: (d, h) => {
      thump(d, h, 1.1);
      d.tone('sine', 74, 26, h + 0.04, 0.6, 0.7);
      bees(d, h + 0.08, 0.7, 0.4, 240);
    },
    crown: (d, h) => {
      grunt(d, 0, h * 0.6, 0.16);
      d.air('hiss', 'bandpass', [1100, 180], h * 0.7, h * 0.3 + 0.16, 1.3, 0.9, 0.5);
      d.cry([0.8, 1.3, 0.8], h * 0.5, 0.32, 0.55);
    },
    // a big breath in
    trick: (d, h) => {
      d.air('hiss', 'bandpass', [300, 800, 380], 0, h + 0.3, 0.34, 1.2, 0.5);
      thump(d, h, 0.6);
    },
    wake: (d, h) => {
      d.cry([0.6, 1.4, 0.9], h * 0.3, 0.8, 0.85);
      swish(d, h, [140, 1200, 400], 1.3);
    },
    lunge: (d, h) => {
      for (let i = 0; i < 3; i++) thump(d, i * h * 0.36, 0.6);
      grunt(d, 0, h, 0.2);
      d.cry([0.9, 1.3, 0.9], h * 0.7, 0.26, 0.5);
    },
    super: (d, h) => {
      d.cry([0.6, 1.5, 1.1], 0, h, 0.7);
      d.tone('sine', 41, 62, 0, h, 0.5, h * 0.6);
    },
    throw: (d, h) => swish(d, h, [260, 800, 420], 0.65),
  },
  blows: {
    rush: 'body',
    dive: 'body',
    throw: 'body',
    bump: 'body',
    stamp: 'kick',
    heavy: 'claw',
    sweep: 'claw',
    cuff: 'claw',
    wake: 'claw',
    crater: 'body',
  },
  sounds: {
    ...fuss.bear,
    /** something has knocked, and nobody is getting up. One more cell is full. */
    doze: (d) => {
      thump(d, 0, 0.7);
      drip(d, 0.03, 0.3);
      cell(d, 0.05, 392, 0.2);
      cell(d, 0.12, 494, 0.14);
    },
    rouse: (d) => {
      d.tone('sine', 49, 98, 0, 0.4, 0.7, 0.1);
      cell(d, 0, 588, 0.2);
      grunt(d, 0, 0.4, 0.4);
    },
    shot: (d) => bees(d, 0, 0.8, 0.6),
    bolt: (d) => bees(d, 0, 0.35, 0.5, 240),
    sun: (d) => bees(d, 0, 1, 0.7, 180),
    shatter: (d) => {
      bees(d, 0, 0.25, 0.4, 260);
      drip(d, 0, 0.3);
    },
    rise: (d) => {
      thump(d, 0, 0.8);
    },
    dive: (d) => {
      d.tone('sine', 104, 24, 0, 0.7, 1.3);
      d.air('hiss', 'lowpass', [900, 140], 0, 0.4, 0.9, 0.8, 0.02);
      d.air('stone', 'bandpass', [1000, 380], 0.02, 0.5, 0.7, 0.7, 0.04);
    },
    ascend: (d) => {
      // cell after cell fills up, and at the top it is the first of March
      [196, 246.9, 293.7, 392, 493.9, 587.3, 784, 987.8].forEach((f, i) => cell(d, 0.04 + i * 0.12, f, 0.18 + i * 0.012));
      bees(d, 0, 1.1, 0.4, 196);
      d.tone('sine', 49, 98, 0.1, 0.92, 0.6, 0.8);
      d.tone('sine', 104, 24, 1.03, 1, 1.2);
      d.cry([0.8, 1.5, 1], 1.05, 0.9, 0.8);
    },
    crater: (d) => {
      d.tone('sine', 98, 20, 0, 1.1, 1.4);
      d.air('stone', 'bandpass', [1200, 420], 0.02, 1, 1.1, 0.6, 0.04);
    },
    jump: (d) => {
      d.tone('sine', 88, 150, 0, 0.14, 0.4);
      d.air('hiss', 'bandpass', [220, 800, 320], 0.02, 0.24, 0.45, 1.1, 0.4);
    },
    dash: (d) => {
      for (let i = 0; i < 3; i++) thump(d, i * 0.085, 0.45);
      d.air('hiss', 'bandpass', [180, 900, 300], 0, 0.3, 0.5, 1.1, 0.4);
    },
    backdash: (d) => {
      d.air('hiss', 'bandpass', [700, 240], 0, 0.24, 0.45, 1.1, 0.3);
      thump(d, 0.2, 0.5);
    },
    fall: (d) => {
      d.tone('sine', 88, 24, 0, 0.44, 1.15);
      d.air('hiss', 'lowpass', [1100, 100], 0, 0.3, 0.8, 0.9, 0.01);
      d.tone('sine', 80, 36, 0.2, 0.18, 0.5);
    },
    land: (d) => thump(d, 0, 0.7),
    throw: (d) => {
      thump(d, 0, 0.6);
      grunt(d, 0.05, 0.3, 0.26);
    },
    squeeze: (d) => {
      d.air('hiss', 'lowpass', [500, 900, 260], 0, 0.18, 0.6, 1, 0.5);
      for (let i = 0; i < 3; i++) d.tone('triangle', 150 - i * 12, 110 - i * 12, 0.02 + i * 0.035, 0.03, 0.24, 0.001);
      grunt(d, 0, 0.14, 0.2);
    },
    topple: (d) => {
      d.air('hiss', 'bandpass', [180, 900, 260], 0, 0.3, 0.8, 1, 0.5);
      d.cry([0.9, 1.1, 0.7], 0.02, 0.24, 0.45);
    },
    hug: (d) => {
      thump(d, 0, 0.9);
      grunt(d, 0.04, 0.3, 0.3);
    },
    toss: (d) => {
      d.cry([0.7, 1.6, 1.3], 0, 0.5, 0.8);
      d.air('hiss', 'bandpass', [180, 1600, 900], 0, 0.55, 1, 1, 0.3);
    },
    swarm: (d) => {
      d.tone('triangle', 330, 210, 0, 0.07, 0.4, 0.001);
      bees(d, 0.05, 1.3, 0.8, 200);
    },
    ready: (d) => grunt(d, 0, 0.5, 0.3),
    slam: slam(0.9),
    crash: (d) => {
      crash(d);
      [196, 246.9, 293.7, 392, 493.9, 587.3].forEach((f, i) => cell(d, 0.4 + i * 0.09, f, 0.16));
      bees(d, 0.5, 1.4, 0.24, 196);
    },
  },
};
