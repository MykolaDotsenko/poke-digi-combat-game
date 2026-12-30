import { corners } from '../../kin/god/mouth';
import type { Look } from '../../render/look';
import type { Flight, Guise } from '../../render/avatar';
import { TAU, V, peak, type Smith } from '../../render/smith';
import { god } from '../../kin/god/look';
import { DOWN, PAWS, TURN } from './rules';
import { def } from '../../sim/fighter';
import { MM } from '../../render/units';

const clamp = (u: number) => Math.max(0, Math.min(1, u)),
  ease = (u: number) => u * u * (3 - 2 * u),
  mix = (a: number, b: number, u: number) => a + (b - a) * u,
  RAD = Math.PI / 180;
type Bones = Record<string, readonly [number, number?, number?]>;

/**
 * The bear on its hind legs. Everything turns about the hips, so the feet stay where they are; `up` 0 = on all fours, 1 = towering.
 * `lean` adds to the trunk, `knee` bends the legs, `x` moves the hips, metres.
 */
export function rear(
  up: number,
  bones: Bones,
  o: { x?: number; lean?: number; knee?: number; size?: number; roll?: number; yaw?: number; y?: number } = {},
): Flight {
  const { x = -0.35, lean = 0, knee = 8, size = 1.22, y = 0 } = o,
    pitch = 64 * up + lean,
    c = Math.cos(pitch * RAD),
    s = Math.sin(pitch * RAD),
    // hips in the model: 0.62 behind its middle, 0.95 high
    tall = 0.95 - 0.004 * knee;
  return {
    at: [x + (0.62 * c + 0.95 * s) * size, y + (tall + 0.62 * s - 0.95 * c) * size],
    pitch,
    size,
    roll: o.roll,
    yaw: o.yaw ?? 26,
    bones: { leg: [knee - pitch], shin: [-1.6 * knee], foot: [0.6 * knee], ...bones },
  };
}
/** One paw comes over and down across the body; the other waits beside the ear. `k` -1 raised .. 0 lands .. 1 through. `s` = which paw. */
function maul(k: number, s: 'L' | 'R', x: number): Flight {
  const o = s === 'R' ? 'L' : 'R',
    side = s === 'R' ? 1 : -1,
    back = ease(clamp(-k)),
    thru = 1 - (1 - clamp(k + 0.35)) ** 3;
  return rear(
    mix(1.02, 0.66, thru * (1 - back)),
    {
      ['arm' + s]: [mix(mix(150, 40, thru), 168, back), side * mix(-24, 30, thru), side * 20 * back],
      ['fore' + s]: [mix(mix(20, 6, thru), 34, back)],
      ['paw' + s]: [mix(-40, 24, back)],
      ['arm' + o]: [mix(58, 78, thru), side * -12],
      ['fore' + o]: [58],
      ['paw' + o]: [10],
      chest: [mix(-10, 8, back), side * mix(22, -24, back)],
      neck: [mix(-26, -34, back), side * -10],
      head: [mix(-20, -30, back)],
      jaw: [mix(-34, -14, back)],
      beard: [mix(14, -10, back)],
    },
    { x, knee: mix(16, 6, back), roll: side * mix(-10, 10, back) },
  );
}
/** Both paws together, and all of the bear behind them. `k` -1 .. 0 lands .. 1. */
function slam(k: number, x: number): Flight {
  const back = ease(clamp(-k)),
    down = 1 - (1 - clamp(k + 0.5)) ** 2;
  return rear(
    mix(mix(1, 0.05, down), 1.22, back),
    {
      arm: [mix(mix(120, 34, down), 176, back), mix(0, 14, back)],
      fore: [mix(4, 40, back)],
      paw: [mix(-34, 20, back)],
      chest: [mix(-14, 14, back)],
      neck: [mix(4, -30, back)],
      head: [mix(-6, -24, back)],
      jaw: [mix(-40, -20, back)],
      beard: [mix(16, -14, back)],
    },
    { x: x + 0.2 * down, knee: mix(20, 2, back) },
  );
}
export const looming = (time: number): Bones => ({
  arm: [66 + 4 * Math.sin(time * 5), -12],
  fore: [46],
  paw: [-14],
  neck: [-32],
  head: [-26 + 3 * Math.sin(time * 5)],
  jaw: [-38],
  beard: [6],
});
/** The super strike: he drops his staff, there is a bear, and it has two paws. */
function strike(f: Parameters<NonNullable<Guise['pose']>>[0], time: number): Flight | null {
  const m = def(f).moves.super,
    n = f.t - m.startup,
    beat = m.multi![1];
  if (n < -5 || n > m.active + 12) return null;
  if (n > m.active)
    return rear(
      mix(0.1, 0, clamp((n - m.active) / 6)),
      { neck: [-4], head: [-6], jaw: [-10] },
      { x: -0.1, size: mix(1.22, 0.95, clamp((n - m.active - 6) / 6)) },
    );
  if (!f.touched && n < 1) {
    const k = ease(clamp((n + 5) / 5));
    return { ...maul(mix(-1, -0.35, clamp(n + 1)), 'R', -0.2), size: mix(0.7, 1.22, k) };
  }
  // before the first touch it swings at the air in the same time
  const hits = f.touched ? f.nth : Math.floor(n / beat) + 1,
    after = f.touched ? f.t - f.lastHit : n % beat,
    x = -0.2 + 0.1 * hits;
  if (hits >= 3) return slam(clamp(after / 5), x);
  if (after < 9) return maul(clamp(after / 5), hits % 2 ? 'R' : 'L', x);
  const k = -1 + 0.55 * clamp((after - 14) / (beat - 14)) ** 2,
    next = hits === 2 ? slam(k, x) : maul(k, hits % 2 ? 'L' : 'R', x),
    was = maul(1, hits % 2 ? 'R' : 'L', x),
    u = ease(clamp((after - 9) / 5));
  return u >= 1 ? next : blend(was, next, u);
}
/** Between two moments of the bear. */
function blend(a: Flight, b: Flight, u: number): Flight {
  const bones: Record<string, readonly [number, number, number]> = {},
    wide = (o: Bones) => {
      const all: Record<string, readonly [number, number, number]> = {};
      for (const [n, [z, y = 0, x = 0]] of Object.entries(o)) {
        if (/^(arm|fore|paw|leg|shin|foot)$/.test(n)) {
          all[n + 'R'] = [z, y, x];
          all[n + 'L'] = [z, -y, -x];
        } else all[n] = [z, y, x];
      }
      return all;
    },
    p = wide(a.bones),
    q = wide(b.bones);
  for (const n of new Set([...Object.keys(p), ...Object.keys(q)])) {
    const s = p[n] ?? [0, 0, 0],
      t = q[n] ?? [0, 0, 0];
    bones[n] = [mix(s[0], t[0], u), mix(s[1], t[1], u), mix(s[2], t[2], u)];
  }
  return {
    at: [mix(a.at[0], b.at[0], u), mix(a.at[1], b.at[1], u)],
    pitch: mix(a.pitch, b.pitch, u),
    roll: mix(a.roll ?? 0, b.roll ?? 0, u),
    yaw: mix(a.yaw ?? 0, b.yaw ?? 0, u),
    size: mix(a.size ?? 1, b.size ?? 1, u),
    bones,
  };
}
/** Out of the sky, belly first, with everything he has eaten since spring. */
function drop(f: Parameters<NonNullable<Guise['pose']>>[0], time: number): Flight | null {
  const m = def(f).moves.comet,
    flat = (y: number, squash: number): Flight => ({
      at: [0.1, y],
      pitch: -14 + 10 * squash,
      yaw: 34,
      roll: -8 * (1 - squash),
      size: 1.2,
      bones: {
        arm: [70 + 8 * Math.sin(time * 22) * (1 - squash), 34],
        fore: [14],
        paw: [-20],
        leg: [-72, 24],
        shin: [10],
        foot: [-40],
        neck: [10],
        head: [6 - 10 * squash],
        jaw: [-36],
        beard: [-50 * (1 - squash)],
      },
    });
  if (f.move === 'crater') {
    if (f.t > 22) return null;
    const k = clamp((f.t - 12) / 9),
      lie = flat(-0.62 + 0.12 * Math.abs(Math.sin(f.t * 0.5)) * Math.exp(-f.t / 5), 1);
    return k ? blend(lie, rear(0.05, { neck: [-6], head: [-8] }, { x: -0.4, size: 1.1 }), ease(k)) : lie;
  }
  if (f.t < m.startup - 4) return null;
  return { ...flat(f.y * MM - 0.1, 0), size: 0.7 + 0.5 * clamp((f.t - m.startup + 4) / 5) };
}
/** His part of the finale: it comes out of the fog without any hurry. */
function hunt(t: number, time: number): Flight | null {
  if (t < TURN || t > DOWN + 5) return null;
  const [a, b] = PAWS;
  if (t < a - 14) {
    // on all fours, and then up, and up
    const u = ease(clamp((t - TURN - 6) / 12)),
      step = Math.sin(time * 9);
    return {
      ...rear(u, u > 0.4 ? looming(time) : { neck: [6], head: [4], jaw: [-20], armR: [14 * step], armL: [-14 * step], beard: [4 * step] }, {
        x: -0.3,
        size: 1.34,
      }),
      size: mix(0.8, 1.34, clamp((t - TURN) / 5)),
    };
  }
  if (t < a + 8) return { ...maul(t < a ? -clamp((a - t) / 4) : clamp((t - a) / 5), 'R', -0.2), size: 1.34 };
  if (t < b + 8) return { ...maul(t < b ? -clamp((b - t) / 4) : clamp((t - b) / 5), 'L', -0.1), size: 1.34 };
  return { ...slam(t < DOWN ? -clamp((DOWN - t) / 5) : clamp((t - DOWN) / 5), 0), size: 1.34 };
}

