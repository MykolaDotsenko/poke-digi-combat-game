import { EASE, mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Breathers } from '../../render/breather';

/** His fire goes low and has to be asked back. He is polite to it, too. */
const low = mix(
  EASE,
  {
    hips: [-22, 0, 28],
    spine: [-14],
    chest: [-16, 0, 12],
    head: [-12, 0, -4],
    armN: [22, 12],
    foreN: [30],
    armF: [30, 10],
    foreF: [28],
    legN: [16, 12],
    shinN: [-34],
    legF: [34, 8],
    shinF: [-40],
  },
  { squint: 0.7 },
);
const wind = mix(low, { hips: [-8, 0, 34], chest: [4, 0, 28], head: [0, 0, -12], armN: [38, 50], foreN: [96], handN: [-20] });
const thump = mix(wind, { hips: [-14, 0, 22], chest: [-8, 0, 10], armN: [40, 0], foreN: [128], handN: [-10] });
const lit = mix(EASE, {
  hips: [6, 0, 28],
  spine: [6],
  chest: [14, 0, 14],
  head: [16, 0, -14],
  jaw: [-24],
  armN: [-12, 34],
  foreN: [70],
  armF: [0, 32],
  foreF: [70],
});

const roll = mix(EASE, {
  hips: [2, 0, 26],
  chest: [8, 0, 10],
  head: [4, 0, -12],
  armN: [-18, 26],
  foreN: [58],
  armF: [-6, 24],
  foreF: [58],
});
/** Please, take your time. */
const offer = mix(EASE, { hips: [-4, 0, 26], chest: [-4, 0, 18], head: [-6, 0, -10], armN: [56, 14], foreN: [44], handN: [24] });

const apart = mix(EASE, {
  hips: [-10, 0, 30],
  chest: [-2, 0, 14],
  head: [4, 0, -14],
  armN: [66, 44],
  foreN: [66],
  armF: [66, 44],
  foreF: [66],
  legN: [12, 14],
  shinN: [-30],
  legF: [32, 12],
  shinF: [-38],
});
const clap = mix(
  apart,
  { hips: [-14, 0, 28], chest: [-8, 0, 12], armN: [64, -4], foreN: [64], armF: [64, -4], foreF: [64] },
  { squint: 0.4 },
);

