import type { Voice } from '../../audio/voice';
import type { Desk } from '../../audio/foley';

/** A knuckle as large as a head on a floor with a cave below it. */
const rap = (d: Desk, at: number, v: number) => {
  d.tone('sine', 118, 41, at, 0.34, 1.05 * v);
  d.tone('triangle', 236, 92, at, 0.1, 0.4 * v);
  d.air('stone', 'lowpass', [900, 260], at, 0.22, 0.8 * v, 0.9, 0.02);
};
const rubble = (d: Desk, at: number, dur: number, v: number) => {
  d.air('stone', 'bandpass', [900, 380], at, dur, 1.2 * v, 0.6, 0.12);
  d.tone('sine', 46, 32, at, dur, 0.5 * v, dur * 0.3);
};

/** He has no words: he growls so low that one feels it first, grinds his teeth, and knocks. */
export const mole: Voice = {
  throat: { kind: 'growl', pitch: 34, length: 1.5, breath: 1.2 },
  root: 37,
  loud: 1.1,
  plain: 'fist',
  gain: [1.4, 1.45],
  guarded(d, k) {
    d.tone('sine', 104, 50, 0, 0.18, 0.7 * k);
    d.air('stone', 'bandpass', [900, 500], 0, 0.1, 0.6 * k, 0.9, 0.03);
  },
  pain(d, k) {
    d.cry([1.5, 1.8, 0.8], 0.02, 0.4 + k * 0.3, 0.3 + k * 0.36);
  },
  swings: {
    // the light climbs up his throat with a rising hum, and then the teeth
    bite: (d, h) => {
      d.tone('sawtooth', 52, 156, 0, h, 0.12, h * 0.8);
      d.tone('sine', 104, 312, 0, h, 0.22, h * 0.8);
      d.cry([0.7, 1.2, 1.5], 0, h, 0.4);
      d.tone('square', 1500, 420, h, 0.05, 0.3);
      d.air('stone', 'highpass', [2400, 1200], h, 0.07, 0.9, 0.9, 0.02);
    },
    swipe: (d, h) => {
      d.air('hiss', 'bandpass', [140, 780, 260], 0, h + 0.16, 1.2, 1.1, h / (h + 0.16));
      d.cry([0.9, 1.3, 1], h * 0.4, 0.3, 0.4);
    },
    kick: (d, h) => {
      d.air('hiss', 'bandpass', [180, 900, 300], 0, h + 0.14, 1.2, 1.1, h / (h + 0.14));
      d.air('stone', 'bandpass', [1000, 500], h, 0.22, 0.7, 0.8, 0.05);
    },
    wave: (d, h) => {
      d.cry([0.7, 1.3, 1], 0.05, h * 0.9, 0.55);
      d.tone('sine', 40, 90, 0, h, 0.4, h * 0.8);
      d.tone('sine', 112, 24, h, 0.7, 1.25);
      rubble(d, h, 1, 0.8);
    },
    knock: () => {},
    // claws rake the floor, four times, and then the avalanche
    rush: (d, h) => {
      for (let i = 0; i < 4; i++) d.air('stone', 'bandpass', [1500, 500], h * (0.2 + i * 0.18), 0.13, 0.8, 0.8, 0.1);
      d.cry([0.8, 1.5, 1.2], h * 0.3, h * 0.8, 0.7);
      for (let i = 0; i < 6; i++) d.tone('sine', 104, 40, h + i * 0.13, 0.14, 0.85);
      rubble(d, h, 0.9, 0.7);
    },
    stuck: (d) => {
      d.cry([1.5, 1.1, 1.6], 0.5, 0.5, 0.45);
      d.cry([1.6, 1.2, 1.7], 1.3, 0.5, 0.4);
    },
    sink: (d, h) => {
      for (let i = 0; i < 3; i++) d.air('stone', 'bandpass', [1300, 420], i * h * 0.3, 0.18, 0.9, 0.7, 0.1);
      rubble(d, h * 0.6, 1.4, 0.9);
    },
    // the crack before he comes up: a rumble that rises
    surface: (d, h) => {
      d.tone('sine', 30, 74, 0, h, 0.9, h * 0.9);
      d.air('stone', 'bandpass', [260, 1100], 0, h, 1.1, 0.7, 0.9);
      for (let i = 0; i < 4; i++) d.air('spark', 'highpass', [1800, 1200], h * (0.1 + i * 0.22), 0.05, 0.5, 0.8, 0.02);
    },
    turn: (d) => d.air('stone', 'lowpass', [600, 260], 0, 0.3, 0.4, 0.8, 0.3),
    gorge: (d) => {
      d.tone('sine', 160, 44, 0, 0.7, 0.9);
      d.cry([1.6, 1.9, 0.7], 0, 0.9, 0.6);
    },
    belch: (d, h) => d.tone('sine', 44, 120, 0, h, 0.7, h * 0.9),
  },
  blows: { bite: 'horn', rush: 'horn', wave: 'body', knock: 'body', surface: 'body', belch: 'body' },
  sounds: {
    hear: () => {},
    gulp: (d) => {
      d.tone('sine', 190, 88, 0, 0.12, 0.34);
      d.tone('sine', 96, 170, 0.09, 0.12, 0.26);
    },
    grow: (d) => {
      [73.4, 110, 146.8].forEach((f, i) => d.tone('sawtooth', f, f * 1.5, i * 0.07, 0.8, 0.09, 0.3));
      d.cry([0.8, 1.2, 0.7], 0.1, 1.1, 0.8);
    },
    // too much: the hum runs away upwards and breaks
    glut: (d) => {
      d.tone('sine', 120, 900, 0, 0.3, 0.4, 0.2);
      d.tone('sine', 130, 26, 0.3, 0.9, 1.3);
      [440, 554.4, 659.3].forEach((f, i) => d.tone('triangle', f, f * 0.99, 0.3 + i * 0.05, 0.8, 0.22));
      d.air('stone', 'lowpass', [1400, 200], 0.3, 0.8, 1, 0.7, 0.04);
    },
    hiccup: (d) => {
      d.tone('sine', 150, 420, 0, 0.09, 0.6, 0.02);
      d.tone('triangle', 300, 760, 0.01, 0.07, 0.24, 0.01);
      d.cry([1.8, 2.6, 1.6], 0, 0.14, 0.4);
    },
    belch: (d) => {
      d.cry([1.1, 0.8, 0.45], 0, 1.1, 1);
      d.tone('sawtooth', 62, 34, 0, 0.8, 0.3);
      d.air('fire', 'lowpass', [2200, 300], 0, 0.8, 1.4, 0.7, 0.06);
      d.tone('sine', 120, 26, 0, 0.7, 1.1);
    },
    shrug: (d) => {
      d.tone('sine', 88, 48, 0, 0.2, 0.7);
      d.cry([0.8, 1, 0.8], 0.05, 0.3, 0.35);
    },
    drain: (d) => {
      d.tone('sawtooth', 880, 130, 0, 0.42, 0.13);
      d.air('spark', 'bandpass', [4200, 700], 0, 0.4, 0.7, 1.2, 0.05);
    },
    rap: (d) => rap(d, 0, 1),
    crash: (d) => {
      d.tone('sine', 130, 22, 0, 1.1, 1.4);
      d.air('stone', 'lowpass', [2600, 200], 0, 1.3, 1.5, 0.6, 0.02);
      d.air('hiss', 'lowpass', [4200, 120], 0, 0.5, 0.9, 0.9, 0.01);
      d.cry([1.8, 1.4, 0.8], 0.1, 0.6, 0.6);
    },
    sink: (d) => rubble(d, 0, 0.9, 1),
    surface: (d) => {
      d.tone('sine', 140, 24, 0, 0.9, 1.35);
      d.air('stone', 'bandpass', [1700, 480], 0, 1.1, 1.6, 0.6, 0.03);
      d.cry([1.1, 1.8, 0.9], 0, 0.8, 0.8);
    },
    sleep: (d) => d.cry([0.8, 0.9, 0.5], 0.2, 1.8, 0.4),
    fall: (d) => {
      d.tone('sine', 86, 22, 0, 0.8, 1.2);
      rubble(d, 0, 0.8, 0.8);
    },
  },
};
