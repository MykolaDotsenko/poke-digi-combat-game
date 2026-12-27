import type { Bed } from './air';
import type { Desk } from './foley';

/** What the picture of an arena reports to the ear: lightning in the sky, the bell of the drowned town, birds or fish that flee. */
export type Sign = 'storm' | 'toll' | 'flock';
/** How an arena sounds. */
export interface Tone {
  /** its air */
  bed: (b: Bed) => void;
  /** small things that happen by themselves: seconds between two of them on average, and the sound */
  life: readonly (readonly [every: number, play: (d: Desk) => void])[];
  /** what the feet touch; `k` = weight, about 1 for a landing */
  step: (d: Desk, k: number) => void;
  /** what a heavy blow shakes loose, on top of the blow itself; `k` = .6 … 1.6 */
  struck: (d: Desk, k: number) => void;
  signs?: Partial<Record<Sign, (d: Desk, k: number) => void>>;
}

export const any = (a: number, b: number) => a + Math.random() * (b - a),
  one = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
/** Air leaves a liquid: the smaller the bubble, the higher it rings. */
export const blob = (d: Desk, f: number, at: number, vol: number, dur = 0.09) => {
  d.tone('sine', f, f * 2.2, at, dur, vol, dur * 0.25);
  d.tone('sine', f * 2.1, f * 3.7, at + dur * 0.55, dur * 0.4, vol * 0.3, 0.004);
};
/** Small wings, quick at first: every beat is a puff of air. */
export const wings = (d: Desk, k: number) => {
  const n = Math.round(5 + k * 6);
  for (let bird = 0; bird < 3; bird++)
    for (let i = 0; i < n; i++) {
      const at = bird * 0.07 + i * (0.052 + i * 0.0022) + Math.random() * 0.012;
      d.air('hiss', 'bandpass', [any(900, 1500), any(500, 700)], at, 0.045, 0.2 * (1 - i / n) ** 1.2 * (0.6 + k * 0.4), 1.2, 0.35);
    }
};
/** Thunder: a long roll that comes in heaps; `far` = seconds after the flash. */
export const thunder = (d: Desk, k: number, far: number, dark = 1) => {
  d.air('hiss', 'lowpass', [420 / dark, 90], far, 0.5, 0.42 * k, 0.7, 0.08);
  for (let i = 0; i < 6; i++)
    d.air('hiss', 'lowpass', [any(110, 210) / dark, 48], far + 0.12 + i * any(0.28, 0.42), any(0.7, 1.3), k * (0.95 - i * 0.13), 0.9, 0.3);
  d.tone('sine', 58 / dark, 30, far, 2.2, 0.3 * k, 0.12);
};
/** Lake ice under strain. High notes run through a sheet faster than low ones, so far away a crack arrives as a falling whistle. */
export const strain = (d: Desk, at: number, vol: number, top = 2100, long = 0.42) => {
  d.tone('sine', top, 130, at, long, vol, 0.004);
  d.tone('sine', top * 0.62, 95, at + 0.012, long * 1.25, vol * 0.8, 0.006);
  d.tone('triangle', 104, 61, at + long * 0.35, long * 1.6, vol * 0.5, 0.05);
};
/** Grains that keep falling after a blow, fewer and fewer. */
export const trickle = (d: Desk, from: number, n: number, f: number, vol: number) => {
  for (let i = 0; i < n; i++) {
    const at = from + 1.15 * (i / n) ** 1.6 + Math.random() * 0.05;
    d.air('stone', 'bandpass', [f * any(0.8, 1.5), f * 0.7], at, any(0.05, 0.12), vol * (1 - (i / n) * 0.7), 1.4, 0.03);
  }
};
/** A small bell: the note, and its shadow an octave higher. */
export const chime = (d: Desk, h: number, at: number, vol: number, long = 0.7) => {
  d.tone('sine', h, h * 0.998, at, long, vol);
  d.tone('triangle', h * 2.01, h * 2, at, long * 0.5, vol * 0.4);
};
