import { any, blob, one, thunder, trickle, wings, type Tone } from './nature';

/** Country one can walk through: the arenas the adventure leads across. */
export const COUNTRIES = {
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

  /** A river that burns: it boils far below, iron ticks as it cools and warms, and now and then somebody under the planks clears his throat. */
  bridge: {
    bed: (b) => {
      b.wind({ kind: 'lowpass', f: 150, vol: 0.5, gust: 0.4, slow: 5.5 });
      b.wind({ f: 620, q: 1.4, vol: 0.22, sway: 0.5, gust: 0.9, slow: 3.1, pan: -0.4 });
      b.wind({ f: 1500, q: 1, vol: 0.1, sway: 0.6, gust: 0.95, slow: 2.3, pan: 0.5 });
      b.hum({ type: 'sine', f: 41, vol: 0.05, beat: 0.4, slow: 9, pan: 0 });
    },
    life: [
      [
        1.4,
        (d) => {
          const f = any(90, 170);
          d.tone('sine', f, f * 2.3, 0, 0.12, 0.07, 0.02);
          d.air('fire', 'bandpass', [any(700, 1300), 500], 0, 0.22, 0.07, 1.4);
        },
      ],
      [3.4, (d) => d.tone('triangle', any(2100, 3300), any(1800, 2600), 0, 0.09, 0.022)],
      [
        17,
        (d) => {
          d.tone('sawtooth', 62, 48, 0, 0.7, 0.035, 0.15);
          d.air('stone', 'lowpass', [380, 200], 0, 0.8, 0.14, 1, 0.3);
        },
      ],
    ],
    step: (d, k) => {
      d.tone('triangle', 170, 96, 0, 0.09, 0.26 * k);
      d.air('stone', 'bandpass', [900, 480], 0, 0.07, 0.3 * k, 1.6);
    },
    struck: (d, k) => {
      // the planks boom, the chains answer
      d.tone('sine', 92, 40, 0, 0.7, 0.7 * k);
      d.tone('triangle', 184, 120, 0, 0.3, 0.2 * k);
      for (let i = 0; i < 5; i++) d.tone('triangle', any(1300, 2600), any(1200, 2200), 0.05 + i * any(0.04, 0.08), 0.12, 0.05 * k);
      d.air('fire', 'lowpass', [1200, 240], 0.05, 0.8, 0.4 * k);
    },
    signs: { storm: (d, k) => thunder(d, k * 0.24, any(1.4, 2.2), 0.8) },
  },

  /** Under the roots nothing echoes twice: slow water far down, somebody breathing in the wood, small voices that go up, and a drop now and then. */
  nava: {
    bed: (b) => {
      b.wind({ kind: 'lowpass', f: 120, vol: 0.42, gust: 0.35, slow: 14 });
      b.wind({ f: 340, q: 7, vol: 0.34, sway: 0.3, gust: 0.9, slow: 10.5, pan: -0.5 });
      b.wind({ f: 890, q: 9, vol: 0.16, sway: 0.35, gust: 0.95, slow: 8.2, pan: 0.5 });
      b.hum({ type: 'sine', f: 61.7, vol: 0.045, beat: 0.25, slow: 12, pan: 0 });
    },
    life: [
      // souls: two notes that nearly meet
      [
        3.2,
        (d) => {
          const f = one([493.9, 587.3, 740, 880]);
          d.tone('sine', f, f * 1.06, 0, any(1.2, 2.2), 0.028, 0.5);
          d.tone('sine', f * 1.5, f * 1.52, 0.4, 1.3, 0.012, 0.5);
        },
      ],
      [4.1, (d) => blob(d, any(620, 980), 0, 0.05)],
      // wood that turns over in its sleep
      [
        8,
        (d) => {
          d.tone('sawtooth', any(58, 74), any(50, 60), 0, any(0.9, 1.6), 0.03, 0.3);
          d.air('stone', 'bandpass', [any(240, 380), any(160, 220)], 0, 1.1, 0.1, 4, 0.4);
        },
      ],
      // very far away, so that one is not sure
      [23, (d) => d.tone('sine', 196, 262, 0, 2.6, 0.02, 0.9)],
    ],
    step: (d, k) => {
      d.air('stone', 'lowpass', [700, 260], 0, 0.1, 0.3 * k, 0.8, 0.1);
      d.tone('sine', 78, 44, 0, 0.12, 0.34 * k);
    },
    struck: (d, k) => {
      // the hollow under the world answers late
      d.tone('sine', 55, 30, 0, 0.9, 0.7 * k);
      d.air('stone', 'lowpass', [900, 160], 0, 0.6, 0.45 * k);
      d.tone('sine', 110, 92, 0.34, 1.1, 0.12 * k, 0.2);
      trickle(d, 0.3, Math.round(5 * k), 420, 0.24 * k);
    },
    signs: { storm: (d, k) => thunder(d, k * 0.16, any(2.4, 3.6), 2.2) },
  },

  /** Above the clouds: a high even wind, leaves of gold that ring, somebody small who sings in his sleep, and under everything the slow creak of the Oak. */
  vyrii: {
    bed: (b) => {
      b.wind({ kind: 'lowpass', f: 420, vol: 0.4, gust: 0.7, slow: 9 });
      b.wind({ f: 1300, q: 1.6, vol: 0.16, sway: 0.5, gust: 0.9, slow: 6.4, pan: 0.5 });
      b.wind({ f: 2600, q: 2.4, vol: 0.07, sway: 0.4, gust: 0.95, slow: 4.8, pan: -0.5 });
    },
    life: [
      // whoever sings in his sleep sings short
      [
        1.6,
        (d) => {
          const f = any(2300, 3900),
            n = 2 + Math.floor(Math.random() * 4);
          for (let i = 0; i < n; i++)
            d.tone('sine', f * any(0.86, 1.12), f * any(0.9, 1.3), i * any(0.08, 0.13), any(0.05, 0.1), 0.028, 0.01);
        },
      ],
      [2.7, (d) => wings(d, 0.1)],
      // two leaves of gold
      [
        3.4,
        (d) => {
          const f = one([1174.7, 1480, 1661.2, 1760]);
          d.tone('sine', f, f, 0, 1.1, 0.02);
          d.tone('sine', f * 2.76, f * 2.76, 0.02, 0.5, 0.008);
        },
      ],
      [
        11,
        (d) => {
          d.tone('sawtooth', any(62, 80), any(52, 62), 0, any(0.7, 1.3), 0.02, 0.3);
          d.air('stone', 'bandpass', [any(300, 420), any(180, 240)], 0, 0.9, 0.06, 4, 0.3);
        },
      ],
    ],
    step: (d, k) => {
      d.air('hiss', 'bandpass', [1700, 700], 0, 0.1, 0.2 * k, 0.9, 0.05);
      d.tone('triangle', 150, 84, 0, 0.09, 0.26 * k);
    },
    struck: (d, k) => {
      d.tone('triangle', 96, 48, 0, 0.5, 0.6 * k);
      d.air('hiss', 'bandpass', [2400, 500], 0, 0.5, 0.45 * k, 0.8);
      wings(d, 0.2 * k);
    },
    signs: { storm: (d, k) => thunder(d, k * 0.22, any(1.8, 2.8), 1.2) },
  },

  /** The end of the land: long waves that take their time, sand that drinks, gulls, a rope that creaks, and very deep down something that beats once a minute. */
  lukomore: {
    bed: (b) => {
      b.wind({ kind: 'lowpass', f: 380, vol: 0.5, gust: 0.95, slow: 7.5, pan: -0.3 });
      b.wind({ f: 1100, q: 0.8, vol: 0.22, sway: 0.5, gust: 0.98, slow: 7.1, pan: 0.35 });
      b.wind({ f: 3400, q: 0.7, vol: 0.08, sway: 0.4, gust: 0.95, slow: 6.3, pan: 0 });
      b.hum({ type: 'sine', f: 55, vol: 0.03, beat: 0.2, slow: 13, pan: 0 });
    },
    life: [
      // a wave comes up, and the sand drinks it
      [
        5,
        (d) => {
          const l = any(1.6, 2.6);
          d.air('hiss', 'lowpass', [400, any(1500, 2300), 500], 0, l, 0.22, 0.7, l * 0.4);
          d.air('hiss', 'highpass', [3200, 5200], l * 0.7, 1.1, 0.05, 1, 0.3);
        },
      ],
      // gulls: each has seen something the others have not
      [
        6.5,
        (d) => {
          const f = any(1150, 1500),
            n = 2 + Math.floor(Math.random() * 4);
          for (let i = 0; i < n; i++) {
            d.tone('triangle', f * 0.8, f * any(1.1, 1.3), i * 0.24, 0.08, 0.03, 0.02);
            d.tone('triangle', f * 1.2, f * 0.74, i * 0.24 + 0.07, 0.15, 0.03, 0.01);
          }
        },
      ],
      [
        9,
        (d) => {
          const f = any(150, 210);
          d.tone('sawtooth', f, f * any(1.1, 1.3), 0, any(0.4, 0.8), 0.018, 0.15);
        },
      ],
      [3.6, (d) => blob(d, any(420, 800), 0, 0.04)],
      [21, (d) => d.tone('sine', 41, 33, 0, 1.6, 0.16, 0.06)],
    ],
    step: (d, k) => {
      d.air('hiss', 'bandpass', [1500, 700], 0, 0.14, 0.26 * k, 0.8, 0.02);
      d.tone('sine', 86, 48, 0, 0.09, 0.26 * k);
    },
    struck: (d, k) => {
      d.tone('sine', 70, 34, 0, 0.7, 0.6 * k);
      d.air('hiss', 'lowpass', [2600, 340], 0, 0.9, 0.55 * k, 0.8, 0.03);
      trickle(d, 0.25, Math.round(7 * k), 900, 0.2 * k);
    },
    signs: { storm: (d, k) => thunder(d, k * 0.24, any(1.4, 2.4), 1.1), flock: wings },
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
} satisfies Record<string, Tone>;
