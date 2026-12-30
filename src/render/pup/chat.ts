import { KEYS, type Full, type Pose } from './pose';
import { Words } from '../words';
import { clamp, ease } from '../body';

/** What the young do with their words: `loud` = the word itself, `late` = a moment after it, `t` = seconds. */
export type Chat = (loud: number, late: number, t: number) => Pose;

/** A word is never quite silent and never quite a shout: what lies between is all there is for the paws. */
const accent = (v: number) => ease(clamp((v - 0.18) / 0.5));

/** The young talk with everything they have. */
export class Chatter extends Words {
  shape(chat: Chat, stand: Pose, time: number, out: Full) {
    const k = ease(this.k);
    if (k < 0.004) return;
    const own = chat(accent(this.stress), accent(this.late), time);
    for (const n of KEYS) {
      const at = (stand[n] ?? (n === 'sq' ? 1 : 0)) + (own[n] ?? 0);
      out[n] += (at - out[n]) * k;
    }
    // towards those who watch, with both eyes
    out.yaw -= (8 + this.turned) * k;
  }
}
const sin = Math.sin;
/** A paw that pats every word into the floor, ears that go up with it. */
export const lynx: Chat = (loud, late, t) => ({
  sq: 0.05 * late,
  pitch: 6,
  nod: 5 - 12 * loud,
  fr: 6 + 58 * late,
  tilt: 11 * sin(t * 1.7),
  ear: 26 * late,
  wag: 24 * sin(t * 6),
});
/** Very grown up: chest out, hardly moves, and only the tail and one ear give him away. */
export const wolf: Chat = (loud, late, t) => ({ bend: 9, nod: 5 - 8 * loud, tilt: 14 * late, ear: 6 + 16 * late, wag: 24 * sin(t * 7) });
/** Everything at once, and both paws first. */
export const squirrel: Chat = (loud, late, t) => ({
  y: 0.07 * loud,
  pitch: 9,
  nod: 2 - 10 * loud,
  look: 9 * sin(t * 3.1),
  fr: 26 + 60 * late,
  fl: 26 + 60 * loud,
  ear: 22 * loud,
  wag: 16 * sin(t * 9),
});
/** Sits back on what he has to sit on, and one paw thinks aloud. */
export const bear: Chat = (loud, late, t) => ({
  pitch: 13,
  sq: -0.05,
  nod: -9 * loud,
  fr: 14 + 56 * late,
  roll: 5 * sin(t * 1.4),
  tilt: 9 * sin(t * 0.9),
  ear: 12 * late,
});
/** Stamps for every word that matters, and they all do. */
export const drake: Chat = (loud, late, t) => ({
  y: 0.07 * loud,
  pitch: 7,
  bend: 6,
  yaw: -13,
  nod: -6 - 10 * loud,
  fr: 54 * late,
  fl: 40 * (1 - late),
  tail: 16,
  wag: 28 * sin(t * 5),
});
/** Bobs like a ball of down on water and helps itself with what will be wings. */
export const crane: Chat = (loud, late, t) => ({
  y: 0.07 * loud,
  sq: 0.06 * late,
  nod: 2 - 10 * loud,
  tilt: 14 * sin(t * 1.1),
  nearUp: 0.12 + 0.86 * late,
  farUp: 0.12 + 0.6 * loud,
  nearOut: 24 * loud,
  elbow: 20 * (1 - late),
});
/** Rolls from side to side, for on land everything is funny. */
export const desman: Chat = (loud, late, t) => ({
  pitch: 6,
  roll: 9 * sin(t * 2.2),
  nod: 5 - 11 * loud,
  fr: 14 + 58 * late,
  fl: 14 + 58 * loud,
  tilt: -9 * sin(t * 1.3),
  wag: 20 * sin(t * 4),
});
/** Wood has no wrists: the whole arms go up with a loud word, and the log knocks. */
export const idol: Chat = (loud, late, t) => ({ y: 0.07 * loud, nod: 6 - 10 * loud, wing: 0.14 + 0.82 * late, roll: 6 * sin(t * 2.6) });
