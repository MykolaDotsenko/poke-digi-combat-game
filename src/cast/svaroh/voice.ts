import { crash, crack, ring, slam, type Desk } from '../../audio/foley';
import type { Voice } from '../../audio/voice';

/** Hammer on anvil: a short dull blow, and the long clear note that stands over it. */
const clang = (d: Desk, at: number, vol: number, f = 620) => {
  d.tone('triangle', f * 0.42, f * 0.2, at, 0.07, vol * 0.9, 0.001);
  ring(d, f, at, 0.7, vol * 0.42);
  d.tone('sine', f * 1.503, f * 1.5, at + 0.004, 0.5, vol * 0.18, 0.002);
  d.air('hiss', 'highpass', [5200, 3000], at, 0.04, vol * 0.8, 0.8, 0.02);
};
/** The bellows: in, and out through the coals. */
const bellows = (d: Desk, at: number, dur: number, vol: number) => {
  d.air('hiss', 'bandpass', [260, 620, 300], at, dur * 0.45, vol * 0.5, 1.4, 0.6);
  d.air('fire', 'lowpass', [300, 1700, 500], at + dur * 0.4, dur * 0.6, vol, 0.7, 0.35);
};
/** Something heavy goes round. */
const heft = (d: Desk, h: number, [a, b, c]: [number, number, number], vol: number) => {
  d.air('hiss', 'bandpass', [a, b, c], 0, h + 0.1, vol, 1.1, h / (h + 0.1));
  d.tone('sine', 120, 74, h * 0.6, 0.16, vol * 0.3, 0.05);
};
/** Hot iron into water. */
const quench = (d: Desk, at: number, dur: number, vol: number) => {
  d.air('hiss', 'highpass', [5600, 1800], at, dur, vol, 0.7, 0.05);
  d.air('spark', 'bandpass', [2400, 900], at, dur * 0.7, vol * 0.4, 1, 0.1);
};
/** A falcon: thin, high, several times. */
const keen = (d: Desk, at: number, n: number, vol: number, f = 1900) => {
  for (let i = 0; i < n; i++) {
    const t = at + i * 0.085,
      q = f * (1 - i * 0.02);
    d.tone('sawtooth', q * 0.86, q, t, 0.04, vol * 0.1, 0.004);
    d.tone('triangle', q, q * 0.78, t + 0.025, 0.055, vol * 0.24, 0.004);
  }
};
const fire = (d: Desk, at: number, dur: number, vol: number) => {
  d.air('fire', 'lowpass', [400, 2600, 500], at, dur, vol, 0.7, 0.25);
  d.air('hiss', 'bandpass', [500, 1500, 420], at, dur, vol * 0.5, 0.8, 0.3);
};

