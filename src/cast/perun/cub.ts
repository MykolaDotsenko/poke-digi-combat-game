import { HIP } from '../beast';
import { kid, type Kid } from '../kid';

/** Hromyk: an oak idol the size of a stump that has grown legs and a great opinion of itself. */
export const cub: Kid = {
  whom: 'Громика',
  title: 'Дубовий ідолець',
  stats: [4, 7, 7],
  def: {
    id: 'perun',
    kin: 'god',
    element: 'thunder',
    throat: 1.5,
    hp: 890,
    walk: 50,
    back: 42,
    dash: 138,
    jump: 164,
    jumpX: 56,
    gravity: 9,
    width: 620,
    height: 1200,
    moves: kid({
      light: { startup: 5, damage: 30 },
      light2: { startup: 5, damage: 35 },
      // small thunder, but his own
      heavy: { startup: 12, damage: 76, recovery: 17, thunder: 40 },
      sweep: { startup: 9, damage: 58 },
      shot: { startup: 13, damage: 46, projectile: { speed: 122, y: 400, r: 230, life: 80 } },
      rush: { startup: 10, damage: 72, armor: true, drive: [20, 172] },
      throw: { damage: 100 },
      crown: { startup: 17, damage: 60, thunder: 34 },
    }),
  },
  strings: [
    { name: 'Бом-бом-бабах', keys: ['L', 'L', 'H'], moves: ['light', 'light2', 'heavy'] },
    { name: 'Пеньок котиться', keys: ['L', 'H', 'H'], moves: ['light', 'heavy', 'sweep'] },
    { name: 'Жолудь на тім’я', keys: ['dL', 'L', 'H'], moves: ['low', 'light2', 'lift'] },
  ],
  great: { super: 'Шість сучків!', comet: 'Град із жолудів!' },
  /** Heaves with the whole trunk, topples over backwards, and the oak lands on top. */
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
