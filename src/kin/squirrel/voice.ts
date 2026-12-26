import { crash, slam, type Desk } from '../../audio/foley';
import { fuss } from '../../audio/fuss';
import type { Voice } from '../../audio/voice';

const swish = (d: Desk, h: number, f: [number, number, number], vol: number) =>
  d.air('hiss', 'bandpass', f, 0, h + 0.09, vol, 1.5, h / (h + 0.09));
/** Two sabres through the air: two whistles a hair apart. */
const sabres = (d: Desk, at: number, vol: number) => {
  for (const k of [0, 1]) {
    d.tone('sine', 2500 + k * 330, 1350 + k * 170, at + k * 0.012, 0.1, vol * 0.2, 0.004);
    d.air('hiss', 'highpass', [5200 - k * 500, 2700], at + k * 0.014, 0.075, vol * 0.5, 0.8, 0.02);
  }
};
/** Nails on bark, quick. */
const claws = (d: Desk, at: number, n: number, every: number, vol: number) => {
  for (let i = 0; i < n; i++) {
    d.air('stone', 'bandpass', [2500 + (i % 3) * 300, 1500], at + i * every, 0.034, vol * 0.7, 2, 0.04);
    d.tone('triangle', 420, 240, at + i * every, 0.036, vol * 0.4, 0.001);
  }
};
/** Wood that is hollow, and has been struck. */
const wood = (d: Desk, at: number, f: number, vol: number) => {
  d.tone('triangle', f * 1.12, f, at, 0.11, vol, 0.001);
  d.tone('sine', f * 2.7, f * 2.6, at, 0.045, vol * 0.4, 0.001);
};
/** Something thick lets go of something else. */
const sticky = (d: Desk, at: number, vol: number) => {
  d.tone('sine', 130, 330, at, 0.13, vol, 0.01);
  d.air('hiss', 'bandpass', [500, 1700], at, 0.15, vol * 0.5, 2.4, 0.7);
};
/** Amber breaks like thin ice, only warmer. */
const chips = (d: Desk, at: number, n: number, vol: number) => {
  for (let i = 0; i < n; i++)
    d.tone('triangle', 1350 + ((i * 577) % 1500), 1000 + ((i * 577) % 1100), at + i * 0.021, 0.08, vol * (1 - i / n), 0.001);
};
const chatter = (d: Desk, at: number, n: number, vol: number, f = 1500) => {
  for (let i = 0; i < n; i++) d.tone('triangle', f + 320 * Math.sin(i * 2.1), f * 1.3, at + i * 0.045, 0.03, vol, 0.002);
};

