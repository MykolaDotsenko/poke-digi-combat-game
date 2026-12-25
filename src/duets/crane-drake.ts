import { poses } from '../kin/crane/poses';
import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';

/** What can one give to somebody at whose touch everything melts? The same thing again, until he learns to hold it. */
const C = gestures(poses.ease),
  D = gestures(EASE);
const above = mix(poses.ease, { hips: [-4, 0, 22], chest: [-2, 0, 12], head: [-10, 0, -6], armN: [96, 18], foreN: [16], handN: [-30] });
const palm = mix(D.offer, { head: [-22, 0, -2] });
const breathless = mix(palm, { chest: [8, 0, 10], head: [-20, 0, -4] }, { squint: 0.8 });
/** Where the flake is on its way from the wing to the palm. */
const falls = (t: number, from: number) => Math.max(0, Math.min(1, (t - from) / 46));

const grown = duet(
  'Сніжинка',
  760,
  {
    way: [
      [16, 0],
      [84, 0.8],
      [560, 0.8],
      [590, 0.55],
      [660, 0.55],
      [736, 0],
    ],
    mood: [
      [0, 'calm'],
      [204, 'awe'],
      [250, 'calm'],
      [430, 'proud'],
      [520, 'glad'],
    ],
    sounds: [
      [100, 'unfold'],
      [214, 'ruffle'],
      [300, 'unfold'],
      [600, 'ruffle'],
    ],
    keys: [
      [0, poses.ease],
      [92, poses.ease],
      [122, above],
      [180, above],
      [212, C.peer],
      [270, C.peer],
      [312, above],
      [374, above],
      [410, C.lift],
      [560, C.lift],
      [590, C.bow],
      [626, C.bow],
      [660, poses.ease],
      [760, poses.ease],
    ],
    move(t, out) {
      bend(out, 7, 2 * Math.sin(t * 0.09));
    },
    gaze: (t) => span(t, [10, 30, 560, 588]) * 0.6,
    touch: [
      { limb: 'armN', to: 'mate', on: 'hand', at: () => [-0.12, 0.66, 0.02], when: [96, 124, 178, 206] },
      { limb: 'armN', to: 'mate', on: 'hand', at: () => [-0.12, 0.66, 0.02], when: [286, 314, 372, 400] },
    ],
    show(k, { t, hand, mate }) {
      if (!mate) return;
      const p = mate.hand;
      for (const from of [140, 334]) {
        const u = falls(t, from);
        if (t < from - 16 || u >= 1) continue;
        // it swings on its way like everything that has time
        const at = { x: p.x + Math.sin(t * 0.13) * 0.07 * (1 - u), y: p.y + 0.12 + 0.5 * (1 - u), z: hand.z + (p.z - hand.z) * u };
        if (t % 2 === 0) k.fx.fleck(at, 1, '#dff4ff', 0.12, 0, 0.034);
      }
    },
  },
  {
    way: [
      [30, 0],
      [96, 0.8],
      [560, 0.8],
      [590, 0.55],
      [660, 0.55],
      [736, 0],
    ],
    mood: [
      [0, 'calm'],
      [120, 'awe'],
      [192, 'weary'],
      [340, 'dread'],
      [400, 'awe'],
      [440, 'glad'],
    ],
    sounds: [
      [188, 'steam'],
      [236, 'grumble'],
      [330, 'sniff'],
      [520, 'coo'],
      [560, 'warm'],
    ],
    keys: [
      [0, EASE],
      [100, EASE],
      [128, palm],
      [190, palm],
      [214, mix(palm, { hips: [-10, 0, 24], chest: [-14, 0, 10], head: [-34, 0, 0] })],
      [270, mix(palm, { hips: [-10, 0, 24], chest: [-14, 0, 10], head: [-34, 0, 0] })],
      [326, breathless],
      [430, breathless],
      [470, mix(palm, { head: [-10, 0, -4] })],
      [536, mix(palm, { head: [-10, 0, -4] })],
      [560, mix(palm, { armN: [92, 10], foreN: [40], head: [14, 0, -6] })],
      [590, D.bow],
      [626, D.bow],
      [660, EASE],
      [760, EASE],
    ],
    move(t, out) {
      // he trembles with care
      bend(out, 2, 0.9 * span(t, [326, 340, 410, 440]) * Math.sin(t * 1.6));
    },
    touch: [{ limb: 'armN', to: 'eyes', at: (t) => [0.6, -0.34 + 0.42 * span(t, [540, 566, 900, 901]), 0.1], when: [104, 130, 566, 588] }],
    show(k, { t, hand: h }) {
      const at = { x: h.x, y: h.y + 0.12, z: h.z + 0.04 };
      if (t === 187) k.fx.wisp(at, 7, '#eef6ff', 0, 1.1, 0.12);
      if (t > 187 && t < 210 && t % 4 === 0) k.fx.wisp(at, 1, '#eef6ff', 0, 0.9, 0.08);
      // this one stays
      if (t > 378 && t < 566 && t % 3 === 0) k.fx.fleck(at, 1, t % 9 ? '#dff4ff' : '#ffffff', 0.1, 0, 0.036);
      if (t === 566) k.fx.fleck({ x: at.x, y: at.y + 0.1, z: at.z }, 22, '#dff4ff', 1.5, 0.6, 0.026);
    },
  },
);

