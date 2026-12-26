import { mix } from '../render/poses';
import { bend, type Shape } from '../render/body';
import { span } from '../render/units';
import { gestures } from './gestures';
import { poses } from '../cast/svaroh/poses';

/** What Svaroh does with his hands in company: always the same thing, in one way or another. */
export const S = gestures(poses.ease);
/** On one knee, the hammer over the shoulder, the tongs on the iron; and with the hammer low, for small work. */
export const hammer = mix(S.kneel, { armN: [128, 16], foreN: [84], armF: [58, 6], foreF: [30] }),
  tap = mix(S.kneel, { armN: [60, 8], foreN: [40], armF: [58, 6], foreF: [30] });
/** From `hammer`: down at each of these ticks, and up again. */
export const strikes = (at: readonly number[]) => (t: number, out: Shape) => {
  for (const a of at) bend(out, 4, -66 * span(t, [a - 5, a, a + 2, a + 17]));
};
/** From `tap`: lifted before each of these ticks. */
export const taps =
  (at: readonly number[], deep = 40) =>
  (t: number, out: Shape) => {
    for (const a of at) bend(out, 4, deep * span(t, [a - 20, a - 5, a - 4, a]));
  };
