import type { Voice } from '../../audio/voice';
import type { Desk } from '../../audio/foley';

const water = (d: Desk, at: number, dur: number, v: number) => {
  d.air('hiss', 'lowpass', [2600, 320], at, dur, 0.9 * v, 0.7, 0.06);
  d.air('hiss', 'bandpass', [900, 2600, 700], at, dur * 0.7, 0.45 * v, 0.8, 0.2);
  d.tone('sine', 92, 30, at, dur * 0.6, 0.8 * v);
};
const links = (d: Desk, at: number, n: number, v: number) => {
  for (let i = 0; i < n; i++) {
    const f = 620 * [1, 1.19, 0.89, 1.41][i % 4];
    d.tone('square', f, f * 0.98, at + i * 0.045, 0.07, 0.07 * v, 0.002);
    d.tone('triangle', f * 2.7, f * 2.68, at + i * 0.045, 0.12, 0.1 * v, 0.002);
  }
};
const chord = (d: Desk, notes: readonly number[], at: number, dur: number, v: number, gap = 0.07) =>
  notes.forEach((f, i) => d.tone('triangle', f, f, at + i * gap, dur, v, 0.03));

/** Three throats that share one stomach: a long hollow call, wet, with the sea in it. */
export const wyrm: Voice = {
  throat: { kind: 'growl', pitch: 41, length: 1.7, breath: 1.7 },
  root: 37,
  loud: 1.15,
  plain: 'fist',
  gain: [1.3, 1.4],
  guarded(d, k) {
    d.tone('sine', 120, 56, 0, 0.18, 0.6 * k);
    d.air('hiss', 'bandpass', [1800, 700], 0, 0.12, 0.5 * k, 0.9, 0.03);
  },
  pain(d, k) {
    d.cry([1.8, 2.2, 0.8], 0.02, 0.5 + k * 0.3, 0.32 + k * 0.36);
  },
  swings: {
    come: (d, h) => {
      water(d, 0, 0.9, 0.7);
      d.cry([0.8, 1.2, 0.9], h * 0.4, 0.7, 0.4);
    },
    leave: (d) => water(d, 0.1, 0.8, 0.5),
    lunge: (d, h) => {
      d.cry([0.8, 1.7, 1.2], 0.05, h, 0.55);
      d.air('hiss', 'bandpass', [220, 1700, 400], h * 0.6, h * 0.6, 1.2, 1.2, 0.6);
      d.tone('square', 1300, 380, h, 0.05, 0.28);
      d.air('stone', 'highpass', [2600, 1200], h, 0.07, 0.8, 0.9, 0.02);
    },
    slam: (d, h) => {
      d.cry([1.4, 1.9, 0.7], 0, h * 0.8, 0.5);
      d.air('hiss', 'bandpass', [2400, 300], h * 0.7, h * 0.35, 1.1, 1.3, 0.8);
    },
    stuck: (d) => {
      d.cry([1.6, 1.2, 1.7], 0.3, 0.5, 0.42);
      d.cry([1.7, 1.2, 1.8], 1.1, 0.5, 0.38);
    },
    sweep: (d, h) => {
      d.air('stone', 'bandpass', [420, 900, 500], h * 0.3, 1.5, 1, 0.7, 0.4);
      d.air('hiss', 'lowpass', [500, 1800, 400], h, 1, 1, 0.8, 0.4);
    },
    // breath drawn in: every sound slides upwards and is gone
    gasp: (d, h) => {
      d.air('hiss', 'bandpass', [260, 3400], 0, h, 1.2, 1.4, 0.95);
      [138.6, 164.8, 207.7].forEach((f, i) => d.tone('triangle', f, f * 3, i * 0.12, h - i * 0.12, 0.1, h * 0.7));
      d.cry([0.9, 1.1, 0.5], h, 1, 1);
      d.tone('sawtooth', 220, 70, h, 0.9, 0.2);
    },
    lick: (d, h) => {
      d.air('hiss', 'bandpass', [700, 1500], 0, h, 0.5, 2, 0.7);
      d.air('hiss', 'highpass', [2400, 5200], h, 0.12, 0.9, 1, 0.04);
      d.tone('sine', 300, 900, h, 0.1, 0.3);
    },
    gobs: (d, h) => {
      for (let i = 0; i < 4; i++) d.tone('sine', 180 + i * 40, 520 + i * 60, h * 0.6 + i * 0.09, 0.11, 0.3);
    },
    dusk: (d, h) => {
      d.tone('sine', 660, 55, 0, h, 0.3, 0.3);
      d.tone('triangle', 830.6, 69.3, 0.1, h, 0.12, 0.3);
      d.air('hiss', 'lowpass', [3800, 160], 0, h, 0.8, 0.8, 0.2);
    },
    ray: (d, h) => {
      d.tone('sine', 220, 1320, 0, h, 0.22, h * 0.9);
      d.tone('sawtooth', 660, 640, h, 0.42, 0.14);
      d.tone('sine', 1320, 1310, h, 0.42, 0.2);
      d.air('spark', 'highpass', [3000, 5200], h, 0.42, 0.7, 0.8, 0.05);
    },
    twin: (d, h) => {
      d.cry([0.8, 1.7, 1.2], 0.05, h, 0.5);
      d.cry([1.2, 2.2, 1.6], 0.16, h, 0.4);
    },
    triple: (d) => [0.7, 1, 1.4].forEach((k, i) => d.cry([k, k * 1.4, k], i * 0.2, 0.4, 0.5)),
    tide: (d, h) => {
      d.air('hiss', 'lowpass', [200, 1600, 500], 0, h + 1.4, 1.4, 0.7, 0.5);
      d.tone('sine', 38, 70, 0, h + 0.8, 0.6, h);
    },
    flee: (d) => d.cry([1.6, 2.1, 0.7], 0, 0.9, 0.7),
    yank: (d) => {
      links(d, 0.2, 5, 1);
      links(d, 1.2, 5, 0.8);
      d.cry([1.4, 1, 1.5], 0.4, 0.8, 0.5);
    },
    bound: (d) => d.cry([1.9, 1.2, 0.6], 0, 1, 0.7),
    yield: (d) => d.cry([1.2, 0.8, 0.45], 0, 1.7, 0.8),
    // he tastes his own name, bites it, and hums, for the first time in his life
    unname: (d) => {
      d.cry([0.7, 0.9, 0.7], 0.1, 0.7, 0.35);
      chord(d, [138.6, 207.7, 277.2, 349.2, 415.3], 1.3, 2, 0.16, 0.22);
    },
  },
  blows: { lunge: 'horn', twin: 'horn', slam: 'body', sweep: 'body', pound: 'body', tide: 'body' },
  sounds: {
    scale: (d) => {
      d.tone('triangle', 900, 520, 0, 0.06, 0.24);
      d.air('spark', 'highpass', [3600, 2400], 0, 0.05, 0.4, 0.9, 0.02);
    },
    shrug: (d) => d.tone('sine', 96, 50, 0, 0.2, 0.6),
    choke: (d) => {
      d.cry([1.7, 0.9, 1.5], 0, 0.8, 0.9);
      d.tone('sine', 160, 40, 0, 0.6, 0.9);
      for (let i = 0; i < 3; i++) d.air('hiss', 'bandpass', [900, 400], 0.15 + i * 0.14, 0.1, 0.8, 1, 0.05);
    },
    come: (d) => water(d, 0, 1, 0.8),
    bound: (d) => {
      d.tone('sine', 146.8, 60, 0, 0.8, 1);
      links(d, 0, 9, 1.5);
      d.air('spark', 'highpass', [2400, 1200], 0, 0.3, 0.9, 0.8, 0.02);
      [554.4, 831.6].forEach((f) => d.tone('triangle', f, f * 0.99, 0, 1.4, 0.2, 0.002));
    },
    mute: (d) => d.tone('sine', 1400, 40, 0, 0.7, 0.35),
    song: (d) => chord(d, [277.2, 329.6, 415.3, 554.4], 0, 1.1, 0.14),
    nibble: (d) => {
      d.air('stone', 'highpass', [3000, 1800], 0, 0.05, 0.9, 1, 0.02);
      d.tone('triangle', 740, 370, 0.02, 0.16, 0.26);
    },
    letter: (d) => chord(d, [554.4, 740], 0, 0.4, 0.16, 0.08),
    nameless: (d) => [554.4, 466.2, 349.2, 233.1].forEach((f, i) => d.tone('triangle', f, f * 0.97, i * 0.13, 0.5, 0.18, 0.01)),
    dusk: (d) => d.tone('sine', 82, 30, 0, 1.2, 0.9, 0.05),
    dawn: (d) => chord(d, [277.2, 415.3, 554.4, 830.6], 0, 1.3, 0.12, 0.1),
    shade: (d) => d.tone('sine', 300, 130, 0, 0.5, 0.12, 0.3),
    land: (d) => {
      d.tone('sine', 128, 24, 0, 0.8, 1.2);
      d.air('stone', 'lowpass', [2200, 240], 0, 0.6, 1.1, 0.7, 0.02);
      water(d, 0.04, 0.9, 0.7);
    },
    pound: (d) => {
      d.tone('sine', 120, 26, 0, 0.6, 1);
      water(d, 0.02, 0.7, 0.8);
    },
    crash: (d) => {
      d.air('stone', 'bandpass', [1800, 500], 0, 0.8, 1.3, 0.6, 0.02);
      d.cry([1.9, 1.5, 0.9], 0.1, 0.5, 0.6);
    },
    flee: (d) => water(d, 0, 1.2, 1),
    held: (d) => {
      links(d, 0, 12, 1.6);
      d.tone('sine', 110, 40, 0, 0.7, 1);
      d.cry([2, 1.3, 1.6], 0.1, 0.8, 0.8);
    },
    yield: (d) => {
      d.tone('sine', 110, 26, 0, 1.6, 1.1);
      water(d, 0.4, 1.6, 0.9);
    },
    unname: (d) => {
      d.air('stone', 'highpass', [2600, 1600], 0, 0.06, 1, 1, 0.02);
      chord(d, [277.2, 349.2, 415.3, 554.4, 698.5, 830.6], 0.2, 1.8, 0.14, 0.12);
    },
    doze: (d) => {
      d.tone('sine', 208, 138, 0, 1.4, 0.25, 0.5);
      chord(d, [415.3, 349.2, 277.2], 0.4, 1.3, 0.12, 0.3);
    },
    fall: (d) => water(d, 0, 1.2, 1),
  },
};
