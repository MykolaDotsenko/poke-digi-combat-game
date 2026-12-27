import { EASE, mix } from '../render/poses';
import { bend, type Shape } from '../render/body';
import { span } from '../render/units';
import { gestures } from './gestures';

/** What the beekeeper does in company: he shares, he listens to the hive, and he falls asleep in the middle of it. */
export const B = gestures(EASE);
/** Standing up, and gone. */
export const doze = mix(
  EASE,
  { hips: [-16, 0, 24], spine: [-18], chest: [-16, 0, 8], head: [-32, 0, -4], armN: [14, 8], foreN: [16], armF: [20, 8], foreF: [14] },
  { squint: 1 },
);
/** The hive hangs on his belt, and he asks whether everybody is at home. */
export const hive = mix(B.peer, { hips: [-22, 0, 30], chest: [-12, 0, 24], head: [-14, 18, -6], armN: [8, 16], foreN: [76], handN: [16] });
/** A paw full of honey under the nose. */
export const sip = mix(B.lift, { head: [20, 0, -10], jaw: [-12], armN: [76, 4], foreN: [124], handN: [22] }, { squint: 0.9 });
/** A finger at the mouth: they are asleep in there. */
export const quiet = mix(EASE, {
  hips: [-6, 0, 22],
  chest: [-4, 0, 14],
  head: [4, 0, -8],
  armN: [78, 2],
  foreN: [128],
  armF: [40, 26],
  foreF: [60],
});
/** Good morning. */
export const stretch = mix(
  EASE,
  {
    hips: [6, 0, 24],
    spine: [10],
    chest: [14, 0, 10],
    head: [40, 0, -8],
    jaw: [-44],
    armN: [140, 46],
    foreN: [80],
    armF: [150, 42],
    foreF: [72],
  },
  { squint: 1 },
);
/** The breath of somebody who sleeps, from one tick to another. */
export const snores = (a: number, b: number) => (t: number, out: Shape) => {
  const w = span(t, [a, a + 20, b - 6, b]);
  bend(out, 1, 3 * w * Math.sin(t * 0.08));
  bend(out, 2, 2 * w * Math.sin(t * 0.08 - 0.6));
};
/** Knuckles on the wood of the hive. */
export const knocks = (a: number, b: number) => (t: number, out: Shape) =>
  bend(out, 5, 14 * span(t, [a, a + 4, b - 4, b]) * Math.sin(t * 0.8));
/** The young one, sitting on what it sits on best. */
export const seat = { pitch: 42, br: 48, bl: 48, wide: 12, fr: 34, fl: 34 } as const;
