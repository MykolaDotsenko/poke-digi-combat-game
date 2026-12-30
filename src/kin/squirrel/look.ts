import type { Look } from '../../render/look';
import { TAU, V, peak, type Smith } from '../../render/smith';
import { face } from './face';

/** Amber in pine gold: scales of a cone on the shoulders, twigs over the brow, and in the pendant the first sun the Oak has seen. */
function regalia(s: Smith) {
  for (const S of ['L', 'R'] as const) {
    const z = S === 'L' ? -1 : 1,
      out = (-z * Math.PI) / 2,
      arm = s.bone('arm' + S),
      fore = s.bone('fore' + S),
      hand = s.bone('hand' + S),
      shin = s.bone('shin' + S),
      foot = s.bone('foot' + S);
    const c = s.cuff({
      bone: 'fore' + S,
      near: ['fore' + S],
      from: fore,
      to: hand,
      t: [0.36, 0.84],
      pad: 0.014,
      flare: [0.028, 0.006],
      foot: peak(out, 5, 0.1),
      top: peak(out, 5, 0.04),
      reach: 0.22,
    });
    const g = c(0.55, out, 0.01);
    s.gem('fore' + S, g.p, g.n, 0.028, 1.5);
    const k = s.cuff({
      bone: 'shin' + S,
      near: ['shin' + S, 'foot' + S],
      from: shin,
      to: foot,
      t: [0.4, 0.84],
      pad: 0.012,
      flare: [0.02, 0.006],
      foot: peak(0, 5, 0.07),
      top: peak(0, 5, 0.05),
      reach: 0.2,
    })(0.6, 0, 0.01);
    s.gem('shin' + S, k.p, k.n, 0.024, 1.6);
    // half a cone, opening outwards
    const q = s.dome({
      bone: 'arm' + S,
      c: arm.clone().add(V(0, -0.02, z * 0.015)),
      dir: V(0.06, 0.7, z),
      near: ['arm' + S, 'chest'],
      open: 0.92,
      pad: 0.036,
      lift: 0.03,
      edge: (a) => 0.05 * Math.abs(Math.sin(a * 2.5)),
    });
    s.gem('arm' + S, q.point(0, 0, 0.012), q.dir, 0.034);
    for (const [r, n, l] of [
      [0.5, 5, 0.1],
      [0.86, 7, 0.14],
    ] as const)
      for (let i = 0; i < n; i++) {
        const a = -2 + (i / (n - 1)) * 4,
          p = q.point(r, a, 0.004);
        s.spike(
          'arm' + S,
          p,
          p
            .clone()
            .sub(q.point(0, 0, 0))
            .add(q.dir.clone().multiplyScalar(0.05))
            .add(V(-0.03, 0.03, 0))
            .normalize(),
          l,
          0.034,
          q.dir,
          0.4,
          0.42,
        );
      }
  }
  // The pendant: a drop of amber in a wreath of needles.
  const chest = s.bone('chest'),
    cy = chest.y + 0.05,
    c = V(chest.x, cy, 0),
    front = s.surface(c, V(1, 0, 0), ['chest', 'spine'], 0.985),
    P = V(c.x + front + 0.012, cy, 0),
    n = V(1, 0.1, 0).normalize();
  s.gem('chest', P.clone().addScaledVector(n, 0.014), n, 0.054, 1.35);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU,
      d = V(0.05, Math.cos(a), Math.sin(a)).normalize();
    s.spike('chest', P.clone().addScaledVector(d, 0.06), d, i % 3 ? 0.055 : 0.1, 0.012, n, 0.6, 0.3);
  }
  for (let i = 0; i < 6; i++) {
    const u = (i < 3 ? i - 3 : i - 2) / 3,
      h = V(c.x, cy + 0.06 + 0.13 * Math.abs(u), 0),
      d = V(1, 0, u * 1.35).normalize(),
      r = s.surface(h, d, ['chest', 'armL', 'armR'], 0.97, 0.5) || 0.2;
    s.gem('chest', h.addScaledVector(d, r + 0.01), d, 0.026 - 0.006 * Math.abs(u), 1.2);
  }
  // Two twigs of fir meet over the brow, with a small star of amber between them.
  const head = s.bone('head').add(V(0.04, 0.12, 0)),
    pts: ReturnType<typeof V>[] = [];
  for (let i = 0; i < 9; i++) {
    const u = (i - 4) / 4,
      d = V(0.82 - Math.abs(u) * 0.26, 0.62 + 0.1 * Math.abs(u), u * 0.8).normalize(),
      r = s.surface(head, d, ['head'], 0.975, 0.4) || 0.18,
      q = head.clone().addScaledVector(d, r + 0.004);
    pts.push(q);
    if (i !== 4)
      for (const up of [1, -0.35])
        s.spike('head', q, V(0.1, up, u * 0.5 + Math.sign(u) * 0.7).normalize(), up > 0 ? 0.085 : 0.05, 0.01, V(1, 0.3, 0), 0.6, 0.2);
  }
  s.wire('head', pts, 0.01);
  s.gem('head', pts[4].clone().add(V(0.014, 0.006, 0)), V(1, 0.5, 0).normalize(), 0.03, 1.5);
  s.spike('head', pts[4], V(0.1, 1, 0).normalize(), 0.13, 0.02, V(1, 0, 0), 0.6, 0.24);
  const hips = s.bone('hips'),
    belt = s.cuff({
      bone: 'hips',
      near: ['hips', 'spine'],
      from: hips.clone().add(V(0, -0.02, 0)),
      to: s.bone('spine').add(V(0, 0.04, 0)),
      t: [0.25, 0.7],
      pad: 0.012,
      reach: 0.42,
    });
  for (let i = 0; i < 10; i++) {
    const q = belt(0.45, (i / 10) * TAU, 0.012);
    s.gem('hips', q.p, q.n, i ? 0.014 : 0.03, i ? 1 : 1.4);
  }
}

