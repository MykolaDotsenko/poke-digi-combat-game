import * as THREE from 'three/webgpu';
import { PALETTE } from '../../render/fx';
import { least, type Act, type Show } from '../../render/show';
import { slam } from '../lynx/show';
import { STILL } from './rules';

const P = PALETTE.frost, spot = new THREE.Vector3();
/** On one skate: a scratch, a thin track, a little breath behind him. */
const glide = ({ k: { fx }, f, m, n, st, x, d, rig }: Act) => {
  if (f.t > 4 && n < m.active) { fx.scrape(rig.foot, d, 'frost'); if (st === 1) { fx.scar(x - d * .3, .1, .8, .05, P.core, 1.4); fx.breathe(x - d * .4, .12, 1, -d); } }
  else if (st === 2 && !f.touched && n === m.active) { fx.skid(x + d * .4, d * 9); fx.breathe(x + d * .4, .15, 8, d); }
};

export const crane: Show = {
  size: 1, jump: 5,
  always({ k, w, f, x, y }) { if (f.form === 2 && f.state !== 'surging' && w.tick % 3 === 0) k.fx.sky(x, y, w.tick % 24 === 0); },
  land: ({ fx }, x) => fx.dust(x, 6),
  fall(k, x) { k.fx.dust(x, 12, 1.4); k.fx.debris(x, 4); least(k, 'shake', .13); },
  hush({ k, w, x, y, rig }, u) { if (w.freeze % 2) k.fx.aura(x, y, 2.5, 'frost', true); k.fx.gather(rig.core, 'frost', u); if (w.freeze % 6 === 0) k.fx.shock(x, .05, P.mid, 2.6, .5, true); },
  moves: {
    rise({ k, f, m, n }) {
      const at = f.mark / 1000; if (m.seek && f.t > m.startup - m.seek[0] && n < 0) k.fx.omen(at, 1 - -n / m.seek[0]);
      if (!n) { k.fx.column(at); least(k, 'shake', .26); least(k, 'punch', .35); }
    },
    trick({ k: { fx }, f, st, x, y }) { if (st < 2 && f.t % 3 === 0) fx.aura(x, y, 2.4, 'frost', false); if (f.t === 1) { fx.shock(x, .05, P.mid, 1.8, .5, true); fx.breathe(x, .1, 8, 0); } },
    reply({ k, n, x, d }) { if (!n) { const at = x + d * 1.4; k.fx.arc(at - d * .5, 1.5, d, 2.1, .2, 'frost'); k.fx.line(x, x + d * 2.6, 1.45); least(k, 'shake', .16); } },
    rush: glide, lunge: glide,
    pierce({ k, f, st, n, x, d, rig }) { if (st === 0 && f.t % 3 === 0) k.fx.gather(rig.mouth, 'frost', .3); else if (!n) { k.fx.line(x + d * .3, x + d * 2.3, 1.55); k.fx.shock(x + d * 2, 1.55, P.core, 1.9, .28); k.fx.scar(x, .1, 1.6, .06, P.mid, 1.2); least(k, 'shake', .14); } },
    whirl({ k: { fx }, n, x, d, rig }) { if (n > -5 && n < 5) { fx.scrape(rig.foot, d, 'frost'); const a = n * .9; fx.breathe(x + Math.cos(a), 1.2, 1, 0); fx.splinters(x + Math.cos(a) * 1.2, 1.4, 2, 0, 4); } if (!n) fx.shock(x, 1.3, P.mid, 2.5, .3); },
    scrape({ k, n, d, rig }) { if (n > -3 && n < 6) k.fx.scrape(rig.foot, d, 'frost'); },
    sweep({ k, n, x, d, rig }) { if (n > -3 && n < 6) { k.fx.scrape(rig.foot, d, 'frost'); k.fx.scar(x + d * .5, .1, 1.3, .05, P.core, .9, Math.random() - .5); } },
    crown({ k, n, x, d }) { if (n === 1) { const at = x + d * 1.3; k.fx.bloom(at, .8, 7, .3); k.fx.shock(at, .05, P.mid, 2.1, .34, true); k.fx.breathe(at, .2, 6, d); least(k, 'shake', .15); } },
    shot({ k: { fx }, f, m, st, n, x, d, rig }) { if (st === 0 && f.t > 3) fx.gather(rig.hand, 'frost', f.t / m.startup * .3); else if (n === 1) { fx.shock(x + d * .9, 1.4, P.mid, 1.1, .2); fx.splinters(x + d * .9, 1.4, 5, d, 5); } },
    dive({ k: { fx }, w, f, st, n, x, y, d, rig }) { if (st === 1 && f.y > 0) { fx.trail(rig.foot.x, rig.foot.y, 'frost'); if (w.tick % 2 === 0) fx.breathe(x - d * .4, y + 1.4, 1, 0); } else if (!n) fx.shock(x, y + 1, P.mid, 1.5, .24); },
    super({ k, f, st, n, x, d }) { if (!n) { k.fx.line(x, x + d * 3, 1.4); least(k, 'shake', .1); } if (st === 1 && f.t === f.lastHit + 1) { const h = 1.05 + (f.nth * .37 % .8); k.fx.line(x + d * .3, x + d * 2.4, h); least(k, 'bolt', .3); } },
    comet({ k, f, m, st, x, y, d }) { if (st < 2 && f.t % 2 === 0) k.fx.aura(x, y, 2.2, 'frost', true); if (m.volley?.some(([t]) => t === f.t)) { k.fx.shock(x + d * .5, y + 1.2, P.mid, 1.1, .2); least(k, 'shake', .05); } },
    finale({ k, w, f, m, st, n, x, y, d }) {
      if (st === 1 && !f.touched) { const at = x + d * (1 + n * m.wave! / 1000); k.fx.bloom(at, .7, 3, .3); k.fx.scar(at, .05, .6, .3, P.core, 1.6, Math.random()); k.fx.breathe(at, .1, 2, d); least(k, 'shake', n ? .05 : .2); }
      if (!w.sceneOn && st === 2 && f.touched && f.lastHit < f.t && n < 34 && f.t % 3 === 0) k.fx.aura(x, y, 2.2, 'frost', true);
    },
  },
  cues: {
    hush(k, x) { k.fx.hush(x); k.shake = .1; },
    pass(k, _x, _y, w, e) { const v = w.f[1 - e.by].x / 1000; k.fx.line(v - w.sceneDir * 1.9, v + w.sceneDir * 1.9, 1.3); least(k, 'punch', .8); k.bolt = 1; },
    crack(k, x, y) { k.fx.crackle(x, y + (Math.random() - .5) * .9); least(k, 'shake', .05); },
    lift({ fx }, x, y) { fx.breathe(x, y, 12, 0); fx.shock(x, Math.max(.05, y - .9), P.mid, 1.7, .3, true); for (let i = 0; i < 3; i++) fx.plume(x, y, 'frost', 1.4); },
    slam: slam(P.mid),
  },
  // Silence is mostly the absence of effects: a thin track, falling snow, one line, and then the ice around the other one.
  finale({ k: { fx }, t, a, v, ax, vx }) {
    if (t < STILL[0] && t > 5) { fx.scar(ax - a.facing * .2, .1, .7, .035, P.core, 1.8); if (t % 4 === 0) fx.breathe(ax, .1, 1, -a.facing); }
    if (t > STILL[0] && t < 120 && t % 3 === 0) fx.gather(spot.set(vx, 1.2, 0), 'frost', 0);
    if (t === 70) fx.shackle(vx, v.y / 1000, 54 / 60); if (t === 74 || t === 78) fx.bloom(vx, 1.5 + (t - 74) * .15, 7, (124 - t) / 60);
    if (t === 119) fx.shock(ax, .05, P.mid, 2.4, .4, true);
  },
  // Close and motionless while he waits; far away for the one thing that happens; close again on the frozen one.
  film({ t, ax, vx, d, far }) {
    if (t < STILL[0]) return { x: (ax + vx) / 2, y: 1.7, z: 7.6 * far, turn: d * -.3, up: -.5, rate: 7 };
    if (t < STILL[1]) { const u = (t - STILL[0]) / (STILL[1] - STILL[0]); return { x: ax + d * (.55 + u * .15), y: 1.95 + u * .1, z: (5.4 - u * 1.1) * far, turn: d * -.42, up: -.35, rate: 9 }; }
    if (t < 80) return { x: vx, y: 1.6, z: 8.6 * far, turn: 0, up: -.3, rate: 24 };
    if (t < 118) return { x: vx + d * .35, y: 1.4, z: (6.4 - (t - 80) * .02) * far, turn: d * (.36 - (t - 80) * .006), up: -.4, rate: 7 };
    return { x: (ax + vx) / 2, y: 1.8, z: 8.4 * far, turn: d * .16, up: -.4, rate: 14 };
  },
  pause: { attack: [.35, 1.85, 6.4], form: [.35, 1.85, 6.4], air: .25, super: [2.15, 1.28] },
  rite: {
    light: '#ffd9d0',
    sign({ fx }, x, t) { fx.bloom(x, 1.1, 7, 1.1 - t * .012); fx.breathe(x, .2, 6, 0); },
    down(k, x) { k.fx.dust(x, 18, 1.7); least(k, 'shake', .12); },
  },
};
