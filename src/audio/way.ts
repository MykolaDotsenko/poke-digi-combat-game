import type { Desk } from './foley';

/** Sounds of the adventure: what lies by the way, who lives there, and the one who holds the sun. `n` = which one of a row. */
type Play = (d: Desk, n: number) => void;
const BELL = [392, 523.3, 311.1];
const chime = (d: Desk, h: number, at: number, vol: number, long = 0.7) => {
  d.tone('sine', h, h * 0.998, at, long, vol);
  d.tone('triangle', h * 2.01, h * 2, at, long * 0.5, vol * 0.4);
};
export const WAY: Record<string, Play> = {
  // grains in a row climb a scale, so that a whole arch is a little tune
  grain: (d, n) => {
    const h = 587.3 * 2 ** ([0, 2, 5, 7, 9, 12, 14, 17][Math.min(7, n)] / 12);
    d.tone('triangle', h, h, 0, 0.16, 0.2);
    d.tone('sine', h * 2, h * 2, 0.03, 0.24, 0.12);
  },
  feather: (d) => {
    [587.3, 740, 880, 1174.7, 1480].forEach((h, i) => chime(d, h, i * 0.075, 0.17, 1.3));
    d.air('hiss', 'bandpass', [900, 5200, 1800], 0, 1.1, 0.16, 1.4, 0.5);
  },
  baba: (d) => {
    d.tone('sine', 98, 97, 0, 1.6, 0.4, 0.05);
    [196, 293.7, 392].forEach((h, i) => chime(d, h, 0.06 + i * 0.12, 0.16, 1.5));
    d.air('stone', 'lowpass', [900, 200], 0, 0.5, 0.25);
  },
  spark: (d) => {
    d.air('spark', 'highpass', [2600, 1800], 0, 0.5, 0.2);
    d.tone('sawtooth', 100, 98, 0, 0.7, 0.04);
  },
  crumble: (d) => d.air('stone', 'lowpass', [3200, 300], 0, 0.8, 0.6),
  sweat: (d) => d.air('fire', 'bandpass', [1800, 900], 0, 0.3, 0.3),
  bounce: (d) => {
    d.air('hiss', 'lowpass', [900, 200], 0, 0.14, 0.25);
    d.tone('sine', 150, 520, 0, 0.26, 0.3, 0.01);
    d.tone('triangle', 300, 1040, 0.02, 0.2, 0.08);
  },
  lost: (d) => d.tone('sine', 520, 90, 0, 0.9, 0.24),
  burst: (d) => {
    d.air('hiss', 'bandpass', [600, 4200, 900], 0, 0.5, 0.3, 1.2, 0.3);
    d.tone('sine', 880, 220, 0, 0.4, 0.14);
  },
  answer: (d, n) => {
    const h = BELL[n % 3];
    d.tone('sine', h * 0.94, h, 0, 1.3, 0.3, 0.12);
    d.tone('sine', h * 1.5, h * 1.5, 0.05, 0.9, 0.1, 0.1);
  },
  right: (d, n) => {
    chime(d, BELL[n % 3] * 2, 0, 0.26, 1);
    d.air('stone', 'bandpass', [1600, 700], 0, 0.18, 0.4);
  },
  wrong: (d) => {
    d.tone('square', 147, 104, 0, 0.4, 0.1);
    d.tone('square', 156, 110, 0, 0.4, 0.1);
  },
  sign: (d) => {
    [392, 523.3, 622.3, 784, 1046.5].forEach((h, i) => chime(d, h, i * 0.09, 0.2, 1.4));
    d.air('fire', 'lowpass', [600, 2600, 300], 0.2, 1.5, 0.5, 1, 0.4);
  },
  howled: (d) => d.tone('sine', 262, 247, 0.4, 2.2, 0.08, 0.8),
  // ---- those who are in the way ----
  'warn roller': (d) => d.air('hiss', 'bandpass', [400, 1800, 500], 0, 0.5, 0.2, 2, 0.6),
  'warn straw': (d) => {
    d.tone('sawtooth', 160, 240, 0, 0.3, 0.07);
    d.air('hiss', 'highpass', [2400, 3600], 0, 0.3, 0.2);
  },
  'warn magpie': (d) => [0, 0.08, 0.16].forEach((t) => d.tone('sawtooth', 1500, 1050, t, 0.06, 0.12)),
  'warn mound': (d) => {
    d.tone('sine', 62, 88, 0, 0.6, 0.6, 0.1);
    d.air('stone', 'lowpass', [500, 900], 0, 0.6, 0.4);
  },
  'warn lady': (d) => {
    d.tone('triangle', 440, 880, 0, 0.45, 0.16, 0.2);
    d.air('hiss', 'bandpass', [1200, 6400], 0, 0.5, 0.16, 3, 0.8);
  },
  'deed straw': (d) => d.air('hiss', 'bandpass', [700, 3200, 500], 0, 0.24, 0.5, 1, 0.3),
  'deed magpie': (d) => d.air('hiss', 'bandpass', [900, 3000, 700], 0, 0.36, 0.4, 1.4, 0.4),
  'deed mound': (d) => {
    d.tone('sine', 120, 28, 0, 0.6, 0.9);
    d.air('stone', 'lowpass', [2600, 200], 0, 0.8, 0.7);
  },
  'deed lady': (d) => {
    d.air('hiss', 'bandpass', [1600, 7200, 900], 0, 0.5, 0.6, 1.2, 0.35);
    d.tone('triangle', 1760, 660, 0, 0.5, 0.14);
  },
  clank: (d) => {
    [880, 1310, 2090].forEach((h, i) => d.tone('triangle', h, h * 0.97, i * 0.008, 0.36 - i * 0.08, 0.2));
    d.air('stone', 'bandpass', [2000, 900], 0, 0.14, 0.4);
  },
  'hurt roller': (d) => d.air('hiss', 'bandpass', [2400, 700], 0, 0.2, 0.5),
  'hurt straw': (d) => d.air('hiss', 'bandpass', [1800, 500], 0, 0.24, 0.6),
  'hurt magpie': (d) => {
    d.tone('sawtooth', 1700, 900, 0, 0.14, 0.14);
    d.air('hiss', 'bandpass', [2600, 900], 0, 0.16, 0.4);
  },
  'hurt mound': (d) => {
    d.tone('sine', 140, 60, 0, 0.24, 0.6);
    d.air('stone', 'lowpass', [2400, 500], 0, 0.3, 0.6);
  },
  'hurt lady': (d) => {
    d.tone('sine', 160, 60, 0, 0.2, 0.5);
    chime(d, 932, 0, 0.1, 0.3);
  },
  fell: (d) => {
    d.air('hiss', 'lowpass', [3200, 200], 0, 0.6, 0.5);
    d.tone('sine', 180, 44, 0, 0.4, 0.5);
    [523.3, 784].forEach((h, i) => chime(d, h, 0.08 + i * 0.07, 0.1, 0.5));
  },
  // ---- noon ----
  'noon warn': (d) => {
    d.tone('sine', 660, 990, 0, 1.3, 0.12, 0.8);
    d.tone('sine', 667, 1003, 0, 1.3, 0.12, 0.8);
  },
  'noon burn': (d) => {
    d.tone('sawtooth', 110, 110, 0, 1.7, 0.09, 0.2);
    d.air('fire', 'bandpass', [900, 3200, 1200], 0, 1.8, 0.6, 0.8, 0.3);
    chime(d, 1174.7, 0, 0.14, 1.6);
  },
  'noon over': (d) => d.air('hiss', 'lowpass', [2600, 260], 0, 0.9, 0.2),
  // ---- the one who holds it ----
  'lady rise': (d) => {
    [220, 277.2, 329.6, 440].forEach((h, i) => d.tone('sawtooth', h, h * 1.002, i * 0.12, 1.8, 0.06, 0.4));
    d.air('fire', 'bandpass', [400, 2400, 800], 0, 1.8, 0.4, 1, 0.6);
  },
  'lady ask': (d) => [440, 554.4, 659.3].forEach((h, i) => chime(d, h, i * 0.16, 0.16, 1.8)),
  'lady right': (d) => [659.3, 880, 1108.7].forEach((h, i) => chime(d, h, i * 0.08, 0.2, 1.2)),
  'lady wrong': (d) => {
    d.tone('sawtooth', 233, 185, 0, 0.8, 0.12);
    d.tone('sawtooth', 247, 196, 0, 0.8, 0.12);
  },
  'lady split': (d) => [880, 932, 988].forEach((h, i) => d.tone('sine', h, h * 1.4, i * 0.05, 0.9, 0.12, 0.3)),
  'lady one': (d) => d.tone('sine', 1320, 660, 0, 0.6, 0.16),
  'lady kneel': (d) => {
    d.tone('sine', 220, 54, 0, 2.4, 0.6);
    [880, 659.3, 554.4, 440].forEach((h, i) => chime(d, h, 0.1 + i * 0.24, 0.18, 2));
    d.air('fire', 'lowpass', [3000, 160], 0, 2.2, 0.5);
  },
  // ---- the forest ----
  'warn stump': (d) => {
    d.tone('square', 98, 147, 0, 0.3, 0.07);
    d.air('stone', 'bandpass', [600, 1400], 0, 0.36, 0.4, 3);
  },
  'deed stump': (d) => [0, 0.07].forEach((t) => d.air('stone', 'bandpass', [2600, 800], t, 0.09, 0.7)),
  'hurt stump': (d) => {
    d.tone('triangle', 330, 160, 0, 0.12, 0.35);
    d.air('stone', 'bandpass', [1500, 500], 0, 0.16, 0.6);
  },
  'warn wisp': (d) => [1319, 1568, 1976].forEach((h, i) => d.tone('sine', h, h * 1.03, i * 0.09, 0.3, 0.1, 0.03)),
  'deed wisp': (d) => d.tone('sine', 1976, 740, 0, 0.5, 0.16),
  'hurt wisp': (d) => chime(d, 1568, 0, 0.2, 0.5),
  'warn weaver': (d) => [0, 0.06, 0.11, 0.15].forEach((t) => d.tone('square', 2200, 1700, t, 0.03, 0.08)),
  'deed weaver': (d) => {
    d.tone('sawtooth', 1200, 190, 0, 0.42, 0.09);
    d.air('hiss', 'bandpass', [4200, 1200], 0, 0.42, 0.3, 2);
  },
  'hurt weaver': (d) => {
    d.tone('triangle', 1480, 1100, 0, 0.16, 0.2);
    d.air('stone', 'highpass', [2600, 1800], 0, 0.12, 0.3);
  },
  'warn boar': (d) => {
    d.tone('sawtooth', 74, 118, 0, 0.55, 0.2, 0.1);
    d.air('stone', 'lowpass', [700, 1500], 0.1, 0.4, 0.5, 1, 0.3);
  },
  'deed boar': (d) => {
    for (let i = 0; i < 7; i++) d.tone('sine', 96, 42, i * 0.11, 0.1, 0.5);
    d.air('stone', 'lowpass', [1600, 500], 0, 0.8, 0.4);
  },
  'hurt boar': (d) => {
    d.tone('sawtooth', 210, 90, 0, 0.22, 0.16);
    d.air('stone', 'bandpass', [1300, 500], 0, 0.22, 0.7);
  },
  /** a tree has made a step behind his back */ tread: (d) => {
    d.tone('sine', 70, 38, 0, 0.4, 0.55);
    d.tone('sawtooth', 150, 205, 0.05, 0.4, 0.035, 0.1);
    d.air('hiss', 'bandpass', [1400, 2600, 900], 0.05, 0.5, 0.16, 0.8, 0.3);
  },
  astray: (d) => {
    [659.3, 587.3, 523.3, 659.3, 587.3, 523.3].forEach((h, i) => d.tone('sine', h, h * 0.97, i * 0.11, 0.36, 0.13, 0.04));
    d.air('hiss', 'bandpass', [900, 3400, 900], 0, 1, 0.35, 0.8, 0.4);
  },
  'warn leshy': (d) => {
    d.tone('sawtooth', 58, 96, 0, 0.8, 0.22, 0.2);
    d.air('stone', 'bandpass', [420, 900], 0, 0.8, 0.5, 3, 0.4);
  },
  'deed leshy': (d) => {
    d.tone('sine', 96, 24, 0, 0.9, 1);
    d.air('stone', 'lowpass', [2200, 160], 0, 1, 0.8);
  },
  'hurt leshy': (d) => {
    d.tone('triangle', 190, 84, 0, 0.2, 0.5);
    d.air('stone', 'bandpass', [1100, 420], 0, 0.24, 0.7);
  },
  'leshy rise': (d) => {
    [55, 82.4, 110, 164.8].forEach((h, i) => d.tone('sawtooth', h, h * 1.003, i * 0.18, 2, 0.1, 0.5));
    d.air('stone', 'lowpass', [300, 1400, 300], 0, 2.2, 0.7, 1, 0.6);
  },
  'leshy small': (d) => {
    d.tone('triangle', 440, 1320, 0, 0.5, 0.16);
    [1320, 1175, 1320].forEach((h, i) => d.tone('triangle', h, h * 0.8, 0.5 + i * 0.13, 0.09, 0.15));
  },
  'leshy found': (d) => [523.3, 659.3, 880].forEach((h, i) => chime(d, h, i * 0.07, 0.22, 1)),
  'leshy wrong': (d) => [1175, 988, 1175, 988].forEach((h, i) => d.tone('triangle', h, h * 0.8, i * 0.12, 0.09, 0.16)),
  'leshy tall': (d) => {
    d.tone('sawtooth', 110, 41, 0, 1, 0.16, 0.2);
    d.air('hiss', 'lowpass', [600, 2600, 400], 0, 1.1, 0.4, 1, 0.4);
  },
  'leshy kneel': (d) => {
    d.tone('sine', 110, 41, 0, 2.6, 0.6);
    [440, 523.3, 659.3, 740].forEach((h, i) => chime(d, h, 0.2 + i * 0.26, 0.17, 2));
  },
  fallen: (d) => [293.7, 277.2, 220, 146.8].forEach((h, i) => d.tone('triangle', h, h * 0.99, i * 0.18, 0.9, 0.2)),
  back: (d) => [146.8, 220, 293.7].forEach((h, i) => chime(d, h, i * 0.1, 0.18, 1)),
  /** whoever hears it for the first time counts along */ cuckoo: (d) => {
    for (const t of [0, 1.15, 2.3])
      for (const [h, at] of [
        [659.3, 0],
        [523.3, 0.34],
      ]) {
        d.tone('sine', h, h * 0.985, t + at, 0.3, 0.2, 0.03);
        d.tone('triangle', h * 2, h * 1.97, t + at, 0.18, 0.03, 0.03);
      }
  },
  /** the only lark there is */ lark: (d) => {
    for (let i = 0; i < 26; i++) {
      const h = 2300 + 900 * Math.sin(i * 1.7) + 500 * Math.sin(i * 0.63);
      d.tone('sine', h, h * (1 + 0.22 * Math.sin(i * 2.9)), i * 0.085, 0.075, 0.1 + 0.05 * Math.sin(i * 0.4));
    }
  },
};
