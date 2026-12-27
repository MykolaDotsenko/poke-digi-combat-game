import type { Element } from '../sim/types';
import { EPIC } from '../sim/constants';
import { TICK, type Desk } from './foley';

/** The sound of an epic strike: the call, a breath that rises, the voice of its element, and one weight for every blow. */

/** What each element says while the strike lasts: `at` = the first blow, `len` = until the last one, seconds. */
type Voice = (d: Desk, at: number, len: number, blows: readonly number[]) => void;
const chord = (d: Desk, f: readonly number[], at: number, dur: number, vol: number, type: OscillatorType = 'triangle') =>
  f.forEach((h, i) => d.tone(type, h, h * 1.004, at + i * 0.02, dur, vol / (1 + i * 0.35), 0.05));
const VOICES: Partial<Record<Element, Voice>> = {
  storm: (d, _, __, blows) =>
    blows.forEach((t) => {
      d.hiss('highpass', 7800, 1500, t - 0.03, 0.18, 1);
      d.tone('sawtooth', 2400, 190, t - 0.05, 0.26, 0.3);
      d.hiss('bandpass', 1400, 160, t + 0.05, 0.9, 0.6, 0.8);
    }),
  ember: (d, at, len) => {
    d.hiss('lowpass', 300, 1900, at - 0.12, len + 0.7, 1);
    d.hiss('bandpass', 900, 620, at, len + 0.5, 0.7, 0.6);
    d.tone('sawtooth', 62, 47, at, len + 0.7, 0.5, 0.08);
    d.tone('sawtooth', 93, 70, at, len + 0.5, 0.3, 0.08);
  },
  frost: (d, at, len, blows) => {
    blows.forEach((t, i) => d.tone('sine', 1174.7 * 1.0595 ** (i * 2), 1174.7 * 1.0595 ** (i * 2), t, 0.7, 0.24));
    d.hiss('highpass', 5200, 9000, at, len, 0.18);
    d.hiss('highpass', 8200, 2400, at + len, 0.7, 0.9);
    [2093, 2637, 3322, 3951].forEach((h, i) => d.tone('sine', h, h * 0.99, at + len + i * 0.03, 1.5, 0.2));
  },
  hum: (d, at, len) => {
    d.hiss('lowpass', 220, 1300, at - 0.3, len + 0.9, 1);
    d.hiss('bandpass', 500, 2300, at, len + 0.6, 0.5, 0.5);
    [73.4, 110, 146.8].forEach((h) => d.tone('sine', h, h * 1.12, at - 0.2, len + 0.9, 0.42, 0.2));
  },
  thunder: (d, at, len) => {
    d.tone('sawtooth', 880, 90, at - 0.3, 0.34, 0.22);
    [523, 784, 1318].forEach((h, i) => d.tone('square', h, h * 0.99, at + i * 0.008, 0.9, 0.12));
    d.hiss('highpass', 8000, 1200, at + len - 0.03, 0.24, 1);
    for (let i = 0; i < 4; i++) d.hiss('lowpass', 240 - i * 30, 48, at + len + 0.08 + i * 0.28, 0.9, 0.95 - i * 0.18);
  },
  root: (d, at, len, blows) => {
    blows.forEach((t) => {
      d.air('stone', 'bandpass', [420, 260], t - 0.06, 0.4, 0.8, 1.4);
      d.tone('triangle', 96, 58, t, 0.4, 0.5);
    });
    chord(d, [98, 146.8, 196], at, len + 0.8, 0.32, 'sawtooth');
  },
  sun: (d, at, len, blows) => {
    chord(d, [146.8, 220, 293.7, 440], at - 0.2, len + 1.1, 0.3, 'sawtooth');
    blows.forEach((t, i) => d.tone('triangle', 587 + (i % 2) * 147, 440, t, 0.24, 0.24));
    d.hiss('bandpass', 700, 1500, at, len + 0.4, 0.4, 0.6);
  },
  thread: (d, at, len, blows) => {
    blows.forEach((t, i) => d.tone('triangle', 440 * 1.0595 ** (i * 3), 440 * 1.0595 ** (i * 3) * 1.01, t, 0.32, 0.32));
    d.air('hiss', 'bandpass', [900, 3200, 1500], at - 0.15, len + 0.3, 0.7, 1, 0.5);
    d.hiss('highpass', 6000, 1800, at + len, 0.3, 0.8);
    d.tone('square', 1760, 330, at + len, 0.16, 0.2);
  },
  forge: (d, _, __, blows) =>
    blows.forEach((t, i) => {
      [523, 831, 1397, 2217].forEach((h, k) =>
        d.tone(k ? 'sine' : 'triangle', h, h * 0.996, t + k * 0.004, 1.3 + i * 0.4, 0.3 / (1 + k * 0.4)),
      );
      d.hiss('highpass', 5200, 2600, t, 0.16, 0.7);
      d.tone('sine', 74 - i * 8, 28, t, 0.9, 1);
    }),
  pack: (d, at, len, blows) => {
    [220, 277, 330].forEach((h, i) => d.tone('sine', h * 0.8, h * 1.2, at - 1.1 + i * 0.16, 1.1, 0.24, 0.3));
    blows.forEach((t) => {
      d.hiss('bandpass', 1900, 420, t - 0.02, 0.14, 1, 1.2);
      d.tone('sawtooth', 82, 46, t - 0.04, 0.5, 0.5);
    });
    d.tone('sawtooth', 55, 49, at, len + 0.4, 0.3, 0.1);
  },
  resin: (d, at, len, blows) => {
    d.hiss('bandpass', 500, 1500, at - 0.15, len + 0.7, 0.9, 1.6);
    d.hiss('bandpass', 1700, 900, at, len + 0.5, 0.5, 2.4);
    blows.forEach((t, i) => d.tone('triangle', [587, 698, 880, 1047][i % 4], 523, t, 0.12, 0.22));
  },
  honey: (d, at, _, blows) => {
    // seven stars, seven bells, before anything falls
    [392, 440, 523, 587, 659, 784, 880].forEach((h, i) => d.tone('sine', h, h, at - 1.45 + i * 0.13, 1.3, 0.22));
    blows.forEach((t, i) => {
      d.tone('sine', 62 - i * 8, 24, t, 1.3, 1);
      d.air('stone', 'lowpass', [900, 220], t, 0.7, 0.9);
    });
  },
};
/** `gap` ticks lie between two of its `n` blows. */
export function epicSound(d: Desk, el: Element, lead: number, n: number, gap: number) {
  const pause = EPIC * TICK,
    blows = Array.from({ length: n }, (_, i) => lead + i * gap * TICK),
    len = (n - 1) * gap * TICK;
  // the gong of the call, and everything drawn in
  d.tone('sine', 98, 49, 0, 1.2, 0.8);
  d.hiss('highpass', 6500, 2200, 0, 0.3, 0.4);
  d.air('hiss', 'bandpass', [260, 3600], 0.2, pause - 0.25, 0.55, 1.2, 0.9);
  for (const h of [73.4, 110.4, 147.2]) d.tone('sawtooth', h, h * 2, 0.25, pause - 0.3, 0.13, 0.8);
  d.shout(0.9, 1);
  d.cry([0.9, 1.25, 1.05], pause - 0.12, 0.85, 1);
  VOICES[el]?.(d, lead, len, blows);
  blows.forEach((t, i) => {
    const last = i === n - 1;
    d.tone('sine', last ? 92 : 120, last ? 24 : 46, t, last ? 1.5 : 0.22, last ? 1 : n > 4 ? 0.4 : 0.7);
    d.hiss('lowpass', last ? 2600 : 1300, 90, t, last ? 1.3 : 0.18, last ? 0.9 : 0.35);
  });
}
