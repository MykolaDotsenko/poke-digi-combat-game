import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import { gestures, kid, laughs } from './gestures';
import { B, seat } from './honey';
import { line, looks } from './news';
import { poses } from '../kin/crane/poses';
import type { Shape } from '../render/body';

const C = gestures(poses.ease),
  wobble = mix(EASE, { legN: [76, 8], shinN: [-96], legF: [2, 2], shinF: [-6], armN: [70, 70], foreN: [20], armF: [70, 70], foreF: [20] }),
  one = mix(poses.ease, { legN: [70, 4], shinN: [-110], legF: [2, 2], shinF: [-6] });
/** He has always wondered how that is done. It is done without a hive on the belt. */
const grown = duet(
  'Урок на одній нозі',
  700,
  {
    way: [
      [330, 0],
      [342, 0.3],
      [600, 0.3],
      [660, 0],
    ],
    mood: [
      [0, 'keen'],
      [120, 'proud'],
      [320, 'awe'],
      [420, 'weary'],
      [520, 'glad'],
    ],
    sounds: [
      [50, 'hum'],
      [140, 'huff'],
      [330, 'thud'],
      [350, 'hum'],
      [530, 'grumble'],
    ],
    keys: line(700, EASE, [50, 110, B.peer], [150, 314, wobble], [334, 366, B.kneel], [400, 460, B.shy], [520, 590, B.laugh]),
    move(t, out) {
      ((t: number, out: Shape) => {
        const w = span(t, [150, 200, 316, 330]);
        bend(out, 0, 5 * w * Math.sin(t * 0.19), 9 * w * Math.sin(t * 0.13));
        bend(out, 4, 14 * w * Math.sin(t * 0.31));
        bend(out, 7, -14 * w * Math.sin(t * 0.31));
      })(t, out);
      laughs(520, 592)(t, out);
    },
    gaze: looks([20, 120], [380, 660]),
    show(k, { t, x }) {
      if (t === 332) {
        k.fx.dust(x, 12, 1.4);
        k.shake = Math.max(k.shake, 0.1);
      }
    },
  },
  {
    mood: [
      [0, 'calm'],
      [150, 'keen'],
      [334, 'awe'],
      [410, 'glad'],
    ],
    sounds: [
      [130, 'preen'],
      [336, 'startle'],
      [430, 'ruffle'],
      [560, 'peck'],
    ],
    keys: line(700, C.ease, [110, 150, C.lift], [180, 316, one], [336, 366, C.jolt], [410, 480, C.offer], [560, 600, C.bow]),
    gaze: looks([100, 310], [330, 660]),
  },
);
/** It is cold, it is small, and it has sat down on the only place he cannot lick. */
const cub = duet<Whim>(
  'Сніжинка на носі',
  430,
  {
    mood: [
      [0, 'calm'],
      [60, 'awe'],
      [160, 'keen'],
      [250, 'glad'],
    ],
    sounds: [
      [56, 'sniff'],
      [170, 'sneeze'],
      [290, 'giggle'],
    ],
    frames: [
      [0, {}],
      [50, { nod: 26, sq: 1.04 }],
      [100, { ...seat, nod: 20, look: 10 }],
      [160, { ...seat, nod: 30, shut: 0.6 }],
      [172, { ...seat, nod: -24, shut: 1, jaw: 0.6 }],
      [200, seat],
      [290, { ...seat, jaw: 0.6, shut: 1 }],
      [360, { ...seat, jaw: 0.6, shut: 1 }],
      [430, {}],
    ],
    show(k, { t, mouth: m }) {
      if (t > 40 && t < 168 && t % 14 === 0) k.fx.glints(m.x, m.y + 0.25, 1, 0.3);
    },
  },
  {
    way: [
      [90, 0],
      [140, 0.6],
      [330, 0.6],
      [390, 0],
    ],
    mood: [
      [0, 'calm'],
      [100, 'keen'],
      [172, 'dread'],
      [260, 'glad'],
    ],
    sounds: [
      [110, 'peck'],
      [176, 'flap'],
      [300, 'giggle'],
    ],
    frames: [
      [0, {}],
      [90, { nod: 10 }],
      [140, { nod: -4, bend: 8 }],
      [166, { nod: -4, bend: 8 }],
      [180, { y: 0.3, wing: 1, ear: 30 }],
      [204, kid.land],
      [300, kid.giggle],
      [356, kid.giggle],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
