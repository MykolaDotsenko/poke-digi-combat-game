import { crash, slam } from '../../audio/foley';
import { fuss } from '../../audio/fuss';
import type { Voice } from '../../audio/voice';

export const lynx: Voice = {
  throat: { kind: 'growl', pitch: 168, length: 0.8, breath: 1.3 },
  root: 62,
  loud: 1.5,
  plain: 'kick',
  gain: [1.75, 1.5],
  guarded(d, k) {
    d.air('hiss', 'bandpass', [1500, 500], 0, 0.08, 0.7 * k, 1.2, 0.02);
    d.tone('triangle', 330, 150, 0, 0.08, 0.5 * k);
    d.tone('sine', 140, 60, 0, 0.12, 0.5 * k);
  },
  pain(d, k) {
    d.cry([1.9 + k * 0.3, 1.6, 0.9], 0.02, 0.17 + k * 0.16, 0.22 + k * 0.26);
  },
  on: { bolt: 'thunder', dive: 'plunge' },
  /** `h` = seconds from the start of the move to the moment it can land: every swing is loudest there. */
  swings: {
    light: (d, h) => {
      d.air('hiss', 'bandpass', [1500, 4600, 2600], 0, h + 0.07, 0.5, 2, 0.7);
    },
    light2: (d, h) => {
      d.air('hiss', 'bandpass', [1200, 3900, 2100], 0, h + 0.08, 0.55, 1.8, 0.7);
      d.cry([1.5, 1.7, 1.3], h * 0.5, 0.09, 0.2);
    },
    low: (d, h) => {
      d.air('hiss', 'bandpass', [2400, 3400, 1500], 0, h + 0.08, 0.45, 2.2, 0.7);
    },
    // A long leg: wide, dark at first, bright as it passes the ear.
    heavy: (d, h) => {
      d.air('hiss', 'bandpass', [420, 2300, 700], 0, h + 0.13, 1, 1.5, h / (h + 0.13));
      d.cry([1.2, 1.7, 1.25], h * 0.4, 0.2, 0.42);
    },
    // Backflip: two passes, the second one higher.
    lift: (d, h) => {
      d.air('hiss', 'bandpass', [500, 1500, 900], 0, h * 0.9, 0.6, 1.8, 0.6);
      d.air('hiss', 'bandpass', [900, 3300, 1500], h * 0.6, h * 0.4 + 0.16, 0.9, 1.8, 0.45);
      d.cry([1.1, 2.1, 1.7], h * 0.3, 0.2, 0.4);
    },
    // One paw stays, the other draws a circle on the stone.
    sweep: (d, h) => {
      d.air('hiss', 'bandpass', [380, 1700, 500], 0, h + 0.17, 0.95, 1.4, h / (h + 0.17));
      d.air('stone', 'highpass', [1400, 2200], h * 0.35, 0.24, 0.26, 0.7, 0.5);
      d.air('spark', 'highpass', [2600, 4200], h - 0.02, 0.15, 0.4, 0.7, 0.1);
    },
    rush: (d, h) => {
      d.air('spark', 'bandpass', [1500, 5200], 0, h + 0.1, 0.6, 0.9, 0.8);
      d.tone('sawtooth', 130, 780, 0, h + 0.05, 0.07, h);
      d.air('hiss', 'bandpass', [600, 2900, 900], h * 0.35, h * 0.65 + 0.15, 0.85, 1.5, 0.6);
      d.cry([1.3, 2, 1.4], h * 0.5, 0.24, 0.45);
    },
    rise: (d, h) => {
      d.air('hiss', 'bandpass', [350, 3800, 2600], 0, h + 0.3, 0.85, 1.6, h / (h + 0.3));
      d.air('spark', 'highpass', [1800, 6000], h - 0.02, 0.34, 0.6, 0.7, 0.08);
      d.tone('sawtooth', 260, 1500, h - 0.02, 0.26, 0.07, 0.02);
      d.cry([1.2, 2.3, 1.9], h * 0.5, 0.3, 0.48);
    },
    shot: (d, h) => {
      d.air('spark', 'bandpass', [900, 4600], 0, h, 0.55, 1, 0.9);
      d.tone('sawtooth', 100, 420, 0, h, 0.08, h * 0.9);
      d.cry([0.9, 1.3, 1.6], h * 0.3, 0.26, 0.34);
    },
    airLight: (d, h) => {
      d.air('hiss', 'bandpass', [1700, 4200, 2200], 0, h + 0.07, 0.5, 2, 0.7);
    },
    airHeavy: (d, h) => {
      d.air('hiss', 'bandpass', [500, 2600, 900], 0, h + 0.12, 0.95, 1.5, h / (h + 0.12));
      d.cry([1.3, 1.8, 1.4], h * 0.4, 0.18, 0.36);
    },
    // Over once, then straight down: the pitch falls with her.
    dive: (d, h) => {
      d.air('hiss', 'bandpass', [900, 2500, 900], 0, 0.075, 0.6, 2, 0.5);
      d.air('hiss', 'bandpass', [1000, 3000, 1200], 0.07, 0.08, 0.7, 2, 0.5);
      d.tone('sawtooth', 2900, 420, h, 0.5, 0.1, 0.01);
      d.air('spark', 'highpass', [5200, 1600], h, 0.55, 0.75, 0.7, 0.05);
      d.air('hiss', 'bandpass', [3600, 700], h, 0.5, 0.6, 1.4, 0.1);
      d.cry([2.2, 1.9, 1.4], h, 0.34, 0.45);
    },
    // The heel climbs in silence and falls like an axe.
    crown: (d, h) => {
      d.air('hiss', 'bandpass', [420, 900], 0, h * 0.7, 0.35, 2, 0.8);
      d.air('hiss', 'bandpass', [3400, 620], h * 0.72, h * 0.28 + 0.1, 1.05, 1.6, 0.5);
      d.cry([1.2, 1.9, 1.3], h * 0.55, 0.24, 0.42);
    },
    trick: (d, h) => {
      d.air('spark', 'highpass', [3200, 6200], 0, h, 0.5, 0.8, 0.95);
      d.tone('sawtooth', 90, 1300, 0, h, 0.06, h * 0.95);
      d.air('hiss', 'bandpass', [700, 6200, 1800], h - 0.01, 0.17, 1, 1.6, 0.5);
      d.tone('sawtooth', 2600, 260, h, 0.16, 0.12);
      d.cry([1.7, 2.2, 1.5], h * 0.8, 0.18, 0.36);
    },
    // Strings: short breaths, every one a step higher than the last.
    knee: (d, h) => {
      d.air('hiss', 'bandpass', [600, 1900, 800], 0, h + 0.08, 0.8, 1.6, 0.7);
      d.cry([1.4, 1.9, 1.5], h * 0.5, 0.11, 0.32);
    },
    flick: (d, h) => {
      d.air('hiss', 'bandpass', [1300, 3000, 1100], 0, h + 0.07, 0.65, 2, 0.7);
      d.air('spark', 'highpass', [3000, 4600], h - 0.02, 0.1, 0.3, 0.7, 0.1);
    },
    hook: (d, h) => {
      d.air('hiss', 'bandpass', [420, 1100, 600], 0, h * 0.7, 0.55, 1.6, 0.7);
      d.air('hiss', 'bandpass', [600, 3200, 800], h * 0.55, h * 0.45 + 0.15, 1.1, 1.5, 0.5);
      d.cry([1.3, 2.2, 1.6], h * 0.45, 0.22, 0.46);
    },
    fang: (d, h) => {
      d.air('spark', 'highpass', [1800, 5800], 0, h, 0.55, 0.8, 0.92);
      d.tone('sawtooth', 110, 860, 0, h, 0.08, h * 0.9);
      d.air('hiss', 'bandpass', [800, 4200, 900], h - 0.03, 0.18, 1.05, 1.4, 0.3);
      d.tone('sine', 190, 52, h, 0.22, 0.5);
      d.cry([1.5, 2.4, 1.7], h * 0.6, 0.28, 0.5);
    },
    lunge: (d, h) => {
      d.air('hiss', 'bandpass', [900, 2100, 700], 0, h + 0.2, 0.8, 1.4, h / (h + 0.2));
      d.air('stone', 'highpass', [1300, 2600], h * 0.6, 0.32, 0.4, 0.7, 0.2);
      d.air('spark', 'highpass', [2800, 4400], h, 0.24, 0.35, 0.7, 0.1);
    },
    super: (d, h) => {
      d.tone('sawtooth', 80, 960, 0, h, 0.12, h * 0.95);
      d.air('spark', 'highpass', [1600, 6400], 0, h, 0.8, 0.7, 0.95);
      d.tone('sine', 60, 130, 0, h, 0.4, h * 0.9);
      d.cry([0.8, 1.4, 2.2], h * 0.15, h * 0.85, 0.5);
      d.air('hiss', 'bandpass', [900, 5200, 1800], h - 0.02, 0.2, 1, 1.4, 0.4);
      d.cry([1.8, 2.4, 1.6], h, 0.3, 0.5);
    },
    comet: (d, h) => {
      d.air('spark', 'highpass', [2000, 6000], 0, h, 0.7, 0.7, 0.95);
      [440, 659, 988].forEach((f, i) => d.tone('triangle', f * 0.5, f, i * h * 0.12, h * 0.8, 0.1, h * 0.6));
      d.cry([1.1, 1.8, 2.1], h * 0.2, h * 0.75, 0.48);
    },
    throw: (d, h) => {
      d.air('hiss', 'bandpass', [900, 2200, 1400], 0, h + 0.06, 0.4, 2, 0.7);
    },
  },
  blows: {
    light: 'claw',
    light2: 'claw',
    low: 'claw',
    airLight: 'claw',
    throw: 'body',
    finale: 'claw',
    trick: 'claw',
    super: 'claw',
    fang: 'body',
  },
  sounds: {
    ...fuss.lynx,
    dive: (d) => {
      d.tone('sine', 170, 42, 0, 0.22, 0.85);
      d.air('hiss', 'bandpass', [3800, 900], 0, 0.09, 0.8, 1, 0.02);
      d.air('spark', 'highpass', [2200, 4600], 0.01, 0.5, 0.85, 0.7, 0.04);
      d.tone('sawtooth', 1500, 110, 0, 0.2, 0.1);
    },
    /** Ascension: heartbeats and a rising choir, the break at 1.03 s, wings, and the landing at 1.86 s. */
    ascend: (d) => {
      for (const t of [0.02, 0.3, 0.54, 0.74, 0.9]) {
        d.tone('sine', 78, 40, t, 0.16, 0.5 + t * 0.3);
        d.tone('sine', 62, 36, t + 0.1, 0.12, 0.3);
      }
      // Lightning answers four times on its way in.
      for (const t of [0.27, 0.53, 0.77, 0.92]) {
        d.air('spark', 'highpass', [2400, 5200], t, 0.22, 0.4 + t * 0.3, 0.7, 0.03);
        d.air('hiss', 'bandpass', [3200, 700], t, 0.1, 0.4, 1, 0.03);
      }
      d.air('hiss', 'bandpass', [260, 3400], 0.1, 0.92, 0.5, 2, 0.97);
      [220, 277.2, 329.6, 440].forEach((f, i) => {
        d.tone('triangle', f * 0.5, f, 0.18 + i * 0.09, 0.9 - i * 0.09, 0.11, 0.6);
        d.tone('sine', f * 0.5 * 1.006, f * 1.006, 0.18 + i * 0.09, 0.9 - i * 0.09, 0.1, 0.6);
      });
      d.tone('sine', 150, 30, 1.03, 0.8, 1.1);
      d.air('hiss', 'lowpass', [6000, 240], 1.03, 0.5, 0.8, 0.8, 0.01);
      d.air('spark', 'highpass', [1800, 5600], 1.04, 0.8, 0.75, 0.7, 0.03);
      d.cry([1.3, 2.3, 1.7], 1.05, 0.75, 0.6);
      [440, 554.4, 659.3, 880, 1318.5].forEach((f, i) => {
        d.tone('triangle', f, f, 1.03 + i * 0.018, 1.3 - i * 0.12, 0.13 - i * 0.012, 0.01);
        d.tone('sine', f * 2.003, f * 2, 1.03 + i * 0.018, 0.7, 0.035, 0.01);
      });
      for (const [t, v] of [
        [1.05, 0.75],
        [1.36, 0.5],
        [1.62, 0.4],
      ])
        d.air('hiss', 'bandpass', [240, 1500, 380], t, 0.27, v, 1.2, 0.4);
      d.tone('sine', 120, 44, 1.86, 0.18, 0.5);
      d.air('hiss', 'bandpass', [1200, 400], 1.86, 0.14, 0.4, 1, 0.04);
    },
    /** one bolt of the hail */
    bolt: (d) => {
      d.tone('sawtooth', 2700, 300, 0, 0.13, 0.15);
      d.air('spark', 'highpass', [2600, 5600], 0, 0.24, 0.85, 0.7, 0.03);
      d.air('hiss', 'bandpass', [4200, 1100], 0, 0.1, 0.5, 1.3, 0.1);
    },
    /** up, over and away: fur and air for her, weight and stone for him */
    jump: (d) => {
      d.tone('sine', 190, 420, 0, 0.09, 0.16);
      d.air('hiss', 'bandpass', [600, 2400, 1100], 0, 0.2, 0.42, 1.6, 0.4);
    },
    dash: (d) => {
      d.air('stone', 'highpass', [1800, 2600], 0, 0.06, 0.2, 0.7, 0.1);
      d.air('hiss', 'bandpass', [700, 3200, 900], 0.02, 0.22, 0.55, 1.5, 0.4);
      d.tone('sine', 120, 64, 0.17, 0.06, 0.2);
    },
    backdash: (d) => {
      d.air('hiss', 'bandpass', [900, 2600, 1000], 0, 0.26, 0.5, 1.7, 0.45);
      d.tone('sine', 150, 80, 0.11, 0.05, 0.16);
      d.tone('sine', 128, 60, 0.25, 0.06, 0.24);
    },
    /** a light body bounces once, a heavy one does not */
    fall: (d) => {
      d.tone('sine', 140, 44, 0, 0.16, 0.7);
      d.air('hiss', 'lowpass', [1300, 160], 0, 0.14, 0.5, 0.9, 0.02);
      d.tone('sine', 120, 52, 0.18, 0.09, 0.3);
      d.air('hiss', 'bandpass', [1500, 700], 0.18, 0.1, 0.2, 1, 0.05);
    },
    /** she lands on all fours */
    land: (d) => {
      d.tone('sine', 130, 62, 0, 0.06, 0.22);
      d.air('hiss', 'bandpass', [1300, 500], 0, 0.06, 0.24, 1, 0.05);
    },
    shot: (d) => {
      d.tone('sawtooth', 340, 2300, 0, 0.13, 0.16);
      d.tone('square', 1700, 240, 0.02, 0.2, 0.07);
      d.air('spark', 'highpass', [2200, 5600], 0, 0.42, 0.9, 0.7, 0.03);
      d.air('hiss', 'bandpass', [1200, 5200, 3200], 0, 0.22, 0.5, 1.3, 0.3);
      d.cry([1.4, 2, 1.5], 0, 0.24, 0.4);
    },
    throw: (d) => {
      d.air('hiss', 'bandpass', [3000, 900], 0, 0.05, 0.6, 2.2, 0.03);
      d.tone('triangle', 260, 120, 0, 0.09, 0.42);
      d.air('hiss', 'bandpass', [500, 1500, 700], 0.05, 0.22, 0.4, 1.4, 0.5);
      d.cry([1.1, 1.5, 1.2], 0.04, 0.18, 0.34);
    },
    cut: (d) => {
      d.tone('sawtooth', 2600, 300, 0, 0.13, 0.2);
      d.hiss('highpass', 7000, 2400, 0, 0.14, 0.4);
      d.hiss('bandpass', 900, 3600, 0, 0.1, 0.35, 2);
    },
    leap: (d) => {
      d.hiss('bandpass', 300, 2600, 0, 0.4, 0.5, 1.3);
      d.tone('sine', 90, 420, 0, 0.36, 0.4);
    },
    thunder: (d) => {
      d.shout(0.8, 0.95);
      d.hiss('highpass', 5200, 1200, 0, 0.5, 0.75);
      d.tone('sawtooth', 1500, 90, 0, 0.4, 0.26);
      d.tone('sine', 70, 34, 0.05, 0.8, 0.9);
    },
    plunge: (d) => {
      d.tone('sawtooth', 3200, 160, 0, 0.22, 0.24);
      d.hiss('bandpass', 5200, 500, 0, 0.24, 0.6, 1.4);
    },
    roll: (d) => {
      d.hiss('bandpass', 320, 1500, 0, 0.26, 0.5, 1.3);
      d.tone('sine', 120, 260, 0, 0.2, 0.3);
    },
    slam: slam(0.4),
    crash: (d) => {
      crash(d);
      d.hiss('highpass', 6000, 2200, 0, 0.5, 0.5);
      d.tone('sawtooth', 2200, 70, 0, 0.5, 0.22);
    },
  },
};
