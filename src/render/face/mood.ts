import type { Fighter } from '../../sim/types';
import { maxHp, moveOf } from '../../sim/fighter';

/** What a beast feels, read from what happens to it in the fight, and what that does to its face. Nothing here draws. */

/**
 * The strings of a face, 0..1 unless said otherwise.
 * up, low = lids closing from above and from below; tilt = brows, -1 pleading … 1 furious; smile = lids and corners of the mouth
 * bent by joy; snarl = lips drawn off the teeth; ears = -1 flat … 1 pricked; wide = eyes torn open; gape = jaw, in degrees;
 * round = lips, -1 drawn wide as for “i” … 1 pursed as for “u”: only speech does that.
 */
export const CHANNELS = ['up', 'low', 'tilt', 'smile', 'snarl', 'ears', 'wide', 'gape', 'round'] as const;
export type Channel = (typeof CHANNELS)[number];
export type Look = Record<Channel, number>;
export type Mood = 'calm' | 'keen' | 'strike' | 'rage' | 'brace' | 'pain' | 'dread' | 'out' | 'weary' | 'glad' | 'proud' | 'awe';
/** How a beast wears its feelings: only what differs from everybody. */
export type Temper = Partial<Record<Mood, Partial<Look>>>;

const MOODS: Record<Mood, Partial<Look>> = {
  calm: { up: 0.1, tilt: 0.12 },
  keen: { up: 0.16, low: 0.1, tilt: 0.5, ears: 0.4 },
  strike: { up: 0.14, low: 0.16, tilt: 0.85, snarl: 0.6, ears: -0.4 },
  rage: { up: 0.1, low: 0.2, tilt: 1, snarl: 1, ears: -1, wide: 0.35, gape: 5 },
  brace: { up: 0.34, low: 0.3, tilt: 0.6, snarl: 0.45, ears: -0.7 },
  pain: { up: 0.62, low: 0.56, tilt: 0.75, snarl: 0.95, ears: -1, gape: 9 },
  dread: { tilt: -1, wide: 1, ears: -0.9, gape: 14 },
  out: { up: 0.8, low: 0.17, tilt: -0.45, ears: -0.6, gape: 4 },
  weary: { up: 0.42, low: 0.1, tilt: -0.6, ears: -0.45, gape: 6 },
  glad: { up: 0.42, low: 0.62, smile: 1, ears: 0.6, gape: 6 },
  proud: { up: 0.34, low: 0.24, tilt: 0.4, smile: 0.6, ears: 0.3 },
  awe: { wide: 0.8, tilt: 0.3, ears: 0.8, gape: 3 },
};
/** How much of the way to a new face is made in one tick: a wince is instant, a smile takes its time. */
const PACE: Partial<Record<Mood, number>> = {
  pain: 0.75,
  dread: 0.4,
  rage: 0.4,
  strike: 0.45,
  brace: 0.5,
  glad: 0.12,
  out: 0.14,
  calm: 0.09,
};
export const paceOf = (m: Mood) => PACE[m] ?? 0.16;

export const plain = (): Look => ({ up: 0, low: 0, tilt: 0, smile: 0, snarl: 0, ears: 0, wide: 0, gape: 0, round: 0 });
/** The face for a mood, as this beast wears it. */
export function wear(mood: Mood, temper: Temper | undefined, out: Look): Look {
  const all = MOODS[mood],
    own = temper?.[mood];
  for (const c of CHANNELS) out[c] = own?.[c] ?? all[c] ?? 0;
  return out;
}

/** What else the picture knows about this moment. */
export interface Around {
  foe?: Fighter;
  /** it is held, or its opponent's finale plays */ held?: boolean;
  /** it holds somebody, or its own finale plays */ holds?: boolean;
}
/** The fight of one beast, told as a feeling. */
export function feel(f: Fighter, { foe, held, holds }: Around): Mood {
  if (held) return f.hp > 0 || f.state === 'thrown' ? 'dread' : 'out';
  switch (f.state) {
    case 'hit':
      return 'pain';
    case 'blockstun':
    case 'guard':
      return 'brace';
    case 'thrown':
      return 'dread';
    case 'launched':
      // the blow first, then the fall
      return f.t < 14 ? 'pain' : 'dread';
    case 'ko':
      return f.y > 0 ? 'pain' : 'out';
    case 'down':
      return 'out';
    case 'getup':
      return f.t < 10 ? 'pain' : 'rage';
    case 'win':
      return 'glad';
    case 'taunt':
      return 'proud';
    case 'surging':
      return f.t < 26 ? 'awe' : 'rage';
    case 'attack': {
      const m = moveOf(f);
      if (!m) return 'strike';
      if (f.t > m.startup + m.active + m.recovery * 0.6) return 'keen';
      return holds || m.heavy || m.cost || m.id === 'finale' ? 'rage' : 'strike';
    }
    default:
      if (holds) return 'rage';
      if (foe && (foe.state === 'ko' || foe.hp <= 0)) return 'proud';
      if (foe?.state === 'surging') return 'dread';
      if (f.hp < maxHp(f) * 0.28) return 'weary';
      if (foe && (Math.abs(f.x - foe.x) < 2400 || foe.state === 'attack')) return 'keen';
      return 'calm';
  }
}

const roll = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
/** 0 = open, 1 = shut. A blink comes when it likes, now and then two in a row, never like a clock. */
export function blinking(time: number, who: number) {
  const EVERY = 2.7,
    n = Math.floor(time / EVERY + who),
    at = (time / EVERY + who - n) * EVERY - roll(n + who * 31) * 2.1,
    one = (t: number) => (t > 0 && t < 0.17 ? Math.sin((t / 0.17) * Math.PI) ** 0.6 : 0);
  return Math.max(one(at), roll(n * 3 + who) > 0.78 ? one(at - 0.24) : 0);
}
/** An ear turns to a sound nobody else has heard: degrees. */
export function twitch(time: number, who: number) {
  const n = Math.floor(time / 1.9 + who),
    t = (time / 1.9 + who - n) * 1.9 - roll(n * 7 + who) * 1.2;
  return roll(n * 5 + who) > 0.55 && t > 0 && t < 0.4 ? Math.sin(t * 40) * (1 - t / 0.4) * 13 : 0;
}
/** A jaw within its limit: it opens freely at first, and ever harder towards the end. Below nought is open. */
export const hinge = (deg: number, most?: number) => (most ? (deg < 0 ? most * (Math.exp(deg / most) - 1) : 0) : deg);