/** Copper of old bridles, amber, and horns that are mostly branches. */
function regalia(s: Smith) {
  for (const S of ['L', 'R'] as const) {
    const z = S === 'L' ? -1 : 1;
    for (const [bone, to, out] of [
      ['fore' + S, 'hand' + S, (-z * Math.PI) / 2],
      ['shin' + S, 'foot' + S, 0],
    ] as const) {
      const g = s.cuff({
        bone,
        near: [bone],
        from: s.bone(bone),
        to: s.bone(to),
        t: [0.28, 0.88],
        pad: 0.018,
        flare: [0.026, 0.008],
        top: peak(out, 2, 0.06),
        reach: 0.24,
      })(0.55, out, 0.012);
      s.gem(bone, g.p, g.n, 0.032, 1.3);
    }
  }
  // Over the heart the track of a bear: a pad and five toes, all amber.
  const chest = s.bone('chest'),
    c = V(chest.x, chest.y + 0.02, 0),
    front = s.surface(c, V(1, 0, 0), ['chest', 'spine'], 0.985),
    P = V(c.x + front + 0.014, c.y, 0),
    n = V(1, 0.14, 0).normalize();
  s.boss('chest', P, n, 0.055, 0.03);
  s.gem('chest', P.clone().addScaledVector(n, 0.03), n, 0.046);
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.52,
      q = P.clone().add(V(-0.02 * Math.abs(i - 2), 0.115 * Math.cos(a), 0.125 * Math.sin(a)));
    s.boss('chest', q, n, 0.024, 0.02);
    s.gem('chest', q.clone().addScaledVector(n, 0.02), n, 0.02);
  }
  s.wire(
    'chest',
    Array.from({ length: 33 }, (_, i) => {
      const a = (i / 32) * TAU;
      return P.clone().add(V(-0.02 - 0.03 * Math.abs(Math.sin(a)), Math.cos(a) * 0.18 + 0.02, Math.sin(a) * 0.18));
    }),
    0.01,
  );
  // Antlers of light metal: two stems, three tines each.
  const head = s.bone('head'),
    top = head.clone().add(V(0, 0.16, 0));
  for (const z of [-1, 1]) {
    const d = V(-0.1, 0.8, z * 0.6).normalize(),
      r = s.surface(top, d, ['head', 'hair1', 'crest'], 0.97, 0.5) || 0.18,
      root = top.clone().addScaledVector(d, r - 0.02),
      stem = Array.from({ length: 12 }, (_, i) => {
        const u = i / 11;
        return root.clone().add(V(-0.1 * u + 0.1 * u * u, 0.36 * u, z * (0.2 * u - 0.05 * u * u)));
      });
    s.wire('head', stem, 0.014);
    for (const [i, len] of [
      [4, 0.13],
      [7, 0.15],
      [11, 0.13],
    ])
      s.spike('head', stem[i], V(0.7, 0.7, z * (i === 11 ? 0.5 : 0.15)).normalize(), len, 0.02, V(1, 0.2, 0), 0.4, 0.3);
    s.gem('head', stem[2].clone().add(V(0.014, 0, 0)), V(1, 0.1, 0).normalize(), 0.018);
  }
}

