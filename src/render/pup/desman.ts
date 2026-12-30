import { desman as chat } from './chat';
import { common, hops, type Manners } from './common';

/** A young desman: goes under the floor as if it were water, and is delighted with the noise it makes. */
export const desman: Manners = {
  chat,
  size: 1.5,
  middle: 0.3,
  nose: 0.6,
  stride: 0.72,
  bounce: 0.04,
  swing: 38,
  stand: { bend: 4, nod: 6, wide: 4, tail: 4 },
  crouch: { sq: 0.74, bend: -8, nod: 12, wide: 14, tail: 16 },
  // rolled up, only the nose looks out
  guard: { sq: 0.84, bend: -30, nod: -30, wide: 8, fr: 40, fl: 40, br: -20, bl: -20, tail: 60, shut: 1 },
  moves: {
    ...common,
    // tap, tap: the nose is a finger too
    light: [
      [0, {}],
      [0.6, { x: -0.1, bend: 12, nod: 26 }],
      [1, { x: 0.97, y: 0.08, bend: 6, nod: -8, fr: 20, fl: 20, br: -34, bl: -34 }],
      [2, { x: 0.86, y: 0.06, bend: 6, nod: 12, br: -24, bl: -24 }],
      [3, {}],
    ],
    light2: [
      [0, {}],
      [0.55, { x: 0.1, pitch: 24, bend: 14, fr: 84, fl: 20, sq: 1.04 }],
      [1, { x: 0.94, y: 0.16, pitch: 8, bend: 4, fr: 34, fl: 90, br: -30, bl: -24, jaw: 0.4 }],
      [2, { x: 0.92, y: 0.1, pitch: 4, fr: 80, fl: 40, br: -24, bl: -20, jaw: 0.3 }],
      [3, {}],
    ],
    // up on the hind legs, and the whole belly down
    heavy: [
      [0, {}],
      [0.65, { x: 0.1, y: 0.2, pitch: 58, bend: 14, nod: -16, fr: 80, fl: 80, br: -50, bl: -50, tail: -20 }],
      [1, { x: 0.96, y: 0.36, pitch: -8, bend: 8, wide: 36, fr: 74, fl: 74, br: -60, bl: -60, jaw: 0.7 }],
      [2, { x: 0.9, y: 0.06, sq: 0.7, wide: 34, fr: 46, fl: 46, br: -40, bl: -40, shut: 1 }],
      [3, {}],
    ],
    // head first into the floor, and out again
    rush: [
      [0, {}],
      [0.18, { y: 0.34, pitch: -30, fr: 70, fl: 70, br: -60, bl: -60 }],
      [0.34, { y: -0.7, pitch: -84, fr: 90, fl: 90, br: -80, bl: -80, shut: 1 }],
      [0.94, { y: -1.1, pitch: 70, fr: 80, fl: 80, br: -80, bl: -80, shut: 1 }],
      [1, { x: 0.5, y: 0.1, pitch: 82, sq: 1.14, fr: 70, fl: 70, br: -76, bl: -76, jaw: 0.7 }],
      [2, { x: 0.6, y: 0.75, pitch: 46, fr: 60, fl: 60, br: -50, bl: -50, wide: 20, jaw: 0.7 }],
      [2.4, { sq: 0.72, wide: 22 }],
      [3, {}],
    ],
    shot: [
      [0, {}],
      [0.7, { x: -0.1, pitch: 34, bend: 12, nod: 10, fr: 104, fl: 20, sq: 1.06 }],
      [1, { x: 0.1, pitch: -10, bend: -10, nod: -20, sq: 0.8, fr: 30, fl: 20, tail: 34 }],
      [2, { sq: 0.82, nod: -26, look: 16, tilt: 14, tail: 26 }],
      [3, {}],
    ],
  },
  spins: {
    rise: { by: 'yaw', turns: 2, from: 0.4, to: 2.2 },
    super: { by: 'pitch', turns: -7, from: 0.8, to: 1.88 },
    dive: { by: 'roll', turns: 1, from: 0.1, to: 1 },
    trick: { by: 'yaw', turns: 1, from: 0.9, to: 2.2 },
  },
  blade: { light: 'nose', light2: 'paw', heavy: 'paw', sweep: 'tail', lift: 'nose', low: 'nose', rise: 'tail', airLight: 'paw' },
  // hugs a knee and will not let go
  grab: [
    [0, { x: 0.9, pitch: 20, fr: 80, fl: 80, wide: 20 }],
    [7, { x: 1, pitch: 34, fr: 86, fl: 86, wide: 14, shut: 1 }],
    [27, { x: 1, pitch: 34, yaw: 720, fr: 86, fl: 86, wide: 14, shut: 1, tail: 20 }],
    [33, { x: 0.6, pitch: 50, yaw: 720, fr: 100, fl: 100, sq: 1.1, jaw: 0.7 }],
    [38, { sq: 0.72, yaw: 720, wide: 20 }],
  ],
  // knocks on the floor for joy, startles itself, does it again
  win: (t) => ({
    pitch: 26 + hops(t * 0.8) * 10,
    bend: 12,
    nod: 6,
    fr: 60 + Math.sin(t * 13) * 40,
    fl: 60 - Math.sin(t * 13) * 40,
    jaw: 0.6,
    wag: Math.sin(t * 9) * 26,
    sq: 1 + hops(t * 0.8) * 0.06,
  }),
  roar: (t) => ({
    pitch: t > 10 && t < 46 ? 24 : 0,
    nod: 10,
    fr: t > 10 && t < 46 ? 70 + Math.sin(t * 0.9) * 34 : 0,
    look: t > 48 ? 30 : 0,
    shut: t > 48 ? 0.7 : 0,
    tail: 20,
  }),
};
