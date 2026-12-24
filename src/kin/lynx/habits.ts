import { EASE, mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Habits } from '../../render/habit';

/** A cat in every small thing: clean, proud, and not afraid of thunder, whatever you may have seen. */
const lick = mix(EASE, { hips: [0, 0, 32], chest: [-6, 0, 14], head: [-14, 8, 0], armN: [58, 14], foreN: [112], handN: [-20] });
const wipe = mix(lick, { chest: [-8, 4, 14], head: [-24, 16, 6], armN: [92, 26] }, { squint: 1 });

const listen = mix(EASE, { hips: [2, 0, 34], chest: [4, 0, 18], head: [12, -6, 34], armN: [-4, 14], foreN: [34] });
const flinch = mix(
  EASE,
  {
    hips: [-12, 0, 20],
    spine: [-8],
    chest: [-14, 0, 6],
    head: [-12, 0, -4],
    armN: [52, 6],
    foreN: [116],
    armF: [58, 6],
    foreF: [112],
    legN: [24, 8],
    shinN: [-52],
    legF: [40, 6],
    shinF: [-60],
  },
  { squint: 0.9 },
);
/** Nothing happened. She was looking at that cloud all the time. */
const aloof = mix(EASE, { hips: [3, 0, 20], chest: [8, 0, 6], head: [14, 6, 52], armN: [-14, 30], foreN: [64], armF: [6, 10] });

const reach = mix(
  EASE,
  {
    hips: [6, 0, 30],
    spine: [10],
    chest: [18, 0, 8],
    head: [22, 0, 0],
    jaw: [-26],
    armN: [168, 14],
    foreN: [26],
    armF: [160, 12],
    foreF: [34],
  },
  { squint: 1 },
);
const shake = mix(EASE, {
  hips: [-6, 0, 26],
  chest: [-10, 0, 10],
  head: [-10, 0, 0],
  armN: [4, 22],
  foreN: [40],
  armF: [14, 20],
  foreF: [40],
});

