/** Degrees: [swing in the fight plane, outward / towards camera, twist]. Positive swing = forward for limbs, backward lean for the torso. */
export type Rot = readonly [number, number?, number?];
/** N = limb nearer the camera, F = farther one. Feet stay flat on their own unless given. */
export type Joint = 'hips' | 'spine' | 'chest' | 'head' | 'jaw'
  | 'armN' | 'foreN' | 'handN' | 'armF' | 'foreF' | 'handF'
  | 'legN' | 'shinN' | 'footN' | 'legF' | 'shinF' | 'footF';
export interface Pose { j: Partial<Record<Joint, Rot>>; /** no ground snapping */ free?: boolean; /** limb held off the ground on purpose */ up?: 'N' | 'F'; /** body shift along the fight line, metres */ push?: number; lift?: number; squint?: number }

export const P = (j: Pose['j'], o: Omit<Pose, 'j'> = {}): Pose => ({ j, ...o });
export const mix = (base: Pose, j: Pose['j'], o: Omit<Pose, 'j'> = {}): Pose => ({ ...base, ...o, j: { ...base.j, ...j } });

export type Poses = Record<string, Pose>;
interface Basics { idle: Pose; windup: Pose; crouch: Pose; air: Pose; hurt: Pose }
/** What a body of its own weight adds to the shared stock. */
export interface Build {
  idle: Pose;
  /**
   * The living stance (standA: weight on the back leg, standB: on the front one), getting about (soar, hang, tuck, reach,
   * settle, coilA, coilB, gather, drive…), the way back to the feet (riseA, riseB) and the guard.
   */
  body: (b: Basics) => Poses;
  /** Strikes: a windup pose (name + W) and a contact pose. */
  strikes: (b: Basics) => Poses;
}
/** The stock of poses that every two-legged beast needs: taking blows, falling, throws. A kin adds its own body and strikes. */
export function stock(own: Build): Poses {
  const { idle } = own;
  const windup = mix(idle, { hips: [2, 0, 34], chest: [4, 0, 34], head: [8, 0, -36], armN: [-38, 24], foreN: [105] });
  const crouch = mix(idle, { hips: [-22, 0, 14], spine: [-12], head: [32, 0, -10], legN: [16, 22], shinN: [-112], legF: [92, 14], shinF: [-112] });
  const air = mix(idle, { hips: [-10], legN: [22, 8], shinN: [-88], legF: [66], shinF: [-98], footN: [-30], footF: [-20], armN: [10, 40], foreN: [60], armF: [70, 30], foreF: [40] }, { free: true });
  const hurt = mix(idle, { hips: [10], spine: [16], chest: [18, 0, -14], head: [30, 0, 10], jaw: [-26], armN: [-14, 36], foreN: [42], armF: [30, 34], foreF: [30], legN: [-34, 10], shinN: [-16], legF: [26], shinF: [-14] }, { squint: 1 });
  const basics = { idle, windup, crouch, air, hurt };
  const all: Record<string, Pose> = {
    idle, crouch, air, windup, hurt,
    ...own.body(basics),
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
    walkA: mix(idle, { legN: [30, 8], shinN: [-34], legF: [-22, 6], shinF: [-30], hips: [-12, 0, 14] }),
    walkB: mix(idle, { legN: [-26, 8], shinN: [-34], legF: [36, 6], shinF: [-34], hips: [-12, 0, 14] }),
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
    light: mix(idle, { hips: [-12, 0, -4], chest: [-10, 0, -22], head: [18, 0, 14], armF: [92, -4], foreF: [2], armN: [30, 20], foreN: [112], legN: [-40, 10], shinN: [-16] }),
    light2: mix(idle, { hips: [-14, 0, -20], chest: [-10, 0, -44], head: [20, 0, 40], armN: [94, -14], foreN: [4], armF: [20, 26], foreF: [118], legN: [-48, 8], shinN: [-8], legF: [48], shinF: [-46] }),
    low: mix(crouch, { chest: [-14, 0, -24], armF: [62, -4], foreF: [4], armN: [30, 20], foreN: [100] }),
    airLight: mix(air, { hips: [-26], chest: [-10, 0, -30], armN: [70, 0], foreN: [6], jaw: [-20] }),
    throw: mix(idle, { hips: [16, 0, -20], chest: [14, 0, -30], head: [6], armN: [150, 0], foreN: [16], armF: [138, 0], foreF: [16], legN: [-44], shinN: [-6], jaw: [-24] }),
    grab: mix(idle, { hips: [-18], armN: [84, -6], foreN: [20], armF: [88, -6], foreF: [20], jaw: [-10] }),
    ...own.strikes(basics),
  };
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
