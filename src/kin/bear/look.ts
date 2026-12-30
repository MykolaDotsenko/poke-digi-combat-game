import type { Look } from '../../render/look';
import { TAU, V, peak, type Smith } from '../../render/smith';
import { face } from './face';

/** The crown of a hive in spring: cells of gold on the shoulders, a full comb on the chest, and a wreath that nobody has woven. */
function regalia(s: Smith) {
  /** six walls and what is kept behind them */
  const cell = (bone: string, p: ReturnType<typeof V>, n: ReturnType<typeof V>, r: number, w: number, full = true) => {
    const up = V(0, 1, 0).addScaledVector(n, -n.y).normalize(),
      side = n.clone().cross(up);
    s.wire(
      bone,
      Array.from({ length: 7 }, (_, i) =>
        p
          .clone()
          .addScaledVector(up, Math.cos((i / 6) * TAU) * r)
          .addScaledVector(side, Math.sin((i / 6) * TAU) * r)
          .addScaledVector(n, w * 0.5),
      ),
      w,
    );
    if (full) s.gem(bone, p, n, r * 0.62);
  };
  for (const S of ['L', 'R'] as const) {
    const z = S === 'L' ? -1 : 1,
      out = (-z * Math.PI) / 2,
      arm = s.bone('arm' + S),
      fore = s.bone('fore' + S),
      hand = s.bone('hand' + S),
      shin = s.bone('shin' + S),
      foot = s.bone('foot' + S);
    s.cuff({
      bone: 'fore' + S,
      near: ['fore' + S],
      from: fore,
      to: hand,
      t: [0.26, 0.86],
      pad: 0.022,
      flare: [0.03, 0.01],
      foot: peak(out, 6, 0.06),
      top: peak(out, 6, 0.06),
      reach: 0.32,
    });
    const c = s.cuff({ bone: 'fore' + S, near: ['fore' + S], from: fore, to: hand, t: [0.5, 0.62], pad: 0.036, reach: 0.32, roll: 0.008 });
    for (const [t, a] of [
      [0.2, 0],
      [0.62, 0.42],
      [0.62, -0.42],
    ] as const) {
      const g = c(t, out + a, 0.012);
      cell('fore' + S, g.p, g.n, 0.036, 0.008);
    }
    const k = s.cuff({
      bone: 'shin' + S,
      near: ['shin' + S, 'foot' + S],
      from: shin,
      to: foot,
      t: [0.3, 0.84],
      pad: 0.016,
      flare: [0.024, 0.008],
      foot: peak(0, 4, 0.07),
      top: peak(0, 6, 0.05),
      reach: 0.28,
    })(0.55, 0, 0.012);
    cell('shin' + S, k.p, k.n, 0.04, 0.009);
    const q = s.dome({
      bone: 'arm' + S,
      c: arm.clone().add(V(0, -0.03, z * 0.02)),
      dir: V(0.1, 0.66, z),
      near: ['arm' + S, 'chest'],
      open: 1,
      pad: 0.05,
      lift: 0.045,
      edge: (a) => 0.05 * Math.abs(Math.sin(a * 3)),
    });
    // seven cells of a comb
    cell('arm' + S, q.point(0, 0, 0.014), q.dir, 0.05, 0.01);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + Math.PI / 6;
      cell(
        'arm' + S,
        q.point(0.52, a, 0.012),
        q.dir
          .clone()
          .lerp(
            q
              .point(0.52, a, 0.012)
              .sub(q.point(0, 0, 0))
              .normalize(),
            0.35,
          )
          .normalize(),
        0.046,
        0.009,
        i % 2 === 0,
      );
    }
    for (const [a, l] of [
      [-0.8, 0.1],
      [-0.28, 0.15],
      [0.28, 0.15],
      [0.8, 0.1],
    ])
      s.spike('arm' + S, q.point(0.92, a * z, 0), V(-0.5, 0.9, z * 0.45 + a * 0.4).normalize(), l, 0.03, V(0, 0, 1), 0.7, 0.12);
  }
  // On the chest three rows of comb, the lowest of them dripping.
  const chest = s.bone('chest'),
    at = (y: number, z: number, lift = 0.014) => {
      const c = V(chest.x, y, 0),
        d = V(1, 0, z * 2.6).normalize(),
        r = s.surface(c, d, ['chest', 'spine'], 0.98) || 0.3;
      return { p: c.addScaledVector(d, r + lift), n: V(d.x, 0.1, d.z).normalize() };
    },
    y0 = chest.y + 0.13;
  [
    [0, [-0.21, -0.07, 0.07, 0.21]],
    [-0.115, [-0.14, 0, 0.14]],
    [-0.23, [-0.07, 0.07]],
  ].forEach(([dy, zs], row) => {
    for (const z of zs as number[]) {
      const { p, n } = at(y0 + (dy as number), z);
      cell('chest', p, n, 0.064, 0.011, (row + Math.round(z * 14)) % 2 === 0 || row === 1);
      if (row === 2) s.spike('chest', p.clone().add(V(0, -0.06, 0)), V(0.05, -1, 0), 0.12, 0.017, n, 0.9, 0.3);
    }
  });
  // The wreath: leaves all round, and a cell in the middle of the brow.
  const head = s.bone('head').add(V(0.03, 0.14, 0));
  const pts: ReturnType<typeof V>[] = [];
  for (let i = 0; i < 11; i++) {
    const u = (i - 5) / 5,
      d = V(0.72 - Math.abs(u) * 0.62, 0.78, u * 0.62).normalize(),
      r = s.surface(head, d, ['head', 'crest'], 0.975, 0.5) || 0.24,
      q = head.clone().addScaledVector(d, r + 0.004);
    pts.push(q);
    if (i === 5) continue;
    for (const w of [-1, 1])
      s.spike('head', q, V(0.25 * w, 0.8, u * 0.5 + 0.5 * w).normalize(), 0.085 - 0.015 * Math.abs(u), 0.018, d, 0.35, 0.3);
  }
  s.wire('head', pts, 0.013);
  cell('head', pts[5].clone().add(V(0.012, 0.012, 0)), V(1, 0.55, 0).normalize(), 0.044, 0.009);
  const hips = s.bone('hips'),
    belt = s.cuff({
      bone: 'hips',
      near: ['hips', 'spine'],
      from: hips.clone().add(V(0, -0.02, 0)),
      to: s.bone('spine').add(V(0, 0.05, 0)),
      t: [0.2, 0.7],
      pad: 0.016,
      reach: 0.6,
    });
  for (let i = 0; i < 12; i++) {
    const q = belt(0.45, (i / 12) * TAU, 0.014);
    if (i % 2) s.gem('hips', q.p, q.n, 0.016);
    else cell('hips', q.p, q.n, i ? 0.03 : 0.05, 0.007);
  }
}

