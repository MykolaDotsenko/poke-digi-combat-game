import { hops, type Manners } from '../../render/pup/common';
import { idol } from '../../render/pup/idol';

/** A block with a pot on it: hits downwards, with the pot, and looks what has become of it. */
const pup: Partial<Manners> = {
  // Every word is a nail.
  chat: (loud, late, t) => ({ y: 0.03 * late, sq: 0.04 * late, nod: 6 - 15 * loud, wing: 0.14 + 0.62 * loud, roll: 3 * Math.sin(t * 1.6) }),
  size: 1.32,
  stride: 0.44,
  bounce: 0.03,
  stand: { nod: 0, wing: 0.18 },
  crouch: { sq: 0.72, nod: -6, wing: 0.4, wide: 6 },
  guard: { sq: 0.82, nod: -26, wing: 0.2, shut: 0.9, wide: 6 },
  moves: {
    ...idol.moves,
    // up on tiptoe, and down with both little hammers
    heavy: [
      [0, {}],
      [0.62, { x: -0.1, y: 0.1, sq: 1.12, pitch: 20, nod: 12, wing: 1, jaw: 0.5 }],
      [1, { x: 0.92, y: 0.16, sq: 0.84, pitch: -46, nod: 4, br: -30, bl: -30, wing: 0.1, shut: 0.8 }],
      [2, { x: 0.84, y: 0.06, sq: 0.9, pitch: -34, br: -20, bl: -20, wing: 0.1, shut: 0.5 }],
      [2.6, { x: 0.3, sq: 0.88, wing: 0.4 }],
      [3, {}],
    ],
    // knocks on the floor until it glows
    trick: [
      [0, {}],
      [0.5, { sq: 1.1, wing: 1, nod: 10 }],
      [1, { sq: 0.72, wing: 0, nod: -22, pitch: -16, shut: 0.7 }],
      [1.5, { sq: 0.96, wing: 0.7, nod: 0 }],
      [2, { sq: 0.74, wing: 0, nod: -20, pitch: -14, shut: 0.6 }],
      [3, {}],
    ],
  },
  spins: {
    ...idol.spins,
    super: { by: 'yaw', turns: 8, from: 0.8, to: 1.9 },
  },
  win: (t) => ({
    y: hops(t) * 0.08,
    sq: 1 + 0.05 * hops(t),
    nod: 8,
    wing: 0.5 + 0.5 * Math.sin(t * 9),
    jaw: 0.3 + hops(t) * 0.3,
    roll: Math.sin(t * 4.5) * 5,
  }),
  roar: (t) => ({
    nod: t > 12 && t < 50 ? 12 : -6,
    jaw: t > 12 && t < 50 ? 0.8 : 0,
    wing: t > 12 && t < 50 ? 0.5 + 0.5 * Math.sin(t * 0.9) : 0.2,
    sq: 1.04,
  }),
};
export default pup;
