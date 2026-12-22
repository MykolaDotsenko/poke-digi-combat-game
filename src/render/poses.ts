import type { CharId, Fighter } from '../sim/types';
import { moveOf, stageOf } from '../sim/world';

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
    walkA: mix(idle, { legN: [30, 8], shinN: [-34], legF: [-22, 6], shinF: [-30], hips: [-12, 0, 14] }),
    walkB: mix(idle, { legN: [-26, 8], shinN: [-34], legF: [36, 6], shinF: [-34], hips: [-12, 0, 14] }),
    guard: mix(idle, { hips: [4], spine: [4], chest: [-6, 0, 10], head: [-6, 0, -6], armN: [70, -14], foreN: [78], armF: [84, -12], foreF: [72], legN: [-34, 14], shinN: [-18] }, { squint: .5 }),
    crouchGuard: mix(crouch, { armN: [66, -14], foreN: [88], armF: [80, -12], foreF: [80], head: [14] }, { squint: .5 }),
    prejump: mix(crouch, { armN: [-50, 20], foreN: [30], armF: [-40, 20], foreF: [30] }),
    rise: mix(air, { legN: [-20, 8], shinN: [-40], legF: [40], shinF: [-80], armN: [120, 24], foreN: [30], armF: [140, 24], foreF: [20], head: [22] }),
    dash: mix(idle, { hips: [-38], spine: [-6], head: [44], armN: [-60, 20], foreN: [30], armF: [-48, 20], foreF: [30], legN: [-46], shinN: [-30], legF: [70], shinF: [-60] }),
    backdash: mix(idle, { hips: [14], head: [2], armN: [70, 10], foreN: [40], armF: [84, 10], foreF: [30], legN: [-40], shinN: [-60], legF: [54], shinF: [-10] }, { free: true, lift: .18 }),
    hurtLow: mix(hurt, { hips: [-26], spine: [-24], chest: [-14], head: [-8], armN: [48, 10], foreN: [60], armF: [58, 6], foreF: [60] }),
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
    sweepW: mix(crouch, { hips: [-22, 0, 60], chest: [-6, 0, 30], armN: [-60, 40] }),
    // tail sweep: the whole body spins, the tail does the work
    sweep: mix(crouch, { hips: [-14, 0, 176], chest: [-18, 0, 20], head: [20, 0, 50], armN: [50, 60], foreN: [20], armF: [50, 60], foreF: [20] }),
    liftW: mix(crouch, { hips: [-30, 0, 24], chest: [-14, 0, 30], armN: [-40, 20], foreN: [40] }),
    lift: mix(idle, { hips: [10, 0, -10], spine: [12], chest: [12, 0, -30], head: [30], jaw: [-34], armN: [158, 0], foreN: [16], armF: [-20, 30], foreF: [70], legN: [-22], shinN: [-6], legF: [16], shinF: [-14] }),
    airHeavyW: mix(air, { hips: [16], armN: [172, 14], foreN: [30], armF: [166, 14], foreF: [30] }),
    airHeavy: mix(air, { hips: [-46], spine: [-10], head: [40], jaw: [-28], armN: [66, -6], foreN: [10], armF: [74, -6], foreF: [10], legN: [-30], shinN: [-50], legF: [10], shinF: [-60] }),
    shotW: mix(idle, { hips: [12], spine: [12], chest: [12], head: [22], armN: [-30, 40], armF: [-10, 40], jaw: [-4] }),
    shot: mix(idle, { hips: [-18], spine: [-12], chest: [-8], head: [14], jaw: [-46], armN: [-46, 40], foreN: [50], armF: [-36, 40], foreF: [50], legN: [-46], shinN: [-8] }),
    rushW: mix(crouch, { hips: [-26, 0, 30], chest: [-10, 0, 20], armN: [20, 10], foreN: [120] }),
    rush: mix(idle, { hips: [-40, 0, -30], spine: [-10], chest: [-8, 0, -30], head: [40, 0, 50], armN: [48, 6], foreN: [118], armF: [-50, 30], foreF: [40], legN: [-56], shinN: [-30], legF: [82], shinF: [-70] }),
    riseW: mix(idle, { hips: [14], spine: [10], chest: [10], head: [10], armN: [170, 10], foreN: [24], armF: [166, 10], foreF: [24], jaw: [-20] }),
    rise2: mix(crouch, { hips: [-58], spine: [-18], chest: [-10], head: [50], jaw: [-36], armN: [96, 6], foreN: [4], armF: [100, 6], foreF: [4], legN: [10, 24], legF: [70, 20], shinF: [-90] }),
    diveW: mix(air, { hips: [20], legN: [80], legF: [90] }),
    dive: mix(air, { hips: [-8], legN: [30, 16], shinN: [-30], legF: [40, 12], shinF: [-34], footN: [0], footF: [0], armN: [120, 50], foreN: [30], armF: [120, 50], foreF: [30], jaw: [-30] }),
    finaleW: mix(idle, { hips: [18], spine: [16], chest: [14], head: [30], jaw: [-6], armN: [-40, 60], armF: [-30, 60] }),
    finale: mix(idle, { hips: [-22], spine: [-14], chest: [-8], head: [26], jaw: [-52], armN: [-52, 50], foreN: [40], armF: [-44, 50], foreF: [40], legN: [-52, 14], shinN: [-6], legF: [56, 10], shinF: [-56] }),
  }); else Object.assign(all, {
    heavyW: mix(windup, { hips: [6, 0, 20], legN: [48], shinN: [-116], armN: [10, 30] }, { up: 'N', push: -.1 }),
    // side kick
    heavy: mix(idle, { hips: [30, 0, -26], spine: [8], chest: [2, 0, -10], head: [-14, 0, 24], jaw: [-16], armN: [-20, 40], foreN: [60], armF: [70, 20], foreF: [90], legN: [70, 4], shinN: [-4], footN: [-20], legF: [-34], shinF: [-4] }),
    sweepW: mix(crouch, { hips: [-16, 0, 40], legN: [-10], shinN: [-60] }),
    sweep: mix(crouch, { hips: [14, 0, -30], chest: [-10, 0, 10], head: [4, 0, 20], armN: [-30, 40], foreN: [10], legN: [72, 10], shinN: [-2], footN: [10], legF: [84, 20], shinF: [-128] }),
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
    diveW: mix(air, { hips: [20], legN: [80], shinN: [-130], legF: [80], shinF: [-130] }),
    dive: mix(air, { hips: [34, 0, -10], head: [-24], legN: [20, 0], shinN: [-2], footN: [-36], legF: [60], shinF: [-120], armN: [-60, 30], foreN: [10], armF: [-40, 30], foreF: [10] }),
    finaleW: mix(crouch, { hips: [-30, 0, 30], armN: [-70, 30], foreN: [30], armF: [-60, 30], foreF: [30] }),
    finale: mix(idle, { hips: [4], spine: [8], chest: [10], head: [22], jaw: [-34], armN: [140, 34], foreN: [10], armF: [150, 34], foreF: [10], legN: [-30, 20], shinN: [-12], legF: [40, 14], shinF: [-34] }),
  });
  for (const [n, p] of Object.entries(all)) if (n.endsWith('W') && p.push === undefined) p.push = -.09;
  for (const [n, v] of [['light', .06], ['light2', .12], ['heavy', .16], ['lift', .1], ['low', .06], ['shot', -.06], ['finale', -.1], ['throw', .08], ['hurt', -.1], ['hurtLow', -.06], ['guard', -.05]] as const) all[n].push ??= v;
  return all;
}
export const POSES: Record<CharId, Record<string, Pose>> = { zivra: set(false), kordrak: set(true) };