export const bear: Look = {
  limbs: { arm: 1.1, leg: 1.04, all: 1.12 },
  toon: { head: 1.06, hand: 1.1, foot: 1.04 },
  face,
  ink: 0.0048,
  twin: 0.05,
  body: {
    loose: [
      { bones: ['tail1'], pull: 0.2, keep: 0.7, weight: 0.001, bend: 0.2 },
      { bones: ['cloth1', 'cloth2'], pull: 0.09, keep: 0.85, weight: 0.0042, bend: 0.8 },
    ],
    breath: 2,
    stride: 4.2,
    tumble: 46,
    land: 0.08,
    elbows: 0.3,
    reach: 0.22,
    hide: 0.24,
    claws: 0.2,
    lying: 0.36,
    float: 0.7,
    sweep: 'still',
    wings: [-0.24, 0.14],
    crest: [-0.04, 0.26, 0.2],
    clasp: [
      { limb: 'armN', to: 'chest', when: [4, 11, 38, 44], gap: 0.06 },
      { limb: 'armF', to: 'chest', when: [4, 11, 38, 44], gap: 0.06 },
    ],
  },
  stout: 1.4,
  coat: 'mane',
  // By day chestnut and wax; at the divine stage the first warm morning, white with blossom.
  pelt: {
    mark: 'comb',
    head: 2.0,
    blade: [
      [0.24, 0.12, 0.04],
      [1, 0.76, 0.36],
    ],
    sky: [
      [0.3, 0.16, 0.07],
      [0.62, 0.36, 0.12],
      [0.95, 0.66, 0.42],
      [1, 0.86, 0.72],
    ],
    pale: [1.06, 0.98, 0.84],
    star: [1, 0.96, 0.82],
    rim: [1, 0.82, 0.42],
  },
  echo: { dark: [0.05, 0.03, 0.02], pale: [0.5, 0.36, 0.2], glow: [1, 0.74, 0.3], rim: 0.9 },
  gold: { deep: [0.6, 0.32, 0.06], bright: [1, 0.86, 0.46], engraving: 'net' },
  jewel: { low: [0.86, 0.34, 0.02], high: [1, 0.78, 0.26] },
  halo: { rays: 'comb', heart: [1, 0.97, 0.86], rim: [1, 0.72, 0.22] },
  // Two boughs in leaf and in flower at once, as it is in no wood at all.
  wings: {
    kind: 'feather',
    rows: [
      { n: 10, len: (i) => 0.62 + 0.5 * Math.sin((0.1 + i * 0.74) * Math.PI), w: 0.11 },
      { n: 8, len: (i) => 0.42 + 0.28 * i, w: 0.1 },
    ],
    sky: [
      [1, 0.96, 0.88],
      [0.66, 0.86, 0.34],
      [1, 0.72, 0.8],
    ],
    shaft: [0.86, 0.62, 0.3],
  },
  regalia,
};
