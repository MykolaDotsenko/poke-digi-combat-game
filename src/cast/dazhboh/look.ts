import type { Look } from '../../render/look';
import type { Flight, Guise } from '../../render/avatar';
import { TAU, V, peak, type Smith } from '../../render/smith';
import { god } from '../../kin/god/look';
import { corners } from '../../kin/god/mouth';
import { BACK, KICK, MAN, TOSS, TURN } from './rules';
import { def } from '../../sim/fighter';

const clamp = (u: number) => Math.max(0, Math.min(1, u)),
  ease = (u: number) => u * u * (3 - 2 * u),
  mix = (a: number, b: number, u: number) => a + (b - a) * u,
  RAD = Math.PI / 180,
  SIZE = 1.2;
type Bones = Record<string, readonly [number, number?, number?]>;
/** Hips of the model: behind its middle, and above the floor, metres. */
const BEHIND = 0.62,
  TALL = 1.3;

/** Two moments of the horse, one turning into the other. */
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
    roll: mix(a.roll ?? 0, b.roll ?? 0, u),
    yaw: mix(a.yaw ?? 0, b.yaw ?? 0, u),
    size: mix(a.size ?? 1, b.size ?? 1, u),
    bones,
  };
}
/**
 * The gallop. `p` = turns of the stride. A hind foot, the other, a fore foot, the other, and a moment when nothing touches the floor.
 * A leg that travels forward is folded, one that carries is straight.
 */
