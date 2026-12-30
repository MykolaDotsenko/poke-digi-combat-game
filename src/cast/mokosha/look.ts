import type { Look } from '../../render/look';
import { TAU, V, peak, type Smith } from '../../render/smith';
import { corners } from '../../kin/god/mouth';
import { god } from '../../kin/god/look';
import { def, moveOf } from '../../sim/fighter';
import type { Fighter } from '../../sim/types';
import { KNOT, LOOPS, SPIN, TURN } from './rules';
import { avatar } from './ewe';

/** How far ahead of the hand the spindle goes on its thread, metres, by move. */
const FAR: Partial<Record<string, number>> = {
  heavy: 1.15,
  hook: 0.85,
  sweep: 0.85,
  airHeavy: 0.75,
  crown: 0.8,
  lift: 0.7,
  whirl: 0.85,
  trick: 1.45,
};
const clamp = (u: number) => Math.max(0, Math.min(1, u));
/** Thrown in five ticks, a breath at the end of the thread, and wound up again. */
function thrown(f: Fighter, scene: number) {
  if (scene) {
    if (f.move !== 'finale' || scene >= TURN) return 0;
    const near = LOOPS.reduce((a, b) => (Math.abs(b - scene) < Math.abs(a - scene) ? b : a)),
      u = scene - near;
    return scene < SPIN ? 0.8 * clamp((u + 5) / 4) * (1 - clamp((u - 3) / 4)) : 0;
  }
  const m = moveOf(f),
    far = m && FAR[m.id];
  if (!m || !far) return 0;
  const n = f.t - m.startup;
  return far * clamp((n + 5) / 5) ** 1.6 * (1 - clamp((n - m.active) / 8) ** 2);
}

/** Her sign: a sown field, four squares in a square on its corner, and the threads that hold it. */
function regalia(s: Smith) {
  for (const S of ['L', 'R'] as const) {
    const z = S === 'L' ? -1 : 1,
      out = (-z * Math.PI) / 2,
      cuff = s.cuff({
        bone: 'fore' + S,
        near: ['fore' + S],
        from: s.bone('fore' + S),
        to: s.bone('hand' + S),
        t: [0.42, 0.92],
        pad: 0.016,
        flare: [0.03, 0.008],
        top: peak(out, 4, 0.05),
        reach: 0.26,
      })(0.5, out, 0.012);
    s.gem('fore' + S, cuff.p, cuff.n, 0.026, 1.5);
  }
  const chest = s.bone('chest'),
    c = V(chest.x, chest.y + 0.03, 0),
    front = s.surface(c, V(1, 0, 0), ['chest', 'spine'], 0.985),
    P = V(c.x + front + 0.016, c.y, 0),
    n = V(1, 0.14, 0).normalize(),
    at = (y: number, z: number) => P.clone().add(V(-0.05 * (Math.abs(y) + Math.abs(z)), y, z));
  s.boss('chest', P, n, 0.036, 0.026);
  s.gem('chest', P.clone().addScaledVector(n, 0.026), n, 0.032);
  for (const [r, w] of [
    [0.1, 0.012],
    [0.17, 0.009],
  ])
    s.wire('chest', [at(r, 0), at(0, r), at(-r, 0), at(0, -r), at(r, 0)], w);
  for (const [y, z] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]) {
    s.gem('chest', at(y * 0.062, z * 0.062), n, 0.014);
    s.spike('chest', at(y * 0.17, z * 0.17), V(-0.1, y, z).normalize(), 0.07, 0.014, n, 0.5, 0.25);
  }
  // Seven spindles of a crown, the middle one highest, and one thread through all of them.
  const head = s.bone('head'),
    top = head.clone().add(V(0, 0.13, 0)),
    tips: ReturnType<typeof V>[] = [];
  for (let i = 0; i < 7; i++) {
    const u = (i - 3) / 3,
      d = V(0.3 - Math.abs(u) * 0.3, 0.7 - Math.abs(u) * 0.26, Math.sin(u * 1.3)).normalize(),
      r = s.surface(top, d, ['head', 'hair1', 'crest'], 0.97, 0.42) || 0.16,
      root = top.clone().addScaledVector(d, r - 0.012),
      way = V(0.02 - 0.16 * Math.abs(u), 1, Math.sin(u * 1.1) * 0.8).normalize(),
      long = 0.2 - Math.abs(u) * 0.07;
    s.spike('head', root, way, long, 0.019, V(1, 0.2, 0), 0.8, 0.5);
    const mid = root
      .clone()
      .addScaledVector(way, long * 0.5)
      .add(V(0.012, 0, 0));
    s.gem('head', mid, V(1, 0.2, 0).normalize(), 0.013);
    tips.push(mid);
  }
  s.wire('head', tips, 0.006);
  // and a ring of the whole thing behind the shoulders
  s.wire(
    'chest',
    Array.from({ length: 41 }, (_, i) => {
      const a = (i / 40) * TAU,
        k = 0.235 * (1 + 0.05 * Math.cos(a * 4));
      return P.clone().add(V(-0.03 - 0.05 * Math.abs(Math.sin(a)), Math.cos(a) * k, Math.sin(a) * k));
    }),
    0.007,
  );
}

