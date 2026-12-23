import type { Look } from '../../render/look';
import { V, TAU, peak, type Smith } from '../../render/smith';


/** Dawn: thin rose gold on a bird that must still fly. Rays of a low sun behind the head, a clasp of ice on the breast. */
function regalia(s: Smith) {
  for (const S of ['L', 'R'] as const) {
    const z = S === 'L' ? -1 : 1, out = z * Math.PI / 2 * -1, arm = s.bone('arm' + S), fore = s.bone('fore' + S), hand = s.bone('hand' + S), shin = s.bone('shin' + S), foot = s.bone('foot' + S);
    const g = s.cuff({ bone: 'shin' + S, near: ['shin' + S], from: shin, to: foot, t: [.44, .90], pad: .018, flare: [.012, .02], foot: peak(0, 4, .10), top: peak(0, 5, .05), reach: .16 })(.62, 0, .014); s.gem('shin' + S, g.p, g.n, .026, 2);
    s.cuff({ bone: 'shin' + S, near: ['shin' + S], from: shin, to: foot, t: [.80, .87], pad: .034, reach: .16, roll: .008 });
    const b = s.cuff({ bone: 'fore' + S, near: ['fore' + S], from: fore, to: hand, t: [.42, .92], pad: .016, flare: [.02, .006], foot: peak(out, 4, .09), reach: .17 })(.62, out, .012); s.gem('fore' + S, b.p, b.n, .026, 1.9);
    // Shoulders: half a sun rising over the joint.
    const d = V(.08, .7, z), at = arm.clone().add(V(0, -.05, z * .01)), q = s.dome({ bone: 'arm' + S, c: at, dir: d, near: ['arm' + S, 'chest'], open: .80, pad: .05, lift: .03 }), hub = q.point(0, 0, .006);
    s.boss('arm' + S, hub, q.dir, .085, .026); s.gem('arm' + S, hub.clone().addScaledVector(q.dir, .016), q.dir, .046, 1);
    for (let i = 0; i < 7; i++) { const a = (i / 6 - .5) * 2.6 + (z > 0 ? 0 : 0), p = q.point(.62, a, .012), dir = q.point(1.0, a, .10).sub(p); s.spike('arm' + S, p, dir, .20 + .10 * Math.cos((i / 6 - .5) * 3), .026, q.dir, .5, .2); }
  }
  // Clasp: a snow crystal of gold with the splinter in the middle.
  const cy = s.bone('chest').y + .06, c = V(s.bone('chest').x, cy, 0), front = s.surface(c, V(1, 0, 0), ['chest', 'spine'], .985), P = V(c.x + front + .02, cy, 0), n = V(1, .08, 0).normalize();
  s.boss('chest', P, n, .085, .03); s.gem('chest', P.clone().addScaledVector(n, .024), n, .056, 1.5);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, dir = V(-.04, Math.cos(a), Math.sin(a)), at = P.clone().add(V(0, Math.cos(a) * .07, Math.sin(a) * .07)); s.spike('chest', at, dir, i === 3 ? .30 : .17, .024, n, .6, .2); for (const k of [-1, 1]) s.spike('chest', at.clone().addScaledVector(dir, .06), V(-.04, Math.cos(a + k * .8), Math.sin(a + k * .8)), .075, .014, n, .6, .2); }
  for (const k of [.10, .55]) s.cuff({ bone: k < .3 ? 'neck1' : 'neck2', near: ['neck1', 'neck2'], from: s.bone(k < .3 ? 'neck1' : 'neck2'), to: s.bone(k < .3 ? 'neck2' : 'head'), t: [k, k + .2], pad: .016, reach: .22, roll: .012 });
  // Crown: long rays in a fan, tallest in the middle.
  const head = s.bone('head').add(V(.03, .13, 0));
  for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, d = V(-.25, Math.cos(u * 1.15), Math.sin(u * 1.15)).normalize(), r = s.surface(head, d, ['head'], .97, .34) || .12; s.spike('head', head.clone().addScaledVector(d, r - .02), V(-.5, Math.cos(u * 1.05), Math.sin(u * 1.05)), i % 2 ? .20 : .34 - Math.abs(u) * .08, .022, V(1, .3, 0), .5, .25); }
  s.wire('head', Array.from({ length: 13 }, (_, i) => { const u = (i / 12 - .5) * 2.5, d = V(-.06, Math.cos(u), Math.sin(u)).normalize(), r = s.surface(head, d, ['head'], .97, .34) || .12; return head.clone().addScaledVector(d, r + .006); }), .014);
  const fd = V(.62, .78, 0).normalize(), fr = s.surface(head, fd, ['head'], .97, .34) || .12; s.gem('head', head.clone().addScaledVector(fd, fr + .008), fd, .03, 1.7);
}

export const crane: Look = {
  limbs: { arm: 1.12, leg: 1.04 }, ink: .0042, twin: .5,
  body: {
    breath: 2.4, stride: 5, step: .24, blink: .7, tumble: 34, land: .055, elbows: .1, reach: .27, hide: .15, claws: .42, lying: .3, float: 1, sweep: 'still', cape: true, plumed: true,
    wings: [-.12, .16], crest: [-.16, .24, .06],
    clasp: [{ limb: 'armN', to: 'armF', when: [-2, 4, 40, 43.5], gap: .08 }, { limb: 'armF', to: 'armN', when: [-2, 4, 40, 43.5], gap: .08 }],
  },
  coat: 'scale',
  echo: { dark: [.03, .025, .09], pale: [.36, .46, .80], glow: [.35, .55, 1], rim: .8 },
  gold: { deep: [.56, .24, .16], bright: [1, .70, .52], engraving: 'wave' }, jewel: { low: [.04, .34, .72], high: [.72, .94, 1] },
  halo: { rays: 'snow', heart: [1, .66, .52], rim: [.55, .88, 1] },
  // Dawn wears its colours from the horizon up.
  wings: { kind: 'feather', rows: [{ n: 11, len: (i) => .78 + .72 * i ** .8, w: .092 }, { n: 10, len: (i) => .46 + .34 * i, w: .078 }, { n: 9, len: (i) => .24 + .14 * i, w: .062 }], sky: [[1, .95, .90], [1, .60, .50], [.42, .80, 1]], shaft: [1, .94, .92], ribbons: true },
  regalia,
};