export function gallop(p: number, o: { size?: number; yaw?: number; x?: number } = {}): Flight {
  const { size = SIZE, yaw = 12, x = 0.1 } = o,
    a = p * TAU,
    hind = (k: number): Bones => {
      const s = Math.sin(a + k),
        c = Math.max(0, Math.cos(a + k));
      return { leg: [4 + 34 * s], shin: [-14 * Math.max(0, s) - 46 * c], foot: [10 * Math.max(0, -s) * -1 + 50 * c] };
    },
    fore = (k: number): Bones => {
      const s = Math.sin(a + k),
        c = Math.max(0, Math.cos(a + k));
      return { arm: [8 + 40 * s + 10 * c], fore: [-78 * c], paw: [-34 * c - 14 * Math.max(0, -s)] };
    },
    side = (b: Bones, s: 'L' | 'R') => Object.fromEntries(Object.entries(b).map(([n, v]) => [n + s, v]));
  // gathered when the hind legs come under him, long when they have pushed
  const long = Math.sin(a + 2.6);
  return {
    at: [x, 0.05 + 0.075 * Math.sin(a + 0.6)],
    pitch: 5.5 * Math.sin(a - 0.7),
    yaw,
    size,
    bones: {
      ...side(hind(0), 'R'),
      ...side(hind(0.75), 'L'),
      ...side(fore(2.5), 'R'),
      ...side(fore(3.25), 'L'),
      chest: [-5 * long],
      neck: [-16 - 9 * long],
      neck2: [-6 - 6 * long],
      head: [16 + 7 * long],
      jaw: [-6],
      mane1: [-8 + 9 * Math.sin(a - 1)],
      mane2: [-12 + 11 * Math.sin(a - 1.4)],
      mane3: [-8 + 12 * Math.sin(a - 1.8)],
      tail1: [-30 + 10 * Math.sin(a - 1), 6 * Math.sin(a * 0.5)],
      tail2: [-26 + 12 * Math.sin(a - 1.7)],
      tail3: [-10 + 14 * Math.sin(a - 2.4)],
    },
  };
}
/** On the hind legs. Everything turns about the hips, so the hoofs stay where they are. `up` 1 = towering, `paw` = fore legs, -1 tucked .. 1 struck out. */
export function rear(up: number, paw: number, o: { x?: number; size?: number; yaw?: number; time?: number } = {}): Flight {
  const { x = -0.35, size = SIZE, yaw = 20, time = 0 } = o,
    pitch = 58 * up,
    c = Math.cos(pitch * RAD),
    s = Math.sin(pitch * RAD),
    out = clamp(paw),
    tuck = clamp(-paw),
    w = Math.sin(time * 13);
  return {
    at: [x + (BEHIND * c + TALL * s) * size - BEHIND * size, (TALL - 0.1 * up + BEHIND * s - TALL * c) * size],
    pitch,
    yaw,
    size,
    bones: {
      leg: [26 * up - pitch],
      shin: [-38 * up],
      foot: [22 * up],
      armR: [mix(34, 62, out) + 12 * tuck + 10 * w * (1 - out)],
      armL: [mix(48, 40, out) + 12 * tuck - 10 * w * (1 - out)],
      foreR: [mix(-84, -4, out) - 24 * tuck],
      foreL: [mix(-70, -22, out) - 34 * tuck],
      paw: [mix(-40, -6, out)],
      chest: [6 * up],
      neck: [-20 * up],
      neck2: [-10 * up],
      head: [-30 * up + 8 * out],
      jaw: [-24 * up],
      mane1: [-20 * up + 6 * w],
      mane2: [-26 * up + 8 * w],
      mane3: [-20 * up],
      tail1: [22 * up],
      tail2: [10 * up],
    },
  };
}
/** The super strike: he throws up his arms, there is a horse on its hind legs, it comes down, and the ring is not long enough for it. */
function gone(f: Parameters<NonNullable<Guise['pose']>>[0], time: number): Flight | null {
  const m = def(f).moves.super,
    n = f.t - m.startup,
    late = n - m.active;
  if (n < -9 || late > 9) return null;
  if (n < 0) {
    const grow = ease(clamp((n + 9) / 5)),
      up = n < -2 ? ease(clamp((n + 9) / 6)) : 1 - 0.75 * ease(clamp((n + 3) / 3));
    return { ...rear(up, n < -3 ? 0 : 1, { time }), size: mix(0.72, SIZE, grow) };
  }
  const go = gallop(n / 25 + 0.15);
  if (n < 5) return blend(rear(0.2, 1, { time }), go, ease(n / 5));
  if (late <= 0) return go;
  // brakes with everything he has, and stands up from it
  return blend(
    go,
    rear(0.42 * Math.sin(clamp(late / 9) * Math.PI), -0.4, { x: 0.05, time, size: mix(SIZE, 0.95, clamp((late - 5) / 4)) }),
    ease(clamp(late / 4)),
  );
}
/** The finale: there, back again, and hoofs under the chin. */
function rounds(t: number, time: number): Flight | null {
  if (t < TURN || t >= MAN) return null;
  const big = 1.26,
    run = gallop((t - TURN) / 21, { size: big });
  if (t < TURN + 8) {
    const up = rear(ease(clamp((t - TURN) / 5)), 0, { time, size: mix(0.75, big, ease(clamp((t - TURN) / 5))) });
    return t < TURN + 4 ? up : blend(up, run, ease((t - TURN - 4) / 4));
  }
  // He turns with his face to us: the nose passes the camera while the side changes.
  const swing = Math.max(clamp(1 - Math.abs(t - BACK) / 5), clamp(1 - Math.abs(t - 94) / 4)),
    spun = rear(0.45 * swing, -0.5, { time, size: big, yaw: 88 * swing });
  if (t < 95) return swing ? { ...blend(run, spun, swing), yaw: mix(12, 88, ease(swing)) } : run;
  const k = clamp((t - 95) / 6),
    hit = clamp((t - KICK + 3) / 3),
    tall = rear(mix(0.5 + 0.5 * ease(k), 1.12, hit), mix(-1, 1, hit ** 2), { x: -0.2 + 0.25 * hit, time, size: big });
  return { ...tall, yaw: mix(80, 24, ease(k)) };
}

