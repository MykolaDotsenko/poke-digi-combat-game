import { face } from './face';
import type { Look } from '../../render/look';
import { V, TAU, peak, type Smith } from '../../render/smith';

function regalia(s: Smith) {
  for (const S of ['L', 'R'] as const) {
    const z = S === 'L' ? -1 : 1,
      out = ((z * Math.PI) / 2) * -1,
      arm = s.bone('arm' + S),
      fore = s.bone('fore' + S),
      hand = s.bone('hand' + S),
      shin = s.bone('shin' + S),
      foot = s.bone('foot' + S);
    // `out` = the side of a hanging limb that faces away from the body.
    s.cuff({
      bone: 'fore' + S,
      near: ['fore' + S, 'hand' + S],
      from: fore,
      to: hand,
      t: [0.34, 0.98],
      pad: 0.018,
      flare: [0.03, 0.004],
      foot: peak(out, 5, 0.11),
      reach: 0.26,
    });
    const c = s.cuff({
      bone: 'fore' + S,
      near: ['fore' + S, 'hand' + S],
      from: fore,
      to: hand,
      t: [0.62, 0.74],
      pad: 0.034,
      reach: 0.26,
      roll: 0.008,
    });
    const g = c(0.5, out, 0.012);
    s.gem('fore' + S, g.p, g.n, 0.034, 1.7);
    s.cuff({
      bone: 'shin' + S,
      near: ['shin' + S, 'foot' + S],
      from: shin,
      to: foot,
      t: [0.5, 0.95],
      pad: 0.016,
      flare: [0.028, 0.006],
      foot: peak(0, 5, 0.13),
      reach: 0.26,
    });
    const k = s.cuff({
      bone: 'shin' + S,
      near: ['shin' + S, 'foot' + S],
      from: shin,
      to: foot,
      t: [0.72, 0.82],
      pad: 0.032,
      reach: 0.26,
      roll: 0.008,
    })(0.6, 0, 0.012);
    s.gem('shin' + S, k.p, k.n, 0.032, 1.7);
    // Shoulders: a cloud plate with a scroll of wind, and two lames that follow the arm.
    const d = V(0.12, 0.62, z),
      near = ['arm' + S, 'chest'],
      at = arm.clone().add(V(0, -0.03, z * 0.02));
    s.cuff({
      bone: 'arm' + S,
      near,
      from: arm,
      to: fore,
      t: [0.34, 0.52],
      pad: 0.03,
      flare: [0, 0.035],
      mid: out,
      arc: 3.4,
      top: peak(out, 4, 0.07),
      reach: 0.3,
    });
    s.cuff({
      bone: 'arm' + S,
      near,
      from: arm,
      to: fore,
      t: [0.18, 0.38],
      pad: 0.05,
      flare: [0, 0.04],
      mid: out,
      arc: 3.6,
      top: peak(out, 4, 0.06),
      reach: 0.3,
    });
    const q = s.dome({
      bone: 'arm' + S,
      c: at,
      dir: d,
      near,
      open: 1.02,
      pad: 0.062,
      lift: 0.03,
      edge: (a) => Math.abs(Math.sin(a * 2.5)) * 0.1,
    });
    const scroll = (turn: number, a0: number, size: number, off: number) =>
      s.wire(
        'arm' + S,
        Array.from({ length: 17 }, (_, i) => {
          const u = i / 16;
          return q.point(off + size * u ** 0.8, a0 + turn * u * 5.4, 0.008);
        }),
        0.017,
        true,
      );
    scroll(z, 0.4, 0.78, 0.05);
    scroll(-z, 3.6, 0.8, 0.12);
    s.gem('arm' + S, q.point(0, 0, 0.012), d, 0.046, 1);
    for (const [a, l] of [
      [-0.55, 0.2],
      [-0.1, 0.28],
      [0.35, 0.2],
    ]) {
      const p = q.point(0.84, a * z + Math.PI * 0.5 * 0, 0),
        dir = V(-0.75, 0.8, z * 0.35 + a * 0.5);
      s.spike('arm' + S, p, dir, l, 0.04, V(0, 0, 1), 0.45, 0.2);
    }
  }
  // Pendant around the Core.
  const cy = s.bone('chest').y + 0.08,
    c = V(s.bone('chest').x, cy, 0),
    front = s.surface(c, V(1, 0, 0), ['chest', 'spine'], 0.985),
    P = V(c.x + front + 0.012, cy, 0),
    n = V(1, 0.12, 0).normalize();
  s.gem('chest', P.clone().addScaledVector(n, 0.02), n, 0.062, 1.75);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU,
      dir = V(0, Math.cos(a), Math.sin(a)),
      l = i === 6 ? 0.26 : i % 2 ? 0.085 : 0.13;
    s.spike('chest', P.clone().add(V(-0.006, Math.cos(a) * 0.09, Math.sin(a) * 0.055)), dir, l, 0.026, n, 0.6, 0.2);
  }
  s.wire(
    'chest',
    Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * TAU;
      return P.clone().add(V(0.012, Math.cos(a) * 0.118, Math.sin(a) * 0.074));
    }),
    0.014,
  );
  for (const z of [-1, 1])
    s.wire(
      'chest',
      [
        [0.02, 0.05, 0.07],
        [0.0, 0.1, 0.14],
        [-0.05, 0.17, 0.2],
        [-0.12, 0.26, 0.24],
      ].map(([x, y, w]) => {
        const h = V(c.x, cy + y, 0),
          d = V(1, 0, z * w * 3.2).normalize(),
          r = s.surface(h, d, ['chest', 'armL', 'armR'], 0.97, 0.5);
        return r ? h.addScaledVector(d, r + 0.012) : P.clone().add(V(x, y, z * w));
      }),
      0.013,
    );
  // Diadem.
  const head = s.bone('head').add(V(0.03, 0.16, 0)),
    brow = (e: number, y: number) => {
      const d = V(Math.cos(e) * Math.cos(y), Math.sin(e), Math.cos(e) * Math.sin(y));
      return { p: head.clone().addScaledVector(d, s.surface(head, d, ['head', 'jaw'], 0.985, 0.42) + 0.008), d };
    };
  s.wire(
    'head',
    [-1.15, -0.75, -0.38, 0, 0.38, 0.75, 1.15].map((y) => brow(0.66 - Math.abs(y) * 0.1, y).p),
    0.015,
  );
  for (const [y, l] of [
    [-0.5, 0.1],
    [-0.25, 0.15],
    [0, 0.24],
    [0.25, 0.15],
    [0.5, 0.1],
  ]) {
    const b = brow(0.68, y);
    s.spike('head', b.p, V(0.18, 1, y * 0.7), l, 0.032, b.d, 0.5, 0.22);
  }
  const jewel = brow(0.6, 0);
  s.gem('head', jewel.p.addScaledVector(jewel.d, 0.012), jewel.d, 0.034, 1.5);
}

