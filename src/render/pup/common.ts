import type { Frames, Pose } from './pose';
import type { Chat } from './chat';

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
  /** With its words, on top of how it stands. */
  chat: Chat;
}

export const BALL: Pose = { bend: -46, nod: -58, ear: -50, tail: -70, fr: 62, fl: 62, br: -58, bl: -58, sq: 0.94, shut: 1 };

export const common: Record<string, Frames> = {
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
export const hops = (time: number) => Math.abs(Math.sin(time * 6));
