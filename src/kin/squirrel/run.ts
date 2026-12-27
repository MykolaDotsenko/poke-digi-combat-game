import { gait, type Beat } from '../../render/gait';

/**
 * The run of a squirrel is a row of leaps: both hind paws at once, a long arc, both front paws at once,
 * and the hind ones land in front of them. The tail comes after her like a wave.
 */
const BEATS: readonly Beat[] = [
  // front paws touch, the back is still an arc
  { x: 0, hips: -74, spine: -6, chest: 2, head: 60, armN: 92, foreN: 10, handN: 10, legN: 34, shinN: -74, lift: 0.08 },
  // the hind ones fly past them on both sides
  { x: 0.16, hips: -62, spine: -26, chest: -16, head: 70, armN: 58, foreN: 14, handN: -20, legN: 116, shinN: -96, lift: 0.04 },
  // gathered into a ball
  { x: 0.32, hips: -48, spine: -32, chest: -20, head: 72, armN: 62, foreN: 78, handN: -50, legN: 118, shinN: -112, lift: 0 },
  // both hind legs at once
  { x: 0.46, hips: -56, spine: -8, chest: 0, head: 54, armN: 118, foreN: 74, handN: -30, legN: 52, shinN: -40, lift: 0.22 },
  // the arc
  { x: 0.64, hips: -72, spine: 6, chest: 10, head: 48, armN: 150, foreN: 14, handN: 6, legN: -4, shinN: -20, lift: 0.72 },
  // paws forward, she looks where she will land
  { x: 0.82, hips: -84, spine: 4, chest: 6, head: 58, armN: 128, foreN: 2, handN: 16, legN: 8, shinN: -52, lift: 0.5 },
];
/** Metres of ground under one leap. */
export const REACH = 2.7;
export const run = gait({ beats: BEATS, late: { arm: 0.02, leg: 0.02 }, wide: 11, tail: [7, 0] });
