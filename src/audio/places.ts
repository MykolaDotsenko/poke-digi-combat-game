import type { Place } from '../lands';
import type { Bed } from './air';
import { crack, ring, type Desk } from './foley';

/** What the picture of an arena reports to the ear: lightning in the sky, the bell of the drowned town, birds or fish that flee. */
export type Sign = 'storm' | 'toll' | 'flock';
/** How an arena sounds. */
export interface Tone {
  /** its air */
  bed: (b: Bed) => void;
  /** small things that happen by themselves: seconds between two of them on average, and the sound */
  life: readonly (readonly [every: number, play: (d: Desk) => void])[];
  /** what the feet touch; `k` = weight, about 1 for a landing */
  step: (d: Desk, k: number) => void;
  /** what a heavy blow shakes loose, on top of the blow itself; `k` = .6 … 1.6 */
  struck: (d: Desk, k: number) => void;
  signs?: Partial<Record<Sign, (d: Desk, k: number) => void>>;
}

const any = (a: number, b: number) => a + Math.random() * (b - a),
  one = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
/** Air leaves a liquid: the smaller the bubble, the higher it rings. */
const blob = (d: Desk, f: number, at: number, vol: number, dur = 0.09) => {
  d.tone('sine', f, f * 2.2, at, dur, vol, dur * 0.25);
  d.tone('sine', f * 2.1, f * 3.7, at + dur * 0.55, dur * 0.4, vol * 0.3, 0.004);
};
/** Small wings, quick at first: every beat is a puff of air. */
const wings = (d: Desk, k: number) => {
  const n = Math.round(5 + k * 6);
  for (let bird = 0; bird < 3; bird++)
    for (let i = 0; i < n; i++) {
      const at = bird * 0.07 + i * (0.052 + i * 0.0022) + Math.random() * 0.012;
      d.air('hiss', 'bandpass', [any(900, 1500), any(500, 700)], at, 0.045, 0.2 * (1 - i / n) ** 1.2 * (0.6 + k * 0.4), 1.2, 0.35);
    }
};
/** Thunder: a long roll that comes in heaps; `far` = seconds after the flash. */
const thunder = (d: Desk, k: number, far: number, dark = 1) => {
  d.air('hiss', 'lowpass', [420 / dark, 90], far, 0.5, 0.42 * k, 0.7, 0.08);
  for (let i = 0; i < 6; i++)
    d.air('hiss', 'lowpass', [any(110, 210) / dark, 48], far + 0.12 + i * any(0.28, 0.42), any(0.7, 1.3), k * (0.95 - i * 0.13), 0.9, 0.3);
  d.tone('sine', 58 / dark, 30, far, 2.2, 0.3 * k, 0.12);
};
/** Lake ice under strain. High notes run through a sheet faster than low ones, so far away a crack arrives as a falling whistle. */
const strain = (d: Desk, at: number, vol: number, top = 2100, long = 0.42) => {
  d.tone('sine', top, 130, at, long, vol, 0.004);
  d.tone('sine', top * 0.62, 95, at + 0.012, long * 1.25, vol * 0.8, 0.006);
  d.tone('triangle', 104, 61, at + long * 0.35, long * 1.6, vol * 0.5, 0.05);
};
/** Grains that keep falling after a blow, fewer and fewer. */
const trickle = (d: Desk, from: number, n: number, f: number, vol: number) => {
  for (let i = 0; i < n; i++) {
    const at = from + 1.15 * (i / n) ** 1.6 + Math.random() * 0.05;
    d.air('stone', 'bandpass', [f * any(0.8, 1.5), f * 0.7], at, any(0.05, 0.12), vol * (1 - (i / n) * 0.7), 1.4, 0.03);
  }
};

