import { HIP } from '../beast';
import { kid, type Kid } from '../kid';

/** Kovalyk: an ash idol under an upturned pot, who has shod himself and will shoe anybody else who stands still. */
export const cub: Kid = {
  whom: 'Ковалика',
  title: 'Ясеновий ідолець',
  stats: [3, 7, 8],
  def: {
    id: 'svaroh',
    kin: 'god',
    element: 'forge',
    anvil: true,
    throat: 1.5,
    hp: 940,
    walk: 45,
    back: 38,
    dash: 130,
    jump: 164,
    jumpX: 56,
    gravity: 9,
    width: 620,
    height: 1200,
    moves: kid({
      light: { startup: 5, damage: 30 },
      light2: { startup: 5, damage: 35 },
      // a small hammer, but he means it
      heavy: { startup: 13, damage: 80, recovery: 17 },
      sweep: { startup: 9, damage: 58 },
      shot: { startup: 13, damage: 48, projectile: { speed: 118, y: 620, r: 220, life: 84 } },
      rush: { startup: 10, damage: 72, armor: true, drive: [20, 172] },
      throw: { damage: 100 },
      crown: { startup: 18, damage: 68 },
    }),
  },
  strings: [
    { name: 'Дзень-дзень-гуп', keys: ['L', 'L', 'H'], moves: ['light', 'light2', 'heavy'] },
    { name: 'Кую, як умію', keys: ['L', 'H', 'H'], moves: ['light', 'heavy', 'sweep'] },
    { name: 'Цвях під ніготь', keys: ['dL', 'L', 'H'], moves: ['low', 'light2', 'lift'] },
  ],
  great: { super: 'Казан обертом!', comet: 'Стережись цвяха!' },
  /** Heaves with the whole trunk, topples over backwards, and the pot lands on top. */
  grab: {
    side: 1,
    path: [
      { t: 0, d: 0, y: HIP, a: 0, own: 380 },
      { t: 8, d: 560, y: 1080, a: -10, own: 330 },
      { t: 16, d: 480, y: 1500, a: -40, own: 420 },
      { t: 24, d: 420, y: 1900, a: -80, own: 440 },
      { t: 30, d: 760, y: 1500, a: 10, own: 420 },
      { t: 36, d: 1000, y: 340, a: 90, own: 360 },
    ],
    score: { end: 36, blows: [{ t: 36, damage: 100, heavy: true, at: 300 }] },
  },
};
