import { mix, type Pose } from '../render/poses';
import { bend, type Shape } from '../render/body';
import { span } from '../render/units';

/** What two arms and a head can say without words, laid over the way a kin stands at ease. */
export const gestures = (e: Pose) => {
  const knees = { legN: [26, 10], shinN: [-52], legF: [44, 8], shinF: [-58] } as const;
  const low = {
    hips: [-34, 0, 34],
    spine: [-14],
    chest: [-14, 0, 14],
    legN: [62, 16],
    shinN: [-104],
    legF: [104, 12],
    shinF: [-96],
  } as const;
  return {
    ease: e,
    /** leans in to see better */
    peer: mix(e, {
      hips: [-10, 0, 26],
      spine: [-4],
      chest: [-8, 0, 8],
      head: [4, 0, -6],
      armN: [6, 12],
      foreN: [44],
      armF: [18, 10],
      foreF: [40],
    }),
    /** on tiptoe, paws before the chest */
    sneak: mix(e, {
      hips: [-20, 0, 26],
      spine: [-8],
      chest: [-8, 0, 8],
      head: [16, 0, -8],
      armN: [48, 6],
      foreN: [104],
      handN: [-50],
      armF: [54, 6],
      foreF: [100],
      handF: [-50],
      ...knees,
    }),
    /** one arm stretched out to the other */
    reach: mix(e, { hips: [-8, 0, 22], chest: [-6, 0, 20], head: [2, 0, -10], armN: [86, 6], foreN: [12], armF: [4, 12], foreF: [30] }),
    /** the near shoulder goes with the arm: a finger on somebody's chest */
    touch: mix(e, {
      hips: [-10, 0, 8],
      spine: [-3],
      chest: [-8, 0, -22],
      head: [2, 0, 4],
      armN: [92, -4],
      foreN: [6],
      handN: [8],
      armF: [-14, 14],
      foreF: [40],
    }),
    /** an open palm */
    offer: mix(e, { hips: [-3, 0, 24], chest: [-4, 0, 14], head: [-6, 0, -8], armN: [50, 6], foreN: [58], handN: [20] }),
    /** both palms */
    give: mix(e, { hips: [-5, 0, 28], chest: [-6, 0, 8], head: [-10, 0, -6], armN: [56, 6], foreN: [50], armF: [60, 6], foreF: [48] }),
    /** torn out of its thoughts */
    jolt: mix(
      e,
      {
        hips: [10, 0, 24],
        spine: [4],
        chest: [10, 0, 8],
        head: [10, 0, -8],
        jaw: [-14],
        armN: [44, 40],
        foreN: [70],
        armF: [36, 40],
        foreF: [70],
        legN: [6, 14],
        shinN: [-34],
        legF: [22, 10],
        shinF: [-46],
      },
      { squint: 0 },
    ),
    /** head turned away: nothing has happened */
    aloof: mix(e, { hips: [3, 0, 20], chest: [8, 0, 6], head: [14, 6, 52], armN: [-14, 30], foreN: [64], armF: [6, 10] }),
    /** paws over the ears */
    deaf: mix(
      e,
      {
        hips: [-14, 0, 26],
        spine: [-8],
        chest: [-12, 0, 8],
        head: [-18, 0, -6],
        armN: [116, 46],
        foreN: [138],
        armF: [116, 46],
        foreF: [138],
        ...knees,
      },
      { squint: 1 },
    ),
    /** cold: arms about itself */
    hug: mix(
      e,
      {
        hips: [-8, 0, 28],
        spine: [-6],
        chest: [-12, 0, 8],
        head: [-14, 0, -4],
        armN: [42, -4],
        foreN: [122],
        armF: [46, -4],
        foreF: [118],
        ...knees,
      },
      { squint: 0.5 },
    ),
    laugh: mix(
      e,
      {
        hips: [6, 0, 24],
        spine: [6],
        chest: [12, 0, 8],
        head: [20, 0, -4],
        jaw: [-22],
        armN: [24, 14],
        foreN: [96],
        armF: [30, 12],
        foreF: [90],
      },
      { squint: 1 },
    ),
    bow: mix(e, {
      hips: [-30, 0, 24],
      spine: [-14],
      chest: [-18, 0, 8],
      head: [-14, 0, -8],
      armN: [22, 16],
      foreN: [30],
      armF: [30, 14],
      foreF: [26],
      legN: [18, 6],
      shinN: [-18],
      legF: [44, 4],
      shinF: [-22],
    }),
    /** caught at something kind */
    shy: mix(
      e,
      { hips: [-3, 0, 34], chest: [-6, 4, 18], head: [-20, 8, 22], armN: [120, 62], foreN: [138], armF: [2, 8], foreF: [30] },
      { squint: 0.35 },
    ),
    nod: mix(e, { head: [-20, 0, -12], chest: [-4, 0, 12] }),
    lift: mix(e, { head: [16, 0, -10], chest: [8, 0, 12] }),
    /** on one knee: to the floor, and with the ear to it */
    kneel: mix(e, { ...low, head: [6, 0, -4], armN: [84, 12], foreN: [30], armF: [40, 10], foreF: [70] }),
    hark: mix(
      e,
      { ...low, chest: [-22, 16, 22], head: [-22, 34, 30], armN: [70, 20], foreN: [44], armF: [40, 10], foreF: [70] },
      { squint: 1 },
    ),
    heed: mix(e, { ...low, hips: [-26, 0, 32], head: [18, 0, 2], armN: [50, 14], foreN: [90], armF: [40, 10], foreF: [70] }),
    kneeDeaf: mix(e, { ...low, head: [-16, 0, -4], armN: [112, 46], foreN: [138], armF: [112, 46], foreF: [138] }, { squint: 1 }),
  };
};
export type Gestures = ReturnType<typeof gestures>;
/** Where the feet stand on one knee. */
export const KNEEL = [0.34, -0.3] as const;

/** Poses the young share. */
export const kid = {
  sit: { pitch: 18, sq: 0.92, br: 24, bl: 24, fr: -6, fl: -6 },
  peek: { bend: 6, nod: 8, x: 0.12, sq: 1.02 },
  lurk: { sq: 0.72, bend: -14, nod: 6, tail: 24, ear: -10, fr: 14, fl: 14, br: 10, bl: 10 },
  fly: { pitch: 10, bend: 10, fr: 70, fl: 62, br: -58, bl: -50, ear: -40, wing: 1, jaw: 0.4 },
  land: { sq: 0.76, bend: -8, fr: 20, fl: 20, br: 20, bl: 20, wide: 10, wing: 0.5, ear: 14 },
  giggle: { pitch: 14, nod: 14, jaw: 0.7, shut: 1, sq: 0.95, br: 18, bl: 18 },
  nap: { sq: 0.74, bend: -18, nod: -26, shut: 1, fr: 44, fl: 40, br: 36, bl: 36, wide: 12, tail: 20 },
} as const;

/** Shoulders that laugh, from one tick to another. */
export const laughs =
  (a: number, b: number, off = 0) =>
  (t: number, out: Shape) =>
    bend(out, 2, 3 * span(t, [a, a + 8, b - 2, b + 6]) * Math.sin(t * 0.8 + off));
