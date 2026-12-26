import { least, type Desk } from '../../render/desk';
import { PALETTE } from '../../render/fx/pool';
import type { Act, Show } from '../../render/show';
import { span } from '../../render/units';
import { RED } from '../../sim/constants';
import { maxHp } from '../../sim/fighter';
import { BITES, CATCH, DOWN, HOWL, VAULT } from './rules';

const P = PALETTE.pack;
const clamp = (u: number) => Math.max(0, Math.min(1, u));
/** A claw draws a cold line. */
const scratch =
  (from: number, to: number) =>
  ({ k, n, rig, d }: Act) => {
    if (n >= from && n < to) k.fx.scrape(rig.foot, d, 'pack');
  };
const run = ({ k, st, x, y, d }: Act) => {
  if (st === 1) k.fx.dusk(x - d * 0.4, y + 1.1, 2, 2, -d);
};
const slam = (k: Desk, x: number) => {
  k.fx.dust(x, 22, 1.9);
  k.fx.debris(x, 10);
  k.fx.shock(x, 0.05, P.mid, 2.8, 0.45, true);
  k.fx.claws(x, 0.8, 1, 1.5, 1.1);
  k.shake = 0.32;
  least(k, 'punch', 0.7);
};
/** Where those who wait for his word stand, metres behind him and into the depth. */
const POSTS = [
  [0.95, -0.95],
  [1.65, -0.55],
  [0.3, -1.35],
] as const;

