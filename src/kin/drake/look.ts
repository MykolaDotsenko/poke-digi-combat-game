import * as THREE from 'three/webgpu';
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
    s.cuff({
      bone: 'fore' + S,
      near: ['fore' + S],
      from: fore,
      to: hand,
      t: [0.2, 0.8],
      pad: 0.022,
      flare: [0.04, 0.006],
      foot: peak(out, 4, 0.15),
      reach: 0.34,
    });
    s.cuff({ bone: 'fore' + S, near: ['fore' + S], from: fore, to: hand, t: [0.3, 0.4], pad: 0.042, reach: 0.34, roll: 0.008 });
    const g = s.cuff({ bone: 'fore' + S, near: ['fore' + S], from: fore, to: hand, t: [0.62, 0.72], pad: 0.038, reach: 0.34, roll: 0.008 })(
      0.5,
      out,
      0.012,
    );
    s.gem('fore' + S, g.p, g.n, 0.045, 1.4);
    s.cuff({
      bone: 'shin' + S,
      near: ['shin' + S, 'foot' + S],
      from: shin,
      to: foot,
      t: [0.36, 0.9],
      pad: 0.012,
      flare: [0.02, 0.006],
      foot: peak(0, 4, 0.2),
      reach: 0.23,
    });
    const k = s.cuff({
      bone: 'shin' + S,
      near: ['shin' + S, 'foot' + S],
      from: shin,
      to: foot,
      t: [0.74, 0.84],
      pad: 0.03,
      reach: 0.23,
      roll: 0.01,
    })(0.42, 0, 0.012);
    s.gem('shin' + S, k.p, k.n, 0.046, 1.4);
    // Each shoulder carries a small sun.
    const d = V(0.1, 0.55, z),
      near = ['arm' + S, 'chest'],
      at = arm.clone().add(V(0, -0.06, z * 0.02));
    s.cuff({
      bone: 'arm' + S,
      near,
      from: arm,
      to: fore,
      t: [0.38, 0.58],
      pad: 0.034,
      flare: [0, 0.045],
      mid: out,
      arc: 3.4,
      top: peak(out, 3, 0.08),
      reach: 0.42,
    });
    s.cuff({
      bone: 'arm' + S,
      near,
      from: arm,
      to: fore,
      t: [0.2, 0.42],
      pad: 0.058,
      flare: [0, 0.05],
      mid: out,
      arc: 3.6,
      top: peak(out, 3, 0.07),
      reach: 0.42,
    });
    const q = s.dome({ bone: 'arm' + S, c: at, dir: d, near, open: 0.98, pad: 0.07, lift: 0.035 }),
      hub = q.point(0, 0, 0.006);
    s.boss('arm' + S, hub, q.dir, 0.13, 0.04);
    s.gem('arm' + S, hub.clone().addScaledVector(q.dir, 0.022), q.dir, 0.078, 1);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        p = q.point(0.56, a, 0.012),
        dir = q.point(0.95, a, 0.05).sub(p);
      s.spike('arm' + S, p, dir, i % 2 ? 0.2 : 0.3, 0.042, q.dir, 0.55, 0.18);
    }
  }
  // Collar, and the sun it carries.
  const chest = s.bone('chest'),
    head = s.bone('head'),
    from = chest.clone().add(V(0, 0.12, 0)),
    near = ['chest', 'head'];
  s.cuff({
    bone: 'chest',
    near,
    from,
    to: head,
    t: [0.66, 0.98],
    pad: 0.024,
    flare: [0.03, 0.012],
    foot: (a) => Math.max(0, Math.cos(a)) ** 4 * 0.15,
    reach: 0.31,
  });
  s.cuff({ bone: 'chest', near, from, to: head, t: [0.86, 0.98], pad: 0.046, reach: 0.31, roll: 0.012 });
  const cy = chest.y + 0.03,
    c = V(chest.x, cy, 0),
    front = s.surface(c, V(1, 0, 0), ['chest', 'spine'], 0.985),
    P = V(c.x + front + 0.006, cy, 0),
    n = V(1, 0.1, 0).normalize();
  s.boss('chest', P, n, 0.135, 0.045);
  s.gem('chest', P.clone().addScaledVector(n, 0.03), n, 0.088, 1);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    s.spike(
      'chest',
      P.clone().add(V(0.004, Math.cos(a) * 0.125, Math.sin(a) * 0.125)),
      V(-0.12, Math.cos(a), Math.sin(a)),
      i % 2 ? 0.1 : 0.17,
      0.032,
      n,
      0.55,
      0.18,
    );
  }
  // Crystal fire along the spine, tallest between the shoulders.
  const line = ['head', 'chest', 'spine', 'hips', 'tail1', 'tail2', 'tail3'].map((b) => s.bone(b)),
    names = ['head', 'chest', 'spine', 'hips', 'tail1', 'tail2', 'tail3'],
    end = line[6].clone().add(line[6].clone().sub(line[5]).multiplyScalar(1.2));
  const path = new THREE.CatmullRomCurve3([...line, end]),
    N = 21;
  for (let i = 0; i < N; i++) {
    const u = 0.03 + (i / (N - 1)) * 0.9,
      p = path.getPoint(u),
      t = path.getTangent(u),
      up = V(t.y, -t.x, 0).normalize();
    if (up.x > 0 && up.y < 0) up.negate();
    if (up.x > 0.2) up.negate();
    const seg = Math.min(6, Math.round(u * 7)),
      r = s.ridge(p, up, t),
      size = 0.1 + 0.3 * Math.exp(-(((u - 0.2) / 0.17) ** 2)) + 0.07 * (1 - u);
    if (!r) continue;
    const root = p.clone().addScaledVector(up, r - 0.03),
      lean = up.clone().addScaledVector(t, 0.38);
    s.spike(names[seg], root, lean, size, size * 0.24, V(0, 0, 1), 0.55, 0.3, true);
    if (size > 0.2)
      for (const z of [-1, 1])
        s.spike(
          names[seg],
          root.clone().add(V(0, 0, z * 0.07)),
          lean.clone().add(V(0, 0, z * 0.5)),
          size * 0.55,
          size * 0.13,
          V(0, 0, 1),
          0.7,
          0.3,
          true,
        );
  }
}

