import { EASE, mix } from '../render/poses';
import { bend, type Shape } from '../render/body';
import { span } from '../render/units';
import type { Fuss } from '../render/habit';
import type { Desk } from '../render/desk';
import { gestures } from './gestures';

/** What the wolf does in company: he looks past everybody, and he is listening. */
export const W = gestures(EASE);
/** The nose goes first. */
export const nose = mix(W.peer, {
  hips: [-24, 0, 28],
  spine: [-10],
  chest: [-12, 0, 10],
  head: [28, 0, -8],
  armN: [24, 12],
  armF: [34, 12],
});
export const breath = mix(EASE, {
  hips: [-16, 0, 26],
  spine: [-12],
  chest: [-12, 0, 10],
  head: [12, 0, -6],
  armN: [8, 22],
  foreN: [44],
  armF: [18, 20],
  foreF: [42],
});
export const howl = mix(
  EASE,
  {
    hips: [4, 0, 26],
    spine: [8],
    chest: [15, 0, 10],
    head: [48, 0, -8],
    jaw: [-28],
    armN: [-22, 32],
    foreN: [36],
    armF: [-10, 32],
    foreF: [32],
  },
  { squint: 0.9 },
);
/** Both ears back, and not a step. */
export const wary = mix(W.jolt, {
  hips: [-4, 0, 26],
  chest: [2, 0, 10],
  head: [8, 0, -14],
  jaw: [-6],
  armN: [20, 26],
  foreN: [60],
  armF: [24, 24],
  foreF: [56],
});
/** The throat trembles a little from `a` to `b`. */
export const sing = (a: number, b: number) => (t: number, out: Shape) =>
  bend(out, 3, 2.2 * span(t, [a, a + 8, b - 10, b]) * Math.sin(t * 0.14));
/** Rings out of his mouth from `a` to `b`. */
export const rings = (k: Desk, { t, mouth: m, d, size }: Fuss, a: number, b: number) => {
  if (t > a && t < b && (t - a) % 14 === 0) k.fx.howl(m.x, m.y + 0.1, d, 1, 0.9 * size);
};
/** Those who are not here stand behind him for a while. */
export const they = (k: Desk, { t, x, d, size }: Fuss, a: number, b: number, n = 3) => {
  if (t < a || t > b) return;
  for (let i = 0; i < n; i++)
    k.fx.hound(`duet${d > 0 ? 'l' : 'r'}${i}`, {
      x: x - d * (0.85 + (i % 4) * 0.7) * size,
      z: -0.85 - (i % 3) * 0.45,
      facing: d,
      size: 0.8 * size,
      gone: 0.2 + 0.8 * (1 - span(t, [a, a + 26, b - 30, b])),
      hold: 2,
    });
};
