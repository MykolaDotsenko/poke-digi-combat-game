import { mix } from '../../render/poses';
import { bend } from '../../render/body';
import { span } from '../../render/units';
import type { Endings } from '../score';
import { KNEEL } from '../gestures';
import { poses } from '../../cast/veles/poses';

const ask = mix(poses.rests, { chest: [-6, 0, 16], head: [20, 14, -12], armF: [96, 8], foreF: [44], handF: [-10] });

/** Veles has won, and is sorry that the riddle is over. */
export const veles: Endings['over'] = {
  /** He knows what hides in her. He only makes sure that it is comfortable. */
  lynx: {
    name: 'Живе й сміється',
    time: 410,
    up: 76,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [60, 'calm'],
        [150, 'keen'],
        [230, 'glad'],
      ],
      sounds: [
        [24, 'tock'],
        [150, 'hum'],
        [236, 'chuckle'],
        [262, 'chuckle'],
      ],
      keys: [
        [0, g.ease],
        [24, poses.rests],
        [110, poses.rests],
        [146, g.peer],
        [210, g.peer],
        [236, g.laugh],
        [276, g.laugh],
        [310, g.nod],
        [360, g.nod],
        [410, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [234, 242, 274, 282]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [100, 118, 372, 390]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [112, 'dread'],
        [180, 'awe'],
        [250, 'glad'],
      ],
      sounds: [
        [116, 'mew'],
        [212, 'static'],
        [254, 'crackle'],
        [320, 'purr'],
      ],
      keys: [
        [0, g.ease],
        [112, g.hug],
        [160, g.hug],
        [196, g.peer],
        [214, g.jolt],
        [252, g.laugh],
        [292, g.laugh],
        [330, g.bow],
        [360, g.bow],
        [410, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [250, 258, 290, 298]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [120, 138, 372, 390]) * 0.8,
      show(k, { t, core: c, d }) {
        if (t !== 212 && t !== 254) return;
        k.fx.fleck({ x: c.x + d * 0.2, y: c.y, z: 0.25 }, t === 254 ? 16 : 8, '#7dffe0', 2.4);
      },
    }),
  },
  /** A mountain that lies down is an excellent place to sit by. */
  drake: {
    name: 'Погріюся поруч',
    time: 420,
    up: 120,
    gap: 1.4,
    winner: (g) => ({
      feet: [...KNEEL],
      mood: [
        [0, 'proud'],
        [40, 'weary'],
        [90, 'calm'],
        [220, 'glad'],
      ],
      sounds: [
        [20, 'tock'],
        [70, 'hum'],
        [236, 'chuckle'],
        [330, 'hum'],
      ],
      keys: [
        [0, g.ease],
        [24, poses.rests],
        [56, poses.rests],
        [90, g.kneel],
        [130, g.heed],
        [270, g.heed],
        [310, poses.rests],
        [370, poses.rests],
        [420, g.ease],
      ],
      touch: [{ limb: 'armF', to: 'mate', on: 'core', at: () => [-0.2, 0.2, 0.2], when: [170, 190, 230, 250] }],
      gaze: (t) => span(t, [40, 58, 382, 400]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [158, 'awe'],
        [200, 'glad'],
        [300, 'proud'],
      ],
      sounds: [
        [166, 'grumble'],
        [214, 'warm'],
        [262, 'puff'],
        [320, 'grumble'],
      ],
      keys: [
        [0, g.ease],
        [156, g.peer],
        [196, g.shy],
        [240, g.shy],
        [268, g.offer],
        [320, g.offer],
        [350, g.nod],
        [380, g.nod],
        [420, g.ease],
      ],
      gaze: (t) => span(t, [160, 178, 382, 400]) * 0.8,
      show(k, { t, x, d }) {
        if (t > 262 && t < 320 && t % 6 === 0) k.fx.fleck({ x: x + d * 0.6, y: 1.4, z: 0.3 }, 2, '#ff9a4a', 0.8);
      },
    }),
  },
  /** One has said the answer before the question. The other pretends that he has not heard. */
  crane: {
    name: 'Відповідь до питання',
    time: 410,
    up: 72,
    gap: 1.7,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [90, 'keen'],
        [180, 'awe'],
        [250, 'glad'],
      ],
      sounds: [
        [30, 'hum'],
        [100, 'tock'],
        [182, 'snort'],
        [256, 'chuckle'],
      ],
      keys: [
        [0, g.ease],
        [28, g.lift],
        [76, g.lift],
        [104, ask],
        [160, ask],
        [184, g.jolt],
        [214, g.aloof],
        [236, g.aloof],
        [260, g.laugh],
        [300, g.laugh],
        [334, g.bow],
        [362, g.bow],
        [410, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [258, 266, 298, 306]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [80, 98, 188, 206]) * 0.8 + span(t, [244, 262, 372, 390]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [108, 'calm'],
        [168, 'proud'],
        [262, 'glad'],
      ],
      sounds: [
        [114, 'preen'],
        [170, 'ruffle'],
        [268, 'giggle'],
      ],
      keys: [
        [0, g.ease],
        [108, g.nod],
        [156, g.nod],
        [174, g.lift],
        [224, g.lift],
        [266, g.laugh],
        [304, g.laugh],
        [334, g.bow],
        [362, g.bow],
        [410, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [264, 272, 302, 310]) * Math.sin(t * 0.8 + 1)),
      gaze: (t) => span(t, [110, 128, 372, 390]) * 0.8,
    }),
  },
  /** He asks the floor to help her up. The floor is glad to. */
  desman: {
    name: 'Підлога допомогла',
    time: 400,
    up: 78,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [40, 'keen'],
        [120, 'glad'],
        [230, 'calm'],
      ],
      sounds: [
        [56, 'tock'],
        [130, 'chuckle'],
        [240, 'hum'],
      ],
      keys: [
        [0, g.ease],
        [30, poses.rests],
        [56, poses.shotW],
        [66, poses.trick],
        [112, poses.trick],
        [140, g.nod],
        [200, g.offer],
        [270, g.offer],
        [310, g.bow],
        [340, g.bow],
        [400, g.ease],
      ],
      gaze: (t) => span(t, [20, 38, 362, 380]) * 0.8,
      show(k, { t, x, d }) {
        if (t === 58) k.fx.shock(x + d * 0.4, 0.05, '#b6ee5c', 1, 0.4, true);
        if (t === 72) k.fx.thicket(x + d * 1.6, 0.7, 0.45);
      },
    }),
    loser: (g) => ({
      mood: [
        [114, 'awe'],
        [180, 'keen'],
        [250, 'glad'],
      ],
      sounds: [
        [180, 'tap'],
        [200, 'tap'],
        [256, 'giggle'],
        [330, 'heart'],
      ],
      keys: [
        [0, g.ease],
        [114, g.jolt],
        [144, g.peer],
        [176, g.reach],
        [212, g.reach],
        [252, g.laugh],
        [292, g.laugh],
        [320, g.bow],
        [350, g.bow],
        [400, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [250, 258, 290, 298]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [130, 148, 362, 380]) * 0.8,
    }),
  },
  /** For once the forest is above the storm. He lets him have the last thunder all the same. */
  perun: {
    name: 'Ліс вище за хмару',
    time: 420,
    up: 86,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [120, 'keen'],
        [214, 'awe'],
        [270, 'glad'],
      ],
      sounds: [
        [20, 'tock'],
        [64, 'chuckle'],
        [130, 'hum'],
        [276, 'chuckle'],
      ],
      keys: [
        [0, g.ease],
        [24, poses.rests],
        [60, g.laugh],
        [92, g.laugh],
        [126, poses.rests],
        [196, poses.rests],
        [214, g.jolt],
        [240, g.lift],
        [274, g.laugh],
        [310, g.laugh],
        [344, g.offer],
        [380, g.offer],
        [420, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [272, 280, 308, 316]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [110, 128, 382, 400]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [122, 'rage'],
        [170, 'proud'],
        [214, 'awe'],
        [276, 'glad'],
      ],
      sounds: [
        [126, 'cough'],
        [176, 'far'],
        [206, 'far'],
        [284, 'hum'],
      ],
      keys: [
        [0, g.ease],
        [122, g.peer],
        [150, g.aloof],
        [180, mix(g.lift, { armN: [168, 12], foreN: [10], handN: [-70] })],
        [222, mix(g.lift, { armN: [168, 12], foreN: [10], handN: [-70] })],
        [250, g.nod],
        [282, g.laugh],
        [316, g.laugh],
        [350, g.nod],
        [384, g.nod],
        [420, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [280, 288, 314, 322]) * Math.sin(t * 0.8 + 1)),
      gaze: (t) => span(t, [230, 248, 382, 400]) * 0.8,
      show(k, { t, x, d }) {
        if (t !== 206) return;
        k.fx.thunder(x - d * 1.4, 0.6);
        k.bolt = Math.max(k.bolt, 0.4);
      },
    }),
  },
  /** The one who asked first was the shadow. It takes this with dignity. */
  veles: {
    name: 'Тінь кланяється',
    time: 390,
    up: 80,
    gap: 1.7,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [110, 'keen'],
        [200, 'calm'],
        [260, 'glad'],
      ],
      sounds: [
        [22, 'tock'],
        [120, 'hum'],
        [264, 'chuckle'],
      ],
      keys: [
        [0, g.ease],
        [24, poses.rests],
        [90, poses.rests],
        [120, ask],
        [176, ask],
        [210, g.nod],
        [262, g.laugh],
        [296, g.laugh],
        [330, g.bow],
        [352, g.bow],
        [390, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [260, 268, 294, 302]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [90, 108, 352, 370]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [116, 'keen'],
        [190, 'awe'],
        [280, 'calm'],
      ],
      sounds: [
        [122, 'tock'],
        [196, 'snort'],
      ],
      keys: [
        [0, g.ease],
        [116, poses.rests],
        [170, poses.rests],
        [196, g.lift],
        [236, g.lift],
        [270, g.bow],
        [330, g.bow],
        [390, g.ease],
      ],
      gaze: (t) => span(t, [120, 138, 352, 370]) * 0.8,
      show(k, { t, x }) {
        if (t > 280 && t < 360 && t % 10 === 0) k.fx.leaves(x, 1.2, 2, 1.2);
      },
    }),
  },
};
