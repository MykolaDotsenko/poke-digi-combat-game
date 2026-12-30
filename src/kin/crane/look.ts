import { face } from './face';
import type { Look } from '../../render/look';
import { V, TAU, peak, type Smith } from '../../render/smith';

/** Dawn: thin rose gold on a bird that must still fly. Rays of a low sun behind the head, a clasp of ice on the breast. */
function regalia(s: Smith) {
  for (const S of ['L', 'R'] as const) {
    const z = S === 'L' ? -1 : 1,
      out = ((z * Math.PI) / 2) * -1,
      arm = s.bone('arm' + S),
      fore = s.bone('fore' + S),
      hand = s.bone('hand' + S),
      shin = s.bone('shin' + S),
      foot = s.bone('foot' + S);
    const g = s.cuff({
      bone: 'shin' + S,
      near: ['shin' + S],
      from: shin,
      to: foot,
      t: [0.44, 0.9],
      pad: 0.018,
      flare: [0.012, 0.02],
      foot: peak(0, 4, 0.1),
      top: peak(0, 5, 0.05),
      reach: 0.16,
    })(0.62, 0, 0.014);
    s.gem('shin' + S, g.p, g.n, 0.026, 2);
    s.cuff({ bone: 'shin' + S, near: ['shin' + S], from: shin, to: foot, t: [0.8, 0.87], pad: 0.034, reach: 0.16, roll: 0.008 });
    const b = s.cuff({
      bone: 'fore' + S,
      near: ['fore' + S],
      from: fore,
      to: hand,
      t: [0.42, 0.92],
      pad: 0.016,
      flare: [0.02, 0.006],
      foot: peak(out, 4, 0.09),
      reach: 0.17,
    })(0.62, out, 0.012);
    s.gem('fore' + S, b.p, b.n, 0.026, 1.9);
    // Shoulders: half a sun rising over the joint.
    const d = V(0.08, 0.7, z),
      at = arm.clone().add(V(0, -0.05, z * 0.01)),
      q = s.dome({ bone: 'arm' + S, c: at, dir: d, near: ['arm' + S, 'chest'], open: 0.8, pad: 0.05, lift: 0.03 }),
      hub = q.point(0, 0, 0.006);
    s.boss('arm' + S, hub, q.dir, 0.085, 0.026);
    s.gem('arm' + S, hub.clone().addScaledVector(q.dir, 0.016), q.dir, 0.046, 1);
    for (let i = 0; i < 7; i++) {
      const a = (i / 6 - 0.5) * 2.6 + (z > 0 ? 0 : 0),
        p = q.point(0.62, a, 0.012),
        dir = q.point(1.0, a, 0.1).sub(p);
      s.spike('arm' + S, p, dir, 0.2 + 0.1 * Math.cos((i / 6 - 0.5) * 3), 0.026, q.dir, 0.5, 0.2);
    }
  }
  // Clasp: a snow crystal of gold with the splinter in the middle.
  const cy = s.bone('chest').y + 0.06,
    c = V(s.bone('chest').x, cy, 0),
    front = s.surface(c, V(1, 0, 0), ['chest', 'spine'], 0.985),
    P = V(c.x + front + 0.02, cy, 0),
    n = V(1, 0.08, 0).normalize();
  s.boss('chest', P, n, 0.085, 0.03);
  s.gem('chest', P.clone().addScaledVector(n, 0.024), n, 0.056, 1.5);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU,
      dir = V(-0.04, Math.cos(a), Math.sin(a)),
      at = P.clone().add(V(0, Math.cos(a) * 0.07, Math.sin(a) * 0.07));
    s.spike('chest', at, dir, i === 3 ? 0.3 : 0.17, 0.024, n, 0.6, 0.2);
    for (const k of [-1, 1])
      s.spike(
        'chest',
        at.clone().addScaledVector(dir, 0.06),
        V(-0.04, Math.cos(a + k * 0.8), Math.sin(a + k * 0.8)),
        0.075,
        0.014,
        n,
        0.6,
        0.2,
      );
  }
  for (const k of [0.1, 0.55])
    s.cuff({
      bone: k < 0.3 ? 'neck1' : 'neck2',
      near: ['neck1', 'neck2'],
      from: s.bone(k < 0.3 ? 'neck1' : 'neck2'),
      to: s.bone(k < 0.3 ? 'neck2' : 'head'),
      t: [k, k + 0.2],
      pad: 0.016,
      reach: 0.22,
      roll: 0.012,
    });
  // Crown: long rays in a fan, tallest in the middle.
  const head = s.bone('head').add(V(0.03, 0.13, 0));
  for (let i = 0; i < 9; i++) {
    const u = (i - 4) / 4,
      d = V(-0.25, Math.cos(u * 1.15), Math.sin(u * 1.15)).normalize(),
      r = s.surface(head, d, ['head'], 0.97, 0.34) || 0.12;
    s.spike(
      'head',
      head.clone().addScaledVector(d, r - 0.02),
      V(-0.5, Math.cos(u * 1.05), Math.sin(u * 1.05)),
      i % 2 ? 0.2 : 0.34 - Math.abs(u) * 0.08,
      0.022,
      V(1, 0.3, 0),
      0.5,
      0.25,
    );
  }
  s.wire(
    'head',
    Array.from({ length: 13 }, (_, i) => {
      const u = (i / 12 - 0.5) * 2.5,
        d = V(-0.06, Math.cos(u), Math.sin(u)).normalize(),
        r = s.surface(head, d, ['head'], 0.97, 0.34) || 0.12;
      return head.clone().addScaledVector(d, r + 0.006);
    }),
    0.014,
  );
  const fd = V(0.62, 0.78, 0).normalize(),
    fr = s.surface(head, fd, ['head'], 0.97, 0.34) || 0.12;
  s.gem('head', head.clone().addScaledVector(fd, fr + 0.008), fd, 0.03, 1.7);
}

