import { crash, slam, type Desk } from '../../audio/foley';
import type { Voice } from '../../audio/voice';

/** A long staff: slow, woody, with leaves at the end of it. */
const staff = (d: Desk, h: number, [a, b, c]: [number, number, number], vol: number) => {
  d.air('hiss', 'bandpass', [a, b, c], 0, h + 0.16, vol, 1.3, h / (h + 0.16));
  rustle(d, h * 0.5, 0.3, vol * 0.34);
};
const rustle = (d: Desk, at: number, dur: number, vol: number) => {
  d.air('hiss', 'highpass', [3200, 5200, 2800], at, dur, vol, 0.7, 0.4);
  d.air('stone', 'highpass', [4200, 5600], at, dur, vol * 0.6, 0.8, 0.3);
};
/** Old wood under a great load. */
const groan = (d: Desk, at: number, dur: number, vol: number) => {
  for (let i = 0; i < 9; i++) {
    const t = at + (i / 9) * dur;
    d.tone('sawtooth', 74 + i * 7 + (i % 3) * 9, 82 + i * 9, t, dur / 8, vol * 0.16, 0.01);
    d.air('stone', 'bandpass', [520 + i * 90, 760 + i * 90], t, 0.05, vol * 0.4, 2, 0.05);
  }
};
/** The floor opens and something grows. */
const grow = (d: Desk, at: number, k: number) => {
  d.tone('sine', 46, 74, at, 0.4, 0.8 * k, 0.05);
  d.air('stone', 'bandpass', [420, 1300, 700], at, 0.42, 1.1 * k, 0.8, 0.2);
  groan(d, at, 0.36, k);
  rustle(d, at + 0.12, 0.45, 0.4 * k);
};
/** The bear. It does not need to be loud; it is very near. */
const bear = (d: Desk, at: number, dur: number, vol: number) => {
  d.cry([0.7, 1.05, 0.6], at, dur, vol);
  d.tone('sawtooth', 62, 44, at, dur, vol * 0.42, 0.06);
  d.tone('sawtooth', 93, 60, at + 0.02, dur * 0.9, vol * 0.24, 0.06);
  d.air('hiss', 'bandpass', [360, 820, 240], at, dur, vol * 0.7, 0.8, 0.25);
};
const paw = (d: Desk, at: number, k: number) => {
  d.air('hiss', 'bandpass', [240, 1100, 300], at, 0.2, 1 * k, 1, 0.6);
  for (let i = 0; i < 4; i++) d.air('hiss', 'highpass', [3600 + i * 500, 2200], at + 0.1 + i * 0.012, 0.09, 0.4 * k, 1.4, 0.1);
};
/** Reed pipe and a hollow log: his sign. */
const pipe = (d: Desk, f: number, at: number, dur: number, vol: number) => {
  d.tone('triangle', f * 0.985, f, at, dur, vol, 0.04);
  d.tone('sine', f * 3, f * 3.01, at, dur * 0.6, vol * 0.2, 0.04);
  d.air('hiss', 'bandpass', [f * 2, f * 2.1], at, dur * 0.8, vol * 0.3, 6, 0.2);
};

