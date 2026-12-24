import { aspect } from '../../cast/aspect';
import type { Kin } from '../../sim/types';
import type { Frames, Pose } from './pose';

/** How the young move. Everything that is not in a kin's own column is common to all. */
export interface Manners {
  /** how much bigger than built, and the middle of the body in the sculpt, metres */ size: number;
  middle: number;
  /** from the middle to the nose, and to the end of the tail, metres as built */ nose: number;
  /** metres walked for one round of the legs; how high it bounces; how far the legs swing */ stride: number;
  bounce: number;
  swing: number;
  stand: Pose;
  crouch: Pose;
  guard: Pose;
  /** Blows, in the time of pose.ts/clock. `turns` = whole turns while the blow is out: pitch, or yaw for spins about the heels. */
  moves: Record<string, Frames>;
  spins: Record<string, { by: 'pitch' | 'yaw' | 'roll'; turns: number; from?: number; to?: number }>;
  /** Part that draws light behind it. */
  blade: Record<string, 'paw' | 'tail' | 'nose'>;
  /** Its part in the throw, in ticks. `x` = share of the way to the victim, `y` comes from the path. */
  grab: Frames;
  win: (time: number) => Pose;
  roar: (t: number) => Pose;
}

const BALL: Pose = { bend: -46, nod: -58, ear: -50, tail: -70, fr: 62, fl: 62, br: -58, bl: -58, sq: 0.94, shut: 1 };

