import type { Timbre } from './talk';

/**
 * Voices of those who are nobody's beast: the teller, the stones, and whoever rules a country of the adventure.
 * Each is one row here; talk.ts lets it speak.
 */
export interface Tongue extends Timbre {
  /** hertz */ base: number;
  vol: number;
  /** 1 = as quick as a beast in the ring, more = slower */ pace: number;
  /** how much of it the place gives back */ hall: number;
}

export const TONGUES = {
  // Kodriia herself: a low, warm woman's voice that has all the time in the world
  teller: {
    kind: 'human', base: 172, breath: 0.34, vol: 0.48, pace: 1.06, hall: 0.35, tune: 0.8,
    waves: [[1, 'sawtooth', 0.62], [1.004, 'sawtooth', 0.34], [0.5, 'triangle', 0.3]], rough: [5.2, 0.05], sway: [5.2, 11], size: 1.06, chest: 0.42,
  },
  // carved heads that have not opened their mouths for a hundred years
  stone: {
    kind: 'human', base: 98, breath: 0.6, vol: 0.4, pace: 1.12, hall: 0.8, tune: 0.45,
    waves: [[1, 'sawtooth', 0.6], [1.5, 'triangle', 0.18], [0.5, 'sawtooth', 0.4]], rough: [17, 0.3], sway: [3, 8], size: 0.88, chest: 0.6,
  },
  // the noon heat over a field: thin, dry, and it shimmers
  lady: {
    kind: 'human', base: 262, breath: 0.95, vol: 0.42, pace: 1.02, hall: 0.55, tune: 1.25,
    waves: [[1, 'sawtooth', 0.46], [1.012, 'sawtooth', 0.4], [2.005, 'sine', 0.3]], rough: [11, 0.2], sway: [8.5, 26], size: 1.2, chest: 0.12,
  },
  // an old tree in the wind: it creaks first and speaks afterwards
  leshy: {
    kind: 'human', base: 88, breath: 0.5, vol: 0.46, pace: 1.14, hall: 0.3, tune: 1.3,
    waves: [[1, 'square', 0.3], [1.008, 'sawtooth', 0.6], [3.01, 'triangle', 0.12]], rough: [13.5, 0.44], sway: [2.3, 30], size: 0.94, chest: 0.5,
  },
  // more breath than voice, and there are always two of it
  shadow: {
    kind: 'human', base: 138, breath: 2.4, vol: 0.74, pace: 1.1, hall: 0.95, tune: 0.6,
    waves: [[1, 'sine', 0.36], [1.03, 'sawtooth', 0.16], [0.75, 'sawtooth', 0.2]], rough: [7, 0.24], sway: [1.7, 34], size: 1, chest: 0.3,
  },
  // very big, very quiet, and out of an empty hood
  cloak: {
    kind: 'human', base: 68, breath: 0.85, vol: 0.36, pace: 1.2, hall: 0.9, tune: 0.55,
    waves: [[1, 'sawtooth', 0.7], [1.006, 'sawtooth', 0.45], [2, 'triangle', 0.3]], rough: [4, 0.08], sway: [3.6, 7], size: 0.82, chest: 0.75,
  },
  // the first wave: words roll in and run back
  vyr: {
    kind: 'human', base: 116, breath: 1.2, vol: 0.34, pace: 1.08, hall: 0.6, tune: 1.05,
    waves: [[1, 'sawtooth', 0.6], [1.009, 'triangle', 0.5], [0.5, 'sine', 0.4]], rough: [6.4, 0.42], sway: [6.4, 38], size: 0.96, chest: 0.55,
  },
  // three heads: Heat is loud, Smoke is hoarse, Spark is the youngest
  heat: { kind: 'growl', base: 84, breath: 0.6, vol: 0.32, pace: 0.96, hall: 0.4, tune: 1.2, rough: [29, 0.38], size: 0.88 },
  smoke: { kind: 'growl', base: 106, breath: 1.9, vol: 0.36, pace: 1.14, hall: 0.45, tune: 0.7, rough: [21, 0.3], size: 0.95 },
  spark: { kind: 'growl', base: 186, breath: 0.4, vol: 0.46, pace: 0.92, hall: 0.35, tune: 1.5, rough: [34, 0.18], size: 1.18 },
} as const satisfies Record<string, Tongue>; // prettier-ignore
export type TongueId = keyof typeof TONGUES;
export const tongue = (id: TongueId): Tongue => TONGUES[id];
