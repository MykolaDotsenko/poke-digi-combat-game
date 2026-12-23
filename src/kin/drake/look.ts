import * as THREE from 'three/webgpu';
import type { Look } from '../../render/look';
import { V, TAU, peak, type Smith } from '../../render/smith';

function regalia(s: Smith) {
  for (const S of ['L', 'R'] as const) {
    const z = S === 'L' ? -1 : 1, out = z * Math.PI / 2 * -1, arm = s.bone('arm' + S), fore = s.bone('fore' + S), hand = s.bone('hand' + S), shin = s.bone('shin' + S), foot = s.bone('foot' + S);
    s.cuff({ bone: 'fore' + S, near: ['fore' + S], from: fore, to: hand, t: [.2, .8], pad: .022, flare: [.04, .006], foot: peak(out, 4, .15), reach: .34 });
    s.cuff({ bone: 'fore' + S, near: ['fore' + S], from: fore, to: hand, t: [.3, .4], pad: .042, reach: .34, roll: .008 }); const g = s.cuff({ bone: 'fore' + S, near: ['fore' + S], from: fore, to: hand, t: [.62, .72], pad: .038, reach: .34, roll: .008 })(.5, out, .012); s.gem('fore' + S, g.p, g.n, .045, 1.4);
    s.cuff({ bone: 'shin' + S, near: ['shin' + S, 'foot' + S], from: shin, to: foot, t: [.36, .9], pad: .012, flare: [.02, .006], foot: peak(0, 4, .2), reach: .23 });
    const k = s.cuff({ bone: 'shin' + S, near: ['shin' + S, 'foot' + S], from: shin, to: foot, t: [.74, .84], pad: .03, reach: .23, roll: .01 })(.42, 0, .012); s.gem('shin' + S, k.p, k.n, .046, 1.4);
    // Each shoulder carries a small sun.
    const d = V(.1, .55, z), near = ['arm' + S, 'chest'], at = arm.clone().add(V(0, -.06, z * .02));
    s.cuff({ bone: 'arm' + S, near, from: arm, to: fore, t: [.38, .58], pad: .034, flare: [0, .045], mid: out, arc: 3.4, top: peak(out, 3, .08), reach: .42 });
    s.cuff({ bone: 'arm' + S, near, from: arm, to: fore, t: [.2, .42], pad: .058, flare: [0, .05], mid: out, arc: 3.6, top: peak(out, 3, .07), reach: .42 });
    const q = s.dome({ bone: 'arm' + S, c: at, dir: d, near, open: .98, pad: .07, lift: .035 }), hub = q.point(0, 0, .006);
    s.boss('arm' + S, hub, q.dir, .13, .04); s.gem('arm' + S, hub.clone().addScaledVector(q.dir, .022), q.dir, .078, 1);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, p = q.point(.56, a, .012), dir = q.point(.95, a, .05).sub(p); s.spike('arm' + S, p, dir, i % 2 ? .2 : .3, .042, q.dir, .55, .18); }
  }
  // Collar, and the sun it carries.
  const chest = s.bone('chest'), head = s.bone('head'), from = chest.clone().add(V(0, .12, 0)), near = ['chest', 'head'];
  s.cuff({ bone: 'chest', near, from, to: head, t: [.66, .98], pad: .024, flare: [.03, .012], foot: (a) => Math.max(0, Math.cos(a)) ** 4 * .15, reach: .31 });
  s.cuff({ bone: 'chest', near, from, to: head, t: [.86, .98], pad: .046, reach: .31, roll: .012 });
  const cy = chest.y + .03, c = V(chest.x, cy, 0), front = s.surface(c, V(1, 0, 0), ['chest', 'spine'], .985), P = V(c.x + front + .006, cy, 0), n = V(1, .1, 0).normalize();
  s.boss('chest', P, n, .135, .045); s.gem('chest', P.clone().addScaledVector(n, .03), n, .088, 1);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; s.spike('chest', P.clone().add(V(.004, Math.cos(a) * .125, Math.sin(a) * .125)), V(-.12, Math.cos(a), Math.sin(a)), i % 2 ? .1 : .17, .032, n, .55, .18); }
  // Crystal fire along the spine, tallest between the shoulders.
  const line = ['head', 'chest', 'spine', 'hips', 'tail1', 'tail2', 'tail3'].map((b) => s.bone(b)), names = ['head', 'chest', 'spine', 'hips', 'tail1', 'tail2', 'tail3'], end = line[6].clone().add(line[6].clone().sub(line[5]).multiplyScalar(1.2));
  const path = new THREE.CatmullRomCurve3([...line, end]), N = 21;
  for (let i = 0; i < N; i++) {
    const u = .03 + (i / (N - 1)) * .9, p = path.getPoint(u), t = path.getTangent(u), up = V(t.y, -t.x, 0).normalize(); if (up.x > 0 && up.y < 0) up.negate(); if (up.x > .2) up.negate();
    const seg = Math.min(6, Math.round(u * 7)), r = s.ridge(p, up, t), size = .1 + .3 * Math.exp(-(((u - .2) / .17) ** 2)) + .07 * (1 - u); if (!r) continue;
    const root = p.clone().addScaledVector(up, r - .03), lean = up.clone().addScaledVector(t, .38);
    s.spike(names[seg], root, lean, size, size * .24, V(0, 0, 1), .55, .3, true);
    if (size > .2) for (const z of [-1, 1]) s.spike(names[seg], root.clone().add(V(0, 0, z * .07)), lean.clone().add(V(0, 0, z * .5)), size * .55, size * .13, V(0, 0, 1), .7, .3, true);
  }
}

export const drake: Look = {
  limbs: { arm: 1.42, leg: 1.16 }, ink: .007, twin: .5,
  body: {
    breath: 3.2, stride: 4, step: .24, blink: .4, tumble: 40, land: .075, elbows: .3, reach: .33, hide: .22, claws: .2, lying: .42, float: .8, sweep: 'tail',
    wings: [-.2, .2], crest: [.05, .56, .15],
    clasp: [{ limb: 'armN', to: 'chest', when: [-2, 5, 42, 45.5] }, { limb: 'armF', to: 'hips', when: [-2, 5, 42, 45.5] }],
  },
  coat: 'scale',
  echo: { dark: [.022, .016, .02], pale: [.40, .31, .29], glow: [1, .22, .16], rim: 1.1 },
  gold: { deep: [.50, .19, .03], bright: [1, .66, .22], engraving: 'net' }, jewel: { low: [.78, .10, .01], high: [1, .62, .16] },
  halo: { rays: 'sun', heart: [1, .78, .32], rim: [1, .5, .14] },
  wings: { kind: 'blade', rows: [{ n: 8, len: (i) => .78 + .74 * Math.sin((.18 + i * .62) * Math.PI) ** 1.2, w: .112, gap: .14 }, { n: 7, len: (i) => .42 + .26 * i, w: .082, gap: .03 }] },
  regalia,
};
