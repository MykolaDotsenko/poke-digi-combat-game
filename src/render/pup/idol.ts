import { idol as chat } from './chat';
import { common, hops, type Manners } from './common';

/** A log with a temper: stands like a post, hits with his forehead, and is surprised by his own thunder. */
export const idol: Manners = {
  chat,
  size: 1.34,
  middle: 0.5,
  nose: 0.34,
  stride: 0.56,
  bounce: 0.05,
  swing: 40,
  stand: { nod: 2, wing: 0.12 },
  crouch: { sq: 0.74, pitch: 6, nod: -4, wing: 0.3 },
  // both forearms before the face, and one eye over them
  guard: { sq: 0.9, yaw: 24, nod: -12, wing: 0.22, nearOut: 74, farOut: 80, elbow: 66, fist: 1, shut: 0.7 },
  moves: {
    ...common,
    // a straight one from the shoulder, and the body turns after it
    light: [
      [0, {}],
      [0.55, { x: -0.1, yaw: 34, nod: 4, wing: 0.2, nearOut: -46, farOut: 62, elbow: 84, fist: 1 }],
      [1, { x: 0.92, y: 0.16, yaw: -40, pitch: -8, br: -34, bl: -20, nearOut: 98, farOut: -30, elbow: 4, fist: 1, wing: 0.08 }],
      [2, { x: 0.8, y: 0.1, yaw: -28, br: -24, bl: -14, nearOut: 78, farOut: -10, elbow: 24, fist: 1, wing: 0.12 }],
      [3, {}],
    ],
    // the other hand comes round from the side
    light2: [
      [0, {}],
      [0.5, { x: 0.2, yaw: -40, farUp: 0.9, farOut: -30, nearOut: 40, elbow: 50, fist: 1 }],
      [1, { x: 0.97, y: 0.26, yaw: 60, pitch: -10, br: -24, bl: -42, farUp: 0.5, farOut: 92, nearOut: -40, elbow: 18, fist: 1, jaw: 0.4 }],
      [2, { x: 0.88, y: 0.18, yaw: 40, br: -20, bl: -30, farUp: 0.3, farOut: 74, elbow: 30, fist: 1 }],
      [3, {}],
    ],
    low: [
      [0, { sq: 0.8 }],
      [0.6, { sq: 0.72, pitch: 12 }],
      [1, { x: 0.93, sq: 0.8, pitch: -40, nod: 8, br: 30, bl: 30, wing: 0.5, nearOut: -60, farOut: -60 }],
      [2, { x: 0.8, sq: 0.8, pitch: -28, br: 20, bl: 20, wing: 0.4 }],
      [3, { sq: 0.8 }],
    ],
    // the whole log falls on the opponent, forehead first
    heavy: [
      [0, {}],
      [0.62, { x: -0.22, sq: 0.8, pitch: 26, nod: 14, wing: 1, jaw: 0.5 }],
      [1, { x: 0.94, y: 0.5, pitch: -58, nod: 12, br: -50, bl: -50, wing: 0.7, nearOut: -56, farOut: -56, shut: 1 }],
      [2, { x: 0.86, y: 0.3, pitch: -44, nod: 6, br: -36, bl: -36, wing: 0.7, shut: 0.7 }],
      [2.6, { x: 0.3, sq: 0.84, wing: 0.5, tilt: 14 }],
      [3, {}],
    ],
    sweep: [
      [0, { sq: 0.8 }],
      [0.7, { yaw: 40, sq: 0.78, wing: 0.7 }],
      [1, { x: 0.7, yaw: 100, sq: 0.8, wing: 1, roll: 10 }],
      [2, { x: 0.7, yaw: 350, sq: 0.82, wing: 1, roll: -10 }],
      [3, { yaw: 360 }],
    ],
    airHeavy: [
      [0, { wing: 0.8, pitch: 20 }],
      [1, { x: 0.74, pitch: -56, nod: 10, br: -40, bl: -40, wing: 1, shut: 0.9 }],
      [2, { x: 0.72, pitch: -44, br: -30, bl: -30, wing: 0.9, shut: 0.6 }],
      [3, { wing: 0.5 }],
    ],
    airLight: [
      [0, { wing: 0.6 }],
      [1, { x: 0.86, yaw: -40, pitch: -14, br: -30, bl: -40, nearOut: 100, farUp: 0.8, fist: 1 }],
      [2, { x: 0.8, yaw: -20, br: -20, bl: -30, nearOut: 76, farUp: 0.6, elbow: 20, fist: 1 }],
      [3, { wing: 0.5 }],
    ],
    shot: [
      [0, {}],
      [0.7, { x: -0.1, sq: 0.86, nod: -10, wing: 0.2, nearOut: 40, farOut: 40, elbow: 90, fist: 1 }],
      [1, { x: 0.12, sq: 1.08, nod: 16, wing: 0.24, nearOut: 100, farOut: 100, jaw: 1 }],
      [2, { x: 0.1, sq: 1.04, nod: 12, wing: 0.4, nearOut: 84, farOut: 84, elbow: 12, jaw: 0.8 }],
      [3, {}],
    ],
    trick: [
      [0, {}],
      [0.7, { sq: 0.84, nod: -8, wing: 0.2 }],
      [1, { sq: 1.1, nod: 26, wing: 1, jaw: 1, y: 0.12 }],
      [2.4, { sq: 1.06, nod: 24, wing: 1, jaw: 0.6 }],
      [3, {}],
    ],
  },
  spins: {
    rush: { by: 'pitch', turns: -2, from: 0.7, to: 2.3 },
    rise: { by: 'yaw', turns: 3, from: 0.6, to: 2.4 },
    super: { by: 'yaw', turns: 7, from: 0.8, to: 1.88 },
    dive: { by: 'pitch', turns: -1, from: 0.1, to: 1 },
  },
  blade: { light: 'paw', light2: 'paw', low: 'nose', airLight: 'paw', heavy: 'nose', airHeavy: 'nose', lift: 'nose' },
  grab: [
    [0, { x: 0.8, wing: 0.3, nearOut: 80, farOut: 80 }],
    [9, { x: 0.95, pitch: -16, jaw: 0.4, wing: 0.14, nearOut: 96, farOut: 96, elbow: 30, fist: 1 }],
    [24, { x: 0.8, pitch: -24, wing: 0.14, nearOut: 130, farOut: 130, elbow: 20, fist: 1, br: -20, bl: -20, shut: 0.7 }],
    [30, { x: 0.6, pitch: 18, wing: 1, jaw: 1, br: 24, bl: 24 }],
    [38, { sq: 0.8, wing: 0.6, nod: 14 }],
  ],
  win: (t) => ({
    y: hops(t) * 0.3,
    sq: 1 + 0.05 * hops(t),
    roll: Math.sin(t * 6) * 12,
    // the fists take turns at the sky
    wing: -0.32,
    nearOut: 156 + 22 * Math.sin(t * 9),
    farOut: 156 - 22 * Math.sin(t * 9),
    elbow: 14,
    fist: 1,
    nod: 16,
    jaw: 0.4 + hops(t) * 0.5,
  }),
  roar: (t) => ({ pitch: 6, nod: 24, jaw: t > 12 && t < 50 ? 1 : 0, wing: 0.86 + 0.14 * Math.sin(t * 0.7), sq: 1.08 }),
};
