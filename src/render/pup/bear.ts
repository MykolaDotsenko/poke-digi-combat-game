import { bear as chat } from './chat';
import { common, type Manners } from './common';

// A baby bear: a barrel on four short legs, and every plan of his begins with sitting down.
export const bear: Manners = {
  chat,
  size: 1.32,
  middle: 0.33,
  nose: 0.4,
  stride: 1.0,
  bounce: 0.035,
  swing: 34,
  stand: { bend: 4, nod: 2, br: -4, bl: 6, fr: 6, fl: -4, wide: 6, tail: 4 },
  crouch: { sq: 0.72, bend: -14, nod: 14, fr: 28, fl: 24, br: 14, bl: 14, wide: 10, ear: -24 },
  // rolled up, paws over the nose
  guard: { sq: 0.8, bend: -22, nod: -26, yaw: 12, wide: 16, fr: 30, fl: 30, ear: -40, shut: 1 },
  moves: {
    ...common,
    // up on his hind legs, and down with all he has
    heavy: [
      [0, {}],
      [0.7, { x: -0.06, y: 0.02, pitch: 46, bend: 10, nod: 8, fr: 60, fl: 70, br: -20, bl: -20, jaw: 0.6, ear: -16 }],
      [1, { x: 0.72, y: 0.04, pitch: -10, bend: -6, nod: 4, fr: 70, fl: 64, br: -30, bl: -26, jaw: 0.9, ear: -36 }],
      [2, { x: 0.68, pitch: -8, bend: -8, sq: 0.9, fr: 40, fl: 36, br: -20, bl: -16, jaw: 0.4, ear: -20 }],
      [3, {}],
    ],
    // belly first, rolling
    rush: [
      [0, {}],
      [0.8, { x: -0.1, sq: 0.7, bend: -18, nod: 6, ear: -30, br: 30, bl: 30, wide: 12 }],
      [1, { y: 0.12, bend: -30, nod: -20, fr: 60, fl: 60, br: 50, bl: 50, ear: -40, shut: 0.6 }],
      [2, { y: 0.08, bend: -30, nod: -20, fr: 60, fl: 60, br: 50, bl: 50, ear: -40, shut: 0.6 }],
      [2.4, { sq: 0.76, wide: 16, fr: 30, fl: 30, ear: 16 }],
      [3, {}],
    ],
    // out like a light
    trick: [
      [0, {}],
      [0.5, { sq: 0.9, bend: 10, nod: 24, jaw: 1, shut: 1, ear: -10 }],
      [1, { sq: 0.72, bend: -24, nod: -24, yaw: 16, wide: 14, fr: 34, fl: 30, br: 30, bl: 30, ear: -30, shut: 1 }],
      [2, { sq: 0.72, bend: -24, nod: -24, yaw: 16, wide: 14, fr: 34, fl: 30, br: 30, bl: 30, ear: -30, shut: 1 }],
      [2.4, { bend: 14, nod: 26, jaw: 0.9, shut: 1, sq: 1.06 }],
      [3, {}],
    ],
    wake: [
      [0, { sq: 0.72, bend: -24, nod: -20, yaw: 16, fr: 34, fl: 30, br: 30, bl: 30 }],
      [0.7, { sq: 0.66, bend: -10, nod: 10, fr: 30, fl: 30, ear: -40 }],
      [1, { x: 0.5, y: 0.1, pitch: 40, bend: 16, nod: 16, jaw: 1, fr: 90, fl: 84, br: -30, bl: -30, wide: 14, ear: -50 }],
      [2, { x: 0.4, pitch: 26, bend: 12, nod: 14, jaw: 0.9, fr: 70, fl: 64, br: -20, bl: -20, wide: 12, ear: -40 }],
      [3, {}],
    ],
  },
  spins: {
    rush: { by: 'pitch', turns: -2, from: 0.9, to: 2.1 },
    rise: { by: 'roll', turns: 1, from: 0.7, to: 2.1 },
    dive: { by: 'pitch', turns: 1, from: 0.1, to: 1 },
  },
  blade: {
    light: 'paw',
    light2: 'paw',
    heavy: 'paw',
    lift: 'paw',
    airLight: 'paw',
    sweep: 'paw',
    rise: 'paw',
    low: 'paw',
    rush: 'nose',
    wake: 'paw',
  },
  // round one leg with all four, until the leg gives up
  grab: [
    [0, { x: 0.7, fr: 60, fl: 60 }],
    [6, { x: 1.1, pitch: 50, fr: 70, fl: 70, br: 40, bl: 40, ear: -20, shut: 0.6 }],
    [12, { x: 1.1, pitch: 50, roll: 9, fr: 76, fl: 76, br: 44, bl: 44, sq: 0.94, shut: 1 }],
    [18, { x: 1.1, pitch: 50, roll: -9, fr: 76, fl: 76, br: 44, bl: 44, sq: 0.94, shut: 1 }],
    [24, { x: 1.0, pitch: 56, roll: 9, fr: 76, fl: 76, br: 20, bl: 20, sq: 1.06, ear: 10 }],
    [32, { x: 0.8, pitch: 0, sq: 0.8, wide: 14, ear: 20 }],
    [36, { sq: 0.94, ear: 20 }],
  ],
  // he sits down with a bump and claps
  win: (t) => {
    const down = Math.min(1, t / 0.5);
    return {
      pitch: 44 * down,
      y: -0.02 * down,
      br: 50 * down,
      bl: 50 * down,
      wide: 12,
      sq: 1 + 0.03 * Math.sin(t * 7),
      fr: 50 + 26 * Math.sin(t * 11),
      fl: 50 + 26 * Math.sin(t * 11),
      nod: 6 + 5 * Math.sin(t * 5.5),
      jaw: 0.5,
      ear: 14,
    };
  },
  roar: (t) => ({
    pitch: 34,
    bend: 14,
    nod: 14,
    jaw: 0.9,
    sq: 1.04 + 0.02 * Math.sin(t * 40),
    fr: 80,
    fl: 74,
    br: -20,
    bl: -20,
    ear: -40,
    wide: 8,
  }),
};
