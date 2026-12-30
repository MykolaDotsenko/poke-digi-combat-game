import { hops, type Manners } from '../../render/pup/common';
import { idol } from '../../render/pup/idol';

/** A stump that thinks: slower than the oak one, rounder in every movement, and always asking with its whole body. */
const pup: Partial<Manners> = {
  // Asks with his head on one side, waits, and asks from the other.
  chat: (loud, late, t) => ({ tilt: 16 * Math.sin(t * 1.2), nod: 4 - 9 * loud, wing: 0.1 + 0.66 * late, sq: 0.05 * late }),
  size: 1.36,
  stride: 0.5,
  bounce: 0.036,
  stand: { nod: 0, tilt: 5, wing: 0.16 },
  crouch: { sq: 0.7, nod: 4, wing: 0.24, wide: 6 },
  guard: { sq: 0.76, nod: -20, wing: 0.9, shut: 1, wide: 8 },
  moves: {
    ...idol.moves,
    // the mushroom is not only a hat
    heavy: [
      [0, {}],
      [0.62, { x: -0.16, sq: 0.7, pitch: 8, nod: -18, wing: 0.5 }],
      [1, { x: 0.95, y: 0.42, sq: 1.12, pitch: -62, nod: -8, br: -40, bl: -40, wing: 0.9, shut: 1 }],
      [2, { x: 0.88, y: 0.22, pitch: -48, nod: -10, br: -30, bl: -30, wing: 0.7, shut: 0.8 }],
      [2.6, { x: 0.3, sq: 0.86, wing: 0.4, tilt: -16 }],
      [3, {}],
    ],
    // stamps, and listens what comes of it
    shot: [
      [0, {}],
      [0.6, { y: 0.24, sq: 1.08, wing: 0.9, nod: 10 }],
      [1, { sq: 0.7, wing: 0.3, wide: 10, nod: -8 }],
      [2, { sq: 0.82, wing: 0.3, tilt: 20, nod: -10 }],
      [3, {}],
    ],
    trick: [
      [0, {}],
      [0.7, { sq: 0.8, nod: -14, wing: 0.1, shut: 1 }],
      [1, { sq: 1.1, nod: 14, wing: 1, jaw: 0.6 }],
      [2.4, { sq: 1.06, nod: 12, wing: 0.9, jaw: 0.4, tilt: 12 }],
      [3, {}],
    ],
  },
  spins: { ...idol.spins, rise: { by: 'yaw', turns: 2, from: 0.6, to: 2.4 }, super: { by: 'yaw', turns: 5, from: 0.8, to: 1.88 } },
  win: (t) => ({
    y: hops(t * 0.7) * 0.16,
    sq: 1 + 0.06 * hops(t * 0.7),
    tilt: Math.sin(t * 3) * 18,
    wing: 0.5 + 0.2 * Math.sin(t * 6),
    nod: 10,
    jaw: 0.3 + hops(t * 0.7) * 0.3,
    shut: 0.4,
  }),
  roar: (t) => ({
    tilt: t > 12 && t < 50 ? 24 : 0,
    nod: 16,
    jaw: t > 12 && t < 26 ? 0.7 : 0,
    wing: t > 26 && t < 50 ? 0.8 : 0.3,
    look: t > 30 && t < 50 ? 30 : 0,
    sq: 1.02,
  }),
};
export default pup;
