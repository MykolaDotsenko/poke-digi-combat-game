import type { Frames, Pose } from '../pup/pose';

/**
 * Poses of the giant in the words of pup/pose.ts, with three of them read differently: `x` = metres ahead, `wing` = degrees
 * by which the front paws are bent up, `shut` = how far the belly swells. Rearing up he stands on his hind legs, so `pitch`
 * turns him about them; with the nose down he leans on the front ones.
 */
export const STAND: Pose = { nod: 5 };
const DEEP: Pose = { y: -2.6, pitch: -30, fr: 60, fl: 60, br: -40, bl: -40 };
/** Time runs as in pup/pose.ts/clock: 0 begins, 1 lands, 2 has done its work, 3 is over. */
export const MOVES: Record<string, Frames> = {
  // the head goes back, the jaw drops open, and the belly lights up behind it
  bite: [
    [0, STAND],
    [0.45, { x: -0.3, pitch: 5, bend: 12, nod: 16, jaw: 0.9, sq: 0.94, fr: -10, fl: -14, shut: 0.35, ear: 20 }],
    [0.85, { x: -0.36, pitch: 6, bend: 14, nod: 22, jaw: 1.55, sq: 0.92, fr: -14, fl: -18, shut: 0.5, ear: 26 }],
    [1, { x: 0.36, pitch: -5, bend: -6, nod: -14, jaw: 0.5, fr: 20, fl: 14, br: -20, bl: -24, ear: -20 }],
    [1.5, { x: 0.4, pitch: -6, bend: -8, nod: -20, jaw: 0, fr: 20, fl: 14, br: -20, bl: -24 }],
    [2.2, { x: 0.26, nod: -14, look: 10, jaw: 0.35, br: -10, bl: -12 }],
    [3, STAND],
  ],
  swipe: [
    [0, STAND],
    [0.6, { x: -0.16, yaw: 16, roll: -7, bend: 6, nod: 4, fr: -34, wing: -40, sq: 0.95, wide: 8 }],
    [1, { x: 0.18, yaw: -14, roll: 6, bend: -2, nod: -8, fr: 74, wing: 30, jaw: 0.4, br: -14, bl: -10 }],
    [2, { x: 0.2, yaw: -20, roll: 7, nod: -10, fr: 52, wing: 10, br: -14, bl: -10 }],
    [3, STAND],
  ],
  // the weight goes on the front paws, and the hind legs shoot out
  kick: [
    [0, STAND],
    [0.55, { x: -0.1, pitch: 4, sq: 0.9, br: 34, bl: 34, nod: -4, look: -18, ear: 20 }],
    [1, { x: 0.2, pitch: -26, br: -84, bl: -72, nod: 14, jaw: 0.6, tail: -30 }],
    [2, { x: 0.16, pitch: -16, br: -56, bl: -50, nod: 8, jaw: 0.3 }],
    [2.5, { sq: 0.93, nod: -6 }],
    [3, STAND],
  ],
  // up on the hind legs, both spades overhead
  wave: [
    [0, STAND],
    [0.3, { sq: 0.93, nod: -10, bend: -4 }],
    [0.72, { pitch: 44, bend: 12, nod: -18, fr: 84, fl: 74, wing: 40, jaw: 0.7, shut: 0.3, ear: 30 }],
    [0.88, { pitch: 48, bend: 14, nod: -14, fr: 96, fl: 88, wing: 46, jaw: 1, shut: 0.4, ear: 34 }],
    [1, { x: 0.12, pitch: -4, bend: -12, nod: -12, fr: 26, fl: 22, sq: 0.84, wide: 10, jaw: 0.3 }],
    [2, { x: 0.12, pitch: -2, bend: -8, nod: -16, fr: 18, fl: 16, sq: 0.9, wide: 8 }],
    [3, STAND],
  ],
  // knuckles on the floor: once, twice, and then with everything he has
  knock: [
    [0, { nod: -16, look: 8 }],
    [0.22, { bend: 6, fr: 52, wing: 30, nod: -10, look: 8, ear: 30 }],
    [0.345, { bend: -4, fr: 8, nod: -20, look: 8, ear: 30 }],
    [0.52, { bend: 6, fr: 54, wing: 30, nod: -10, look: 8, ear: 30 }],
    [0.655, { bend: -4, fr: 8, nod: -20, look: 8, ear: 30 }],
    [0.87, { pitch: 12, bend: 12, fr: 88, wing: 44, nod: -10, ear: 34 }],
    [1, { bend: -8, fr: 14, nod: -22, sq: 0.9, ear: 34 }],
    [2, { bend: -6, fr: 8, nod: -26, sq: 0.94, look: -14, tilt: 12, ear: 36 }],
    [2.8, { nod: -24, look: 14, tilt: -10, ear: 36 }],
    [3, STAND],
  ],
  // the forepaw scrapes, the head goes down to the floor
  rush: [
    [0, STAND],
    [0.25, { x: -0.2, sq: 0.92, bend: -8, nod: -10, fr: 34, wing: 20, jaw: 0.5 }],
    [0.42, { x: -0.26, sq: 0.9, bend: -10, nod: -8, fr: -36, wing: -30, jaw: 0.6 }],
    [0.6, { x: -0.32, sq: 0.89, bend: -10, nod: -8, fr: 34, wing: 20, jaw: 0.8 }],
    [0.78, { x: -0.38, sq: 0.88, bend: -10, nod: -6, fr: -36, wing: -30, jaw: 1 }],
    [1, { x: 0.1, sq: 0.94, bend: -8, nod: 2, jaw: 1.1, ear: -50 }],
    [2, { x: 0.1, sq: 0.94, bend: -8, nod: 2, jaw: 1.1, ear: -50 }],
    [2.4, { x: 0, sq: 0.88, pitch: 5, bend: 4, nod: -10, fr: 30, fl: 34, br: 14, bl: 14, jaw: 0.3 }],
    [3, STAND],
  ],
  sink: [
    [0, STAND],
    [0.3, { pitch: 16, bend: 8, nod: -26, fr: 74, fl: 60, wing: 30 }],
    [0.55, { y: -0.35, pitch: -18, bend: -10, nod: -34, fr: 20, fl: 26, br: -10, bl: -10 }],
    [1, DEEP],
    [2, DEEP],
    [3, DEEP],
  ],
  surface: [
    [0, { y: -2.7, pitch: 40, fr: 80, fl: 80 }],
    [0.9, { y: -2.2, pitch: 56, fr: 90, fl: 90, jaw: 0.8 }],
    [1, { y: -0.3, pitch: 62, bend: 10, nod: 6, fr: 96, fl: 88, wing: 40, jaw: 1.3, br: -30, bl: -26 }],
    [1.6, { y: 0.2, pitch: 54, bend: 12, nod: 4, fr: 84, fl: 76, wing: 30, jaw: 1.3, br: -20, bl: -16 }],
    [2.1, { y: 0, pitch: 12, bend: -4, nod: -10, fr: 40, fl: 36, jaw: 0.5 }],
    [2.3, { sq: 0.84, bend: -8, nod: -14, wide: 12, fr: 14, fl: 14 }],
    [3, STAND],
  ],
  turn: [
    [0, STAND],
    [0.5, { bend: 6, roll: 5, fr: 24, fl: -16, br: -16, bl: 20, nod: 4 }],
    [1, { bend: 4, roll: -3, fr: -14, fl: 20, br: 14, bl: -14 }],
    [2, STAND],
  ],
  belch: [
    [0, { pitch: 48, yaw: 26, shut: 1, nod: -20, fr: 30, fl: 30 }],
    [0.7, { pitch: 56, yaw: 16, shut: 1.25, bend: 12, nod: 10, fr: 20, fl: 20, sq: 1.04 }],
    [1, { x: 0.2, pitch: 6, bend: -6, nod: 2, shut: 0.2, jaw: 1.6, fr: 30, fl: 30, sq: 0.9, ear: -50 }],
    [2, { x: 0.2, pitch: 2, bend: -6, nod: 0, jaw: 1.4, fr: 20, fl: 20, sq: 0.9, ear: -40 }],
    [3, STAND],
  ],
};
/** He has sat down on his haunches, belly to the light; both paws rest on it. */
export const SAT: Pose = {
  pitch: 48,
  yaw: 26,
  bend: 8,
  nod: -26,
  fr: 34,
  fl: 28,
  wing: -30,
  wide: 6,
  shut: 1,
  jaw: 0.35,
  br: -8,
  bl: -8,
  sq: 0.97,
};
/** Teeth in the wall: the whole back end pulls. */
export const STUCK: Pose = { x: 0.24, sq: 0.95, bend: -4, nod: 8, jaw: 0.6, fr: 34, fl: 30, br: -14, bl: -8, ear: -30 };
export const ASLEEP: Pose = { sq: 0.8, bend: -9, nod: -15, wide: 30, fr: 26, fl: 30, br: -10, bl: -14, tilt: 9, jaw: 0.14, wing: 12 };
