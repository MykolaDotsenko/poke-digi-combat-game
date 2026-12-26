import { mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Habits } from '../../render/habit';
import { poses } from './poses';

/** Everything he does alone, he does as if somebody were watching from behind a tree. */
const ease = poses.ease,
  stand = poses.idle,
  rests = poses.rests;
const count = mix(stand, { hips: [-2, 0, 16], chest: [2, 0, 6], head: [16, 0, 4], armF: [88, 6], foreF: [18], handF: [10] });
const comb = mix(stand, { head: [2, 0, -10], armF: [30, 2], foreF: [112], handF: [14] });
const found = mix(comb, { head: [-14, 0, -4], armF: [40, 0], foreF: [92], handF: [40] });
const ask = mix(rests, { chest: [-6, 0, 16], head: [20, 14, -12], armF: [96, 8], foreF: [44], handF: [-10] });
const doze = mix(rests, { head: [-16, 0, -4], chest: [-20, 0, 8] }, { squint: 1 });
const wake = mix(rests, { head: [22, 0, -14], chest: [-2, 0, 14], armF: [60, 26], foreF: [70] });

const habits: Partial<Habits> = {
  grown: [
    {
      name: 'Рахує чужі отари',
      time: 330,
      mood: [
        [0, 'keen'],
        [130, 'calm'],
        [170, 'out'],
        [262, 'awe'],
        [290, 'glad'],
      ],
      sounds: [
        [44, 'hum'],
        [74, 'hum'],
        [104, 'hum'],
        [186, 'snooze'],
        [264, 'snort'],
      ],
      keys: [
        [0, ease],
        [32, count],
        [118, count],
        [160, rests],
        [186, doze],
        [254, doze],
        [266, wake],
        [292, wake],
        [330, ease],
      ],
      move(t, out) {
        // one, two, three… and each one a little slower
        for (const at of [44, 74, 104]) bend(out, 9, 26 * span(t, [at - 4, at, at + 6, at + 14]));
        const w = span(t, [184, 200, 246, 256]);
        bend(out, 3, -6 * w * (0.5 + 0.5 * Math.sin(t * 0.07)));
        bend(out, 0, 2 * w * Math.sin(t * 0.05), 2 * w * Math.sin(t * 0.04));
      },
    },
    {
      name: 'Чеше бороду',
      time: 300,
      mood: [
        [0, 'calm'],
        [150, 'keen'],
        [184, 'awe'],
        [214, 'glad'],
      ],
      sounds: [
        [36, 'scratch'],
        [70, 'scratch'],
        [104, 'scratch'],
        [152, 'pluck'],
        [214, 'chuckle'],
      ],
      keys: [
        [0, ease],
        [30, comb],
        [140, comb],
        [160, found],
        [232, found],
        [300, ease],
      ],
      move(t, out) {
        const w = span(t, [28, 38, 128, 142]);
        bend(out, 7, 8 * w * Math.sin(t * 0.185));
        bend(out, 8, -20 * w * Math.sin(t * 0.185));
        bend(out, 2, 2.4 * span(t, [212, 218, 236, 246]) * Math.sin(t * 0.8));
      },
      show(k, { t, x, d, size }) {
        // there was an acorn in it, and two leaves
        if (t === 154) k.fx.leaves(x + d * 0.5, 1.5 * size, 5, 1.6);
      },
    },
    {
      name: 'Загадує загадку',
      time: 320,
      mood: [
        [0, 'proud'],
        [120, 'keen'],
        [204, 'glad'],
      ],
      sounds: [
        [34, 'tock'],
        [46, 'tock'],
        [80, 'hum'],
        [112, 'hum'],
        [206, 'chuckle'],
        [232, 'chuckle'],
      ],
      keys: [
        [0, ease],
        [28, rests],
        [58, rests],
        [84, ask],
        [150, ask],
        [180, rests],
        [270, rests],
        [320, ease],
      ],
      move(t, out) {
        bend(out, 4, -6 * (span(t, [30, 33, 35, 38]) + span(t, [42, 45, 47, 50])));
        bend(out, 9, 12 * span(t, [84, 92, 140, 150]) * Math.sin(t * 0.22));
        const ha = span(t, [204, 210, 250, 262]);
        bend(out, 2, 4 * ha * Math.abs(Math.sin(t * 0.26)));
        twist(out, 2, 2 * ha * Math.sin(t * 0.13));
      },
      gaze: (t) => span(t, [76, 92, 260, 280]),
      show(k, { t, x, d }) {
        if (t === 34 || t === 46) k.fx.shock(x + d * 0.4, 0.05, '#b6ee5c', 0.7, 0.35, true);
        if (t > 120 && t < 170 && t % 9 === 0) k.fx.leaves(x + d * 0.8, 2, 1, 1);
      },
    },
  ],
  cub: [
    {
      name: 'Питає в гриба',
      time: 250,
      mood: [
        [0, 'keen'],
        [90, 'calm'],
        [150, 'awe'],
        [184, 'glad'],
      ],
      sounds: [
        [30, 'peep'],
        [96, 'creak'],
        [152, 'peep'],
        [186, 'giggle'],
      ],
      frames: [
        [0, {}],
        [24, { nod: 26, look: 0, sq: 1.04, jaw: 0.5 }],
        [44, { nod: 24, sq: 1, jaw: 0 }],
        [60, { nod: 10, tilt: 26, shut: 0.6 }],
        [136, { nod: 10, tilt: 26, shut: 0.6 }],
        [152, { nod: 18, tilt: 0, sq: 1.1, wide: 4, jaw: 0.5, wing: 0.8 }],
        [188, { nod: 8, sq: 0.92, jaw: 0.8, wing: 0.7, shut: 0.7 }],
        [214, { nod: 8, sq: 0.94, jaw: 0.6, wing: 0.6, shut: 0.7 }],
        [250, {}],
      ],
      move: (t) => ({ roll: 6 * span(t, [184, 190, 212, 222]) * Math.sin(t * 0.5) }),
    },
    {
      name: 'Ховається під шапкою',
      time: 230,
      mood: [
        [0, 'dread'],
        [120, 'keen'],
        [172, 'glad'],
      ],
      sounds: [
        [14, 'tock'],
        [126, 'creak'],
        [176, 'giggle'],
      ],
      frames: [
        [0, {}],
        [14, { sq: 0.66, nod: -26, wing: 0, shut: 1, wide: 8 }],
        [112, { sq: 0.66, nod: -26, wing: 0, shut: 1, wide: 8 }],
        [128, { sq: 0.74, nod: -10, look: 30 }],
        [148, { sq: 0.74, nod: -10, look: -30 }],
        [172, { y: 0.24, sq: 1.12, nod: 16, wing: 1, jaw: 0.9 }],
        [186, { sq: 0.84, wing: 0.6, jaw: 0.6 }],
        [230, {}],
      ],
      show(k, { t, x }) {
        if (t === 172) k.fx.leaves(x, 0.8, 6, 2);
      },
    },
  ],
};
export default habits;