export const drake: Breathers = {
  grown: {
    behind: {
      name: 'Будить вогонь',
      time: 116,
      mood: [
        [0, 'weary'],
        [40, 'brace'],
        [80, 'rage'],
      ],
      sounds: [
        [6, 'pant'],
        [46, 'drum'],
        [64, 'drum'],
        [80, 'steam'],
      ],
      keys: [
        [0, low],
        [32, low],
        [42, wind],
        [47, thump],
        [58, wind],
        [64, thump],
        [80, lit],
        [98, lit],
        [116, EASE],
      ],
      feet: [0.34, -0.26],
      move(t, out) {
        const w = 1 - span(t, [30, 40, 999, 1000]);
        bend(out, 2, 5 * w * Math.sin(t * 0.26));
        bend(out, 3, 1.6 * span(t, [80, 84, 94, 100]) * Math.sin(t * 1.6));
      },
      touch: [{ limb: 'armN', to: 'chest', at: () => [0.3, 0.02, 0.06], when: [43, 47, 48, 53] }, { limb: 'armN', to: 'chest', at: () => [0.3, 0.02, 0.06], when: [60, 64, 65, 71] }], // prettier-ignore
      gaze: (t) => span(t, [36, 46, 999, 1000]),
      show(k, { t, mouth: m, core: c, d, size }) {
        const at = { x: m.x + d * 0.1, y: m.y, z: m.z };
        if (t < 40 && t % 9 === 0) k.fx.wisp(at, 1, '#6f666c', d * 0.5, 0.5, 0.1 * size);
        if (t === 47 || t === 64) k.fx.fleck({ x: c.x + d * 0.3, y: c.y + 0.1, z: 0.2 }, t === 47 ? 5 : 14, '#ff9a3c', 2.2);
        if (t > 80 && t < 98 && t % 2 === 0) k.fx.wisp(at, 1, '#ffb066', d * 1.6, 0.9, 0.14 * size);
      },
    },
    ahead: {
      name: 'Не поспішає',
      time: 116,
      mood: [
        [0, 'calm'],
        [52, 'glad'],
      ],
      sounds: [
        [14, 'rub'],
        [60, 'puff'],
      ],
      keys: [
        [0, EASE],
        [12, roll],
        [42, roll],
        [58, offer],
        [92, offer],
        [116, EASE],
      ],
      move(t, out) {
        const w = span(t, [8, 14, 38, 48]);
        bend(out, 4, 14 * w * Math.sin(t * 0.32));
        bend(out, 7, 14 * w * Math.sin(t * 0.32 + 1));
        twist(out, 2, 5 * w * Math.sin(t * 0.32));
        bend(out, 3, -5 * span(t, [58, 64, 76, 86]) * Math.max(0, Math.sin((t - 58) * 0.3)));
      },
      gaze: () => 1,
      show(k, { t, mouth: m, d, size }) {
        if (t > 60 && t < 74 && t % 4 === 0)
          k.fx.wisp({ x: m.x + d * 0.1, y: m.y + 0.05, z: m.z }, 1, '#e8dcd6', d * 0.5, 0.6, 0.09 * size);
      },
    },
    even: {
      name: 'Б’є кулаком у долоню',
      time: 116,
      mood: [
        [0, 'keen'],
        [44, 'strike'],
      ],
      sounds: [
        [8, 'warm'],
        [44, 'drum'],
        [66, 'steam'],
      ],
      keys: [
        [0, EASE],
        [30, apart],
        [40, apart],
        [44, clap],
        [84, clap],
        [116, EASE],
      ],
      touch: [
        { limb: 'armN', to: 'chest', at: () => [0.56, -0.02, 0.08], when: [38, 44, 80, 94] },
        { limb: 'armF', to: 'chest', at: () => [0.56, -0.02, -0.08], when: [38, 44, 80, 94] },
      ],
      move(t, out) {
        bend(out, 2, -4 * span(t, [43, 46, 48, 60]));
        twist(out, 2, 2.4 * span(t, [50, 56, 78, 86]) * Math.sin(t * 0.9));
      },
      gaze: () => 1,
      show(k, { t, x, hand: h, mouth: m, d, size }) {
        if (t === 44) {
          k.fx.fleck({ x: h.x, y: h.y, z: h.z + 0.05 }, 20, '#ffb066', 3);
          k.fx.shock(h.x, h.y, '#ff9a3c', 0.7, 0.28);
          k.fx.dust(x, 4, 0.8);
        }
        if (t > 48 && t < 84 && t % 5 === 0) k.fx.fleck({ x: h.x, y: h.y + 0.05, z: h.z }, 1, '#ff9a3c', 0.8);
        if (t > 66 && t < 84 && t % 3 === 0) k.fx.wisp({ x: m.x + d * 0.1, y: m.y, z: m.z }, 1, '#d8c8c4', d * 1.1, 0.7, 0.1 * size);
      },
    },
  },
  cub: {
    behind: {
      name: 'Роздмухує хвіст',
      time: 112,
      mood: [
        [0, 'awe'],
        [30, 'weary'],
        [78, 'rage'],
      ],
      sounds: [
        [4, 'thud'],
        [34, 'puff'],
        [58, 'puff'],
        [80, 'sneeze'],
      ],
      frames: [
        [0, { pitch: 18, sq: 0.86, br: 26, bl: 26, wide: 12 }],
        [20, { pitch: 14, sq: 0.92, br: 22, bl: 22, look: 50, nod: -14, tail: -10 }],
        [66, { pitch: 14, sq: 0.94, br: 22, bl: 22, look: 54, nod: -14, tail: -16, jaw: 0.2 }],
        [80, { sq: 1.02, bend: 12, nod: 12, jaw: 0.8, tail: -34, wide: 10, x: 0.1 }],
        [96, { sq: 1, bend: 10, nod: 10, jaw: 0.4, tail: -34, wide: 10, x: 0.1 }],
        [112, {}],
      ],
      move(t) {
        const w = span(t, [24, 32, 60, 70]);
        return { nod: 9 * w * Math.sin(t * 0.26), sq: 0.03 * w * Math.sin(t * 0.26 + 1.6), wag: 16 * w * Math.sin(t * 0.13) };
      },
      show(k, { t, x, d, mouth: m, size }) {
        if (t === 4) k.fx.dust(x, 2, 0.5);
        if ((t > 34 && t < 44) || (t > 58 && t < 68)) if (t % 3 === 0) k.fx.fleck({ x: x - d * 0.42, y: 0.35, z: 0.12 }, 2, '#ff9a3c', 0.9);
        if (t === 80) k.fx.wisp({ x: m.x + d * 0.1, y: m.y, z: m.z }, 6, '#ffb066', d * 1.8, 0.5, 0.15 * size);
      },
    },
    ahead: {
      name: 'Надувається',
      time: 112,
      mood: [
        [0, 'glad'],
        [40, 'proud'],
      ],
      sounds: [
        [26, 'coo'],
        [72, 'puff'],
      ],
      frames: [
        [0, {}],
        [30, { sq: 1.1, bend: 20, nod: 16, tail: -20, wide: 8, fr: -16, fl: -16 }],
        [66, { sq: 1.14, bend: 22, nod: 18, tail: -26, wide: 10, fr: -18, fl: -18, shut: 0.8 }],
        [74, { sq: 0.88, bend: -6, nod: 0, jaw: 0.7 }],
        [90, { sq: 0.96, nod: 6, jaw: 0.4, tilt: 10 }],
        [112, {}],
      ],
      move: (t) => ({ roll: 6 * span(t, [30, 38, 58, 66]) * Math.sin(t * 0.3), wag: 20 * Math.sin(t * 0.25) }),
      show(k, { t, mouth: m, d, size }) {
        if (t === 74) k.fx.wisp({ x: m.x + d * 0.12, y: m.y, z: m.z }, 6, '#b8a9a8', d * 1.2, 0.6, 0.14 * size);
      },
    },
    even: {
      name: 'Тупцює',
      time: 112,
      mood: [[0, 'keen']],
      sounds: [
        [22, 'thud'],
        [38, 'thud'],
        [54, 'thud'],
        [70, 'thud'],
      ],
      frames: [
        [0, {}],
        [14, { sq: 0.92, bend: -6, nod: 8, tail: -14, wide: 8 }],
        [80, { sq: 0.92, bend: -6, nod: 8, tail: -20, wide: 8, jaw: 0.3 }],
        [112, {}],
      ],
      move(t) {
        const w = span(t, [10, 18, 72, 82]),
          a = Math.sin((t - 14) * 0.196);
        return {
          roll: 9 * w * a,
          fr: 44 * w * Math.max(0, a),
          fl: 44 * w * Math.max(0, -a),
          br: 20 * w * Math.max(0, -a),
          bl: 20 * w * Math.max(0, a),
        };
      },
      show(k, { t, x, d }) {
        if (t === 22 || t === 38 || t === 54 || t === 70) {
          k.fx.dust(x + d * 0.15, 1, 0.4);
          k.fx.fleck({ x: x + d * 0.2, y: 0.05, z: 0.15 }, 3, '#ff9a3c', 1.2);
        }
      },
    },
  },
};
