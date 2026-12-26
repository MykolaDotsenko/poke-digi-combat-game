import { least, type Desk } from '../../render/desk';
import { PALETTE } from '../../render/fx/pool';
import type { Act, Show } from '../../render/show';
import { span } from '../../render/units';
import { CALL, CATCH, CLIMB, DOWN, KICK, PASSES } from './rules';

const P = PALETTE.resin;
/** Air that closes behind somebody very quick. */
const whisk = ({ k, st, x, y, d }: Act) => {
  if (st !== 1) return;
  k.fx.needles(x - d * 0.4, y + 1, 2, 2.4, -d);
  k.fx.trail(x - d * 0.3, y + 1, 'resin');
};
/** Two sabres leave two lines, close together. */
const bite = (k: Desk, x: number, y: number, d: number, big: number, tilt = 0.5) => {
  k.fx.sabres(x, y, d, big, tilt);
};
const slam = (k: Desk, x: number) => {
  k.fx.dust(x, 20, 1.8);
  k.fx.amber(x, 0.4, 16, 0, 7);
  k.fx.needles(x, 0.8, 16, 5);
  k.fx.shock(x, 0.05, P.mid, 2.7, 0.45, true);
  k.shake = 0.3;
  least(k, 'punch', 0.7);
};

export const squirrel: Show = {
  size: 0.92,
  jump: 4,
  land: ({ fx }, x) => fx.dust(x, 4, 0.8),
  fall(k, x) {
    k.fx.dust(x, 9, 1.2);
    least(k, 'shake', 0.1);
  },
  hush({ k, w, x, y, d, rig }, u) {
    if (w.freeze % 2) k.fx.needles(x + Math.cos(w.freeze) * 1.2, y + 0.3 + u * 1.6, 2, 1.2);
    if (w.freeze % 6 === 0) k.fx.shock(x, 0.05, P.mid, 1.4 + u * 1.6, 0.35, true);
    if (w.freeze % 9 === 0) k.fx.drip(rig.mouth.x + d * 0.1, rig.mouth.y, 4, 0.7);
  },
  chain(k, e) {
    const x = e.x / 1000,
      y = e.y / 1000;
    if (e.heavy) {
      bite(k, x, y, e.dir, 1.8);
      k.fx.amber(x, y, 18, e.dir, 8);
      k.fx.shock(x, y, P.core, 2.4, 0.34);
      least(k, 'punch', 1);
      least(k, 'shake', 0.26);
      k.hop(2.4);
    } else {
      bite(k, x, y, e.dir, 1, Math.random() * 1.4 - 0.4);
      k.fx.drip(x, y, 4, 1.4);
      least(k, 'shake', 0.06);
    }
  },
  moves: {
    fang({ k, n, x, d }) {
      if (n) return;
      bite(k, x + d * 1.15, 1.25, d, 1.3, 1.2);
      least(k, 'punch', 0.25);
    },
    crown({ k, n, x, d }) {
      if (!n) bite(k, x + d * 1, 1.3, d, 1.1, 1.3);
      if (n === 1) k.fx.dust(x + d * 1, 5, 0.8);
    },
    shot({ k, n, x, d, rig }) {
      if (n === 0) {
        k.fx.needles(rig.hand.x, rig.hand.y, 5, 2.6, d);
        k.fx.shock(x + d * 0.8, 1.2, P.mid, 0.7, 0.18);
      }
    },
    rush(a) {
      whisk(a);
      if (!a.n) a.k.fx.dust(a.x - a.d * 0.4, 7, 1.1);
    },
    rise(a) {
      whisk(a);
      if (!a.n) a.k.fx.shock(a.x, 0.05, P.mid, 1.6, 0.3, true);
    },
    trick({ k, n, m, x, d, rig }) {
      // drops off the end of the tail, all along its way
      if (n > -5 && n < m.active + 2) k.fx.drip(rig.core.x + d * (n < 0 ? -0.8 : 0.9), 1 + 0.06 * n, 4, 2);
      if (!n) k.fx.shock(x + d * 0.7, 1, P.mid, 1.3, 0.24);
    },
    lunge({ k, n, m, x, d }) {
      if (n < m.active && n > -8 && n % 2 === 0) k.fx.dust(x + d * 0.3, 2, 0.8);
    },
    dive({ k, w, f, st, x, y }) {
      if (st === 1 && f.y > 0 && w.tick % 2 === 0) k.fx.needles(x, y + 1.6, 2, 1.2);
    },
    super(a) {
      const { k, n, st, x, y, d } = a;
      if (n < 0) return void (n % 2 && k.fx.needles(x, 0.4, 2, 2));
      if (st !== 1) return;
      whisk(a);
      if (n % 3 === 0) k.fx.drip(x, y + 0.8, 2, 1.4);
      if (n % 7 === 0) k.fx.dust(x - d * 0.3, 3, 0.9);
    },
    comet({ k, f, m, x, y, d }) {
      if (m.volley?.some(([t]) => t === f.t)) {
        k.fx.shock(x + d * 0.4, y + 1, P.mid, 1, 0.2);
        k.fx.needles(x + d * 0.4, y + 1, 4, 3, d);
        least(k, 'shake', 0.04);
      }
    },
    finale(a) {
      if (a.st === 1 && !a.f.touched) whisk(a);
    },
  },
  cues: {
    back(k, x) {
      k.fx.dust(x, 5, 0.9);
    },
    trunk(k, x) {
      k.fx.shock(x, 0.05, P.mid, 3.4, 0.7, true);
      k.fx.dust(x, 12, 1.5);
      least(k, 'shake', 0.12);
    },
    pass(k, x, y) {
      k.fx.needles(x, y + 1, 8, 3);
    },
    hoist(k, x) {
      k.fx.shock(x, 0.9, P.core, 2.2, 0.32);
      k.fx.dust(x, 12, 1.5);
      least(k, 'punch', 0.7);
    },
    climb(k, x) {
      k.fx.dust(x, 7, 1);
    },
    catch(k, x, y) {
      bite(k, x, y, 1, 2, 1.1);
      k.fx.amber(x, y, 20, 0, 8);
      k.fx.shock(x, y, P.core, 2.6, 0.36);
      k.punch = 1;
      least(k, 'shake', 0.24);
    },
    scurry(k, x, y) {
      k.fx.needles(x, y + 0.6, 4, 2);
      least(k, 'shake', 0.04);
    },
    fling(k, x, y) {
      k.fx.needles(x, y + 1, 9, 4);
      least(k, 'shake', 0.08);
    },
    slam,
    crash(k, x) {
      slam(k, x);
      k.fx.crater(x, 'resin');
      k.fx.shock(x, 0.06, P.core, 4.4, 0.7, true);
      k.fx.amber(x, 0.6, 34, 0, 11);
      k.fx.needles(x, 2, 40, 8);
      k.shake = 0.5;
      k.punch = 1;
      k.hop(3.2);
    },
  },
  finale({ k, t, a, ax, ay, vx, rig }) {
    const { fx } = k,
      d = a.facing;
    least(k, 'night', 0.85);
    // The Oak listens, comes, and is gone with the blow that shakes it.
    fx.trunk(vx, span(t, [CALL, 32, DOWN - 1, DOWN + 6]), 0.62 + 0.1 * span(t, [CALL, 40, 999, 1000]));
    if (t > CALL && t < 34 && t % 5 === 0) fx.shock(vx, 0.05, P.mid, 1.8 + (t - CALL) * 0.05, 0.4, true);
    if (t > CALL && t < DOWN && t % 4 === 0) fx.needles(vx + (Math.random() - 0.5) * 3, 5.4, 2, 1);
    if (t > 34 && t < 69) {
      fx.trail(ax - d * 0.3, ay + 1, 'resin');
      if (t % 3 === 0) fx.drip(ax, ay + 0.8, 2, 1);
    }
    if (PASSES.includes(t as 44)) {
      bite(k, vx, ay + 1.1, d, 1.35, 0.2 + t * 0.02);
      fx.amber(vx, ay + 1.1, 8, d, 5);
      least(k, 'punch', 0.35);
      least(k, 'shake', 0.12);
    }
    if (t > CLIMB && t < CATCH) {
      fx.trail(ax, ay + 0.6, 'resin');
      if (t % 3 === 0) fx.amber(rig.hand.x, ay + 1.8, 2, 0, 3);
    }
    if (t > CATCH && t < DOWN) {
      fx.trail(ax, ay + 1.4, 'resin');
      fx.needles(ax, ay + 1.6, 4, 3);
      fx.fall(ax, ay + 0.6);
    }
  },
  film({ t, a, v, ax, vx, d, far }) {
    const ay = a.y / 1000,
      vy = v.y / 1000;
    // her whisper; then round the trunk against the way she runs; up with her, and straight down
    if (t < 30) return { x: ax + d * 0.45, y: 1.35, z: (4.9 - t * 0.02) * far, turn: d * 0.3, up: -0.3, rate: t < 2 ? 14 : 7 };
    if (t < KICK)
      return {
        x: vx,
        y: 1.5 + ay * 0.3,
        z: 7 * far,
        turn: d * (0.42 - (t - 30) * 0.019),
        up: 0.1 - span(t, [44, 72, 999, 1000]) * 0.9,
        rate: 9,
      };
    if (t < CATCH)
      return { x: (ax + vx) / 2, y: Math.max(1.6, ay * 0.55 + vy * 0.45 + 1.3), z: 8.4 * far, turn: d * -0.26, up: -1.8, rate: 13 };
    return { x: vx, y: 1.4 + ay * 0.75, z: 7.8 * far, turn: d * 0.12, up: -0.5, rate: 18 };
  },
  pause: { attack: [0.5, 1.15, 5.2], form: [0.3, 1.4, 6], air: 0.8, super: [1.4, 1.9] },
  rite: {
    light: '#ffe2a0',
    sign(k, x, t) {
      // four drops fall, and each is a ring in the wood
      const n = Math.floor(t / 14) % 4;
      k.fx.shock(x, 0.05, P.mid, 1.1 + n * 0.3, 0.5, true);
      k.fx.shock(x, 0.05, P.core, 0.6 + n * 0.2, 0.4, true);
      k.fx.drip(x, 2.2, 10, 1);
      k.fx.needles(x, 1.6, 10, 2);
    },
    down(k, x) {
      k.fx.amber(x, 0.4, 18, 0, 6);
      k.fx.dust(x, 12, 1.4);
      least(k, 'shake', 0.1);
    },
  },
};
