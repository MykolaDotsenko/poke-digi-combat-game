import { corners } from '../../kin/god/mouth';
import type { Look } from '../../render/look';
import { V, peak, type Smith } from '../../render/smith';
import { god } from '../../kin/god/look';
import { def } from '../../sim/fighter';
import { avatar } from './falcon';

/** What he would never have made for himself: eight rays on the chest, links on the arms, a crown of nails still glowing. */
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
        t: [0.3, 0.9],
        pad: 0.018,
        flare: [0.03, 0.012],
        top: peak(out, 2, 0.05),
        reach: 0.28,
      })(0.5, out, 0.012);
      s.gem(bone, g.p, g.n, 0.032, 1.3);
    }
  }
  const chest = s.bone('chest'),
    c = V(chest.x, chest.y + 0.02, 0),
    front = s.surface(c, V(1, 0, 0), ['chest', 'spine'], 0.985),
    P = V(c.x + front + 0.016, c.y, 0),
    n = V(1, 0.14, 0).normalize(),
    at = (a: number, r: number) => P.clone().add(V(-0.02 - 0.24 * r * Math.abs(Math.sin(a)), Math.cos(a) * r, Math.sin(a) * r));
  s.boss('chest', P, n, 0.052, 0.034);
  s.gem('chest', P.clone().addScaledVector(n, 0.034), n, 0.044);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    s.spike('chest', at(a, 0.06), V(-0.08, Math.cos(a), Math.sin(a)), i % 2 ? 0.085 : 0.15, i % 2 ? 0.018 : 0.026, n, 0.5, 0.25);
    if (i % 2) s.gem('chest', at(a, 0.17), n, 0.013);
  }
  s.wire(
    'chest',
    Array.from({ length: 41 }, (_, i) => at((i / 40) * Math.PI * 2, 0.205)),
    0.012,
  );
  // Seven nails, square ones, driven into nothing.
  const head = s.bone('head'),
    top = head.clone().add(V(0, 0.13, 0));
  for (let i = 0; i < 7; i++) {
    const u = (i - 3) / 3,
      d = V(0.32 - Math.abs(u) * 0.32, 0.7 - Math.abs(u) * 0.28, Math.sin(u * 1.3)).normalize(),
      r = s.surface(top, d, ['head', 'hair1', 'crest'], 0.97, 0.42) || 0.16,
      root = top.clone().addScaledVector(d, r - 0.012),
      way = V(-0.04 - 0.14 * Math.abs(u), 1, Math.sin(u * 1.1) * 0.75).normalize(),
      long = i % 2 ? 0.1 : 0.18 - Math.abs(u) * 0.05;
    s.spike('head', root, way, long, 0.026, V(1, 0.2, 0), 0.9, 0.6);
    s.gem('head', root.clone().addScaledVector(way, long), way, 0.014);
  }
}

