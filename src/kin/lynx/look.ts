import type { Look } from '../../render/look';
import { V, TAU, peak, type Smith } from '../../render/smith';

function regalia(s: Smith) {
  for (const S of ['L', 'R'] as const) {
    const z = S === 'L' ? -1 : 1, out = z * Math.PI / 2 * -1, arm = s.bone('arm' + S), fore = s.bone('fore' + S), hand = s.bone('hand' + S), shin = s.bone('shin' + S), foot = s.bone('foot' + S);
    // `out` = the side of a hanging limb that faces away from the body.
    s.cuff({ bone: 'fore' + S, near: ['fore' + S, 'hand' + S], from: fore, to: hand, t: [.34, .98], pad: .018, flare: [.03, .004], foot: peak(out, 5, .11), reach: .26 });
    const c = s.cuff({ bone: 'fore' + S, near: ['fore' + S, 'hand' + S], from: fore, to: hand, t: [.62, .74], pad: .034, reach: .26, roll: .008 }); const g = c(.5, out, .012); s.gem('fore' + S, g.p, g.n, .034, 1.7);
    s.cuff({ bone: 'shin' + S, near: ['shin' + S, 'foot' + S], from: shin, to: foot, t: [.5, .95], pad: .016, flare: [.028, .006], foot: peak(0, 5, .13), reach: .26 });
    const k = s.cuff({ bone: 'shin' + S, near: ['shin' + S, 'foot' + S], from: shin, to: foot, t: [.72, .82], pad: .032, reach: .26, roll: .008 })(.6, 0, .012); s.gem('shin' + S, k.p, k.n, .032, 1.7);
    // Shoulders: a cloud plate with a scroll of wind, and two lames that follow the arm.
    const d = V(.12, .62, z), near = ['arm' + S, 'chest'], at = arm.clone().add(V(0, -.03, z * .02));
    s.cuff({ bone: 'arm' + S, near, from: arm, to: fore, t: [.34, .52], pad: .03, flare: [0, .035], mid: out, arc: 3.4, top: peak(out, 4, .07), reach: .3 });
    s.cuff({ bone: 'arm' + S, near, from: arm, to: fore, t: [.18, .38], pad: .05, flare: [0, .04], mid: out, arc: 3.6, top: peak(out, 4, .06), reach: .3 });
    const q = s.dome({ bone: 'arm' + S, c: at, dir: d, near, open: 1.02, pad: .062, lift: .03, edge: (a) => Math.abs(Math.sin(a * 2.5)) * .1 });
    const scroll = (turn: number, a0: number, size: number, off: number) => s.wire('arm' + S, Array.from({ length: 17 }, (_, i) => { const u = i / 16; return q.point(off + size * u ** .8, a0 + turn * u * 5.4, .008); }), .017, true);
    scroll(z, .4, .78, .05); scroll(-z, 3.6, .8, .12);
    s.gem('arm' + S, q.point(0, 0, .012), d, .046, 1);
    for (const [a, l] of [[-.55, .2], [-.1, .28], [.35, .2]]) { const p = q.point(.84, a * z + Math.PI * .5 * 0, 0), dir = V(-.75, .8, z * .35 + a * .5); s.spike('arm' + S, p, dir, l, .04, V(0, 0, 1), .45, .2); }
  }
  // Pendant around the Core.
  const cy = s.bone('chest').y + .08, c = V(s.bone('chest').x, cy, 0), front = s.surface(c, V(1, 0, 0), ['chest', 'spine'], .985), P = V(c.x + front + .012, cy, 0), n = V(1, .12, 0).normalize();
  s.gem('chest', P.clone().addScaledVector(n, .02), n, .062, 1.75);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, dir = V(0, Math.cos(a), Math.sin(a)), l = i === 6 ? .26 : i % 2 ? .085 : .13; s.spike('chest', P.clone().add(V(-.006, Math.cos(a) * .09, Math.sin(a) * .055)), dir, l, .026, n, .6, .2); }
  s.wire('chest', Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * TAU; return P.clone().add(V(.012, Math.cos(a) * .118, Math.sin(a) * .074)); }), .014);
  for (const z of [-1, 1]) s.wire('chest', [[.02, .05, .07], [.0, .1, .14], [-.05, .17, .2], [-.12, .26, .24]].map(([x, y, w]) => { const h = V(c.x, cy + y, 0), d = V(1, 0, z * w * 3.2).normalize(), r = s.surface(h, d, ['chest', 'armL', 'armR'], .97, .5); return r ? h.addScaledVector(d, r + .012) : P.clone().add(V(x, y, z * w)); }), .013);
  // Diadem.
  const head = s.bone('head').add(V(.03, .16, 0)), brow = (e: number, y: number) => { const d = V(Math.cos(e) * Math.cos(y), Math.sin(e), Math.cos(e) * Math.sin(y)); return { p: head.clone().addScaledVector(d, s.surface(head, d, ['head', 'jaw'], .985, .42) + .008), d }; };
  s.wire('head', [-1.15, -.75, -.38, 0, .38, .75, 1.15].map((y) => brow(.66 - Math.abs(y) * .1, y).p), .015);
  for (const [y, l] of [[-.5, .1], [-.25, .15], [0, .24], [.25, .15], [.5, .1]]) { const b = brow(.68, y); s.spike('head', b.p, V(.18, 1, y * .7), l, .032, b.d, .5, .22); }
  const jewel = brow(.6, 0); s.gem('head', jewel.p.addScaledVector(jewel.d, .012), jewel.d, .034, 1.5);
}

export const lynx: Look = {
  limbs: { arm: 1.46, leg: 1.2 }, ink: .0042, twin: .42,   // fur tufts need a finer pen
  body: {
    breath: 5.4, stride: 5, step: .19, blink: 0, tumble: 34, land: .055, elbows: .1, reach: .27, hide: .15, claws: .2, lying: .3, float: 1, sweep: 'leg', cape: true,
    wings: [-.12, .16], crest: [.05, .56, .15],
    clasp: [{ limb: 'armN', to: 'armF', when: [-2, 4, 28, 33], gap: .1 }, { limb: 'armF', to: 'armN', when: [-2, 4, 28, 33], gap: .1 }, { limb: 'legN', to: 'spine', when: [9, 16, 30, 34] }, { limb: 'legF', to: 'hips', when: [9, 16, 30, 34] }],
  },
  coat: 'fur',
  echo: { dark: [.03, .025, .09], pale: [.36, .46, .80], glow: [.35, .55, 1], rim: .8 },
  gold: { deep: [.52, .27, .07], bright: [1, .76, .40], engraving: 'wave' }, jewel: { low: [.02, .42, .34], high: [.55, 1, .82] },
  halo: { rays: 'bolts', heart: [1, .78, .32], rim: [.45, 1, .82] },
  wings: { kind: 'feather', rows: [{ n: 11, len: (i) => .78 + .72 * i ** .8, w: .092 }, { n: 10, len: (i) => .46 + .34 * i, w: .078 }, { n: 9, len: (i) => .24 + .14 * i, w: .062 }], sky: [[1, .97, .9], [.36, 1, .8], [.52, .40, 1]], shaft: [.9, 1, .95], ribbons: true },
  regalia,
};
