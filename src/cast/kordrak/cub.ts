import { HIP } from '../beast';
import { kid, type Kid } from '../kid';

/** Zharyk: round, stubborn and full of fire he cannot hold back. */
export const cub: Kid = {
  whom: 'Жарика',
  title: 'Жарове ящірча',
  stats: [6, 7, 6],
  def: {
    id: 'kordrak',
    kin: 'drake',
    element: 'ember',
    throat: 1.9,
    hp: 900,
    walk: 54,
    back: 42,
    dash: 140,
    jump: 160,
    jumpX: 56,
    gravity: 9,
    width: 640,
    height: 1320,
    moves: kid({
      light: { startup: 5, damage: 32, recovery: 8 },
      light2: { startup: 5, damage: 37, recovery: 10 },
      heavy: { startup: 11, damage: 84, push: 74, recovery: 17, hitstop: 12, armor: true },
      sweep: { startup: 9, active: 7, damage: 64, box: [-900, 0, 1800, 460] },
      // a hiccup of fire
      shot: { startup: 14, damage: 58, projectile: { speed: 105, y: 720, r: 290, life: 95 } },
      rush: { startup: 11, damage: 78, drive: [16, 170], armor: true },
      rise: { startup: 5, damage: 88 },
      throw: { damage: 104 },
    }),
  },
  strings: [
    { name: 'Гаряча гикавка', keys: ['L', 'L', 'H'], moves: ['light', 'light2', 'heavy'] },
    { name: 'Хвостом-хвостом', keys: ['L', 'H', 'H'], moves: ['light', 'heavy', 'sweep'] },
    { name: 'Упертий лоб', keys: ['H', 'H'], moves: ['heavy', 'lunge'] },
  ],
  great: { super: 'Жаровий дзиґ!', comet: 'Гикавка вогнем!' },
  habits: { super: 1700 },
  /** The forehead under the knees, a heave, and the giant rolls over his back. */
  grab: {
    side: -1,
    path: [
      { t: 0, d: 0, y: HIP, a: 0, own: 400 },
      { t: 10, d: 720, y: 1120, a: -14, own: 330 },
      { t: 19, d: 260, y: 1500, a: -80, own: 520 },
      { t: 27, d: -520, y: 1240, a: -170, own: 420 },
      { t: 35, d: -1250, y: 340, a: -270, own: 400 },
    ],
    score: { end: 35, blows: [{ t: 35, damage: 104, heavy: true, at: 300 }] },
  },
};
