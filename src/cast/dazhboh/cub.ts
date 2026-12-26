import { HIP } from '../beast';
import { kid, type Kid } from '../kid';

/** Prominchyk: a boy of linden wood with a sunrise round his head, who has already decided that you are friends. */
export const cub: Kid = {
  whom: 'Промінчика',
  title: 'Липовий ідолець',
  stats: [9, 5, 4],
  def: {
    id: 'dazhboh',
    kin: 'god',
    element: 'sun',
    throat: 1.72,
    ward: true,
    hp: 760,
    walk: 66,
    back: 54,
    dash: 156,
    jump: 166,
    jumpX: 62,
    gravity: 9,
    width: 600,
    height: 1180,
    moves: kid({
      light: { startup: 3, damage: 24 },
      light2: { startup: 4, damage: 28 },
      heavy: { startup: 9, damage: 62, drive: [60, 24] },
      sweep: { startup: 8, damage: 48 },
      shot: { startup: 11, damage: 36, projectile: { speed: 128, y: 620, r: 180, life: 70 } },
      rush: { startup: 9, damage: 60, ward: true, drive: [20, 186] },
      throw: { damage: 90 },
      crown: { startup: 15, damage: 64 },
    }),
  },
  strings: [
    { name: 'Раз, два, сонце', keys: ['L', 'L', 'H'], moves: ['light', 'light2', 'heavy'] },
    { name: 'Зайчик під ніжку', keys: ['L', 'H', 'H'], moves: ['light', 'heavy', 'sweep'] },
    { name: 'Доброго ранку', keys: ['dL', 'L', 'H'], moves: ['low', 'light2', 'lift'] },
  ],
  great: { super: 'Усі зайчики!', comet: 'Сонечко сідає!' },
  /** Takes you by both hands, spins you round for joy, and forgets to hold on. */
  grab: {
    side: 1,
    path: [
      { t: 0, d: 0, y: HIP, a: 0, own: 360 },
      { t: 8, d: 600, y: 1040, a: 8, own: 330 },
      { t: 16, d: -480, y: 1240, a: -90, own: 380 },
      { t: 23, d: 520, y: 1420, a: -190, own: 400 },
      { t: 30, d: 700, y: 1680, a: -270, own: 400 },
      { t: 37, d: 1140, y: 340, a: -450, own: 360 },
    ],
    score: { end: 37, blows: [{ t: 37, damage: 90, heavy: true, at: 300 }] },
  },
};