const common: Record<string, Frames> = {
  light: [
    [0, {}],
    [0.6, { x: -0.12, bend: 14, nod: -6, fr: -46, sq: 0.95, ear: -12 }],
    [1, { x: 0.94, y: 0.24, pitch: 12, bend: 16, fr: 96, fl: 18, br: -34, bl: -26, jaw: 0.35, ear: -26 }],
    [2, { x: 0.96, y: 0.2, pitch: 6, bend: 6, fr: 62, yaw: 10, br: -30, bl: -20, jaw: 0.3, ear: -20 }],
    [3, {}],
  ],
  light2: [
    [0, {}],
    [0.55, { x: 0.1, bend: 16, fl: -48, yaw: 10, sq: 0.95, ear: -12 }],
    [1, { x: 0.97, y: 0.34, pitch: 18, yaw: -14, bend: 16, fl: 104, fr: 10, br: -36, bl: -30, jaw: 0.5, ear: -28 }],
    [2, { x: 0.98, y: 0.28, pitch: 8, yaw: -18, fl: 60, br: -30, bl: -26, jaw: 0.4, ear: -20 }],
    [3, {}],
  ],
  heavy: [
    [0, {}],
    [0.6, { x: -0.3, pitch: -6, bend: -16, nod: -20, sq: 0.78, fr: 30, fl: 30, br: 24, bl: 24, ear: -40, tail: 20 }],
    [1, { x: 1, y: 0.62, pitch: 12, bend: 4, nod: -42, fr: -58, fl: -58, br: -62, bl: -62, ear: -64, tail: -24, shut: 1 }],
    [2, { x: 0.94, y: 0.44, pitch: 22, nod: -22, fr: -20, fl: -20, br: -50, bl: -50, ear: -44, shut: 0.6 }],
    [2.5, { x: 0.45, sq: 0.84, bend: -8, fr: 18, fl: 18, br: 18, bl: 18 }],
    [3, {}],
  ],
  low: [
    [0, { sq: 0.8 }],
    [0.6, { x: -0.1, sq: 0.7, bend: -14, nod: 6, fr: -26, tail: 26 }],
    [1, { x: 0.96, y: -0.04, sq: 0.74, bend: -20, nod: -4, fr: 82, fl: 40, br: -40, bl: -34, jaw: 0.9, ear: -34, tail: 30 }],
    [2, { x: 0.92, sq: 0.74, bend: -18, fr: 60, fl: 30, br: -36, bl: -30, jaw: 0.1, ear: -26, tail: 26 }],
    [3, { sq: 0.8 }],
  ],
  sweep: [
    [0, { sq: 0.8 }],
    [0.7, { x: -0.1, yaw: 34, sq: 0.74, bend: -12, tail: -14, wag: 30, wide: 16 }],
    [1, { x: 0.6, yaw: 90, sq: 0.72, tail: -20, wag: 46, wide: 24, ear: -30 }],
    [2, { x: 0.6, yaw: 340, sq: 0.74, tail: -16, wag: -30, wide: 24, ear: -30 }],
    [2.6, { yaw: 368, sq: 0.86, wide: 10 }],
    [3, { yaw: 360 }],
  ],
  lift: [
    [0, {}],
    [0.6, { x: 0.4, sq: 0.7, bend: -18, nod: -26, fr: 26, fl: 26, br: 26, bl: 26, ear: -30, tail: 24 }],
    [1, { x: 0.96, y: 0.75, pitch: 58, bend: 14, nod: 16, sq: 1.12, fr: -40, fl: -40, br: -66, bl: -66, ear: -60, jaw: 0.3 }],
    [2, { x: 0.96, y: 1.0, pitch: 74, bend: 16, nod: 10, sq: 1.06, fr: 30, fl: 30, br: -50, bl: -50, ear: -30, jaw: 0.5 }],
    [2.55, { x: 0.6, y: 0.1, pitch: 8, sq: 0.8, fr: 18, fl: 18, br: 18, bl: 18 }],
    [3, {}],
  ],
  airLight: [
    [0, { fr: 30, fl: 30, br: -30, bl: -30 }],
    [1, { x: 0.8, pitch: -14, bend: 10, fr: 92, fl: 58, br: -54, bl: -48, jaw: 0.5, ear: -34 }],
    [2, { x: 0.8, pitch: -22, fr: 40, fl: 80, br: -44, bl: -40, jaw: 0.4, ear: -30 }],
    [3, { fr: 20, fl: 20, br: -20, bl: -20 }],
  ],
  airHeavy: [
    [0, { fr: 30, fl: 30, br: -30, bl: -30 }],
    [0.6, { pitch: 40, bend: 18, fr: -40, fl: -40, br: 30, bl: 30 }],
    [1, { x: 0.8, pitch: -24, wide: 46, fr: 60, fl: 60, br: -66, bl: -66, sq: 0.88, jaw: 0.8, ear: 24 }],
    [2, { x: 0.8, pitch: -30, wide: 50, fr: 56, fl: 56, br: -60, bl: -60, sq: 0.86, jaw: 0.8, ear: 30 }],
    [3, { fr: 20, fl: 20, br: -20, bl: -20 }],
  ],
  shot: [
    [0, {}],
    [0.8, { x: -0.12, bend: 24, nod: 34, sq: 1.1, ear: 14, shut: 0.9, wing: 0.3 }],
    [1, { x: 0.1, bend: -12, nod: -18, sq: 0.9, jaw: 1, ear: -56, fr: 20, fl: 20, tail: 30, shut: 1, wing: 0.8 }],
    [2, { x: -0.1, bend: -4, nod: -8, sq: 0.94, jaw: 0.7, ear: -40, tail: 20, shut: 0.4 }],
    [3, {}],
  ],
  rush: [
    [0, {}],
    [0.8, { ...BALL, x: 0, sq: 0.74 }],
    [1, { ...BALL, y: 0.06 }],
    [2, { ...BALL, y: 0.1 }],
    [2.4, { sq: 0.82, wide: 14, ear: 20 }],
    [3, {}],
  ],
  rise: [
    [0, { sq: 0.7, bend: -14 }],
    [1, { pitch: 40, sq: 1.12, fr: 60, fl: 60, br: -60, bl: -60, ear: -50, jaw: 0.5 }],
    [2, { pitch: 24, fr: 70, fl: 70, br: -50, bl: -50, wide: 24, ear: 10, jaw: 0.5 }],
    [3, { fr: 24, fl: 24, br: -24, bl: -24 }],
  ],
  dive: [
    [0, { pitch: 26, fr: 20, fl: 20 }],
    [1, { ...BALL, pitch: 0 }],
    [1.12, { pitch: -4, wide: 40, sq: 0.86, fr: 34, fl: 34, br: -34, bl: -34, ear: 56, tail: 60, wing: 1 }],
    [2, { pitch: -4, wide: 40, sq: 0.86, fr: 34, fl: 34, br: -34, bl: -34, ear: 56, tail: 60, wing: 1 }],
    [2.3, { sq: 0.6, wide: 34, ear: -20 }],
    [3, {}],
  ],
  crown: [
    [0, {}],
    [0.5, { sq: 0.7, bend: -16, tail: 30, wag: 24, ear: -20 }],
    [0.85, { x: 0.6, y: 1.5, pitch: 26, fr: 40, fl: 40, br: -30, bl: -30, ear: 30, wing: 1 }],
    [1, { x: 0.96, y: 1.35, pitch: -26, fr: 74, fl: 74, br: 20, bl: 20, ear: 50, jaw: 0.6, wing: 0.4 }],
    [2, { x: 0.96, y: 0.9, pitch: -12, sq: 0.8, fr: 40, fl: 40, ear: 40 }],
    [2.5, { x: 0.3, y: 0, sq: 0.78, wide: 14 }],
    [3, {}],
  ],
  trick: [
    [0, {}],
    [0.8, { sq: 0.66, bend: -16, nod: 8, wag: 20, tail: 26 }],
    [1, { sq: 0.68, bend: -10, fr: 70, fl: 60, br: -66, bl: -56, ear: -64, tail: -10 }],
    [2, { sq: 0.72, fr: -40, fl: -30, br: 44, bl: 34, ear: -56 }],
    [2.4, { sq: 0.82, yaw: 0, wide: 16, ear: 20 }],
    [3, {}],
  ],
  lunge: [
    [0, { fr: 40, fl: 40, br: -40, bl: -40 }],
    [1, { x: 0.3, y: -0.1, sq: 0.74, pitch: 6, bend: -14, nod: 18, fr: 84, fl: 84, br: -78, bl: -78, wide: 18, ear: -56, jaw: 0.6 }],
    [2, { x: 0.3, y: -0.1, sq: 0.76, pitch: 4, bend: -12, nod: 16, fr: 80, fl: 80, br: -74, bl: -74, wide: 20, ear: -40, jaw: 0.5 }],
    [3, {}],
  ],
  super: [
    [0, { sq: 0.7, bend: -14, ear: -30 }],
    [1, { ...BALL, x: 0.6, y: 0.4 }],
    [1.82, { ...BALL, x: 0.8, y: 0.5 }],
    [1.9, { x: 0.96, y: 0.7, pitch: 60, sq: 1.12, fr: 40, fl: 40, br: -60, bl: -60, ear: -50, jaw: 1, wing: 1 }],
    [2, { x: 0.96, y: 0.8, pitch: 72, sq: 1.1, fr: 50, fl: 50, br: -50, bl: -50, ear: -40, jaw: 1, wing: 1 }],
    [2.5, { y: 0, sq: 0.8, wide: 14 }],
    [3, {}],
  ],
  comet: [
    [0, { pitch: 20 }],
    [1, { pitch: -30, fr: 50, fl: 50, br: -40, bl: -40, wide: 26, jaw: 1, ear: 40, wing: 1 }],
    [2, { pitch: -34, fr: 40, fl: 40, br: -40, bl: -40, wide: 26, jaw: 1, ear: 30, wing: 0.6 }],
    [3, { fr: 20, fl: 20, br: -20, bl: -20 }],
  ],
  throw: [
    [0, {}],
    [1, { x: 0.9, y: 0.1, bend: -8, fr: 60, fl: 60, br: -40, bl: -40, jaw: 1, ear: -40 }],
    [2, { x: 0.8, sq: 0.9, jaw: 0.4 }],
    [2.3, { sq: 0.86, wag: 24, ear: 20 }],
    [3, {}],
  ],
};
const hops = (time: number) => Math.abs(Math.sin(time * 6));

