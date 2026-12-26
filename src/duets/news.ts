import { EASE, mix, type Pose } from '../render/poses';
import { bend, twist, type Shape } from '../render/body';
import { span } from '../render/units';
import { gestures } from './gestures';

/** What the squirrel does in company: she tells. */
export const Q = gestures(EASE);
/** One paw at the mouth: this is only for you. */
export const hush = mix(Q.peer, {
  hips: [-16, 0, 24],
  chest: [-12, 0, 8],
  head: [16, 0, 4],
  jaw: [-10],
  armN: [84, -14],
  foreN: [126],
  armF: [30, 10],
  foreF: [96],
});
/** Everything at once, and both paws are needed for it. */
export const tale = mix(EASE, {
  hips: [2, 0, 26],
  chest: [6, 0, 12],
  head: [16, 0, -14],
  jaw: [-12],
  armN: [74, 24],
  foreN: [60],
  handN: [20],
  armF: [80, 20],
  foreF: [54],
  handF: [20],
});
/** Up on her toes, one ear for each side of the world. */
export const alert = mix(EASE, {
  hips: [6, 0, 28],
  chest: [10, 0, 12],
  head: [16, 0, -16],
  armN: [24, 6],
  foreN: [130],
  handN: [-40],
  armF: [30, 6],
  foreF: [126],
  handF: [-40],
  legN: [-4, 8],
  shinN: [-8],
  footN: [-22],
  legF: [12, 6],
  shinF: [-14],
  footF: [-20],
});
/** A letter, held under the nose and read with it. */
export const read = mix(EASE, {
  chest: [-8, 0, 10],
  head: [-14, 0, -6],
  armN: [58, -4],
  foreN: [96],
  handN: [20],
  armF: [62, -4],
  foreF: [92],
  handF: [20],
});
/** Rest poses told as `[from, to, pose]`; between them the body travels, and it begins and ends at ease. */
export const line = (time: number, rest: Pose, ...held: readonly (readonly [from: number, to: number, pose: Pose])[]): [number, Pose][] => [
  [0, rest],
  ...held.flatMap(([a, b, p]): [number, Pose][] => [
    [a, p],
    [b, p],
  ]),
  [time, rest],
];
/** Looks at somebody from one tick to another. */
export const looks =
  (...spans: readonly (readonly [number, number])[]) =>
  (t: number) =>
    0.85 * Math.max(0, ...spans.map(([a, b]) => span(t, [a, a + 16, b - 16, b])));
/** Her head while she talks: it never stops for a full stop. */
export const talks =
  (...spans: readonly (readonly [number, number])[]) =>
  (t: number, out: Shape) => {
    for (const [a, b] of spans) {
      const w = span(t, [a, a + 6, b - 6, b]);
      bend(out, 3, 3.4 * w * Math.sin(t * 0.9), 3 * w * Math.sin(t * 0.37));
      bend(out, 6, 12 * w * Math.sin(t * 0.45));
      bend(out, 9, 12 * w * Math.sin(t * 0.45 + 1.7));
    }
  };
/** Left, right, left: is anybody listening? */
export const glances = (a: number, b: number) => (t: number, out: Shape) => {
  const w = span(t, [a, a + 5, b - 8, b]);
  twist(out, 3, w * [38, -34, 26, -42][Math.floor((t - a) / 16) & 3]);
};
