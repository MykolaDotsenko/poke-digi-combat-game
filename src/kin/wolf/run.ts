import { gait, type Beat } from '../../render/gait';

/**
 * The run of a wolf. One stride: the front paws catch the ground, the back rounds, the hind legs come under him,
 * push, and for a moment nothing touches the ground at all.
 */
const BEATS: readonly Beat[] = [
  // front paws reach the ground, hind ones still behind
  { x: 0, hips: -84, spine: 2, chest: 4, head: 62, armN: 100, foreN: 6, handN: 14, legN: 26, shinN: -66, lift: 0.1 },
  // over the front paws, hind legs swing forward
  { x: 0.18, hips: -80, spine: -10, chest: -4, head: 64, armN: 70, foreN: 4, handN: -6, legN: 74, shinN: -104, lift: 0 },
  // rounded: everything under the belly
  { x: 0.36, hips: -68, spine: -24, chest: -14, head: 70, armN: 34, foreN: 38, handN: -40, legN: 120, shinN: -84, lift: 0.03 },
  // hind paws down, the front ones folded and on their way
  { x: 0.52, hips: -62, spine: -16, chest: -6, head: 58, armN: 74, foreN: 92, handN: -50, legN: 92, shinN: -52, lift: 0 },
  // the push
  { x: 0.68, hips: -72, spine: -2, chest: 4, head: 52, armN: 134, foreN: 52, handN: -20, legN: 36, shinN: -24, lift: 0.1 },
  // stretched, in the air
  { x: 0.84, hips: -82, spine: 6, chest: 9, head: 54, armN: 146, foreN: 10, handN: 10, legN: 8, shinN: -26, lift: 0.46 },
];
/** Metres of ground under one stride. */
export const REACH = 3.1;
export const run = gait({ beats: BEATS, late: { arm: 0.1, leg: 0.08 }, tail: [7, 0] });
