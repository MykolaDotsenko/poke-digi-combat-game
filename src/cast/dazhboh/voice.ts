import { crash, crack, ring, slam, type Desk } from '../../audio/foley';
import type { Voice } from '../../audio/voice';

/** A thin, quick shaft: more whistle than wind. */
const spear = (d: Desk, h: number, [a, b, c]: [number, number, number], vol: number) => {
  d.air('hiss', 'bandpass', [a, b, c], 0, h + 0.12, vol, 2, h / (h + 0.12));
  d.tone('sine', b * 0.9, b * 1.3, h * 0.6, 0.12, vol * 0.06, 0.03);
};
/** The rim of a golden shield: a bell that was meant for a bigger house. */
const gong = (d: Desk, f: number, at: number, dur: number, vol: number) => {
  d.tone('sine', f, f * 0.995, at, dur, vol, 0.003);
  d.tone('sine', f * 1.51, f * 1.505, at, dur * 0.8, vol * 0.6, 0.004);
  d.tone('sine', f * 2.24, f * 2.23, at, dur * 0.55, vol * 0.42, 0.003);
  d.tone('triangle', f * 3.7, f * 3.68, at, dur * 0.25, vol * 0.2, 0.002);
  d.air('hiss', 'highpass', [5200, 3400], at, 0.05, vol * 0.7, 0.8, 0.05);
};
/** Light has no sound; this is what it would be. */
const shine = (d: Desk, at: number, dur: number, vol: number, f = 880) => {
  [1, 1.5, 2, 2.52].forEach((k, i) => d.tone('sine', f * k, f * k * 1.01, at + i * 0.035, dur - i * 0.05, vol * (0.4 - i * 0.07), 0.05));
  d.air('hiss', 'highpass', [6200, 9000, 7000], at, dur, vol * 0.3, 0.9, 0.5);
};
const hoof = (d: Desk, at: number, k: number) => {
  d.tone('triangle', 210, 90, at, 0.07, 0.5 * k, 0.002);
  d.tone('sine', 92, 40, at, 0.13, 0.85 * k, 0.002);
  d.air('stone', 'bandpass', [1500, 700], at, 0.09, 0.6 * k, 1, 0.05);
};
/** Four beats and a breath. */
const gallop = (d: Desk, at: number, dur: number, k: number, stride = 0.4) => {
  for (let t = 0; t < dur; t += stride)
    for (const [u, v] of [
      [0, 0.8],
      [0.2, 0.7],
      [0.45, 0.9],
      [0.62, 1],
    ])
      if (t + u * stride < dur) hoof(d, at + t + u * stride, k * v);
};
const neigh = (d: Desk, at: number, dur: number, vol: number) => {
  for (let i = 0; i < 9; i++) {
    const u = i / 9,
      f = 1180 - 640 * u + 90 * (i % 2);
    d.tone('sawtooth', f, f * 0.9, at + u * dur, dur / 7, vol * 0.13 * (1 - u * 0.5), 0.012);
    d.tone('triangle', f * 0.5, f * 0.46, at + u * dur, dur / 7, vol * 0.2 * (1 - u * 0.5), 0.012);
  }
  d.air('hiss', 'bandpass', [1500, 2600, 900], at, dur, vol * 0.4, 1.4, 0.25);
  d.cry([1.9, 1.7, 1], at, dur, vol * 0.4);
};
const snort = (d: Desk, at: number, vol: number) => d.air('hiss', 'bandpass', [900, 420, 260], at, 0.3, vol, 0.9, 0.08);