/** Pose to aim for right now and how quickly to get there (0..1 per tick). */
export function choose(f: Fighter): { pose: Pose; speed: number } {
  const p = POSES[f.char], m = moveOf(f);
  if (m) {
    const st = stageOf(m, f.t), id = f.move === 'rise' ? 'rise2' : f.move;
    if (f.move === 'throw') return { pose: f.touched ? p.throw : p.grab, speed: .5 };
    if (st === 0) return { pose: p[f.move + 'W'] ?? p.windup, speed: f.t > m.startup - 3 ? .2 : .42 };
    if (st === 1) return { pose: p[id], speed: .78 };
    const k = f.t - m.startup - m.active;
    return k < m.recovery * .45 ? { pose: p[id], speed: .5 } : { pose: f.y > 0 ? p.air : f.move === 'low' || f.move === 'sweep' ? p.crouch : p.idle, speed: .2 };
  }
  switch (f.state) {
    case 'walk': case 'back': {
      const ph = Math.floor(f.t / 9) % 2;
      return { pose: (f.state === 'walk') === !!ph ? p.walkA : p.walkB, speed: .19 };
    }
    case 'crouch': return { pose: p.crouch, speed: .34 };
    case 'guard': case 'blockstun': return { pose: f.crouching ? p.crouchGuard : p.guard, speed: .5 };
    case 'prejump': return { pose: p.prejump, speed: .5 };
    case 'air': return { pose: f.vy > 30 ? p.rise : p.air, speed: .22 };
    case 'dash': return { pose: p.dash, speed: .4 };
    case 'backdash': return { pose: p.backdash, speed: .4 };
    case 'hit': return { pose: f.combo % 2 ? p.hurt : p.hurtLow, speed: f.t > f.stun - 6 ? .12 : .7 };
    case 'launched': return { pose: p.launched, speed: .4 };
    case 'ko': return { pose: f.y > 0 ? p.launched : p.down, speed: .4 };
    case 'down': return { pose: p.down, speed: .45 };
    case 'getup': return { pose: f.t < 10 ? p.getup : p.crouch, speed: .28 };
    case 'surging': return { pose: f.t < 8 ? p.crouch : p.surge, speed: .4 };
    case 'taunt': return { pose: f.t < 12 ? p.crouch : p.surge, speed: .3 };
    case 'win': return { pose: p.win, speed: .18 };
  }
  return { pose: p.idle, speed: .2 };
}
