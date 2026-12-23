import { HIP } from '../beast';
import { kid, type Kid } from '../kid';

/** Khliupka: a wet mitten with a nose, who knocks on everything and is startled by the answer. */
export const cub: Kid = {
  whom: 'Хлюпку',
  title: 'Мале вихухоленя',
  stats: [5, 6, 8],
  def: {
    id: 'vykhluna',
    kin: 'desman',
    element: 'hum',
    throat: 1.6,
    hp: 930,
    walk: 50,
    back: 40,
    dash: 136,
    jump: 158,
    jumpX: 54,
    gravity: 9,
    width: 640,
    height: 1200,
    moves: kid({
      light: { startup: 5, damage: 31 },
      light2: { startup: 5, damage: 36 },
      heavy: { startup: 11, damage: 72, recovery: 17, echo: 34 },
      sweep: { startup: 9, active: 7, damage: 60, box: [-800, 0, 1750, 460] },
      // a knock that is still learning to run
      shot: { startup: 14, damage: 46, projectile: { speed: 98, y: 280, r: 240, life: 84 } },
      // under the floor, though not for long
      rush: {
        startup: 26,
        active: 6,
        recovery: 20,
        damage: 66,
        under: true,
        drive: [150, 0],
        invuln: [8, 26],
        box: [-200, 0, 1250, 1500],
        launch: [36, 140],
      },
      rise: { startup: 6, damage: 80 },
      throw: { damage: 112 },
    }),
  },
  strings: [
    { name: 'Стук-стук-бух', keys: ['L', 'L', 'H'], moves: ['light', 'light2', 'heavy'] },
    { name: 'Мокрий хвіст', keys: ['L', 'H', 'H'], moves: ['light', 'heavy', 'sweep'] },
    { name: 'Відчини мені', keys: ['dL', 'L', 'H'], moves: ['low', 'light2', 'lift'] },
  ],
  great: { super: 'Сім стукітків!', comet: 'Дощ навиворіт!' },
  habits: { super: 1700 },
  /** Both paws around a knee that is as tall as she is, and round and round until one of them is dizzy. */
  grab: {
    side: 1,
    path: [
      { t: 0, d: 0, y: HIP, a: 0, own: 380 },
      { t: 9, d: 640, y: 1100, a: -8, own: 340 },
      { t: 17, d: -560, y: 1180, a: -26, own: 360 },
      { t: 25, d: 600, y: 1260, a: -34, own: 380 },
      { t: 31, d: 820, y: 1400, a: 30, own: 420 },
      { t: 38, d: 1050, y: 340, a: 90, own: 360 },
    ],
    score: { end: 38, blows: [{ t: 38, damage: 112, heavy: true, at: 300 }] },
  },
};