export const wolf: Show = {
  size: 1,
  jump: 6,
  land: ({ fx }, x) => fx.dust(x, 7),
  fall(k, x) {
    k.fx.dust(x, 13, 1.5);
    k.fx.debris(x, 4);
    least(k, 'shake', 0.14);
  },
  always({ k, w, f, x, d, rig }) {
    if (w.sceneOn) return;
    // Those who have answered stand in the dark at his back. When their time is up they are simply not there.
    for (let i = 0; i < f.pack; i++) {
      const [back, z] = POSTS[i % 3],
        sway = 0.06 * Math.sin(w.tick * 0.05 + i * 2);
      k.fx.hound(`wait${f.facing > 0 ? 'l' : 'r'}${i}`, {
        x: x - d * back + sway,
        z,
        facing: d,
        size: 0.82,
        gone: 0.12 + 0.05 * Math.sin(w.tick * 0.11 + i) + 0.88 * clamp(1 - f.packT / 50),
        hold: 2,
      });
    }
    const k2 = f.hp * 100 <= maxHp(f) * RED && f.hp > 0 && f.state !== 'ko' ? 1 - (f.hp * 100) / (maxHp(f) * RED) : -1;
    if (k2 >= 0 && w.tick % 2 === 0) k.fx.coals(rig.mouth.x - d * 0.26, rig.mouth.y + 0.12, d, k2);
  },
  hush({ k, w, x, y, d, rig }, u) {
    if (w.freeze % 7 === 0) k.fx.howl(rig.mouth.x, rig.mouth.y + 0.1, d, 1, 0.8 + u);
    if (w.freeze % 2) k.fx.moonlit(x, y, 2, true);
    least(k, 'night', 0.3 + 0.5 * u);
  },
  chain(k, e) {
    const x = e.x / 1000,
      y = e.y / 1000;
    if (e.heavy) {
      k.fx.claws(x, y, e.dir, 1.7, 0.6);
      k.fx.shock(x, y, P.core, 2.4, 0.34);
      k.fx.debris(x, 9);
      least(k, 'punch', 1);
      least(k, 'shake', 0.3);
      k.hop(2.4);
    } else {
      k.fx.claws(x, y, e.dir, 0.95, Math.random() * 1.2 - 0.2);
      least(k, 'shake', 0.08);
    }
  },
  moves: {
    sweep: scratch(-3, 6),
    rake: scratch(-4, 1),
    lunge({ k, n, m, x, d }) {
      if (n < m.active && n > -8) k.fx.dusk(x - d * 0.4, 0.5, 1, 2, -d);
      if (n === -4) k.fx.dust(x - d * 0.3, 7, 1.1);
    },
    rush(a) {
      run(a);
      if (!a.n) {
        a.k.fx.dust(a.x - a.d * 0.4, 10, 1.4);
        least(a.k, 'shake', 0.07);
      }
    },
    rise(a) {
      run(a);
      if (!a.n) a.k.fx.shock(a.x, 0.05, P.mid, 1.9, 0.32, true);
    },
    fang({ k, n, x, d }) {
      if (n) return;
      k.fx.claws(x + d * 1.3, 1.5, d, 1.15, 0.7);
      k.fx.claws(x + d * 1.3, 1.5, -d, 1.15, 0.7);
      least(k, 'punch', 0.25);
    },
    dive({ k, w, f, st, x, y }) {
      if (st === 1 && f.y > 0 && w.tick % 2 === 0) k.fx.dusk(x, y + 1.4, 2, 1.4);
    },
    crown({ k, n, x, d }) {
      if (n === 1) k.fx.dust(x + d * 1.1, 6, 0.9);
    },
    shot({ k, n, x, d }) {
      if (n === -4) k.fx.dusk(x - d * 0.6, 0.6, 8, 2.4, d);
      if (!n) k.fx.dust(x + d * 0.8, 6, 1);
    },
    trick({ k, f, m, n, rig, d }) {
      if (n < 0 && f.t > m.startup * 0.5 && f.t % 6 === 0) k.fx.howl(rig.mouth.x, rig.mouth.y + 0.1, d, 1, 0.8);
    },
    super({ k, w, f, n, st, x, d, rig }) {
      least(k, 'night', 0.85);
      if (n < -13) {
        if (f.t % 6 === 0) k.fx.howl(rig.mouth.x, rig.mouth.y + 0.1, d, 1, 1.3);
      } else if (n < 0) {
        if (w.tick % 2) k.fx.moonlit(x, 0, 1.6, true);
      } else if (st === 1) {
        k.fx.dusk(x - d * 0.5, 1, 4, 3, -d);
        if (n === 0) {
          k.fx.dust(x, 14, 1.8);
          least(k, 'shake', 0.12);
        }
      }
    },
    comet({ k, f, m, x, y, d }) {
      if (f.t === m.startup - 6) k.fx.path(x + d * 0.4, y + 1.2, x + d * 5, 0.1, 0.9, 0.8);
      if (m.volley?.some(([t]) => t === f.t)) {
        k.fx.shock(x + d * 0.4, y + 1.1, P.mid, 1.2, 0.22);
        least(k, 'shake', 0.05);
      }
    },
    finale(a) {
      if (a.st === 1 && !a.f.touched) run(a);
    },
  },
  cues: {
    back(k, x) {
      k.fx.dust(x, 8, 1.1);
    },
    howl(k, x, y, w, e) {
      k.fx.howl(x, y + 0.2, w.f[e.by].facing, 5, 1.7);
      k.fx.shock(x, 0.05, P.mid, 4.6, 0.9, true);
      least(k, 'shake', 0.12);
    },
    rush(k, x) {
      k.fx.dust(x, 5, 1);
    },
    vault(k, x) {
      k.fx.dust(x, 18, 1.8);
      k.fx.debris(x, 6);
      least(k, 'shake', 0.14);
    },
    catch(k, x, y) {
      k.fx.claws(x, y, 1, 1.9, 1);
      k.fx.shock(x, y, P.core, 2.6, 0.36);
      k.punch = 1;
      least(k, 'shake', 0.24);
    },
    shake(k, x, y) {
      k.fx.dusk(x, y + 1.2, 7, 4);
      k.fx.claws(x, y + 1.3, Math.random() < 0.5 ? 1 : -1, 0.7, 0.4);
      least(k, 'shake', 0.09);
      least(k, 'punch', 0.2);
    },
    fling(k, x) {
      k.fx.dust(x, 9, 1.2);
      least(k, 'shake', 0.1);
    },
    slam,
    crash(k, x) {
      slam(k, x);
      k.fx.crater(x, 'pack');
      k.fx.shock(x, 0.06, P.core, 4.4, 0.7, true);
      k.fx.dusk(x, 0.8, 40, 8);
      k.shake = 0.5;
      k.punch = 1;
      k.hop(3.2);
    },
  },
  finale({ k, t, a, ax, ay, vx, rig }) {
    const { fx } = k,
      d = a.facing;
    least(k, 'night', 1);
    if (t > HOWL - 4 && t < BITES[0] - 12 && t % 5 === 0) fx.howl(rig.mouth.x, rig.mouth.y + 0.1, d, 1, 1.1);
    // The four of them: they come out of nothing one by one, walk round, and each goes through him once.
    BITES.forEach((b, i) => {
      const way = i % 2 ? -1 : 1,
        come = 16 + i * 4,
        z = [-1.1, 0.95, -0.7, 1.15][i],
        ring = 2.1 + (i % 2) * 0.35;
      if (t < come || t > b + 14) return;
      const u = (t - b) / 7;
      if (t < b - 7) {
        const s = (t - come) / 40;
        fx.hound(`hunt${i}`, {
          x: vx - d * way * (ring + 0.5 * Math.sin(s * 3 + i)),
          z: z * (1 - 0.3 * s),
          facing: d * way,
          size: 0.98,
          gone: Math.max(0, 1 - (t - come) / 8),
          hold: 0.45 + 0.12 * Math.sin(t * 0.2 + i),
        });
      } else
        fx.hound(`hunt${i}`, {
          x: vx + d * way * u * ring,
          y: Math.max(0, 0.75 - 0.75 * u * u),
          z: z * 0.4 * (1 - Math.abs(u)) + 0.35,
          facing: d * way,
          size: 1.04,
          gone: clamp((u - 0.5) / 1.4),
          hold: Math.abs(u) < 0.25 ? 0.6 : 1,
          pitch: -u * 24,
        });
      if (t === b) {
        fx.claws(vx, 1.3 + (i % 2) * 0.3, d * way, 1.2, 0.3 + i * 0.25);
        fx.dusk(vx, 1.2, 12, 5, d * way);
        least(k, 'punch', 0.35);
        least(k, 'shake', 0.12);
      }
    });
    if (t === VAULT) fx.path(ax, 0.3, vx, 5.4, 0.8, 0.7);
    if (t > VAULT && t < CATCH) fx.dusk(ax, ay + 1, 3, 2, -d);
    if (t > CATCH && t < DOWN) {
      fx.dusk(ax, ay + 1.6, 4, 2);
      fx.fall(ax, ay + 0.6);
    }
  },
  film({ t, a, v, ax, vx, d, far }) {
    const ay = a.y / 1000,
      vy = v.y / 1000;
    // first his face, then the ring they make, then the moon
    if (t < 32) return { x: ax + d * 0.35, y: 1.75, z: (5.4 - t * 0.02) * far, turn: d * 0.34, up: -0.5, rate: t < 2 ? 14 : 7 };
    if (t < VAULT - 4)
      return {
        x: vx - d * 0.2,
        y: 1.45 + vy * 0.5,
        z: 7.4 * far,
        turn: d * (0.5 - (t - 32) * 0.021),
        up: 0.25 - span(t, [60, 80, 999, 1000]) * 0.9,
        rate: 9,
      };
    if (t < CATCH)
      return { x: (ax + vx) / 2, y: Math.max(1.7, ay * 0.55 + vy * 0.45 + 1.3), z: 8.6 * far, turn: d * -0.22, up: -1.7, rate: 13 };
    return { x: vx, y: 1.5 + ay * 0.75, z: 8 * far, turn: d * 0.1, up: -0.6, rate: 18 };
  },
  pause: { attack: [0.6, 1.3, 5.6], form: [0.3, 1.6, 6.4], air: 0.8, super: [1.7, 5.2] },
  rite: {
    light: '#cfdcff',
    sign(k, x, t) {
      // seven of them, one after another, and the seventh limps
      const n = Math.floor(t / 14) % 7,
        way = n % 2 ? -1 : 1;
      k.fx.hound(`rite${n}`, {
        x: x - way * (1.5 + (n % 3) * 0.5),
        z: -0.7 - (n % 3) * 0.4,
        facing: way,
        size: 0.94,
        gone: 0.35 + 0.65 * Math.abs(((t % 14) / 14) * 2 - 1),
        hold: 2,
      });
      k.fx.moonlit(x, 0.2, 2.2, true);
      k.fx.shock(x, 0.05, P.mid, 1.3, 0.3, true);
    },
    down(k, x) {
      k.fx.dust(x, 18, 1.7);
      least(k, 'shake', 0.12);
    },
  },
};
