import { hops, type Manners } from '../../render/pup/common';
import { idol } from '../../render/pup/idol';

/** A spool: it turns rather than walks, and it looks at you first from one side and then from the other. */
const pup: Partial<Manners> = {
  // Turns a little to every word, as a spool does when somebody pulls.
  chat: (loud, late, t) => ({ yaw: 11 * Math.sin(t * 1.9), tilt: 9 * Math.sin(t * 1.1), nod: 3 - 7 * loud, wing: 0.24 + 0.6 * late }),
  size: 1.3,
  stride: 0.5,
  bounce: 0.035,
  stand: { nod: 2, tilt: 5, wing: 0.16 },
  crouch: { sq: 0.72, nod: 6, wing: 0.5, wide: 5 },
  guard: { sq: 0.86, yaw: 14, nod: -18, wing: 0.9, shut: 0.8, wide: 5 },
  moves: {
    ...idol.moves,
    // unwinds a whole turn into somebody's stomach
    heavy: [
      [0, {}],
      [0.6, { x: -0.16, sq: 0.78, yaw: 90, nod: 6, wing: 0.2 }],
      [1, { x: 1, y: 0.3, sq: 1.1, yaw: -110, pitch: -24, br: -36, bl: -36, wing: 1, jaw: 0.5 }],
      [2, { x: 0.9, y: 0.12, yaw: -200, pitch: -12, br: -20, bl: -20, wing: 1 }],
      [2.6, { x: 0.3, sq: 0.86, yaw: -330, wing: 0.6 }],
      [3, { yaw: -360 }],
    ],
    // rolls it out of her own skirt
    shot: [
      [0, {}],
      [0.6, { sq: 0.78, nod: -14, wing: 0.05, yaw: 24 }],
      [1, { x: 0.14, sq: 1.1, nod: 8, wing: 1, yaw: -20, jaw: 0.6 }],
      [2, { x: 0.1, nod: 6, wing: 0.8, yaw: -10, jaw: 0.3 }],
      [3, {}],
    ],
    // pulls with both hands, and with the feet, too
    trick: [
      [0, {}],
      [0.6, { x: 0.12, sq: 0.94, pitch: -16, wing: 0.9 }],
      [1, { x: -0.06, sq: 0.84, pitch: 26, nod: -8, wing: 0.7, shut: 0.9, wide: 8 }],
      [2.2, { x: -0.08, sq: 0.86, pitch: 20, nod: -4, wing: 0.7, shut: 0.6, wide: 8 }],
      [3, {}],
    ],
  },
  spins: {
    ...idol.spins,
    rush: { by: 'yaw', turns: 4, from: 0.7, to: 2.3 },
    rise: { by: 'yaw', turns: 4, from: 0.6, to: 2.4 },
    super: { by: 'yaw', turns: 10, from: 0.8, to: 1.9 },
  },
  win: (t) => ({
    y: hops(t) * 0.1,
    yaw: Math.sin(t * 1.4) * 30,
    sq: 1 + 0.04 * hops(t),
    nod: 10 + 6 * Math.sin(t * 2.8),
    tilt: Math.sin(t * 1.4) * 8,
    wing: 0.4 + 0.2 * Math.sin(t * 5),
    jaw: 0.3,
    shut: 0.4,
  }),
  roar: (t) => ({
    nod: t > 12 && t < 50 ? 14 : 0,
    jaw: t > 12 && t < 50 ? 0.6 : 0,
    wing: t > 12 && t < 50 ? 0.5 : 0.2,
    look: t > 50 ? 0 : -18,
    tilt: 8,
    sq: 1.02,
  }),
};
export default pup;
