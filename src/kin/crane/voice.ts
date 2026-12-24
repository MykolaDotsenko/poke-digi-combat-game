import { TICK, crack, ring, slam, wing } from '../../audio/foley';
import { fuss } from '../../audio/fuss';
import type { Voice } from '../../audio/voice';

export const crane: Voice = {
  throat: { kind: 'call', pitch: 262, length: 0.9, breath: 0.22 },
  root: 57,
  loud: 1.5,
  plain: 'glass',
  gain: [1.5, 1.5],
  stomp: 'mark',
  guarded(d, k) {
    d.air('hiss', 'bandpass', [2200, 700], 0, 0.1, 0.7 * k, 1.1, 0.02);
    ring(d, 1180, 0, 0.13, 0.22 * k);
    d.tone('sine', 150, 62, 0, 0.11, 0.5 * k);
  },
  pain(d, k) {
    d.cry([1.3 + k * 0.5, 1.5, 0.8], 0.02, 0.16 + k * 0.2, 0.22 + k * 0.24);
  },
  dips: { hush: [0.8, 1.2], pass: [0.8, 0.7] },
  /** `h` = seconds from the start of the move to the moment it can land: every swing is loudest there. */
  swings: {
    light: (d, h) => {
      d.air('hiss', 'bandpass', [900, 4200, 2000], 0, h + 0.06, 0.5, 2.2, 0.7);
    },
    light2: (d, h) => {
      d.air('hiss', 'bandpass', [800, 3600, 1700], 0, h + 0.07, 0.58, 2.2, 0.7);
      d.cry([1.3, 1.5, 1.2], h * 0.5, 0.08, 0.18);
    },
    low: (d, h) => {
      d.air('hiss', 'bandpass', [1400, 3800, 2400], 0, h + 0.06, 0.42, 3, 0.7);
    },
    heavy: (d, h) => {
      wing(d, 0, h * 1.5, 0.6, 300);
      d.air('hiss', 'bandpass', [600, 2900, 900], h * 0.4, h * 0.6 + 0.13, 1, 1.5, 0.55);
      d.cry([1.1, 1.6, 1.2], h * 0.5, 0.17, 0.38);
    },
    sweep: (d, h) => {
      d.air('hiss', 'bandpass', [2200, 5400, 3000], 0, h + 0.14, 0.65, 3, h / (h + 0.14));
      d.air('hiss', 'bandpass', [420, 1700, 600], 0, h + 0.12, 0.7, 1.4, 0.7);
    },
    lift: (d, h) => {
      d.air('hiss', 'bandpass', [420, 3000, 1500], 0, h + 0.16, 0.95, 1.6, h / (h + 0.16));
      wing(d, h * 0.5, 0.3, 0.5, 340);
      d.cry([1, 1.9, 1.6], h * 0.4, 0.2, 0.4);
    },
    airLight: (d, h) => {
      d.air('hiss', 'bandpass', [900, 3800, 1800], 0, h + 0.06, 0.5, 2.2, 0.7);
    },
    airHeavy: (d, h) => {
      d.air('hiss', 'bandpass', [520, 2700, 900], 0, h + 0.12, 0.95, 1.6, h / (h + 0.12));
      d.cry([1.2, 1.6, 1.2], h * 0.4, 0.16, 0.34);
    },
    shot: (d, h) => {
      d.air('hiss', 'highpass', [5200, 7600], 0, h, 0.3, 0.8, 0.9);
      [988, 1318, 1760].forEach((f, i) => d.tone('sine', f, f, i * h * 0.25, h * 0.8, 0.06, h * 0.4));
    },
    // One foot pushes off, then nothing but the edge on the ice.
    rush: (d, h) => {
      d.air('stone', 'highpass', [2400, 1800], 0, 0.08, 0.4, 0.8, 0.1);
      d.air('hiss', 'bandpass', [1900, 5600, 3400], 0, h + 0.34, 0.75, 3.6, 0.55);
      d.air('hiss', 'bandpass', [420, 2200, 700], h * 0.4, h * 0.6 + 0.24, 0.85, 1.4, 0.5);
      d.cry([1, 1.7, 1.4], h * 0.55, 0.24, 0.42);
    },
    rise: (d, h) => {
      d.tone('sine', 58, 92, h * 0.3, h * 0.7, 0.4, h * 0.6);
      d.air('stone', 'highpass', [1800, 3600], h * 0.4, h * 0.6, 0.7, 0.8, 0.95);
      [660, 880, 1175, 1568].forEach((f, i) => d.tone('sine', f, f * 1.02, h * (0.42 + i * 0.13), h * 0.3, 0.07, 0.05));
      d.cry([0.9, 1.3, 1], h * 0.1, 0.24, 0.28);
    },
    dive: (d, h) => {
      d.air('hiss', 'bandpass', [900, 4200, 2400], 0, h + 0.3, 0.85, 2.2, 0.5);
      d.tone('sine', 1900, 620, h, 0.4, 0.08, 0.02);
      d.cry([1.4, 1.8, 1.4], h * 0.5, 0.22, 0.38);
    },
    throw: (d, h) => {
      d.air('hiss', 'bandpass', [500, 1800, 800], 0, h + 0.08, 0.45, 1.5, 0.7);
    },
    crown: (d, h) => {
      wing(d, 0, h * 0.85, 0.7, 210);
      d.air('hiss', 'bandpass', [2600, 420], h * 0.72, h * 0.28 + 0.13, 1.2, 1.3, 0.5);
      d.cry([1, 1.5, 1.1], h * 0.6, 0.2, 0.4);
    },
    /** he holds his breath: a thin glass tone and nothing else */
    trick: (d) => {
      ring(d, 1175, 0, 0.5, 0.09);
      d.tone('sine', 587, 587, 0.02, 0.46, 0.08, 0.2);
      d.air('hiss', 'highpass', [6800, 5200], 0, 0.45, 0.1, 0.8, 0.4);
    },
    reply: (d, h) => {
      d.air('hiss', 'bandpass', [900, 6200, 1800], 0, h + 0.1, 1.1, 1.6, 0.5);
      d.cry([1.4, 2, 1.5], 0, 0.24, 0.5);
    },
    lunge: (d, h) => {
      d.air('hiss', 'bandpass', [2400, 5400, 3200], 0, h + 0.16, 0.6, 3.4, 0.5);
      d.air('hiss', 'bandpass', [420, 2100, 700], h * 0.3, h * 0.7 + 0.14, 0.95, 1.4, 0.55);
      d.cry([1.1, 1.6, 1.2], h * 0.4, 0.18, 0.38);
    },
    wing: (d, h) => {
      wing(d, 0, h + 0.16, 1.1, 300);
      d.cry([1.2, 1.5, 1.2], h * 0.5, 0.13, 0.3);
    },
    step: (d, h) => {
      d.air('hiss', 'bandpass', [520, 2300, 900], 0, h + 0.1, 0.85, 1.6, 0.7);
      wing(d, h * 0.5, 0.22, 0.4, 360);
    },
    scrape: (d, h) => {
      d.air('hiss', 'bandpass', [2600, 5600, 3000], 0, h + 0.1, 0.7, 3.4, 0.75);
    },
    whirl: (d, h) => {
      d.air('hiss', 'bandpass', [2000, 4600, 2600], 0, h * 0.9, 0.4, 3.4, 0.6);
      wing(d, h * 0.1, h * 0.6, 0.7, 260);
      wing(d, h * 0.6, h * 0.4 + 0.2, 1.2, 330);
      d.cry([1.1, 1.8, 1.4], h * 0.5, 0.22, 0.44);
    },
    /** silence, then the beak */
    pierce: (d, h) => {
      d.tone('sine', 1568, 1568, 0, h * 0.8, 0.05, h * 0.5);
      d.air('hiss', 'bandpass', [1400, 6400, 1600], h * 0.62, h * 0.38 + 0.1, 1.2, 1.8, 0.6);
      d.cry([1.5, 2.1, 1.5], h * 0.75, 0.18, 0.48);
    },
    super: (d, h) => {
      d.air('hiss', 'highpass', [4200, 7600], 0, h, 0.4, 0.8, 0.95);
      [392, 587, 784, 1175].forEach((f, i) => d.tone('sine', f, f * 1.5, i * h * 0.1, h * 0.85, 0.1, h * 0.6));
      d.cry([0.9, 1.3, 1.7], h * 0.2, h * 0.7, 0.42);
      for (let i = 0; i < 7; i++) {
        const t = h + i * 6 * TICK;
        d.air('hiss', 'bandpass', [2400, 6200, 2200], t - 0.02, 0.07, 0.85, 2, 0.4);
        ring(d, 1175 * 1.122 ** i, t, 0.14, 0.09);
      }
    },
    comet: (d, h) => {
      wing(d, 0, h * 0.6, 0.9, 240);
      wing(d, h * 0.5, h * 0.5, 0.8, 300);
      [784, 988, 1318].forEach((f, i) => d.tone('sine', f * 0.5, f, i * h * 0.12, h * 0.8, 0.09, h * 0.6));
      d.cry([1, 1.6, 1.9], h * 0.25, h * 0.7, 0.44);
    },
  },
  blows: {
    heavy: 'kick',
    low: 'kick',
    sweep: 'kick',
    lift: 'kick',
    airHeavy: 'kick',
    dive: 'kick',
    lunge: 'kick',
    step: 'kick',
    scrape: 'kick',
    throw: 'body',
    crown: 'body',
    rise: 'body',
    finale: 'body',
  },
  sounds: {
    ...fuss.crane,
    /** grip, yank */
    shot: (d) => {
      wing(d, 0, 0.2, 0.7, 480);
      d.air('hiss', 'bandpass', [1800, 6200, 4200], 0, 0.34, 0.6, 3, 0.2);
      ring(d, 1760, 0, 0.4, 0.2);
      ring(d, 2637, 0.03, 0.25, 0.08);
      d.cry([1.1, 1.5, 1.3], 0, 0.14, 0.3);
    },
    /** a feather out of the white rain */
    bolt: (d) => {
      d.air('hiss', 'bandpass', [5200, 1700], 0, 0.14, 0.6, 3, 0.1);
      ring(d, 1568 * (1 + Math.floor(Math.random() * 4) * 0.1225), 0, 0.3, 0.15);
    },
    /** the pillar: a deep crack under the floor, then the whole height of it rings */
    rise: (d) => {
      d.tone('sine', 118, 34, 0, 0.4, 0.95);
      crack(d, 0, 1, 2800);
      d.air('stone', 'bandpass', [2400, 1200], 0, 0.5, 1.1, 0.8, 0.08);
      [392, 587, 784, 1175].forEach((f, i) => ring(d, f, i * 0.022, 0.75 - i * 0.1, 0.2 - i * 0.03));
      d.air('hiss', 'bandpass', [900, 5200, 2600], 0, 0.3, 0.5, 1.6, 0.5);
    },
    shatter: (d) => {
      crack(d, 0, 0.7, 3000);
      for (let i = 0; i < 7; i++) ring(d, 1200 + Math.random() * 2600, i * 0.028 + Math.random() * 0.02, 0.18, 0.08);
      d.air('stone', 'highpass', [3000, 2000], 0, 0.45, 0.8, 0.8, 0.04);
    },
    jump: (d) => {
      wing(d, 0, 0.26, 0.55);
      d.tone('sine', 150, 250, 0, 0.08, 0.16);
    },
    land: (d) => {
      d.tone('sine', 120, 56, 0, 0.08, 0.3);
      wing(d, 0, 0.16, 0.28, 420);
      ring(d, 2100, 0.005, 0.07, 0.05);
    },
    dive: (d) => {
      d.tone('sine', 150, 38, 0, 0.3, 0.95);
      crack(d, 0, 0.9, 3000);
      [659, 988, 1318].forEach((f, i) => ring(d, f, i * 0.015, 0.4, 0.14));
      d.air('stone', 'highpass', [2400, 1500], 0.02, 0.5, 0.8, 0.8, 0.05);
    },
    /** claws on ice: one long clean stroke */
    dash: (d) => {
      d.air('hiss', 'bandpass', [2600, 5200, 3400], 0, 0.24, 0.4, 3.4, 0.3);
      d.air('hiss', 'bandpass', [500, 1500, 700], 0, 0.22, 0.35, 1.3, 0.4);
      ring(d, 2400, 0, 0.06, 0.05);
    },
    backdash: (d) => {
      wing(d, 0, 0.22, 0.5, 380);
      d.air('hiss', 'bandpass', [4200, 2600], 0.14, 0.16, 0.32, 3.2, 0.3);
      d.tone('sine', 124, 60, 0.24, 0.06, 0.24);
    },
    fall: (d) => {
      d.tone('sine', 126, 38, 0, 0.2, 0.75);
      wing(d, 0.02, 0.3, 0.5, 260);
      d.air('hiss', 'lowpass', [1400, 150], 0, 0.16, 0.5, 0.9, 0.02);
      d.tone('sine', 112, 48, 0.2, 0.09, 0.26);
    },
    throw: (d) => {
      d.air('hiss', 'bandpass', [2400, 800], 0, 0.06, 0.6, 2, 0.03);
      wing(d, 0.04, 0.34, 0.8, 260);
      d.tone('triangle', 230, 110, 0, 0.1, 0.4);
      d.cry([1, 1.3, 1.1], 0.05, 0.2, 0.3);
    },
    /** Ascension of the crane: water drops in a cave, a glass choir, the ice breaks, and then wings. */
    ascend: (d) => {
      [
        [0.02, 880],
        [0.3, 988],
        [0.54, 1175],
        [0.74, 1318],
        [0.9, 1480],
      ].forEach(([t, f]) => {
        ring(d, f, t, 0.5, 0.13 + t * 0.08);
        d.tone('sine', 70, 38, t, 0.16, 0.4 + t * 0.3);
      });
      for (const t of [0.27, 0.53, 0.77, 0.92]) crack(d, t, 0.3 + t * 0.4, 3200);
      d.air('hiss', 'bandpass', [400, 5200], 0.1, 0.92, 0.45, 2.4, 0.97);
      [196, 247, 294, 392].forEach((f, i) => {
        d.tone('sine', f, f * 2, 0.18 + i * 0.09, 0.9 - i * 0.09, 0.13, 0.6);
        d.tone('triangle', f * 1.006, f * 2.01, 0.18 + i * 0.09, 0.9 - i * 0.09, 0.07, 0.6);
      });
      d.tone('sine', 140, 30, 1.03, 0.8, 1.1);
      crack(d, 1.03, 1, 2600);
      d.air('stone', 'highpass', [2800, 1600], 1.04, 0.8, 0.9, 0.8, 0.04);
      d.cry([1.1, 1.8, 1.5], 1.05, 0.8, 0.55);
      [392, 494, 587, 784, 1175, 1568].forEach((f, i) => ring(d, f, 1.03 + i * 0.02, 1.4 - i * 0.12, 0.15 - i * 0.014));
      for (const [t, v] of [
        [1.05, 0.8],
        [1.36, 0.55],
        [1.62, 0.42],
      ])
        wing(d, t, 0.3, v, 260);
      d.tone('sine', 116, 44, 1.86, 0.18, 0.5);
      ring(d, 1760, 1.87, 0.4, 0.08);
    },
    /** hush: everything stops but the ice; pass: one line; crack: it starts to give; lift: wings */
    hush: (d) => {
      d.tone('sine', 52, 38, 0, 1.4, 0.6, 0.2);
      [784, 1175, 1760].forEach((f, i) => ring(d, f, 0.04 + i * 0.11, 1.2, 0.1));
      d.air('hiss', 'bandpass', [600, 2600, 900], 0, 0.9, 0.3, 3, 0.3);
      d.air('stone', 'highpass', [3600, 2600], 0.1, 0.9, 0.3, 0.8, 0.4);
    },
    pass: (d) => {
      d.air('hiss', 'highpass', [7600, 4200], 0, 0.09, 0.9, 0.7, 0.02);
      d.tone('sine', 3136, 3120, 0, 1.1, 0.11, 0.002);
      d.tone('sine', 4699, 4680, 0.004, 0.7, 0.05, 0.002);
      d.air('hiss', 'bandpass', [5200, 900], 0, 0.2, 0.6, 1.6, 0.03);
    },
    crack: (d) => {
      crack(d, 0, 0.9, 2600 + Math.random() * 900);
      ring(d, 900 + Math.random() * 700, 0, 0.2, 0.14);
      d.tone('sine', 150, 70, 0, 0.07, 0.35);
    },
    lift: (d) => {
      wing(d, 0, 0.26, 1, 230);
      d.tone('sine', 84, 60, 0.05, 0.14, 0.3);
    },
    crash: (d) => {
      d.tone('sine', 150, 26, 0, 1.2, 1.2);
      crack(d, 0, 1, 2400);
      crack(d, 0.05, 0.8, 3400);
      d.air('stone', 'highpass', [2600, 1500], 0, 1.4, 1.3, 0.7, 0.03);
      d.air('hiss', 'lowpass', [7200, 120], 0, 0.9, 0.8, 0.9, 0.01);
      for (let i = 0; i < 12; i++) ring(d, 700 + Math.random() * 2800, 0.03 + i * 0.055, 0.5, 0.09);
    },
    slam: slam(0.4),
  },
};
