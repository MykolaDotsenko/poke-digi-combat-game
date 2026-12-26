import { HIP } from '../beast';
import { kid, type Kid } from '../kid';

/** Nytochka: a spool with a painted face, older than all the other young ones, and she never lets them forget it. */
export const cub: Kid = {
  whom: 'Ниточку',
  title: 'Жива котушка',
  stats: [7, 4, 7],
  def: {
    id: 'mokosha',
    kin: 'god',
    element: 'thread',
    throat: 2.1,
    hp: 850,
    walk: 60,
    back: 52,
    dash: 148,
    jump: 162,
    jumpX: 58,
    gravity: 9,
    width: 600,
    height: 1120,
    moves: kid({
      light: { startup: 4, damage: 21 },
      light2: { startup: 5, damage: 25 },
      heavy: { startup: 10, damage: 54, drive: [56, 20] },
      sweep: { startup: 9, damage: 43 },
      shot: { startup: 12, damage: 31, tie: 130, projectile: { speed: 100, y: 600, r: 190, life: 74 } },
      rush: { startup: 10, damage: 52, drive: [18, 172] },
      throw: { damage: 84 },
      crown: { startup: 16, damage: 58 },
    }),
  },
  strings: [
    { name: 'Стібок, стібок, вузлик', keys: ['L', 'L', 'H'], moves: ['light', 'light2', 'heavy'] },
    { name: 'Шнурівка', keys: ['L', 'H', 'H'], moves: ['light', 'heavy', 'sweep'] },
    { name: 'Розмотайся', keys: ['dL', 'L', 'H'], moves: ['low', 'light2', 'lift'] },
  ],
  great: { super: 'Уся котушка!', comet: 'Котюся згори!' },
  /** Runs round him with the end of the thread, twice, and then pulls it. */
  grab: {
    side: 1,
    path: [
      { t: 0, d: 0, y: HIP, a: 0, own: 360 },
      { t: 8, d: 620, y: 1020, a: 6, own: 330 },
      { t: 16, d: 560, y: 1060, a: -10, own: 360 },
      { t: 24, d: 640, y: 1240, a: -190, own: 380 },
      { t: 31, d: 760, y: 1660, a: -400, own: 390 },
      { t: 38, d: 1180, y: 340, a: -450, own: 360 },
    ],
    score: { end: 38, blows: [{ t: 38, damage: 84, heavy: true, at: 300 }] },
  },
};
