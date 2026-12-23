import { kin } from '../cast';
import { CAST, type CharId, type Kin } from '../sim/types';

/** Degrees: [swing in the fight plane, outward / towards camera, twist]. Positive swing = forward for limbs, backward lean for the torso. */
export type Rot = readonly [number, number?, number?];
/** N = limb nearer the camera, F = farther one. Feet stay flat on their own unless given. */
export type Joint = 'hips' | 'spine' | 'chest' | 'head' | 'jaw'
  | 'armN' | 'foreN' | 'handN' | 'armF' | 'foreF' | 'handF'
  | 'legN' | 'shinN' | 'footN' | 'legF' | 'shinF' | 'footF';
export interface Pose { j: Partial<Record<Joint, Rot>>; /** no ground snapping */ free?: boolean; /** limb held off the ground on purpose */ up?: 'N' | 'F'; /** body shift along the fight line, metres */ push?: number; lift?: number; squint?: number }

const P = (j: Pose['j'], o: Omit<Pose, 'j'> = {}): Pose => ({ j, ...o });
const mix = (base: Pose, j: Pose['j'], o: Omit<Pose, 'j'> = {}): Pose => ({ ...base, ...o, j: { ...base.j, ...j } });

function set(heavy: boolean) {
  const idle = heavy
    ? P({ hips: [-6, 0, 12], spine: [-6], chest: [-4, 0, 14], head: [12, 0, -8], armN: [32, 26], foreN: [72], armF: [48, 20], foreF: [70], legN: [-20, 14], shinN: [-24], legF: [38, 8], shinF: [-40] })
    : P({ hips: [-8, 0, 14], spine: [-6], chest: [-5, 0, 18], head: [16, 0, -12], armN: [38, 16], foreN: [98], armF: [62, 10], foreF: [82], legN: [-28, 12], shinN: [-34], legF: [44, 6], shinF: [-52] });
  const windup = mix(idle, { hips: [2, 0, 34], chest: [4, 0, 34], head: [8, 0, -36], armN: [-38, 24], foreN: [105] });
  const crouch = mix(idle, { hips: [-22, 0, 14], spine: [-12], head: [32, 0, -10], legN: [16, 22], shinN: [-112], legF: [92, 14], shinF: [-112] });
  const air = mix(idle, { hips: [-10], legN: [22, 8], shinN: [-88], legF: [66], shinF: [-98], footN: [-30], footF: [-20], armN: [10, 40], foreN: [60], armF: [70, 30], foreF: [40] }, { free: true });
  const hurt = mix(idle, { hips: [10], spine: [16], chest: [18, 0, -14], head: [30, 0, 10], jaw: [-26], armN: [-14, 36], foreN: [42], armF: [30, 34], foreF: [30], legN: [-34, 10], shinN: [-16], legF: [26], shinF: [-14] }, { squint: 1 });
  const all: Record<string, Pose> = {
    idle, crouch, air, windup, hurt,
    /** The two ends of the living stance; motion.ts moves between them. A: weight on the back leg. B: weight on the front one. */
    ...(heavy ? {
      // Loose and low: open palms, one high and one by the belly, trading places like water.
      standA: P({ hips: [4, 4, 22], spine: [-4, -3], chest: [-2, 4, 26], head: [4, -4, -20], armF: [78, 20], foreF: [62], handF: [26], armN: [22, 34], foreN: [84], handN: [18], legN: [14, 24], shinN: [-74], legF: [46, 16], shinF: [-50] }),
      standB: P({ hips: [-8, -4, 8], spine: [-6, 3], chest: [-6, -4, 2], head: [22, 4, -4], armF: [44, 30], foreF: [74], handF: [30], armN: [60, 26], foreN: [104], handN: [24], legN: [-22, 24], shinN: [-48], legF: [64, 16], shinF: [-78] }),
    } : {
      // Bladed: the lead claw low and alive, the rear one by the chin, back heel off the ground.
      standA: P({ hips: [4, 0, 34], spine: [-4], chest: [-6, 0, 24], head: [6, 0, -38], armF: [66, 10], foreF: [82], handF: [-12], armN: [40, 6], foreN: [168], handN: [-16], legN: [-10, 14], shinN: [-56], legF: [46, 8], shinF: [-40] }),
      standB: P({ hips: [-7, 0, 28], spine: [-7], chest: [-8, 0, 16], head: [20, 0, -30], armF: [76, 6], foreF: [66], handF: [-6], armN: [46, 4], foreN: [164], handN: [-16], legN: [-32, 12], shinN: [-40], legF: [54, 8], shinF: [-60] }),
    }),
    /** Getting about: up, folded, reaching for the floor, caught by the legs; low waiting; the dash and the way back. */
    ...(heavy ? {
      soar: P({ hips: [-14, 0, 10], spine: [8], chest: [12, 0, 6], head: [10, 0, -6], armN: [128, 34], foreN: [46], armF: [146, 30], foreF: [34], legN: [-34, 14], shinN: [-34], legF: [18, 12], shinF: [-52], footN: [-40], footF: [-34], jaw: [-16] }, { free: true }),
      hang: P({ hips: [-8, 0, 12], spine: [-12], chest: [-10, 0, 6], head: [22, 0, -6], armN: [34, 74], foreN: [52], armF: [64, 66], foreF: [48], legN: [96, 12], shinN: [-116], legF: [112, 14], shinF: [-112], footN: [-14], footF: [-10], jaw: [-22] }, { free: true }),
      reach: P({ hips: [-10, 0, 14], spine: [-8], chest: [-8, 0, 8], head: [22, 0, -8], armN: [6, 62], foreN: [44], armF: [52, 56], foreF: [40], legN: [-6, 26], shinN: [-34], legF: [46, 18], shinF: [-44], footN: [-8], footF: [-4], jaw: [-10] }, { free: true }),
      settle: P({ hips: [-34, 0, 18], spine: [-16], chest: [-12, 0, 12], head: [44, 0, -12], armN: [40, 34], foreN: [22], armF: [64, 40], foreF: [34], legN: [18, 34], shinN: [-108], legF: [96, 26], shinF: [-104], jaw: [-12] }),
      coilA: P({ hips: [-20, 0, 18], spine: [-12, 3], chest: [-10, 0, 14], head: [32, 0, -14], armN: [42, 42], foreN: [40], handN: [20], armF: [60, 26], foreF: [70], handF: [26], legN: [16, 34], shinN: [-106], legF: [88, 26], shinF: [-104] }),
      coilB: P({ hips: [-24, 0, 12], spine: [-14, -3], chest: [-12, 0, 6], head: [38, 0, -8], armN: [50, 38], foreN: [54], handN: [26], armF: [48, 32], foreF: [84], handF: [30], legN: [8, 34], shinN: [-98], legF: [96, 26], shinF: [-112] }),
      coilG: P({ armN: [104, -16], foreN: [92], armF: [116, -12], foreF: [80] }),
      drive: P({ hips: [-34, 0, 26], spine: [-10], chest: [-8, 0, 22], head: [38, 0, -22], armN: [-34, 34], foreN: [70], armF: [78, 6], foreF: [92], legN: [-44, 12], shinN: [-24], legF: [72, 10], shinF: [-62], jaw: [-14] }),
      sit: P({ hips: [18, 0, 10], spine: [-24], chest: [-20], head: [-4], armN: [54, 26], foreN: [60], armF: [66, 22], foreF: [56], legN: [66, 20], shinN: [-112], legF: [92, 16], shinF: [-108] }, { free: true, lift: -.3 }),
      ball: P({ hips: [0], spine: [-38], chest: [-34], head: [-24], armN: [64, 14], foreN: [96], armF: [76, 12], foreF: [90], legN: [112, 16], shinN: [-128], legF: [120, 12], shinF: [-130], footN: [-10], footF: [-10] }, { free: true, lift: -.2, squint: .6 }),
    } : {
      soar: P({ hips: [-10, 0, 12], spine: [6], chest: [10, 0, 8], head: [12, 0, -8], armN: [142, 14], foreN: [22], armF: [158, 12], foreF: [14], legN: [-40, 6], shinN: [-22], legF: [6, 6], shinF: [-34], footN: [-50], footF: [-44] }, { free: true }),
      hang: P({ hips: [-14, 0, 14], spine: [-14], chest: [-10, 0, 10], head: [34, 0, -10], armN: [30, 48], foreN: [54], armF: [74, 40], foreF: [40], legN: [58, 14], shinN: [-122], legF: [86, 10], shinF: [-124], footN: [-26], footF: [-22] }, { free: true }),
      tuck: P({ hips: [0, 0, 8], spine: [-34], chest: [-30], head: [-16], armN: [62, 10], foreN: [84], armF: [74, 8], foreF: [78], legN: [112, 10], shinN: [-132], legF: [122, 8], shinF: [-134], footN: [-34], footF: [-34] }, { free: true }),
      reach: P({ hips: [-14, 0, 18], spine: [-10], chest: [-8, 0, 12], head: [32, 0, -14], armN: [-26, 52], foreN: [30], armF: [60, 40], foreF: [24], legN: [-10, 12], shinN: [-32], legF: [48, 8], shinF: [-34], footN: [-34], footF: [-26] }, { free: true }),
      settle: P({ hips: [-52, 0, 20], spine: [-20], chest: [-12, 0, 14], head: [58, 0, -14], armN: [-6, 46], foreN: [34], armF: [76, 10], foreF: [16], handF: [30], legN: [12, 18], shinN: [-122], legF: [114, 10], shinF: [-112] }),
      coilA: P({ hips: [-34, 0, 26], spine: [-16], chest: [-10, 0, 18], head: [48, 0, -24], armN: [46, 14], foreN: [116], handN: [-14], armF: [62, 12], foreF: [40], handF: [16], legN: [6, 20], shinN: [-112], legF: [104, 10], shinF: [-114] }),
      coilB: P({ hips: [-40, 0, 20], spine: [-18], chest: [-10, 0, 12], head: [56, 0, -18], armN: [40, 18], foreN: [108], handN: [-8], armF: [72, 8], foreF: [30], handF: [22], legN: [0, 20], shinN: [-104], legF: [112, 10], shinF: [-120] }),
      coilG: P({ armN: [112, -12], foreN: [104], armF: [126, -8], foreF: [84] }),
      gather: P({ hips: [-48, 0, 16], spine: [-20], chest: [-14], head: [58, 0, -8], armN: [-30, 20], foreN: [60], armF: [30, 14], foreF: [70], legN: [22, 12], shinN: [-116], legF: [92, 8], shinF: [-120] }),
      bound: P({ hips: [-66, 0, 8], spine: [4], chest: [6], head: [54], armN: [146, 12], foreN: [16], handN: [-14], armF: [160, 10], foreF: [10], handF: [-14], legN: [-12, 8], shinN: [-20], legF: [8, 6], shinF: [-40], footN: [-52], footF: [-46], jaw: [-14] }, { free: true, lift: .16 }),
      brake: P({ hips: [-30, 0, 30], spine: [-14], chest: [-8, 0, 24], head: [42, 0, -28], armN: [-10, 44], foreN: [44], armF: [72, 20], foreF: [40], legN: [-22, 16], shinN: [-66], legF: [92, 8], shinF: [-76] }),
      sit: P({ hips: [16, 0, 6], spine: [10], chest: [14], head: [10], armN: [132, 12], foreN: [22], armF: [146, 10], foreF: [18], legN: [40, 10], shinN: [-92], legF: [62, 8], shinF: [-96] }, { free: true, lift: -.22 }),
      over: P({ hips: [0], spine: [20], chest: [22], head: [30], armN: [168, 14], foreN: [6], handN: [40], armF: [172, 12], foreF: [6], handF: [40], legN: [-12, 8], shinN: [-46], legF: [22, 6], shinF: [-30], footN: [-46], footF: [-46] }, { free: true, lift: .3 }),
      whip: P({ hips: [0], spine: [-18], chest: [-16], head: [10], armN: [112, 14], foreN: [26], armF: [124, 12], foreF: [20], legN: [74, 10], shinN: [-52], legF: [88, 8], shinF: [-60], footN: [-20], footF: [-20] }, { free: true, lift: .16 }),
    }),
    /** Taking blows: where it landed and how hard. The chest and head also turn aside, see `reel` in motion.ts. */
    ouch0: P({ hips: [6, 0, 26], spine: [8], chest: [12, 0, 12], head: [14], jaw: [-16], armN: [22, 26], foreN: [92], armF: [50, 22], foreF: [70], legN: [-28, 16], shinN: [-40], legF: [42, 10], shinF: [-34] }, { squint: 1 }),
    crash0: P({ hips: [13, 0, 28], spine: [13], chest: [14, 0, 8], head: [6], jaw: [-34], armN: [-6, 56], foreN: [44], armF: [44, 56], foreF: [40], legN: [-40, 16], shinN: [-34], legF: [30, 10], shinF: [-8] }, { squint: 1 }),
    ouch1: P({ hips: [-14, 0, 22], spine: [-16], chest: [-14, 0, 10], head: [10, 0, -10], jaw: [-20], armN: [40, 4], foreN: [92], armF: [54, 2], foreF: [84], legN: [-14, 16], shinN: [-48], legF: [52, 10], shinF: [-46] }, { squint: 1 }),
    crash1: P({ hips: [-36, 0, 18], spine: [-28], chest: [-24, 0, 4], head: [2], jaw: [-36], armN: [62, -12], foreN: [98], armF: [74, -12], foreF: [94], legN: [2, 18], shinN: [-56], legF: [70, 10], shinF: [-48] }, { squint: 1, push: -.1 }),
    ouch2: P({ hips: [-12, 0, 28], spine: [-6, 6], chest: [2, 6, 22], head: [12, 0, -24], jaw: [-18], armN: [26, 46], foreN: [36], armF: [84, 24], foreF: [26], legN: [-26, 18], shinN: [-74], legF: [62, 6], shinF: [-104] }, { squint: 1 }),
    crash2: P({ hips: [-24, 0, 34], spine: [-10, 10], chest: [4, 8, 28], head: [16, 0, -28], jaw: [-28], armN: [-10, 62], foreN: [24], armF: [88, 10], foreF: [10], legN: [-14, 22], shinN: [-104], legF: [78, 4], shinF: [-124] }, { squint: 1 }),
    daze: P({ hips: [-4, 0, 18], spine: [-14], chest: [-12, 0, 6], head: [-20], jaw: [-18], armN: [16, 14], foreN: [18], armF: [26, 14], foreF: [14], legN: [-16, 20], shinN: [-44], legF: [48, 14], shinF: [-50] }, { squint: .7 }),
    /** In the air the limbs trail behind the body; on the floor they come down after it. */
    fling0: P({ spine: [18], chest: [18], head: [32], jaw: [-34], armN: [34, 50], foreN: [26], armF: [70, 44], foreF: [22], legN: [26, 14], shinN: [-24], legF: [48, 10], shinF: [-46], footN: [-30], footF: [-30] }, { free: true, squint: 1 }),
    fling1: P({ spine: [-28], chest: [-24], head: [-10], jaw: [-36], armN: [92, 24], foreN: [24], armF: [106, 20], foreF: [18], legN: [74, 12], shinN: [-20], legF: [88, 8], shinF: [-36], footN: [-34], footF: [-34] }, { free: true, squint: 1 }),
    fling2: P({ spine: [-8], chest: [6], head: [-14], jaw: [-28], armN: [-30, 60], foreN: [24], armF: [110, 50], foreF: [20], legN: [84, 12], shinN: [-14], legF: [60, 10], shinF: [-50], footN: [-20], footF: [-30] }, { free: true, squint: 1 }),
    drop: P({ spine: [-12], chest: [-10], head: [-22], jaw: [-26], armN: [100, 34], foreN: [26], armF: [124, 26], foreF: [20], legN: [46, 14], shinN: [-40], legF: [70, 10], shinF: [-62], footN: [-24], footF: [-24] }, { free: true, squint: 1 }),
    splat: P({ spine: [4], chest: [6], head: [14], jaw: [-34], armN: [30, 84], foreN: [14], armF: [104, 74], foreF: [16], legN: [4, 20], shinN: [-4], legF: [16, 14], shinF: [-22], footN: [-24], footF: [-24] }, { free: true, squint: 1 }),
    lie: P({ spine: [2], chest: [0], head: [6, 0, 24], jaw: [-12], armN: [24, 62], foreN: [22], armF: [140, 56], foreF: [24], legN: [4, 18], shinN: [-6], legF: [40, 10], shinF: [-76], footN: [-26], footF: [-8] }, { free: true, squint: 1 }),
    /** Back on the feet: she whips her legs and springs, he props himself on a fist and a knee. */
    ...(heavy ? {
      riseA: P({ hips: [0, 0, 26], spine: [-24], chest: [-18, 0, 20], head: [-14, 0, -16], jaw: [-12], armN: [-46, 34], foreN: [10], armF: [50, 24], foreF: [60], legN: [44, 20], shinN: [-46], legF: [78, 14], shinF: [-104] }, { free: true, squint: .6 }),
      riseB: P({ hips: [-40, 0, 24], spine: [-20], chest: [-12, 0, 20], head: [44, 0, -20], jaw: [-18], armN: [56, 20], foreN: [4], handN: [-20], armF: [44, 34], foreF: [72], legN: [16, 20], shinN: [-118], legF: [108, 14], shinF: [-104] }, { free: true, lift: -.3 }),
    } : {
      riseA: P({ spine: [-34], chest: [-26], head: [-26], armN: [150, 24], foreN: [96], armF: [160, 20], foreF: [92], legN: [128, 10], shinN: [-50], legF: [138, 8], shinF: [-56], footN: [-30], footF: [-30] }, { free: true, lift: .06 }),
      riseB: P({ spine: [14], chest: [18], head: [22], armN: [96, 34], foreN: [24], armF: [120, 28], foreF: [18], legN: [4, 14], shinN: [-84], legF: [30, 8], shinF: [-96], footN: [-26], footF: [-24] }, { free: true, lift: .16 }),
    }),
    walkA: mix(idle, { legN: [30, 8], shinN: [-34], legF: [-22, 6], shinF: [-30], hips: [-12, 0, 14] }),
    walkB: mix(idle, { legN: [-26, 8], shinN: [-34], legF: [36, 6], shinF: [-34], hips: [-12, 0, 14] }),
    guard: heavy
      // forearms crossed in front of the chin, plates outwards
      ? mix(idle, { hips: [-2, 0, 14], spine: [-6], chest: [-10, 0, 12], head: [2, 0, -10], armN: [58, -26], foreN: [96, 0, 0], armF: [72, -20], foreF: [84], legN: [-22, 20], shinN: [-46], legF: [50, 14], shinF: [-56] }, { squint: .5 })
      : mix(idle, { hips: [0, 0, 26], spine: [-8], chest: [-12, 0, 16], head: [4, 0, -24], armN: [56, -16], foreN: [118], armF: [70, -10], foreF: [98], legN: [-24, 12], shinN: [-46], legF: [48, 8], shinF: [-50] }, { squint: .5 }),
    crouchGuard: mix(crouch, { armN: [66, -14], foreN: [88], armF: [80, -12], foreF: [80], head: [14] }, { squint: .5 }),
    prejump: mix(crouch, { armN: [-50, 20], foreN: [30], armF: [-40, 20], foreF: [30] }),
    rise: mix(air, { legN: [-20, 8], shinN: [-40], legF: [40], shinF: [-80], armN: [120, 24], foreN: [30], armF: [140, 24], foreF: [20], head: [22] }),
    dash: mix(idle, { hips: [-38], spine: [-6], head: [44], armN: [-60, 20], foreN: [30], armF: [-48, 20], foreF: [30], legN: [-46], shinN: [-30], legF: [70], shinF: [-60] }),
    backdash: mix(idle, { hips: [14], head: [2], armN: [70, 10], foreN: [40], armF: [84, 10], foreF: [30], legN: [-40], shinN: [-60], legF: [54], shinF: [-10] }, { free: true, lift: .18 }),
    hurtLow: mix(hurt, { hips: [-26], spine: [-24], chest: [-14], head: [-8], armN: [48, 10], foreN: [60], armF: [58, 6], foreF: [60] }),
    hurtLeg: mix(hurt, { hips: [-4, 0, 24], spine: [2], chest: [6, 0, 20], head: [-6, 0, -10], armN: [40, 34], foreN: [40], armF: [66, 26], foreF: [30], legN: [22, 16], shinN: [-74], legF: [40, 8], shinF: [-34] }),
    launched: P({ hips: [82], spine: [16], chest: [16], head: [26], jaw: [-28], armN: [150, 34], foreN: [20], armF: [130, 40], foreF: [24], legN: [44, 12], shinN: [-30], legF: [66, 6], shinF: [-52], footN: [-20], footF: [-20] }, { free: true, squint: 1 }),
    down: P({ hips: [90], spine: [2], chest: [0], head: [4], jaw: [-14], armN: [28, 60], foreN: [16], armF: [150, 50], foreF: [10], legN: [8, 16], shinN: [-6], legF: [36, 6], shinF: [-60], footN: [-20], footF: [-10] }, { free: true, squint: 1 }),
    getup: mix(crouch, { hips: [-44], head: [30], armN: [70, 20], foreN: [10], armF: [60, 20], foreF: [16] }),
    surge: P({ hips: [6], spine: [10], chest: [12], head: [24], jaw: [-34], armN: [-34, 52], foreN: [58], armF: [-30, 52], foreF: [58], legN: [-24, 24], shinN: [-26], legF: [36, 18], shinF: [-36] }, { squint: .2 }),
    win: P({ hips: [2, 0, 26], spine: [2], chest: [6, 0, 18], head: [10, 0, 14], jaw: [-20], armN: [168, 20], foreN: [6], armF: [24, 42], foreF: [100], legN: [-8, 12], shinN: [-4], legF: [12, 10], shinF: [-8] }),
    // strikes: windup pose + contact pose
    light: mix(idle, { hips: [-12, 0, -4], chest: [-10, 0, -22], head: [18, 0, 14], armF: [92, -4], foreF: [2], armN: [30, 20], foreN: [112], legN: [-40, 10], shinN: [-16] }),
    light2: mix(idle, { hips: [-14, 0, -20], chest: [-10, 0, -44], head: [20, 0, 40], armN: [94, -14], foreN: [4], armF: [20, 26], foreF: [118], legN: [-48, 8], shinN: [-8], legF: [48], shinF: [-46] }),
    low: mix(crouch, { chest: [-14, 0, -24], armF: [62, -4], foreF: [4], armN: [30, 20], foreN: [100] }),
    airLight: mix(air, { hips: [-26], chest: [-10, 0, -30], armN: [70, 0], foreN: [6], jaw: [-20] }),
    throw: mix(idle, { hips: [16, 0, -20], chest: [14, 0, -30], head: [6], armN: [150, 0], foreN: [16], armF: [138, 0], foreF: [16], legN: [-44], shinN: [-6], jaw: [-24] }),
    grab: mix(idle, { hips: [-18], armN: [84, -6], foreN: [20], armF: [88, -6], foreF: [20], jaw: [-10] }),
  };
  if (heavy) Object.assign(all, {
    heavyW: mix(windup, { hips: [10, 0, 44], chest: [12, 0, 40], armN: [-84, 40], foreN: [70], jaw: [-10] }),
    heavy: mix(idle, { hips: [-20, 0, -34], spine: [-10], chest: [-14, 0, -52], head: [30, 0, 60], jaw: [-26], armN: [92, -10], foreN: [10], armF: [-20, 40], foreF: [80], legN: [-58, 10], shinN: [-6], legF: [62], shinF: [-62] }),
    /** the turn itself comes from motion.ts; these are the coil and the low, open body that carries the tail round */
    sweepW: mix(crouch, { hips: [-26, 0, 0], spine: [-16], chest: [-12, 0, -24], head: [30, 0, 26], jaw: [-12], armN: [64, -6], foreN: [76], armF: [-30, 44], foreF: [50], legN: [2, 20], shinN: [-92], legF: [92, 16], shinF: [-104] }),
    sweep: mix(crouch, { hips: [-30, 0, 0], spine: [-8], chest: [-4, 0, 26], head: [30, 0, 34], jaw: [-34], armN: [34, 74], foreN: [18], armF: [30, 74], foreF: [22], legN: [-18, 30], shinN: [-58], legF: [98, 18], shinF: [-98] }),
    liftW: mix(crouch, { hips: [-30, 0, 24], chest: [-14, 0, 30], armN: [-40, 20], foreN: [40] }),
    lift: mix(idle, { hips: [10, 0, -10], spine: [12], chest: [12, 0, -30], head: [30], jaw: [-34], armN: [158, 0], foreN: [16], armF: [-20, 30], foreF: [70], legN: [-22], shinN: [-6], legF: [16], shinF: [-14] }),
    airHeavyW: mix(air, { hips: [16], armN: [172, 14], foreN: [30], armF: [166, 14], foreF: [30] }),
    airHeavy: mix(air, { hips: [-46], spine: [-10], head: [40], jaw: [-28], armN: [66, -6], foreN: [10], armF: [74, -6], foreF: [10], legN: [-30], shinN: [-50], legF: [10], shinF: [-60] }),
    shotW: mix(idle, { hips: [15, 0, -8], spine: [10], chest: [16], head: [24], jaw: [-8], armN: [-58, 46], foreN: [64], armF: [-36, 52], foreF: [68], legN: [-34, 18], shinN: [-30], legF: [26, 14], shinF: [-58] }),
    shot: mix(idle, { hips: [-22], spine: [-10], chest: [-6], head: [38], jaw: [-60], armN: [-74, 42], foreN: [22], armF: [-60, 48], foreF: [26], legN: [-38, 16], shinN: [-8], legF: [74, 12], shinF: [-66] }),
    /** coiled on the back leg, claws dragging */
    rushW: mix(idle, { hips: [-32, 0, 16], spine: [-16], chest: [-12], head: [-4], armN: [-26, 34], foreN: [46], armF: [-8, 34], foreF: [52], legN: [8, 14], shinN: [-62], legF: [98, 8], shinF: [-92] }),
    /** trunk and arms of the charge; the legs run */
    rush: mix(idle, { spine: [-20], chest: [-14], head: [-18], armN: [-34, 32], foreN: [70], armF: [-24, 32], foreF: [78] }),
    toss: mix(idle, { hips: [8, 0, 6], spine: [12], chest: [18], head: [34], jaw: [-42], armN: [-46, 52], foreN: [34], armF: [-20, 52], foreF: [30], legN: [-42, 14], shinN: [-10], legF: [34, 8], shinF: [-58] }),
    skid: mix(idle, { hips: [12, 0, 10], spine: [-12], chest: [-10], head: [10], jaw: [-20], armN: [30, 54], foreN: [36], armF: [64, 40], foreF: [30], legN: [-22, 14], shinN: [-66], legF: [44, 8], shinF: [-26] }),
    /** the stomp: knee to the chest, weight thrown back on one leg */
    riseW: mix(idle, { hips: [16, 0, -8], spine: [8], chest: [12], head: [2], jaw: [-28], armN: [-18, 64], foreN: [66], armF: [44, 60], foreF: [58], legN: [126, 20], shinN: [-84], footN: [-6], legF: [-14, 8], shinF: [-10] }, { up: 'N' }),
    /** and down: everything lands on the front foot, fists clenched low */
    rise2: mix(idle, { hips: [-34, 0, -4], spine: [-16], chest: [-12], head: [46], jaw: [-50], armN: [-6, 46], foreN: [48], armF: [18, 50], foreF: [46], legN: [86, 16], shinN: [-62], legF: [-10, 16], shinF: [-34] }),
    /** a ball of plates and fire: it rolls through the air */
    diveW: mix(air, { hips: [0], spine: [-30], chest: [-34], head: [-34], jaw: [-6], armN: [44, 22], foreN: [126], armF: [44, 22], foreF: [126], legN: [128, 14], shinN: [-136], footN: [20], legF: [122, 14], shinF: [-136], footF: [20] }, { free: true }),
    dive: mix(air, { hips: [-34], spine: [-14], chest: [-10], head: [34], jaw: [-48], armN: [168, 10], foreN: [8], armF: [168, 10], foreF: [8], legN: [70, 14], shinN: [-96], legF: [50, 14], shinF: [-110] }, { free: true }),
    /** both fists high over a braced, arched body */
    finaleW: mix(idle, { hips: [10], spine: [14], chest: [16], head: [18], jaw: [-34], armN: [166, 22], foreN: [44], armF: [160, 22], foreF: [48], legN: [-34, 22], shinN: [-30], legF: [44, 16], shinF: [-52] }),
    /** both fists driven into the floor */
    pound: mix(crouch, { hips: [-50, 0, 6], spine: [-24], chest: [-16], head: [50], jaw: [-44], armN: [74, 10], foreN: [8], armF: [82, 10], foreF: [8], legN: [4, 24], shinN: [-74], legF: [106, 18], shinF: [-96] }),
    /** drawing breath: the ribs open and the Core shows */
    inhale: mix(idle, { hips: [6], spine: [9], chest: [14], head: [10], jaw: [-20], armN: [-58, 34], foreN: [58], armF: [-40, 40], foreF: [64], legN: [-30, 20], shinN: [-34], legF: [46, 14], shinF: [-58] }),
    finale: mix(idle, { hips: [-28], spine: [-14], chest: [-10], head: [14], jaw: [-58], armN: [-58, 48], foreN: [36], armF: [-42, 48], foreF: [36], legN: [-58, 16], shinN: [-8], legF: [70, 12], shinF: [-72] }),
    /** two fists behind the head, the belly stretched like a bow */
    crownW: mix(idle, { hips: [16], spine: [14], chest: [16], head: [10], jaw: [-18], armN: [186, 10], foreN: [62], armF: [182, 10], foreF: [64], legN: [-28, 18], shinN: [-34], legF: [40, 12], shinF: [-44] }),
    crown: mix(idle, { hips: [-34], spine: [-20], chest: [-14], head: [42], jaw: [-46], armN: [82, 4], foreN: [6], armF: [84, 4], foreF: [6], legN: [-34, 18], shinN: [-32], legF: [78, 14], shinF: [-76] }),
    /** the shoulder goes in first, the head is tucked behind it */
    lunge: mix(idle, { hips: [-30, 0, 34], spine: [-12], chest: [-10, 0, 44], head: [30, 0, -46], jaw: [-24], armN: [-34, 26], foreN: [86], armF: [66, -26], foreF: [118], legN: [-56, 8], shinN: [-12], legF: [82, 8], shinF: [-74] }),
    /** elbow: the arm folds shut and the whole trunk turns behind its point */
    elbowW: mix(idle, { hips: [4, 0, 40], spine: [2], chest: [4, 0, 44], head: [6, 0, -56], jaw: [-10], armN: [-40, 34], foreN: [128], armF: [62, 18], foreF: [92], legN: [-10, 18], shinN: [-56], legF: [40, 14], shinF: [-54] }),
    elbow: mix(idle, { hips: [-24, 0, -30], spine: [-10], chest: [-8, 0, -46], head: [28, 0, 54], jaw: [-28], armN: [98, -16], foreN: [142], armF: [-26, 40], foreF: [96], legN: [-52, 10], shinN: [-14], legF: [74, 10], shinF: [-66] }),
    /** horns: the neck draws back like a hammer, then the brow falls */
    buttW: mix(idle, { hips: [16, 0, 8], spine: [14], chest: [18], head: [34], jaw: [-16], armN: [58, 34], foreN: [66], armF: [66, 30], foreF: [62], legN: [-30, 16], shinN: [-40], legF: [22, 12], shinF: [-54] }),
    butt: mix(idle, { hips: [-24, 0, -4], spine: [-14], chest: [-14], head: [-16], jaw: [-6], armN: [-48, 44], foreN: [54], armF: [-34, 46], foreF: [58], legN: [-38, 14], shinN: [-24], legF: [84, 10], shinF: [-76] }, { squint: .5 }),
    /** a heavy foot set down on somebody else's */
    stampW: mix(idle, { hips: [10, 0, 4], spine: [2], chest: [2], head: [4], armN: [14, 46], foreN: [80], armF: [52, 40], foreF: [74], legN: [96, 10], shinN: [-86], footN: [6], legF: [-8, 10], shinF: [-22] }, { up: 'N' }),
    stamp: mix(idle, { hips: [-26, 0, -10], spine: [-8], chest: [-4], head: [32], jaw: [-28], armN: [-34, 48], foreN: [62], armF: [40, 46], foreF: [66], legN: [70, 6], shinN: [-24], legF: [66, 14], shinF: [-92] }),
    /** upright whip of the tail; the turn comes from motion.ts */
    tailW: mix(idle, { hips: [-14, 0, 0], spine: [-10], chest: [-8, 0, -26], head: [20, 0, 26], jaw: [-12], armN: [58, 10], foreN: [96], armF: [-10, 44], foreF: [70], legN: [-8, 18], shinN: [-52], legF: [56, 14], shinF: [-70] }),
    tail: mix(idle, { hips: [-34, 0, 0], spine: [-6], chest: [0, 0, 22], head: [36, 0, 30], jaw: [-34], armN: [30, 68], foreN: [26], armF: [26, 68], foreF: [30], legN: [-10, 24], shinN: [-32], legF: [70, 16], shinF: [-60] }),
    /** the furnace in one palm */
    blastW: mix(idle, { hips: [2, 0, 46], spine: [-2], chest: [2, 0, 50], head: [8, 0, -62], jaw: [-20], armN: [-62, 30], foreN: [96], handN: [-50], armF: [76, 8], foreF: [30], legN: [0, 20], shinN: [-66], legF: [50, 16], shinF: [-66] }),
    blast: mix(idle, { hips: [-26, 0, -34], spine: [-10], chest: [-10, 0, -50], head: [32, 0, 60], jaw: [-54], armN: [96, -12], foreN: [4], handN: [70], armF: [-58, 40], foreF: [30], legN: [-60, 12], shinN: [-4], legF: [78, 12], shinF: [-72] }),
    /** a small sun held over the head */
    superW: mix(idle, { hips: [12], spine: [10], chest: [14], head: [34], jaw: [-34], armN: [164, 34], foreN: [22], armF: [158, 34], foreF: [24], legN: [-30, 24], shinN: [-32], legF: [42, 18], shinF: [-54] }),
    super: mix(idle, { hips: [-26], spine: [-12], chest: [-8], head: [38], jaw: [-52], armN: [96, 14], foreN: [6], handN: [40], armF: [98, 14], foreF: [6], handF: [40], legN: [-56, 14], shinN: [-6], legF: [76, 12], shinF: [-70] }),
    /** a falling mountain: both fists in front, the tail straight behind */
    cometW: mix(air, { hips: [12], spine: [12], chest: [16], head: [22], jaw: [-34], armN: [176, 24], foreN: [40], armF: [172, 24], foreF: [44], legN: [40, 14], shinN: [-104], legF: [62, 12], shinF: [-116] }, { free: true }),
    comet: mix(air, { hips: [-104], spine: [-8], chest: [-4], head: [48], jaw: [-52], armN: [152, 8], foreN: [6], armF: [156, 8], foreF: [6], legN: [-16, 12], shinN: [-34], footN: [-50], legF: [10, 10], shinF: [-60], footF: [-50] }, { free: true }),
    /** after the eruption: tall, arms wide, roaring */
    roar: mix(idle, { hips: [8], spine: [12], chest: [16], head: [30], jaw: [-50], armN: [-30, 66], foreN: [54], armF: [22, 66], foreF: [50], legN: [-30, 22], shinN: [-20], legF: [36, 18], shinF: [-34] }),
  }); else Object.assign(all, {
    heavyW: mix(windup, { hips: [6, 0, 20], legN: [48], shinN: [-116], armN: [10, 30] }, { up: 'N', push: -.1 }),
    // side kick
    heavy: mix(idle, { hips: [30, 0, -26], spine: [8], chest: [2, 0, -10], head: [-14, 0, 24], jaw: [-16], armN: [-20, 40], foreN: [60], armF: [70, 20], foreF: [90], legN: [70, 4], shinN: [-4], footN: [-20], legF: [-34], shinF: [-4] }),
    sweepW: mix(crouch, { hips: [-34, 0, 0], spine: [-14], chest: [-14], head: [44], armN: [40, 26], foreN: [44], armF: [70, 10], foreF: [16], legN: [66, 16], shinN: [-108], legF: [106, 10], shinF: [-122] }),
    /** one paw and both hands on the floor, the other leg long behind her: the turn brings it round */
    sweep: mix(crouch, { hips: [-58, 0, 0], spine: [-10], chest: [-8], head: [52], jaw: [-22], armN: [96, 22], foreN: [4], armF: [92, 14], foreF: [4], legN: [-18, 6], shinN: [-2], footN: [-30], legF: [130, 14], shinF: [-126] }),
    liftW: mix(crouch, { chest: [-10, 0, 30], armN: [-40, 20], foreN: [40] }),
    // rising backflip-style kick
    lift: mix(idle, { hips: [48, 0, -10], spine: [6], head: [-20], jaw: [-20], armN: [-40, 40], foreN: [20], armF: [-20, 40], foreF: [30], legN: [92, 2], shinN: [-2], footN: [-30], legF: [-48], shinF: [-4] }),
    airHeavyW: mix(air, { hips: [10], legN: [60], shinN: [-120] }),
    airHeavy: mix(air, { hips: [22, 0, -20], legN: [58, 0], shinN: [0], footN: [-24], legF: [40], shinF: [-120], armN: [-40, 40], foreN: [30], head: [-10], jaw: [-20] }),
    shotW: mix(windup, { armN: [-50, 20], foreN: [60], armF: [-30, 20], foreF: [60] }),
    shot: mix(idle, { hips: [-18, 0, -16], chest: [-10, 0, -20], head: [22, 0, 30], jaw: [-24], armN: [90, -12], foreN: [4], armF: [94, -12], foreF: [4], legN: [-52], shinN: [-8], legF: [56], shinF: [-54] }),
    rushW: mix(crouch, { hips: [-34], armN: [-60, 20], foreN: [20] }),
    rush: mix(air, { hips: [-62, 0, -10], spine: [-6], head: [62], jaw: [-24], armN: [150, -8], foreN: [4], armF: [-60, 20], foreF: [20], legN: [-20], shinN: [-14], legF: [40], shinF: [-90] }, { lift: .25 }),
    riseW: mix(crouch, { hips: [-26, 0, 30], armN: [-30, 20], foreN: [50] }),
    rise2: mix(air, { hips: [6, 0, -30], spine: [8], chest: [8, 0, -40], head: [26, 0, 40], jaw: [-30], armN: [176, 0], foreN: [2], armF: [-20, 30], foreF: [60], legN: [-16], shinN: [-20], legF: [70], shinF: [-110] }),
    diveW: mix(air, { hips: [0], spine: [-26], chest: [-26], head: [-24], armN: [60, 14], foreN: [104], armF: [60, 14], foreF: [104], legN: [126, 6], shinN: [-138], legF: [120, 6], shinF: [-138] }, { free: true }),
    /** the bolt: heel, hips and shoulders on one line */
    dive: mix(air, { hips: [40, 0, -14], spine: [4], chest: [2], head: [-30], jaw: [-34], armN: [-52, 34], foreN: [8], armF: [-74, 20], foreF: [12], legN: [10, 0], shinN: [-2], footN: [-46], legF: [78, 4], shinF: [-134] }, { free: true }),
    /** all fours, haunches up, claws in the stone: a cat about to become lightning */
    finaleW: mix(crouch, { hips: [-52, 0, 14], spine: [-16], chest: [-8, 0, 8], head: [58, 0, -10], jaw: [-22], armN: [62, 26], foreN: [22], armF: [84, 20], foreF: [16], legN: [44, 18], shinN: [-108], legF: [96, 10], shinF: [-116] }, { squint: .3 }),
    /** the heel goes up past her ear, then comes down like an axe */
    crownW: mix(idle, { hips: [24, 0, -10], spine: [6], chest: [2], head: [-12], jaw: [-14], armN: [-30, 46], foreN: [40], armF: [36, 50], foreF: [40], legN: [146, 4], shinN: [-10], footN: [-10], legF: [-26, 6], shinF: [-6] }, { up: 'N' }),
    crown: mix(idle, { hips: [-10, 0, -22], spine: [-8], chest: [-6, 0, -10], head: [26, 0, 16], jaw: [-28], armN: [-52, 40], foreN: [30], armF: [24, 46], foreF: [50], legN: [74, 2], shinN: [-2], footN: [-30], legF: [-14, 6], shinF: [-34] }, { up: 'N' }),
    /** on one hip along the floor, the long leg first */
    lunge: mix(crouch, { hips: [52, 0, -8], spine: [-14], chest: [-16], head: [-22], jaw: [-20], armN: [-66, 24], foreN: [10], armF: [54, 40], foreF: [40], legN: [44, 4], shinN: [-2], footN: [-14], legF: [92, 14], shinF: [-128] }, { free: true }),
    /** knee: both paws pull down what the knee comes up to meet */
    kneeW: mix(idle, { hips: [-14, 0, 16], spine: [-4], chest: [2, 0, 12], head: [14, 0, -10], armN: [112, 8], foreN: [24], armF: [118, 6], foreF: [22], legN: [-46, 6], shinN: [-46], footN: [-30], legF: [30, 8], shinF: [-44] }),
    knee: mix(idle, { hips: [12, 0, -22], spine: [-14], chest: [-16, 0, -12], head: [22, 0, 18], jaw: [-26], armN: [46, 22], foreN: [86], armF: [56, 16], foreF: [80], legN: [92, 0], shinN: [-122], footN: [-34], legF: [-22, 4], shinF: [-4], footF: [-22] }, { up: 'N' }),
    /** flick of the shin at the ankles, everything above it stays covered */
    flickW: mix(idle, { hips: [2, 0, 24], spine: [-6], chest: [-4, 0, 22], head: [14, 0, -26], legN: [-26, 8], shinN: [-84], footN: [-30], legF: [34, 10], shinF: [-62] }, { up: 'N' }),
    flick: mix(idle, { hips: [16, 0, -26], spine: [-10], chest: [-10, 0, -8], head: [6, 0, 26], jaw: [-14], armN: [-24, 36], foreN: [70], armF: [66, 14], foreF: [104], legN: [30, 2], shinN: [-2], footN: [-26], legF: [18, 10], shinF: [-60] }, { up: 'N' }),
    /** spinning heel: a tight coil that opens at the last quarter of the turn */
    hookW: mix(idle, { hips: [-4, 0, 0], spine: [-10], chest: [-8, 0, 0], head: [12], armN: [44, -6], foreN: [122], armF: [50, -4], foreF: [120], legN: [62, 2], shinN: [-118], footN: [-20], legF: [14, 4], shinF: [-34], footF: [-14] }, { up: 'N' }),
    hook: mix(idle, { hips: [34, 0, -16], spine: [4], chest: [-2, 0, -8], head: [-22, 0, 20], jaw: [-34], armN: [-48, 44], foreN: [22], armF: [40, 52], foreF: [40], legN: [72, 0], shinN: [-2], footN: [-30], legF: [-38, 6], shinF: [-6], footF: [-16] }, { up: 'N' }),
    /** both palms from the hip, claws open like a jaw */
    fangW: mix(idle, { hips: [10, 0, 34], spine: [2], chest: [4, 0, 40], head: [6, 0, -48], jaw: [-12], armN: [-34, 20], foreN: [112], handN: [-30], armF: [10, 6], foreF: [128], handF: [-30], legN: [4, 16], shinN: [-84], legF: [62, 12], shinF: [-88] }),
    fang: mix(idle, { hips: [-30, 0, -14], spine: [-8], chest: [-6, 0, -18], head: [40, 0, 24], jaw: [-46], armN: [98, -8], foreN: [2], handN: [62], armF: [84, -8], foreF: [2], handF: [-40], legN: [-64, 8], shinN: [-2], legF: [84, 10], shinF: [-72] }),
    /** three ways a claw can come: down across, back across, and straight from the hip */
    clawA: mix(idle, { hips: [-22, 0, -34], spine: [-10], chest: [-12, 0, -52], head: [34, 0, 62], jaw: [-24], armN: [92, -18], foreN: [4], armF: [-46, 34], foreF: [40], legN: [-52, 8], shinN: [-12], legF: [72, 8], shinF: [-66] }),
    clawB: mix(idle, { hips: [-18, 0, 40], spine: [-8], chest: [-10, 0, 52], head: [30, 0, -66], jaw: [-24], armN: [-54, 34], foreN: [36], armF: [96, -14], foreF: [4], legN: [-46, 10], shinN: [-18], legF: [70, 8], shinF: [-62] }),
    clawC: mix(crouch, { hips: [-38, 0, -30], spine: [-12], chest: [-8, 0, -46], head: [52, 0, 54], jaw: [-20], armN: [84, -10], foreN: [4], armF: [-60, 30], foreF: [30], legN: [-22, 14], shinN: [-52], legF: [100, 12], shinF: [-100] }),
    /** after the eruption of claws: up on the toes, everything thrown to the sky */
    superE: mix(idle, { hips: [12, 0, -34], spine: [12], chest: [14, 0, -44], head: [26, 0, 40], jaw: [-46], armN: [172, 4], foreN: [4], armF: [-40, 40], foreF: [30], legN: [-26, 8], shinN: [-6], legF: [24, 8], shinF: [-28] }),
    /** hanging in the air, one claw flung down at the ground */
    cometA: mix(air, { hips: [-22, 0, -22], spine: [-12], chest: [-12, 0, -40], head: [8, 0, 34], jaw: [-44], armN: [66, -6], foreN: [2], armF: [-70, 44], foreF: [20], legN: [-24, 12], shinN: [-60], footN: [-40], legF: [62, 10], shinF: [-104], footF: [-30] }),
    cometB: mix(air, { hips: [-18, 0, 30], spine: [-12], chest: [-12, 0, 42], head: [10, 0, -40], jaw: [-44], armN: [-74, 44], foreN: [20], armF: [70, -6], foreF: [2], legN: [56, 12], shinN: [-100], footN: [-30], legF: [-18, 10], shinF: [-64], footF: [-40] }),
    /** stretched flat behind one claw */
    cut: mix(air, { hips: [-74, 0, -12], spine: [-6], chest: [-4, 0, -26], head: [70, 0, 22], jaw: [-30], armN: [158, -4], foreN: [4], armF: [-46, 26], foreF: [16], legN: [-22, 6], shinN: [-10], footN: [-50], legF: [18], shinF: [-46], footF: [-50] }, { lift: .28 }),
    /** low stop after a cut, one arm still out */
    stop: mix(crouch, { hips: [-26, 0, 30], spine: [-10], chest: [-6, 0, 30], head: [36, 0, -20], jaw: [-14], armN: [-58, 40], foreN: [14], armF: [70, 34], foreF: [30], legN: [-34, 20], shinN: [-46], legF: [100, 12], shinF: [-104] }),
    /** hanging in the clouds, chest open to the bolt */
    sky: mix(air, { hips: [16, 0, 8], spine: [14], chest: [18], head: [34], jaw: [-44], armN: [138, 46], foreN: [22], armF: [128, 46], foreF: [26], legN: [-30, 14], shinN: [-52], footN: [-40], legF: [34, 10], shinF: [-84], footF: [-40] }),
    /** straight down, fangs and both claws first */
    fall: mix(air, { hips: [-142, 0, 0], spine: [-4], chest: [6], head: [40], jaw: [-46], armN: [160, 12], foreN: [12], armF: [150, 12], foreF: [18], legN: [-14, 8], shinN: [-14], footN: [-60], legF: [16, 6], shinF: [-52], footF: [-60] }, { lift: 1.15 }),
    /** one knee, one fist in the crater */
    land: mix(crouch, { hips: [-40, 0, 26], spine: [-20], chest: [-10, 0, 16], head: [22, 0, -14], jaw: [-10], armN: [58, 8], foreN: [6], armF: [-64, 40], foreF: [12], legN: [-6, 20], shinN: [-108], legF: [104, 12], shinF: [-104] }),
    finale: mix(idle, { hips: [4], spine: [8], chest: [10], head: [22], jaw: [-34], armN: [140, 34], foreN: [10], armF: [150, 34], foreF: [10], legN: [-30, 20], shinN: [-12], legF: [40, 14], shinF: [-34] }),
  });
  for (const [n, p] of Object.entries(all)) if (n.endsWith('W') && p.push === undefined) p.push = -.09;
  // Throws: what the thrower does (`g…`) and how a held body hangs (`held…`). Hands and feet are led to the hold in rig.ts.
  Object.assign(all, {
    gYank: mix(all.idle, { hips: [20], spine: [6], chest: [4], head: [-14], armN: [78, 14], foreN: [14], armF: [84, 14], foreF: [14], legN: [26, 8], shinN: [-46], legF: [-16, 8], shinF: [-34], jaw: [-14] }),
    gRoll: mix(all.idle, { hips: [94], spine: [-14], chest: [-16], head: [-30], armN: [96, 12], foreN: [10], armF: [96, 12], foreF: [10], legN: [84, 8], shinN: [-52], footN: [10], legF: [84, 8], shinF: [-52], footF: [10], jaw: [-20] }, { free: true }),
    gKick: mix(all.idle, { hips: [108], spine: [-18], chest: [-18], head: [-26], armN: [150, 30], foreN: [8], armF: [150, 30], foreF: [8], legN: [104, 6], shinN: [-4], footN: [-20], legF: [98, 6], shinF: [-6], footF: [-20], jaw: [-32] }, { free: true }),
    gScoop: mix(all.idle, { hips: [-22], spine: [-14], chest: [-10], head: [24], armN: [62, 10], foreN: [22], armF: [62, 10], foreF: [22], legN: [44, 14], shinN: [-66], legF: [-10, 14], shinF: [-48], jaw: [-10] }),
    gPress: mix(all.idle, { hips: [4], spine: [5], chest: [8], head: [16], armN: [160, 8], foreN: [8], armF: [168, 8], foreF: [8], legN: [20, 16], shinN: [-26], legF: [-14, 16], shinF: [-18], jaw: [-40] }),
    gSlam: mix(all.idle, { hips: [-40], spine: [-20], chest: [-16], head: [44], armN: [84, 10], foreN: [6], armF: [84, 10], foreF: [6], legN: [66, 16], shinN: [-70], legF: [-4, 16], shinF: [-56], jaw: [-36] }),
    heldG: mix(all.idle, { hips: [0], spine: [4], chest: [10], head: [18], armN: [34, 34], foreN: [50], armF: [26, 40], foreF: [44], legN: [16, 6], shinN: [-24], legF: [-14, 6], shinF: [-26], jaw: [-20] }, { free: true, squint: .7 }),
    heldB: mix(all.idle, { hips: [0], spine: [10], chest: [14], head: [36], armN: [-50, 40], foreN: [16], armF: [-30, 56], foreF: [28], legN: [-14, 8], shinN: [-52], legF: [-34, 10], shinF: [-34], jaw: [-30] }, { free: true, squint: 1 }),
    heldT: mix(all.idle, { hips: [0], spine: [-14], chest: [-12], head: [-10], armN: [128, 34], foreN: [24], armF: [104, 48], foreF: [30], legN: [34, 14], shinN: [-46], legF: [-6, 16], shinF: [-70], jaw: [-30] }, { free: true, squint: 1 }),
  });
  for (const [n, v] of [['light', .06], ['light2', .12], ['heavy', .16], ['lift', .1], ['low', .06], ['shot', -.06], ['throw', .08], ['hurt', -.14], ['hurtLow', -.3], ['hurtLeg', -.28], ['guard', -.05]] as const) all[n].push ??= v;
  return all;
}
/**
 * The crane. Upright, long and quiet: weight on one leg, the arms are wings with the elbows heavy, the neck does what other beasts do with a fist.
 * Whatever is not listed here he shares with the lighter of the other two.
 */
