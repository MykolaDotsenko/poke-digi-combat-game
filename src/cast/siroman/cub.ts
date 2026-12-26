import { HIP } from '../beast';
import { kid, type Kid } from '../kid';

/** Sirko: one ear up, one ear down, and somebody grown always answers when he howls. */
export const cub: Kid = {
  whom: 'Сірка',
  title: 'Вовченя',
  stats: [8, 5, 5],
  def: {
    id: 'siroman',
    kin: 'wolf',
    element: 'pack',
    fury: 30,
    throat: 1.8,
    hp: 850,
    walk: 68,
    back: 50,
    dash: 162,
    jump: 172,
    jumpX: 66,
    gravity: 9,
    width: 570,
    height: 1280,
    moves: kid({
      light: { damage: 27 },
      light2: { damage: 32 },
      heavy: { damage: 72, drive: [60, 20] },
      shot: { projectile: { speed: 146, y: 480, r: 230, life: 80 } },
      rush: { startup: 8, drive: [40, 198] },
      // "Awoo?" And a big one comes.
      trick: {
        startup: 14,
        active: 4,
        recovery: 12,
        damage: 0,
        hitstun: 0,
        blockstun: 0,
        push: 0,
        level: 'mid',
        box: [0, 0, 0, 0],
        hitstop: 0,
        drive: undefined,
        pass: undefined,
        invuln: undefined,
        heavy: undefined,
        call: 2,
      },
    }),
  },
  strings: [
    { name: 'Кусь-кусь-гав', keys: ['L', 'L', 'H'], moves: ['light', 'light2', 'heavy'] },
    { name: 'За хвіст', keys: ['H', 'L', 'H'], moves: ['heavy', 'low', 'sweep'] },
    { name: 'Лапа-лапа', keys: ['dL', 'L', 'H'], moves: ['low', 'light2', 'lift'] },
  ],
  great: { super: 'Ми зграя!', comet: 'Гав з неба!' },
  /** Takes a trouser leg, does not let go, and runs round. */
  grab: {
    side: 1,
    path: [
      { t: 0, d: 0, y: HIP, a: 0, own: 400 },
      { t: 9, d: 740, y: 1130, a: 12, own: 400 },
      { t: 17, d: 760, y: 1000, a: -24, own: 400 },
      { t: 25, d: 700, y: 760, a: 40, own: 400 },
      { t: 33, d: 860, y: 330, a: 90, own: 400 },
    ],
    score: { end: 33, blows: [{ t: 33, damage: 92, heavy: true, at: 300 }] },
  },
};