const voice: Partial<Voice> = {
  throat: { kind: 'growl', pitch: 64, length: 1.2, breath: 0.62 },
  root: 45,
  swings: {
    light: (d, h) => {
      d.air('hiss', 'bandpass', [340, 1200, 620], 0, h + 0.1, 0.68, 1.4, 0.7);
      rustle(d, h * 0.4, 0.14, 0.12);
    },
    airLight: (d, h) => staff(d, h, [340, 1040, 480], 0.62),
    airHeavy: (d, h) => {
      staff(d, h, [160, 860, 260], 1.05);
      d.cry([0.8, 1.4, 0.9], h * 0.35, 0.3, 0.42);
    },
    dive: (d, h) => {
      d.cry([1, 1.5, 0.8], h * 0.3, 0.46, 0.5);
      d.air('hiss', 'bandpass', [1100, 220], h, 0.5, 0.9, 1.1, 0.4);
      rustle(d, h, 0.4, 0.4);
    },
    // Nobody expects him to run.
    rush: (d, h) => {
      for (let i = 0; i < 4; i++) d.tone('sine', 98 + i * 6, 40, h * 0.3 + i * 0.09, 0.12, 0.4 + i * 0.12);
      rustle(d, h * 0.3, h * 0.7 + 0.2, 0.5);
      bear(d, h * 0.3, 0.5, 0.5);
    },
    lunge: (d, h) => {
      for (let i = 0; i < 3; i++) d.tone('sine', 102, 44, i * 0.09, 0.1, 0.42);
      staff(d, h, [150, 880, 280], 1.05);
      d.cry([0.9, 1.4, 0.9], h * 0.3, 0.3, 0.44);
    },
    elbow: (d, h) => {
      d.air('hiss', 'bandpass', [280, 960, 380], 0, h + 0.08, 0.8, 1.2, 0.7);
      d.tone('triangle', 240, 170, h, 0.09, 0.3);
    },
    hook: (d, h) => {
      staff(d, h, [820, 420, 1300], 0.82);
      d.tone('triangle', 380, 300, h, 0.08, 0.24);
      d.cry([1.1, 0.9, 1], h * 0.6, 0.2, 0.32);
    },
    stamp: (d, h) => {
      d.air('hiss', 'bandpass', [220, 620, 240], 0, h + 0.06, 0.55, 1.3, 0.7);
      d.tone('sine', 106, 34, h, 0.28, 0.95);
      groan(d, h, 0.16, 0.4);
    },
    whirl: (d, h) => {
      for (const [t, v] of [
        [0, 0.7],
        [h * 0.5, 1],
        [h + 0.06, 0.6],
      ])
        d.air('hiss', 'bandpass', [150, 780, 240], t, 0.24, v, 1.1, 0.5);
      rustle(d, 0, h + 0.3, 0.4);
      d.cry([0.8, 1.4, 1], h * 0.4, 0.4, 0.5);
    },
    throw: (d, h) => {
      d.air('hiss', 'bandpass', [320, 780, 480], 0, h + 0.08, 0.55, 1.3, 0.7);
      d.tone('triangle', 280, 230, h, 0.08, 0.2);
    },
    light2: (d, h) => {
      staff(d, h, [360, 1100, 520], 0.72);
      d.cry([1, 1.2, 0.9], h * 0.5, 0.12, 0.2);
    },
    low: (d, h) => staff(d, h, [380, 860, 360], 0.7),
    heavy: (d, h) => {
      staff(d, h, [120, 760, 240], 1.25);
      d.cry([0.8, 1.4, 0.8], h * 0.35, 0.36, 0.5);
    },
    lift: (d, h) => {
      staff(d, h, [180, 1200, 760], 1.1);
      d.cry([0.8, 1.6, 1.2], h * 0.35, 0.3, 0.44);
    },
    sweep: (d, h) => {
      staff(d, h, [140, 660, 220], 1.05);
      rustle(d, h * 0.6, 0.4, 0.5);
      d.cry([0.8, 1.2, 0.8], h * 0.4, 0.26, 0.3);
    },
    rise: (d, h) => {
      staff(d, h, [190, 1300, 820], 1.05);
      d.cry([0.8, 1.7, 1.3], h * 0.4, 0.4, 0.55);
    },
    shot: (d, h) => {
      d.air('hiss', 'bandpass', [300, 760, 260], 0, h, 0.6, 1.2, 0.7);
      d.tone('triangle', 210, 120, h - 0.02, 0.16, 0.8);
      d.tone('sine', 88, 36, h - 0.02, 0.3, 0.9);
      d.cry([0.8, 1, 0.8], h * 0.6, 0.22, 0.32);
    },
    trick: (d, h) => {
      d.cry([0.7, 0.9, 1.1], 0, h * 0.9, 0.34);
      pipe(d, 146.8, h * 0.3, 0.5, 0.16);
      groan(d, h * 0.4, h * 0.6, 0.5);
    },
    crown: (d, h) => {
      staff(d, h, [100, 560, 150], 1.35);
      groan(d, 0, h, 0.4);
      d.cry([0.7, 1.5, 0.8], h * 0.5, 0.4, 0.56);
    },
    super: (d, h) => {
      d.cry([0.8, 0.7, 0.5], 0, h, 0.4);
      rustle(d, h * 0.3, 0.6, 0.8);
      bear(d, h * 0.75, 0.75, 1);
    },
    comet: (d, h) => {
      rustle(d, h * 0.4, 0.5, 0.8);
      bear(d, h * 0.7, 0.6, 0.9);
      d.air('hiss', 'bandpass', [1300, 200], h, 0.5, 1, 1, 0.5);
    },
    crater: (d) => bear(d, 0.16, 0.5, 0.5),
  },
  sounds: {
    // laughing with his mouth shut
    chuckle: (d) => {
      for (let i = 0; i < 4; i++) d.cry([0.9, 1.1 - i * 0.05, 0.8], i * 0.13, 0.09, 0.2 - i * 0.03);
    },
    snort: (d) => {
      d.air('hiss', 'bandpass', [500, 1100, 400], 0, 0.24, 0.4, 1.2, 0.2);
      d.cry([0.7, 0.9, 0.6], 0.02, 0.18, 0.2);
    },
    pluck: (d) => {
      d.tone('triangle', 520, 700, 0, 0.07, 0.24, 0.002);
      rustle(d, 0, 0.16, 0.2);
    },
    scratch: (d) => {
      d.air('hiss', 'bandpass', [1500, 2600], 0, 0.16, 0.18, 1.2, 0.5);
      d.air('hiss', 'bandpass', [2500, 1400], 0.17, 0.14, 0.14, 1.2, 0.5);
    },
    rise: (d) => grow(d, 0, 0.8),
    dive: (d) => {
      d.tone('sine', 96, 26, 0, 0.5, 1.1);
      d.air('stone', 'bandpass', [1200, 500], 0.02, 0.7, 1, 0.7, 0.04);
      rustle(d, 0.04, 0.5, 0.5);
    },
    // under the floor, and getting nearer
    shot: (d) => {
      d.tone('sine', 54, 40, 0, 1.1, 0.7, 0.06);
      d.air('stone', 'lowpass', [620, 380], 0, 1.2, 1.1, 0.8, 0.1);
      groan(d, 0.05, 0.9, 0.5);
    },
    shatter: (d) => {
      d.air('stone', 'bandpass', [1100, 500], 0, 0.32, 0.9, 0.8, 0.03);
      d.tone('sine', 130, 40, 0, 0.26, 0.6);
      rustle(d, 0, 0.3, 0.6);
    },
    mark: (d) => grow(d, 0.06, 0.55),
    // what was yours
    steal: (d) => {
      [659, 554, 440, 330].forEach((f, i) => d.tone('sine', f, f * 0.98, i * 0.045, 0.2, 0.2, 0.004));
      d.air('hiss', 'bandpass', [2600, 700], 0, 0.24, 0.24, 2, 0.4);
    },
    ascend: (d) => {
      grow(d, 0, 1);
      grow(d, 0.5, 1.1);
      d.tone('sine', 36, 140, 0.1, 0.92, 0.5, 0.8);
      [73.4, 110, 146.8, 220, 293.7].forEach((f, i) => pipe(d, f, 1.05 + i * 0.07, 2 - i * 0.2, 0.3 - i * 0.03));
      bear(d, 1.05, 0.9, 0.9);
    },
    crater: (d) => {
      slam(1)(d);
      d.tone('sine', 70, 20, 0, 0.9, 1.2);
      rustle(d, 0.05, 0.8, 0.8);
    },
    heave: (d) => {
      d.tone('triangle', 260, 200, 0, 0.1, 0.4);
      d.cry([0.8, 1.2, 1], 0, 0.34, 0.5);
    },
    call: (d) => d.air('hiss', 'bandpass', [240, 800, 300], 0, 0.3, 0.7, 1.2, 0.5),
    step: (d) => {
      d.tone('triangle', 200, 120, 0.2, 0.16, 0.7);
      d.tone('sine', 84, 34, 0.2, 0.34, 0.9);
    },
    grow: (d) => {
      grow(d, 0, 1.3);
      groan(d, 0.3, 0.6, 1);
    },
    turn: (d) => {
      rustle(d, 0, 0.8, 0.9);
      bear(d, 0.12, 0.9, 0.8);
      pipe(d, 73.4, 0, 1.4, 0.24);
    },
    part: (d) => {
      groan(d, 0, 0.14, 1.2);
      paw(d, 0.02, 1.2);
      bear(d, 0, 0.5, 1);
    },
    slam: (d) => {
      slam(0.9)(d);
      rustle(d, 0.03, 0.5, 0.6);
    },
    crash: (d) => {
      crash(d);
      bear(d, 0.05, 1.1, 0.9);
      pipe(d, 73.4, 0.1, 2.4, 0.3);
    },
  },
  dips: { grow: [0.55, 0.7], turn: [0.4, 1], part: [0.7, 0.5] },
};
export default voice;
