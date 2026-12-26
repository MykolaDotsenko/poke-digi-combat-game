import { crack, slam, wing, crash, type Desk } from '../../audio/foley';
import { fuss } from '../../audio/fuss';
import type { Voice } from '../../audio/voice';

/** Stone through the air: heavy, low, with a whistle at the very edge. */
const axe = (d: Desk, h: number, [a, b, c]: [number, number, number], vol: number) => {
  d.air('hiss', 'bandpass', [a, b, c], 0, h + 0.15, vol, 1.2, h / (h + 0.15));
  d.air('hiss', 'bandpass', [b * 2.2, b * 3.4, b * 2], h * 0.6, h * 0.4 + 0.08, vol * 0.3, 3, 0.6);
};
/** Thunder: the tear, the blow and the hills that hand it on. `k` = how near. */
const thunder = (d: Desk, at: number, k: number) => {
  d.air('hiss', 'highpass', [5200, 1700], at, 0.05, 1 * k, 0.8, 0.02);
  d.air('spark', 'highpass', [1500, 4800], at, 0.2, 0.8 * k, 0.7, 0.03);
  d.tone('sine', 138, 25, at, 0.75, 1.15 * k, 0.003);
  d.air('hiss', 'lowpass', [2700, 90], at, 0.6, 1 * k, 0.8, 0.01);
  for (const [t, v] of [
    [0.16, 0.7],
    [0.34, 0.5],
    [0.56, 0.34],
  ])
    d.air('hiss', 'lowpass', [260 - t * 160, 60], at + t, 0.42, v * k, 0.7, 0.12);
};
/** Somewhere behind the hills. */
const far = (d: Desk, at: number, k: number) => {
  d.air('hiss', 'lowpass', [80, 230, 60], at, 1.3, 0.8 * k, 0.6, 0.2);
  d.tone('sine', 48, 30, at + 0.05, 1, 0.4 * k, 0.15);
};
/** Tree bells of oak and copper: his sign. */
const gong = (d: Desk, f: number, at: number, dur: number, vol: number) => {
  d.tone('sine', f, f * 0.995, at, dur, vol, 0.004);
  d.tone('sine', f * 1.51, f * 1.5, at, dur * 0.7, vol * 0.5, 0.004);
  d.tone('triangle', f * 2.74, f * 2.7, at, dur * 0.3, vol * 0.22, 0.002);
};
/** An eagle, high up. */
const scream = (d: Desk, at: number, vol: number) => {
  d.tone('sawtooth', 2100, 2650, at, 0.09, vol * 0.24, 0.03);
  d.tone('sawtooth', 2650, 1350, at + 0.08, 0.42, vol * 0.24, 0.02);
  d.tone('triangle', 2640, 1360, at + 0.08, 0.44, vol * 0.4, 0.02);
  d.air('hiss', 'bandpass', [3600, 2000], at + 0.06, 0.4, vol * 0.3, 3, 0.1);
};