export const crane: Look = {
  limbs: { arm: 1.12, leg: 1.04 },
  toon: { head: 1.22, hand: 1, foot: 1.08 },
  face,
  ink: 0.0042,
  twin: 0.5,
  body: {
    loose: [
      { bones: ['tail1', 'tail2', 'tail3'], pull: 0.24, keep: 0.74, weight: 0, bend: 0.4 },
      { bones: ['cloth1', 'cloth2'], pull: 0.07, keep: 0.86, weight: 0.0035, bend: 1.1 },
      { bones: ['crest'], pull: 0.2, keep: 0.8, weight: 0, bend: 0.5 },
    ],
    breath: 2.4,
    stride: 5.2,
    tumble: 34,
    land: 0.055,
    elbows: 0.1,
    reach: 0.27,
    hide: 0.15,
    claws: 0.42,
    lying: 0.3,
    float: 1,
    sweep: 'still',
    cape: true,
    plumed: true,
    wings: [-0.12, 0.16],
    crest: [-0.16, 0.24, 0.06],
    clasp: [
      { limb: 'armN', to: 'armF', when: [-2, 4, 40, 43.5], gap: 0.08 },
      { limb: 'armF', to: 'armN', when: [-2, 4, 40, 43.5], gap: 0.08 },
    ],
  },
  stout: 0.75,
  coat: 'scale',
  echo: { dark: [0.03, 0.025, 0.09], pale: [0.36, 0.46, 0.8], glow: [0.35, 0.55, 1], rim: 0.8 },
  gold: { deep: [0.56, 0.24, 0.16], bright: [1, 0.7, 0.52], engraving: 'wave' },
  jewel: { low: [0.04, 0.34, 0.72], high: [0.72, 0.94, 1] },
  halo: { rays: 'snow', heart: [1, 0.66, 0.52], rim: [0.55, 0.88, 1] },
  // Dawn wears its colours from the horizon up.
  wings: {
    kind: 'feather',
    rows: [
      { n: 11, len: (i) => 0.78 + 0.72 * i ** 0.8, w: 0.092 },
      { n: 10, len: (i) => 0.46 + 0.34 * i, w: 0.078 },
      { n: 9, len: (i) => 0.24 + 0.14 * i, w: 0.062 },
    ],
    sky: [
      [1, 0.95, 0.9],
      [1, 0.6, 0.5],
      [0.42, 0.8, 1],
    ],
    shaft: [1, 0.94, 0.92],
    ribbons: true,
  },
  regalia,
};