const look: Partial<Look> = {
  limbs: { arm: 1.12, leg: 1.08, all: 1.07 },
  toon: { head: 1.13, hand: 1.2, foot: 1.1 },
  face: {
    cub: { eye: { at: [0.182, 0.573, 0.066], aside: 24, bulge: 0.03, size: [0.042, 0.04], lid: [0.76, 0.42, 0.2] }, muscles: [] },
    body: {
      eye: { at: [0.1877, 2.1924, 0.0613], aside: 23, size: [0.0435, 0.0375], lid: [1.1, 0.6, 0.38] },
      muscles: [
        {
          name: 'brow',
          on: 'head',
          at: [0.203, 2.25, 0.056],
          reach: [0.075, 0.038, 0.075],
          does: { tilt: [0.004, -0.008, -0.004, -14], wide: [0, 0.013, 0] },
        },
        ...corners([0.2018, 2.1038, 0.0353]),
      ],
    },
    nano: {
      eye: { at: [0.1877, 2.1924, 0.0613], aside: 23, size: [0.0435, 0.0375], lid: [1.1, 0.6, 0.38] },
      muscles: corners([0.2018, 2.1038, 0.0353]),
    },
    temper: {
      calm: { up: 0.36, low: 0.06, tilt: 0.35 },
      keen: { up: 0.34, low: 0.16, tilt: 0.65 },
      strike: { up: 0.26, low: 0.22, tilt: 1 },
      awe: { wide: 0.7, tilt: -0.25, gape: 5 },
      glad: { up: 0.44, low: 0.5, smile: 0.8, gape: 5 },
      proud: { up: 0.42, low: 0.24, tilt: 0.1, smile: 0.5 },
    },
  },
  body: {
    ...god.body,
    loose: [
      // two joints of beard, and a tail that has seen as much fire as the rest of him
      { bones: ['wisp1', 'wisp2'], pull: 0.2, keep: 0.76, weight: 0.002, bend: 0.45 },
      { bones: ['hair1', 'hair2'], pull: 0.15, keep: 0.79, weight: 0.0024, bend: 0.6 },
      { bones: ['sash1', 'sash2'], pull: 0.15, keep: 0.76, weight: 0.0056, bend: 0.6 },
      { bones: ['cloth1'], pull: 0.14, keep: 0.8, weight: 0.005, bend: 0.5 },
    ],
    breath: 3.6,
    stride: 5.2,
    tumble: 28,
    land: 0.1,
    hide: 0.17,
    float: 0.75,
    cape: false,
    tool: {
      bones: 'hammer',
      ends: [0.28, 0.62],
      off: 'tongs',
      round: true,
      // the shoe is in the tongs until it has been thrown, and there is another one when anybody looks again
      gone: (f, scene) => {
        const { shot } = def(f).moves;
        return (
          (f.state === 'attack' && f.move === 'shot' && f.t >= shot.startup && f.t < shot.startup + 20) ||
          (f.state === 'attack' && /^(throw|crown|crater|comet|super|dive)$/.test(f.move)) ||
          scene > 0
        );
      },
      reach: {
        light2: 0.3,
        heavy: 0.56,
        low: 0.46,
        sweep: 0.56,
        airLight: 0.46,
        airHeavy: 0.56,
        crown: 0.56,
        lunge: 0.56,
        lift: 0.5,
        elbow: -0.2,
        hook: 0.46,
        trick: 0.5,
        rise: 0.46,
      },
    },
    clasp: [
      { limb: 'armN', to: 'chest', when: [2, 8, 17, 22] },
      { limb: 'armF', to: 'chest', when: [2, 8, 36, 43] },
    ],
  },
  avatar,
  echo: { dark: [0.05, 0.035, 0.06], pale: [0.38, 0.32, 0.36], glow: [1, 0.55, 0.24], rim: 0.9 },
  gold: { deep: [0.5, 0.2, 0.06], bright: [1, 0.74, 0.34], engraving: 'net' },
  jewel: { low: [0.9, 0.16, 0.04], high: [1, 0.62, 0.24] },
  // Leather and linen as iron looks a moment before it is ready.
  mantle: [
    [0.34, 0.035, 0.03],
    [1, 0.42, 0.1],
  ],
  halo: { rays: 'spark', heart: [1, 0.93, 0.74], rim: [1, 0.46, 0.14] },
  // Blades of a fan of iron, white where they were forged last.
  wings: {
    kind: 'feather',
    rows: [
      { n: 9, len: (i) => 0.82 + 0.5 * Math.sin((0.2 + i * 0.62) * Math.PI), w: 0.125 },
      { n: 8, len: (i) => 0.46 + 0.3 * i, w: 0.115 },
      { n: 6, len: (i) => 0.28 + 0.18 * i, w: 0.1 },
    ],
    sky: [
      [1, 0.94, 0.72],
      [1, 0.52, 0.16],
      [0.42, 0.36, 0.78],
    ],
    shaft: [1, 0.96, 0.8],
    ribbons: true,
  },
  regalia,
};
export default look;
