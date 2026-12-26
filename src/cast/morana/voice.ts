import { wing, type Desk } from '../../audio/foley';
import type { Voice } from '../../audio/voice';

/** A thin blade through cold air: almost nothing, and a small ring after it. */
const reap = (d: Desk, h: number, [a, b, c]: [number, number, number], vol: number) => {
  d.air('hiss', 'bandpass', [a, b, c], 0, h + 0.1, vol, 2.6, h / (h + 0.1));
  d.tone('sine', 2640, 2600, h, 0.3, vol * 0.05, 0.004);
};
/** Seeds in a dry poppy head. */
export const rattle = (d: Desk, at: number, n: number, vol: number, step = 0.085) => {
  for (let i = 0; i < n; i++) {
    const t = at + i * step * (i % 2 ? 0.8 : 1.2);
    d.air('hiss', 'bandpass', [3400 + (i % 3) * 500, 2600], t, 0.045, vol * (i % 2 ? 0.7 : 1), 2.2, 0.15);
    d.air('stone', 'highpass', [5200, 4000], t + 0.012, 0.03, vol * 0.4, 1, 0.1);
  }
};
/** Three notes down and one back up, as one sings over a cradle; G minor, like the hill she stands on. */
export const cradle = (d: Desk, at: number, vol: number, low = 1) => {
  [587.3, 466.2, 523.3, 392].forEach((f, i) => {
    d.tone('sine', f * low, f * low * 0.997, at + i * 0.21, 0.5, vol * (1 - i * 0.12), 0.05);
    d.tone('triangle', f * low * 2, f * low * 1.99, at + i * 0.21, 0.3, vol * 0.2, 0.05);
  });
};
const hoot = (d: Desk, at: number, vol: number, f = 300) => {
  for (const [t, long] of [
    [0, 0.16],
    [0.24, 0.16],
    [0.52, 0.5],
  ]) {
    d.tone('sine', f, f * 0.9, at + t, long, vol, 0.05);
    d.tone('triangle', f * 2, f * 1.8, at + t, long * 0.8, vol * 0.25, 0.05);
    d.air('hiss', 'bandpass', [f * 2.4, f * 2], at + t, long, vol * 0.3, 3, 0.3);
  }
};
/** Everything goes quiet, and one hears the quiet. */
const still = (d: Desk, at: number, k: number) => {
  d.tone('sine', 196, 98, at, 1.1, 0.5 * k, 0.03);
  d.air('hiss', 'lowpass', [900, 120], at, 0.9, 0.5 * k, 0.8, 0.02);
  d.tone('sine', 1568, 1560, at, 1.4, 0.07 * k, 0.01);
};

