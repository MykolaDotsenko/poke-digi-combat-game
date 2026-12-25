import { EASE, mix } from '../render/poses';
import { bend, twist } from '../render/body';
import { span } from '../render/units';
import type { Habit } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures } from './gestures';

/** Two furnaces need no words, only a fire to look into. */
const G = gestures(EASE);
const hold = mix(G.give, { head: [-22, 0, -2], chest: [-8, 0, 8] });
const blow = mix(hold, { chest: [-12, 0, 8], head: [-18, 0, -2], jaw: [-16] });
const laugh = mix(G.laugh, { armN: [40, 16], foreN: [60], armF: [40, 14], foreF: [60] });

const part = (second: boolean): Omit<Habit, 'name' | 'time'> & { way: [number, number][] } => {
  const puff = second ? 230 : 160,
    size = (t: number) => span(t, [150, 330, 500, 560]);
  return {
    way: [
      [second ? 34 : 20, 0],
      [120, 0.84],
      [600, 0.84],
      [690, 0],
    ],
    mood: [
      [0, 'calm'],
      [puff + 40, 'glad'],
      [320, 'awe'],
      [400, 'glad'],
      [500, 'proud'],
    ],
    sounds: [
      [puff, 'warm'],
      [second ? 420 : 330, 'warm'],
      [second ? 470 : 446, 'coo'],
      [556, second ? 'grumble' : 'steam'],
    ],
    keys: [
      [0, EASE],
      [116, EASE],
      [146, hold],
      [puff - 6, hold],
      [puff + 8, blow],
      [puff + 40, blow],
      [puff + 60, hold],
      [430, hold],
      [456, laugh],
      [486, laugh],
      [520, hold],
      [548, hold],
      [576, G.bow],
      [600, G.nod],
      [630, EASE],
      [720, EASE],
    ],
    move(t, out) {
      twist(out, 2, 2 * Math.sin(t * 0.05 + (second ? 1.5 : 0)));
      bend(out, 2, 3 * span(t, [452, 460, 480, 492]) * Math.sin(t * 0.8 + (second ? 1 : 0)));
    },
    touch: (['armN', 'armF'] as const).map((limb) => ({
      limb,
      to: 'chest' as const,
      at: (t: number) => [0.66, 0 + 0.012 * Math.sin(t * 0.2), limb === 'armN' ? 0.17 : -0.17] as const,
      when: [126, 148, 544, 566] as const,
    })),
    show(k, { t, mouth: m, mate, d, core }) {
      if (!mate) return;
      const at = { x: (core.x + mate.core.x) / 2, y: (core.y + mate.core.y) / 2 + 0.14, z: 0.12 };
      if (t > puff + 6 && t < puff + 40 && t % 4 === 0)
        k.fx.wisp({ x: m.x + d * 0.1, y: m.y - 0.05, z: 0.2 }, 1, '#ffb066', d * 1.2, -0.3, 0.06);
      if (second) return;
      // the fire between four palms
      const s = size(t);
      if (s > 0.02 && t % 2 === 0) {
        k.fx.fleck(
          { ...at, y: at.y - 0.02 },
          1 + Math.round(s * 2),
          t % 4 ? '#ff8a3c' : '#ffd27a',
          0.25 + 0.35 * s,
          -1.6,
          0.03 + 0.045 * s,
        );
        if (t % 8 === 0) k.fx.wisp({ x: at.x, y: at.y + 0.25 * s, z: 0.1 }, 1, '#ffcf9e', 0, 0.9, 0.06 + 0.06 * s);
      }
      if (t === 552) {
        k.fx.fleck(at, 26, '#ffb35c', 2.2, -1.4, 0.03);
        k.fx.wisp({ x: at.x, y: at.y + 0.2, z: 0.1 }, 6, '#ffd9b0', 0, 1.2, 0.14);
      }
    },
  };
};
export default { grown: duet('Спільне вогнище', 720, part(false), part(true)) } satisfies Partial<Scenes>;
