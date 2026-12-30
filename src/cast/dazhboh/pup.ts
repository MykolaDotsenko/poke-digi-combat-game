import { hops, type Manners } from '../../render/pup/common';
import { idol } from '../../render/pup/idol';

/** A linden boy who cannot stand still: every step is half a jump, and both arms are already open. */
const pup: Partial<Manners> = {
  // Arms up from the first word: it is morning.
  chat: (loud, late, t) => ({
    y: 0.08 * loud,
    nod: 9 - 9 * loud,
    nearUp: 0.1 + 0.62 * late,
    farUp: 0.1 + 0.62 * loud,
    nearOut: 26 * loud,
    elbow: 26 * (1 - late),
    roll: 6 * Math.sin(t * 3.2),
  }),
  size: 1.32,
  stride: 0.44,
  bounce: 0.075,
  stand: { nod: 8, tilt: -4, wing: 0.42 },
  crouch: { sq: 0.72, nod: 12, wing: 0.7, wide: 4 },
  // hides behind his own hands and looks between the fingers
  guard: { sq: 0.84, nod: -12, wing: 0.16, nearOut: 86, farOut: 92, elbow: 58, shut: 0.7, wide: 6 },
  moves: {
    ...idol.moves,
    // the whole sunrise goes ahead of him
    heavy: [
      [0, {}],
      [0.6, { x: -0.2, sq: 0.74, pitch: 14, nod: 10, wing: 0.9 }],
      [1, { x: 1.05, y: 0.5, sq: 1.16, pitch: -56, nod: -14, br: -46, bl: -46, wing: 1, shut: 0.6 }],
      [2, { x: 0.95, y: 0.2, pitch: -40, nod: -8, br: -30, bl: -30, wing: 0.8 }],
      [2.6, { x: 0.3, sq: 0.84, wing: 0.7, jaw: 0.4 }],
      [3, {}],
    ],
    // catches one and lets it go
    shot: [
      [0, {}],
      [0.6, { sq: 0.8, nod: -6, wing: 0.05, nearOut: 40, farOut: 40, elbow: 70, fist: 0.8, pitch: 8 }],
      [1, { x: 0.16, sq: 1.12, nod: 12, wing: 0.4, nearOut: 104, farOut: 104, jaw: 0.7 }],
      [2, { x: 0.1, nod: 8, wing: 0.7, nearOut: 60, farOut: 60, jaw: 0.4 }],
      [3, {}],
    ],
    trick: [
      [0, {}],
      [0.6, { sq: 0.78, nod: -18, wing: 0, shut: 1 }],
      [1, { y: 0.2, sq: 1.16, nod: 18, wing: 1, jaw: 0.9 }],
      [2.2, { sq: 1.04, nod: 14, wing: 1, jaw: 0.6 }],
      [3, {}],
    ],
  },
  spins: { ...idol.spins, rise: { by: 'yaw', turns: 3, from: 0.6, to: 2.4 }, super: { by: 'pitch', turns: -5, from: 0.8, to: 1.9 } },
  win: (t) => ({
    y: hops(t * 1.5) * 0.34,
    sq: 1 + 0.1 * hops(t * 1.5),
    tilt: Math.sin(t * 4.2) * 10,
    // waves to everybody at once
    wing: -0.24 + 0.16 * Math.sin(t * 13),
    nearOut: 160,
    farOut: 160,
    nod: 14,
    jaw: 0.5 + hops(t * 1.5) * 0.4,
    shut: 0.3,
  }),
  roar: (t) => ({
    y: t > 10 && t < 54 ? hops(t * 0.075) * 0.2 : 0,
    nod: 16,
    jaw: t > 10 && t < 54 ? 0.8 : 0.1,
    wing: t > 10 && t < 54 ? 1 : 0.4,
    look: t > 26 && t < 40 ? 26 : 0,
    sq: 1.03,
  }),
};
export default pup;