const look: Partial<Look> = {
  limbs: { arm: 1.13, leg: 1.1, all: 1.05 },
  toon: { head: 1.15, hand: 1.18, foot: 1.06 },
  face: {
    cub: { eye: { at: [0.18, 0.56, 0.066], aside: 24, bulge: 0.03, size: [0.044, 0.042], lid: [0.9, 0.56, 0.36] }, muscles: [] },
    body: {
      eye: { at: [0.1557, 2.1719, 0.0556], aside: 23, size: [0.0475, 0.0445], lid: [1.1, 0.72, 0.5] },
      muscles: [
        {
          name: 'brow',
          on: 'head',
          at: [0.169, 2.231, 0.051],
          reach: [0.07, 0.036, 0.07],
          does: { tilt: [0.003, -0.006, -0.003, -10], wide: [0, 0.013, 0] },
        },
        ...corners([0.169, 2.0875, 0.028]),
      ],
    },
    nano: {
      eye: { at: [0.1557, 2.1719, 0.0556], aside: 23, size: [0.0475, 0.0445], lid: [1.1, 0.72, 0.5] },
      muscles: corners([0.169, 2.0875, 0.028]),
    },
    temper: {
      calm: { up: 0.38, low: 0.1, tilt: 0, smile: 0.3 },
      keen: { up: 0.32, low: 0.16, tilt: 0.2, smile: 0.15 },
      strike: { up: 0.28, low: 0.2, tilt: 0.7 },
      awe: { wide: 0.8, tilt: -0.3, gape: 5 },
      glad: { up: 0.42, low: 0.46, smile: 0.9, gape: 4 },
      proud: { up: 0.46, low: 0.2, smile: 0.7 },
    },
  },
  body: {
    ...god.body,
    loose: [
      { bones: ['hair1', 'hair2', 'cloth1', 'cloth2', 'cloth3'], pull: 0.12, keep: 0.84, weight: 0.0034, bend: 0.8, floor: true },
      { bones: ['sash1', 'sash2'], pull: 0.12, keep: 0.82, weight: 0.0036, bend: 0.8 },
      { bones: ['wispL'], pull: 0.26, keep: 0.76, weight: 0.0014, bend: 0.5 },
      { bones: ['wispR'], pull: 0.26, keep: 0.76, weight: 0.0014, bend: 0.5 },
    ],
    breath: 2.2,
    stride: 6,
    tumble: 32,
    land: 0.04,
    hide: 0.12,
    float: 1,
    cape: false,
    tool: {
      bones: 'spindle',
      ends: [0.42, 0.92],
      off: 'clew',
      round: true,
      yarn: true,
      fly: thrown,
      gone: (f, scene) =>
        (f.state === 'attack' && f.move === 'shot' && f.t >= def(f).moves.shot.startup && f.t < def(f).moves.shot.startup + 17) ||
        (f.move === 'finale' && scene >= KNOT),
      reach: {
        light: 0.24,
        light2: 0.55,
        low: 0.5,
        airLight: 0.45,
        lunge: 0.7,
        elbow: 0.24,
        rise: 0.6,
        ...(FAR as Record<string, number>),
      },
    },
    clasp: [],
  },
  avatar,
  echo: { dark: [0.07, 0.03, 0.05], pale: [0.46, 0.36, 0.38], glow: [1, 0.5, 0.52], rim: 0.9 },
  gold: { deep: [0.62, 0.3, 0.1], bright: [1, 0.86, 0.56], engraving: 'net' },
  jewel: { low: [0.7, 0.04, 0.14], high: [1, 0.5, 0.52] },
  // Her linen when all the threads are lit: from cherries to the white of morning.
  mantle: [
    [0.62, 0.06, 0.16],
    [1, 0.62, 0.52],
  ],
  halo: { rays: 'loom', heart: [1, 0.94, 0.84], rim: [1, 0.36, 0.42] },
  // Threads drawn tight between two fingers: narrow, each of its own length.
  wings: {
    kind: 'feather',
    rows: [
      { n: 13, len: (i) => (0.8 + 0.12 * (Math.round(i * 12) % 3)) * (0.66 + 0.44 * Math.sin((0.12 + i * 0.7) * Math.PI)), w: 0.06 },
      { n: 10, len: (i) => 0.46 + 0.28 * i, w: 0.06 },
      { n: 7, len: (i) => 0.26 + 0.18 * i, w: 0.06 },
    ],
    sky: [
      [1, 0.96, 0.88],
      [1, 0.44, 0.46],
      [0.9, 0.12, 0.26],
    ],
    shaft: [1, 0.9, 0.62],
    ribbons: true,
  },
  regalia,
};
export default look;
