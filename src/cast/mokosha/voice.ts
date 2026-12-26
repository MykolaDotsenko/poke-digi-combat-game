import { crash, crack, ring, slam, type Desk } from '../../audio/foley';
import type { Voice } from '../../audio/voice';

/** Thread through the air: thin, and it ends with a small snap. */
const lash = (d: Desk, h: number, [a, b, c]: [number, number, number], vol: number) => {
  d.air('hiss', 'bandpass', [a, b, c], 0, h + 0.1, vol, 2.4, h / (h + 0.1));
  d.air('hiss', 'highpass', [3800, 2400], h, 0.05, vol * 0.5, 0.9, 0.05);
};
/** A tight thread, plucked. */
const pluck = (d: Desk, f: number, at: number, dur: number, vol: number) => {
  d.tone('triangle', f * 1.015, f, at, dur, vol, 0.002);
  d.tone('sawtooth', f * 2.01, f * 2, at, dur * 0.28, vol * 0.16, 0.002);
  d.tone('sine', f * 3, f * 2.99, at, dur * 0.4, vol * 0.24, 0.002);
};
/** The whole loom, a string for every finger. Dorian, because it is evening. */
const HARP = [294, 349, 392, 440, 523, 587, 698, 880];
const harp = (d: Desk, at: number, n: number, step: number, vol: number, from = 0) => {
  for (let i = 0; i < n; i++) pluck(d, HARP[(from + i) % 8] * (from + i > 7 ? 2 : 1), at + i * step, 1.1 - i * 0.06, vol * (1 - i * 0.05));
};
/** The spindle hums while it turns. */
const hum = (d: Desk, at: number, dur: number, vol: number, f = 196) => {
  d.tone('triangle', f, f * 1.12, at, dur, vol, dur * 0.4);
  d.tone('sine', f * 1.5, f * 1.68, at, dur, vol * 0.5, dur * 0.4);
  d.air('hiss', 'bandpass', [f * 4, f * 7, f * 4], at, dur, vol * 0.9, 3, 0.5);
};
const bleat = (d: Desk, at: number, dur: number, vol: number, f = 330) => {
  const n = Math.round(dur * 17);
  for (let i = 0; i < n; i++) {
    const u = i / n,
      q = f * (1.06 - 0.22 * u) * (i % 2 ? 1 : 0.94);
    d.tone('sawtooth', q, q * 0.98, at + u * dur, dur / n + 0.012, vol * 0.13 * (1 - u * 0.4), 0.006);
    d.tone('triangle', q * 2.4, q * 2.3, at + u * dur, dur / n + 0.01, vol * 0.1 * (1 - u * 0.5), 0.006);
  }
  d.air('hiss', 'bandpass', [900, 1500, 800], at, dur, vol * 0.16, 1.6, 0.2);
};
const bell = (d: Desk, at: number, vol: number, f = 1240) => {
  d.tone('sine', f, f * 0.998, at, 0.5, vol, 0.002);
  d.tone('sine', f * 2.31, f * 2.3, at, 0.26, vol * 0.5, 0.002);
};
/** Small hoofs, many of them. */
const patter = (d: Desk, at: number, dur: number, vol: number, step = 0.045) => {
  for (let t = 0, i = 0; t < dur; t += step * (0.7 + 0.6 * ((i * 0.618) % 1)), i++) {
    const v = vol * (0.5 + 0.5 * Math.sin((t / dur) * Math.PI));
    d.tone('triangle', 260 - (i % 3) * 40, 110, at + t, 0.05, 0.3 * v, 0.002);
    if (i % 2) d.air('stone', 'bandpass', [1700, 900], at + t, 0.06, 0.32 * v, 1, 0.05);
  }
};

