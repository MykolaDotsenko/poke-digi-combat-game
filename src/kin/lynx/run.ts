import { gait, type Beat } from '../../render/gait';

/**
 * The run of a lynx: low, long and all spine. Her legs are longer behind than in front, so she bends like a bow
 * twice in every stride: once gathered, once stretched, and there is air under her both times.
 */
const BEATS: readonly Beat[] = [
  // the near front paw reaches far out
  { x: 0, hips: -90, spine: 4, chest: 8, head: 64, armN: 112, foreN: 2, handN: 16, legN: 14, shinN: -60, lift: 0.1 },
  // over it, the head stays level
  { x: 0.16, hips: -88, spine: -8, chest: -4, head: 68, armN: 68, foreN: 4, handN: -8, legN: 62, shinN: -112, lift: 0 },
  // gathered: hind paws far ahead of the front ones, the first air
  { x: 0.34, hips: -70, spine: -30, chest: -20, head: 78, armN: 22, foreN: 46, handN: -46, legN: 132, shinN: -78, lift: 0.2 },
  // hind paws strike
  { x: 0.5, hips: -62, spine: -18, chest: -8, head: 62, armN: 74, foreN: 98, handN: -50, legN: 98, shinN: -44, lift: 0.02 },
  // the whole back opens
  { x: 0.66, hips: -76, spine: 2, chest: 8, head: 52, armN: 142, foreN: 48, handN: -14, legN: 28, shinN: -16, lift: 0.12 },
  // stretched from claw to claw, the second air
  { x: 0.84, hips: -90, spine: 10, chest: 14, head: 56, armN: 158, foreN: 4, handN: 12, legN: -8, shinN: -14, lift: 0.5 },
];
/** Metres of ground under one stride. */
export const REACH = 3.5;
export const run = gait({ beats: BEATS, late: { arm: 0.13, leg: 0.09 }, wide: 6, tail: [9, -2] });