const look: Partial<Look> = {
  limbs: { arm: 1.12, leg: 1.1, all: 1.09 },
  face: {
    cub: { eye: { at: [0.186, 0.563, 0.066], aside: 24, bulge: 0.03, size: [0.04, 0.037], lid: [0.42, 0.24, 0.12] }, muscles: [] },
    body: {
      eye: { at: [0.1734, 2.2198, 0.0622], aside: 23, size: [0.044, 0.0375], lid: [1.05, 0.5, 0.32] },
      muscles: [
        {
          name: 'brow',
          on: 'head',
          at: [0.192, 2.28, 0.058],
          reach: [0.08, 0.042, 0.08],
          does: { tilt: [0.004, -0.008, -0.004, -14], wide: [0, 0.015, 0] },
        },
        ...corners([0.187, 2.1314, 0.0353]),
      ],
    },
    nano: {
      eye: { at: [0.1734, 2.2198, 0.0622], aside: 23, size: [0.044, 0.0375], lid: [1.05, 0.5, 0.32] },
      muscles: corners([0.187, 2.1314, 0.0353]),
    },
    temper: {
      calm: { up: 0.36, low: 0.12, tilt: 0.1 },
      keen: { up: 0.34, low: 0.3, tilt: 0.3, smile: 0.3 },
      strike: { up: 0.28, low: 0.2, tilt: 0.8 },
      awe: { wide: 0.7, tilt: -0.2, gape: 5 },
      glad: { up: 0.5, low: 0.55, smile: 1, gape: 6 },
      proud: { up: 0.46, low: 0.34, tilt: 0.1, smile: 0.8 },
    },
  },
  body: {
    ...god.body,
    loose: [
      { bones: ['cloth1', 'cloth2', 'cloth3'], pull: 0.085, keep: 0.76, weight: 0.0078, bend: 0.42, floor: true },
      { bones: ['beard1', 'beard2', 'beard3'], pull: 0.12, keep: 0.8, weight: 0.0036, bend: 0.7 },
      { bones: ['hair1', 'hair2'], pull: 0.16, keep: 0.78, weight: 0.002, bend: 0.4 },
      { bones: ['sash1', 'sash2'], pull: 0.08, keep: 0.84, weight: 0.004, bend: 0.9 },
      { bones: ['wispL'], pull: 0.2, keep: 0.78, weight: 0.003, bend: 0.5 },
      { bones: ['wispR'], pull: 0.2, keep: 0.78, weight: 0.003, bend: 0.5 },
    ],
    breath: 2.1,
    stride: 6.2,
    land: 0.09,
    hide: 0.17,
    float: 0.8,
    tool: {
      bones: 'staff',
      ends: [0.96, 0.92],
      reach: {
        light2: 0.45,
        heavy: 0.6,
        low: 0.5,
        sweep: 0.6,
        airLight: 0.5,
        airHeavy: 0.6,
        crown: 0.6,
        lunge: 0.6,
        elbow: -0.2,
        hook: 0.55,
        rise: 0.5,
      },
    },
    crest: [-0.06, 0.24, 0.12],
    clasp: [
      { limb: 'armF', to: 'chest', when: [3, 9, 30, 35] },
      { limb: 'armN', to: 'hips', when: [12, 18, 28, 33] },
    ],
  },
  avatar: {
    sculpt: 'veles-bear',
    pose: (f, scene, time) => {
      if (f.state === 'surging') return null;
      if (scene) return hunt(scene, time);
      if (f.state !== 'attack') return null;
      return f.move === 'super' ? strike(f, time) : f.move === 'comet' || f.move === 'crater' ? drop(f, time) : null;
    },
  },
  echo: { dark: [0.02, 0.04, 0.03], pale: [0.3, 0.38, 0.3], glow: [0.7, 1, 0.35], rim: 0.9 },
  gold: { deep: [0.42, 0.17, 0.07], bright: [0.98, 0.66, 0.36], engraving: 'net' },
  jewel: { low: [0.12, 0.42, 0.06], high: [0.72, 1, 0.34] },
  halo: { rays: 'boughs', heart: [0.92, 1, 0.7], rim: [0.52, 0.84, 0.24] },
  // Not a bird's: branches with leaves of light on them.
  wings: {
    kind: 'feather',
    rows: [
      { n: 9, len: (i) => 0.7 + 0.5 * Math.sin((0.2 + i * 0.66) * Math.PI), w: 0.15 },
      { n: 8, len: (i) => 0.46 + 0.3 * i, w: 0.13 },
      { n: 6, len: (i) => 0.28 + 0.18 * i, w: 0.1 },
    ],
    sky: [
      [0.96, 1, 0.78],
      [0.62, 0.92, 0.28],
      [0.1, 0.42, 0.26],
    ],
    shaft: [0.94, 0.8, 0.5],
    ribbons: true,
  },
  regalia,
};
export default look;
