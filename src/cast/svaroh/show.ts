import * as THREE from 'three/webgpu';
import { least, type Desk } from '../../render/desk';
import { PALETTE } from '../../render/fx/pool';
import { Rig } from '../../render/rig';
import type { Show } from '../../render/show';
import { HIP } from '../beast';
import { BLOWS, HIGH, LINE, LINES, MAN, MIDDLE, SEAL, TURN, flight } from './rules';

const P = PALETTE.forge,
  iron = new THREE.Vector3();
/** From the fist to the middle of the hammer, metres. */
const HEAD = 0.5;
const ground = (k: Desk, x: number, big = 1) => {
  k.fx.dust(x, Math.round(9 * big), 1.3);
  k.fx.debris(x, Math.round(6 * big));
  least(k, 'shake', 0.13 * big);
};
/** Where there was a man there is fire, and the other way round. */
const change = (k: Desk, x: number, y: number) => {
  k.fx.spark8(x, y, 1.7, 0.4, -0.3);
  k.fx.sparks(x, y, 34, 9);
  k.fx.shock(x, y, P.core, 2.4, 0.35);
  k.fx.embers(x, y, 14, 1);
  least(k, 'bolt', 0.4);
};

const show: Partial<Show> = {
  size: 1.2,
  jump: 10,
  land(k, x) {
    k.fx.dust(x, 13, 1.5);
    least(k, 'shake', 0.1);
  },
  always({ k, w, f, x, y, rig }) {
    if (f.form === 2 && f.state !== 'surging' && w.tick % 7 === 0) k.fx.embers(x, y + 1.3, 1, 0.5);
    if (!f.heat || w.sceneOn) return;
    if (rig instanceof Rig && !rig.small && rig.toolAt(f, HEAD, iron)) k.fx.heated(iron, f.heat);
    else if (w.tick % 2 === 0) k.fx.heated({ ...rig.hand }, f.heat);
  },
  hush({ k, w, m, x, y, rig }, u) {
    if (w.freeze % 2 === 0) k.fx.gather(rig.core, 'forge', u);
    if (w.freeze % 3 === 0) k.fx.embers(x, y + 0.4, 2 + Math.round(4 * u), 1);
    if (m.id === 'super' && w.freeze % 10 === 0) k.fx.clang(x, y + 2.4, 0.6 + u);
    if (m.id === 'comet' && w.freeze % 6 === 0) k.fx.spark8(x, y + 2.6, 0.5 + u, 0.3);
  },
  chain(k, e) {
    const x = e.x / 1000,
      y = e.y / 1000;
    k.fx.spark8(x, y, 1.7, 0.36);
    k.fx.sparks(x, y, 34, 10, e.dir);
    k.fx.shock(x, y, P.core, 2.6, 0.32);
    least(k, 'punch', 0.9);
    least(k, 'bolt', 0.35);
    least(k, 'shake', 0.22);
    k.hop(2.5);
  },
  moves: {
    heavy({ k, n, x, d }) {
      if (!n) ground(k, x - d * 0.3, 0.6);
    },
    rush({ k, f, m, st, n, x, y, d }) {
      if (st === 1) k.fx.trail(x - d * 0.4, y + 1.1, 'forge');
      if (st === 1 && f.t % 4 === 0) ground(k, x - d * 0.6, 0.55);
      if (st === 2 && !f.touched && n === m.active) k.fx.dust(x + d * 0.5, 12, 1.4);
    },
    rise({ k, n, st, x, y, d }) {
      if (!n) {
        k.fx.pillar(x + d * 0.4, 16, 0.8);
        k.fx.clang(x + d * 0.5, 0.15, 1.2);
        ground(k, x, 1.4);
      }
      if (st === 1) k.fx.trail(x + d * 0.5, y + 1.8, 'forge');
    },
    dive({ k, w, f, st, x, y, d }) {
      if (st === 1 && f.y > 0 && w.tick % 2 === 0) k.fx.trail(x + d * 0.4, y + 0.8, 'forge');
    },
    shot({ k, m, n, x, y, d, rig }) {
      if (n < -2 && n > -m.startup + 3 && n % 4 === 0) k.fx.sparks(rig.hand.x, rig.hand.y, 1, 2);
      if (!n) {
        k.fx.clang(x + d * 0.9, y + 1.15, 0.6);
        k.fx.dust(x + d * 0.4, 5, 1);
      }
    },
    trick({ k, n, x, d }) {
      if (n) return;
      k.fx.clang(x + d * 0.95, 0.2, 1.5);
      k.fx.spark8(x + d * 0.95, 0.35, 0.9, 0.3);
      k.fx.scar(x + d * 0.95, 0.1, 1.1, 0.3, P.mid, 1.4);
      ground(k, x + d * 0.95, 1);
      least(k, 'punch', 0.3);
    },
    lunge({ k, f, st, x, d }) {
      if (st === 1 && f.t % 3 === 0) k.fx.dust(x - d * 0.5, 3, 1.1);
    },
    sweep({ k, n, d, tip }) {
      if (n >= -3 && n < 7) {
        k.fx.scrape(tip, d, 'forge');
        if (!n) least(k, 'shake', 0.1);
      }
    },
    crown({ k, n, x, d }) {
      if (n !== 1) return;
      const at = x + d * 1.4;
      ground(k, at, 1.5);
      k.fx.clang(at, 0.15, 1.1);
      least(k, 'punch', 0.3);
    },
    stamp({ k, n, x, d }) {
      if (!n) ground(k, x + d * 0.9, 0.9);
    },
    whirl({ k, f, n, tip }) {
      if (n >= -5 && n < 8 && f.t % 2 === 0) k.fx.trail(tip.x, tip.y, 'forge');
    },
    super({ k, w, f, m, n, x, y, d }) {
      if (n === -2) {
        k.fx.clang(x + d * 0.8, 0.2, 2);
        k.fx.pillar(x + d * 0.8, 20, 1);
        k.fx.crater(x + d * 0.8, 'forge');
        k.shake = 0.4;
        k.punch = 1;
      }
      if (n === 0) change(k, x + d * 0.5, y + 0.7);
      if (n >= 0 && n < m.active) {
        k.fx.plumes(x, y + 1.35, d, 3);
        least(k, 'shake', 0.05);
        if (w.tick % 4 === 0) k.fx.dust(x, 2, 1.2);
        // he brushes the barrier when he turns
        if (f.t - f.lastHit > 1 && Math.abs(x) > 5.5 && w.tick % 2 === 0) k.fx.sparks(x, y + 1.7, 6, 6, -Math.sign(x));
      }
      if (n === m.active + 6) change(k, x, y + 1.1);
    },
    comet({ k, w, st, x, y, d }) {
      if (st === 0) return;
      k.fx.trail(x + d * 0.4, y + 0.9, 'forge');
      k.fx.trail(x, y + 1.6, 'forge');
      if (w.tick % 3 === 0) k.fx.sparks(x + d * 0.4, y + 0.6, 2, 4);
    },
    crater({ k, f, x, d }) {
      if (f.t !== 1) return;
      const at = x + d * 0.5;
      k.fx.crater(at, 'forge');
      k.fx.clang(at, 0.2, 2.4);
      k.fx.spark8(at, 0.8, 2, 0.5);
      k.bolt = Math.max(k.bolt, 0.6);
      k.punch = 1;
      k.shake = 0.5;
      k.hop(3);
    },
    finale({ k, f, st, n, x, d }) {
      if (st === 1 && !f.touched) {
        k.fx.dust(x - d * 0.6, 3, 1);
        k.fx.trail(x + d * 0.3, 1.2, 'forge');
        least(k, 'shake', n ? 0.05 : 0.2);
      }
    },
  },
  cues: {
    string(k, x, y) {
      k.fx.spark8(x, y, 1.2, 0.36);
      k.fx.sparks(x, y, 22, 7);
    },
    heave(k, x) {
      k.fx.dust(x, 7, 1);
      least(k, 'shake', 0.07);
    },
    anvil(k, x) {
      ground(k, x, 1.3);
      least(k, 'punch', 0.3);
    },
    slam(k, x) {
      k.fx.clang(x, 0.4, 2);
      k.fx.spark8(x, 0.6, 1.5, 0.4);
      ground(k, x, 2);
      k.shake = 0.4;
      least(k, 'punch', 0.6);
    },
    turn(k, x, y) {
      change(k, x, y);
    },
    line(k, x, y) {
      k.fx.sparks(x, y, 16, 7);
      k.fx.shock(x, y, P.core, 1.3, 0.22);
      least(k, 'punch', 0.4);
      least(k, 'shake', 0.12);
    },
    man(k, x, y) {
      change(k, x, y);
    },
    seal(k, x, y) {
      k.fx.spark8(x, y, 3.2, 0.7);
      k.fx.clang(x, y, 2.6);
      k.fx.shock(x, y, P.core, 4, 0.5);
      k.bolt = 1;
      k.punch = 1.1;
      k.shake = 0.5;
      k.hop(3);
    },
  },
  finale({ k, t, a, v, ax, ay, vx }) {
    const { fx } = k,
      d = a.facing,
      // which way the scene runs: on his lines he looks where he flies
      side = t < MAN && t >= TURN ? d * Math.sign(flight(t + 1)[0] - flight(t)[0] || 1) : d,
      way = v.x >= a.x ? 1 : -1;
    if (t === BLOWS[0] || t === BLOWS[1]) {
      const y = t === BLOWS[0] ? 1.2 : 1.7;
      fx.arc(ax + way * 0.9, ay + 1.5, way, 1.9, t === BLOWS[0] ? -0.6 : 1, 'forge');
      fx.clang(vx - way * 0.3, y, 1.3);
      ground(k, vx, 1);
      least(k, 'shake', 0.26);
    }
    if (t >= TURN && t < MAN) fx.plumes(ax, ay + 1, d, 3);
    // Every line stays where he drew it until the last one is ready.
    const n = LINES.indexOf((t - LINE) as 48);
    if (n >= 0) {
      const [x0, y0] = flight(LINES[n]),
        [x1, y1] = flight(LINES[n] + LINE);
      fx.ray(
        vx,
        MIDDLE / 1000,
        Math.atan2(y1 - y0, (x1 - x0) * side),
        (Math.hypot(x1 - x0, y1 - y0) / 1000) * 0.92,
        (SEAL - t) / 60 + 0.1,
        0.17,
        -0.3,
      );
    }
    if (t > TURN && t < SEAL && t % 3 === 0) fx.embers(vx, (v.y + HIP) / 1000, 1, 0.6);
    if (t > MAN && t < SEAL) {
      if (t % 2 === 0) fx.gather(iron.set(ax + way * 0.2, ay + 2.4, 0.2), 'forge', (t - MAN) / (SEAL - MAN));
      if (t > SEAL - 7) fx.trail(ax + way * 0.3, ay + 1.4, 'forge');
    }
    if (t > SEAL) {
      fx.trail(vx, v.y / 1000 + 1, 'forge');
      least(k, 'shake', 0.09);
    }
  },
  film({ t, v, ax, vx, d, far }) {
    const mid = (ax + vx) / 2,
      up = v.y / HIGH;
    if (t < BLOWS[1] - 3) return { x: mid, y: 1.35, z: 6.5 * far, turn: d * -0.32, up: -0.4, rate: 9 };
    if (t < TURN) return { x: mid, y: 1.5 + up, z: 7.6 * far, turn: d * -0.22, up: -0.8, rate: 10 };
    // still, and flat on: a sign has to be seen from the front
    if (t < MAN) return { x: vx, y: 2.8, z: 10.2 * far, turn: 0.05 * Math.sin(t * 0.05), up: -0.5, rate: 12 };
    if (t < SEAL) return { x: vx, y: 3.4, z: 9.4 * far, turn: d * 0.12, up: -1.5, rate: 9 };
    return { x: mid, y: 1.4 + up, z: 9 * far, turn: d * 0.2, up: -0.5, rate: 15 };
  },
  pause: { attack: [0.3, 1.5, 6.2], form: [0.3, 1.5, 6.4], air: 0.3 },
  rite: {
    light: '#ffc58a',
    sign(k, x) {
      k.fx.spark8(x, 1.2, 0.9, 0.5, -0.4);
      k.fx.embers(x, 0.4, 6, 1);
      least(k, 'bolt', 0.25);
    },
    down(k, x) {
      k.fx.clang(x, 0.2, 2);
      ground(k, x, 1.6);
      least(k, 'shake', 0.24);
    },
  },
};
export default show;
