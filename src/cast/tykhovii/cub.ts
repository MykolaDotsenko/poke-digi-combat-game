import { HIP } from '../beast';
import { kid, type Kid } from '../kid';

/** Viiko: a ball of down that cannot fly yet and will not admit it. */
export const cub: Kid = {
  whom: 'Війка',
  title: 'Крижане пташеня',
  stats: [8, 5, 3],
  def: {
    id: 'tykhovii',
    kin: 'crane',
    element: 'frost',
    throat: 1.7,
    hp: 800,
    walk: 62,
    back: 54,
    dash: 150,
    jump: 184,
    jumpX: 60,
    gravity: 8,
    glide: 26,
    width: 560,
    height: 1360,
    moves: kid({
      light: { box: [100, 250, 1440, 1100] },
      light2: { box: [100, 250, 1500, 1150] },
      low: { box: [100, 0, 1500, 420] },
      // a snowball
      shot: { startup: 11, damage: 42, projectile: { speed: 150, y: 760, r: 200, life: 80 } },
      airHeavy: { damage: 50, active: 8 },
      lift: { box: [0, 300, 1350, 2500] },
    }),
  },
  strings: [
    { name: 'Дзьоб-дзьоб-бух', keys: ['L', 'L', 'H'], moves: ['light', 'light2', 'heavy'] },
    { name: 'Перша крига', keys: ['dL', 'L', 'H'], moves: ['low', 'light2', 'sweep'] },
    { name: 'Майже злетів', keys: ['H', 'L', 'H'], moves: ['heavy', 'light2', 'lift'] },
  ],
  great: { super: 'Сніговий клубок!', comet: 'Перша хурделиця!' },
  habits: { super: 1900, keep: 30 },
  /** Up by the scruff, wings a blur, for as long as the strength lasts. Not long. */
  grab: {
    side: 1,
    path: [
      { t: 0, d: 0, y: HIP, a: 0, own: 400 },
      { t: 9, d: 700, y: 1160, a: -8, own: 700 },
      { t: 24, d: 560, y: 1980, a: -22, own: 1900 },
      { t: 30, d: 620, y: 1800, a: 20, own: 1500 },
      { t: 38, d: 760, y: 340, a: 88, own: 400 },
    ],
    score: { end: 38, blows: [{ t: 38, damage: 92, heavy: true, at: 300 }] },
  },
};