const voice: Partial<Voice> = {
  throat: { kind: 'growl', pitch: 152, length: 0.86, breath: 0.8 },
  root: 55,
  loud: 0.85,
  pain(d, k) {
    d.cry([1.2, 1.05 + k * 0.1, 0.8], 0.02, 0.2 + k * 0.12, 0.18 + k * 0.2);
  },
  dips: { turn: [0.4, 1], part: [0.5, 0.8] },
  swings: {
    light: (d, h) => reap(d, h, [900, 2400, 1300], 0.5),
    light2: (d, h) => reap(d, h, [700, 2100, 1000], 0.6),
    low: (d, h) => reap(d, h, [800, 1700, 800], 0.55),
    heavy: (d, h) => {
      reap(d, h, [360, 1900, 600], 1);
      d.cry([1, 1.3, 0.9], h * 0.4, 0.26, 0.3);
    },
    lift: (d, h) => {
      reap(d, h, [500, 2400, 1500], 0.9);
      d.cry([1, 1.5, 1.2], h * 0.4, 0.22, 0.26);
    },
    sweep: (d, h) => {
      reap(d, h, [420, 1500, 520], 0.9);
      d.air('hiss', 'highpass', [2600, 4200], h * 0.6, 0.3, 0.3, 0.8, 0.3);
    },
    rush: (d, h) => {
      wing(d, h * 0.3, 0.3, 0.7, 300);
      reap(d, h, [500, 1700, 800], 0.8);
    },
    rise: (d, h) => {
      reap(d, h, [600, 2800, 1700], 0.9);
      wing(d, h, 0.3, 0.6, 320);
    },
    // one feather, let go
    shot: (d, h) => {
      d.air('hiss', 'bandpass', [1200, 3000, 1800], h * 0.5, h * 0.5 + 0.2, 0.5, 2, 0.6);
      cradle(d, h * 0.2, 0.06, 2);
    },
    airLight: (d, h) => reap(d, h, [800, 2200, 1100], 0.5),
    airHeavy: (d, h) => {
      reap(d, h, [400, 1800, 640], 0.9);
      d.cry([1, 1.4, 1], h * 0.35, 0.22, 0.26);
    },
    dive: (d, h) => {
      wing(d, 0, 0.3, 0.7, 300);
      d.air('hiss', 'bandpass', [2200, 500], h, 0.5, 0.7, 1.4, 0.4);
    },
    crown: (d, h) => {
      still(d, 0, 0.5);
      reap(d, h, [300, 1500, 400], 1.2);
      d.cry([0.9, 1.4, 0.8], h * 0.5, 0.3, 0.34);
    },
    // The lullaby: she shakes the poppy head and sings four notes.
    trick: (d, h) => {
      rattle(d, 0, 5, 0.5);
      cradle(d, h * 0.45, 0.22);
      d.cry([1, 0.94, 1.06], h * 0.4, 0.7, 0.2);
    },
    lunge: (d, h) => {
      wing(d, 0, 0.24, 0.5, 320);
      reap(d, h, [460, 2000, 700], 0.9);
    },
    elbow: (d, h) => rattle(d, h * 0.6, 2, 0.4, 0.06),
    hook: (d, h) => reap(d, h, [1500, 700, 2400], 0.8),
    stamp: (d, h) => {
      d.air('hiss', 'bandpass', [400, 1100, 400], 0, h + 0.06, 0.4, 1.4, 0.7);
      d.tone('sine', 130, 50, h, 0.2, 0.6);
    },
    whirl: (d, h) => {
      for (const [t, v] of [
        [0, 0.6],
        [h * 0.5, 0.9],
        [h + 0.06, 0.5],
      ])
        (reap(d, 0.12, [420, 1800, 600], v), d.air('hiss', 'bandpass', [500, 1700], t, 0.2, v * 0.5, 2, 0.5));
      d.cry([1, 1.5, 1.1], h * 0.4, 0.3, 0.3);
    },
    super: (d, h) => {
      still(d, 0, 0.7);
      wing(d, h * 0.75, 0.4, 0.9, 210);
      hoot(d, h * 0.5, 0.5);
      wing(d, h + 0.24, 0.36, 0.7, 200);
    },
    aerie: (d) => {
      still(d, 0, 1.2);
      cradle(d, 0.05, 0.3, 0.5);
      rattle(d, 0.1, 7, 0.5, 0.07);
    },
    comet: (d, h) => {
      still(d, 0, 0.8);
      d.air('hiss', 'bandpass', [2400, 400], h, 0.5, 0.8, 1.4, 0.5);
    },
    crater: (d) => {
      still(d, 0, 1.1);
      cradle(d, 0.1, 0.24, 0.5);
    },
  },
  blows: { light: 'fist', light2: 'horn', elbow: 'fist', airLight: 'horn', low: 'horn', stamp: 'kick', lift: 'horn', whirl: 'horn' },
  sounds: {
    // nothing thunders here: where the others have a storm, she has a hush
    cloud: (d) => still(d, 0, 0.5),
    thunder: (d) => still(d, 0, 0.8),
    rise: (d) => wing(d, 0, 0.3, 0.6, 320),
    dive: (d) => {
      still(d, 0, 0.7);
      d.air('hiss', 'highpass', [2600, 4200], 0.02, 0.6, 0.4, 0.7, 0.04);
    },
    ascend: (d) => {
      still(d, 0, 1);
      cradle(d, 0.2, 0.3);
      cradle(d, 1.05, 0.34, 0.5);
      hoot(d, 0.9, 0.5, 260);
      [392, 466.2, 587.3, 784].forEach((f, i) => d.tone('sine', f, f * 0.998, 1.1 + i * 0.07, 2 - i * 0.2, 0.14 - i * 0.02, 0.02));
    },
    crater: (d) => {
      still(d, 0, 1.3);
      d.air('hiss', 'highpass', [2400, 4400], 0.05, 1, 0.5, 0.6, 0.04);
    },
    shot: (d) => d.air('hiss', 'bandpass', [1500, 2600, 1700], 0, 0.9, 0.24, 2.5, 0.3),
    shatter: (d) => {
      d.air('hiss', 'bandpass', [2600, 1400], 0, 0.2, 0.4, 1.6, 0.05);
      d.tone('sine', 1568, 1500, 0, 0.3, 0.06, 0.004);
    },
    call: (d) => rattle(d, 0, 4, 0.5),
    step: (d) => still(d, 0.1, 0.6),
    turn: (d) => {
      wing(d, 0, 0.44, 0.9, 210);
      hoot(d, 0.05, 0.6);
    },
    grip: (d) => {
      d.air('hiss', 'bandpass', [2400, 900], 0, 0.08, 0.6, 1.2, 0.03);
      wing(d, 0.05, 0.36, 0.8, 200);
      wing(d, 0.38, 0.36, 0.7, 200);
    },
    part: (d) => {
      hoot(d, 0, 0.5, 340);
      still(d, 0.03, 1);
    },
    slam: (d) => {
      d.tone('sine', 104, 34, 0, 0.4, 0.9);
      still(d, 0.02, 0.8);
    },
    crash: (d) => {
      d.tone('sine', 98, 28, 0, 0.5, 1);
      d.air('hiss', 'lowpass', [1500, 110], 0, 0.3, 0.8, 0.9, 0.01);
      still(d, 0, 1.3);
      cradle(d, 0.3, 0.3, 0.5);
    },
    // what the others hear when their own eyes close
    lull: (d) => {
      rattle(d, 0, 2, 0.2, 0.07);
      d.tone('sine', 587.3, 523.3, 0, 0.5, 0.08, 0.06);
    },
    nod: (d) => {
      cradle(d, 0, 0.26);
      still(d, 0, 0.7);
    },
    wake: (d) => {
      d.tone('sine', 392, 784, 0, 0.16, 0.2, 0.01);
      d.air('hiss', 'highpass', [3000, 5000], 0, 0.2, 0.3, 0.8, 0.05);
    },
  },
};
export default voice;