export const squirrel: Voice = {
  throat: { kind: 'growl', pitch: 232, length: 0.62, breath: 0.42 },
  root: 74,
  loud: 0.95,
  plain: 'claw',
  gain: [1.16, 1.22],
  guarded(d, k) {
    wood(d, 0, 210, 0.42 * k);
    d.air('hiss', 'lowpass', [1500, 420], 0, 0.08, 0.45 * k, 1, 0.02);
  },
  pain(d, k) {
    d.cry([1.6, 1.3 + k * 0.4, 0.9], 0.01, 0.11 + k * 0.12, 0.24 + k * 0.24);
    if (k > 0.5) chatter(d, 0.16, 3, 0.07);
  },
  dips: { trunk: [0.7, 0.7], catch: [0.6, 0.5] },
  swings: {
    light: (d, h) => {
      swish(d, h, [900, 3000, 1300], 0.55);
    },
    light2: (d, h) => {
      swish(d, h, [800, 2700, 1100], 0.62);
      d.cry([1.6, 1.9, 1.5], h * 0.5, 0.06, 0.18);
    },
    low: (d, h) => {
      swish(d, h, [1000, 2300, 800], 0.52);
    },
    heavy: (d, h) => {
      swish(d, h, [340, 2100, 640], 0.95);
      sabres(d, h, 0.8);
      d.cry([1.2, 1.8, 1.3], h * 0.3, 0.18, 0.44);
    },
    sweep: (d, h) => {
      d.air('hiss', 'bandpass', [300, 1300, 600], 0, h + 0.12, 0.8, 1.2, 0.6);
      claws(d, h, 3, 0.03, 0.3);
    },
    lift: (d, h) => {
      swish(d, h, [360, 2600, 1500], 0.9);
      d.cry([1.4, 2.2, 1.8], h * 0.3, 0.16, 0.4);
    },
    rake: (d, h) => {
      swish(d, h, [420, 2700, 1100], 0.9);
      claws(d, h, 4, 0.014, 0.5);
    },
    airLight: (d, h) => {
      swish(d, h, [900, 2800, 1200], 0.52);
    },
    airHeavy: (d, h) => {
      swish(d, h, [360, 2000, 700], 0.9);
      d.cry([1.5, 2, 1.4], h * 0.35, 0.16, 0.38);
    },
    shot: (d, h) => {
      d.air('hiss', 'bandpass', [600, 1900, 800], h * 0.5, h * 0.5 + 0.08, 0.7, 1.3, 0.6);
      sticky(d, h * 0.2, 0.2);
      d.cry([1.5, 1.8, 1.4], h * 0.8, 0.09, 0.3);
    },
    rush: (d, h) => {
      chatter(d, 0, 3, 0.1);
      for (let i = 0; i < 4; i++) d.air('hiss', 'bandpass', [500, 2300, 700], h + i * 0.07, 0.09, 0.6, 1.4, 0.5);
      sabres(d, h, 0.9);
      d.cry([1.3, 2.1, 1.7], h * 0.8, 0.22, 0.46);
    },
    rise: (d, h) => {
      claws(d, h * 0.4, 8, 0.028, 0.5);
      for (let i = 0; i < 3; i++) d.air('hiss', 'bandpass', [500 + i * 260, 2100 + i * 400, 800], h + i * 0.08, 0.1, 0.55, 1.3, 0.5);
      d.cry([1.3, 2.3, 2], h * 0.3, 0.2, 0.42);
    },
    dive: (d, h) => {
      d.air('hiss', 'bandpass', [420, 700], 0, h, 0.4, 1, 0.5);
      d.tone('sine', 1900, 620, h, 0.36, 0.14, 0.02);
      d.cry([1.9, 2.1, 1.2], h * 0.7, 0.26, 0.42);
    },
    crown: (d, h) => {
      d.air('hiss', 'bandpass', [2300, 420], h * 0.6, h * 0.4 + 0.12, 1, 1, 0.5);
      sabres(d, h, 0.8);
      d.cry([1.4, 2, 1.2], h * 0.45, 0.18, 0.42);
    },
    trick: (d, h) => {
      d.air('hiss', 'bandpass', [240, 1300, 420], 0, h + 0.16, 1.1, 1, 0.7);
      sticky(d, h, 0.3);
      chatter(d, 0, 3, 0.09, 1700);
    },
    lunge: (d, h) => {
      claws(d, 0, 3, h * 0.3, 0.4);
      d.air('hiss', 'bandpass', [420, 1500, 600], h * 0.4, h + 0.1, 0.8, 1.2, 0.5);
    },
    knee: (d, h) => {
      swish(d, h, [420, 1800, 700], 0.75);
    },
    hook: (d, h) => {
      swish(d, h, [500, 2500, 900], 0.95);
      d.cry([1.5, 2, 1.6], h * 0.4, 0.11, 0.3);
    },
    fang: (d, h) => {
      swish(d, h, [360, 2100, 800], 0.9);
      sabres(d, h, 1.2);
      d.cry([1.1, 1.9, 1.2], h * 0.5, 0.22, 0.5);
    },
    super: (d, h) => {
      // she warms up, round the trunk, faster and faster
      for (let i = 0, t = 0; t < h; i++, t += Math.max(0.035, 0.11 - i * 0.007)) claws(d, t, 1, 0.1, 0.35 + i * 0.03);
      wood(d, h * 0.2, 165, 0.4);
      wood(d, h * 0.55, 196, 0.4);
      d.tone('sine', 220, 880, 0, h, 0.12, h * 0.8);
      d.cry([1.3, 2.3, 1.9], h * 0.8, 0.26, 0.5);
    },
    comet: (d, h) => {
      chatter(d, 0, 6, 0.12, 1700);
      wood(d, h * 0.7, 260, 0.35);
    },
    throw: (d, h) => {
      swish(d, h, [640, 1700, 900], 0.5);
    },
  },
  blows: { knee: 'fist', hook: 'fist', lift: 'fist', airHeavy: 'fist', lunge: 'fist', dive: 'body', throw: 'body', trick: 'body' },
  sounds: {
    ...fuss.squirrel,
    gum: (d) => {
      sticky(d, 0, 0.55);
      d.tone('sine', 96, 62, 0, 0.16, 0.5, 0.004);
      sticky(d, 0.12, 0.22);
    },
    crack: (d) => {
      wood(d, 0, 230, 0.6);
      chips(d, 0.01, 11, 0.24);
      d.air('stone', 'highpass', [2400, 1300], 0, 0.16, 0.6, 0.8, 0.02);
    },
    dry: (d) => chips(d, 0, 4, 0.08),
    kick: (d) => {
      wood(d, 0, 175, 0.75);
      claws(d, 0.01, 2, 0.03, 0.5);
      d.air('hiss', 'bandpass', [420, 1900, 800], 0.02, 0.24, 0.6, 1.2, 0.3);
      d.cry([1.6, 2.2, 1.8], 0.02, 0.1, 0.3);
    },
    shot: (d) => {
      d.air('hiss', 'bandpass', [400, 1300, 500], 0, 0.26, 0.55, 1.2, 0.4);
      wood(d, 0, 300, 0.3);
    },
    bolt: (d) => {
      wood(d, 0, 260 + Math.random() * 160, 0.34);
      d.air('hiss', 'bandpass', [600, 1900, 700], 0, 0.16, 0.4, 1.3, 0.3);
    },
    sun: (d) => {
      claws(d, 0, 9, 0.04, 0.6);
    },
    shatter: (d) => {
      wood(d, 0, 240, 0.45);
      for (let i = 0; i < 5; i++) wood(d, 0.02 + i * 0.03, 380 + ((i * 131) % 300), 0.12);
      sticky(d, 0.02, 0.2);
    },
    rise: (d) => {
      claws(d, 0, 4, 0.03, 0.6);
      d.air('hiss', 'lowpass', [1600, 400], 0, 0.15, 0.4, 0.9, 0.02);
    },
    dive: (d) => {
      d.tone('sine', 150, 42, 0, 0.32, 0.8);
      wood(d, 0, 150, 0.6);
      chips(d, 0.03, 6, 0.12);
    },
    ascend: (d) => {
      // she runs up through all three worlds, and each has its own wood
      for (let i = 0; i < 16; i++)
        wood(d, i * 0.06, 147 * 2 ** ([0, 2, 5, 7, 9, 12, 14, 17, 19, 21, 24, 26, 29, 31, 33, 36][i] / 12), 0.2 + i * 0.014);
      d.tone('sine', 73, 294, 0.1, 0.92, 0.4, 0.8);
      d.tone('sine', 128, 34, 1.03, 0.8, 0.95);
      chips(d, 1.04, 18, 0.2);
      d.cry([1.4, 2.4, 1.8], 1.05, 0.6, 0.6);
    },
    crater: (d) => {
      d.tone('sine', 126, 26, 0, 0.9, 1.1);
      d.air('stone', 'bandpass', [1700, 620], 0.02, 0.8, 0.9, 0.6, 0.04);
      chips(d, 0.04, 14, 0.16);
    },
    jump: (d) => {
      d.air('hiss', 'bandpass', [500, 2100, 900], 0, 0.15, 0.34, 1.2, 0.3);
      d.tone('sine', 210, 380, 0, 0.07, 0.2);
    },
    dash: (d) => {
      claws(d, 0, 5, 0.036, 0.4);
      d.air('hiss', 'bandpass', [420, 2000, 700], 0, 0.2, 0.42, 1.2, 0.4);
    },
    backdash: (d) => {
      d.air('hiss', 'bandpass', [1500, 520], 0, 0.2, 0.36, 1.2, 0.3);
      claws(d, 0.2, 2, 0.04, 0.4);
    },
    fall: (d) => {
      d.tone('sine', 142, 44, 0, 0.24, 0.8);
      d.air('hiss', 'lowpass', [1900, 200], 0, 0.18, 0.6, 0.9, 0.01);
    },
    land: (d) => {
      claws(d, 0, 2, 0.03, 0.42);
      d.tone('sine', 160, 80, 0, 0.06, 0.26);
    },
    throw: (d) => {
      claws(d, 0, 3, 0.03, 0.5);
      chatter(d, 0.04, 4, 0.12);
    },
    scurry: (d) => {
      claws(d, 0, 3, 0.03, 0.6);
    },
    fling: (d) => {
      d.air('hiss', 'bandpass', [420, 2000, 600], 0, 0.26, 0.8, 1.2, 0.5);
      d.cry([1.4, 2.1, 1.5], 0.02, 0.18, 0.44);
    },
    back: (d) => {
      claws(d, 0, 3, 0.05, 0.4);
    },
    trunk: (d) => {
      // knock, and somebody very old turns over
      wood(d, 0, 147, 0.7);
      d.tone('sine', 55, 73, 0.05, 1.5, 0.5, 0.6);
      for (let i = 0; i < 6; i++) d.tone('sawtooth', 92 + i * 5, 104 + i * 6, 0.1 + i * 0.1, 0.09, 0.05, 0.02);
      d.air('hiss', 'highpass', [2600, 4200], 0.1, 1.2, 0.18, 0.7, 0.5);
    },
    pass: (d) => {
      sabres(d, 0, 1.1);
      claws(d, 0.04, 4, 0.03, 0.5);
    },
    hoist: (d) => {
      wood(d, 0, 196, 0.8);
      d.tone('sine', 150, 48, 0, 0.26, 0.9);
      d.air('hiss', 'bandpass', [420, 2300, 1200], 0, 0.4, 0.7, 1.1, 0.3);
      d.cry([1.5, 2.2, 1.8], 0.02, 0.2, 0.44);
    },
    climb: (d) => {
      for (let i = 0; i < 13; i++) {
        claws(d, i * 0.042, 1, 0.1, 0.5);
        wood(d, i * 0.042, 220 * 2 ** (i / 12), 0.14);
      }
    },
    catch: (d) => {
      sabres(d, 0, 1.4);
      chips(d, 0.02, 9, 0.2);
      d.tone('sine', 120, 46, 0, 0.32, 0.8);
      d.tone('sine', 1500, 330, 0.06, 0.3, 0.16, 0.02);
    },
    slam: slam(0.6),
    crash: (d) => {
      crash(d);
      wood(d, 0, 110, 0.9);
      wood(d, 0.09, 147, 0.5);
      chips(d, 0.05, 18, 0.2);
    },
  },
};
