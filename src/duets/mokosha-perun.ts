import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses } from '../cast/mokosha/poses';

/** The button of the thunder god hangs by a thread. He may not move while she sews, and there is a tickle in his thunder. */
const M = gestures(poses.ease),
  G = gestures(EASE);
const sew = mix(M.peer, { head: [-2, 0, -4], armN: [76, -4], foreN: [60], handN: [-30], armF: [70, 4], foreF: [50] });
const still = mix(G.lift, { head: [26, 0, -6], chest: [12, 0, 8], armN: [6, 30], foreN: [20], armF: [6, 30], foreF: [20] });
const bite = mix(sew, { chest: [-14, 0, 6], head: [-16, 0, -4] });
const grown = duet(
  'Ґудзик на чесному слові',
  700,
  {
    way: [
      [80, 0],
      [150, 1.35],
      [440, 1.35],
      [540, 0],
    ],
    mood: [
      [0, 'calm'],
      [60, 'keen'],
      [336, 'awe'],
      [380, 'keen'],
      [470, 'glad'],
    ],
    sounds: [
      [40, 'pluck'],
      [170, 'pluck'],
      [230, 'lull'],
      [390, 'pluck'],
      [424, 'snap'],
      [490, 'laugh'],
    ],
    keys: [
      [0, M.ease],
      [40, M.peer],
      [80, M.peer],
      [160, sew],
      [330, sew],
      [342, M.jolt],
      [366, M.nod],
      [390, sew],
      [414, bite],
      [436, bite],
      [470, M.lift],
      [500, M.laugh],
      [540, M.laugh],
      [590, M.nod],
      [620, M.nod],
      [700, M.ease],
    ],
    move(t, out) {
      const w = span(t, [164, 174, 316, 328]);
      bend(out, 4, 0, 16 * w * Math.max(0, Math.sin(t * 0.16)));
      bend(out, 5, -34 * w * Math.max(0, Math.sin(t * 0.16)));
      bend(out, 2, 2.5 * span(t, [498, 506, 536, 544]) * Math.sin(t * 0.8));
    },
    gaze: (t) => span(t, [20, 38, 652, 670]) * 0.7,
    show(k, { t, hand, mate }) {
      if (mate && t > 166 && t < 424 && (t < 330 || t > 388))
        k.fx.strand('button', hand, { x: mate.core.x, y: mate.core.y + 0.1, z: 0.36 }, 0.05);
    },
  },
  {
    mood: [
      [0, 'proud'],
      [70, 'awe'],
      [160, 'proud'],
      [260, 'weary'],
      [334, 'dread'],
      [430, 'awe'],
      [480, 'glad'],
    ],
    sounds: [
      [20, 'far'],
      [80, 'cough'],
      [270, 'hum'],
      [334, 'thunder'],
      [350, 'cough'],
      [500, 'hum'],
      [600, 'far'],
    ],
    keys: [
      [0, EASE],
      [24, G.aloof],
      [64, G.aloof],
      [84, mix(G.jolt, { head: [-24, 0, -4] })],
      [130, G.shy],
      [170, still],
      [326, still],
      [336, G.jolt],
      [360, G.shy],
      [390, still],
      [430, still],
      [466, G.nod],
      [500, G.laugh],
      [540, G.laugh],
      [586, mix(G.lift, { chest: [16, 0, 8] })],
      [630, mix(G.lift, { chest: [16, 0, 8] })],
      [700, EASE],
    ],
    move(t, out) {
      bend(out, 2, 2 * span(t, [270, 290, 328, 334]) * Math.sin(t * 0.9));
      bend(out, 2, 2.5 * span(t, [498, 506, 536, 544]) * Math.sin(t * 0.8 + 1));
    },
    gaze: (t) => span(t, [90, 108, 150, 168]) * 0.8 + span(t, [440, 458, 652, 670]) * 0.8,
    show(k, { t, x }) {
      if (t === 334) {
        k.fx.shock(x, 1.7, '#ffe27a', 1.2, 0.35);
        k.bolt = Math.max(k.bolt, 0.4);
        k.shake = Math.max(k.shake, 0.12);
      }
    },
  },
);

/** Whoever makes a noise loses the loop. Whoever must not make a noise wants to. */
const cub = duet<Whim>(
  'Цить, я рахую',
  430,
  {
    mood: [
      [0, 'keen'],
      [180, 'awe'],
      [230, 'rage'],
      [290, 'glad'],
    ],
    sounds: [
      [40, 'tock'],
      [80, 'tock'],
      [120, 'tock'],
      [160, 'tock'],
      [236, 'peep'],
      [300, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { nod: -20, wing: 0.4 }],
      [58, { nod: -12 }],
      [80, { nod: -20, wing: 0.4 }],
      [98, { nod: -12 }],
      [120, { nod: -20, wing: 0.4 }],
      [138, { nod: -12 }],
      [160, { nod: -20, wing: 0.4 }],
      [180, { nod: -14 }],
      [190, { sq: 1.12, y: 0.12, wing: 1, jaw: 0.9, nod: 14 }],
      [206, { sq: 0.82, wing: 0.7 }],
      [236, { nod: 6, sq: 1.04, wing: 0.9 }],
      [262, { nod: 6, look: 26 }],
      [300, kid.giggle],
      [350, kid.giggle],
      [430, {}],
    ],
    show(k, { t, x }) {
      if (t === 190) k.fx.fluff(x, 0.7, 10, 2.6);
    },
  },
  {
    mood: [
      [0, 'proud'],
      [90, 'awe'],
      [150, 'weary'],
      [188, 'strike'],
      [220, 'dread'],
      [296, 'glad'],
    ],
    sounds: [
      [188, 'rumble'],
      [240, 'peep'],
      [306, 'giggle'],
    ],
    frames: [
      [0, {}],
      [60, { nod: 6, sq: 1.04 }],
      [110, { sq: 1.08, nod: 10, shut: 0.5 }],
      [160, { sq: 1.14, nod: 16, shut: 0.9 }],
      [180, { sq: 1.16, nod: 18, shut: 1 }],
      [188, { sq: 0.86, nod: 20, jaw: 1, wing: 1 }],
      [206, { sq: 0.9, jaw: 0.7, wing: 0.8 }],
      [230, { sq: 0.8, nod: -14, shut: 0.6, wing: 0.1 }],
      [276, { sq: 0.86, nod: -8 }],
      [306, { ...kid.giggle, wing: 0.6 }],
      [354, kid.giggle],
      [430, {}],
    ],
    show(k, { t, x }) {
      if (t === 188) k.fx.shock(x, 0.6, '#ffe27a', 1.4, 0.4);
    },
  },
);
export default { grown, cub } satisfies Scenes;
