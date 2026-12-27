import type { Desk } from './foley';

/** The small noises of the habits (src/kin/<kin>/habits.ts names them): fur, feathers, breath, a tap on the floor. All of them are quiet. */
type Noises = Record<string, (d: Desk) => void>;

const thud = (d: Desk) => {
    d.tone('sine', 150, 62, 0, 0.13, 0.4);
    d.air('hiss', 'lowpass', [700, 200], 0, 0.1, 0.35, 0.8, 0.03);
  },
  /** A whole coat shaken out, side to side. */
  ruffle =
    (low: number, beats: number, every: number, vol: number) =>
    (d: Desk): void => {
      for (let i = 0; i < beats; i++)
        d.air('hiss', 'bandpass', [low, low * 2.4, low * 1.2], i * every, every * 1.3, vol * (1 - (i / beats) * 0.7), 0.9, 0.4);
    },
  /** Two short breaths drawn in. */
  sniff = (d: Desk) => {
    d.air('hiss', 'bandpass', [1900, 3600], 0, 0.09, 0.22, 2.2, 0.6);
    d.air('hiss', 'bandpass', [2100, 4100], 0.13, 0.08, 0.18, 2.2, 0.6);
  },
  sneeze = (d: Desk) => {
    d.cry([1.5, 2.1, 1], 0, 0.14, 0.4);
    d.air('hiss', 'highpass', [2600, 1500], 0.02, 0.2, 0.55, 0.7, 0.06);
  },
  /** Asleep: in, and slowly out. */
  snooze = (d: Desk) => {
    d.air('hiss', 'bandpass', [420, 760, 520], 0, 0.7, 0.16, 1.6, 0.7);
    d.air('hiss', 'lowpass', [620, 240], 0.85, 0.9, 0.18, 1.2, 0.25);
  };