const voice: Partial<Voice> = {
  throat: { kind: 'growl', pitch: 122, length: 0.94, breath: 0.42 },
  root: 53,
  swings: {
    light: (d, h) => {
      d.air('hiss', 'bandpass', [420, 1500, 760], 0, h + 0.07, 0.62, 1.4, 0.7);
      d.tone('sine', 640, 600, h, 0.12, 0.09, 0.003);
    },
    light2: (d, h) => {
      spear(d, h, [700, 2200, 1100], 0.62);
      d.cry([1, 1.25, 1], h * 0.5, 0.1, 0.2);
    },
    low: (d, h) => spear(d, h, [620, 1700, 800], 0.6),
    airLight: (d, h) => spear(d, h, [660, 2000, 900], 0.56),
    airHeavy: (d, h) => {
      spear(d, h, [300, 1700, 560], 0.95);
      d.cry([1, 1.5, 1], h * 0.35, 0.24, 0.42);
    },
    heavy: (d, h) => {
      spear(d, h, [260, 1900, 480], 1.1);
      d.cry([0.9, 1.5, 1], h * 0.45, 0.28, 0.48);
    },
    lift: (d, h) => {
      d.air('hiss', 'bandpass', [220, 1500, 1000], 0, h + 0.14, 1, 1.2, 0.6);
      gong(d, 392, h, 0.35, 0.14);
      d.cry([0.9, 1.7, 1.3], h * 0.35, 0.26, 0.42);
    },
    sweep: (d, h) => {
      spear(d, h, [240, 1300, 380], 0.95);
      d.cry([0.9, 1.2, 0.9], h * 0.4, 0.22, 0.3);
    },
    rise: (d, h) => {
      spear(d, h, [320, 2300, 1500], 1);
      shine(d, h, 0.5, 0.3, 660);
      d.cry([0.9, 1.9, 1.5], h * 0.4, 0.36, 0.52);
    },
    dive: (d, h) => {
      d.cry([1.1, 1.7, 1], h * 0.3, 0.36, 0.48);
      d.air('hiss', 'bandpass', [2200, 420], h, 0.45, 0.9, 1.3, 0.4);
    },
    crown: (d, h) => {
      spear(d, h, [200, 1200, 260], 1.2);
      d.cry([0.8, 1.6, 0.9], h * 0.5, 0.34, 0.54);
    },
    rush: (d, h) => {
      for (let i = 0; i < 5; i++) d.tone('sine', 150, 60, h * 0.4 + i * 0.055, 0.06, 0.3);
      d.air('hiss', 'bandpass', [300, 1300, 600], h * 0.4, 0.4, 0.9, 1, 0.5);
      gong(d, 330, h * 0.5, 0.5, 0.12);
      d.cry([1, 1.4, 1], h * 0.6, 0.26, 0.44);
    },
    lunge: (d, h) => {
      for (let i = 0; i < 3; i++) d.tone('sine', 150, 60, i * 0.07, 0.07, 0.34);
      spear(d, h, [300, 1900, 520], 1);
      d.cry([1, 1.5, 1], h * 0.3, 0.26, 0.44);
    },
    elbow: (d, h) => {
      d.air('hiss', 'bandpass', [320, 1200, 460], 0, h + 0.07, 0.78, 1.2, 0.7);
      gong(d, 440, h, 0.26, 0.16);
    },
    hook: (d, h) => {
      spear(d, h, [1300, 700, 2000], 0.8);
      d.cry([1.2, 1, 1.1], h * 0.6, 0.16, 0.3);
    },
    stamp: (d, h) => {
      d.air('hiss', 'bandpass', [300, 860, 320], 0, h + 0.05, 0.5, 1.3, 0.7);
      hoof(d, h, 1);
    },
    whirl: (d, h) => {
      for (const [t, v] of [
        [0, 0.6],
        [h * 0.5, 0.9],
        [h + 0.05, 0.6],
      ])
        d.air('hiss', 'bandpass', [260, 1500, 420], t, 0.2, v, 1.4, 0.5);
      d.cry([0.9, 1.5, 1.1], h * 0.4, 0.34, 0.5);
    },
    throw: (d, h) => {
      d.air('hiss', 'bandpass', [420, 1000, 620], 0, h + 0.07, 0.5, 1.3, 0.7);
      gong(d, 392, h, 0.2, 0.1);
    },
    shot: (d, h) => {
      shine(d, 0, h + 0.05, 0.26, 740);
      d.air('hiss', 'bandpass', [420, 1300, 800], h * 0.5, h * 0.6, 0.6, 1.4, 0.7);
      d.cry([1, 1.3, 1.1], h * 0.6, 0.16, 0.32);
    },
    trick: (d, h) => {
      shine(d, 0, h, 0.3, 660);
      d.cry([1, 1.2, 1.5], h * 0.4, 0.3, 0.36);
    },
    super: (d, h) => {
      shine(d, 0, h, 0.5, 440);
      neigh(d, h * 0.4, 0.75, 1);
      gallop(d, h + 0.02, 1.25, 1, 0.4);
      d.air('fire', 'bandpass', [500, 1500, 500], h, 1.4, 0.9, 0.8, 0.3);
    },
    comet: (d, h) => {
      shine(d, 0, h + 0.3, 0.6, 880);
      d.cry([1, 1.8, 1], h * 0.5, 0.5, 0.6);
      d.air('hiss', 'bandpass', [2600, 380], h, 0.5, 1, 1.1, 0.5);
    },
    crater: (d) => {
      slam(1)(d);
      gong(d, 196, 0, 1.2, 0.3);
      shine(d, 0.03, 0.9, 0.4, 880);
    },
  },
  // Whatever hits him hits gold.
  guarded: (d, k) => {
    gong(d, 392, 0, 0.42 * k + 0.1, 0.3 * k);
    d.tone('sine', 140, 60, 0, 0.14, 0.5 * k);
  },
  sounds: {
    laugh: (d) => {
      for (let i = 0; i < 4; i++) d.cry([1.2, 1.4 - i * 0.05, 1], i * 0.11, 0.08, 0.24 - i * 0.03);
    },
    // Good day to everybody, and to you too
    hail: (d) => {
      d.cry([1.1, 1.5, 1.2], 0, 0.22, 0.3);
      d.cry([1.2, 1.7, 1], 0.26, 0.34, 0.32);
    },
    glint: (d) => shine(d, 0, 0.35, 0.22, 1320),
    knock: (d) => gong(d, 523, 0, 0.5, 0.16),
    twirl: (d) => {
      for (let i = 0; i < 4; i++) d.air('hiss', 'bandpass', [600, 1700, 700], i * 0.1, 0.12, 0.26, 1.8, 0.5);
    },
    whistle: (d) => {
      [784, 880, 1046, 880].forEach((f, i) => d.tone('sine', f, f * 1.01, i * 0.12, 0.13, 0.12, 0.02));
    },
    // straight over, and very high
    shot: (d) => {
      shine(d, 0, 0.5, 0.42, 1046);
      d.tone('sine', 2100, 900, 0, 0.3, 0.18, 0.004);
      d.air('hiss', 'highpass', [3400, 6200, 4200], 0, 0.42, 0.42, 1, 0.1);
    },
    shatter: (d) => {
      ring(d, 1175, 0, 0.36, 0.2);
      crack(d, 0, 0.32, 4200);
    },
    // sent home
    glance: (d) => {
      gong(d, 587, 0, 0.9, 0.5);
      crack(d, 0, 0.4, 4600);
      d.tone('sine', 900, 2400, 0.02, 0.24, 0.2, 0.004);
    },
    kindle: (d) => {
      d.air('fire', 'bandpass', [420, 1500, 600], 0, 0.7, 0.5, 0.8, 0.2);
    },
    dive: (d) => {
      hoof(d, 0, 1.2);
      ring(d, 660, 0, 0.3, 0.14);
      d.air('stone', 'bandpass', [1500, 700], 0.02, 0.5, 0.8, 0.7, 0.04);
    },
    ascend: (d) => {
      d.tone('sine', 55, 220, 0, 1, 0.45, 0.8);
      gong(d, 220, 0.2, 1.6, 0.3);
      [349, 440, 523, 698, 880].forEach((f, i) => gong(d, f, 1.02 + i * 0.06, 2 - i * 0.2, 0.28 - i * 0.03));
      neigh(d, 1.1, 0.7, 0.6);
    },
    crater: (d) => {
      slam(0.8)(d);
      gong(d, 262, 0, 1.6, 0.5);
      shine(d, 0.04, 1, 0.5, 1046);
    },
    heave: (d) => {
      gong(d, 330, 0, 0.3, 0.2);
      d.cry([0.9, 1.4, 1.2], 0, 0.26, 0.48);
    },
    call: (d) => d.air('hiss', 'bandpass', [320, 1100, 400], 0, 0.26, 0.7, 1.2, 0.5),
    step: (d) => gong(d, 440, 0.2, 0.4, 0.4),
    toss: (d) => {
      d.air('hiss', 'bandpass', [500, 2400, 3200], 0, 0.6, 0.8, 1.6, 0.3);
      gong(d, 660, 0.1, 1.4, 0.24);
      d.cry([1, 1.7, 1.4], 0, 0.3, 0.5);
    },
    turn: (d) => {
      shine(d, 0, 0.5, 0.4, 660);
      neigh(d, 0.04, 0.8, 1);
      gallop(d, 0.16, 0.95, 0.9, 0.35);
    },
    hoof: (d) => {
      hoof(d, 0, 1.3);
      hoof(d, 0.05, 1.3);
      snort(d, 0.06, 0.4);
    },
    man: (d) => shine(d, 0, 0.6, 0.4, 880),
    noon: (d) => {
      d.tone('sine', 110, 440, 0, 0.3, 0.5, 0.2);
      [523, 659, 784, 1046].forEach((f, i) => gong(d, f, i * 0.02, 1.6, 0.24));
      d.air('fire', 'lowpass', [400, 3000, 1200], 0, 0.8, 1.2, 0.7, 0.5);
    },
    slam: (d) => {
      slam(0.8)(d);
      gong(d, 294, 0.02, 0.8, 0.22);
    },
    crash: (d) => {
      crash(d);
      [175, 262, 349, 440].forEach((f, i) => gong(d, f, 0.04 + i * 0.02, 2.6, 0.36 - i * 0.05));
      shine(d, 0.1, 1.6, 0.6, 1046);
    },
  },
  dips: { turn: [0.5, 0.8], noon: [0.35, 0.6] },
};
export default voice;
