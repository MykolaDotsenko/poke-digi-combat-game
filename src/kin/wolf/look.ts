import type { Look } from '../../render/look';
import { TAU, V, peak, type Smith } from '../../render/smith';
import { face } from './face';
import { pack } from './pack';

/** Winter silver: a collar of crescents, fangs of moonstone, and seven stones in it, one for each of those who stand behind him. */
function regalia(s: Smith) {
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
      t: [0.3, 0.86],
      pad: 0.02,
      flare: [0.036, 0.006],
      foot: peak(out, 4, 0.14),
      top: peak(out, 5, 0.05),
      reach: 0.28,
    });
    const c = s.cuff({ bone: 'fore' + S, near: ['fore' + S], from: fore, to: hand, t: [0.58, 0.68], pad: 0.038, reach: 0.28, roll: 0.008 }),
      g = c(0.5, out, 0.012);
    s.gem('fore' + S, g.p, g.n, 0.03, 1.5);
    // three claws on the outside of the arm, all looking back
    for (const [t, l] of [
      [0.42, 0.17],
      [0.55, 0.14],
      [0.68, 0.11],
    ] as const) {
      const q = c(t, out, -0.004);
      s.spike(
        'fore' + S,
        q.p,
        q.n
          .clone()
          .add(V(-0.55, 1.1, 0))
          .normalize(),
        l,
        0.024,
        V(0, 0, 1),
        0.6,
        0.18,
      );
    }
    const k = s.cuff({
      bone: 'shin' + S,
      near: ['shin' + S, 'foot' + S],
      from: shin,
      to: foot,
      t: [0.36, 0.86],
      pad: 0.014,
      flare: [0.024, 0.006],
      foot: peak(0, 4, 0.09),
      top: peak(0, 4, 0.06),
      reach: 0.24,
    })(0.6, 0, 0.012);
    s.gem('shin' + S, k.p, k.n, 0.028, 1.6);
    const d = V(0.1, 0.66, z),
      near = ['arm' + S, 'chest'],
      q = s.dome({
        bone: 'arm' + S,
        c: arm.clone().add(V(0, -0.03, z * 0.02)),
        dir: d,
        near,
        open: 1,
        pad: 0.05,
        lift: 0.04,
        edge: (a) => 0.07 * Math.abs(Math.sin(a * 1.5)),
      });
    // the moon as it is on the third night
    for (const [r, w] of [
      [0.62, 0.017],
      [0.44, 0.009],
    ] as const)
      s.wire(
        'arm' + S,
        Array.from({ length: 21 }, (_, i) => q.point(r, -2.2 + (i / 20) * 4.4, 0.01)),
        w,
        true,
      );
    s.gem('arm' + S, q.point(0, 0, 0.016), q.dir, 0.042);
    for (const [a, l] of [
      [-0.6, 0.14],
      [0, 0.22],
      [0.6, 0.14],
    ])
      s.spike('arm' + S, q.point(0.86, a * z, 0), V(-0.7, 0.8, z * 0.4 + a * 0.4).normalize(), l, 0.034, V(0, 0, 1), 0.5, 0.2);
  }
  // The collar: a crescent hanging with its horns up, and seven stones on the way round to it.
  const chest = s.bone('chest'),
    cy = chest.y + 0.1,
    c = V(chest.x, cy, 0),
    front = s.surface(c, V(1, 0, 0), ['chest', 'spine'], 0.985),
    P = V(c.x + front + 0.014, cy, 0),
    n = V(1, 0.14, 0).normalize();
  for (const [r, w, open] of [
    [0.14, 0.026, 2.3],
    [0.108, 0.014, 2.0],
  ] as const)
    s.wire(
      'chest',
      Array.from({ length: 27 }, (_, i) => {
        const a = Math.PI + ((i / 26) * 2 - 1) * open;
        return P.clone().add(V(0.004, Math.cos(a) * r, Math.sin(a) * r));
      }),
      w,
      true,
    );
  s.gem('chest', P.clone().addScaledVector(n, 0.02), n, 0.048);
  for (let i = 0; i < 7; i++) {
    const u = (i - 3) / 3,
      h = V(c.x, cy + 0.13 + 0.13 * Math.abs(u), 0),
      d = V(1, 0, u * 1.5).normalize(),
      r = s.surface(h, d, ['chest', 'armL', 'armR'], 0.97, 0.55) || 0.26,
      q = h.addScaledVector(d, r + 0.012);
    s.gem('chest', q, d, i === 3 ? 0.03 : 0.022);
    if (i !== 3)
      s.spike('chest', q.clone().add(V(0, -0.016, 0)), V(0.1, -1, u * 0.2).normalize(), 0.1 - 0.02 * Math.abs(u), 0.016, d, 0.7, 0.16);
  }
  // Between the ears: a low crown of teeth.
  const head = s.bone('head').add(V(0.03, 0.14, 0));
  const pts: ReturnType<typeof V>[] = [];
  for (let i = 0; i < 7; i++) {
    const u = (i - 3) / 3,
      d = V(0.8 - Math.abs(u) * 0.2, 0.75, u * 0.72).normalize(),
      r = s.surface(head, d, ['head'], 0.975, 0.42) || 0.2,
      q = head.clone().addScaledVector(d, r + 0.004);
    pts.push(q);
    s.spike('head', q, V(-0.2, 1, u * 0.5).normalize(), i === 3 ? 0.17 : 0.11 - 0.02 * Math.abs(u), 0.022, V(1, 0.3, 0), 0.6, 0.2);
  }
  s.wire('head', pts, 0.012);
  s.gem('head', pts[3].clone().add(V(0.014, 0.004, 0)), V(1, 0.5, 0).normalize(), 0.026, 1.4);
  const hips = s.bone('hips'),
    belt = s.cuff({
      bone: 'hips',
      near: ['hips', 'spine'],
      from: hips.clone().add(V(0, -0.02, 0)),
      to: s.bone('spine').add(V(0, 0.05, 0)),
      t: [0.2, 0.7],
      pad: 0.014,
      reach: 0.5,
    });
  for (let i = 0; i < 9; i++) {
    const q = belt(0.45, (i / 9) * TAU, 0.014);
    s.gem('hips', q.p, q.n, i ? 0.016 : 0.032);
  }
}

