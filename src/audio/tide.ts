import type { Desk } from './foley';
import { any, blob, chime, trickle, wings } from './nature';

/** Sounds of the shore: a sea that comes when it is called, those it has left behind, somebody who knocks from below, and the first wave of all. */

const wash = (d: Desk, at: number, long: number, vol: number, top = 2600) => {
  d.air('hiss', 'lowpass', [260, top, 320], at, long, vol, 0.8, long * 0.35);
  d.air('hiss', 'highpass', [3000, 5600], at + long * 0.4, long * 0.6, vol * 0.2, 1, long * 0.2);
};
const plop = (d: Desk, k = 1) => {
  d.air('hiss', 'bandpass', [1900, 500], 0, 0.3, 0.5 * k, 0.9, 0.01);
  d.tone('sine', 150, 62, 0, 0.2, 0.4 * k);
  for (let i = 0; i < 4; i++) blob(d, any(400, 1100), 0.08 + i * 0.06, 0.08 * k);
};
/** Three beats, each a little nearer. */
const knock = (d: Desk, at: number, vol: number) => {
  d.tone('sine', 66, 33, at, 0.55, vol, 0.008);
  d.tone('sine', 52, 30, at + 0.17, 0.6, vol * 0.7, 0.01);
  d.air('stone', 'lowpass', [260, 90], at, 0.4, vol * 0.4);
};

