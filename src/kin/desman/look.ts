import { face } from './face';
import type { Look } from '../../render/look';
import { V, TAU, peak, type Smith } from '../../render/smith';

/** Pearl diver: pale rose gold in scallops, strings of pearls, a shell on each shoulder and an open one over the heart. */
function regalia(s: Smith) {
  for (const S of ['L', 'R'] as const) {
    const z = S === 'L' ? -1 : 1,
      out = ((z * Math.PI) / 2) * -1,
      arm = s.bone('arm' + S),
      fore = s.bone('fore' + S),
      hand = s.bone('hand' + S),
      shin = s.bone('shin' + S),
      foot = s.bone('foot' + S);
    const scallop = (n: number, k: number) => (a: number) => k * Math.abs(Math.cos((a - out) * n * 0.5));
    s.cuff({
      bone: 'fore' + S,
      near: ['fore' + S],
      from: fore,
      to: hand,
      t: [0.34, 0.86],
      pad: 0.02,
      flare: [0.034, 0.008],
      foot: scallop(6, 0.05),
      reach: 0.26,
    });
    const at = s.cuff({
      bone: 'fore' + S,
      near: ['fore' + S],
      from: fore,
      to: hand,
      t: [0.66, 0.76],
      pad: 0.036,
      reach: 0.26,
      roll: 0.008,
    });
    for (let i = 0; i < 10; i++) {
      const q = at(0.71, (i / 10) * TAU, 0.012);
      s.gem('fore' + S, q.p, q.n, 0.017);
    }
    const g = s.cuff({
      bone: 'shin' + S,
      near: ['shin' + S, 'foot' + S],
      from: shin,
      to: foot,
      t: [0.3, 0.86],
      pad: 0.014,
      flare: [0.022, 0.01],
      top: peak(0, 4, 0.06),
      reach: 0.22,
    })(0.6, 0, 0.012);
    s.gem('shin' + S, g.p, g.n, 0.036, 1.3);
    // A shell on the shoulder: ribs fan out from its hinge.
    const d = V(0.12, 0.6, z),
      near = ['arm' + S, 'chest'],
      c = arm.clone().add(V(0, -0.05, z * 0.02)),
      q = s.dome({
        bone: 'arm' + S,
        c,
        dir: d,
        near,
        open: 1.02,
        pad: 0.045,
        lift: 0.05,
        edge: (a) => 0.07 * Math.abs(Math.cos(a * 5)),
      });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      s.wire(
        'arm' + S,
        [0.12, 0.35, 0.6, 0.85, 1.02].map((p) => q.point(p, a, 0.012)),
        0.011,
        true,
      );
    }
    s.gem('arm' + S, q.point(0, 0, 0.02), q.dir, 0.056);
    for (let i = 0; i < 5; i++) s.gem('arm' + S, q.point(0.62, (i / 5) * TAU + 0.31, 0.022), q.dir, 0.02);
  }
  // Three strings of pearls around the neck, each longer than the last.
  const chest = s.bone('chest'),
    head = s.bone('head'),
    from = chest.clone().add(V(0, 0.1, 0));
  for (const [t, r, n] of [
    [0.86, 0.02, 26],
    [0.68, 0.024, 26],
  ] as const) {
    const at = s.cuff({
      bone: 'chest',
      near: ['chest', 'head'],
      from,
      to: head,
      t: [t - 0.035, t + 0.035],
      pad: 0.012,
      reach: 0.44,
      roll: 0.004,
    });
    for (let i = 0; i < n; i++) {
      const q = at(t, (i / n) * TAU, 0.014);
      s.gem('chest', q.p, q.n, r);
    }
  }
  // An open shell over the heart, and what it kept.
  const cy = chest.y - 0.02,
    c = V(chest.x, cy, 0),
    front = s.surface(c, V(1, 0, 0), ['chest', 'spine'], 0.985),
    P = V(c.x + front + 0.012, cy, 0),
    n = V(1, 0.12, 0).normalize();
  s.boss('chest', P, n, 0.1, 0.03);
  s.gem('chest', P.clone().addScaledVector(n, 0.034), n, 0.062);
  for (let i = 0; i < 11; i++) {
    const a = (i / 10 - 0.5) * 3.5;
    s.spike(
      'chest',
      P.clone().add(V(0, Math.cos(a) * 0.075, Math.sin(a) * 0.075)),
      V(-0.1, Math.cos(a), Math.sin(a)),
      0.13,
      0.03,
      n,
      0.45,
      0.62,
    );
  }
  // Belt of scallops, a pearl hanging from every one.
  const hips = s.bone('hips'),
    spine = s.bone('spine'),
    belt = s.cuff({
      bone: 'hips',
      near: ['hips', 'spine'],
      from: hips.clone().add(V(0, -0.02, 0)),
      to: spine.clone().add(V(0, 0.06, 0)),
      t: [0.1, 0.7],
      pad: 0.014,
      flare: [0.03, 0],
      foot: (a) => 0.05 * Math.abs(Math.cos(a * 4)),
      reach: 0.6,
    });
  for (let i = 0; i < 8; i++) {
    const q = belt(0.08, (i / 8) * TAU, 0.02);
    s.gem('hips', q.p, q.n, 0.027, 1.4);
  }
  // Crown: a wave that has just been knocked up, with a pearl on every crest.
  const top = head.clone().add(V(0.02, 0.1, 0));
  for (let i = 0; i < 9; i++) {
    const u = (i - 4) / 4,
      d = V(-0.12, Math.cos(u * 1.2), Math.sin(u * 1.2)).normalize(),
      r = s.surface(top, d, ['head'], 0.97, 0.42) || 0.16,
      tall = i % 2 ? 0.1 : 0.2 - Math.abs(u) * 0.05,
      root = top.clone().addScaledVector(d, r - 0.012),
      way = V(-0.3, Math.cos(u * 1.1), Math.sin(u * 1.1)).normalize();
    s.spike('head', root, way, tall, 0.036, V(1, 0.3, 0), 0.45, 0.42);
    s.gem('head', root.clone().addScaledVector(way, tall + 0.012), way, i % 2 ? 0.017 : 0.026);
  }
  s.wire(
    'head',
    Array.from({ length: 15 }, (_, i) => {
      const u = (i / 14 - 0.5) * 2.7,
        d = V(-0.04, Math.cos(u), Math.sin(u)).normalize(),
        r = s.surface(top, d, ['head'], 0.97, 0.42) || 0.16;
      return top.clone().addScaledVector(d, r + 0.008);
    }),
    0.016,
  );
}