/** Sunrise worked in gold: rays over the brow, a disc on the chest, wheat on the arms. */
function regalia(s: Smith) {
  for (const S of ['L', 'R'] as const) {
    const z = S === 'L' ? -1 : 1;
    for (const [bone, to, out, near] of [
      ['fore' + S, 'hand' + S, (-z * Math.PI) / 2, ['fore' + S]],
      ['shin' + S, 'foot' + S, 0, ['shin' + S, 'foot' + S]],
    ] as const) {
      const g = s.cuff({
        bone,
        near: [...near],
        from: s.bone(bone),
        to: s.bone(to),
        t: [0.24, 0.88],
        pad: 0.014,
        flare: [0.026, 0.006],
        top: peak(out, 5, 0.07),
        reach: 0.24,
      })(0.5, out, 0.012);
      s.gem(bone, g.p, g.n, 0.028, 1.5);
    }
  }
  // The sun over the heart: twelve rays, every other one long.
  const chest = s.bone('chest'),
    c = V(chest.x, chest.y + 0.03, 0),
    front = s.surface(c, V(1, 0, 0), ['chest', 'spine'], 0.985),
    P = V(c.x + front + 0.014, c.y, 0),
    n = V(1, 0.14, 0).normalize();
  s.boss('chest', P, n, 0.062, 0.032);
  s.gem('chest', P.clone().addScaledVector(n, 0.032), n, 0.05);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU,
      way = V(-0.06 * Math.cos(a), Math.cos(a), Math.sin(a));
    s.spike('chest', P.clone().addScaledVector(way, 0.066), way, i % 2 ? 0.055 : 0.1, 0.018, n, 0.5, 0.2);
  }
  s.wire(
    'chest',
    Array.from({ length: 41 }, (_, i) => {
      const a = (i / 40) * TAU;
      return P.clone().add(V(-0.02 - 0.03 * Math.abs(Math.sin(a)), Math.cos(a) * 0.185, Math.sin(a) * 0.185));
    }),
    0.011,
  );
  // Nine rays of a crown, the middle ones highest.
  const head = s.bone('head'),
    top = head.clone().add(V(0, 0.13, 0));
  for (let i = 0; i < 9; i++) {
    const u = (i - 4) / 4,
      d = V(0.34 - Math.abs(u) * 0.34, 0.68 - Math.abs(u) * 0.26, Math.sin(u * 1.35)).normalize(),
      r = s.surface(top, d, ['head', 'hair1', 'crest'], 0.97, 0.42) || 0.16,
      root = top.clone().addScaledVector(d, r - 0.012),
      way = V(0.05 - 0.2 * Math.abs(u), 1, Math.sin(u * 1.1) * 0.9).normalize();
    s.spike('head', root, way, i % 2 ? 0.1 : 0.2 - Math.abs(u) * 0.06, 0.022, V(1, 0.2, 0), 0.4, 0.25);
    if (i % 2 === 0) s.gem('head', root.clone().add(V(0.012, 0, 0)), V(1, 0.2, 0).normalize(), 0.015);
  }
}