export const TIDE: Record<string, (d: Desk, n: number) => void> = {
  'tide in': (d) => {
    wash(d, 0, 2, 0.6);
    [220, 293.7, 329.6].forEach((h, i) => d.tone('sine', h, h * 1.01, 0.15 + i * 0.16, 1.4, 0.07, 0.3));
  },
  'tide out': (d) => {
    d.air('hiss', 'lowpass', [1700, 240], 0, 1.8, 0.34, 0.8, 0.3);
    trickle(d, 0.4, 7, 1300, 0.1);
  },
  beat: (d, n) => {
    knock(d, 0, 0.8 + n * 0.1);
    chime(d, [440, 493.9, 587.3][n % 3], 0.03, 0.09, 1.2);
  },
  foam: (d) => {
    for (let i = 0; i < 8; i++) blob(d, any(260, 720), i * 0.07, 0.1);
    d.air('hiss', 'bandpass', [500, 1200], 0, 0.7, 0.18, 1, 0.3);
  },
  geyser: (d) => {
    d.air('hiss', 'bandpass', [500, 2700, 1300], 0, 1.5, 0.6, 0.7, 0.05);
    d.tone('sine', 72, 130, 0, 0.6, 0.35);
  },
  plunge: (d) => plop(d),
  stranded: (d) => {
    // the beak has gone in up to the eyes
    d.tone('triangle', 260, 92, 0, 0.12, 0.5);
    d.air('stone', 'lowpass', [900, 200], 0, 0.2, 0.5);
    d.tone('sawtooth', 340, 520, 0.24, 0.12, 0.07, 0.01);
    d.tone('sawtooth', 380, 300, 0.4, 0.14, 0.06, 0.01);
  },
  gulls: (d) => {
    for (let i = 0; i < 9; i++) {
      const f = 1250 + 260 * Math.sin(i * 2.1),
        at = i * 0.2 + (i > 4 ? 0.5 : 0);
      d.tone('triangle', f * 0.8, f * 1.25, at, 0.08, 0.1, 0.02);
      d.tone('triangle', f * 1.22, f * 0.72, at + 0.07, 0.16, 0.1, 0.01);
    }
    wash(d, 0.2, 2.6, 0.4);
  },
  'warn crab': (d) => {
    for (let i = 0; i < 6; i++) d.tone('triangle', 1500 + (i % 2) * 400, 1100, i * 0.05, 0.025, 0.2);
    d.tone('triangle', 330, 300, 0, 0.3, 0.08, 0.05);
  },
  'deed crab': (d) => {
    for (let i = 0; i < 7; i++) d.air('stone', 'bandpass', [2400, 1500], i * 0.035, 0.03, 0.34, 3);
    d.tone('triangle', 900, 300, 0.12, 0.06, 0.36);
  },
  'hurt crab': (d) => {
    // the jug is a very good jug
    d.tone('triangle', 620, 580, 0, 0.3, 0.3);
    d.tone('sine', 1480, 1440, 0, 0.18, 0.12);
    d.air('stone', 'bandpass', [2100, 900], 0, 0.1, 0.4, 2);
  },
  'warn diver': (d) => {
    for (const at of [0, 0.16, 0.32]) d.tone('sawtooth', 300, 220, at, 0.11, 0.12, 0.01);
    wings(d, 0.3);
  },
  'deed diver': (d) => {
    d.tone('sine', 1700, 420, 0, 0.42, 0.12, 0.02);
    d.air('hiss', 'bandpass', [2600, 700], 0, 0.4, 0.4, 1.4, 0.05);
  },
  'hurt diver': (d) => {
    d.tone('sawtooth', 520, 260, 0, 0.17, 0.13);
    wings(d, 0.3);
  },
  'warn jelly': (d) => [880, 932.3, 1046.5].forEach((h, i) => d.tone('sine', h, h * 1.05, i * 0.08, 0.3, 0.09, 0.05)),
  'deed jelly': (d) => {
    d.air('spark', 'highpass', [2600, 4200], 0, 0.7, 0.4, 1, 0.02);
    d.tone('sine', 1318, 1244, 0, 0.8, 0.09, 0.05);
  },
  'hurt jelly': (d) => {
    d.tone('sine', 300, 620, 0, 0.16, 0.3, 0.02);
    blob(d, 520, 0.05, 0.2);
  },
  'warn wrack': (d) => {
    for (let i = 0; i < 6; i++) blob(d, 240 + i * 60, i * 0.07, 0.16);
    d.tone('triangle', 130, 175, 0, 0.45, 0.14, 0.1);
  },
  'deed wrack': (d) => plop(d, 0.8),
  'hurt wrack': (d) => {
    d.air('hiss', 'bandpass', [1500, 500], 0, 0.22, 0.6, 1);
    d.tone('sine', 210, 105, 0, 0.16, 0.36);
  },
  'warn eel': (d) => {
    for (let i = 0; i < 9; i++) blob(d, any(300, 900), i * 0.045, 0.12);
  },
  'deed eel': (d) => {
    plop(d, 0.8);
    d.tone('sawtooth', 160, 420, 0, 0.3, 0.09, 0.03);
  },
  'hurt eel': (d) => {
    d.tone('sawtooth', 480, 190, 0, 0.18, 0.12);
    d.air('hiss', 'bandpass', [2100, 700], 0, 0.18, 0.4);
  },
  'warn vyr': (d) => {
    // iron that is lifted, and water that draws a breath
    for (let i = 0; i < 6; i++) d.tone('triangle', any(700, 1300), any(500, 800), i * 0.055, 0.06, 0.18);
    d.air('hiss', 'bandpass', [300, 1400], 0, 0.7, 0.34, 1.4, 0.4);
  },
  'deed vyr': (d) => {
    wash(d, 0, 0.9, 0.9, 3400);
    d.tone('sine', 98, 32, 0, 0.7, 0.8);
    d.tone('triangle', 520, 300, 0.02, 0.4, 0.2);
  },
  'hurt vyr': (d) => {
    d.air('hiss', 'bandpass', [1700, 420], 0, 0.26, 0.6);
    blob(d, any(300, 460), 0.03, 0.2, 0.14);
  },
  'vyr rise': (d) => {
    wash(d, 0, 3, 0.9);
    [55, 82.4, 110, 164.8].forEach((h, i) => d.tone('sawtooth', h, h * 1.003, i * 0.22, 2.4, 0.08, 0.6));
    for (let i = 0; i < 12; i++) d.tone('triangle', any(500, 1100), any(400, 700), 0.3 + i * 0.09, 0.08, 0.13);
  },
  'vyr whirl': (d) => {
    for (let i = 0; i < 5; i++) d.air('hiss', 'bandpass', [500 + i * 160, 1500 + i * 240, 500 + i * 160], i * 0.36, 0.42, 0.42, 1.6, 0.16);
    d.tone('sine', 52, 110, 0, 1.9, 0.4, 0.8);
  },
  'vyr burst': (d) => {
    wash(d, 0, 1.6, 1.1, 4600);
    d.tone('sine', 120, 28, 0, 1.2, 0.95);
  },
  'vyr gather': (d) => {
    d.air('hiss', 'lowpass', [160, 1500], 0, 1.7, 0.7, 0.9, 1.2);
    [110, 123.5, 146.8].forEach((h, i) => d.tone('triangle', h, h * 1.5, i * 0.1, 1.5, 0.1, 0.7));
  },
  'vyr flood': (d) => {
    wash(d, 0, 2.6, 1.2, 3800);
    d.tone('sine', 70, 38, 0, 2.2, 0.8, 0.2);
  },
  'vyr choke': (d) => {
    [0, 0.24, 0.48].forEach((at) => knock(d, at, 0.8));
    d.tone('triangle', 294, 208, 0.1, 0.9, 0.12, 0.1);
  },
  'vyr grow': (d) => {
    wash(d, 0, 1.8, 0.9);
    [82.4, 98, 123.5].forEach((h, i) => d.tone('sawtooth', h * 0.8, h, i * 0.1, 1.4, 0.1, 0.3));
  },
  'vyr kneel': (d) => {
    wash(d, 0, 3.4, 0.7, 1600);
    [440, 370, 329.6, 293.7, 220].forEach((h, i) => chime(d, h, 0.25 + i * 0.22, 0.17, 2));
    for (let i = 0; i < 9; i++) d.tone('triangle', any(600, 1200), any(300, 500), 0.9 + i * 0.07, 0.12, 0.12);
  },
};
