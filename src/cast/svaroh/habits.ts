import { mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Habits } from '../../render/habit';
import { poses } from './poses';

/** Has hands that do not know what to do when there is nothing to do. */
const { ease, idle, crouch } = poses;
const bent = mix(crouch, {
  hips: [-20, 0, 16],
  spine: [-14],
  chest: [-8, 0, 4],
  head: [16, 0, -4],
  armN: [50, 22],
  foreN: [96],
  handN: [-16],
  armF: [54, 6],
  foreF: [34],
  legN: [-4, 22],
  shinN: [-50],
  legF: [62, 16],
  shinF: [-66],
});
/** Holds it before his eye and looks along the edge. */
const sight = mix(idle, {
  hips: [-2, 0, 14],
  chest: [2, 0, -10],
  head: [2, 0, 18],
  armF: [92, -4],
  foreF: [44],
  handF: [14],
  armN: [16, 30],
  foreN: [70],
});
const turned = mix(sight, { armF: [84, 14], foreF: [58], handF: [-24], head: [-6, 0, 24] });
/** Knocks on it with a knuckle, and listens. */
const knock = mix(idle, {
  hips: [-10, 0, 14],
  spine: [-8],
  chest: [-6, 0, 12],
  head: [-4, 0, -22],
  armN: [66, 6],
  foreN: [92],
  handN: [-20],
  armF: [60, 10],
  foreF: [70],
});
const listen = mix(knock, { head: [2, 14, -34], chest: [-10, 6, 18], armN: [40, 20], foreN: [120] });
const wipe = mix(idle, { chest: [8, 0, 2], head: [18, 0, 0], armF: [118, 30], foreF: [120], handF: [20], armN: [6, 30], foreN: [40] });

const habits: Partial<Habits> = {
  grown: [
    {
      name: 'Кує й на дозвіллі',
      time: 330,
      mood: [
        [0, 'keen'],
        [196, 'awe'],
        [240, 'proud'],
      ],
      sounds: [
        [50, 'clank'],
        [82, 'clank'],
        [114, 'clink'],
        [146, 'clank'],
        [206, 'quench'],
      ],
      keys: [
        [0, ease],
        [34, bent],
        [156, bent],
        [186, sight],
        [214, sight],
        [236, turned],
        [274, turned],
        [330, ease],
      ],
      move(t, out) {
        const w = span(t, [30, 40, 146, 156]),
          // up slowly, down at once
          u = ((t + 14) % 32) / 32,
          a = u < 0.72 ? (u / 0.72) ** 1.4 : 1 - (u - 0.72) / 0.28;
        bend(out, 4, 74 * w * a);
        bend(out, 5, 16 * w * a);
        bend(out, 2, 7 * w * a);
        twist(out, 2, -6 * w * a);
      },
      show(k, { t, x, d, size }) {
        if (t === 50 || t === 82 || t === 146) k.fx.sparks(x + d * 0.75 * size, 0.62 * size, 12, 4, d);
        if (t === 114) k.fx.sparks(x + d * 0.75 * size, 0.62 * size, 5, 3, d);
      },
    },
    {
      name: 'Чи добре дзвенить',
      time: 300,
      mood: [
        [0, 'keen'],
        [120, 'awe'],
        [176, 'glad'],
      ],
      sounds: [
        [44, 'tock'],
        [62, 'tock'],
        [126, 'clink'],
        [180, 'hum'],
      ],
      keys: [
        [0, ease],
        [32, knock],
        [72, knock],
        [94, listen],
        [156, listen],
        [186, poses.verdict],
        [238, poses.verdict],
        [300, ease],
      ],
      move(t, out) {
        const w = span(t, [36, 42, 66, 72]);
        bend(out, 5, -20 * w * Math.max(0, Math.sin((t - 38) * 0.35)));
        bend(out, 3, 3 * span(t, [180, 190, 224, 236]) * Math.sin(t * 0.24));
      },
    },
    {
      name: 'Піт із чола',
      time: 270,
      mood: [
        [0, 'weary'],
        [130, 'calm'],
        [190, 'proud'],
      ],
      sounds: [
        [20, 'pant'],
        [120, 'bellows'],
        [196, 'hum'],
      ],
      keys: [
        [0, ease],
        [36, wipe],
        [92, wipe],
        [130, idle],
        [160, poses.standB],
        [216, poses.standA],
        [270, ease],
      ],
      move(t, out) {
        const w = span(t, [34, 42, 86, 94]);
        bend(out, 7, 0, 12 * w * Math.sin(t * 0.13));
        bend(out, 3, 0, 8 * w * Math.sin(t * 0.13 + 2));
        bend(out, 2, 4 * span(t, [120, 136, 200, 220]) * Math.sin(t * 0.09));
      },
      show(k, { t, x, d, size }) {
        if (t === 128) k.fx.embers(x + d * 0.4, 1.6 * size, 8, 0.3);
      },
    },
  ],
  cub: [
    {
      name: 'Підковує підлогу',
      time: 250,
      mood: [
        [0, 'keen'],
        [120, 'awe'],
        [170, 'proud'],
      ],
      sounds: [
        [32, 'tock'],
        [58, 'tock'],
        [84, 'clink'],
        [176, 'peep'],
      ],
      frames: [
        [0, {}],
        [20, { sq: 1.08, nod: -6, wing: 1 }],
        [32, { sq: 0.82, nod: -24, wing: 0, pitch: -12 }],
        [46, { sq: 1.06, nod: -10, wing: 1 }],
        [58, { sq: 0.82, nod: -24, wing: 0, pitch: -12 }],
        [72, { sq: 1.1, nod: -6, wing: 1 }],
        [84, { sq: 0.78, nod: -26, wing: 0, pitch: -16, shut: 0.8 }],
        [116, { sq: 0.86, nod: -22, tilt: 16, wing: 0.1 }],
        [150, { sq: 0.9, nod: -16, tilt: -14, wing: 0.1 }],
        [178, { sq: 1.08, nod: 14, wing: 0.8, jaw: 0.6 }],
        [214, { sq: 1.02, nod: 10, wing: 0.4 }],
        [250, {}],
      ],
      show(k, { t, x, d }) {
        if (t === 32 || t === 58) k.fx.sparks(x + d * 0.4, 0.1, 4, 2.6);
        if (t === 84) k.fx.sparks(x + d * 0.4, 0.1, 12, 4);
      },
    },
    {
      name: 'Казанок сповз',
      time: 230,
      mood: [
        [0, 'calm'],
        [40, 'dread'],
        [120, 'keen'],
        [170, 'glad'],
      ],
      sounds: [
        [36, 'clink'],
        [92, 'peep'],
        [140, 'clink'],
        [176, 'giggle'],
      ],
      frames: [
        [0, {}],
        [36, { nod: -30, sq: 0.88, shut: 1, wing: 0.4 }],
        [60, { nod: -28, tilt: 20, sq: 0.92, shut: 1, wing: 0.9, yaw: 30 }],
        [92, { nod: -28, tilt: -20, sq: 0.92, shut: 1, wing: 0.9, yaw: -30, jaw: 0.6 }],
        [126, { nod: -20, sq: 0.8, wing: 0.2, shut: 0.9 }],
        [140, { nod: 20, sq: 1.12, y: 0.08, wing: 1 }],
        [176, { nod: 6, sq: 1, wing: 0.6, jaw: 0.6, shut: 0.4 }],
        [230, {}],
      ],
    },
  ],
};
export default habits;
