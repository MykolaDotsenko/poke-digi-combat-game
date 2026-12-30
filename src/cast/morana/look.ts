import { corners } from '../../kin/god/mouth';
import type { Look } from '../../render/look';
import { TAU, V, peak, type Smith } from '../../render/smith';
import { god } from '../../kin/god/look';
import perun from '../perun/look';

/** Her sign: the horned moon, which is also a sickle, and hoarfrost wherever it has looked. */
function regalia(s: Smith) {
  for (const S of ['L', 'R'] as const) {
    const z = S === 'L' ? -1 : 1,
      out = (-z * Math.PI) / 2,
      cuff = s.cuff({
        bone: 'fore' + S,
        near: ['fore' + S],
        from: s.bone('fore' + S),
        to: s.bone('hand' + S),
        t: [0.4, 0.92],
        pad: 0.016,
        flare: [0.03, 0.008],
        top: peak(out, 5, 0.06),
        reach: 0.26,
      })(0.5, out, 0.012);
    s.gem('fore' + S, cuff.p, cuff.n, 0.024, 1.5);
  }
  const chest = s.bone('chest'),
    c = V(chest.x, chest.y + 0.03, 0),
    front = s.surface(c, V(1, 0, 0), ['chest', 'spine'], 0.985),
    P = V(c.x + front + 0.016, c.y, 0),
    n = V(1, 0.14, 0).normalize(),
    moon = (r: number, from: number, to: number, N = 25) =>
      Array.from({ length: N }, (_, i) => {
        const a = from + ((to - from) * i) / (N - 1);
        return P.clone().add(V(-0.045 * Math.abs(Math.sin(a)) - 0.01, -Math.cos(a) * r, Math.sin(a) * r));
      });
  s.boss('chest', P, n, 0.034, 0.024);
  s.gem('chest', P.clone().addScaledVector(n, 0.024), n, 0.03);
  // horns up: the outer edge of the moon and the inner one
  s.wire('chest', moon(0.15, -2.1, 2.1), 0.011);
  s.wire(
    'chest',
    moon(0.1, -1.75, 1.75).map((p) => p.add(V(0, 0.05, 0))),
    0.008,
  );
  for (const z of [-1, 1])
    s.spike('chest', moon(0.15, 2.1 * z, 2.1 * z, 2)[0], V(-0.1, 1, -0.55 * z).normalize(), 0.08, 0.014, n, 0.5, 0.25);
  // A crown of ice needles, the middle one a horned moon lying on its back.
  const head = s.bone('head'),
    top = head.clone().add(V(0, 0.13, 0)),
    tips: ReturnType<typeof V>[] = [];
  for (let i = 0; i < 9; i++) {
    const u = (i - 4) / 4,
      d = V(0.3 - Math.abs(u) * 0.3, 0.7 - Math.abs(u) * 0.28, Math.sin(u * 1.35)).normalize(),
      r = s.surface(top, d, ['head', 'hair1', 'crest'], 0.97, 0.42) || 0.16,
      root = top.clone().addScaledVector(d, r - 0.012),
      way = V(0.02 - 0.2 * Math.abs(u), 1, Math.sin(u * 1.2) * 0.9).normalize(),
      long = (i % 2 ? 0.11 : 0.2) - Math.abs(u) * 0.05;
    s.spike('head', root, way, long, 0.015, V(1, 0.2, 0), 0.9, 0.5);
    tips.push(root.clone().add(V(0.012, 0.012, 0)));
    if (i % 2 === 0) s.gem('head', root.clone().add(V(0.014, 0.02, 0)), V(1, 0.2, 0).normalize(), 0.012);
  }
  s.wire('head', tips, 0.007);
  // and the ring of a moon halo behind the shoulders, broken at the bottom
  s.wire(
    'chest',
    Array.from({ length: 37 }, (_, i) => {
      const a = (0.1 + (i / 36) * 0.8) * TAU;
      return P.clone().add(V(-0.03 - 0.05 * Math.abs(Math.sin(a)), -Math.cos(a) * 0.24, Math.sin(a) * 0.24));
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
        ...corners([0.1697, 2.0945, 0.028]),
      ],
    },
    nano: {
      eye: { at: [0.1557, 2.1719, 0.0556], aside: 23, size: [0.0475, 0.0445], lid: [1.1, 0.72, 0.5] },
      muscles: corners([0.1697, 2.0945, 0.028]),
    },
    // She has not slept since the others lay down: the lids are never quite up, and nothing is funny.
    temper: {
      calm: { up: 0.33, low: 0.06, tilt: -0.25 },
      keen: { up: 0.29, low: 0.1, tilt: 0 },
      strike: { up: 0.3, low: 0.2, tilt: 0.5 },
      awe: { wide: 0.7, tilt: -0.4, gape: 4 },
      glad: { up: 0.56, low: 0.4, tilt: -0.3, smile: 0.45 },
      proud: { up: 0.42, low: 0.14, tilt: -0.2, smile: 0.25 },
    },
  },
  body: {
    ...god.body,
    loose: [
      { bones: ['hair1', 'hair2', 'cloth1', 'cloth2', 'cloth3'], pull: 0.12, keep: 0.86, weight: 0.003, bend: 0.8, floor: true },
      { bones: ['sash1', 'sash2'], pull: 0.12, keep: 0.82, weight: 0.0036, bend: 0.8 },
      { bones: ['wispL'], pull: 0.26, keep: 0.78, weight: 0.0012, bend: 0.5 },
      { bones: ['wispR'], pull: 0.26, keep: 0.78, weight: 0.0012, bend: 0.5 },
    ],
    breath: 1.5,
    stride: 6,
    tumble: 32,
    land: 0.04,
    hide: 0.12,
    float: 1,
    cape: false,
    tool: { ...god.body.tool!, bones: 'sickle', off: 'rattle', round: true },
  },
  avatar: { sculpt: 'morana-owl', pose: perun.avatar!.pose },
  echo: { dark: [0.03, 0.03, 0.09], pale: [0.4, 0.4, 0.6], glow: [0.76, 0.72, 1], rim: 0.9 },
  gold: { deep: [0.3, 0.34, 0.52], bright: [0.94, 0.96, 1], engraving: 'net' },
  jewel: { low: [0.3, 0.16, 0.8], high: [0.84, 0.78, 1] },
  // Silver on the night, and poppies on the linen.
  stitch: [
    [0.78, 0.82, 0.96],
    [0.62, 0.03, 0.06],
  ],
  // Her night when the moon comes out of it.
  mantle: [
    [0.08, 0.09, 0.34],
    [0.86, 0.84, 1],
  ],
  halo: { rays: 'snow', heart: [0.96, 0.96, 1], rim: [0.62, 0.54, 1] },
  // An owl's: broad, soft at the edge, and they make no sound.
  wings: {
    kind: 'feather',
    rows: [
      { n: 10, len: (i) => 0.86 + 0.5 * Math.sin((0.2 + i * 0.66) * Math.PI), w: 0.17 },
      { n: 8, len: (i) => 0.56 + 0.3 * i, w: 0.15 },
      { n: 7, len: (i) => 0.34 + 0.18 * i, w: 0.12 },
    ],
    sky: [
      [1, 1, 1],
      [0.8, 0.78, 1],
      [0.3, 0.26, 0.66],
    ],
    shaft: [0.92, 0.92, 1],
    ribbons: true,
  },
  regalia,
};
export default look;
