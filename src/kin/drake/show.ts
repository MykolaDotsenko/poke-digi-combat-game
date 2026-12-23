import { PALETTE } from '../../render/fx/pool';
import { least } from '../../render/desk';
import { type Show } from '../../render/show';
import * as THREE from 'three/webgpu';

const P = PALETTE.ember,
  palm = new THREE.Vector3();
const streak = (k: { fx: { trail(x: number, y: number, el: 'ember'): void } }, x: number, y: number) => {
  k.fx.trail(x, y + 1.2, 'ember');
  k.fx.trail(x, y + 0.8, 'ember');
};

export const drake: Show = {
  size: 1.3,
  jump: 9,
  land(k, x) {
    k.fx.dust(x, 13, 1.5);
    k.fx.debris(x, 3);
    least(k, 'shake', 0.07);
  },
  fall(k, x) {
    k.fx.dust(x, 22, 2);
    k.fx.debris(x, 11);
    k.fx.shock(x, 0.05, '#cdb8a6', 1.7, 0.3, true);
    least(k, 'shake', 0.26);
  },
  hush({ k, w, m, x, y, d, rig }, u) {
    k.fx.inhale(rig.mouth, rig.core, d, 0.3 + u * 0.6);
    if (w.freeze % 2) k.fx.aura(x, y, 2.6, 'ember', true);
    if (m.id === 'super') k.fx.sun(x + d * 0.1, 3.3, u * 0.5);
  },
  moves: {
    // Claws tear the ground, every stride thumps, a missed charge ploughs to a stop.
    rush({ k, f, m, n, st, x, y, d }) {
      const { fx } = k,
        back = x - d * 0.7;
      if (st === 1) streak(k, x, y);
      if (f.t === 3 || f.t === 6) {
        fx.debris(back, 5);
        fx.dust(back, 6, 0.8);
      } else if (st === 1 && f.t % 6 === 0) {
        fx.dust(back, 7, 1.1);
        fx.debris(back, 3);
        least(k, 'shake', 0.09);
      } else if (st === 2 && !f.touched && n === m.active) {
        fx.dust(x + d * 0.5, 14, 1.4);
        fx.debris(x + d * 0.5, 8);
      }
    },
    rise({ k, n, st, x, y, d }) {
      if (st === 1) streak(k, x, y);
      if (!n) {
        k.fx.stomp(x + d * 0.75, d);
        k.shake = 0.34;
        least(k, 'punch', 0.35);
      }
    },
    dive({ k, f, x, y, d }) {
      if (f.y > 0 && f.t > 5) k.fx.wheel(x, y + 1.1, d);
    },
    shot({ k, f, m, n, d, rig }) {
      if (f.t > 3 && n < -1) k.fx.inhale(rig.mouth, rig.core, d, (f.t / m.startup) * 0.55);
      else if (n === 1) {
        k.fx.muzzle(rig.mouth, d);
        least(k, 'shake', 0.1);
      }
    },
    // Fire in one palm, a foot that cracks the floor.
    blast({ k, f, m, n, x, d, rig }) {
      if (n < -1) k.fx.inhale(palm.set(x - d * 0.75, 1.35, 0.3), rig.core, -d, (f.t / m.startup) * 0.5);
      else if (!n) {
        palm.set(x + d * 1.45, 1.5, 0.25);
        k.fx.muzzle(palm, d);
        k.fx.shock(palm.x, palm.y, P.mid, 2.2, 0.3);
        k.fx.dust(x - d * 0.5, 9, 1.3);
        least(k, 'shake', 0.16);
      }
    },
    stamp({ k, n, x, d }) {
      if (n) return;
      const at = x + d * 0.95;
      k.fx.dust(at, 9, 1.1);
      k.fx.debris(at, 5);
      k.fx.shock(at, 0.05, P.mid, 1.5, 0.26, true);
      least(k, 'shake', 0.13);
    },
    tail({ k, f, n, tip }) {
      if (n >= -4 && n < 7 && f.t % 2 === 0) k.fx.trail(tip.x, tip.y, 'ember');
    },
    sweep({ k, n, d, tip }) {
      if (n >= -4 && n < 9) {
        k.fx.scrape(tip, d);
        if (!n) least(k, 'shake', 0.1);
      }
    },
    crown({ k, n, x, d }) {
      if (n !== 1) return;
      const at = x + d * 1.2;
      k.fx.dust(at, 12, 1.4);
      k.fx.debris(at, 8);
      k.fx.shock(at, 0.05, P.mid, 2.2, 0.35, true);
      least(k, 'shake', 0.2);
    },
    trick({ k, f, m, n, st, x, d, rig }) {
      if (n < -1) k.fx.inhale(rig.mouth, rig.core, d, (f.t / m.startup) * 0.7);
      else if (st === 1) {
        k.fx.breath(rig.mouth, d, x + d * 2.4, 0.9);
        least(k, 'shake', 0.07);
      }
    },
    lunge({ k, f, st, x, d }) {
      if (f.t === 2 || f.t === 6) {
        k.fx.debris(x - d * 0.6, 4);
        k.fx.dust(x - d * 0.6, 6, 0.9);
      } else if (st === 1 && !f.touched) {
        k.fx.trail(x + d * 0.5, 1.5, 'ember');
        k.fx.dust(x - d * 0.5, 2, 1);
      }
    },
    super({ k, f, m, n, st, x, d }) {
      const u = f.t / m.startup;
      if (st === 0) {
        k.fx.sun(x + d * (0.1 + Math.max(0, u - 0.8) * 4), 3.3 - Math.max(0, u - 0.8) * 8, 0.5 + u * 0.5);
        least(k, 'shake', 0.04 + u * 0.06);
      } else if (!n) {
        k.fx.shock(x + d, 1.4, P.core, 3, 0.4);
        k.fx.dust(x - d * 0.5, 16, 2);
        least(k, 'shake', 0.3);
        least(k, 'punch', 0.5);
      }
    },
    comet({ k, f, m, st, x, y, d, rig }) {
      if (st === 0) k.fx.inhale(rig.mouth, rig.core, d, (f.t / m.startup) * 0.8);
      else {
        k.fx.wheel(x + d * 0.4, y + 0.9, d);
        k.fx.trail(x, y + 1.3, 'ember');
        k.fx.trail(x - d * 0.3, y + 1.7, 'ember');
      }
    },
    crater({ k, f, x, d }) {
      if (f.t !== 1) return;
      const at = x + d * 0.5;
      k.fx.crater(at, 'ember');
      k.fx.crash(at, 'ember');
      for (const s of [-1, 1]) k.fx.stomp(at + s * 0.6, s);
      k.shake = 0.5;
      k.punch = 1;
      k.hop(3);
    },
    finale({ k, f, m, st, n, x, y, d }) {
      if (st === 1 && !f.touched) {
        k.fx.fissure(x + d * (1 + (n * m.wave!) / 1000), d, n === 0);
        least(k, 'shake', n ? 0.09 : 0.3);
      }
      if (st === 2 && f.touched && f.lastHit < f.t && n < 34 && f.t % 3 === 0) k.fx.aura(x, y, 2.86, 'ember', true);
    },
  },
  cues: {
    quake(k, x) {
      const { fx } = k;
      fx.pillar(x, 34, 0.8);
      for (const s of [-0.75, -0.4, 0.4, 0.8]) fx.spike(x + s, s < 0 ? -1 : 1, 0.75, 0, 0.5);
      fx.debris(x, 16);
      fx.shock(x, 0.05, P.mid, 3, 0.45, true);
      k.shake = 0.24;
    },
    hoist(k, x) {
      k.fx.dust(x, 8, 1);
      k.fx.debris(x, 4);
      least(k, 'shake', 0.08);
    },
    slam(k, x) {
      k.fx.dust(x, 20, 1.9);
      k.fx.debris(x, 18);
      k.fx.shock(x, 0.05, P.mid, 3.4, 0.45, true);
      k.shake = 0.42;
      least(k, 'punch', 0.6);
    },
  },
  finale({ k, t, a, ax, ay, vx, rig }) {
    const { fx } = k;
    if (t < 26 && t % 7 === 0) {
      fx.dust(ax, 7, 1.1);
      least(k, 'shake', 0.06);
    }
    if (t === 40 || t === 58) {
      fx.arc(ax + a.facing * 0.9, ay + 1.2, a.facing, 1.9, -0.5, 'ember');
      fx.debris(vx, 14);
      fx.shock(vx, 0.05, P.mid, 3, 0.4, true);
      if (t === 58) fx.pillar(vx, 16, 0.6);
      least(k, 'shake', 0.3);
    }
    if (t > 84 && t < 100) fx.inhale(rig.mouth, rig.core, a.facing, (t - 84) / 16);
    if (t >= 100 && t < 128) {
      fx.breath(rig.mouth, a.facing, vx, 0.9);
      least(k, 'shake', 0.08);
      least(k, 'bolt', 0.55);
    }
    if (t >= 126) {
      fx.pillar(vx, 5, 0.3 + (t - 126) * 0.04);
      fx.debris(vx, 2);
    }
  },
  film({ t, v, ax, vx, d, far }) {
    const mid = (ax + vx) / 2;
    if (t < 48) return { x: mid, y: 1.55 + (v.y / 1000) * 0.3, z: 7.6 * far, turn: d * -0.3, up: -0.5, rate: 9 };
    if (t < 70) return { x: vx - d * 0.35, y: 1.1, z: 6 * far, turn: d * (-0.3 + (t - 48) * 0.014), up: 0.5, rate: 9 };
    if (t < 86) return { x: mid, y: 1.85, z: 8.8 * far, turn: d * -0.3, up: -0.3, rate: 9 };
    if (t < 100) return { x: ax + d * 0.5, y: 1.7, z: 5.6 * far, turn: d * -0.55, up: -0.5, rate: 9 };
    return { x: mid, y: 1.6, z: 8 * far, turn: d * (-0.55 + (t - 100) * 0.008), up: 0, rate: 7 };
  },
  pause: { attack: [0.35, 1.6, 6.4], form: [0.35, 1.6, 6.4], air: 0.25, super: [2.15, 1.28] },
  rite: {
    light: '#ffd08a',
    sign({ fx }, x) {
      fx.pillar(x, 16, 0.75);
      fx.debris(x, 4);
    },
    down(k, x) {
      k.fx.dust(x, 18, 1.7);
      least(k, 'shake', 0.26);
      k.fx.debris(x, 10);
    },
  },
};