function crane() {
  const base = set(false);
  const idle = P({ hips: [0, 0, 24], spine: [-2], chest: [-3, 0, 14], head: [4, 0, -28], armF: [72, 24], foreF: [30], handF: [-26], armN: [-26, 38], foreN: [72], handN: [-20], legN: [-16, 10], shinN: [-24], legF: [26, 6], shinF: [-24] });
  const air = mix(idle, { hips: [-12, 0, 10], spine: [2], chest: [4], head: [14], armN: [20, 96], foreN: [14], handN: [8], armF: [34, 92], foreF: [12], handF: [8], legN: [-34, 6], shinN: [-26], legF: [-8, 4], shinF: [-48], footN: [-58], footF: [-52] }, { free: true });
  const low = P({ hips: [-26, 0, 20], spine: [-8], chest: [-4, 0, 14], head: [30, 0, -18], armF: [64, 30], foreF: [34], handF: [-20], armN: [-34, 44], foreN: [60], handN: [-10], legN: [10, 18], shinN: [-112], legF: [98, 12], shinF: [-108] });
  const all: Record<string, Pose> = {
    ...base, idle, air, crouch: low,
    standA: idle,
    /** the breath before a blow: one leg, one long line from claw to claw */
    standB: P({ hips: [2, 0, 16], spine: [0], chest: [-2, 0, 10], head: [0, 0, -20], armF: [88, 30], foreF: [10], handF: [-38], armN: [-62, 44], foreN: [26], handN: [-34], legF: [-3, 2], shinF: [-4], legN: [84, 8], shinN: [-122], footN: [-34] }, { up: 'N' }),
    windup: mix(idle, { hips: [8, 0, 40], chest: [6, 0, 34], head: [0, 0, -50], armN: [-70, 34], foreN: [70] }),
    guard: mix(idle, { hips: [6, 0, 30], spine: [-4], chest: [-8, 0, 18], head: [-2, 0, -30], armN: [66, -18], foreN: [104], handN: [-10], armF: [84, -12], foreF: [86], handF: [-10], legN: [-20, 10], shinN: [-36], legF: [38, 6], shinF: [-40] }, { squint: .4 }),
    crouchGuard: mix(low, { armN: [70, -14], foreN: [96], armF: [86, -12], foreF: [80], head: [12] }, { squint: .4 }),
    coilA: low, coilB: mix(low, { hips: [-30, 0, 16], armF: [72, 28], foreF: [26], armN: [-42, 46], legF: [102, 12], shinF: [-114] }), coilG: P({ armN: [98, -14], foreN: [104], armF: [112, -10], foreF: [84] }),
    prejump: mix(low, { armN: [-20, 88], foreN: [30], armF: [-10, 84], foreF: [28] }),
    soar: mix(air, { hips: [-4, 0, 10], spine: [6], chest: [10], head: [18], armN: [-20, 60], foreN: [10], handN: [-20], armF: [-6, 58], foreF: [10], handF: [-20], legN: [-24, 4], shinN: [-10], legF: [-8, 4], shinF: [-20] }),
    hang: mix(air, { armN: [16, 104], armF: [30, 100] }),
    reach: mix(air, { hips: [-6], armN: [30, 118], foreN: [20], armF: [42, 112], foreF: [18], legN: [14, 8], shinN: [-22], legF: [36, 6], shinF: [-26], footN: [-10], footF: [-8] }),
    settle: mix(low, { hips: [-30, 0, 18], armN: [10, 78], foreN: [24], armF: [40, 70], foreF: [20], head: [36] }),
    gather: mix(low, { hips: [-36, 0, 14], armN: [-60, 26], foreN: [30], armF: [-40, 24], foreF: [30], head: [40] }),
    /** a glide a hand above the ice, wings swept back */
    bound: mix(air, { hips: [-58, 0, 8], spine: [4], chest: [4], head: [52], armN: [-50, 40], foreN: [12], armF: [-34, 40], foreF: [12], legN: [-20, 6], shinN: [-8], legF: [34, 6], shinF: [-60] }, { free: true, lift: .10 }),
    brake: mix(low, { hips: [2, 0, 26], spine: [2], chest: [6], head: [4, 0, -24], armN: [40, 84], foreN: [20], armF: [56, 78], foreF: [16], legN: [-10, 14], shinN: [-60], legF: [64, 8], shinF: [-44] }),
    sit: mix(air, { hips: [14], armN: [70, 70], foreN: [20], armF: [80, 66], foreF: [18], legN: [40, 8], shinN: [-60], legF: [60, 6], shinF: [-70] }, { free: true }),
    over: mix(air, { hips: [22], spine: [6], chest: [8], head: [-10], armN: [96, 70], foreN: [6], armF: [104, 66], foreF: [6], legN: [44, 6], shinN: [-20], legF: [62, 6], shinF: [-34] }, { free: true, lift: .34 }),
    whip: mix(air, { hips: [4], armN: [20, 110], armF: [34, 106], legN: [6, 8], shinN: [-24], legF: [30, 6], shinF: [-30] }, { free: true, lift: .16 }),
    dash: mix(idle, { hips: [-30], head: [30], armN: [-60, 24], foreN: [14], armF: [-46, 24], foreF: [14], legN: [-40], shinN: [-12], legF: [60], shinF: [-54] }),
    backdash: mix(air, { hips: [18], armN: [80, 60], armF: [92, 56], legN: [20], shinN: [-30], legF: [44], shinF: [-40] }, { free: true, lift: .2 }),
    surge: P({ hips: [4], spine: [8], chest: [12], head: [16], jaw: [-22], armN: [20, 118], foreN: [6], handN: [14], armF: [30, 114], foreF: [6], handF: [14], legN: [-6, 8], shinN: [-10], legF: [58, 8], shinF: [-104], footF: [-30] }, { squint: .2, up: 'F' }),
    win: P({ hips: [2, 0, 18], spine: [2], chest: [4, 0, 10], head: [10, 0, -10], jaw: [-6], armN: [6, 30], foreN: [40], handN: [-20], armF: [14, 28], foreF: [44], handF: [-20], legF: [-3, 2], shinF: [-4], legN: [84, 8], shinN: [-126], footN: [-30] }, { up: 'N' }),
    // Spears: the tip of a wing goes in a straight line, the other wing opens behind it.
    lightW: mix(idle, { hips: [2, 0, 14], chest: [0, 0, 6], head: [4, 0, -14], armF: [40, 8], foreF: [104], handF: [-30] }),
    light: mix(idle, { hips: [-8, 0, 2], chest: [-6, 0, -10], head: [12, 0, 8], armF: [94, -4], foreF: [2], handF: [2], armN: [-66, 40], foreN: [20], legN: [-34, 8], shinN: [-10], legF: [44, 6], shinF: [-40] }),
    light2W: mix(idle, { hips: [-4, 0, 26], chest: [-2, 0, 20], head: [8, 0, -34], armN: [10, 16], foreN: [118], handN: [-30], armF: [60, 10], foreF: [40] }),
    light2: mix(idle, { hips: [-12, 0, -22], chest: [-8, 0, -40], head: [18, 0, 46], armN: [96, -10], foreN: [2], handN: [2], armF: [-54, 34], foreF: [20], legN: [-44, 8], shinN: [-6], legF: [52, 6], shinF: [-48] }),
    /** the long leg: knee first, then the whole line from the hip */
    heavyW: mix(idle, { hips: [12, 0, 14], spine: [2], chest: [2], head: [-6, 0, -16], armN: [-30, 74], foreN: [30], armF: [30, 70], foreF: [30], legN: [104, 6], shinN: [-128], footN: [-20], legF: [-10, 2], shinF: [-4] }, { up: 'N' }),
    heavy: mix(idle, { hips: [30, 0, -22], spine: [6], chest: [4, 0, -10], head: [-20, 0, 22], jaw: [-10], armN: [-40, 84], foreN: [8], armF: [14, 88], foreF: [8], legN: [66, 2], shinN: [-2], footN: [-46], legF: [-32, 2], shinF: [-4] }, { up: 'N' }),
    lowW: mix(low, { legN: [70, 8], shinN: [-128], legF: [70, 10], shinF: [-96], head: [24] }, { up: 'N' }),
    low: mix(low, { hips: [2, 0, -12], spine: [-6], chest: [-6], head: [2, 0, 12], legN: [44, 2], shinN: [-2], footN: [-40], legF: [74, 12], shinF: [-112], armN: [-50, 70], foreN: [16], armF: [40, 70], foreF: [16] }, { up: 'N' }),
    sweepW: mix(low, { hips: [-36, 0, 0], head: [40], armN: [10, 90], foreN: [20], armF: [20, 90], foreF: [20], legN: [60, 14], shinN: [-116], legF: [108, 10], shinF: [-120] }),
    sweep: mix(low, { hips: [-44, 0, 0], spine: [-4], chest: [0], head: [40], jaw: [-10], armN: [8, 96], foreN: [6], armF: [14, 96], foreF: [6], legN: [-34, 6], shinN: [-2], footN: [-30], legF: [122, 12], shinF: [-128] }),
    /** the crane's own kick, straight up past the opponent's chin */
    liftW: mix(low, { hips: [-20, 0, 10], armN: [-10, 96], foreN: [10], armF: [0, 92], foreF: [10], legN: [-20, 10], shinN: [-80] }),
    lift: mix(idle, { hips: [18, 0, -8], spine: [4], chest: [4], head: [-14, 0, 8], jaw: [-16], armN: [-30, 104], foreN: [6], armF: [-10, 100], foreF: [6], legN: [128, 2], shinN: [-4], footN: [-20], legF: [-18, 2], shinF: [-2], footF: [-20] }, { up: 'N', lift: .06 }),
    airLight: mix(air, { hips: [-20, 0, -14], chest: [-8, 0, -30], head: [26, 0, 34], armN: [72, 0], foreN: [2], handN: [0], armF: [-40, 80], foreF: [8] }),
    airHeavyW: mix(air, { hips: [10], legN: [84], shinN: [-128], legF: [30], shinF: [-90] }),
    airHeavy: mix(air, { hips: [14, 0, -18], head: [-4, 0, 18], legN: [50, 0], shinN: [0], footN: [-46], legF: [30], shinF: [-118], armN: [-20, 104], armF: [0, 100], jaw: [-12] }),
    /** a feather is drawn from the other wing like an arrow */
    shotW: mix(idle, { hips: [8, 0, 40], spine: [2], chest: [2, 0, 36], head: [0, 0, -56], armN: [70, -30], foreN: [122], handN: [-20], armF: [92, 2], foreF: [4], handF: [-20], legN: [-10, 10], shinN: [-40], legF: [34, 6], shinF: [-30] }),
    shot: mix(idle, { hips: [-14, 0, -26], chest: [-8, 0, -40], head: [18, 0, 50], armN: [92, 6], foreN: [2], handN: [-24], armF: [-64, 44], foreF: [14], legN: [-46, 8], shinN: [-6], legF: [54, 6], shinF: [-50] }),
    /** on one skate, the neck drawn like a bow, then nothing but beak */
    rushW: mix(idle, { hips: [-10, 0, 20], spine: [4], chest: [8], head: [10, 0, -10], armN: [-40, 70], foreN: [20], armF: [-30, 66], foreF: [20], legN: [14, 10], shinN: [-86], legF: [66, 8], shinF: [-86] }),
    rush: mix(idle, { hips: [-62, 0, 4], spine: [-8], chest: [-6], head: [54], jaw: [-2], armN: [-46, 34], foreN: [6], armF: [-38, 34], foreF: [6], legN: [-22, 4], shinN: [-6], footN: [-60], legF: [92, 6], shinF: [-64] }, { up: 'N' }),
    /** the wing goes down to the ice, and the ice stands up */
    riseW: mix(idle, { hips: [6, 0, 16], spine: [4], chest: [8], head: [-4, 0, -14], armN: [150, 30], foreN: [16], handN: [20], armF: [30, 70], foreF: [20], legN: [80, 8], shinN: [-116], footN: [-30], legF: [-8, 2], shinF: [-4] }, { up: 'N' }),
    rise2: mix(low, { hips: [-40, 0, -8], spine: [-14], chest: [-10, 0, -20], head: [52, 0, 24], armN: [66, 6], foreN: [2], handN: [30], armF: [-50, 70], foreF: [10], legN: [-20, 14], shinN: [-70], legF: [104, 10], shinF: [-96] }),
    diveW: mix(air, { hips: [6], spine: [-6], chest: [-4], head: [6], armN: [40, 112], foreN: [20], armF: [50, 108], foreF: [18], legN: [96, 6], shinN: [-128], legF: [104, 6], shinF: [-130] }, { free: true }),
    dive: mix(air, { hips: [34, 0, -8], spine: [4], chest: [4], head: [-24], jaw: [-20], armN: [-40, 64], foreN: [6], armF: [-30, 60], foreF: [6], legN: [16, 2], shinN: [-2], footN: [-50], legF: [30, 6], shinF: [-34], footF: [-50] }, { free: true }),
    /** absolute stillness; only the feathers move */
    still: P({ hips: [2, 0, 8], spine: [0], chest: [0, 0, 4], head: [-6, 0, -10], armF: [58, 6], foreF: [98], handF: [-30], armN: [-20, 26], foreN: [30], handN: [-20], legF: [-3, 2], shinF: [-4], legN: [88, 6], shinN: [-128], footN: [-30] }, { up: 'N', squint: .75 }),
    reply: mix(idle, { hips: [-16, 0, -40], spine: [-4], chest: [-4, 0, -52], head: [16, 0, 72], jaw: [-22], armN: [96, 20], foreN: [2], handN: [6], armF: [-30, 88], foreF: [6], legN: [-54, 8], shinN: [-4], legF: [64, 8], shinF: [-58] }),
    crownW: mix(idle, { hips: [8], spine: [6], chest: [10], head: [-10], armN: [166, 26], foreN: [8], handN: [20], armF: [172, 24], foreF: [8], handF: [20], legN: [84, 8], shinN: [-120], footN: [-30], legF: [-10, 2], shinF: [-2], footF: [-16] }, { up: 'N' }),
    crown: mix(idle, { hips: [-26], spine: [-12], chest: [-10], head: [38], jaw: [-20], armN: [66, 12], foreN: [2], handN: [16], armF: [70, 12], foreF: [2], handF: [16], legN: [-40, 10], shinN: [-20], legF: [82, 8], shinF: [-78] }),
    lungeW: mix(low, { armN: [-60, 40], foreN: [10], armF: [-50, 40], foreF: [10] }),
    lunge: mix(idle, { hips: [44, 0, -14], spine: [-2], chest: [-4], head: [-24], jaw: [-12], armN: [-60, 60], foreN: [6], armF: [-20, 80], foreF: [6], legN: [52, 2], shinN: [-2], footN: [-40], legF: [40, 8], shinF: [-108] }, { up: 'N' }),
    wingW: mix(idle, { hips: [4, 0, 48], chest: [2, 0, 46], head: [2, 0, -72], armN: [-40, 60], foreN: [30], armF: [70, 10], foreF: [50], legN: [-6, 12], shinN: [-46], legF: [40, 8], shinF: [-44] }),
    wing: mix(idle, { hips: [-14, 0, -34], chest: [-8, 0, -50], head: [18, 0, 64], jaw: [-14], armN: [104, 8], foreN: [2], handN: [8], armF: [-40, 80], foreF: [6], legN: [-50, 8], shinN: [-6], legF: [60, 6], shinF: [-54] }),
    stepW: mix(idle, { hips: [4], armN: [-30, 80], foreN: [16], armF: [10, 80], foreF: [16], legN: [90, 4], shinN: [-128], footN: [-20], legF: [-6, 2], shinF: [-6] }, { up: 'N' }),
    step: mix(idle, { hips: [16, 0, -14], head: [-6, 0, 14], armN: [-34, 88], foreN: [6], armF: [6, 88], foreF: [6], legN: [66, 2], shinN: [-2], footN: [-46], legF: [-18, 2], shinF: [-4] }, { up: 'N' }),
    scrapeW: mix(idle, { hips: [-4], legN: [-40, 6], shinN: [-60], footN: [-30], legF: [24, 6], shinF: [-40], armN: [40, 80], armF: [50, 76] }, { up: 'N' }),
    scrape: mix(idle, { hips: [10, 0, -14], head: [0, 0, 14], armN: [-50, 76], foreN: [8], armF: [10, 84], foreF: [8], legN: [36, 2], shinN: [-2], footN: [-36], legF: [16, 6], shinF: [-52] }, { up: 'N' }),
    whirlW: mix(idle, { hips: [-6, 0, 0], armN: [40, 10], foreN: [100], armF: [48, 10], foreF: [96], legN: [-10, 10], shinN: [-50], legF: [40, 8], shinF: [-50] }),
    whirl: mix(idle, { hips: [-6, 0, 0], spine: [2], chest: [4], head: [6], jaw: [-18], armN: [10, 94], foreN: [2], handN: [4], armF: [10, 94], foreF: [2], handF: [4], legN: [70, 8], shinN: [-116], footN: [-30], legF: [-4, 2], shinF: [-4], footF: [-16] }, { up: 'N' }),
    pierceW: mix(idle, { hips: [14, 0, 22], spine: [6], chest: [10], head: [6, 0, -18], armN: [10, 84], foreN: [16], armF: [24, 80], foreF: [16], legN: [-6, 10], shinN: [-54], legF: [30, 6], shinF: [-60] }),
    pierce: mix(idle, { hips: [-46, 0, -4], spine: [-10], chest: [-8], head: [46], jaw: [-4], armN: [-56, 50], foreN: [6], armF: [-44, 48], foreF: [6], legN: [-34, 6], shinN: [-4], legF: [94, 6], shinF: [-78] }),
    superW: mix(idle, { hips: [6, 0, 34], spine: [4], chest: [6, 0, 26], head: [-4, 0, -40], armN: [-70, 60], foreN: [10], armF: [96, 10], foreF: [6], legN: [-6, 10], shinN: [-46], legF: [40, 6], shinF: [-46] }),
    stabA: mix(idle, { hips: [-14, 0, -28], chest: [-8, 0, -46], head: [18, 0, 58], armN: [100, -8], foreN: [2], handN: [0], armF: [-60, 40], foreF: [30], legN: [-48, 8], shinN: [-6], legF: [58, 6], shinF: [-52] }),
    stabB: mix(idle, { hips: [-14, 0, 30], chest: [-8, 0, 40], head: [18, 0, -54], armF: [98, -8], foreF: [2], handF: [0], armN: [-60, 40], foreN: [30], legN: [-44, 8], shinN: [-10], legF: [60, 6], shinF: [-54] }),
    superE: mix(idle, { hips: [22, 0, -20], spine: [6], chest: [6], head: [-16, 0, 18], jaw: [-26], armN: [-20, 110], foreN: [4], armF: [0, 106], foreF: [4], legN: [112, 2], shinN: [-2], footN: [-30], legF: [-24, 2], shinF: [-2], footF: [-24] }, { up: 'N' }),
    sky: mix(air, { hips: [8], spine: [10], chest: [14], head: [10], jaw: [-20], armN: [20, 134], foreN: [6], armF: [30, 130], foreF: [6] }),
    cometA: mix(air, { hips: [-10, 0, -18], chest: [-10, 0, -30], head: [2, 0, 26], armN: [70, 20], foreN: [4], handN: [10], armF: [10, 124], foreF: [10] }),
    cometB: mix(air, { hips: [-8, 0, 24], chest: [-10, 0, 34], head: [2, 0, -30], armF: [74, 20], foreF: [4], handF: [10], armN: [0, 124], foreN: [10] }),
    /** after a blow that settled everything */
    land: mix(low, { hips: [-20, 0, 24], head: [18, 0, -20], armN: [-30, 88], foreN: [6], armF: [30, 84], foreF: [6], legN: [-20, 14], shinN: [-70], legF: [88, 10], shinF: [-86] }),
    stop: mix(idle, { hips: [4, 0, 26], armN: [20, 88], foreN: [10], armF: [34, 84], foreF: [10], legN: [-14, 12], shinN: [-44], legF: [54, 8], shinF: [-46] }),
    skate: mix(idle, { hips: [-14, 0, 10], spine: [2], chest: [4], head: [14, 0, -10], armN: [-20, 88], foreN: [8], armF: [-6, 84], foreF: [8], legF: [12, 4], shinF: [-22], legN: [-46, 6], shinN: [-14], footN: [-50] }, { up: 'N' }),
    draw: mix(idle, { hips: [-34, 0, -14], spine: [-6], chest: [-4, 0, -40], head: [38, 0, 40], armN: [94, 20], foreN: [2], handN: [0], armF: [-50, 80], foreF: [4], legN: [-52, 6], shinN: [-6], legF: [80, 6], shinF: [-64] }),
    finaleW: mix(idle, { hips: [2, 0, 16], spine: [2], chest: [4], head: [-2, 0, -14], armN: [10, 118], foreN: [6], armF: [20, 114], foreF: [6], legF: [-3, 2], shinF: [-4], legN: [84, 8], shinN: [-122], footN: [-30] }, { up: 'N', squint: .5 }),
    gYank: mix(idle, { hips: [-10], armN: [88, 14], foreN: [16], armF: [92, 14], foreF: [16], legN: [10, 10], shinN: [-70], legF: [50, 6], shinF: [-66] }),
    gBeatA: mix(air, { hips: [-6], armN: [60, 60], foreN: [20], armF: [66, 56], foreF: [20], legN: [-20, 6], shinN: [-30], legF: [10, 6], shinF: [-60] }, { free: true }),
    gBeatB: mix(air, { hips: [-14], armN: [70, 24], foreN: [10], armF: [76, 22], foreF: [10], legN: [-34, 6], shinN: [-12], legF: [-6, 6], shinF: [-34] }, { free: true }),
    gTurn: mix(air, { hips: [-110], spine: [-6], chest: [-6], head: [20], armN: [112, 14], foreN: [4], armF: [116, 14], foreF: [4], legN: [-10, 6], shinN: [-20], legF: [6, 6], shinF: [-40] }, { free: true }),
  };
  for (const [n, p] of Object.entries(all)) if (n.endsWith('W') && !(n in base)) p.push ??= -.09;
  return all;
}
const KINS: Record<Kin, Record<string, Pose>> = { lynx: set(false), drake: set(true), crane: crane() };
/** Poses of single beasts that differ from their kin's. */
const OWN: Partial<Record<CharId, Record<string, Pose>>> = {};
export const POSES = Object.fromEntries(CAST.map((c) => [c, { ...KINS[kin(c)], ...OWN[c] }])) as Record<CharId, Record<string, Pose>>;