const voice: Partial<Voice> = {
  throat: { kind: 'growl', pitch: 176, length: 0.8, breath: 0.5 },
  root: 57,
  loud: 0.95,
  swings: {
    light: (d, h) => {
      d.air('hiss', 'bandpass', [500, 1500, 800], 0, h + 0.07, 0.6, 1.5, 0.7);
      d.tone('sine', 260, 180, h, 0.08, 0.2, 0.004);
    },
    light2: (d, h) => {
      lash(d, h, [800, 2400, 1200], 0.6);
      d.cry([1, 1.2, 1], h * 0.5, 0.1, 0.18);
    },
    low: (d, h) => lash(d, h, [700, 1900, 900], 0.56),
    airLight: (d, h) => lash(d, h, [760, 2200, 1000], 0.54),
    airHeavy: (d, h) => {
      lash(d, h, [340, 2100, 700], 0.9);
      d.cry([1, 1.4, 1], h * 0.35, 0.22, 0.36);
    },
    heavy: (d, h) => {
      hum(d, 0, h, 0.16, 220);
      lash(d, h, [300, 2600, 700], 1);
      pluck(d, 392, h, 0.3, 0.16);
      d.cry([0.95, 1.4, 1], h * 0.45, 0.24, 0.42);
    },
    lift: (d, h) => {
      lash(d, h, [260, 1900, 1400], 0.95);
      pluck(d, 523, h, 0.4, 0.14);
      d.cry([0.9, 1.6, 1.3], h * 0.35, 0.24, 0.38);
    },
    sweep: (d, h) => {
      lash(d, h, [280, 1500, 460], 0.9);
      d.cry([0.9, 1.2, 0.9], h * 0.4, 0.2, 0.28);
    },
    rise: (d, h) => {
      hum(d, 0, h + 0.4, 0.26, 262);
      harp(d, h, 5, 0.04, 0.15, 1);
      d.cry([0.9, 1.8, 1.5], h * 0.4, 0.34, 0.46);
    },
    dive: (d, h) => {
      d.cry([1.1, 1.6, 1], h * 0.3, 0.3, 0.42);
      d.air('hiss', 'bandpass', [2600, 480], h, 0.45, 0.85, 1.6, 0.4);
    },
    crown: (d, h) => {
      hum(d, 0, h, 0.2, 165);
      lash(d, h, [220, 1500, 320], 1.1);
      d.cry([0.8, 1.5, 0.9], h * 0.5, 0.3, 0.48);
    },
    // a skirt that has decided to be a storm
    rush: (d, h) => {
      for (let i = 0; i < 3; i++) d.air('hiss', 'bandpass', [260, 1400, 420], h + i * 0.1, 0.16, 0.8, 1.2, 0.5);
      hum(d, h * 0.6, 0.5, 0.26, 247);
      d.cry([1, 1.4, 1.1], h * 0.6, 0.28, 0.4);
    },
    lunge: (d, h) => {
      for (let i = 0; i < 3; i++) d.tone('sine', 170, 70, i * 0.07, 0.06, 0.26);
      lash(d, h, [340, 2200, 640], 0.95);
      d.cry([1, 1.4, 1], h * 0.3, 0.24, 0.4);
    },
    elbow: (d, h) => {
      d.air('hiss', 'bandpass', [340, 1100, 480], 0, h + 0.07, 0.74, 1.2, 0.7);
      d.tone('sine', 210, 120, h, 0.12, 0.32, 0.004);
    },
    hook: (d, h) => {
      lash(d, h, [1500, 800, 2300], 0.8);
      pluck(d, 330, h, 0.36, 0.18);
      d.cry([1.2, 1, 1.1], h * 0.6, 0.14, 0.26);
    },
    stamp: (d, h) => {
      d.air('hiss', 'bandpass', [300, 860, 320], 0, h + 0.05, 0.5, 1.3, 0.7);
      d.tone('triangle', 230, 90, h, 0.1, 0.5, 0.002);
      d.air('stone', 'bandpass', [1500, 800], h, 0.1, 0.45, 0.9, 0.04);
    },
    whirl: (d, h) => {
      for (const [t, v] of [
        [0, 0.6],
        [h * 0.5, 0.9],
        [h + 0.05, 0.6],
      ])
        d.air('hiss', 'bandpass', [300, 1700, 500], t, 0.2, v, 1.6, 0.5);
      hum(d, 0, h + 0.15, 0.2, 220);
      d.cry([0.9, 1.4, 1.1], h * 0.4, 0.3, 0.44);
    },
    throw: (d, h) => {
      lash(d, h, [460, 1300, 700], 0.5);
      pluck(d, 294, h, 0.2, 0.12);
    },
    shot: (d, h) => {
      hum(d, 0, h + 0.05, 0.16, 294);
      d.air('hiss', 'bandpass', [380, 1200, 700], h * 0.5, h * 0.6, 0.6, 1.4, 0.7);
      d.cry([1, 1.3, 1.1], h * 0.6, 0.14, 0.28);
    },
    trick: (d, h) => {
      lash(d, h, [420, 2800, 900], 0.9);
      pluck(d, 262, h, 0.5, 0.26);
      d.cry([1, 1.2, 0.9], h, 0.24, 0.36);
    },
    // two claps, a bell, and the ground
    super: (d, h) => {
      d.air('hiss', 'bandpass', [1900, 1200], h * 0.8, 0.07, 1.1, 0.9, 0.03);
      harp(d, 0, 6, 0.03, 0.13);
      bleat(d, h, 0.62, 1.1);
      bell(d, h + 0.1, 0.16);
      patter(d, h + 0.1, 1.15, 1);
      d.tone('sine', 44, 60, h, 1.2, 0.5, 0.5);
    },
    comet: (d, h) => {
      hum(d, 0, h + 0.35, 0.4, 330);
      d.cry([1, 1.7, 1], h * 0.5, 0.44, 0.52);
      d.air('hiss', 'bandpass', [2900, 460], h, 0.5, 0.95, 1.4, 0.5);
    },
    crater: (d) => {
      slam(0.95)(d);
      harp(d, 0, 8, 0.022, 0.2);
      hum(d, 0.02, 0.7, 0.3, 147);
    },
  },
  // Whatever hits her hits a thread, and the thread remembers the note.
  guarded: (d, k) => {
    pluck(d, 294, 0, 0.42 * k + 0.1, 0.34 * k);
    pluck(d, 440, 0.012, 0.3 * k + 0.08, 0.2 * k);
    d.tone('sine', 140, 62, 0, 0.12, 0.45 * k);
  },
  sounds: {
    laugh: (d) => {
      for (let i = 0; i < 3; i++) d.cry([1.15, 1.3 - i * 0.07, 1], i * 0.13, 0.09, 0.2 - i * 0.03);
    },
    // Three notes with the mouth closed; she has them from her mother, and that one from hers
    lull: (d) => {
      for (const [f, at, dur] of [
        [294, 0, 0.32],
        [349, 0.3, 0.22],
        [330, 0.52, 0.5],
      ])
        d.tone('triangle', f, f * 0.995, at, dur, 0.13, 0.06);
    },
    pluck: (d) => pluck(d, 440, 0, 0.7, 0.18),
    harp: (d) => harp(d, 0, 5, 0.07, 0.13),
    hum: (d) => hum(d, 0, 0.7, 0.18, 220),
    knot: (d) => {
      pluck(d, 262, 0, 0.6, 0.3);
      pluck(d, 392, 0.05, 0.6, 0.26);
      pluck(d, 587, 0.1, 0.9, 0.24);
      d.air('hiss', 'highpass', [4200, 2600], 0.1, 0.06, 0.5, 0.9, 0.05);
      d.tone('sine', 70, 40, 0.1, 0.5, 0.6);
    },
    bleat: (d) => bleat(d, 0, 0.42, 0.7, 370),
    shot: (d) => {
      d.air('hiss', 'bandpass', [700, 1900, 1100], 0, 0.45, 0.55, 1.8, 0.15);
      hum(d, 0, 0.4, 0.2, 349);
    },
    shatter: (d) => {
      pluck(d, 220, 0, 0.3, 0.24);
      crack(d, 0, 0.2, 3000);
    },
    // The thread holds.
    tie: (d) => {
      pluck(d, 523, 0, 0.5, 0.26);
      pluck(d, 698, 0.05, 0.6, 0.2);
    },
    snap: (d) => {
      d.tone('triangle', 880, 240, 0, 0.16, 0.36, 0.002);
      crack(d, 0, 0.36, 4400);
      d.air('hiss', 'bandpass', [2600, 700], 0.02, 0.24, 0.4, 2, 0.1);
    },
    ewe: (d) => {
      patter(d, 0, 0.4, 0.7);
      if (Math.random() < 0.5) bleat(d, 0.04, 0.3, 0.5, 320 + Math.random() * 130);
    },
    dive: (d) => {
      d.tone('triangle', 210, 70, 0, 0.12, 0.7, 0.002);
      d.air('stone', 'bandpass', [1500, 700], 0, 0.4, 0.7, 0.7, 0.04);
      pluck(d, 294, 0, 0.3, 0.16);
    },
    ascend: (d) => {
      d.tone('sine', 55, 220, 0, 1, 0.42, 0.8);
      hum(d, 0.1, 1, 0.34, 147);
      harp(d, 1.02, 8, 0.055, 0.26);
      harp(d, 1.5, 6, 0.05, 0.14, 4);
      bell(d, 1.05, 0.16, 880);
    },
    crater: (d) => {
      slam(0.8)(d);
      harp(d, 0, 6, 0.03, 0.24, 2);
    },
    heave: (d) => {
      pluck(d, 196, 0, 0.4, 0.3);
      d.cry([0.9, 1.3, 1.1], 0, 0.22, 0.4);
    },
    call: (d) => {
      pluck(d, 392, 0, 0.5, 0.34);
      d.air('hiss', 'bandpass', [500, 1700, 500], 0, 0.2, 0.6, 1.5, 0.4);
    },
    step: (d) => harp(d, 0.1, 3, 0.09, 0.2),
    loop: (d) => {
      d.air('hiss', 'bandpass', [500, 2600, 900], 0, 0.18, 0.9, 2, 0.5);
      pluck(d, 330, 0.06, 0.5, 0.36);
    },
    spin: (d) => {
      hum(d, 0, 0.6, 0.5, 294);
      for (let i = 0; i < 4; i++) d.air('hiss', 'bandpass', [400, 1800, 500], i * 0.1, 0.14, 0.7, 1.4, 0.5);
      d.cry([1, 1.5, 1.2], 0, 0.26, 0.44);
    },
    turn: (d) => {
      harp(d, 0, 8, 0.03, 0.2);
      bleat(d, 0.1, 0.8, 1.2);
      bell(d, 0.16, 0.18);
      patter(d, 0.3, 0.9, 0.9, 0.05);
      d.tone('sine', 40, 62, 0.2, 0.9, 0.6, 0.6);
    },
    flock: (d) => {
      patter(d, 0, 0.4, 1.4, 0.03);
      d.tone('sine', 120, 40, 0, 0.3, 0.8);
      bleat(d, 0.05, 0.26, 0.6, 300 + Math.random() * 120);
      bell(d, 0.03, 0.08, 1100 + Math.random() * 300);
    },
    woman: (d) => harp(d, 0, 6, 0.05, 0.24, 2),
    // The thread tightens, and everybody hears where it goes.
    draw: (d) => {
      d.tone('triangle', 147, 440, 0, 0.3, 0.3, 0.2);
      hum(d, 0, 0.3, 0.3, 165);
    },
    slam: (d) => {
      slam(0.8)(d);
      pluck(d, 196, 0.02, 0.6, 0.26);
    },
    crash: (d) => {
      crash(d);
      harp(d, 0.02, 8, 0.03, 0.34);
      [147, 220, 294].forEach((f, i) => pluck(d, f, 0.04 + i * 0.02, 2.4, 0.36));
      ring(d, 880, 0.12, 1.2, 0.1);
    },
  },
  dips: { turn: [0.5, 0.8], knot: [0.35, 0.6] },
};
export default voice;