const voice: Partial<Voice> = {
  throat: { kind: 'growl', pitch: 70, length: 1.08, breath: 0.6 },
  root: 41,
  loud: 1.02,
  swings: {
    light: (d, h) => heft(d, h, [300, 950, 420], 0.66),
    light2: (d, h) => {
      heft(d, h, [260, 1100, 460], 0.76);
      ring(d, 990, h, 0.16, 0.05);
    },
    low: (d, h) => heft(d, h, [240, 800, 360], 0.66),
    airLight: (d, h) => heft(d, h, [300, 1000, 420], 0.6),
    airHeavy: (d, h) => {
      heft(d, h, [180, 1000, 260], 1);
      d.cry([1, 1.3, 0.9], h * 0.35, 0.24, 0.42);
    },
    heavy: (d, h) => {
      bellows(d, 0, h, 0.4);
      heft(d, h, [160, 1200, 280], 1.1);
      d.cry([0.9, 1.25, 0.9], h * 0.5, 0.26, 0.46);
    },
    lift: (d, h) => {
      d.air('stone', 'bandpass', [900, 2200], h * 0.4, 0.18, 0.55, 1, 0.3);
      heft(d, h, [180, 1100, 900], 1);
      d.cry([0.9, 1.4, 1.2], h * 0.35, 0.26, 0.42);
    },
    sweep: (d, h) => {
      heft(d, h, [180, 760, 280], 0.95);
      d.air('stone', 'highpass', [2600, 1600], h, 0.22, 0.4, 0.9, 0.1);
      d.cry([0.9, 1.1, 0.9], h * 0.4, 0.2, 0.3);
    },
    rise: (d, h) => {
      clang(d, h, 0.6, 520);
      fire(d, h, 0.6, 0.9);
      d.cry([0.8, 1.5, 1.4], h * 0.4, 0.4, 0.52);
    },
    dive: (d, h) => {
      d.cry([1.1, 1.4, 0.9], h * 0.3, 0.32, 0.46);
      fire(d, h, 0.45, 0.7);
    },
    crown: (d, h) => {
      bellows(d, 0, h, 0.5);
      heft(d, h, [130, 900, 220], 1.2);
      d.cry([0.8, 1.3, 0.8], h * 0.5, 0.32, 0.52);
    },
    rush: (d, h) => {
      for (let i = 0; i < 4; i++) d.tone('triangle', 120, 46, h + i * 0.09, 0.09, 0.5, 0.002);
      heft(d, h, [140, 700, 260], 0.95);
      d.cry([0.9, 1.2, 0.9], h * 0.5, 0.36, 0.5);
    },
    lunge: (d, h) => {
      for (let i = 0; i < 3; i++) d.tone('triangle', 130, 50, i * 0.08, 0.07, 0.34, 0.002);
      heft(d, h, [170, 1100, 300], 1.05);
      d.cry([0.9, 1.3, 0.9], h * 0.3, 0.28, 0.46);
    },
    elbow: (d, h) => {
      heft(d, h, [260, 820, 360], 0.8);
      d.tone('triangle', 190, 90, h, 0.1, 0.4, 0.002);
    },
    hook: (d, h) => {
      heft(d, h, [900, 500, 1300], 0.76);
      ring(d, 1320, h, 0.12, 0.07);
      ring(d, 1180, h + 0.05, 0.12, 0.05);
    },
    stamp: (d, h) => {
      heft(d, h, [220, 640, 260], 0.55);
      d.tone('triangle', 170, 50, h, 0.16, 0.7, 0.002);
      d.air('stone', 'bandpass', [1100, 500], h, 0.2, 0.7, 0.8, 0.04);
    },
    whirl: (d, h) => {
      for (const [t, v] of [
        [0, 0.6],
        [h * 0.5, 0.95],
        [h + 0.05, 0.7],
      ])
        d.air('hiss', 'bandpass', [170, 900, 280], t, 0.24, v, 1.1, 0.5);
      d.cry([0.8, 1.3, 1], h * 0.4, 0.34, 0.5);
    },
    throw: (d, h) => heft(d, h, [300, 900, 420], 0.5),
    shot: (d, h) => {
      quench(d, 0, h * 0.8, 0.12);
      heft(d, h, [300, 1000, 600], 0.7);
      d.cry([1, 1.2, 1], h * 0.6, 0.14, 0.3);
    },
    trick: (d, h) => {
      heft(d, h, [180, 700, 240], 0.7);
      clang(d, h, 1, 660);
      clang(d, h + 0.13, 0.34, 700);
      clang(d, h + 0.21, 0.16, 700);
    },
    // one blow, and what flies out of it
    super: (d, h) => {
      bellows(d, 0, h, 0.7);
      clang(d, h * 0.86, 1.3, 440);
      slam(0.8)(d);
      fire(d, h, 1.5, 1.1);
      keen(d, h + 0.06, 5, 1);
      keen(d, h + 0.72, 4, 0.8, 1760);
      d.tone('sine', 46, 70, h, 1.3, 0.5, 0.4);
    },
    comet: (d, h) => {
      bellows(d, 0, h + 0.2, 0.7);
      d.cry([0.8, 1.4, 0.8], h * 0.5, 0.5, 0.56);
      fire(d, h, 0.6, 1);
    },
    crater: (d) => {
      slam(1.1)(d);
      clang(d, 0, 1.2, 392);
      clang(d, 0.16, 0.4, 440);
      fire(d, 0.02, 0.7, 0.8);
    },
  },
  // Whatever hits him hits an anvil.
  guarded: (d, k) => {
    clang(d, 0, 0.5 * k, 760);
    d.tone('sine', 120, 52, 0, 0.12, 0.5 * k);
  },
  sounds: {
    laugh: (d) => {
      for (let i = 0; i < 2; i++) d.cry([0.9, 1 - i * 0.08, 0.8], i * 0.2, 0.14, 0.24 - i * 0.04);
    },
    clink: (d) => clang(d, 0, 0.4, 880),
    clank: (d) => clang(d, 0, 0.7, 620),
    bellows: (d) => bellows(d, 0, 0.9, 0.5),
    quench: (d) => quench(d, 0, 0.9, 0.42),
    // Hotter each time, and each time a third higher.
    heat: (d) => {
      clang(d, 0, 0.5, 740);
      d.air('fire', 'lowpass', [500, 2200, 900], 0.02, 0.4, 0.5, 0.7, 0.4);
    },
    vent: (d) => {
      clang(d, 0, 1.1, 494);
      ring(d, 988, 0.01, 0.9, 0.2);
      fire(d, 0, 0.5, 1);
      quench(d, 0.12, 0.5, 0.3);
    },
    shot: (d) => {
      for (let i = 0; i < 4; i++) d.air('hiss', 'bandpass', [500, 1200, 600], i * 0.09, 0.08, 0.5, 1.6, 0.5);
      ring(d, 1180, 0, 0.5, 0.08);
      d.air('fire', 'lowpass', [700, 1700, 600], 0, 0.45, 0.5, 0.7, 0.2);
    },
    shatter: (d) => {
      clang(d, 0, 0.5, 930);
      crack(d, 0, 0.2, 3400);
    },
    dive: (d) => {
      d.tone('triangle', 180, 50, 0, 0.16, 0.9, 0.002);
      d.air('stone', 'bandpass', [1200, 500], 0, 0.45, 0.9, 0.7, 0.04);
      clang(d, 0, 0.4, 560);
    },
    ascend: (d) => {
      bellows(d, 0, 1, 1);
      d.tone('sine', 50, 200, 0, 1, 0.42, 0.8);
      for (let i = 0; i < 3; i++) clang(d, 0.2 + i * 0.27, 0.5 + i * 0.2, 440 + i * 110);
      fire(d, 1, 0.9, 1);
      ring(d, 880, 1.03, 1.6, 0.24);
    },
    crater: (d) => {
      slam(1)(d);
      clang(d, 0, 1, 392);
    },
    heave: (d) => d.cry([0.8, 1.2, 1], 0, 0.28, 0.46),
    anvil: (d) => {
      clang(d, 0, 0.9, 520);
      d.tone('sine', 110, 40, 0, 0.3, 0.7);
    },
    step: (d) => bellows(d, 0, 0.5, 0.6),
    turn: (d) => {
      clang(d, 0, 0.8, 660);
      fire(d, 0, 0.9, 1.2);
      keen(d, 0.05, 6, 1.1);
    },
    line: (d) => {
      d.air('hiss', 'bandpass', [900, 3400, 700], 0, 0.16, 1, 1.4, 0.4);
      d.air('fire', 'lowpass', [900, 2600, 700], 0, 0.2, 0.8, 0.7, 0.3);
      clang(d, 0.05, 0.6, [587, 659, 784, 880][(Math.random() * 4) | 0]);
    },
    man: (d) => {
      fire(d, 0, 0.5, 0.9);
      d.cry([0.8, 1.4, 1.2], 0.06, 0.4, 0.56);
    },
    seal: (d) => {
      clang(d, 0, 1.4, 494);
      for (const [f, t] of [
        [247, 0],
        [370, 0.01],
        [494, 0.02],
        [740, 0.03],
      ])
        ring(d, f, t, 1.6, 0.2);
      fire(d, 0, 0.8, 1.1);
    },
    slam: (d) => {
      slam(0.9)(d);
      clang(d, 0.01, 1, 440);
    },
    crash: (d) => {
      crash(d);
      clang(d, 0.01, 1.3, 330);
      ring(d, 247, 0.02, 2.6, 0.3);
      quench(d, 0.5, 1.4, 0.4);
    },
  },
  dips: { turn: [0.5, 0.7], seal: [0.4, 0.8], vent: [0.7, 0.3] },
};
export default voice;