/** What every beast can say, small or grown. */
const all: Noises = {
  // somebody large, heard through the floor
  heart: (d) => d.tone('sine', 74, 44, 0, 0.16, 0.5, 0.006),
  thud,
  // out of breath: in through the teeth, out through the whole chest, twice
  pant: (d) => {
    for (const t of [0, 0.3]) {
      d.air('hiss', 'bandpass', [900, 1900], t, 0.11, 0.2, 1.2, 0.6);
      d.air('hiss', 'bandpass', [1300, 520], t + 0.13, 0.15, 0.3, 1, 0.2);
    }
  },
  // toes on the floor
  hop: (d) => {
    d.tone('sine', 128, 66, 0, 0.07, 0.2);
    d.air('hiss', 'lowpass', [1100, 400], 0, 0.06, 0.18, 0.8, 0.05);
  },
  sniff,
  sneeze,
  snooze,
  ruffle: ruffle(760, 7, 0.06, 0.3),
  peep: (d) => d.cry([1.4, 1.95, 1.7], 0, 0.13, 0.28),
  giggle: (d) => {
    for (let i = 0; i < 4; i++) d.cry([1.75 - i * 0.07, 2.1 - i * 0.07, 1.6 - i * 0.07], i * 0.115, 0.08, 0.26 - i * 0.03);
  },
};
const lynx: Noises = {
  ...all,
  lick: (d) => d.air('hiss', 'bandpass', [900, 2600, 1500], 0, 0.15, 0.2, 1.8, 0.45),
  // a motor behind the ribs, in and out
  purr: (d) => {
    for (let i = 0; i < 26; i++) {
      const out = i > 12,
        k = Math.sin(((i % 13) / 12) * Math.PI);
      d.tone('triangle', out ? 62 : 74, out ? 50 : 60, i * 0.042 + (out ? 0.06 : 0), 0.04, 0.05 + 0.16 * k, 0.012);
    }
  },
  static: (d) => {
    d.air('spark', 'highpass', [3200, 5200], 0, 0.22, 0.14, 0.8, 0.3);
    d.tone('sine', 1760, 2350, 0.03, 0.08, 0.05, 0.02);
    d.tone('sine', 2350, 1980, 0.13, 0.07, 0.04, 0.02);
  },
  // thunder behind three hills
  far: (d) => {
    d.air('hiss', 'lowpass', [90, 210, 60], 0, 1.7, 0.9, 0.6, 0.16);
    d.tone('sine', 52, 30, 0.05, 1.3, 0.4, 0.2);
    d.cry([1.9, 2.2, 1.6], 0.07, 0.1, 0.2);
  },
  yawn: (d) => {
    d.cry([1.1, 1.7, 0.7], 0, 0.8, 0.22);
    d.air('hiss', 'bandpass', [700, 1500, 500], 0.1, 0.9, 0.16, 1.2, 0.4);
  },
  ruffle: ruffle(900, 7, 0.062, 0.3),
  // a cat that has had enough
  spit: (d) => {
    d.air('hiss', 'highpass', [1900, 4200, 2600], 0, 0.42, 0.34, 0.8, 0.12);
    d.cry([1.2, 1.5, 0.9], 0.02, 0.2, 0.2);
  },
  crackle: (d) => {
    for (let i = 0; i < 5; i++) d.air('spark', 'highpass', [2600, 5400], i * 0.07, 0.06, 0.3 - i * 0.04, 0.8, 0.05);
    d.tone('sine', 90, 48, 0, 0.3, 0.4, 0.01);
  },
  mew: (d) => d.cry([1.5, 2, 1.7], 0, 0.14, 0.26),
};
const drake: Noises = {
  ...all,
  warm: (d) => {
    d.air('hiss', 'bandpass', [380, 900, 460], 0, 0.75, 0.34, 0.9, 0.3);
    d.air('fire', 'lowpass', [900, 1400], 0.12, 0.7, 0.3, 0.7, 0.3);
  },
  // scale on scale
  rub: (d) => {
    for (let i = 0; i < 4; i++) d.air('hiss', 'bandpass', i % 2 ? [1300, 700] : [700, 1400], i * 0.125, 0.12, 0.2, 2, 0.5);
  },
  scratch: (d) => {
    for (let i = 0; i < 3; i++) d.air('stone', 'bandpass', [1700, 2500], i * 0.11, 0.09, 0.26, 1.6, 0.4);
  },
  // a fist on a chest with a furnace in it
  drum: (d) => {
    d.tone('sine', 118, 52, 0, 0.2, 0.6, 0.002);
    d.air('stone', 'lowpass', [900, 260], 0, 0.09, 0.4, 0.8, 0.02);
    d.air('fire', 'bandpass', [500, 1200], 0.05, 0.25, 0.22, 0.8, 0.2);
  },
  puff: (d) => d.air('hiss', 'lowpass', [500, 1500, 300], 0, 0.42, 0.34, 0.8, 0.2),
  grumble: (d) => d.cry([0.7, 0.85, 0.6], 0, 0.55, 0.2),
  // a kettle that has been patient for a long time
  steam: (d) => {
    d.air('hiss', 'highpass', [1200, 3600, 1800], 0, 1, 0.34, 0.8, 0.2);
    d.tone('sine', 1150, 1480, 0.08, 0.7, 0.035, 0.3);
  },
  ruffle: ruffle(420, 5, 0.1, 0.32),
  coo: (d) => d.cry([1.1, 1.35, 1], 0, 0.32, 0.18),
};
const crane: Noises = {
  ...all,
  // a beak going down a quill
  preen: (d) => {
    for (let i = 0; i < 6; i++) d.air('hiss', 'bandpass', [2600 + i * 160, 3800], i * 0.075, 0.045, 0.16, 2.6, 0.3);
    d.tone('triangle', 1300, 900, 0.46, 0.03, 0.09, 0.002);
  },
  ruffle: ruffle(620, 8, 0.055, 0.32),
  // a beak on the ice
  peck: (d) => {
    d.tone('triangle', 1250, 700, 0, 0.035, 0.22, 0.001);
    d.tone('sine', 420, 260, 0, 0.09, 0.26, 0.001);
  },
  startle: (d) => {
    d.cry([1.6, 2.2, 1.7], 0, 0.18, 0.34);
    for (let i = 0; i < 4; i++) d.air('hiss', 'bandpass', [300, 1100, 400], 0.05 + i * 0.14, 0.16, 0.42 - i * 0.08, 0.9, 0.4);
  },
  unfold: (d) => d.air('hiss', 'bandpass', [260, 1200, 520], 0, 0.7, 0.36, 0.9, 0.45),
  flap: (d) => {
    for (let i = 0; i < 5; i++) d.air('hiss', 'bandpass', [500, 1500, 700], i * 0.06, 0.07, 0.26, 1, 0.4);
    d.cry([1.5, 1.9, 1.6], 0.1, 0.1, 0.2);
  },
};
const desman: Noises = {
  ...all,
  tap: (d) => {
    d.tone('triangle', 390, 250, 0, 0.05, 0.22, 0.001);
    d.tone('sine', 205, 96, 0, 0.15, 0.42, 0.001);
  },
  // the same, from far below, and the water between carries it
  answer: (d) => {
    d.tone('sine', 104, 58, 0, 0.42, 0.5, 0.012);
    d.tone('sine', 312, 300, 0.01, 0.8, 0.07, 0.03);
    d.air('hiss', 'lowpass', [420, 130], 0, 0.3, 0.3, 1.4, 0.1);
  },
  // one drop out of an ear
  plop: (d) => {
    d.tone('sine', 420, 980, 0.02, 0.06, 0.2, 0.004);
    d.tone('sine', 190, 120, 0, 0.05, 0.2, 0.002);
  },
  shake: (d) => {
    ruffle(760, 9, 0.066, 0.32)(d);
    for (let i = 0; i < 9; i++) d.tone('sine', 900 + ((i * 7) % 5) * 210, 1500, 0.1 + i * 0.07, 0.03, 0.05, 0.004);
  },
};
const god: Noises = {
  ...all,
  // thunder in the next valley; it has heard its name
  far: (d) => {
    d.air('hiss', 'lowpass', [80, 220, 60], 0, 1.6, 0.8, 0.6, 0.2);
    d.tone('sine', 50, 30, 0.05, 1.2, 0.4, 0.2);
  },
  hum: (d) => d.cry([0.9, 1.05, 0.85], 0, 0.5, 0.2),
  cough: (d) => {
    for (const t of [0, 0.19]) {
      d.cry([1.2, 1.35, 0.9], t, 0.09, 0.3);
      d.air('hiss', 'bandpass', [900, 500], t, 0.08, 0.2, 1, 0.1);
    }
  },
  // stone on whetstone
  whet: (d) => {
    d.air('stone', 'bandpass', [1800, 3200], 0, 0.3, 0.32, 1.8, 0.5);
    d.tone('triangle', 1500, 1850, 0.04, 0.2, 0.04, 0.1);
  },
  toss: (d) => d.air('hiss', 'bandpass', [300, 1000, 400], 0, 0.3, 0.3, 1.2, 0.5),
  catch: (d) => {
    d.tone('triangle', 300, 220, 0, 0.08, 0.34, 0.002);
    d.air('hiss', 'lowpass', [1400, 400], 0, 0.06, 0.3, 0.9, 0.03);
  },
  // a small wooden body
  tock: (d) => {
    d.tone('triangle', 620, 520, 0, 0.05, 0.3, 0.001);
    d.tone('sine', 300, 240, 0, 0.08, 0.28, 0.001);
  },
  creak: (d) => {
    for (let i = 0; i < 5; i++) d.tone('sawtooth', 150 + i * 9, 170 + i * 11, i * 0.055, 0.05, 0.05, 0.01);
  },
  rumble: (d) => {
    d.air('hiss', 'lowpass', [140, 320, 90], 0, 0.5, 0.45, 0.7, 0.2);
    d.tone('sine', 92, 60, 0, 0.35, 0.3, 0.05);
  },
};
const wolf: Noises = {
  ...all,
  // one voice, and the whole steppe is listening
  howling: (d) => {
    for (const k of [1, 2]) {
      d.tone('sine', 180 * k, 294 * k, 0, 0.5, 0.26 / k, 0.3);
      d.tone('sine', 294 * k, 311 * k, 0.4, 0.8, 0.26 / k, 0.12);
      d.tone('sine', 311 * k, 207 * k, 1.05, 0.7, 0.2 / k, 0.12);
    }
    d.air('hiss', 'bandpass', [420, 800, 440], 0, 1.6, 0.08, 2.4, 0.4);
  },
  // from behind three hills, and not alone
  answer: (d) => {
    for (const [f, t, v] of [
      [220, 0, 0.09],
      [262, 0.16, 0.06],
      [196, 0.3, 0.05],
    ] as const) {
      d.tone('sine', f * 0.7, f, t, 0.4, v, 0.24);
      d.tone('sine', f, f * 1.04, t + 0.32, 0.5, v, 0.1);
      d.tone('sine', f * 1.04, f * 0.74, t + 0.74, 0.6, v, 0.1);
    }
  },
  huff: (d) => d.air('hiss', 'lowpass', [900, 1500, 400], 0, 0.2, 0.36, 0.9, 0.15),
  growl: (d) => {
    for (let i = 0; i < 22; i++)
      d.tone('sawtooth', 72 + (i % 3) * 5, 60, i * 0.036, 0.032, 0.13 * Math.sin((i / 21) * Math.PI) + 0.02, 0.006);
    d.air('hiss', 'lowpass', [400, 300], 0, 0.8, 0.16, 1, 0.3);
  },
  // the same, from somebody who weighs as much as a loaf
  growlet: (d) => {
    for (let i = 0; i < 16; i++)
      d.tone('sawtooth', 168 + (i % 3) * 11, 150, i * 0.034, 0.03, 0.07 * Math.sin((i / 15) * Math.PI) + 0.01, 0.006);
  },
  scratch: (d) => {
    for (let i = 0; i < 6; i++) d.air('hiss', 'bandpass', [1500, 2700, 1300], i * 0.095, 0.07, 0.24, 1.8, 0.4);
  },
  shake: ruffle(820, 8, 0.066, 0.34),
  lick: (d) => d.air('hiss', 'bandpass', [900, 2400, 1400], 0, 0.15, 0.18, 1.8, 0.45),
  whine: (d) => d.cry([1.5, 1.8, 1.3], 0, 0.42, 0.16),
  yip: (d) => d.cry([1.5, 2.1, 1.4], 0, 0.09, 0.3),
  howlet: (d) => {
    d.cry([1.3, 1.9, 1.8], 0, 0.5, 0.24);
    d.cry([1.8, 1.9, 1.2], 0.46, 0.5, 0.2);
  },
};
const squirrel: Noises = {
  ...all,
  // everything she knows, all of it at once
  chitter: (d) => {
    for (let i = 0; i < 11; i++) {
      const f = 1500 + 420 * Math.sin(i * 2.1);
      d.tone('triangle', f, f * 1.35, i * 0.052 + (i > 5 ? 0.09 : 0), 0.032, 0.13 - i * 0.004, 0.002);
      d.air('hiss', 'bandpass', [2600, 3800], i * 0.052 + (i > 5 ? 0.09 : 0), 0.03, 0.12, 2, 0.2);
    }
  },
  // tongue against the sabres: no, no, no
  tsk: (d) => {
    for (const t of [0, 0.15, 0.3]) {
      d.air('hiss', 'bandpass', [4200, 2200], t, 0.035, 0.42, 1.6, 0.03);
      d.tone('triangle', 1250, 640, t, 0.03, 0.16, 0.001);
    }
  },
  whisper: (d) => {
    for (let i = 0; i < 7; i++) d.air('hiss', 'bandpass', [2300 + 700 * Math.sin(i * 1.9), 3500, 2100], i * 0.115, 0.1, 0.17, 2.4, 0.4);
  },
  // both paws over the face, quick as a brush
  wash: (d) => {
    for (let i = 0; i < 6; i++) d.air('hiss', 'bandpass', [1700, 3300, 1500], i * 0.075, 0.06, 0.2, 1.7, 0.4);
  },
  brush: ruffle(980, 6, 0.09, 0.32),
  gnaw: (d) => {
    for (let i = 0; i < 9; i++) {
      d.air('stone', 'bandpass', [2300 + (i % 2) * 500, 1500], i * 0.062, 0.04, 0.3, 2, 0.05);
      d.tone('triangle', 520 + (i % 3) * 40, 380, i * 0.062, 0.03, 0.12, 0.001);
    }
  },
  // birch bark: the lid comes off
  tube: (d) => {
    d.tone('triangle', 420, 760, 0, 0.06, 0.3, 0.001);
    d.air('hiss', 'bandpass', [1300, 2600], 0.03, 0.12, 0.2, 1.4, 0.2);
  },
  rustle: (d) => {
    for (let i = 0; i < 5; i++) d.air('hiss', 'highpass', [3200 + i * 260, 4600], i * 0.07, 0.05, 0.13, 0.8, 0.3);
  },
  tap: (d) => {
    for (const t of [0, 0.09]) d.tone('triangle', 780, 430, t, 0.04, 0.26, 0.001);
  },
  gasp: (d) => {
    d.air('hiss', 'bandpass', [1500, 3400], 0, 0.16, 0.3, 1.6, 0.7);
    d.cry([1.6, 2.3, 2.1], 0.02, 0.1, 0.16);
  },
  huff: (d) => d.air('hiss', 'bandpass', [1500, 2300, 700], 0, 0.14, 0.32, 1, 0.1),
  chirr: (d) => {
    for (let i = 0; i < 14; i++)
      d.tone('sawtooth', 330 + (i % 2) * 40, 300, i * 0.03, 0.026, 0.06 * Math.sin((i / 13) * Math.PI) + 0.01, 0.004);
  },
};
const bear: Noises = {
  ...all,
  // the hive on his belt: many small voices on nearly one note
  hum: (d) => {
    for (let i = 0; i < 5; i++) d.tone('sawtooth', 208 + i * 5, 214 + i * 4, i * 0.05, 1, 0.018, 0.3);
    d.air('hiss', 'bandpass', [420, 520, 430], 0, 1.1, 0.12, 6, 0.4);
  },
  // two claws on a lid
  knockknock: (d) => {
    for (const t of [0, 0.16]) {
      d.tone('triangle', 330, 210, t, 0.07, 0.34, 0.001);
      d.tone('sine', 165, 120, t, 0.09, 0.26, 0.001);
    }
  },
  pop: (d) => {
    d.tone('sine', 240, 520, 0, 0.05, 0.36, 0.001);
    d.air('hiss', 'bandpass', [900, 1800], 0.02, 0.07, 0.2, 1.4, 0.2);
  },
  slurp: (d) => {
    d.air('hiss', 'bandpass', [500, 1900, 900], 0, 0.32, 0.24, 3, 0.7);
    d.tone('sine', 170, 300, 0.24, 0.08, 0.12, 0.01);
  },
  // bark against a back that has been waiting for it all winter
  rub: (d) => {
    for (let i = 0; i < 5; i++) d.air('stone', 'bandpass', [900, 1500, 700], i * 0.17, 0.14, 0.24, 1.2, 0.5);
  },
  yawn: (d) => {
    d.cry([0.9, 1.25, 0.6], 0, 0.95, 0.2);
    d.air('hiss', 'bandpass', [420, 900, 300], 0, 1.05, 0.22, 1.2, 0.4);
  },
  grumble: (d) => {
    for (let i = 0; i < 16; i++)
      d.tone('sawtooth', 58 + (i % 4) * 4, 50, i * 0.045, 0.04, 0.12 * Math.sin((i / 15) * Math.PI) + 0.02, 0.008);
  },
  huff: (d) => d.air('hiss', 'lowpass', [700, 1200, 300], 0, 0.26, 0.42, 0.9, 0.15),
  // and that was the last of his patience
  growlup: (d) => {
    d.cry([0.6, 1.25, 0.8], 0, 0.6, 0.42);
    d.tone('sine', 62, 40, 0, 0.5, 0.36, 0.05);
  },
  honk: (d) => d.cry([1.3, 1.6, 1.1], 0, 0.16, 0.28),
  clap: (d) => {
    d.air('hiss', 'bandpass', [1300, 700], 0, 0.05, 0.4, 1, 0.02);
    d.tone('sine', 170, 90, 0, 0.07, 0.3, 0.001);
  },
};
export const fuss = { lynx, wolf, squirrel, bear, drake, crane, desman, god };