export const desman: Look = {
  limbs: { arm: 1.26, leg: 1.08 },
  toon: { head: 1.12, hand: 1.2, foot: 1.12 },
  face,
  ink: 0.0055,
  twin: 0.5,
  body: {
    loose: [
      { bones: ['tail1', 'tail2', 'tail3'], pull: 0.15, keep: 0.8, weight: 0.0014, bend: 0.55, floor: true },
      { bones: ['cloth1', 'cloth2'], pull: 0.09, keep: 0.84, weight: 0.004, bend: 0.8 },
    ],
    breath: 2.7,
    stride: 6.2,
    tumble: 40,
    land: 0.08,
    elbows: 0.26,
    reach: 0.24,
    hide: 0.24,
    claws: 0.2,
    lying: 0.4,
    float: 0.85,
    sweep: 'tail',
    wings: [-0.24, 0.12],
    crest: [-0.06, 0.24, 0.16],
    clasp: [
      { limb: 'armN', to: 'hips', when: [-2, 6, 40, 45] },
      { limb: 'armF', to: 'chest', when: [-2, 6, 40, 45] },
    ],
  },
  coat: 'velvet',
  echo: { dark: [0.04, 0.02, 0.05], pale: [0.42, 0.3, 0.42], glow: [1, 0.36, 0.72], rim: 0.9 },
  gold: { deep: [0.72, 0.36, 0.33], bright: [1, 0.8, 0.74], engraving: 'wave' },
  jewel: { low: [0.86, 0.36, 0.6], high: [1, 0.66, 0.86] },
  halo: { rays: 'pearl', heart: [1, 0.8, 0.9], rim: [0.82, 0.62, 1] },
  // Fins, not feathers: broad, few and short, with the light of the inside of a shell.
  wings: {
    kind: 'feather',
    rows: [
      { n: 7, len: (i) => 0.62 + 0.62 * Math.sin((0.2 + i * 0.6) * Math.PI), w: 0.17 },
      { n: 6, len: (i) => 0.4 + 0.3 * i, w: 0.13 },
    ],
    sky: [
      [1, 0.94, 0.97],
      [1, 0.62, 0.82],
      [0.6, 0.74, 1],
    ],
    shaft: [1, 0.92, 0.97],
    ribbons: true,
  },
  regalia,
};