export const TONES: Readonly<Record<Place, Tone>> = {
  /** High above the clouds: wind between pillars, two bowls of fire, cloth. */
  temple: {
    bed: (b) => {
      b.wind({ kind: 'lowpass', f: 260, vol: 0.24, gust: 0.7, slow: 9 });
      b.wind({ f: 430, q: 5, vol: 0.72, sway: 0.42, gust: 0.9, slow: 11, pan: -0.45 });
      b.wind({ f: 610, q: 7, vol: 0.52, sway: 0.36, gust: 0.95, slow: 8, pan: 0.5 });
      b.wind({ kind: 'highpass', f: 5200, vol: 0.05, gust: 0.8, slow: 3.1 });
      b.hum({ f: 73.4, vol: 0.03, beat: 0.35, slow: 13, pan: 0.35 });
    },
    life: [
      // the bowls crackle
      [0.5, (d) => d.air('fire', 'bandpass', [any(700, 1600), any(500, 900)], 0, any(0.12, 0.4), any(0.1, 0.24), 0.8, 0.4)],
      [1.1, (d) => d.air('spark', 'highpass', [any(1600, 2600), 1300], 0, any(0.02, 0.05), any(0.08, 0.2), 0.8, 0.03)],
      // the war cloth
      [
        5,
        (d) => {
          for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n; i++)
            d.air('hiss', 'bandpass', [any(260, 420), any(700, 1000), 240], i * any(0.13, 0.2), 0.15, 0.24 - i * 0.05, 0.9, 0.4);
        },
      ],
      [9, (d) => trickle(d, 0, 4, 1700, 0.12)],
    ],
    step: (d, k) => {
      d.air('stone', 'bandpass', [1900, 900], 0, 0.09, 0.32 * k, 0.9, 0.05);
      d.tone('triangle', 150, 78, 0, 0.06, 0.16 * k);
    },
    struck: (d, k) => {
      // a hollow mountain under the ring, fire that ducks and flares, old mortar
      d.tone('sine', 66, 41, 0.02, 0.8 + k * 0.4, 0.4 * k, 0.02);
      d.air('stone', 'lowpass', [900, 260], 0.03, 0.6 * k, 0.6 * k, 0.8, 0.12);
      d.air('fire', 'bandpass', [380, 1500, 600], 0.1, 0.55, 0.75 * k, 0.7, 0.35);
      trickle(d, 0.28, Math.round(5 * k), 1800, 0.34 * k);
    },
    signs: { storm: (d, k) => thunder(d, k * 0.34, any(0.7, 1.3), 1.25), flock: wings },
  },

  /** Tall grass, a thin rain, masts that still hum with a caught storm. */
  meadow: {
    bed: (b) => {
      b.wind({ kind: 'lowpass', f: 320, vol: 0.3, gust: 0.8, slow: 10 });
      b.wind({ f: 2600, q: 0.6, vol: 0.2, sway: 0.5, gust: 0.95, slow: 5.3, pan: -0.5 });
      b.wind({ f: 3400, q: 0.6, vol: 0.17, sway: 0.5, gust: 0.95, slow: 6.7, pan: 0.5 });
      b.wind({ kind: 'highpass', f: 7000, vol: 0.05, gust: 0.25, slow: 12 }); // rain
      b.hum({ type: 'triangle', f: 98, vol: 0.026, beat: 0.8, slow: 5, pan: -0.6 });
      b.hum({ type: 'triangle', f: 147, vol: 0.02, beat: 1.1, slow: 7, pan: 0.6 });
    },
    life: [
      // a cricket somewhere: three or four quick rubs
      [
        2.2,
        (d) => {
          const f = any(3900, 4700),
            n = 3 + Math.floor(Math.random() * 2);
          for (let i = 0; i < n; i++) d.tone('sine', f, f * 0.985, i * 0.052, 0.034, 0.032, 0.008);
        },
      ],
      // a small bird of the field
      [
        6.5,
        (d) => {
          const f = any(1900, 2600);
          for (let i = 0, n = 2 + Math.floor(Math.random() * 4); i < n; i++)
            d.tone('sine', f * one([1, 1.19, 1.34]), f * one([1.1, 1.42, 0.9]), i * any(0.09, 0.14), 0.075, 0.05, 0.015);
        },
      ],
      [4, (d) => d.air('spark', 'highpass', [2600, 4200], 0, any(0.06, 0.2), any(0.08, 0.2), 0.8, 0.1)],
      [0.7, (d) => d.tone('sine', any(1500, 2600), any(900, 1400), 0, 0.02, 0.022, 0.003)], // a drop on stone
    ],
    step: (d, k) => {
      d.air('hiss', 'bandpass', [3200, 5200, 2400], 0, 0.15, 0.3 * k, 0.8, 0.25);
      d.tone('sine', 118, 62, 0, 0.07, 0.24 * k);
    },
    struck: (d, k) => {
      // soft ground takes the blow, a ring of wind runs through the grass, the masts answer
      d.tone('sine', 92, 38, 0, 0.34, 0.5 * k);
      d.air('hiss', 'bandpass', [1500, 4300, 2500], 0.05, 0.6 + k * 0.35, 0.44 * k, 0.7, 0.3);
      d.air('hiss', 'highpass', [5200, 3800], 0.22, 0.8, 0.13 * k, 0.7, 0.35);
      d.air('spark', 'highpass', [2200, 4800], 0.16, 0.3, 0.42 * k, 0.8, 0.08);
      d.tone('triangle', 196, 192, 0.16, 0.7, 0.07 * k, 0.03);
    },
    signs: {
      storm: (d, k) => {
        d.air('spark', 'highpass', [2600, 5200], 0.02, 0.3, 0.22 * k, 0.8, 0.05); // the masts feel it first
        thunder(d, k * 0.55, any(0.9, 1.7));
      },
      flock: wings,
    },
  },

  /** Under the bottom: a room too large to hear its walls, drops, and wires that hum when something passes. */
  heart: {
    bed: (b) => {
      b.wind({ kind: 'lowpass', f: 150, vol: 0.34, sway: 0.3, gust: 0.6, slow: 12 });
      b.wind({ f: 340, q: 4, vol: 0.36, sway: 0.5, gust: 0.85, slow: 9, pan: 0.4 });
      b.hum({ f: 34.6, vol: 0.05, beat: 0.2, slow: 10 });
      b.hum({ type: 'triangle', f: 69.3, vol: 0.022, beat: 0.5, slow: 7, pan: -0.5 });
      b.hum({ type: 'triangle', f: 103.8, vol: 0.014, beat: 0.9, slow: 5, pan: 0.6 });
    },
    life: [
      [1.6, (d) => blob(d, any(900, 1700), 0, any(0.04, 0.09), 0.05)], // drops into a pool
      [4.5, (d) => d.air('spark', 'highpass', [2400, 3800], 0, any(0.05, 0.16), any(0.08, 0.18), 0.8, 0.06)],
      [7, (d) => trickle(d, 0, 5, 700, 0.16)],
      // a loose wire touches another one
      [
        6,
        (d) => {
          const f = any(130, 240);
          d.tone('triangle', f, f * 0.99, 0, 1.1, 0.05, 0.004);
          d.tone('sine', f * 2.76, f * 2.74, 0, 0.7, 0.025, 0.004);
        },
      ],
    ],
    step: (d, k) => {
      d.air('stone', 'lowpass', [620, 240], 0, 0.12, 0.34 * k, 0.8, 0.08);
      d.tone('sine', 104, 52, 0, 0.09, 0.26 * k);
    },
    struck: (d, k) => {
      // the cave answers late, and the current in the roots wakes up
      d.tone('sine', 52, 31, 0.02, 1.1 + k * 0.5, 0.5 * k, 0.01);
      d.air('stone', 'lowpass', [540, 160], 0.04, 0.8 * k, 0.6 * k, 0.8, 0.14);
      d.air('spark', 'bandpass', [1400, 4200, 1800], 0.03, 0.34, 0.3 * k, 0.8, 0.12);
      trickle(d, 0.3, Math.round(7 * k), 640, 0.4 * k);
    },
  },

  /** Dark water under a roof of ice: everything is near, and nothing is clear. */
  underice: {
    bed: (b) => {
      b.wind({ kind: 'lowpass', f: 190, vol: 0.3, sway: 0.3, gust: 0.5, slow: 8 });
      b.wind({ f: 520, q: 2.4, vol: 0.42, sway: 0.7, gust: 0.8, slow: 6, pan: -0.5 });
      b.wind({ f: 700, q: 2.8, vol: 0.34, sway: 0.7, gust: 0.8, slow: 7.3, pan: 0.5 });
      b.hum({ f: 55, vol: 0.04, beat: 0.27, slow: 11 });
      b.hum({ f: 164.8, vol: 0.035, beat: 0.6, slow: 9, pan: 0.4 });
    },
    life: [
      // a chain of bubbles, each a little higher
      [
        1.5,
        (d) => {
          const f = any(300, 620);
          for (let i = 0, n = 2 + Math.floor(Math.random() * 6); i < n; i++)
            blob(d, f * (1 + i * 0.09) * any(0.94, 1.06), i * any(0.05, 0.11), any(0.05, 0.1), 0.06);
        },
      ],
      [8, (d) => strain(d, 0, 0.07, any(900, 1500), any(0.5, 0.9))],
      // something large and gentle, far down the lake
      [
        15,
        (d) => {
          const f = any(150, 210);
          d.tone('sine', f, f * 1.45, 0, 1.3, 0.09, 0.45);
          d.tone('sine', f * 1.45, f * 0.9, 1.15, 1.5, 0.08, 0.35);
          d.tone('sine', f * 2.02, f * 2.9, 0.1, 1.1, 0.02, 0.4);
        },
      ],
    ],
    step: (d, k) => {
      d.tone('sine', 320, 190, 0, 0.1, 0.14 * k);
      ring(d, any(980, 1180), 0, 0.12, 0.035 * k);
      blob(d, any(380, 560), 0.05, 0.1 * k, 0.05);
    },
    struck: (d, k) => {
      // the whole sheet booms like a drum with water behind it
      d.tone('sine', 78, 49, 0, 1 + k * 0.5, 0.5 * k, 0.006);
      d.tone('sine', 156, 118, 0, 0.5, 0.22 * k, 0.004);
      crack(d, 0.01, 0.34 * k, 2400);
      ring(d, 587, 0.02, 0.8, 0.08 * k);
      for (let i = 0; i < 5 + k * 5; i++) blob(d, any(260, 780) * (1 + i * 0.03), 0.1 + i * any(0.035, 0.06), 0.13 * k, 0.07);
    },
    signs: {
      // the great bell, through half a lake of water: the high partials are lost on the way
      toll: (d) => {
        for (const [f, v, dur] of [
          [82.4, 0.19, 4.2],
          [83.1, 0.1, 4],
          [165.4, 0.12, 3],
          [196.2, 0.09, 2.4],
          [247.6, 0.05, 1.9],
          [330.1, 0.04, 1.2],
        ])
          d.tone('sine', f, f * 0.998, 0.25, dur, v, 0.03);
        for (const at of [0.8, 1.35]) d.tone('sine', 82.4, 82, at, 1.6, 0.08, 0.04); // the two knocks behind it
      },
      flock: (d, k) => {
        d.air('hiss', 'bandpass', [420, 1300, 380], 0, 0.55, 0.36 * k, 1.1, 0.2);
        for (let i = 0; i < 7; i++) blob(d, any(700, 1300), i * 0.035, 0.05 * k, 0.04);
      },
    },
  },

  /** A lake of fire under basalt steps. */
  forge: {
    bed: (b) => {
      b.wind({ kind: 'lowpass', f: 105, vol: 0.42, sway: 0.4, gust: 0.6, slow: 5 });
      b.wind({ f: 300, q: 1.2, vol: 0.4, sway: 0.5, gust: 0.85, slow: 4.1, pan: -0.55 });
      b.wind({ f: 420, q: 1.2, vol: 0.38, sway: 0.5, gust: 0.85, slow: 4.9, pan: 0.55 });
      b.wind({ kind: 'highpass', f: 6000, vol: 0.035, gust: 0.7, slow: 6 }); // steam
      b.hum({ f: 43.6, vol: 0.06, beat: 0.4, slow: 7 });
    },
    life: [
      // the melt turns over: slow, thick bubbles
      [
        0.75,
        (d) => {
          const f = any(62, 135);
          d.tone('sine', f, f * 2.1, 0, any(0.12, 0.2), any(0.16, 0.3), 0.05);
          d.air('fire', 'lowpass', [700, 260], 0.08, 0.16, any(0.14, 0.3), 0.8, 0.15);
        },
      ],
      [1.6, (d) => d.air('fire', 'bandpass', [any(600, 1400), 420], 0, any(0.25, 0.7), any(0.12, 0.26), 0.7, 0.4)],
      [4, (d) => d.air('hiss', 'highpass', [any(3600, 5200), 6200], 0, any(0.4, 0.9), 0.07, 0.8, 0.35)],
      [7, (d) => d.air('stone', 'bandpass', [1300, 600], 0, 0.3, 0.22, 0.9, 0.05)],
      // the mountain clears its throat
      [
        13,
        (d) => {
          d.tone('sine', 34, 52, 0, 2.2, 0.32, 0.9);
          d.air('fire', 'lowpass', [120, 420, 110], 0, 2.4, 0.7, 0.8, 0.5);
        },
      ],
    ],
    step: (d, k) => {
      d.air('stone', 'bandpass', [1300, 560], 0, 0.1, 0.4 * k, 0.8, 0.05);
      d.air('fire', 'bandpass', [1000, 500], 0.02, 0.16, 0.22 * k, 0.8, 0.2);
      d.tone('sine', 120, 60, 0, 0.07, 0.2 * k);
    },
    struck: (d, k) => {
      // the lake jumps, falls back and hisses on the stone
      d.tone('sine', 72, 32, 0, 0.7, 0.55 * k);
      d.air('fire', 'bandpass', [260, 1250, 340], 0.05, 0.7 + k * 0.25, 1.05 * k, 0.6, 0.2);
      for (let i = 0; i < 2 + k * 2; i++) {
        const f = any(80, 150);
        d.tone('sine', f * 1.9, f * 0.8, 0.34 + i * any(0.09, 0.16), 0.17, 0.3 * k, 0.01);
      }
      d.air('hiss', 'highpass', [3400, 5600], 0.42, 0.9, 0.16 * k, 0.8, 0.12);
    },
    signs: { storm: (d, k) => thunder(d, k * 0.36, any(1.1, 1.9), 1.35) },
  },

  /** A forest that listens: leaves overhead, old wood that creaks as if it shifted its weight, an owl, and drops from the last rain. */
  forest: {
    bed: (b) => {
      b.wind({ kind: 'lowpass', f: 320, vol: 0.3, gust: 0.7, slow: 12 });
      b.wind({ f: 1900, q: 0.7, vol: 0.2, sway: 0.4, gust: 0.9, slow: 7.3, pan: -0.4 });
      b.wind({ f: 3600, q: 0.8, vol: 0.12, sway: 0.5, gust: 0.9, slow: 5.2, pan: 0.5 });
      b.hum({ type: 'sine', f: 82, vol: 0.02, beat: 0.3, slow: 13, pan: 0 });
    },
    life: [
      [
        5,
        (d) => {
          const f = any(130, 190);
          d.tone('sawtooth', f, f * any(1.15, 1.4), 0, any(0.5, 1.1), 0.022, 0.2);
          d.air('stone', 'bandpass', [any(500, 800), any(300, 420)], 0, 0.6, 0.08, 4, 0.3);
        },
      ],
      [
        11,
        (d) => {
          for (const [t, l] of [
            [0, 0.3],
            [0.55, 0.16],
            [0.78, 0.5],
          ])
            d.tone('sine', 392, 370, t, l, 0.05, 0.06);
        },
      ],
      [2.6, (d) => d.tone('sine', any(1500, 2400), any(900, 1300), 0, 0.07, 0.03)],
    ],
    step: (d, k) => {
      d.air('hiss', 'bandpass', [1300, 2300, 900], 0, 0.13, 0.26 * k, 0.8, 0.25);
      d.tone('sine', 92, 48, 0, 0.09, 0.3 * k);
    },
    struck: (d, k) => {
      // roots carry the knock away and the crowns answer it
      d.tone('sine', 84, 34, 0, 0.6, 0.55 * k);
      d.air('stone', 'lowpass', [1500, 240], 0, 0.5, 0.5 * k);
      d.air('hiss', 'bandpass', [1700, 3300, 1100], 0.18, 1.1, 0.3 * k, 0.7, 0.4);
    },
    signs: { storm: (d, k) => thunder(d, k * 0.2, any(1.4, 2.2), 0.8) },
  },

  /** Open country before the Oak: wind that has come a long way, dry stalks, and high up a lark that nobody has heard for a long time. */
  steppe: {
    bed: (b) => {
      b.wind({ kind: 'lowpass', f: 210, vol: 0.32, gust: 0.8, slow: 11 });
      b.wind({ f: 480, q: 5, vol: 0.4, sway: 0.4, gust: 0.95, slow: 9.5, pan: -0.5 });
      b.wind({ f: 2900, q: 0.6, vol: 0.19, sway: 0.5, gust: 0.95, slow: 6.1, pan: 0.45 });
      b.hum({ type: 'triangle', f: 98, vol: 0.014, beat: 0.5, slow: 9, pan: 0.6 });
    },
    life: [
      // stalks rub against each other
      [1.8, (d) => d.air('hiss', 'bandpass', [any(2600, 4200), any(1800, 3000)], 0, any(0.12, 0.35), any(0.05, 0.13), 1, 0.4)],
      // the lark climbs and does not stop for breath
      [
        9,
        (d) => {
          const f = any(2300, 2900);
          for (let i = 0, n = 9 + Math.floor(Math.random() * 8); i < n; i++)
            d.tone('sine', f * one([1, 1.12, 1.26, 1.5]), f * one([1.05, 1.32, 0.94]), i * any(0.055, 0.08), 0.05, 0.03, 0.012);
        },
      ],
      [7, (d) => d.tone('triangle', any(190, 260), any(180, 240), 0, 1.4, 0.03, 0.3)], // a wire of the old network
    ],
    step: (d, k) => {
      d.air('hiss', 'bandpass', [2400, 3800, 1700], 0, 0.12, 0.24 * k, 0.8, 0.22);
      d.tone('sine', 104, 55, 0, 0.08, 0.28 * k);
    },
    struck: (d, k) => {
      // black earth is deep: a dull drum, then clods
      d.tone('sine', 62, 36, 0, 0.6 + k * 0.3, 0.5 * k, 0.008);
      d.air('stone', 'lowpass', [520, 170], 0.02, 0.45 * k, 0.5 * k, 0.8, 0.08);
      d.air('hiss', 'bandpass', [1600, 3400, 1200], 0.04, 0.5, 0.3 * k, 0.8, 0.3);
      trickle(d, 0.22, Math.round(6 * k), 520, 0.3 * k);
    },
    signs: { storm: (d, k) => thunder(d, k * 0.12, any(2.2, 3.4), 1.8), flock: wings },
  },

  /** A frozen lake at dawn: thin wind, snow, and ice that talks to itself. */
  mere: {
    bed: (b) => {
      b.wind({ kind: 'lowpass', f: 240, vol: 0.2, gust: 0.7, slow: 12 });
      b.wind({ f: 880, q: 9, vol: 0.24, sway: 0.4, gust: 1, slow: 9, pan: -0.5 });
      b.wind({ f: 1240, q: 11, vol: 0.17, sway: 0.34, gust: 1, slow: 7.1, pan: 0.45 });
      b.wind({ kind: 'highpass', f: 6400, vol: 0.055, gust: 0.9, slow: 4.4 }); // drifting snow
      b.hum({ f: 587.3, vol: 0.008, beat: 0.9, slow: 8, pan: 0.3 });
    },
    life: [
      [5.5, (d) => strain(d, 0, any(0.06, 0.14), any(1500, 2600), any(0.3, 0.6))],
      // the crystals catch the light
      [
        2.6,
        (d) => {
          for (let i = 0, n = 1 + Math.floor(Math.random() * 3); i < n; i++)
            ring(d, one([1174.7, 1318.5, 1568, 1760, 2093]), i * any(0.08, 0.2), any(0.5, 1), any(0.012, 0.03));
        },
      ],
      [11, (d) => d.air('hiss', 'highpass', [3000, 4800], 0, 0.9, 0.12, 0.7, 0.25)], // snow slides from a ledge
    ],
    step: (d, k) => {
      // snow is pressed: many small breaks one after another
      for (let i = 0; i < 5; i++) d.air('hiss', 'bandpass', [any(1700, 3200), 1200], i * 0.017, 0.026, (0.3 - i * 0.035) * k, 1.8, 0.2);
      ring(d, any(1300, 1500), 0, 0.09, 0.02 * k);
    },
    struck: (d, k) => {
      // the crack runs out over the lake and the crystals ring after it, near ones first
      crack(d, 0, 0.5 * k, 2800);
      strain(d, 0.03, 0.26 * k, 2800, 0.5);
      strain(d, 0.34, 0.09 * k, 1900, 0.7);
      [1174.7, 1568, 1760, 2349.3, 2637].slice(0, Math.round(2 + k * 2)).forEach((f, i) => ring(d, f, 0.1 + i * 0.075, 1.3, 0.055 * k));
      d.air('hiss', 'highpass', [2600, 4600], 0.3, 1, 0.16 * k, 0.7, 0.25);
    },
    signs: { flock: wings },
  },

  /** Inside the wound of the world: the hum of the Core, and data that comes loose. */
  rift: {
    bed: (b) => {
      b.hum({ f: 49, vol: 0.055, beat: 0.31, slow: 9 });
      b.hum({ type: 'triangle', f: 98, vol: 0.05, beat: 0.47, slow: 7, pan: -0.4 });
      b.hum({ f: 146.8, vol: 0.045, beat: 0.62, slow: 11, pan: 0.4 });
      b.hum({ f: 440, vol: 0.016, beat: 1.4, slow: 5, pan: -0.6 });
      b.hum({ f: 659.3, vol: 0.01, beat: 1.9, slow: 6, pan: 0.6 });
      b.wind({ f: 380, q: 3, vol: 0.42, sway: 1.1, gust: 0.8, slow: 10 });
      b.wind({ f: 1900, q: 7, vol: 0.16, sway: 1.3, gust: 1, slow: 5.7, pan: 0.5 });
    },
    life: [
      // squares of data tear off and climb
      [
        1.7,
        (d) => {
          const f = one([440, 587.3, 659.3, 880]);
          for (let i = 0, n = 3 + Math.floor(Math.random() * 5); i < n; i++)
            d.tone('square', f * one([1, 1.5, 2, 3]), f * 2, i * 0.045, 0.028, 0.012, 0.003);
        },
      ],
      // a breath that runs backwards
      [
        6,
        (d) => {
          const f = one([220, 293.7, 329.6]);
          d.tone('triangle', f, f, 0, 1.5, 0.075, 1.3);
          d.air('hiss', 'bandpass', [500, 2800], 0, 1.45, 0.14, 2, 0.94);
        },
      ],
      [4, (d) => d.air('spark', 'highpass', [1800, 5200], 0, any(0.05, 0.25), any(0.08, 0.2), 0.8, 0.3)],
    ],
    step: (d, k) => {
      d.tone('triangle', 210, 98, 0, 0.09, 0.18 * k);
      d.tone('square', 880, 1320, 0.015, 0.03, 0.018 * k);
      d.tone('square', 1320, 1760, 0.05, 0.03, 0.013 * k);
    },
    struck: (d, k) => {
      // stones without weight lurch, and a grid of light runs out: steps upwards, faster and faster
      d.tone('sine', 98, 36, 0, 0.9, 0.55 * k);
      d.tone('sawtooth', 73.4, 49, 0.02, 0.8, 0.055 * k, 0.05);
      const n = Math.round(6 + k * 5);
      for (let i = 0; i < n; i++) {
        const f = 293.7 * [1, 1.123, 1.335, 1.498, 1.782][i % 5] * 2 ** Math.floor(i / 5);
        d.tone('square', f, f, 0.05 + (i / n) ** 0.8 * 0.55, 0.05, 0.034 * k * (1 - i / n / 2), 0.003);
      }
      d.air('hiss', 'bandpass', [600, 3800, 900], 0.05, 0.8, 0.2 * k, 2.2, 0.4);
    },
    signs: {
      storm: (d, k) => {
        d.tone('sawtooth', 1200, 60, 0, 0.35, 0.05 * k);
        d.air('spark', 'highpass', [1500, 5000], 0, 0.5, 0.3 * k, 0.8, 0.05);
        d.tone('sine', 73, 31, 0.02, 1.3, 0.3 * k, 0.02);
      },
    },
  },
  /** A hill before dawn: almost no wind, old wood, six small flames, and an owl that is in no hurry. */
  kapyshche: {
    bed: (b) => {
      b.wind({ kind: 'lowpass', f: 210, vol: 0.2, gust: 0.5, slow: 14 });
      b.wind({ f: 1700, q: 0.7, vol: 0.1, sway: 0.5, gust: 0.9, slow: 7.3, pan: -0.5 }); // dry grass
      b.wind({ f: 2300, q: 0.7, vol: 0.08, sway: 0.5, gust: 0.9, slow: 9.1, pan: 0.5 });
      b.hum({ f: 98, vol: 0.022, beat: 0.25, slow: 17, pan: -0.3 });
      b.hum({ type: 'triangle', f: 146.8, vol: 0.012, beat: 0.4, slow: 11, pan: 0.4 });
    },
    life: [
      // an owl, far off: two soft notes and a longer third
      [
        9,
        (d) => {
          const f = any(330, 392);
          [0, 0.32, 0.7].forEach((at, i) => d.tone('sine', f * (i === 2 ? 0.94 : 1), f * 0.9, at, i === 2 ? 0.5 : 0.2, 0.05, 0.06));
        },
      ],
      // a late cricket, slow with cold
      [
        3.4,
        (d) => {
          const f = any(3300, 3800);
          for (let i = 0; i < 2 + Math.floor(Math.random() * 2); i++) d.tone('sine', f, f * 0.985, i * 0.11, 0.05, 0.022, 0.012);
        },
      ],
      // old wood settles
      [7, (d) => d.tone('triangle', any(150, 210), any(120, 150), 0, any(0.06, 0.12), any(0.04, 0.08), 0.01)],
      [1.4, (d) => d.air('fire', 'bandpass', [any(900, 1800), any(600, 900)], 0, any(0.06, 0.2), any(0.03, 0.08), 0.8, 0.3)],
      // hoarfrost lets go of a blade of grass
      [4.5, (d) => ring(d, one([1568, 1760, 2093, 2349.3]), 0, any(0.3, 0.6), any(0.008, 0.016))],
    ],
    step: (d, k) => {
      for (let i = 0; i < 3; i++) d.air('hiss', 'bandpass', [any(2200, 3600), 1500], i * 0.02, 0.03, (0.24 - i * 0.05) * k, 1.6, 0.2);
      d.tone('sine', 112, 60, 0, 0.07, 0.22 * k);
    },
    struck: (d, k) => {
      // frozen ground, then the wood of the sleepers answers, one after another, and frost comes down
      d.tone('sine', 86, 36, 0, 0.36, 0.5 * k);
      [147, 131, 165, 123, 175]
        .slice(0, Math.round(2 + k * 2))
        .forEach((f, i) => d.tone('triangle', f, f * 0.97, 0.12 + i * 0.09, 0.3, 0.09 * k, 0.012));
      d.air('hiss', 'highpass', [3600, 5200], 0.2, 0.9, 0.13 * k, 0.7, 0.3);
      ring(d, 2093, 0.3, 0.9, 0.03 * k);
    },
    signs: { flock: wings },
  },
};