const MANNERS: Record<Exclude<Kin, 'mole'>, Manners> = {
  // A kitten: springy, all spine, ends every blow a little sideways.
  lynx: {
    size: 1.26,
    middle: 0.38,
    nose: 0.56,
    stride: 1.25,
    bounce: 0.05,
    swing: 40,
    stand: { bend: 4, br: -4, bl: 8, fr: 6, fl: -4, tail: 14 },
    crouch: { sq: 0.72, bend: -14, nod: 10, fr: 28, fl: 22, br: 16, bl: 16, tail: 34, ear: -18 },
    // back arched, fur on end
    guard: {
      x: 0,
      y: 0.05,
      bend: -20,
      nod: -14,
      pitch: 6,
      yaw: 26,
      sq: 1.08,
      fr: -14,
      fl: -14,
      br: 18,
      bl: 18,
      tail: 72,
      ear: -58,
      shut: 0.5,
    },
    moves: {
      ...common,
      // hind legs first, like a hare
      light2: [
        [0, {}],
        [0.55, { x: 0.2, yaw: -90, bend: -14, sq: 0.9, ear: -20 }],
        [1, { x: 0.9, y: 0.3, yaw: -186, pitch: -34, br: -104, bl: -96, fr: 24, fl: 24, ear: -40, tail: 40 }],
        [2, { x: 0.9, y: 0.24, yaw: -196, pitch: -24, br: -80, bl: -74, fr: 20, fl: 20, ear: -30, tail: 40 }],
        [3, { yaw: -360 }],
      ],
    },
    spins: {
      rush: { by: 'pitch', turns: -3, from: 0.7, to: 2.3 },
      rise: { by: 'roll', turns: 2, from: 0.6, to: 2.2 },
      super: { by: 'pitch', turns: -8, from: 0.8, to: 1.88 },
      dive: { by: 'pitch', turns: -1, from: 0.1, to: 1 },
    },
    blade: { light: 'paw', light2: 'paw', heavy: 'nose', lift: 'nose', airLight: 'paw', sweep: 'tail', rise: 'paw', low: 'paw' },
    grab: [
      [0, { x: 0.8 }],
      [6, { x: 1.5, sq: 0.8, yaw: -60, fr: 50, br: -40, ear: -40 }],
      [11, { x: 1.7, sq: 0.8, yaw: -170, jaw: 1, ear: -30 }],
      [16, { x: 1.2, sq: 0.74, yaw: -180, jaw: 0.2, bend: 18, br: 40, bl: 40, fr: 40, fl: 40, ear: -50, tail: 40 }],
      [24, { x: 0.4, sq: 0.74, yaw: -184, jaw: 0.2, bend: 20, br: 44, bl: 44, fr: 44, fl: 44, ear: -50, tail: 50 }],
      [28, { x: 0.1, sq: 0.9, yaw: -360, ear: 20 }],
    ],
    // chases her own tail... his own tail, and is proud of it
    win: (t) => ({
      y: hops(t) * 0.5,
      sq: 0.94 + hops(t) * 0.1,
      bend: 14,
      nod: 12,
      jaw: 0.6,
      ear: 14,
      tail: 60,
      wag: Math.sin(t * 13) * 26,
      yaw: Math.sin(t * 1.6) * 24,
    }),
    roar: (t) => ({
      bend: 16,
      nod: 14,
      sq: 1.06,
      jaw: t > 12 && t < 48 ? 0.9 : 0,
      ear: -20,
      tail: 66,
      wag: Math.sin(t * 0.5) * 16,
      fr: t > 12 ? 40 : 0,
    }),
  },
  // A hatchling: low and heavy, leads with the forehead, thinks with the tail.
  drake: {
    size: 1.42,
    middle: 0.36,
    nose: 0.62,
    stride: 1.0,
    bounce: 0.028,
    swing: 32,
    stand: { bend: 6, tail: 6, nod: 2, wide: 4 },
    crouch: { sq: 0.76, bend: -8, nod: 6, wide: 16, tail: 20 },
    guard: { sq: 0.86, bend: -16, nod: -34, yaw: 8, wide: 16, fr: 14, fl: 14, tail: 44, ear: -20, shut: 0.9 },
    moves: {
      ...common,
      // short snaps
      light: [
        [0, {}],
        [0.6, { x: -0.12, bend: 10, nod: 16, jaw: 1 }],
        [1, { x: 0.96, y: 0.14, bend: 12, nod: 2, jaw: 0.95, fr: 26, fl: 26, br: -34, bl: -34, tail: -10 }],
        [1.5, { x: 0.96, y: 0.14, bend: 10, nod: -4, jaw: 0, fr: 24, fl: 24, br: -32, bl: -32, tail: -10 }],
        [2, { x: 0.9, y: 0.1, bend: 8, nod: -8, tilt: 16, br: -28, bl: -28 }],
        [3, {}],
      ],
      // the belly blow: up on the hind legs and down
      crown: [
        [0, {}],
        [0.7, { x: 0.3, y: 0.42, pitch: 62, bend: 18, nod: -14, fr: 60, fl: 60, br: -56, bl: -56, tail: -34, jaw: 0.6 }],
        [1, { x: 0.96, y: 0.7, pitch: 16, bend: 6, wide: 34, fr: 70, fl: 70, br: -50, bl: -50, tail: 10, jaw: 0.9 }],
        [2, { x: 0.9, y: 0.05, sq: 0.7, wide: 34, fr: 40, fl: 40, tail: 24 }],
        [3, {}],
      ],
    },
    spins: {
      rush: { by: 'pitch', turns: -2, from: 0.7, to: 2.3 },
      rise: { by: 'pitch', turns: 1, from: 0.9, to: 2.3 },
      super: { by: 'yaw', turns: 7, from: 0.7, to: 1.88 },
      dive: { by: 'pitch', turns: 1, from: 0.1, to: 1 },
    },
    blade: { light: 'nose', light2: 'paw', heavy: 'nose', sweep: 'tail', lift: 'nose', super: 'tail', low: 'nose' },
    grab: [
      [0, { x: 0.8, nod: -30 }],
      [9, { x: 1.35, sq: 0.66, nod: -40, bend: -14, wide: 14, shut: 1 }],
      [17, { x: 0.9, sq: 1.14, bend: 30, nod: 30, fr: -10, fl: -10, br: -20, bl: -20, jaw: 0.6, wide: 12 }],
      [24, { x: 0.2, sq: 1.04, bend: 22, nod: 24, jaw: 0.6, wide: 12 }],
      [35, { sq: 0.92, yaw: 0, ear: 10 }],
    ],
    win: (t) => ({
      bend: 26 + hops(t * 0.6) * 10,
      nod: 16,
      jaw: 0.8,
      sq: 1 + hops(t * 0.6) * 0.08,
      y: hops(t * 0.6) * 0.16,
      tail: 18,
      wag: Math.sin(t * 7) * 34,
      wide: 8,
    }),
    roar: (t) => ({
      bend: 20,
      nod: 18,
      jaw: t > 12 && t < 50 ? 1 : 0,
      sq: 1.05,
      wide: 10,
      tail: 24,
      fr: Math.sin(t * 0.5) * 26,
      shut: 0.4,
    }),
  },
  // A chick: two legs, a beak, and wings that promise more than they hold.
  crane: {
    size: 1.34,
    middle: 0.5,
    nose: 0.44,
    stride: 0.62,
    bounce: 0.045,
    swing: 46,
    stand: { nod: 2 },
    crouch: { sq: 0.72, pitch: -8, nod: 10, wing: 0.16 },
    guard: { sq: 0.86, yaw: 34, nod: -40, wing: 0.9, tail: 30, shut: 0.9 },
    moves: {
      ...common,
      light: [
        [0, {}],
        [0.6, { x: -0.14, pitch: 18, nod: 20, wing: 0.3 }],
        [1, { x: 0.97, y: 0.2, pitch: -26, nod: 14, br: -46, bl: -30, wing: 0.5 }],
        [2, { x: 0.8, y: 0.12, pitch: -14, nod: 4, br: -30, bl: -20, wing: 0.3 }],
        [3, {}],
      ],
      light2: [
        [0, {}],
        [0.5, { x: 0.2, pitch: 24, nod: 24, wing: 0.5 }],
        [1, { x: 0.98, y: 0.36, pitch: -34, nod: 18, tilt: 14, br: -40, bl: -56, wing: 0.9, jaw: 0.4 }],
        [2, { x: 0.86, y: 0.26, pitch: -18, nod: 6, br: -30, bl: -40, wing: 0.6 }],
        [3, {}],
      ],
      low: [
        [0, { sq: 0.8 }],
        [0.6, { sq: 0.78, pitch: 12, nod: 14 }],
        [1, { x: 0.95, sq: 0.8, pitch: -48, nod: 4, br: 30, bl: 30, wing: 0.6, tail: 40 }],
        [2, { x: 0.8, sq: 0.8, pitch: -36, br: 20, bl: 20, wing: 0.4, tail: 30 }],
        [3, { sq: 0.8 }],
      ],
      // both feet at once: they are far too big for him, so why waste them
      heavy: [
        [0, {}],
        [0.6, { x: -0.25, sq: 0.72, pitch: -10, wing: 0.9 }],
        [1, { x: 0.9, y: 0.6, pitch: 46, nod: -30, br: 78, bl: 70, wing: 1, tail: -20, jaw: 0.6 }],
        [2, { x: 0.86, y: 0.5, pitch: 52, nod: -30, br: 70, bl: 64, wing: 0.7, tail: -20, jaw: 0.5 }],
        [2.6, { x: 0.2, sq: 0.8, wing: 0.4 }],
        [3, {}],
      ],
      sweep: [
        [0, { sq: 0.8 }],
        [0.7, { yaw: 40, sq: 0.78, wing: 0.7 }],
        [1, { x: 0.7, yaw: 100, sq: 0.8, wing: 1, roll: 10 }],
        [2, { x: 0.7, yaw: 350, sq: 0.82, wing: 1, roll: -10 }],
        [3, { yaw: 360 }],
      ],
      airHeavy: [
        [0, { br: -20, bl: -20, wing: 0.6 }],
        [1, { x: 0.7, pitch: 30, nod: -26, br: 70, bl: 40, wing: 1, jaw: 0.5 }],
        [2, { x: 0.7, pitch: 24, nod: -26, br: 40, bl: 72, wing: 1, jaw: 0.5 }],
        [3, { wing: 0.5 }],
      ],
      airLight: [
        [0, { wing: 0.6 }],
        [1, { x: 0.86, pitch: -44, nod: 16, br: -50, bl: -50, wing: 0.9 }],
        [2, { x: 0.8, pitch: -34, br: -40, bl: -40, wing: 0.6 }],
        [3, { wing: 0.5 }],
      ],
    },
    spins: {
      rush: { by: 'pitch', turns: -3, from: 0.7, to: 2.3 },
      rise: { by: 'yaw', turns: 3, from: 0.6, to: 2.4 },
      super: { by: 'pitch', turns: -7, from: 0.8, to: 1.88 },
      dive: { by: 'pitch', turns: -1, from: 0.1, to: 1 },
    },
    blade: { light: 'nose', light2: 'nose', low: 'nose', airLight: 'nose', heavy: 'paw', airHeavy: 'paw', lift: 'nose' },
    grab: [
      [0, { x: 0.8, wing: 0.8 }],
      [9, { x: 0.95, pitch: -20, jaw: 0.6, wing: 1 }],
      [24, { x: 0.8, pitch: -34, wing: 1, br: -20, bl: -20, shut: 0.7 }],
      [30, { x: 0.6, pitch: 14, wing: 1, jaw: 1, br: 30, bl: 30 }],
      [38, { sq: 0.72, wing: 0.5, shut: 1 }],
    ],
    win: (t) => ({
      y: hops(t) * 0.42,
      wing: 0.6 + 0.4 * Math.sin(t * 26),
      nod: 22,
      jaw: hops(t) * 0.8,
      yaw: Math.sin(t * 1.4) * 34,
      br: -10,
      bl: -10,
    }),
    roar: (t) => ({ pitch: 8, nod: 22, jaw: t > 12 && t < 50 ? 1 : 0, wing: 0.7 + 0.3 * Math.sin(t * 0.7), sq: 1.08 }),
  },
  // A wet mitten: round, short in the leg, all nose. Knocks first and jumps back from the answer.
  desman: {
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
  },
};
/** A single beast may replace any part in its own src/cast/<name>/pup.ts. */
export const mannersOf = aspect<Manners>(MANNERS, import.meta.glob('../../cast/*/pup.ts', { eager: true, import: 'default' }));
