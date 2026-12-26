import { EASE } from '../render/poses';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid, laughs } from './gestures';
import { Q, hush, line, looks, read, tale, talks } from './news';
import { poses } from '../cast/dazhboh/poses';

/** He asks what they say about him up there. She has a whole list. */
const D = gestures(poses.ease);
const grown = duet(
  'Що про мене кажуть?',
  700,
  {
    way: [
      [60, 0],
      [110, 0.4],
      [600, 0.4],
      [660, 0],
    ],
    mood: [
      [0, 'glad'],
      [180, 'proud'],
      [320, 'awe'],
      [390, 'dread'],
      [500, 'glad'],
    ],
    sounds: [
      [50, 'hail'],
      [250, 'laugh'],
      [510, 'laugh'],
    ],
    keys: line(
      700,
      D.ease,
      [44, 100, D.give],
      [150, 230, D.peer],
      [250, 300, D.laugh],
      [340, 370, D.peer],
      [396, 450, D.shy],
      [510, 560, D.laugh],
      [600, 640, D.nod],
    ),
    move: laughs(250, 302),
    gaze: looks([30, 240], [330, 380], [470, 670]),
  },
  {
    mood: [
      [0, 'calm'],
      [120, 'keen'],
      [200, 'glad'],
      [330, 'proud'],
      [470, 'glad'],
    ],
    sounds: [
      [116, 'tube'],
      [150, 'rustle'],
      [200, 'chitter'],
      [330, 'whisper'],
      [400, 'tsk'],
      [500, 'giggle'],
    ],
    keys: line(
      700,
      EASE,
      [116, 190, read],
      [204, 280, tale],
      [326, 380, hush],
      [404, 450, Q.aloof],
      [500, 556, Q.laugh],
      [610, 640, Q.bow],
    ),
    move: talks([202, 286], [326, 382]),
    gaze: looks([40, 112], [196, 390], [480, 670]),
  },
);
/** There is a spot of light on her tail, and wherever she looks it is behind her. */
const cub = duet<Whim>(
  'Воно в мене на хвості!',
  430,
  {
    mood: [
      [0, 'glad'],
      [150, 'keen'],
      [280, 'glad'],
    ],
    sounds: [
      [40, 'glint'],
      [120, 'glint'],
      [200, 'glint'],
      [300, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { nod: 10, sq: 1.06 }],
      [120, { nod: 6, tilt: 10 }],
      [200, { nod: 6, tilt: -10 }],
      [300, kid.giggle],
      [360, kid.giggle],
      [430, {}],
    ],
    show(k, { t, x, d }) {
      if (t > 40 && t < 270 && t % 3 === 0) k.fx.glints(x + d * (1.7 + 0.35 * Math.sin(t * 0.09)), 0.6 + 0.2 * Math.cos(t * 0.09), 1, 0.5);
    },
  },
  {
    mood: [
      [0, 'keen'],
      [60, 'awe'],
      [150, 'keen'],
      [290, 'glad'],
    ],
    sounds: [
      [56, 'peep'],
      [110, 'hop'],
      [190, 'hop'],
      [250, 'chitter'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [56, { look: 40, tail: 40, ear: 20 }],
      [90, { look: 40, tail: 40, sq: 0.84 }],
      [120, { yaw: 180, y: 0.2, tail: 30 }],
      [150, { yaw: 360, sq: 0.8, look: -40, tail: 40 }],
      [190, { yaw: 540, y: 0.2, tail: 30 }],
      [226, { yaw: 720, sq: 0.8, look: 40, tail: 50 }],
      [252, { yaw: 720, bend: 20, jaw: 0.6 }],
      [310, { ...kid.giggle, yaw: 720 }],
      [360, { ...kid.giggle, yaw: 720 }],
      [430, { yaw: 720 }],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
