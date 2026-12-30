import type { Manners } from '../../render/pup/common';

const beat = (t: number, from: number, to: number) => (t > from && t < to ? 1 : 0);
/** An oak log that has just found out what fists are for. */
const pup: Partial<Manners> = {
  stand: { nod: 2, wing: 0.14, nearOut: 16, farOut: 10, elbow: 26, fist: 0.7 },
  // One fist on the hip, the other one hammers every word into the table that is not there.
  chat: (loud, late, t) => ({
    y: 0.07 * loud,
    nod: 6 - 10 * loud,
    roll: 5 * Math.sin(t * 2.6),
    nearOut: 8 + 58 * late,
    nearUp: 0.16,
    farUp: 0.34,
    farOut: -26,
    elbow: 30 + 26 * (1 - loud),
    fist: 0.3,
  }),
  // drums on his own chest, and it sounds like a barrel
  roar: (t) => ({
    pitch: 6,
    nod: 24,
    sq: 1.08,
    jaw: beat(t, 12, 50),
    nearOut: 46 + 26 * Math.sin(t * 0.8) * beat(t, 8, 50),
    farOut: 46 - 26 * Math.sin(t * 0.8) * beat(t, 8, 50),
    wing: 0.2,
    elbow: 78,
    fist: 0.3,
  }),
};
export default pup;
