import type { Flight, Guise } from '../../render/avatar';
import { TAU } from '../../render/smith';
import { TURN, WAVES, WOMAN } from './rules';
import { def } from '../../sim/fighter';

const clamp = (u: number) => Math.max(0, Math.min(1, u)),
  ease = (u: number) => u * u * (3 - 2 * u),
  mix = (a: number, b: number, u: number) => a + (b - a) * u,
  RAD = Math.PI / 180,
  SIZE = 1.18;
/** Hips of the model: behind its middle, and above the floor, metres. */
const BEHIND = 0.46,
  TALL = 0.96;

/** Two moments of the ewe, one turning into the other. */
function blend(a: Flight, b: Flight, u: number): Flight {
  const bones: Record<string, readonly [number, number, number]> = {};
  for (const n of new Set([...Object.keys(a.bones), ...Object.keys(b.bones)])) {
    const s = a.bones[n] ?? [0],
      t = b.bones[n] ?? [0];
    bones[n] = [mix(s[0], t[0], u), mix(s[1] ?? 0, t[1] ?? 0, u), mix(s[2] ?? 0, t[2] ?? 0, u)];
  }
  return {
    at: [mix(a.at[0], b.at[0], u), mix(a.at[1], b.at[1], u)],
    pitch: mix(a.pitch, b.pitch, u),
    yaw: mix(a.yaw ?? 0, b.yaw ?? 0, u),
    size: mix(a.size ?? 1, b.size ?? 1, u),
    bones,
  };
}
/** Sheep do not gallop, they bounce. `p` = turns of the stride; gathered at three quarters, stretched at one quarter. */
export function leap(p: number, o: { size?: number; yaw?: number; x?: number; high?: number } = {}): Flight {
  const { size = SIZE, yaw = 14, x = 0, high = 1 } = o,
    a = p * TAU,
    s = Math.sin(a),
    c = Math.max(0, Math.cos(a)),
    back = Math.max(0, -Math.cos(a));
  return {
    at: [x, 0.02 + 0.24 * high * Math.max(0, Math.sin(a + 0.5))],
    pitch: 9 * high * Math.cos(a + 0.2),
    yaw,
    size,
    bones: {
      armR: [6 + 44 * s],
      armL: [2 + 40 * s],
      foreR: [-70 * c],
      foreL: [-58 * c],
      paw: [-30 * c],
      legR: [-2 - 38 * s],
      legL: [2 - 34 * s],
      shin: [-44 * back],
      foot: [46 * back],
      chest: [4 * s],
      neck: [-6 - 6 * s],
      neck2: [-4 - 4 * s],
      head: [6 + 8 * s],
      jaw: [-5],
      tail1: [24 * Math.sin(a - 0.8)],
      sash1: [26 * Math.sin(a - 1.2)],
      crest: [14 * Math.sin(a - 1)],
      ear: [0, 0, 26 * Math.sin(a - 0.9)],
    },
  };
}
/** On the hind legs, as sheep do before they mean it. Everything turns about the hips, so the hoofs stay where they are. */
export function rear(up: number, o: { x?: number; size?: number; yaw?: number; time?: number; call?: number } = {}): Flight {
  const { x = 0, size = SIZE, yaw = 24, time = 0, call = 0 } = o,
    pitch = 46 * up,
    c = Math.cos(pitch * RAD),
    s = Math.sin(pitch * RAD),
    w = Math.sin(time * 12);
  return {
    at: [x + (BEHIND * c + TALL * s - BEHIND) * size, (TALL - 0.05 * up + BEHIND * s - TALL * c) * size],
    pitch,
    yaw,
    size,
    bones: {
      leg: [22 * up - pitch],
      shin: [-32 * up],
      foot: [20 * up],
      armR: [44 * up + 8 * w * up],
      armL: [58 * up - 8 * w * up],
      fore: [-84 * up],
      paw: [-40 * up],
      neck: [-14 * up + 10 * call],
      neck2: [-4 * up + 14 * call],
      head: [-24 * up + 20 * call + 2 * call * Math.sin(time * 40)],
      jaw: [-4 - 26 * call],
      sash1: [16 * up + 14 * w * up],
      tail1: [20 * up],
      ear: [0, 0, -20 * call + 8 * w],
    },
  };
}
/** Stands and calls: the voice carries further than one would think. `k` = how loud. */
const calls = (k: number, time: number, size: number): Flight => ({
  ...rear(0, { size, time, call: k }),
  at: [0, 0.015 * k * Math.sin(time * 40)],
});
/** The super strike: one clap, a ewe, and then she only has to stand there and be proud of them. */
function flock(f: Parameters<NonNullable<Guise['pose']>>[0], time: number): Flight | null {
  const m = def(f).moves.super,
    n = f.t - m.startup,
    late = n - m.active;
  if (n < -5 || late > 7) return null;
  if (late > 0) return calls(0, time, mix(SIZE, 0.8, clamp((late - 3) / 4)));
  if (n < 7)
    return rear(ease(clamp((n + 5) / 6)) * (1 - ease(clamp((n - 3) / 4))), {
      time,
      call: clamp((n + 2) / 4),
      size: mix(0.62, SIZE, ease(clamp((n + 5) / 5))),
    });
  // calls again with every second one that has gone by, and hops for joy in between
  const [, gap] = m.flock!,
    u = (n - 7) / (gap * 2),
    hop = leap(u, { high: 0.7, x: 0 }),
    call = calls(Math.max(0, Math.sin(u * TAU)), time, SIZE);
  return blend(hop, call, 0.45 + 0.45 * Math.sin(u * TAU * 0.5) ** 2);
}
/** The finale: she calls once, and hops with every wave that comes past. */
function waves(t: number, time: number): Flight | null {
  if (t < TURN || t >= WOMAN) return null;
  const size = mix(0.62, 1.24, ease(clamp((t - TURN) / 6)));
  if (t < WAVES[0] - 6) {
    const up = ease(clamp((t - TURN) / 6)) * (1 - ease(clamp((t - TURN - 12) / 5)));
    return rear(up, { time, size, call: clamp((t - TURN - 4) / 4) * (1 - clamp((t - WAVES[0] + 9) / 3)) });
  }
  return leap((t - WAVES[0]) / (WAVES[1] - WAVES[0]) + 0.1, { size, yaw: 20 });
}

export const avatar: Guise = {
  sculpt: 'mokosha-ewe',
  pose: (f, scene, time) => {
    if (f.state === 'surging') return null;
    if (scene) return f.move === 'finale' ? waves(scene, time) : null;
    return f.state === 'attack' && f.move === 'super' ? flock(f, time) : null;
  },
  herd: [leap(0.75), leap(0.25)],
};