export const lynx: Habits = {
  grown: [
    {
      name: 'Вмивається',
      time: 250,
      mood: [
        [0, 'calm'],
        [92, 'glad'],
      ],
      sounds: [
        [36, 'lick'],
        [56, 'lick'],
        [76, 'lick'],
        [104, 'purr'],
        [170, 'purr'],
      ],
      keys: [
        [0, EASE],
        [28, lick],
        [88, lick],
        [104, wipe],
        [212, wipe],
        [250, EASE],
      ],
      move(t, out) {
        const w = span(t, [30, 38, 84, 92]);
        bend(out, 3, -5 * w * Math.max(0, Math.sin((t - 30) * 0.314)));
        const s = span(t, [96, 108, 208, 220]);
        bend(out, 3, 6 * s * Math.sin((t - 100) * 0.12), 5 * s * Math.sin((t - 100) * 0.12));
      },
      touch: [
        // three licks at the lips, then over the ear from behind and down the cheek
        { limb: 'armN', to: 'eyes', at: (t) => [0.27, -0.09 + 0.05 * Math.sin((t - 30) * 0.314), 0.05], when: [10, 30, 86, 100] },
        {
          limb: 'armN',
          to: 'eyes',
          at: (t) => {
            const a = (t - 100) * 0.12;
            return [0.02 + 0.13 * Math.sin(a), 0.06 - 0.2 * Math.sin(a), 0.21 + 0.03 * Math.cos(a)];
          },
          when: [84, 104, 206, 232],
        },
      ],
    },
    {
      name: 'Слухає далечінь',
      time: 290,
      mood: [
        [0, 'awe'],
        [128, 'dread'],
        [176, 'proud'],
      ],
      sounds: [
        [40, 'static'],
        [84, 'static'],
        [122, 'far'],
      ],
      keys: [
        [0, EASE],
        [30, listen],
        [122, listen],
        [131, flinch],
        [160, flinch],
        [184, aloof],
        [252, aloof],
        [290, EASE],
      ],
      move(t, out) {
        bend(out, 3, 2 * Math.sin(t * 0.09), 3 * Math.sin(t * 0.05));
        const f = span(t, [126, 132, 150, 166]);
        twist(out, 2, 3 * f * Math.sin(t * 1.5));
      },
      show(k, { t, mouth: m, d }) {
        // the tufts of her ears catch what is said miles away
        if (t > 30 && t < 120 && t % 9 === 0)
          k.fx.fleck({ x: m.x - d * 0.25, y: m.y + 0.62, z: m.z + (t % 2 ? 0.15 : -0.1) }, 3, '#7dffe0', 0.7);
        if (t === 124) k.bolt = Math.max(k.bolt, 0.35);
      },
    },
    {
      name: 'Потягується',
      time: 200,
      mood: [
        [0, 'weary'],
        [110, 'glad'],
      ],
      sounds: [
        [44, 'yawn'],
        [122, 'ruffle'],
      ],
      keys: [
        [0, EASE],
        [44, reach],
        [92, reach],
        [120, shake],
        [160, shake],
        [200, EASE],
      ],
      move(t, out) {
        bend(out, 2, 2.5 * span(t, [40, 60, 80, 96]) * Math.sin(t * 0.5));
        const s = span(t, [116, 124, 142, 162]);
        twist(out, 2, 13 * s * Math.sin(t * 0.85));
        twist(out, 3, 20 * s * Math.sin(t * 0.85 - 0.9));
      },
    },
  ],
  cub: [
    {
      name: 'Ловить хвіст',
      time: 200,
      mood: [
        [0, 'keen'],
        [40, 'glad'],
        [146, 'awe'],
      ],
      sounds: [
        [44, 'mew'],
        [96, 'mew'],
        [150, 'thud'],
      ],
      frames: [
        [0, {}],
        [22, { look: 60, nod: -14, tail: 30, wag: 50, sq: 0.94 }],
        [40, { look: 56, nod: -20, bend: -10, tail: 26, wag: 60, sq: 0.84, ear: -30 }],
        [140, { yaw: 1080, look: 58, nod: -20, bend: 6, tail: 20, wag: 60, roll: 14, ear: -44, jaw: 0.5 }],
        [152, { yaw: 1080, sq: 0.74, pitch: 16, fr: 40, fl: 34, br: 40, bl: 40, wide: 18, ear: 24 }],
        [178, { yaw: 1080, sq: 0.8, pitch: 14, fr: 24, fl: 20, br: 40, bl: 40, wide: 14, ear: 12 }],
        [200, { yaw: 1080 }],
      ],
      move(t) {
        const run = span(t, [36, 48, 132, 146]),
          dizzy = span(t, [148, 156, 180, 196]);
        return {
          fr: 34 * run * Math.sin(t * 0.7),
          fl: -34 * run * Math.sin(t * 0.7),
          br: -30 * run * Math.sin(t * 0.7),
          bl: 30 * run * Math.sin(t * 0.7),
          y: 0.06 * run * Math.abs(Math.sin(t * 0.7)),
          roll: 9 * dizzy * Math.sin(t * 0.22),
          look: 16 * dizzy * Math.sin(t * 0.22 + 1),
          tilt: 14 * dizzy * Math.cos(t * 0.22),
        };
      },
      show(k, { t, x }) {
        if (t > 48 && t < 140 && t % 14 === 0) k.fx.dust(x, 2, 0.5);
      },
    },
    {
      name: 'Вмивається',
      time: 170,
      mood: [
        [0, 'calm'],
        [30, 'glad'],
      ],
      sounds: [
        [36, 'lick'],
        [56, 'lick'],
        [92, 'purr'],
      ],
      frames: [
        [0, {}],
        [24, { pitch: 18, sq: 0.94, fr: 84, br: 22, bl: 22, nod: -26, tilt: 8 }],
        [78, { pitch: 18, sq: 0.94, fr: 84, br: 22, bl: 22, nod: -26, tilt: 8, shut: 0.4 }],
        [96, { pitch: 18, sq: 0.94, fr: 122, br: 22, bl: 22, nod: -34, tilt: 20, shut: 1, ear: -20 }],
        [142, { pitch: 18, sq: 0.94, fr: 116, br: 22, bl: 22, nod: -30, tilt: 14, shut: 1, ear: -20 }],
        [170, {}],
      ],
      move(t) {
        const w = span(t, [24, 34, 74, 86]),
          s = span(t, [88, 98, 138, 150]),
          a = Math.sin(t * 0.24);
        return { nod: 9 * w * a + 10 * s * a, fr: 10 * w * a + 22 * s * a, wag: 14 * Math.sin(t * 0.08) };
      },
    },
  ],
};