export const lynx: Look = {
  limbs: { arm: 1.46, leg: 1.2 },
  toon: {
    head: 1.2,
    hand: 1.1,
    foot: 1.08,
    eyes: {
      by: [1.42, 1.42],
      at: [
        [0.352, 2.22, 0.066],
        [0.214, 2.44, 0.065],
      ],
    },
  },
  face,
  ink: 0.0042,
  twin: 0.42, // fur tufts need a finer pen
  body: {
    loose: [
      { bones: ['tail1', 'tail2', 'tail3'], pull: 0.2, keep: 0.76, weight: 0.001, bend: 0.7 },
      { bones: ['cloth1', 'cloth2'], pull: 0.07, keep: 0.86, weight: 0.0035, bend: 1.1 },
      { bones: ['crest'], pull: 0.3, keep: 0.72, weight: 0, bend: 0.3 },
    ],
    breath: 5.4,
    stride: 6.8,
    tumble: 34,
    land: 0.055,
    elbows: 0.1,
    reach: 0.27,
    hide: 0.15,
    claws: 0.2,
    lying: 0.3,
    float: 1,
    sweep: 'leg',
    cape: true,
    wings: [-0.12, 0.16],
    crest: [0.05, 0.56, 0.15],
    clasp: [
      { limb: 'armN', to: 'armF', when: [-2, 4, 28, 33], gap: 0.1 },
      { limb: 'armF', to: 'armN', when: [-2, 4, 28, 33], gap: 0.1 },
      { limb: 'legN', to: 'spine', when: [9, 16, 30, 34] },
      { limb: 'legF', to: 'hips', when: [9, 16, 30, 34] },
    ],
  },
  coat: 'fur',
  echo: { dark: [0.03, 0.025, 0.09], pale: [0.36, 0.46, 0.8], glow: [0.35, 0.55, 1], rim: 0.8 },
  gold: { deep: [0.52, 0.27, 0.07], bright: [1, 0.76, 0.4], engraving: 'wave' },
  jewel: { low: [0.02, 0.42, 0.34], high: [0.55, 1, 0.82] },
  halo: { rays: 'bolts', heart: [1, 0.78, 0.32], rim: [0.45, 1, 0.82] },
  wings: {
    kind: 'feather',
    rows: [
      { n: 11, len: (i) => 0.78 + 0.72 * i ** 0.8, w: 0.092 },
      { n: 10, len: (i) => 0.46 + 0.34 * i, w: 0.078 },
      { n: 9, len: (i) => 0.24 + 0.14 * i, w: 0.062 },
    ],
    sky: [
      [1, 0.97, 0.9],
      [0.36, 1, 0.8],
      [0.52, 0.4, 1],
    ],
    shaft: [0.9, 1, 0.95],
    ribbons: true,
  },
  regalia,
};
