import { EASE, mix } from '../render/poses';
import { bend, twist } from '../render/body';
import { span } from '../render/units';
import type { Habit } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures } from './gestures';

/** A proud cat meets a proud cat. Neither has seen the other. */
const G = gestures(EASE);
const lick = mix(EASE, { hips: [0, 0, 32], chest: [-6, 0, 14], head: [-14, 8, 0], armN: [58, 14], foreN: [112], handN: [-20] });
const caught = mix(lick, { head: [6, 0, -10] });
const nose = mix(G.peer, { hips: [-16, 0, 20], chest: [-10, 0, 4], head: [14, 0, -4] });

const part = (late: number): Omit<Habit, 'name' | 'time'> & { way: [number, number][] } => ({
  way: [
    [190 + late, 0],
    [270 + late, 0.98],
    [400, 0.98],
    [500, 0],
  ],
  mood: [
    [0, 'calm'],
    [96, 'awe'],
    [170, 'keen'],
    [328, 'dread'],
    [366, 'proud'],
  ],
  sounds: [
    [34 + late * 2, 'lick'],
    [54 + late * 2, 'lick'],
    ...(late ? [] : ([[300, 'static']] as const)),
    [330, 'mew'],
    [470 + late * 2, 'lick'],
  ],
  keys: [
    [0, EASE],
    [28, lick],
    [84, lick],
    // both have noticed that the other one does the same
    [96, caught],
    [120, caught],
    [146 + late, mix(EASE, { head: [2, 26, -8] })],
    [170 + late, mix(EASE, { head: [2, -26, -8] })],
    [190 + late, G.peer],
    [274 + late, G.peer],
    [300, nose],
    [326, nose],
    [332, G.jolt],
    [350, G.jolt],
    [374, G.aloof],
    [430, G.aloof],
    [464, lick],
    [510, lick],
    [560, EASE],
  ],
  move(t, out) {
    bend(out, 3, -5 * (span(t, [28, 36, 78, 86]) + span(t, [464, 470, 500, 510])) * Math.max(0, Math.sin(t * 0.314)));
    twist(out, 3, 10 * span(t, [334, 338, 344, 354]) * Math.sin(t));
  },
  gaze: (t) => span(t, [90, 100, 334, 350]) * 0.8,
  touch: [
    { limb: 'armN', to: 'eyes', at: (t) => [0.27, -0.09 + 0.05 * Math.sin(t * 0.314), 0.05], when: [10, 28, 120, 138] },
    { limb: 'armN', to: 'eyes', at: (t) => [0.27, -0.09 + 0.05 * Math.sin(t * 0.314), 0.05], when: [446, 464, 508, 534] },
  ],
  show(k, { t, mouth: m, d, mate }) {
    if (late || !mate) return;
    const at = { x: (m.x + mate.mouth.x) / 2, y: (m.y + mate.mouth.y) / 2 + 0.05, z: 0.15 };
    if (t > 292 && t < 326 && t % 5 === 0) k.fx.fleck(at, 2, '#7dffe0', 0.7);
    if (t === 328) {
      k.fx.fleck(at, 24, '#c9fff2', 3.4);
      k.bolt = Math.max(k.bolt, 0.4);
    }
    if (t === 332) k.fx.dust(m.x - d * 0.6, 3, 0.5);
  },
});
export default { grown: duet('Дві горді', 560, part(0), part(8)) } satisfies Partial<Scenes>;