export const drake: Look = {
  limbs: { arm: 1.42, leg: 1.16 },
  toon: {
    head: 1.17,
    hand: 1.08,
    foot: 1.06,
    eyes: {
      by: [1.75, 1.22],
      at: [
        [0.512, 2.56, 0.095],
        [0.346, 2.708, 0.082],
      ],
    },
  },
  face,
  ink: 0.007,
  twin: 0.5,
  body: {
    loose: [{ bones: ['tail1', 'tail2', 'tail3'], pull: 0.13, keep: 0.82, weight: 0.0015, bend: 0.62, floor: true }],
    breath: 3.2,
    stride: 5.4,
    tumble: 40,
    land: 0.075,
    elbows: 0.3,
    reach: 0.33,
    hide: 0.22,
    claws: 0.2,
    lying: 0.42,
    float: 0.8,
    sweep: 'tail',
    wings: [-0.2, 0.2],
    crest: [0.05, 0.56, 0.15],
    clasp: [
      { limb: 'armN', to: 'chest', when: [-2, 5, 42, 45.5] },
      { limb: 'armF', to: 'hips', when: [-2, 5, 42, 45.5] },
    ],
  },
  stout: 1.15,
  coat: 'scale',
  echo: { dark: [0.022, 0.016, 0.02], pale: [0.4, 0.31, 0.29], glow: [1, 0.22, 0.16], rim: 1.1 },
  gold: { deep: [0.5, 0.19, 0.03], bright: [1, 0.66, 0.22], engraving: 'net' },
  jewel: { low: [0.78, 0.1, 0.01], high: [1, 0.62, 0.16] },
  halo: { rays: 'sun', heart: [1, 0.78, 0.32], rim: [1, 0.5, 0.14] },
  wings: {
    kind: 'blade',
    rows: [
      { n: 8, len: (i) => 0.78 + 0.74 * Math.sin((0.18 + i * 0.62) * Math.PI) ** 1.2, w: 0.112, gap: 0.14 },
      { n: 7, len: (i) => 0.42 + 0.26 * i, w: 0.082, gap: 0.03 },
    ],
  },
  regalia,
};