export const god: Voice = {
  throat: { kind: 'growl', pitch: 78, length: 1.12, breath: 0.45 },
  root: 48,
  loud: 1.15,
  plain: 'body',
  gain: [1.2, 1.3],
  stomp: 'front',
  // oak against whatever it is
  guarded(d, k) {
    d.tone('triangle', 330, 240, 0, 0.12, 0.5 * k);
    d.tone('triangle', 520, 430, 0.002, 0.07, 0.24 * k);
    d.air('stone', 'bandpass', [1500, 900], 0, 0.08, 0.5 * k, 1, 0.02);
    d.tone('sine', 128, 54, 0, 0.14, 0.6 * k);
  },
  pain(d, k) {
    d.cry([1.4, 1.2 + k * 0.2, 0.8], 0.02, 0.22 + k * 0.16, 0.24 + k * 0.26);
  },
  dips: { turn: [0.5, 0.8], part: [0.75, 0.6] },
  swings: {
    light: (d, h) => {
      d.air('hiss', 'bandpass', [420, 1500, 760], 0, h + 0.09, 0.7, 1.5, 0.7);
    },
    light2: (d, h) => {
      axe(d, h, [300, 1000, 480], 0.75);
      d.cry([1.2, 1.4, 1], h * 0.5, 0.11, 0.24);
    },
    low: (d, h) => {
      axe(d, h, [420, 900, 380], 0.7);
    },
    heavy: (d, h) => {
      axe(d, h, [130, 820, 260], 1.25);
      far(d, 0, 0.35);
      d.cry([0.9, 1.6, 1], h * 0.35, 0.34, 0.56);
    },
    lift: (d, h) => {
      axe(d, h, [190, 1300, 820], 1.1);
      d.cry([0.9, 1.8, 1.4], h * 0.35, 0.3, 0.48);
    },
    sweep: (d, h) => {
      axe(d, h, [150, 700, 240], 1.05);
      d.air('stone', 'highpass', [800, 1700], h * 0.6, 0.3, 0.5, 0.8, 0.3);
      d.cry([0.9, 1.3, 0.9], h * 0.4, 0.26, 0.34);
    },
    rush: (d, h) => {
      for (let i = 0; i < 4; i++) d.tone('sine', 112 + i * 8, 48, h * 0.3 + i * 0.08, 0.1, 0.36 + i * 0.12);
      d.air('hiss', 'bandpass', [200, 900, 400], h * 0.4, h * 0.6 + 0.24, 0.9, 1.1, 0.6);
      d.cry([0.8, 1.3, 1], h * 0.2, 0.5, 0.55);
    },
    rise: (d, h) => {
      axe(d, h, [200, 1500, 900], 1.1);
      d.air('spark', 'highpass', [1800, 4600], h, 0.3, 0.6, 0.8, 0.1);
      d.cry([0.9, 2, 1.6], h * 0.4, 0.4, 0.6);
    },
    // A wheel is set rolling.
    shot: (d, h) => {
      axe(d, h, [140, 560, 260], 0.9);
      d.tone('sine', 52, 96, h * 0.3, h * 0.7, 0.4, h * 0.5);
      d.cry([0.9, 1.3, 1], h * 0.6, 0.24, 0.42);
    },
    airLight: (d, h) => {
      axe(d, h, [380, 1200, 560], 0.65);
    },
    airHeavy: (d, h) => {
      axe(d, h, [180, 950, 300], 1.1);
      d.cry([1, 1.6, 1.1], h * 0.35, 0.28, 0.46);
    },
    dive: (d, h) => {
      d.cry([1.2, 1.9, 1], h * 0.3, 0.46, 0.55);
      d.air('hiss', 'bandpass', [1300, 260], h, 0.5, 0.9, 1.1, 0.4);
    },
    crown: (d, h) => {
      far(d, 0, 0.55);
      axe(d, h, [110, 620, 170], 1.35);
      d.cry([0.8, 1.7, 0.9], h * 0.5, 0.38, 0.6);
    },
    // He calls. Something large turns over up there.
    trick: (d, h) => {
      d.cry([1, 1.5, 1.4], h * 0.4, 0.4, 0.55);
      gong(d, 196, h, 1, 0.24);
      far(d, h, 0.9);
    },
    lunge: (d, h) => {
      for (let i = 0; i < 3; i++) d.tone('sine', 116, 50, i * 0.08, 0.09, 0.4);
      axe(d, h, [170, 980, 320], 1.1);
      d.cry([1, 1.6, 1.1], h * 0.3, 0.28, 0.48);
    },
    elbow: (d, h) => {
      d.air('hiss', 'bandpass', [320, 1100, 420], 0, h + 0.08, 0.85, 1.3, 0.7);
      d.tone('triangle', 300, 230, h, 0.07, 0.24);
    },
    hook: (d, h) => {
      axe(d, h, [900, 480, 1500], 0.85);
      d.air('stone', 'bandpass', [2400, 1400], h, 0.09, 0.4, 1.2, 0.05);
      d.cry([1.3, 1, 1.2], h * 0.6, 0.18, 0.36);
    },
    stamp: (d, h) => {
      d.air('hiss', 'bandpass', [240, 700, 260], 0, h + 0.06, 0.55, 1.3, 0.7);
      d.tone('sine', 120, 40, h, 0.24, 0.9);
      d.air('stone', 'bandpass', [1200, 600], h, 0.2, 0.6, 0.8, 0.03);
    },
    whirl: (d, h) => {
      for (const [t, v] of [
        [0, 0.8],
        [h * 0.5, 1.1],
        [h + 0.06, 0.6],
      ])
        d.air('hiss', 'bandpass', [170, 900, 260], t, 0.22, v, 1.2, 0.5);
      d.cry([0.9, 1.7, 1.2], h * 0.4, 0.4, 0.6);
    },
    super: (d, h) => {
      d.cry([0.8, 1.5, 2.2], 0, h, 0.6);
      wing(d, h * 0.75, 0.34, 1.1, 260);
      scream(d, h, 1);
      wing(d, h + 0.24, 0.3, 0.9, 240);
      d.air('hiss', 'bandpass', [400, 2600], h + 0.42, 0.2, 1.1, 1.2, 0.85);
    },
    aerie: (d) => {
      thunder(d, 0, 1.15);
      thunder(d, 0.17, 0.75);
      gong(d, 98, 0, 1.8, 0.4);
    },
    comet: (d, h) => {
      far(d, 0, 0.8);
      d.cry([0.9, 1.5, 2], h * 0.1, h * 0.8, 0.62);
      d.air('hiss', 'bandpass', [1700, 280], h, 0.5, 1, 1.1, 0.5);
    },
    crater: (d) => {
      gong(d, 73.4, 0, 2.2, 0.5);
      d.cry([1.2, 1, 0.7], 0.08, 0.4, 0.5);
    },
    throw: (d, h) => {
      d.air('hiss', 'bandpass', [360, 900, 560], 0, h + 0.08, 0.55, 1.4, 0.7);
    },
  },
  blows: {
    light: 'fist',
    light2: 'horn',
    elbow: 'horn',
    airLight: 'horn',
    low: 'horn',
    stamp: 'kick',
    lift: 'horn',
    whirl: 'horn',
  },
  sounds: {
    ...fuss.god,
    cloud: (d) => far(d, 0, 0.7),
    thunder: (d) => thunder(d, 0, 1),
    rise: (d) => {
      thunder(d, 0, 0.6);
    },
    dive: (d) => {
      thunder(d, 0, 0.85);
      d.air('stone', 'bandpass', [1300, 600], 0.02, 0.7, 0.9, 0.7, 0.04);
    },
    ascend: (d) => {
      far(d, 0, 1);
      for (const [i, t] of [0.05, 0.4, 0.68, 0.88].entries()) thunder(d, t, 0.22 + i * 0.12);
      d.tone('sine', 40, 160, 0.1, 0.92, 0.5, 0.8);
      thunder(d, 1.03, 1.2);
      [98, 146.8, 196, 293.7, 392].forEach((f, i) => gong(d, f, 1.05 + i * 0.05, 2.2 - i * 0.25, 0.3 - i * 0.04));
      d.cry([1, 1.7, 1.2], 1.08, 1, 0.85);
    },
    crater: (d) => {
      thunder(d, 0, 1.3);
      d.air('stone', 'bandpass', [1500, 520], 0.02, 1, 1.1, 0.6, 0.04);
      gong(d, 73.4, 0, 2.6, 0.5);
    },
    jump: (d) => {
      d.tone('sine', 104, 176, 0, 0.13, 0.36);
      d.air('hiss', 'bandpass', [300, 1000, 420], 0.02, 0.28, 0.5, 1, 0.4);
    },
    dash: (d) => {
      d.air('hiss', 'bandpass', [260, 1100, 380], 0, 0.28, 0.6, 1.1, 0.4);
      d.tone('sine', 116, 52, 0, 0.1, 0.4);
    },
    backdash: (d) => {
      d.air('hiss', 'bandpass', [900, 320], 0, 0.24, 0.5, 1.1, 0.3);
      d.tone('sine', 112, 50, 0.21, 0.1, 0.4);
    },
    fall: (d) => {
      d.tone('sine', 104, 28, 0, 0.42, 1.05);
      d.air('hiss', 'lowpass', [1500, 110], 0, 0.28, 0.8, 0.9, 0.01);
      // the axe comes down after him
      d.tone('triangle', 420, 380, 0.16, 0.12, 0.3);
      d.air('stone', 'bandpass', [1900, 1000], 0.16, 0.2, 0.5, 0.9, 0.02);
    },
    land: (d) => {
      d.tone('sine', 98, 40, 0, 0.17, 0.6);
      d.air('hiss', 'lowpass', [900, 200], 0, 0.12, 0.45, 0.9, 0.03);
    },
    shot: (d) => {
      d.tone('sine', 66, 48, 0, 1, 0.7, 0.05);
      d.air('stone', 'lowpass', [700, 400], 0, 1, 0.9, 0.7, 0.1);
      d.air('spark', 'highpass', [2200, 4400], 0, 0.5, 0.4, 0.8, 0.1);
    },
    shatter: (d) => {
      crack(d, 0, 0.5, 2200);
      d.tone('sine', 150, 44, 0, 0.3, 0.7);
      d.air('spark', 'highpass', [2000, 5000], 0, 0.22, 0.5, 0.8, 0.04);
    },
    throw: (d) => {
      d.air('hiss', 'lowpass', [900, 400], 0, 0.12, 0.8, 1, 0.05);
      d.cry([1.1, 1.3, 1], 0.04, 0.22, 0.42);
    },
    heave: (d) => {
      d.cry([0.9, 1.5, 1.3], 0, 0.36, 0.6);
      d.air('hiss', 'bandpass', [240, 700, 300], 0, 0.3, 0.6, 1.2, 0.5);
    },
    call: (d) => far(d, 0, 1),
    step: (d) => far(d, 0.1, 0.9),
    turn: (d) => {
      wing(d, 0, 0.4, 1.2, 240);
      scream(d, 0.05, 1);
      gong(d, 196, 0, 1.2, 0.3);
    },
    grip: (d) => {
      d.air('hiss', 'bandpass', [2600, 900], 0, 0.08, 0.8, 1.2, 0.03);
      d.tone('sine', 170, 60, 0, 0.2, 0.7);
      wing(d, 0.05, 0.34, 1, 230);
      wing(d, 0.36, 0.34, 0.9, 230);
    },
    part: (d) => {
      scream(d, 0, 0.8);
      thunder(d, 0.03, 1.1);
    },
    fall2: (d) => d.air('hiss', 'bandpass', [1500, 260], 0, 0.35, 1, 1.1, 0.7),
    slam: (d) => {
      slam(0.8)(d);
      thunder(d, 0.02, 0.8);
    },
    crash: (d) => {
      crash(d);
      thunder(d, 0, 1.3);
      thunder(d, 0.2, 0.7);
      gong(d, 65.4, 0, 3, 0.6);
    },
  },
  on: { fall: 'fall2' },
};
