import { HIP } from '../beast';
import { kid, type Kid } from '../kid';

/** Ivryk: the quickest of the three, never where the blow lands. */
export const cub: Kid = {
  whom: 'Іврика',
  title: 'Грозове кошеня',
  stats: [10, 4, 4],
  def: {
    id: 'zivra',
    kin: 'lynx',
    element: 'storm',
    throat: 1.75,
    hp: 830,
    walk: 74,
    back: 56,
    dash: 170,
    jump: 176,
    jumpX: 70,
    gravity: 9,
    width: 560,
    height: 1380,
    moves: kid({
      light: { recovery: 6 },
      rush: { startup: 7, drive: [40, 205] },
      trick: { startup: 7, drive: [0, 350] },
    }),
  },
  strings: [
    { name: 'Клубок іскор', keys: ['L', 'L', 'H'], moves: ['light', 'light2', 'heavy'] },
    { name: 'Лови хвіст', keys: ['H', 'L', 'H'], moves: ['heavy', 'low', 'sweep'] },
    { name: 'Стриб-стриб', keys: ['dL', 'L', 'H'], moves: ['low', 'light2', 'lift'] },
  ],
  great: { super: 'Мала гроза!', comet: 'Іскропад!' },
  habits: { super: 2000, far: true },
  /** Round the ankles, a tug, and the giant sits down. */
  grab: {
    side: 1,
    path: [
      { t: 0, d: 0, y: HIP, a: 0, own: 400 },
      { t: 10, d: 760, y: 1130, a: -10, own: 400 },
      { t: 19, d: 640, y: 940, a: 38, own: 400 },
      { t: 28, d: 700, y: 330, a: 90, own: 400 },
    ],
    score: { end: 28, blows: [{ t: 28, damage: 92, heavy: true, at: 300 }] },
  },
};