/** Smoke against snow: a war in which everybody ends up grey. */
const cub = duet<Whim>(
  'Дим і сніг',
  500,
  {
    mood: [
      [0, 'keen'],
      [96, 'awe'],
      [170, 'proud'],
      [246, 'strike'],
      [306, 'dread'],
      [380, 'glad'],
    ],
    sounds: [
      [128, 'flap'],
      [268, 'flap'],
      [310, 'thud'],
      [344, 'ruffle'],
      [402, 'giggle'],
    ],
    frames: [
      [0, {}],
      [84, { nod: 10, tilt: 12 }],
      [108, { nod: 22, bend: 14, sq: 1.08, wing: 0.4 }],
      [128, { nod: -14, bend: -10, sq: 0.88, jaw: 1, wing: 1 }],
      [150, { nod: 4 }],
      [214, { nod: 6, tilt: -10 }],
      [250, { nod: 30, bend: 18, sq: 1.14, wing: 0.6, shut: 0.7 }],
      [268, { nod: -20, bend: -14, sq: 0.82, jaw: 1, wing: 1, x: 0.2 }],
      [296, { nod: -8, sq: 0.94, jaw: 0.5 }],
      [308, { x: -0.8, y: 0.3, pitch: 26, wing: 1, shut: 1, jaw: 0.5 }],
      [320, { x: -1.1, sq: 0.72, pitch: 20, br: 40, bl: 40, wide: 14, shut: 1 }],
      [342, { x: -1.1, sq: 0.8, pitch: 16, br: 34, bl: 34, wide: 12 }],
      [396, { ...kid.giggle, x: -1 }],
      [444, { ...kid.giggle, x: -1 }],
      [500, {}],
    ],
    move: (t) => ({
      look: 34 * span(t, [340, 346, 364, 376]) * Math.sin(t * 0.95),
      sq: 0.05 * span(t, [396, 404, 434, 444]) * Math.sin(t * 0.9),
    }),
    show(k, { t, x, d, mouth: m }) {
      if (t > 126 && t < 138) k.fx.powder(m.x + d * (0.2 + (t - 126) * 0.09), m.y, 0.15, 2, 0.35);
      if (t > 266 && t < 284) k.fx.powder(m.x + d * (0.2 + (t - 266) * 0.09), m.y, 0.15, 4, 0.5);
      if (t > 344 && t < 372 && t % 4 === 0) k.fx.wisp({ x: x - d * 0.5, y: 0.7, z: 0.1 }, 1, '#8b7f86', 0, 0.6, 0.1);
    },
  },
  {
    mood: [
      [0, 'proud'],
      [130, 'awe'],
      [190, 'keen'],
      [246, 'strike'],
      [306, 'dread'],
      [390, 'glad'],
    ],
    sounds: [
      [44, 'puff'],
      [150, 'sniff'],
      [268, 'puff'],
      [312, 'thud'],
      [336, 'sneeze'],
      [410, 'giggle'],
    ],
    frames: [
      [0, {}],
      [30, { nod: 24, bend: 14, sq: 1.08, shut: 0.6 }],
      [44, { nod: -10, bend: -8, sq: 0.9, jaw: 0.9 }],
      [66, { nod: 6 }],
      [130, { nod: 12 }],
      [146, { sq: 0.86, nod: 6, shut: 1, x: -0.2 }],
      [176, { tilt: 14 }],
      [250, { nod: 34, bend: 20, sq: 1.14, shut: 0.7 }],
      [268, { nod: -20, bend: -14, sq: 0.82, jaw: 1, x: 0.2 }],
      [296, { nod: -8, sq: 0.94, jaw: 0.6 }],
      [310, { x: -0.8, y: 0.26, pitch: 24, shut: 1, jaw: 0.6 }],
      [322, { x: -1.1, sq: 0.74, pitch: 18, br: 40, bl: 40, wide: 14, shut: 1 }],
      [334, { x: -1.1, nod: 30, bend: 16, shut: 1 }],
      [338, { x: -1.1, nod: -30, bend: -14, sq: 0.82, shut: 1, jaw: 0.9 }],
      [360, { x: -1.1, sq: 0.92 }],
      [404, { ...kid.giggle, x: -1 }],
      [448, { ...kid.giggle, x: -1 }],
      [500, {}],
    ],
    move: (t) => ({ sq: 0.05 * span(t, [404, 412, 438, 448]) * Math.sin(t * 0.9 + 1) }),
    show(k, { t, x, d, mouth: m, mate }) {
      // a ring of smoke, his pride
      if (t === 46)
        for (let i = 0; i < 12; i++)
          k.fx.wisp(
            { x: m.x + d * 0.25, y: m.y + Math.sin(i * 0.52) * 0.16, z: m.z + Math.cos(i * 0.52) * 0.16 },
            1,
            '#a79aa2',
            d * 2.6,
            0.1,
            0.07,
          );
      if (t > 266 && t < 284) k.fx.wisp({ x: m.x + d * 0.25, y: m.y, z: m.z }, 3, '#8b7f86', d * 3, 0.2, 0.16);
      if (t > 336 && t < 372 && t % 4 === 0) k.fx.powder(x - d * 0.5, 0.9, 0.1, 1, 0.3, '#f4f8ff', true);
      if (!mate) return;
      const mid = (m.x + mate.mouth.x) / 2;
      if (t === 140) k.fx.wisp({ x: mid, y: 0.8, z: 0.1 }, 8, '#eef2f6', 0, 0.8, 0.16);
      if (t === 300) {
        k.fx.powder(mid, 0.8, 0.1, 26, 1.1);
        k.fx.wisp({ x: mid, y: 0.8, z: 0.1 }, 18, '#a79aa2', 0, 0.7, 0.3);
        k.shake = Math.max(k.shake, 0.03);
      }
    },
  },
);
export default { grown, cub } satisfies Scenes;
