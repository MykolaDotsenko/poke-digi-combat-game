import { crack, ring, type Desk } from './foley';

/** How each of them calls out there, and what a step on air or a sail sounds like. */
export const HAILS: Record<string, (d: Desk) => void> = {
  'hail mys': (d) => {
    // two claws, one breath: up, a crack, and higher still
    d.tone('sine', 1180, 2350, 0, 0.17, 0.3, 0.02);
    d.tone('sine', 1760, 3140, 0.19, 0.34, 0.34, 0.02);
    d.tone('triangle', 1766, 3150, 0.19, 0.3, 0.07, 0.02);
    d.tone('sine', 3140, 2620, 0.5, 0.26, 0.16, 0.02);
    d.air('hiss', 'bandpass', [2400, 4200, 3300], 0, 0.7, 0.18, 5, 0.5);
    [0.62, 1.05, 1.5].forEach((t, i) => d.tone('sine', 2500, 2900, t, 0.22, 0.07 / (i + 1), 0.03));
  },
  'hail zivra': (d) => {
    d.cry([0.9, 2.1, 1.1], 0, 0.5, 0.55);
    d.air('spark', 'highpass', [1800, 6400, 2200], 0.02, 0.5, 0.42, 1, 0.3);
    d.tone('sawtooth', 240, 940, 0, 0.12, 0.12, 0.01);
    d.tone('sine', 110, 52, 0.05, 0.5, 0.4, 0.01);
    [0.34, 0.5, 0.71].forEach((t) => d.air('spark', 'highpass', [5200, 3000], t, 0.06, 0.24));
  },
  'hail perun': (d) => {
    d.air('stone', 'lowpass', [2600, 160], 0, 1.9, 0.6, 1, 0.02);
    d.tone('sine', 72, 34, 0, 1.6, 0.6, 0.01);
    [0.3, 0.62, 1.1].forEach((t, i) => d.tone('sine', 58, 36, t, 0.7, 0.3 / (i + 1), 0.05));
  },
  'stair perun': (d) => {
    d.air('spark', 'highpass', [4200, 1500], 0, 0.16, 0.32);
    d.tone('sine', 130, 48, 0, 0.3, 0.4, 0.004);
    d.air('stone', 'lowpass', [1500, 200], 0.02, 0.5, 0.3);
  },
  glide: (d) => d.air('hiss', 'bandpass', [420, 760, 420], 0, 0.3, 0.09, 1.2, 0.5),
  'hail kordrak': (d) => {
    // the breath first: it is a big bellows
    d.air('fire', 'lowpass', [240, 700, 300], 0, 0.22, 0.4, 1, 0.7);
    d.cry([0.42, 0.62, 0.3], 0.12, 0.95, 0.75);
    d.tone('sawtooth', 74, 46, 0.12, 0.9, 0.16, 0.05);
    d.tone('sine', 52, 33, 0.12, 1.3, 0.6, 0.03);
    d.air('fire', 'bandpass', [500, 1700, 380], 0.14, 1.1, 0.55, 0.9, 0.25);
    d.air('stone', 'lowpass', [700, 120], 0.7, 1.1, 0.24, 1, 0.3);
  },
  'hail tykhovii': (d) => {
    // a horn of bone: two notes that belong to each other, and the lake gives them back
    for (const [h, t, v] of [
      [587.3, 0, 0.26],
      [880, 0.2, 0.3],
    ]) {
      d.tone('triangle', h * 0.96, h, t, 0.5, v, 0.03);
      d.tone('sawtooth', h * 0.96, h, t, 0.42, v * 0.16, 0.04);
      d.tone('sine', h * 2, h * 2, t + 0.04, 0.6, v * 0.24, 0.06);
    }
    [0.9, 1.45, 2.1].forEach((t, i) => d.tone('sine', 880, 878, t, 0.6, 0.09 / (i + 1), 0.12));
    ring(d, 1760, 0.24, 1.2, 0.05);
  },
  'stair tykhovii': (d) => {
    d.air('hiss', 'bandpass', [340, 900, 280], 0, 0.26, 0.42, 0.9, 0.35);
    d.air('hiss', 'highpass', [2600, 4200], 0.03, 0.16, 0.1, 0.8, 0.4);
    d.tone('sine', 120, 62, 0, 0.2, 0.22, 0.02);
  },
  'hail vykhluna': (d) => {
    // knock, knock; and then a pause in which somebody listens
    [0, 0.1].forEach((t, i) => {
      d.tone('sine', 210 - i * 20, 92, t, 0.24, 0.6, 0.002);
      d.air('stone', 'bandpass', [1300, 500], t, 0.07, 0.6, 1.4, 0.01);
      ring(d, 520 + i * 74, t, 0.9, 0.16);
    });
    [0.62, 0.76, 1.3, 1.44].forEach((t, i) => ring(d, i % 2 ? 594 : 520, t, 0.5, 0.05 / (1 + (i >> 1))));
    d.tone('sine', 66, 58, 0.1, 1.5, 0.24, 0.05);
  },
  'hail veles': (d) => {
    // the way one calls cattle over a valley: low, then breaking upwards
    d.cry([0.5, 0.74, 1.12], 0, 0.7, 0.7);
    d.tone('triangle', 147, 220, 0, 0.42, 0.2, 0.06);
    d.tone('triangle', 220, 330, 0.4, 0.34, 0.18, 0.03);
    d.tone('triangle', 330, 294, 0.95, 0.5, 0.05, 0.1);
    // and something answers from the wood
    d.tone('sawtooth', 98, 82, 1.05, 0.7, 0.05, 0.2);
    d.air('hiss', 'bandpass', [1400, 2600, 900], 0.1, 1.2, 0.16, 1, 0.5);
  },
  'hail dazhboh': (d) => {
    // ha, ha, ha! every one a little higher, and gold after it
    [0, 0.15, 0.3, 0.46].forEach((t, i) => d.cry([0.8 + i * 0.07, 1.02 + i * 0.08, 0.76 + i * 0.05], t, 0.14, 0.6));
    [523.3, 659.3, 784, 1046.5, 1318.5].forEach((h, i) => {
      d.tone('sine', h, h, 0.08 + i * 0.09, 0.9, 0.12, 0.004);
      d.tone('triangle', h * 2, h * 2, 0.08 + i * 0.09, 0.3, 0.05, 0.002);
    });
    d.air('fire', 'bandpass', [900, 3200, 1200], 0, 0.8, 0.18, 1, 0.5);
  },
  'hail mokosha': (d) => {
    // three notes of a spinning song, hummed, with a string under them
    const song = [392, 440, 329.6];
    song.forEach((h, i) => {
      d.tone('triangle', h * 0.98, h, i * 0.19, 0.34, 0.26, 0.05);
      d.tone('sine', h * 2, h * 2, i * 0.19 + 0.02, 0.28, 0.09, 0.05);
      d.tone('sine', h / 2, h / 2, i * 0.19, 0.5, 0.16, 0.04);
    });
    d.tone('sawtooth', 196, 196, 0, 1.4, 0.05, 0.004);
    song.forEach((h, i) => d.tone('sine', h * 2, h * 2, 0.95 + i * 0.19, 0.4, 0.04, 0.08));
  },
  'hail medobir': (d) => {
    // a hum through the nose, a fifth under it, and forty thousand wings that take up the note
    for (const [h, v] of [
      [98, 0.34],
      [147, 0.2],
      [196, 0.12],
    ]) {
      d.tone('triangle', h * 0.94, h, 0, 1.15, v, 0.1);
      d.tone('sine', h, h * 1.01, 0.05, 1.3, v * 0.8, 0.12);
    }
    [392, 396.5, 587.3, 592].forEach((h, i) => d.tone('sawtooth', h, h * 1.015, 0.18 + i * 0.05, 1.3, 0.035, 0.22));
    d.air('hiss', 'bandpass', [380, 820, 520], 0.15, 1.3, 0.2, 6, 0.4);
    [1.15, 1.6].forEach((t, i) => d.tone('triangle', 196, 194, t, 0.5, 0.06 / (i + 1), 0.12));
  },
  'hail svaroh': (d) => {
    // a hammer that was forged by himself on a stone that was not
    crack(d, 0, 0.5, 2400);
    d.tone('sine', 96, 40, 0, 0.5, 0.8, 0.002);
    for (const [h, v, t] of [
      [311, 0.3, 2.6],
      [739, 0.18, 1.9],
      [1245, 0.12, 1.3],
      [2093, 0.06, 0.8],
    ])
      d.tone('sine', h, h * 0.998, 0.004, t, v, 0.002);
    d.air('spark', 'highpass', [5200, 2600], 0, 0.3, 0.4, 1, 0.02);
    [0.8, 1.5].forEach((t, i) => d.tone('sine', 311, 310, t, 0.9, 0.09 / (i + 1), 0.02));
  },
};
