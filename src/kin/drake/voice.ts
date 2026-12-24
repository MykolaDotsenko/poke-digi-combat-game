import { TICK, crash, slam } from '../../audio/foley';
import { fuss } from '../../audio/fuss';
import type { Voice } from '../../audio/voice';

export const drake: Voice = {
  throat: { kind: 'growl', pitch: 62, length: 1, breath: 0.9 },
  root: 50,
  loud: 1.15,
  plain: 'fist',
  gain: [1.3, 1.3],
  stomp: 'front',
  guarded(d, k) {
    d.tone('triangle', 640, 520, 0, 0.16, 0.42 * k);
    d.tone('triangle', 1010, 900, 0.003, 0.1, 0.22 * k);
    d.air('stone', 'bandpass', [2000, 1200], 0, 0.07, 0.6 * k, 1, 0.02);
    d.tone('sine', 120, 48, 0, 0.14, 0.6 * k);
  },
  pain(d, k) {
    d.cry([1.5, 1.2 + k * 0.2, 0.7], 0.02, 0.26 + k * 0.16, 0.22 + k * 0.26);
  },
  /** `h` = seconds from the start of the move to the moment it can land: every swing is loudest there. */
  swings: {
    light: (d, h) => {
      d.air('hiss', 'bandpass', [420, 1500, 800], 0, h + 0.09, 0.75, 1.5, 0.7);
    },
    light2: (d, h) => {
      d.air('hiss', 'bandpass', [360, 1250, 600], 0, h + 0.1, 0.85, 1.4, 0.7);
      d.cry([1.3, 1.5, 1.1], h * 0.5, 0.12, 0.26);
    },
    low: (d, h) => {
      d.air('hiss', 'bandpass', [600, 1200, 500], 0, h + 0.09, 0.75, 1.6, 0.7);
    },
    heavy: (d, h) => {
      d.air('hiss', 'bandpass', [160, 1000, 300], 0, h + 0.16, 1.25, 1.1, h / (h + 0.16));
      d.tone('sine', 70, 120, 0, h + 0.08, 0.3, h);
      d.cry([1, 1.6, 1.1], h * 0.25, 0.32, 0.55);
    },
    lift: (d, h) => {
      d.air('hiss', 'bandpass', [200, 1500, 900], 0, h + 0.18, 1.15, 1.2, h / (h + 0.18));
      d.cry([0.9, 1.9, 1.6], h * 0.3, 0.32, 0.5);
    },
    // The tail: slow, fast, and the crack at its very tip.
    sweep: (d, h) => {
      d.air('hiss', 'bandpass', [140, 480, 300], 0, h * 0.75, 0.8, 1.3, 0.8);
      d.air('hiss', 'bandpass', [300, 2400, 500], h * 0.5, h * 0.5 + 0.14, 1.15, 1.2, (h * 0.5) / (h * 0.5 + 0.14));
      d.air('hiss', 'highpass', [5200, 2400], h, 0.035, 0.85, 0.8, 0.02);
      d.air('stone', 'highpass', [700, 1500], h * 0.7, 0.3, 0.45, 0.7, 0.35);
      d.cry([0.9, 1.3, 1], h * 0.3, 0.28, 0.32);
    },
    // Hooves on stone, each heavier than the last, and breath between them.
    rush: (d, h) => {
      d.air('stone', 'bandpass', [900, 600], 0, 0.16, 0.7, 0.8, 0.1);
      for (let i = 0; i < 3; i++) {
        const t = h * 0.45 + i * 0.075;
        d.tone('sine', 120 + i * 8, 46, t, 0.11, 0.4 + i * 0.14);
        d.air('hiss', 'lowpass', [900, 240], t, 0.06, 0.35 + i * 0.1, 1, 0.05);
      }
      d.air('hiss', 'bandpass', [180, 900, 420], h * 0.4, h * 0.6 + 0.24, 0.9, 1.1, 0.6);
      d.cry([0.8, 1.25, 1], h * 0.2, 0.5, 0.55);
    },
    // Up without a sound but breath. The floor answers in `BOOMS`.
    rise: (d, h) => {
      d.air('hiss', 'bandpass', [240, 700, 500], 0, h * 0.7, 0.4, 1.8, 0.8);
      d.cry([0.7, 1.1, 0.8], h * 0.1, h, 0.4);
    },
    // The furnace draws breath and begins to rumble.
    shot: (d, h) => {
      d.air('hiss', 'bandpass', [240, 1900], 0, h, 0.7, 2.2, 0.92);
      d.air('fire', 'lowpass', [260, 1300], 0, h + 0.02, 0.9, 0.8, 0.9);
      d.tone('sine', 44, 96, 0, h, 0.45, h * 0.9);
    },
    airLight: (d, h) => {
      d.air('hiss', 'bandpass', [500, 1600, 800], 0, h + 0.09, 0.7, 1.5, 0.7);
    },
    airHeavy: (d, h) => {
      d.air('hiss', 'bandpass', [220, 1200, 400], 0, h + 0.15, 1.15, 1.2, h / (h + 0.15));
      d.cry([1.1, 1.6, 1.2], h * 0.3, 0.3, 0.5);
    },
    // One roar of flame for every turn of the wheel: 360 degrees at 31 a tick.
    dive: (d, h) => {
      d.air('hiss', 'bandpass', [260, 800, 400], 0, h, 0.6, 1.4, 0.7);
      const turn = (360 / 31) * TICK;
      for (let i = 0; i < 4; i++) {
        d.air('fire', 'bandpass', [300, 1500, 420], h - 0.08 + i * turn, turn * 1.15, 1.5, 0.7, 0.45);
        d.air('hiss', 'bandpass', [260, 900, 300], h - 0.08 + i * turn, turn, 0.55, 1.2, 0.45);
      }
      d.cry([1.4, 1.2, 0.8], h - 0.05, 0.5, 0.45);
    },
    // Two fists: a creak of plates on the way up, the whole weight on the way down.
    crown: (d, h) => {
      d.air('stone', 'bandpass', [900, 1500], 0, h * 0.6, 0.4, 0.8, 0.5);
      d.tone('sine', 52, 88, 0, h * 0.8, 0.3, h * 0.6);
      d.air('hiss', 'bandpass', [1500, 220], h * 0.72, h * 0.28 + 0.14, 1.35, 1, 0.5);
      d.cry([0.9, 1.7, 1], h * 0.55, 0.36, 0.6);
    },
    trick: (d, h) => {
      d.air('hiss', 'bandpass', [260, 2100], 0, h, 0.7, 2.2, 0.92);
      d.air('fire', 'lowpass', [700, 2600, 500], h - 0.02, 0.46, 1.7, 0.7, 0.12);
      d.air('hiss', 'bandpass', [1200, 420], h, 0.4, 0.6, 0.8, 0.1);
      d.tone('sawtooth', 78, 56, h, 0.4, 0.14, 0.02);
      d.cry([1.1, 1.4, 0.9], h, 0.42, 0.5);
    },
    elbow: (d, h) => {
      d.air('hiss', 'bandpass', [260, 1300, 480], 0, h + 0.1, 1, 1.3, 0.75);
      d.cry([1.2, 1.5, 1.1], h * 0.5, 0.16, 0.36);
    },
    butt: (d, h) => {
      d.air('hiss', 'bandpass', [420, 260], 0, h * 0.6, 0.4, 1.6, 0.8);
      d.air('hiss', 'bandpass', [260, 1500, 360], h * 0.55, h * 0.45 + 0.13, 1.2, 1.1, 0.5);
      d.cry([0.9, 1.6, 1.2], h * 0.5, 0.26, 0.52);
    },
    stamp: (d, h) => {
      d.air('hiss', 'bandpass', [300, 900, 300], 0, h, 0.6, 1.4, 0.8);
      d.tone('sine', 125, 36, h, 0.26, 0.9);
      d.air('stone', 'bandpass', [1300, 600], h, 0.2, 0.75, 0.8, 0.04);
    },
    tail: (d, h) => {
      d.air('hiss', 'bandpass', [160, 620, 380], 0, h * 0.7, 0.8, 1.3, 0.8);
      d.air('hiss', 'bandpass', [380, 2900, 600], h * 0.5, h * 0.5 + 0.13, 1.2, 1.2, 0.5);
      d.air('hiss', 'highpass', [5600, 2600], h, 0.035, 0.95, 0.8, 0.02);
      d.cry([1, 1.5, 1.1], h * 0.35, 0.28, 0.42);
    },
    blast: (d, h) => {
      d.air('fire', 'lowpass', [300, 1700], 0, h, 1, 0.8, 0.92);
      d.tone('sine', 48, 110, 0, h, 0.4, h * 0.9);
      d.air('fire', 'bandpass', [2400, 380], h - 0.01, 0.34, 1.7, 0.6, 0.06);
      d.tone('sine', 150, 30, h, 0.4, 0.9);
      d.cry([1.1, 1.8, 1.1], h * 0.55, 0.4, 0.62);
    },
    lunge: (d, h) => {
      for (let i = 0; i < 2; i++) {
        d.tone('sine', 130 + i * 10, 44, i * h * 0.45, 0.12, 0.5 + i * 0.2);
        d.air('stone', 'bandpass', [1200, 600], i * h * 0.45, 0.1, 0.5, 0.8, 0.05);
      }
      d.air('hiss', 'bandpass', [200, 1100, 320], h * 0.4, h * 0.6 + 0.16, 1.2, 1.1, 0.6);
      d.cry([1, 1.5, 1.1], h * 0.4, 0.32, 0.55);
    },
    super: (d, h) => {
      d.air('fire', 'lowpass', [180, 2400], 0, h, 1.5, 0.8, 0.95);
      d.tone('sine', 36, 104, 0, h, 0.7, h * 0.9);
      [110, 164.8, 220].forEach((f, i) => d.tone('triangle', f, f * 1.5, i * h * 0.1, h * 0.85, 0.12, h * 0.6));
      d.cry([0.7, 1, 1.5], h * 0.1, h * 0.85, 0.5);
    },
    comet: (d, h) => {
      d.air('hiss', 'bandpass', [240, 1600], 0, h, 0.7, 1.8, 0.9);
      d.cry([0.8, 1.3, 1.7], h * 0.1, h * 0.8, 0.6);
      d.tone('sine', 900, 90, h, 0.42, 0.22, 0.02);
      d.air('fire', 'bandpass', [1700, 420], h, 0.5, 1.6, 0.6, 0.3);
    },
    crater: (d) => {
      d.cry([1.2, 1, 0.7], 0.05, 0.5, 0.6);
    },
    throw: (d, h) => {
      d.air('hiss', 'bandpass', [400, 1100, 700], 0, h + 0.07, 0.55, 1.7, 0.7);
    },
  },
  blows: {
    sweep: 'tail',
    rush: 'horn',
    lift: 'horn',
    rise: 'body',
    dive: 'body',
    throw: 'body',
    finale: 'body',
    trick: 'body',
    lunge: 'horn',
    butt: 'horn',
    tail: 'tail',
    stamp: 'body',
    blast: 'body',
    comet: 'body',
    crater: 'body',
  },
  sounds: {
    ...fuss.drake,
    /** the stomp and the four fangs of stone that follow it */
    rise: (d) => {
      d.tone('sine', 120, 26, 0, 0.55, 1.1);
      d.tone('triangle', 74, 30, 0.004, 0.3, 0.6);
      d.air('hiss', 'lowpass', [2600, 130], 0, 0.26, 0.8, 0.9, 0.01);
      d.air('stone', 'bandpass', [1500, 700], 0.02, 0.85, 1.3, 0.6, 0.04);
      for (let i = 0; i < 4; i++) {
        const t = 0.035 + i * 0.024 * 1.7;
        d.tone('triangle', 210 - i * 26, 70, t, 0.1, 0.42);
        d.air('stone', 'bandpass', [2200 - i * 330, 800], t, 0.13, 0.7, 0.9, 0.05);
      }
    },
    dive: (d) => {
      d.tone('sine', 105, 23, 0, 0.8, 1.25);
      d.tone('triangle', 66, 28, 0.006, 0.42, 0.7);
      d.air('hiss', 'lowpass', [3800, 100], 0, 0.42, 0.9, 0.9, 0.01);
      d.air('stone', 'bandpass', [1300, 600], 0.03, 1, 1.4, 0.6, 0.05);
      d.air('fire', 'lowpass', [2200, 260], 0.01, 0.8, 1.5, 0.7, 0.06);
    },
    ascend: (d) => {
      for (const t of [0.02, 0.3, 0.54, 0.74, 0.9]) {
        d.tone('sine', 62, 30, t, 0.2, 0.7 + t * 0.3);
        d.tone('sine', 50, 28, t + 0.11, 0.14, 0.4);
      }
      for (const t of [0.27, 0.53, 0.77, 0.92]) {
        d.air('fire', 'bandpass', [420, 1500, 400], t, 0.34, 0.9, 0.6, 0.2);
        d.air('stone', 'bandpass', [1300, 700], t, 0.3, 0.5, 0.7, 0.05);
      }
      d.air('fire', 'lowpass', [200, 2200], 0.1, 0.92, 1.1, 0.8, 0.97);
      [146.8, 185, 220, 293.7].forEach((f, i) => {
        d.tone('sawtooth', f * 0.5, f, 0.18 + i * 0.09, 0.9 - i * 0.09, 0.035, 0.6);
        d.tone('triangle', f * 0.5, f * 1.004, 0.18 + i * 0.09, 0.9 - i * 0.09, 0.12, 0.6);
      });
      d.tone('sine', 110, 23, 1.03, 1, 1.25);
      d.air('hiss', 'lowpass', [4200, 130], 1.03, 0.55, 0.9, 0.8, 0.01);
      d.air('fire', 'bandpass', [600, 1700, 380], 1.03, 1, 1.5, 0.6, 0.06);
      d.cry([1, 1.8, 1.1], 1.05, 0.95, 0.8);
      // A hammer on the anvil of dawn.
      [587.3, 1245, 1890].forEach((f, i) => d.tone('triangle', f, f * 0.995, 1.03, 0.9 - i * 0.22, 0.17 - i * 0.045, 0.002));
      [146.8, 220, 293.7, 370, 440].forEach((f, i) => d.tone('triangle', f, f, 1.03 + i * 0.02, 1.3 - i * 0.1, 0.12, 0.01));
      for (const [t, v] of [
        [1.06, 0.85],
        [1.42, 0.55],
      ])
        d.air('hiss', 'bandpass', [170, 1000, 280], t, 0.34, v, 1.1, 0.4);
      d.tone('sine', 95, 28, 1.86, 0.4, 0.95);
      d.air('stone', 'bandpass', [1400, 700], 1.87, 0.4, 0.7, 0.7, 0.05);
      d.air('hiss', 'lowpass', [1500, 160], 1.86, 0.22, 0.6, 0.9, 0.02);
    },
    /** the small sun leaves his hands and rolls away over the stone */
    sun: (d) => {
      d.tone('sine', 130, 24, 0, 1, 1.2);
      d.tone('triangle', 72, 32, 0.005, 0.5, 0.6);
      d.air('hiss', 'lowpass', [4600, 200], 0, 0.45, 0.9, 0.9, 0.01);
      d.air('fire', 'bandpass', [420, 1300, 300], 0, 1.7, 1.25, 0.6, 0.12);
      d.air('stone', 'bandpass', [900, 500], 0.05, 1.3, 0.7, 0.7, 0.2);
      d.cry([1.3, 1.8, 0.7], 0, 0.8, 0.8);
    },
    crater: (d) => {
      d.tone('sine', 112, 20, 0, 1.3, 1.35);
      d.tone('triangle', 66, 24, 0.005, 0.7, 0.8);
      d.air('hiss', 'lowpass', [6200, 90], 0, 0.8, 1, 0.9, 0.01);
      d.air('stone', 'bandpass', [1600, 500], 0.02, 1.4, 1.5, 0.6, 0.04);
      d.air('fire', 'bandpass', [700, 1500, 280], 0.02, 1.2, 1.7, 0.6, 0.08);
      for (let i = 0; i < 4; i++) d.tone('triangle', 190 - i * 22, 66, 0.06 + i * 0.05, 0.1, 0.36);
    },
    jump: (d) => {
      d.tone('sine', 110, 54, 0, 0.14, 0.42);
      d.air('stone', 'bandpass', [900, 1700], 0, 0.12, 0.24, 0.8, 0.1);
      d.air('hiss', 'bandpass', [260, 1100, 420], 0.02, 0.26, 0.5, 1.2, 0.4);
    },
    dash: (d) => {
      d.tone('sine', 104, 46, 0, 0.13, 0.45);
      d.tone('sine', 96, 44, 0.13, 0.12, 0.36);
      d.air('hiss', 'bandpass', [240, 1300, 380], 0, 0.27, 0.6, 1.2, 0.4);
      d.air('stone', 'bandpass', [1200, 700], 0.13, 0.1, 0.2, 0.8, 0.1);
    },
    backdash: (d) => {
      d.tone('sine', 88, 40, 0.05, 0.16, 0.42);
      d.air('stone', 'bandpass', [700, 1500, 600], 0.04, 0.22, 0.42, 0.8, 0.4);
      d.tone('sine', 100, 42, 0.23, 0.14, 0.46);
    },
    fall: (d) => {
      d.tone('sine', 98, 25, 0, 0.42, 1.05);
      d.tone('triangle', 62, 30, 0.004, 0.2, 0.4);
      d.air('hiss', 'lowpass', [1600, 90], 0, 0.3, 0.8, 0.9, 0.01);
      d.air('stone', 'bandpass', [1300, 700], 0.02, 0.42, 0.6, 0.7, 0.04);
    },
    land: (d) => {
      d.tone('sine', 96, 36, 0, 0.16, 0.55);
      d.air('hiss', 'lowpass', [900, 160], 0, 0.12, 0.45, 0.9, 0.03);
      d.air('stone', 'bandpass', [1400, 900], 0.01, 0.18, 0.22, 0.8, 0.05);
    },
    shot: (d) => {
      d.tone('sine', 150, 36, 0, 0.5, 0.95);
      d.air('hiss', 'lowpass', [600, 2600, 300], 0, 0.5, 0.8, 0.9, 0.18);
      d.air('fire', 'bandpass', [500, 1500, 420], 0, 0.95, 1.7, 0.6, 0.1);
      d.cry([1.3, 1.7, 0.8], 0, 0.48, 0.7);
    },
    throw: (d) => {
      d.air('hiss', 'bandpass', [1600, 500], 0, 0.07, 0.75, 1.8, 0.03);
      d.tone('triangle', 170, 70, 0, 0.13, 0.65);
      d.air('hiss', 'bandpass', [260, 800, 420], 0.06, 0.28, 0.5, 1.3, 0.5);
      d.cry([0.8, 1.1, 0.9], 0.04, 0.26, 0.42);
    },
    quake: (d) => {
      d.tone('sine', 62, 30, 0, 0.7, 1);
      d.hiss('lowpass', 900, 90, 0, 0.7, 0.9);
    },
    hoist: (d) => {
      d.shout(0.55, 0.75);
      d.tone('sine', 70, 130, 0, 0.3, 0.5);
    },
    inhale: (d) => {
      d.hiss('bandpass', 260, 2300, 0, 0.3, 0.6, 2.2);
      d.tone('sine', 48, 110, 0, 0.3, 0.5);
    },
    breath: (d) => {
      d.shout(0.7, 0.9);
      d.hiss('lowpass', 3400, 700, 0, 0.62, 1);
      d.hiss('bandpass', 700, 380, 0, 0.6, 0.7, 0.8);
      d.tone('sawtooth', 74, 58, 0, 0.6, 0.3);
    },
    slam: slam(0.6),
    crash: (d) => {
      crash(d);
      d.hiss('bandpass', 500, 160, 0.08, 1.1, 0.8, 0.8);
    },
  },
};
