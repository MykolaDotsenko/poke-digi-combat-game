import { HIP } from '../beast';
import { kid, type Kid } from '../kid';

/** Zhyvka: carries her first letter, and has already read it. */
export const cub: Kid = {
  whom: 'Живку',
  title: 'Білченя',
  stats: [5, 9, 4],
  def: {
    id: 'mys',
    kin: 'squirrel',
    element: 'resin',
    throat: 1.7,
    hp: 790,
    walk: 74,
    back: 58,
    dash: 172,
    jump: 182,
    jumpX: 72,
    gravity: 9,
    glide: 44,
    kick: [98, 144],
    width: 520,
    height: 1240,
    moves: kid({
      light: { damage: 24 },
      light2: { damage: 28 },
      heavy: { damage: 66 },
      shot: { projectile: { speed: 158, y: 560, r: 210, life: 78 }, gum: 130 },
      rush: { startup: 7, drive: [44, 212] },
      // Round once; whatever sits in that tail stays on you.
      trick: {
        startup: 12,
        active: 6,
        recovery: 18,
        damage: 40,
        hitstun: 24,
        blockstun: 14,
        push: 40,
        level: 'mid',
        box: [-400, 60, 1000, 900],
        hitstop: 6,
        drive: undefined,
        pass: undefined,
        invuln: undefined,
        heavy: undefined,
        gum: 190,
      },
    }),
  },
  strings: [
    { name: 'Туп-туп-стриб', keys: ['L', 'L', 'H'], moves: ['light', 'light2', 'heavy'] },
    { name: 'Хвостиком', keys: ['H', 'L', 'H'], moves: ['heavy', 'low', 'sweep'] },
    { name: 'Знизу вгору', keys: ['dL', 'L', 'H'], moves: ['low', 'light2', 'lift'] },
  ],
  great: { super: 'Туди-сюди!', comet: 'Шишки летять!' },
  /** Up one side, round the head, and down the other: he does not know where to look. */
  grab: {
    side: 1,
    path: [
      { t: 0, d: 0, y: HIP, a: 0, own: 400 },
      { t: 11, d: 700, y: HIP, a: 8, own: 420 },
      { t: 23, d: 690, y: HIP - 40, a: -14, own: 420 },
      { t: 28, d: 740, y: 700, a: 48, own: 420 },
      { t: 34, d: 800, y: 330, a: 90, own: 420 },
    ],
    score: { end: 34, blows: [{ t: 34, damage: 88, heavy: true, at: 300 }] },
  },
};