export const wolf: Look = {
  limbs: { arm: 1.12, leg: 1.06 },
  toon: { head: 1.1, hand: 1.12, foot: 1.06 },
  face,
  ink: 0.0046,
  twin: 0.06,
  body: {
    loose: [
      { bones: ['tail1', 'tail2', 'tail3'], pull: 0.12, keep: 0.84, weight: 0.0022, bend: 0.8, floor: true },
      { bones: ['cloth1', 'cloth2'], pull: 0.1, keep: 0.84, weight: 0.0034, bend: 0.8 },
    ],
    breath: 3,
    stride: 5.4,
    tumble: 34,
    land: 0.05,
    elbows: 0.24,
    reach: 0.2,
    hide: 0.17,
    claws: 0.16,
    lying: 0.3,
    float: 1,
    sweep: 'still',
    wings: [-0.2, 0.14],
    crest: [-0.05, 0.3, 0.12],
    clasp: [
      { limb: 'armN', to: 'chest', when: [-2, 8, 38, 43] },
      { limb: 'armF', to: 'chest', when: [-2, 8, 38, 43] },
    ],
  },
  coat: 'mane',
  avatar: pack,
  echo: { dark: [0.02, 0.03, 0.08], pale: [0.34, 0.4, 0.56], glow: [0.55, 0.7, 1], rim: 0.9 },
  gold: { deep: [0.34, 0.42, 0.62], bright: [0.94, 0.98, 1], engraving: 'net' },
  jewel: { low: [0.2, 0.36, 0.9], high: [0.72, 0.86, 1] },
  halo: { rays: 'moon', heart: [0.96, 0.98, 1], rim: [0.5, 0.66, 1] },
  // Not wings at all: the mane of the night, combed back by a wind that has come a long way.
  wings: {
    kind: 'feather',
    rows: [
      { n: 9, len: (i) => 0.72 + 0.5 * Math.sin((0.1 + i * 0.7) * Math.PI), w: 0.1 },
      { n: 7, len: (i) => 0.46 + 0.3 * i, w: 0.09 },
    ],
    sky: [
      [0.92, 0.96, 1],
      [0.36, 0.5, 0.98],
      [0.08, 0.1, 0.36],
    ],
    shaft: [0.9, 0.95, 1],
    ribbons: true,
  },
  regalia,
};