export const squirrel: Look = {
  limbs: { arm: 1.12, leg: 1.1 },
  toon: { head: 1.12, hand: 1.14, foot: 1.08 },
  face,
  ink: 0.0044,
  twin: 0.55,
  body: {
    loose: [
      { bones: ['tail1', 'tail2', 'tail3'], pull: 0.2, keep: 0.8, weight: 0.0003, bend: 0.62, floor: true },
      { bones: ['cloth1', 'cloth2'], pull: 0.1, keep: 0.84, weight: 0.0034, bend: 0.8 },
    ],
    breath: 3.8,
    stride: 4.4,
    tumble: 26,
    land: 0.05,
    elbows: 0.2,
    reach: 0.22,
    hide: 0.14,
    claws: 0.14,
    lying: 0.26,
    float: 1.1,
    sweep: 'leg',
    wings: [-0.16, 0.1],
    crest: [-0.04, 0.26, 0.1],
    clasp: [
      { limb: 'armN', to: 'head', when: [12, 18, 28, 32] },
      { limb: 'armF', to: 'head', when: [12, 18, 28, 32] },
    ],
  },
  stout: 0.85,
  coat: 'mane',
  // By day coal; at the divine stage amber in the dark, with the light of the first morning running through it.
  pelt: {
    mark: 'rings',
    head: 1.55,
    blade: [
      [0.2, 0.085, 0.03],
      [0.98, 0.62, 0.26],
    ],
    sky: [
      [0.05, 0.016, 0.02],
      [0.15, 0.05, 0.03],
      [0.5, 0.17, 0.02],
      [0.98, 0.52, 0.1],
    ],
    pale: [1.02, 0.86, 0.6],
    star: [1, 0.86, 0.5],
    rim: [1, 0.6, 0.2],
  },
  echo: { dark: [0.05, 0.03, 0.05], pale: [0.5, 0.34, 0.24], glow: [1, 0.66, 0.24], rim: 0.9 },
  gold: { deep: [0.5, 0.26, 0.06], bright: [1, 0.86, 0.5], engraving: 'net' },
  jewel: { low: [0.9, 0.32, 0.03], high: [1, 0.82, 0.36] },
  halo: { rays: 'cone', heart: [1, 0.95, 0.8], rim: [1, 0.62, 0.18] },
  // Light through needles: many thin rays, green where they leave her and gold at the ends.
  wings: {
    kind: 'feather',
    rows: [
      { n: 11, len: (i) => 0.6 + 0.62 * Math.sin((0.08 + i * 0.78) * Math.PI), w: 0.07 },
      { n: 9, len: (i) => 0.4 + 0.34 * i, w: 0.06 },
    ],
    sky: [
      [1, 0.94, 0.74],
      [0.98, 0.6, 0.14],
      [0.1, 0.34, 0.16],
    ],
    shaft: [1, 0.92, 0.66],
  },
  regalia,
};
