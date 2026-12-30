import { face } from './face';
import type { Look } from '../../render/look';
import { TAU, V, peak, type Smith } from '../../render/smith';

/** Gold of the thunder sign: six petals on the chest, oak on the shoulders, a crown of sparks. */
function regalia(s: Smith) {
  for (const S of ['L', 'R'] as const) {
    const z = S === 'L' ? -1 : 1,
      fore = s.bone('fore' + S),
      hand = s.bone('hand' + S),
      shin = s.bone('shin' + S),
      foot = s.bone('foot' + S);
    const g = s.cuff({
      bone: 'fore' + S,
      near: ['fore' + S],
      from: fore,
      to: hand,
      t: [0.3, 0.9],
      pad: 0.016,
      flare: [0.03, 0.006],
      top: peak((-z * Math.PI) / 2, 3, 0.07),
      reach: 0.24,
    })(0.55, (-z * Math.PI) / 2, 0.012);
    s.gem('fore' + S, g.p, g.n, 0.028, 1.4);
    const k = s.cuff({
      bone: 'shin' + S,
      near: ['shin' + S, 'foot' + S],
      from: shin,
      to: foot,
      t: [0.16, 0.84],
      pad: 0.014,
      flare: [0.024, 0.01],
      top: peak(0, 3, 0.09),
      reach: 0.24,
    })(0.5, 0, 0.012);
    s.gem('shin' + S, k.p, k.n, 0.03, 1.5);
  }
  // The rosette over the heart: six petals of light inside a ring.
  const chest = s.bone('chest'),
    cy = chest.y + 0.02,
    c = V(chest.x, cy, 0),
    front = s.surface(c, V(1, 0, 0), ['chest', 'spine'], 0.985),
    P = V(c.x + front + 0.012, cy, 0),
    n = V(1, 0.14, 0).normalize();
  s.boss('chest', P, n, 0.05, 0.03);
  s.gem('chest', P.clone().addScaledVector(n, 0.03), n, 0.04);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU,
      way = V(-0.06 * Math.cos(a), Math.cos(a), Math.sin(a));
    s.spike('chest', P.clone().addScaledVector(way, 0.05), way, 0.12, 0.03, n, 0.5, 0.2);
  }
  s.wire(
    'chest',
    Array.from({ length: 37 }, (_, i) => {
      const a = (i / 36) * TAU;
      return P.clone().add(V(-0.02 - 0.03 * Math.abs(Math.sin(a)), Math.cos(a) * 0.19, Math.sin(a) * 0.19));
    }),
    0.011,
  );
  // Crown: six short flashes, the middle ones higher.
  const head = s.bone('head'),
    top = head.clone().add(V(0.02, 0.13, 0));
  for (let i = 0; i < 7; i++) {
    const u = (i - 3) / 3,
      d = V(0.32 - Math.abs(u) * 0.3, 0.72 - Math.abs(u) * 0.34, Math.sin(u * 1.25)).normalize(),
      r = s.surface(top, d, ['head', 'hair1'], 0.97, 0.42) || 0.15,
      root = top.clone().addScaledVector(d, r - 0.01),
      way = V(-0.1, 1, Math.sin(u * 0.9) * 0.7).normalize();
    s.spike('head', root, way, i % 2 ? 0.09 : 0.17 - Math.abs(u) * 0.05, 0.026, V(1, 0.2, 0), 0.4, 0.3);
    if (i % 2 === 0) s.gem('head', root.clone().add(V(0.012, 0, 0)), V(1, 0.2, 0).normalize(), 0.016);
  }
}

export const god: Look = {
  limbs: { arm: 1.12, leg: 1.12, all: 1.08 },
  toon: { head: 1.16, hand: 1.22, foot: 1.08 },
  face,
  ink: 0.0055,
  twin: 0.5,
  body: {
    loose: [
      { bones: ['cloth1', 'cloth2', 'cloth3'], pull: 0.06, keep: 0.87, weight: 0.0042, bend: 0.9, floor: true },
      { bones: ['hair1', 'hair2'], pull: 0.16, keep: 0.78, weight: 0.002, bend: 0.5 },
      { bones: ['sash1', 'sash2'], pull: 0.08, keep: 0.84, weight: 0.004, bend: 0.9 },
      { bones: ['wispL'], pull: 0.26, keep: 0.74, weight: 0.001, bend: 0.4 },
      { bones: ['wispR'], pull: 0.26, keep: 0.74, weight: 0.001, bend: 0.4 },
    ],
    breath: 2.5,
    stride: 5.8,
    tumble: 40,
    land: 0.07,
    elbows: 0.12,
    reach: 0.06,
    hide: 0.14,
    claws: 0.62,
    lying: 0.3,
    jaw: 21,
    float: 0.9,
    sweep: 'still',
    tool: {
      bones: 'axe',
      reach: {
        heavy: 0.5,
        low: 0.42,
        sweep: 0.5,
        airLight: 0.42,
        airHeavy: 0.5,
        crown: 0.5,
        lunge: 0.5,
        elbow: -0.25,
        hook: 0.42,
        rise: 0.4,
      },
    },
    cape: true,
    wings: [-0.2, 0.12],
    crest: [-0.04, 0.2, 0.13],
    clasp: [
      { limb: 'armN', to: 'chest', when: [2, 9, 27, 31] },
      { limb: 'armF', to: 'hips', when: [2, 9, 27, 31] },
    ],
  },
  stout: 1.1,
  coat: 'robe',
  echo: { dark: [0.03, 0.03, 0.06], pale: [0.34, 0.36, 0.5], glow: [1, 0.86, 0.4], rim: 0.9 },
  gold: { deep: [0.62, 0.32, 0.06], bright: [1, 0.82, 0.36], engraving: 'wave' },
  jewel: { low: [0.16, 0.34, 0.95], high: [0.62, 0.84, 1] },
  halo: { rays: 'rosette', heart: [1, 0.95, 0.72], rim: [1, 0.72, 0.24] },
  // An eagle's, broad and dark at the root, with light running out along every feather.
  wings: {
    kind: 'feather',
    rows: [
      { n: 11, len: (i) => 0.78 + 0.62 * Math.sin((0.16 + i * 0.7) * Math.PI), w: 0.13 },
      { n: 9, len: (i) => 0.5 + 0.34 * i, w: 0.11 },
      { n: 7, len: (i) => 0.3 + 0.2 * i, w: 0.09 },
    ],
    sky: [
      [1, 0.98, 0.86],
      [1, 0.76, 0.3],
      [0.42, 0.56, 1],
    ],
    shaft: [1, 0.96, 0.8],
    ribbons: true,
  },
  regalia,
};
