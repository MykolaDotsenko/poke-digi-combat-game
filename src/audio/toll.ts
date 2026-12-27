import { crack, ring, slam, wing, type Desk } from './foley';
import type { Toll } from '../sim/doom';

/** The cues of a sentence. The matter itself is seen, so here are only the big gestures: something gathers, turns, breaks and goes home. */
const steps = (d: Desk, notes: readonly number[], gap: number, vol: number) =>
  notes.forEach((f, i) => ring(d, f, i * gap, 1.3 - i * 0.08, vol * (0.75 + i * 0.07)));
export const TOLL: Record<Toll, (d: Desk) => void> = {
  gather: (d) => {
    d.tone('sine', 46, 118, 0, 0.8, 0.5, 0.6);
    d.air('hiss', 'bandpass', [300, 2600], 0, 0.8, 0.4, 1.1, 0.9);
  },
  /** the coat closes over the body */
  turn: (d) => {
    d.tone('sine', 92, 41, 0, 1.2, 0.6, 0.05);
    d.air('stone', 'bandpass', [700, 2400], 0, 1.1, 0.6, 0.8, 0.7);
    for (let i = 0; i < 7; i++) crack(d, 0.12 + i * 0.13, 0.12 + i * 0.03, 1800 + i * 260);
  },
  crack: (d) => {
    crack(d, 0, 0.7, 2600);
    d.tone('triangle', 210, 70, 0, 0.12, 0.5);
  },
  strike: (d) => {
    slam(1)(d);
    d.hiss('highpass', 6200, 900, 0, 0.3, 0.7);
    d.air('hiss', 'lowpass', [1400, 90], 0.08, 1.5, 0.7, 0.7, 0.05);
  },
  burst: (d) => {
    slam(0.8)(d);
    for (let i = 0; i < 9; i++) ring(d, 1500 + ((i * 977) % 2300), 0.02 + i * 0.045, 0.5, 0.13);
    d.air('stone', 'highpass', [3800, 1500], 0, 0.9, 0.7, 0.7, 0.03);
  },
  bell: (d) => {
    ring(d, 294, 0, 2.2, 0.55);
    ring(d, 588, 0.01, 1.4, 0.2);
    d.tone('sine', 98, 96, 0, 1.4, 0.4, 0.004);
  },
  /** the voice itself comes from his own habit; here is what answers it from the hills */
  howl: (d) => {
    for (const [at, f, v] of [
      [0.5, 220, 0.12],
      [0.95, 262, 0.09],
      [1.35, 196, 0.08],
    ]) {
      d.tone('triangle', f, f * 1.5, at, 0.5, v, 0.2);
      d.tone('triangle', f * 1.5, f * 1.2, at + 0.45, 1.1, v, 0.1);
    }
  },
  wind: (d) => {
    wing(d, 0, 0.55, 0.7, 260);
    d.tone('sine', 120, 52, 0.05, 0.4, 0.4, 0.1);
  },
  glow: (d) => {
    for (const f of [147, 220, 294, 440]) d.tone('triangle', f, f * 1.004, 0, 2, 0.12, 0.9);
    d.air('fire', 'lowpass', [240, 1500, 500], 0, 1.8, 0.7, 0.7, 0.5);
  },
  clang: (d) => {
    ring(d, 418, 0, 1.3, 0.6);
    ring(d, 1107, 0, 0.7, 0.3);
    slam(0.7)(d);
    crack(d, 0, 0.5, 4200);
  },
  'wind up': (d) => {
    d.tone('triangle', 110, 660, 0, 1.15, 0.18, 0.9);
    for (let i = 0; i < 8; i++) wing(d, i * (0.17 - i * 0.008), 0.16, 0.2 + i * 0.03, 340 + i * 60);
  },
  /** the spark is off: five steps up, in the scale of the temple */
  home: (d) => steps(d, [587, 698, 880, 1047, 1397], 0.13, 0.2),
};