const look: Partial<Look> = {
  limbs: { arm: 1.13, leg: 1.13, all: 1.09 },
  face: {
    cub: { eye: { at: [0.188, 0.573, 0.064], aside: 24, bulge: 0.03, size: [0.042, 0.04], lid: [0.92, 0.6, 0.3] }, muscles: [] },
    body: {
      eye: { at: [0.1708, 2.3229, 0.0613], aside: 23, size: [0.0465, 0.0425], lid: [1.16, 0.62, 0.4] },
      muscles: [
        {
          name: 'brow',
          on: 'head',
          at: [0.186, 2.384, 0.056],
          reach: [0.075, 0.038, 0.075],
          does: { tilt: [0.003, -0.007, -0.003, -12], wide: [0, 0.015, 0] },
        },
        ...corners([0.186, 2.2305, 0.041]),
      ],
    },
    nano: {
      eye: { at: [0.1708, 2.3229, 0.0613], aside: 23, size: [0.0465, 0.0425], lid: [1.16, 0.62, 0.4] },
      muscles: corners([0.186, 2.2305, 0.041]),
    },
    temper: {
      calm: { up: 0.27, low: 0.1, tilt: 0.05, smile: 0.4 },
      keen: { up: 0.24, low: 0.16, tilt: 0.35, smile: 0.35 },
      strike: { up: 0.24, low: 0.2, tilt: 0.85 },
      awe: { wide: 1, tilt: -0.3, gape: 7 },
      glad: { up: 0.34, low: 0.5, smile: 1, gape: 9 },
      proud: { up: 0.3, low: 0.2, tilt: 0.05, smile: 1 },
    },
  },
  body: {
    ...god.body,
    loose: [
      { bones: ['cloth1', 'cloth2'], pull: 0.09, keep: 0.82, weight: 0.0044, bend: 0.7, floor: true },
      { bones: ['hair1', 'hair2'], pull: 0.18, keep: 0.78, weight: 0.002, bend: 0.6 },
      { bones: ['sash1', 'sash2'], pull: 0.1, keep: 0.84, weight: 0.0036, bend: 0.9 },
      { bones: ['wispL'], pull: 0.26, keep: 0.74, weight: 0.001, bend: 0.5 },
      { bones: ['wispR'], pull: 0.26, keep: 0.74, weight: 0.001, bend: 0.5 },
    ],
    breath: 3.1,
    stride: 5.4,
    tumble: 34,
    land: 0.05,
    hide: 0.13,
    float: 1,
    cape: false,
    tool: {
      bones: 'spear',
      ends: [0.84, 1.18],
      off: 'shield',
      gone: (f, scene) => f.move === 'finale' && scene >= TOSS,
      reach: {
        light: 0.3,
        light2: 0.7,
        heavy: 0.95,
        low: 0.75,
        sweep: 0.9,
        airLight: 0.7,
        airHeavy: 0.85,
        crown: 0.85,
        lunge: 0.95,
        elbow: 0.25,
        hook: 0.75,
        trick: 0.2,
        rise: 0.8,
      },
    },
    clasp: [{ limb: 'armF', to: 'hips', when: [4, 9, 34, 38] }],
  },
  avatar: {
    sculpt: 'dazhboh-horse',
    pose: (f, scene, time) => {
      if (f.state === 'surging') return null;
      if (scene) return f.move === 'finale' ? rounds(scene, time) : null;
      return f.state === 'attack' && f.move === 'super' ? gone(f, time) : null;
    },
  },
  echo: { dark: [0.06, 0.03, 0.05], pale: [0.46, 0.38, 0.34], glow: [1, 0.78, 0.3], rim: 0.9 },
  gold: { deep: [0.66, 0.33, 0.05], bright: [1, 0.84, 0.36], engraving: 'wave' },
  jewel: { low: [0.9, 0.24, 0.12], high: [1, 0.8, 0.36] },
  // His coat at noon: from the red of a morning to the white of midday.
  mantle: [
    [0.72, 0.1, 0.06],
    [1, 0.72, 0.26],
  ],
  // Corn against peach: in golden light the two would run into one.
  tones: { hair: [0.62, 0.6, 0.24], skin: [1.0, 1.06, 1.18] },
  halo: { rays: 'sun', heart: [1, 0.97, 0.78], rim: [1, 0.7, 0.16] },
  // Rays rather than feathers: narrow, straight, each with a white heart.
  wings: {
    kind: 'feather',
    rows: [
      { n: 11, len: (i) => (Math.round(i * 10) % 2 ? 0.72 : 1.12) * (0.72 + 0.38 * Math.sin((0.12 + i * 0.7) * Math.PI)), w: 0.085 },
      { n: 9, len: (i) => 0.44 + 0.3 * i, w: 0.08 },
      { n: 6, len: (i) => 0.26 + 0.18 * i, w: 0.075 },
    ],
    sky: [
      [1, 0.98, 0.82],
      [1, 0.8, 0.28],
      [1, 0.42, 0.12],
    ],
    shaft: [1, 1, 0.94],
    ribbons: true,
  },
  regalia,
};
export default look;
