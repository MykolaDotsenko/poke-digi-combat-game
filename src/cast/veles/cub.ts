import { HIP } from '../beast';
import { kid, type Kid } from '../kid';

/** Moshko: a mossy stump under a mushroom, who answers every question with another one. */
export const cub: Kid = {
  whom: 'Мошка',
  title: 'Моховий ідолець',
  stats: [4, 6, 8],
  def: {
    id: 'veles',
    kin: 'god',
    element: 'root',
    throat: 1.42,
    hp: 930,
    walk: 46,
    back: 40,
    dash: 130,
    jump: 158,
    jumpX: 52,
    gravity: 9,
    width: 640,
    height: 1200,
    moves: kid({
      light: { startup: 5, damage: 28 },
      light2: { startup: 5, damage: 33 },
      heavy: { startup: 12, damage: 74, recovery: 17, steal: 60 },
      sweep: { startup: 9, damage: 56, steal: 40 },
      shot: { startup: 14, damage: 44, projectile: { speed: 84, y: 240, r: 230, life: 110 } },
      rush: { startup: 11, damage: 70, armor: true, drive: [16, 164] },
      throw: { damage: 100 },
      crown: { startup: 17, damage: 70 },
    }),
  },
  strings: [
    { name: 'Загадка на трьох', keys: ['L', 'L', 'H'], moves: ['light', 'light2', 'heavy'] },
    { name: 'Гриб під ніжку', keys: ['L', 'H', 'H'], moves: ['light', 'heavy', 'sweep'] },
    { name: 'Шишка на лоба', keys: ['dL', 'L', 'H'], moves: ['low', 'light2', 'lift'] },
  ],
  great: { super: 'Грибний дощ!', comet: 'Пеньок із неба!' },
  /** Hugs, whispers a riddle, and sits down on top while the answer is being thought of. */
  grab: {
    side: 1,
    path: [
      { t: 0, d: 0, y: HIP, a: 0, own: 360 },
      { t: 8, d: 580, y: 1040, a: 10, own: 330 },
      { t: 17, d: 460, y: 1260, a: -24, own: 400 },
      { t: 25, d: 400, y: 1780, a: -70, own: 420 },
      { t: 31, d: 780, y: 1420, a: 20, own: 400 },
      { t: 37, d: 1020, y: 340, a: 90, own: 360 },
    ],
    score: { end: 37, blows: [{ t: 37, damage: 100, heavy: true, at: 300 }] },
  },
};
