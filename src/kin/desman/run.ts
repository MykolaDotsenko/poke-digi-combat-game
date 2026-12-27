import { gait, type Beat } from '../../render/gait';

/**
 * The run of a desman: she has never had to run, so she swims over the ground. Short in front, all paddles behind:
 * a round back, both hind feet pushing nearly at once, and a quick patter of small hands to stay ahead of them.
 */
const BEATS: readonly Beat[] = [
  // the small hands reach the ground
  { x: 0, hips: -74, spine: -10, chest: -2, head: 58, armN: 98, foreN: 14, handN: 6, legN: 40, shinN: -92, lift: 0.04 },
  // and patter away under the round back
  { x: 0.24, hips: -66, spine: -24, chest: -14, head: 66, armN: 44, foreN: 40, handN: -30, legN: 98, shinN: -96, lift: 0.02 },
  // the paddles are down, wide and flat
  { x: 0.46, hips: -58, spine: -20, chest: -10, head: 56, armN: 58, foreN: 78, handN: -34, legN: 92, shinN: -58, lift: 0.0 },
  // one long push, nose first
  { x: 0.7, hips: -72, spine: 2, chest: 6, head: 50, armN: 112, foreN: 40, handN: -6, legN: 14, shinN: -24, lift: 0.16 },
  { x: 0.87, hips: -80, spine: 4, chest: 8, head: 54, armN: 122, foreN: 10, handN: 12, legN: 0, shinN: -46, lift: 0.24 },
];
export const REACH = 2.2;
export const run = gait({ beats: BEATS, late: { arm: 0.18, leg: 0.05 }, wide: 12, tail: [14, -4] });
